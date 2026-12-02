import { cloneSequence, STEP_COUNT } from './music.js';

export const VALID_NOTE = /^[A-Ga-g](?:#|b)?[1-7]$/;

export function normaliseNotes(text) {
  const tokens = text.split(/[\s,;+]+/).filter(Boolean);
  if (tokens.length > 4 || tokens.some((token) => !VALID_NOTE.test(token))) return null;
  return [...new Set(tokens.map((token) => token[0].toUpperCase() + token.slice(1)))];
}

export function toggleChordNote(step, note, limit = 4) {
  const notes = step.notes.includes(note)
    ? step.notes.filter((current) => current !== note)
    : step.notes.length < limit ? [...step.notes, note] : [...step.notes];
  return { notes, duration: step.duration };
}

export function programStepNote(step, note, addToChord = false) {
  if (addToChord) return toggleChordNote(step, note);
  return { notes: [note], duration: step.duration };
}

export function editStep(sequence, index, entry) {
  if (index < 0 || index >= sequence.length) return cloneSequence(sequence);
  return sequence.map((current, position) => position === index
    ? { notes: [...entry.notes], duration: entry.duration }
    : { notes: [...current.notes], duration: current.duration });
}

export function transformSequence(sequence, action, voice) {
  const original = cloneSequence(sequence);
  switch (action) {
    case 'shift':
      return [original[original.length - 1], ...original.slice(0, -1)];
    case 'reverse':
      return original.reverse();
    case 'fragment':
      return original.map((entry, index) => (index % 3 === 1 ? { notes: [], duration: entry.duration } : entry));
    case 'random': {
      const pool = voice === 'pearl'
        ? [['C4'], ['Eb4'], ['G4'], ['Ab4'], ['Bb4'], ['C5'], ['Eb5']]
        : [['C4'], ['D4'], ['Eb4'], ['F4'], ['G4'], ['Ab4'], ['Bb4'], ['C5']];
      return Array.from({ length: STEP_COUNT }, (_, index) => ({
        notes: Math.random() < (voice === 'pearl' ? 0.13 : 0.52)
          ? [] : [...pool[Math.floor(Math.random() * pool.length)]],
        duration: voice === 'pearl' ? (index % 4 === 3 ? '4n' : '8n') : '4n',
      }));
    }
    default: return original;
  }
}

export function toggleStepRest(sequence, index, voice) {
  return sequence.map((entry, position) => {
    if (position !== index) return { ...entry, notes: [...entry.notes] };
    if (entry.notes.length) return { notes: [], duration: entry.duration };
    return { notes: voice === 'pearl' ? ['C4'] : ['G4'], duration: '8n' };
  });
}
