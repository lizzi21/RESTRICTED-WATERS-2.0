import test from 'node:test';
import assert from 'node:assert/strict';
import { VOICES, STEP_COUNT, newScore, validScore, cloneScore, changeStep, cycleStep, cycleDuration, toggleRest, programNote, mutate, enrichFromEncounter, encounterVoice, encounterNote, keyboardPitch } from '../src/music/score.js';
test('all three voices are independent 16-step compositions', () => {
  const score = newScore(); assert.equal(VOICES.length, 3); assert.ok(validScore(score));
  VOICES.forEach(v => assert.equal(score[v].length, STEP_COUNT));
  assert.notDeepEqual(score.pearl, score.glass);
});
test('clone is deep, edits do not mutate original', () => {
  const original = newScore(), copy = cloneScore(original);
  copy.pearl[0].notes.push('G5'); assert.equal(original.pearl[0].notes.length, 1);
  const next = changeStep(original, 'glass', 5, { notes: ['C4'] });
  assert.notEqual(next, original); assert.deepEqual(original.glass[2].notes, ['G4']);
});
test('live keyboard programming supports replacing notes and chords', () => {
  let score = newScore(); score = programNote(score, 'pearl', 3, 'C5');
  assert.deepEqual(score.pearl[3].notes, ['C5']);
  score = programNote(score, 'pearl', 3, 'Eb5', true);
  assert.deepEqual(score.pearl[3].notes, ['C5', 'Eb5']);
  score = programNote(score, 'pearl', 3, 'C5', true);
  assert.deepEqual(score.pearl[3].notes, ['Eb5']);
});
test('rest, pitch cycling, and length edits work', () => {
  let s = newScore(); s = toggleRest(s, 'pearl', 0); assert.deepEqual(s.pearl[0].notes, []);
  s = toggleRest(s, 'pearl', 0); assert.equal(s.pearl[0].notes.length, 1);
  s = cycleStep(s, 'glass', 0, 1); assert.equal(s.glass[0].notes.length, 1);
  s = cycleDuration(s, 'pearl', 0); assert.equal(s.pearl[0].duration, '2n');
});
test('transformations preserve lane length and other voices', () => {
  const s = newScore(); for (const mode of ['shift', 'reverse', 'frag', 'random']) {
    const next = mutate(s, 'pearl', mode); assert.equal(next.pearl.length, 16); assert.ok(validScore(next)); assert.deepEqual(next.glass, s.glass);
  }
});
test('encounters map to different audio layers and leave editable traces', () => {
  assert.equal(encounterVoice('large'), 'glass');
  assert.equal(encounterVoice('small'), 'pearl');
  assert.equal(encounterVoice('jelly'), 'nature');
  assert.equal(encounterVoice('coral'), 'nature');
  const original = newScore(); const next = enrichFromEncounter(original, 'large', .52);
  assert.ok(validScore(next)); assert.notDeepEqual(next.glass, original.glass);
  assert.deepEqual(next.pearl, original.pearl);
  assert.match(encounterNote('shell', .32), /^[A-G]/);
});
test('keyboard map is independent of audio engine', () => {
  assert.equal(keyboardPitch('a', 'pearl', 0), 'C5');
  assert.equal(keyboardPitch('a', 'glass', 0), 'C4');
  assert.equal(keyboardPitch('l', 'pearl', 1), 'D7');
  assert.equal(keyboardPitch('a', 'nature', 0), null);
  assert.equal(keyboardPitch('p', 'pearl', 0), null);
});
