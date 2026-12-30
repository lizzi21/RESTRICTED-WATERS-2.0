import * as Tone from 'tone';
import { VOICES, STEP_COUNT, encounterVoice, encounterNote } from '../music/score.js';
const db = value => value <= 0.001 ? -75 : 20 * Math.log10(value);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class AudioEngine {
  constructor({ score, onStep, onPulse, bpm = 102 }) {
    this.score = score;
    this.onStep = onStep;
    this.onPulse = onPulse;
    this.playing = false;
    this.index = 0;
    this.cycle = 0;
    this.easing = 'soft';
    this.master = new Tone.Volume(-6).toDestination();
    const pearl = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' }, envelope: { attack: .003, decay: .16, sustain: .055, release: .28 },
    });
    pearl.maxPolyphony = 12;
    const pearlFilter = new Tone.Filter(3900, 'lowpass');
    const pearlDelay = new Tone.FeedbackDelay('8n', .11); pearlDelay.wet.value = .09;
    const pearlReverb = new Tone.JCReverb(.25); pearlReverb.wet.value = .18;
    const pearlTremolo = new Tone.Tremolo(3.2, .09).start();
    const pearlPan = new Tone.Panner(-.24);
    const pearlVolume = new Tone.Volume(-10);
    pearl.chain(pearlFilter, pearlDelay, pearlTremolo, pearlReverb, pearlPan, pearlVolume, this.master);
    const glass = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 3.2, modulationIndex: 6,
      oscillator: { type: 'sine' }, modulation: { type: 'sine' },
      envelope: { attack: .003, decay: .36, sustain: .035, release: .46 },
      modulationEnvelope: { attack: .004, decay: .15, sustain: .02, release: .22 },
    });
    glass.maxPolyphony = 10;
    const glassFilter = new Tone.Filter(5600, 'lowpass');
    const glassDelay = new Tone.FeedbackDelay('8n', .18); glassDelay.wet.value = .22;
    const glassReverb = new Tone.JCReverb(.42); glassReverb.wet.value = .12;
    const glassChorus = new Tone.Chorus(1.7, 2.8, .12).start();
    const glassTremolo = new Tone.Tremolo(2.1, .12).start();
    const glassPan = new Tone.Panner(.28);
    const glassVolume = new Tone.Volume(-11);
    glass.chain(glassFilter, glassDelay, glassChorus, glassTremolo, glassReverb, glassPan, glassVolume, this.master);
    const nature = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sine' }, envelope: { attack: .55, decay: 1.0, sustain: .34, release: 2.2 },
    });
    nature.maxPolyphony = 6;
    const natureFilter = new Tone.Filter(1000, 'lowpass');
    const natureReverb = new Tone.JCReverb(.83); natureReverb.wet.value = .57;
    const natureTremolo = new Tone.Tremolo(.55, .21).start();
    const naturePan = new Tone.Panner(0);
    const natureVolume = new Tone.Volume(-16);
    nature.chain(natureFilter, natureTremolo, natureReverb, naturePan, natureVolume, this.master);
    const noise = new Tone.Noise('pink');
    const noiseFilter = new Tone.Filter(340, 'lowpass');
    const noiseVolume = new Tone.Volume(-48);
    noise.chain(noiseFilter, noiseVolume, this.master);
    this.voices = {
      pearl: { synth: pearl, filter: pearlFilter, delay: pearlDelay, tremolo: pearlTremolo, reverb: pearlReverb, pan: pearlPan, volume: pearlVolume },
      glass: { synth: glass, filter: glassFilter, delay: glassDelay, chorus: glassChorus, tremolo: glassTremolo, reverb: glassReverb, pan: glassPan, volume: glassVolume },
      nature: { synth: nature, filter: natureFilter, tremolo: natureTremolo, reverb: natureReverb, pan: naturePan, volume: natureVolume },
    };
    this.noise = noise;
    this.noiseVolume = noiseVolume;
    this.noiseFilter = noiseFilter;
    this.nodes = [pearl, pearlFilter, pearlDelay, pearlTremolo, pearlReverb, pearlPan, pearlVolume,
      glass, glassFilter, glassDelay, glassChorus, glassTremolo, glassReverb, glassPan, glassVolume,
      nature, natureFilter, natureTremolo, natureReverb, naturePan, natureVolume,
      noise, noiseFilter, noiseVolume, this.master];
    Tone.Transport.bpm.value = bpm;
    this.repeatId = Tone.Transport.scheduleRepeat(time => this.tick(time), '8n');
    this.pulseId = Tone.Transport.scheduleRepeat(time => { Tone.Draw.schedule(() => this.onPulse?.(), time); }, '4n');
  }
  tick(time) {
    const i = this.index;
    for (const voice of VOICES) {
      const lane = this.score[voice]; const step = lane?.[i];
      if (!step?.notes.length || this.settings?.[voice]?.muted) continue;
      // Slight velocity shifts keep repeated motifs lively without replacing their identity.
      const gain = Math.min(.91, (i % 4 === 0 ? .81 : .66) + (this.cycle % 4 === 2 ? .06 : 0));
      this.voices[voice].synth.triggerAttackRelease(step.notes, step.duration, time, voice === 'nature' ? gain * .38 : gain);
    }
    this.index = (i + 1) % STEP_COUNT;
    if (this.index === 0) this.cycle++;
    Tone.Draw.schedule(() => this.onStep?.(i, this.cycle), time);
  }
  updateScore(score) { this.score = score; }
  updateSettings(settings) {
    this.settings = settings;
    const ramp = { soft: .35, linear: .12, snap: .012 }[this.easing];
    for (const id of VOICES) {
      const s = settings[id]; const v = this.voices[id];
      v.volume.volume.rampTo(s.muted ? -75 : db(s.level) - (id === 'nature' ? 15 : 9), ramp);
      v.pan.pan.rampTo(s.pan, ramp);
      const ranges = { pearl: [800, 8100], glass: [1800, 9200], nature: [150, 2200] };
      const [a, b] = ranges[id]; const cutoff = s.cutoff ?? .65;
      v.filter.frequency.rampTo(a + (b - a) * (s.tone * .38 + cutoff * .62), ramp);
      v.filter.Q.rampTo(.45 + (s.resonance ?? .12) * 8.5, ramp);
      v.tremolo.frequency.rampTo(.15 + (s.modRate ?? .3) * 8, ramp);
      v.tremolo.depth.rampTo((s.modDepth ?? .12) * .85, ramp);
      v.tremolo.wet.rampTo(.78, ramp);
      if (id === 'pearl') {
        v.delay.wet.rampTo(.04 + s.reverb * .34, ramp);
        v.delay.feedback.rampTo(.07 + s.reverb * .40, ramp);
        v.reverb.wet.rampTo(.06 + s.reverb * .10, ramp);
      } else if (id === 'glass') {
        v.synth.set?.({ modulationIndex: 2 + s.tone * 10 });
        v.delay.wet.rampTo(.06 + s.reverb * .31, ramp);
        v.reverb.wet.rampTo(.05 + s.reverb * .28, ramp);
        v.chorus.wet.rampTo(.10 + s.reverb * .32, ramp);
      } else {
        v.reverb.wet.rampTo(.26 + s.density * .35, ramp);
      }
    }
    this.noiseVolume.volume.rampTo(settings.nature.muted ? -75 : -59 + settings.nature.density * 13 + settings.nature.level * 6, ramp);
    this.noiseFilter.frequency.rampTo(180 + settings.nature.tone * 600, ramp);
    this.master.volume.rampTo(db(settings.master), ramp);
  }
  setEasing(mode) { this.easing = ['soft', 'linear', 'snap'].includes(mode) ? mode : 'soft'; if (this.settings) this.updateSettings(this.settings); }
  setTempo(bpm) { Tone.Transport.bpm.rampTo(clamp(bpm, 55, 168), .12); }
  start() {
    if (this.playing) return;
    this.playing = true;
    Tone.Transport.start('+0.04');
    if (this.noise.state !== 'started') this.noise.start();
  }
  stop() {
    Tone.Transport.stop(); Tone.Transport.position = '0:0:0';
    this.index = 0; this.cycle = 0; this.playing = false;
    if (this.noise.state === 'started') this.noise.stop();
    for (const v of Object.values(this.voices)) v.synth.releaseAll();
  }
  preview(voice, notes) {
    if (this.settings?.[voice]?.muted || !notes?.length) return;
    this.voices[voice]?.synth.triggerAttackRelease(notes, voice === 'nature' ? '1n' : '8n', Tone.now() + .02, .58);
  }
  encounter(kind, seed = Math.random()) {
    const voice = encounterVoice(kind);
    if (this.settings?.[voice]?.muted) return;
    this.voices[voice]?.synth.triggerAttackRelease(encounterNote(kind, seed), voice === 'nature' ? '2n' : voice === 'glass' ? '8n' : '8n', Tone.now() + .01, .71);
  }
  noteOn(voice, note) { if (this.settings?.[voice]?.muted) return; this.voices[voice]?.synth.triggerAttack(note, Tone.now(), .69); }
  noteOff(voice, note) { this.voices[voice]?.synth.triggerRelease(note); }
  dispose() { this.stop(); Tone.Transport.clear(this.repeatId); Tone.Transport.clear(this.pulseId); this.nodes.forEach(n => { try { n.dispose(); } catch { } }); }
}
