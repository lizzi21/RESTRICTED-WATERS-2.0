export const VOICES = ['pearl', 'glass', 'nature'];
export const STEP_COUNT = 16;
export const PITCHES = {
  pearl: ['C4', 'D4', 'Eb4', 'F4', 'G4', 'Ab4', 'Bb4', 'C5', 'D5', 'Eb5', 'F5', 'G5', 'Ab5', 'Bb5'],
  glass: ['C4', 'D4', 'Eb4', 'F4', 'G4', 'Ab4', 'Bb4', 'C5', 'D5', 'Eb5', 'F5', 'G5', 'Ab5', 'Bb5'],
  nature: ['C2', 'G2', 'Bb2', 'C3', 'Eb3', 'G3', 'Bb3', 'C4'],
};
export const DEFAULTS = {
  pearl: ['C5', null, 'Eb5', null, 'G5', 'F5', null, 'Eb5', 'D5', null, 'C5', null, 'Bb4', 'C5', null, 'G4'],
  glass: ['C5', null, 'G4', 'Bb4', null, 'Eb5', null, 'D5', 'C5', null, 'Bb4', 'G4', null, 'F4', 'G4', null],
  nature: ['C3', null, null, null, null, null, null, null, 'G2', null, null, null, null, null, null, null],
};
const DURATIONS = ['16n', '8n', '4n', '2n'];
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const wrap = (index, size) => ((index % size) + size) % size;
export const newScore = () => Object.fromEntries(VOICES.map(voice => [voice,
  DEFAULTS[voice].map((note, i) => ({ notes: note ? [note] : [], duration: voice === 'nature' ? '1n' : i % 4 === 0 ? '4n' : '8n' })),
]));
export const cloneScore = score => Object.fromEntries(VOICES.map(v => [v, score[v].map(s => ({ notes: [...s.notes], duration: s.duration }))]));
export const validScore = score => Boolean(score && VOICES.every(v => Array.isArray(score[v]) && score[v].length === STEP_COUNT && score[v].every(s => Array.isArray(s.notes) && s.notes.length <= 4 && typeof s.duration === 'string')));
export function changeStep(score, voice, index, change) {
  if (!VOICES.includes(voice) || !Number.isInteger(index) || index < 0 || index >= STEP_COUNT) return score;
  const next = cloneScore(score); next[voice][index] = { ...next[voice][index], ...change }; return next;
}
export function programNote(score, voice, index, note, add = false) {
  if (!VOICES.includes(voice) || !Number.isInteger(index) || index < 0 || index >= STEP_COUNT || !/^[A-G](?:b|#)?[0-8]$/.test(note)) return score;
  const existing = score[voice][index].notes;
  const notes = add ? (existing.includes(note) ? existing.filter(n => n !== note) : [...existing, note].slice(-4)) : [note];
  return changeStep(score, voice, index, { notes });
}
export function toggleRest(score, voice, index) {
  const old = score[voice][index];
  return changeStep(score, voice, index, { notes: old.notes.length ? [] : [PITCHES[voice][5] || 'C4'] });
}
export function cycleStep(score, voice, index, dir = 1) {
  const old = score[voice][index];
  const options = PITCHES[voice];
  const pos = old.notes.length ? options.indexOf(old.notes[0]) : -1;
  const note = options[wrap(pos + dir, options.length)];
  return changeStep(score, voice, index, { notes: [note] });
}
export function cycleDuration(score, voice, index) {
  const old = score[voice][index]; return changeStep(score, voice, index, { duration: DURATIONS[(DURATIONS.indexOf(old.duration) + 1) % DURATIONS.length] });
}
export function mutate(score, voice, mode) {
  if (!VOICES.includes(voice)) return score;
  const out = cloneScore(score); const lane = out[voice];
  if (mode === 'shift') out[voice] = [lane.at(-1), ...lane.slice(0, -1)];
  if (mode === 'reverse') out[voice] = lane.reverse();
  // FRAG recombines four rhythmic phrases and cuts two beats: audible on each use.
  if (mode === 'frag') {
    const fragments = [lane.slice(0, 4), lane.slice(4, 8), lane.slice(8, 12), lane.slice(12, 16)];
    out[voice] = [...fragments[2], ...fragments[0], ...fragments[3], ...fragments[1]].map((step, i) => ({
      ...step, notes: (i === 5 || i === 13) ? [] : step.notes, duration: i % 4 === 0 ? '16n' : step.duration
    }));
  }
  if (mode === 'random') out[voice] = lane.map((s, i) => ({ ...s, notes: Math.random() > .33 ? [pick(PITCHES[voice].slice(voice === 'nature' ? 0 : 3, voice === 'nature' ? 8 : 12))] : [], duration: i % 4 === 0 ? '4n' : '8n' }));
  return out;
}
export const encounterVoice = kind => kind === 'large' ? 'glass' : (['small', 'shell', 'crab'].includes(kind) ? 'pearl' : 'nature');
export function encounterNote(kind, seed = 0) {
  const voice = encounterVoice(kind); const pool = PITCHES[voice];
  return pool[wrap(Math.floor(seed * 997), pool.length)];
}
export function enrichFromEncounter(score, kind, seed = 0) {
  const voice = encounterVoice(kind);
  const index = Math.floor(seed * 7919) % STEP_COUNT;
  const note = encounterNote(kind, seed);
  const old = score[voice][index];
  if (!old) return score;
  // New encounters leave a short melodic trace; they do not overwrite entire pieces.
  return changeStep(score, voice, index, { notes: [note], duration: voice === 'nature' ? '2n' : '8n' });
}
export function keyboardPitch(key, voice = 'pearl', octave = 0) {
  const keys = 'asdfghjkl'; const i = keys.indexOf(key.toLowerCase());
  if (i < 0 || voice === 'nature') return null;
  const oct = voice === 'glass' ? 4 : 5;
  const offsets = [0, 2, 3, 5, 7, 8, 10, 12, 14];
  const midi = (oct + 1 + octave) * 12 + offsets[i];
  const pitchClass = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'][((midi % 12) + 12) % 12];
  return pitchClass + String(Math.floor(midi / 12) - 1);
}
export function getSave() {
  try { const saved = JSON.parse(localStorage.getItem('restricted-waters-v6')); return validScore(saved?.score) ? saved : null; } catch { return null; }
}
export function saveScene(score, settings) {
  try { localStorage.setItem('restricted-waters-v6', JSON.stringify({ score, settings })); return true; } catch { return false; }
}
