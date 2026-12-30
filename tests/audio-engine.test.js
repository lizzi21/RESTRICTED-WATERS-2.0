import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newScore } from '../src/music/score.js';
const created = []; const callbacks = [];
class Node {
  constructor() { this.volume = { value: 0, rampTo(v) { this.value = v } }; this.frequency = { value: 1000, rampTo(v) { this.value = v } }; this.Q = { value: 1, rampTo(v) { this.value = v } }; this.depth = { value: 0, rampTo(v) { this.value = v } }; this.pan = { value: 0, rampTo(v) { this.value = v } }; this.wet = { value: 0, rampTo(v) { this.value = v } }; this.feedback = { value: 0, rampTo(v) { this.value = v } }; this.notes = []; this.state = 'stopped'; created.push(this); }
  toDestination() { return this; }
  chain() { return this; }
  triggerAttackRelease(notes, dur, time, velocity) { this.notes.push({ notes, dur, time, velocity }); }
  triggerAttack(note) { this.notes.push({ notes: note }); }
  triggerRelease() { }
  releaseAll() { }
  start() { this.state = 'started'; return this; }
  stop() { this.state = 'stopped'; }
  dispose() { this.disposed = true; }
}
const transport = { bpm: { value: 100, rampTo(v) { this.value = v } }, position: 0, scheduleRepeat(callback) { callbacks.push(callback); return callbacks.length - 1 }, clear() { }, start() { this.started = true }, stop() { this.started = false } };
globalThis.__rw_mock_tone = { PolySynth: Node, Synth: Node, FMSynth: Node, Filter: Node, FeedbackDelay: Node, Tremolo: Node, Chorus: Node, JCReverb: Node, Panner: Node, Volume: Node, Noise: Node, Transport: transport, Draw: { schedule: fn => fn() }, now: () => 0 };
let code = readFileSync(new URL('../src/audio/engine.js', import.meta.url), 'utf8')
  .replace("import * as Tone from 'tone';", "const Tone=globalThis.__rw_mock_tone;")
  .replace(/import \{ VOICES, STEP_COUNT, encounterVoice, encounterNote \} from '\.\.\/music\/score\.js';/, "const VOICES=['pearl','glass','nature']; const STEP_COUNT=16;const encounterVoice=k=>k==='large'?'glass':k==='small'?'pearl':'nature';const encounterNote=()=> 'C4';");
const { AudioEngine } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
const mix = { pearl: { level: .8, tone: .5, reverb: .3, pan: -.2, muted: false }, glass: { level: .8, tone: .6, reverb: .4, pan: .2, muted: false }, nature: { level: .4, tone: .3, reverb: .7, density: .6, pan: 0, muted: false }, master: .7 };
test('audio engine creates three independent synth voices and schedules transport', () => {
  callbacks.length = 0; created.length = 0;
  const engine = new AudioEngine({ score: newScore(), onStep: () => { }, bpm: 108 });
  assert.deepEqual(Object.keys(engine.voices), ['pearl', 'glass', 'nature']);
  assert.equal(callbacks.length, 2);
  assert.equal(transport.bpm.value, 108);
  engine.updateSettings(mix);
  engine.setEasing('snap'); engine.setTempo(126);
  assert.equal(transport.bpm.value, 126);
  assert.equal(engine.voices.pearl.pan.pan.value, -.2);
  engine.dispose();
});
test('play, encounter, stop and 16 step wrap are routed to active channels', () => {
  callbacks.length = 0; created.length = 0; const score = newScore(); const heard = [];
  const engine = new AudioEngine({ score, onStep: i => heard.push(i), bpm: 96 });
  engine.updateSettings(mix);
  engine.start(); assert.equal(transport.started, true);
  for (let i = 0; i < 32; i++)engine.tick(i * .1);
  assert.equal(engine.index, 0); assert.equal(engine.cycle, 2); assert.equal(heard.length, 32);
  assert.ok(engine.voices.pearl.synth.notes.length > 0);
  assert.ok(engine.voices.glass.synth.notes.length > 0);
  engine.encounter('large', .2); assert.ok(engine.voices.glass.synth.notes.length > 0);
  engine.stop(); assert.equal(transport.started, false);
  engine.dispose();
});
test('muting an individual voice affects its level without muting others', () => {
  const engine = new AudioEngine({ score: newScore(), bpm: 100 });
  engine.updateSettings({ ...mix, pearl: { ...mix.pearl, muted: true } });
  assert.equal(engine.voices.pearl.volume.volume.value, -75);
  assert.ok(engine.voices.glass.volume.volume.value > -75);
  engine.dispose();
});
test('live transformed sequence changes the very next notes actually sent to synthesizer', () => {
  const original = newScore(); const engine = new AudioEngine({ score: original, bpm: 102 }); engine.updateSettings(mix);
  engine.tick(0); const first = engine.voices.pearl.synth.notes.at(-1).notes;
  const moved = { ...original, pearl: [original.pearl.at(-1), ...original.pearl.slice(0, -1)] };
  engine.index = 0; engine.updateScore(moved); engine.tick(.1);
  const next = engine.voices.pearl.synth.notes.at(-1).notes;
  assert.notDeepEqual(next, first);
  assert.deepEqual(next, moved.pearl[0].notes);
  engine.dispose();
});
test('filter, resonance, modulation rate and depth are live audio parameters', () => {
  const engine = new AudioEngine({ score: newScore(), bpm: 102 });
  engine.updateSettings({ ...mix, glass: { ...mix.glass, cutoff: .85, resonance: .7, modRate: .9, modDepth: .8 } });
  assert.ok(engine.voices.glass.filter.Q.value > 4);
  assert.ok(engine.voices.glass.tremolo.frequency.value > 6);
  assert.ok(engine.voices.glass.tremolo.depth.value > .5);
  assert.ok(engine.voices.glass.chorus.wet.value > .1);
  engine.dispose();
});
