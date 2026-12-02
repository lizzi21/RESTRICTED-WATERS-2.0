import * as Tone from 'tone';
import { STEP_COUNT } from '../data/music.js';

const levelToDb = (value) => value <= 0 ? -70 : 20 * Math.log10(value);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export class SynthEngine {
  constructor({ onStep, onFishTick, settings, sequences, bpm, easing = 'soft' }) {
    this.onStep = onStep;
    this.onFishTick = onFishTick;
    this.settings = settings;
    this.sequences = sequences;
    this.stepCount = 0;
    this.fishTick = 0;
    this.playing = false;
    this.easing = easing;

    this.master = new Tone.Volume(settings.masterDb).toDestination();

   
    const pearl = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.006, decay: 0.22, sustain: 0.08, release: 0.32 },
    });
    pearl.maxPolyphony = 12;
    const pearlFilter = new Tone.Filter(3900, 'lowpass');
    const pearlDelay = new Tone.FeedbackDelay('8n', 0.11);
    pearlDelay.wet.value = 0.09;
    const pearlReverb = new Tone.JCReverb(0.25);
    const pearlPan = new Tone.Panner(-0.28);
    const pearlVolume = new Tone.Volume(-8);
    pearl.chain(pearlFilter, pearlDelay, pearlReverb, pearlPan, pearlVolume, this.master);

    const glass = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 2,
      modulationIndex: 2.5,
      oscillator: { type: 'sine' },
      modulation: { type: 'sine' },
      envelope: { attack: 0.012, decay: 0.85, sustain: 0.18, release: 1.4 },
      modulationEnvelope: { attack: 0.008, decay: 0.26, sustain: 0.08, release: 0.35 },
    });
    glass.maxPolyphony = 10;
    const glassFilter = new Tone.Filter(4300, 'lowpass');
    const glassDelay = new Tone.FeedbackDelay('8n', 0.18);
    const glassReverb = new Tone.JCReverb(0.42);
    const glassPan = new Tone.Panner(0.3);
    const glassVolume = new Tone.Volume(-8);
    glass.chain(glassFilter, glassDelay, glassReverb, glassPan, glassVolume, this.master);

    this.voices = {
      pearl: { synth: pearl, filter: pearlFilter, delay: pearlDelay, reverb: pearlReverb, pan: pearlPan, volume: pearlVolume },
      glass: { synth: glass, filter: glassFilter, delay: glassDelay, reverb: glassReverb, pan: glassPan, volume: glassVolume },
    };
    this.disposables = [
      pearl, pearlFilter, pearlDelay, pearlReverb, pearlPan, pearlVolume,
      glass, glassFilter, glassDelay, glassReverb, glassPan, glassVolume, this.master,
    ];
    Tone.Transport.bpm.value = bpm;
    this.applySettings(settings);
    this.stepEvent = Tone.Transport.scheduleRepeat((time) => {
      const index = this.stepCount % STEP_COUNT;
      this.stepCount += 1;
      for (const id of ['pearl', 'glass']) {
        const entry = this.sequences[id]?.[index];
        if (entry?.notes.length && !this.settings[id].muted) {
          this.voices[id].synth.triggerAttackRelease(entry.notes, entry.duration, time, id === 'pearl' ? 0.52 : 0.62);
        }
      }
      Tone.Draw.schedule(() => this.onStep(index), time);
    }, '8n', 0);
    this.fishEvent = Tone.Transport.scheduleRepeat((time) => {
      const tick = this.fishTick++;
      Tone.Draw.schedule(() => this.onFishTick(tick), time);
    }, '16n', 0);
  }

  setEasing(mode) {
    this.easing = ['soft', 'linear', 'snap', 'off'].includes(mode) ? mode : 'soft';
  }

  applySettings(settings) {
    this.settings = settings;
    const glide = { soft: 0.30, linear: 0.12, snap: 0.015, off: 0.06 }[this.easing];
    const a = settings.pearl;
    const b = settings.glass;
    this.voices.pearl.filter.frequency.rampTo(950 + a.tone * 6800, glide);
    this.voices.pearl.reverb.wet.rampTo(clamp(a.reverb * 0.72, 0, 0.56), glide);
    this.voices.pearl.pan.pan.rampTo(a.pan, glide);
    this.voices.pearl.volume.volume.rampTo(a.muted ? -70 : levelToDb(a.level) - 7, glide);
    this.voices.glass.filter.frequency.rampTo(900 + b.tone * 8500, glide);
    this.voices.glass.delay.wet.rampTo(clamp(b.reverb, 0, 0.7), glide);
    this.voices.glass.reverb.wet.rampTo(0.18, glide);
    this.voices.glass.pan.pan.rampTo(b.pan, glide);
    this.voices.glass.volume.volume.rampTo(b.muted ? -70 : levelToDb(b.level) - 9, glide);
    this.master.volume.rampTo(settings.masterDb, glide);
  }

  setSequences(sequences) { this.sequences = sequences; }
  setBpm(bpm) { Tone.Transport.bpm.rampTo(clamp(bpm, 42, 168), 0.12); }

  start() {
    if (this.playing) return;
    this.stepCount = 0;
    this.fishTick = 0;
    Tone.Transport.stop();
    Tone.Transport.position = '0:0:0';
    Tone.Transport.start('+0.05');
    this.playing = true;
  }

  stop() {
    Tone.Transport.stop();
    Tone.Transport.position = '0:0:0';
    this.stepCount = 0;
    this.fishTick = 0;
    this.playing = false;
    this.voices.pearl.synth.releaseAll();
    this.voices.glass.synth.releaseAll();
  }

  previewNote(id, note) {
    if (!this.settings[id].muted) {
      this.voices[id].synth.triggerAttackRelease(note, '8n', Tone.now(), 0.55);
    }
  }

  noteOn(id, note) {
    if (!this.settings[id].muted) this.voices[id].synth.triggerAttack(note, Tone.now(), 0.65);
  }
  noteOff(id, note) { this.voices[id].synth.triggerRelease(note, Tone.now()); }

  dispose() {
    this.stop();
    Tone.Transport.clear(this.stepEvent);
    Tone.Transport.clear(this.fishEvent);
    for (const node of this.disposables) node.dispose();
  }
}
