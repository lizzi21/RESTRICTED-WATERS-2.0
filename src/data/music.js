export const STEP_COUNT = 16;
export const STEPS_PER_PAGE = 8;
export const DEFAULT_BPM = 102;
export const DEFAULT_FISH_RATE = '8n';
export const FISH_RATES = {
  '16n': { label: 'FAST · 1/16', tickDivider: 1 },
  '8n': { label: 'NORMAL · 1/8', tickDivider: 2 },
  '4n': { label: 'SLOW · 1/4', tickDivider: 4 },
};

const BASE = typeof import.meta.env === 'object' ? import.meta.env.BASE_URL : '/';
export const FISH_IMAGES = Array.from({ length: 12 }, (_, i) =>
  `${BASE}fish/fish-${String(i + 1).padStart(2, '0')}.png`
);

export const LIVE_KEYS = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK'];
export const LIVE_NOTES = {
  pearl: ['C4', 'D4', 'Eb4', 'F4', 'G4', 'Ab4', 'Bb4', 'C5'],
  glass: ['C4', 'D4', 'Eb4', 'F4', 'G4', 'Ab4', 'Bb4', 'C5'],
};

export const DURATIONS = [
  { value: '16n', label: '1/16' },
  { value: '8n', label: '1/8' },
  { value: '4n', label: '1/4' },
  { value: '2n', label: '1/2' },
  { value: '1n', label: '1 bar' },
];

const step = (notes = [], duration = '8n') => ({ notes, duration });
export const INITIAL_SEQUENCES = {
  pearl: [
    step(['C4']), step(['Eb4']), step(['G4']), step(['C5']),
    step(['Bb4']), step(['G4']), step(['Eb4']), step(['G4']),
    step(['Ab4']), step(['C5']), step(['Eb5']), step(['C5']),
    step(['G4']), step(['Bb4']), step(['Ab4']), step(['Eb4']),
  ],
  glass: [
    step(), step(['G4'], '4n'), step(), step(['Eb4'], '4n'),
    step(), step(['C5'], '4n'), step(), step(['Bb4'], '4n'),
    step(), step(['G4'], '4n'), step(), step(['F4'], '4n'),
    step(), step(['Eb4'], '4n'), step(), step(['D4'], '4n'),
  ],
};

export const INITIAL_SETTINGS = {
  pearl: { tone: 0.62, reverb: 0.20, level: 0.54, pan: -0.28, muted: false },
  glass: { tone: 0.58, reverb: 0.23, level: 0.64, pan: 0.30, muted: false },
  masterDb: -9,
};

export const cloneSequence = (sequence) => sequence.map((entry) => ({
  notes: [...entry.notes], duration: entry.duration,
}));
export const cloneSequences = (sequences) => ({
  pearl: cloneSequence(sequences.pearl), glass: cloneSequence(sequences.glass),
});
