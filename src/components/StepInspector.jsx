import { DURATIONS } from '../data/music.js';
export default function StepInspector({ selection, step, octave, onChange, onClose }) {
  if (!selection || !step) return null;

  return (
    <div className="step-inspector" role="group" aria-label="Настройка выбранного шага">
      <div className="inspector-heading">
        <strong>{selection.voice === 'pearl' ? 'CH 01' : 'CH 02'} / {String(selection.index + 1).padStart(2, '0')}</strong>
        <span>{step.notes.length ? step.notes.join(' + ') : 'REST'}</span>
      </div>
      <p className="inspector-hint">A–K / NOTE <span>·</span> SHIFT + A–K / CHORD <span>·</span> Z / X / OCTAVE {octave}</p>
      <label className="inspector-duration">
        <span>LENGTH</span>
        <select value={step.duration} onChange={(event) => onChange(selection.voice, selection.index, {
          notes: [...step.notes], duration: event.target.value,
        })}>
          {DURATIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <button type="button" className="inspector-rest" onClick={() => onChange(selection.voice, selection.index, {
        notes: [], duration: step.duration,
      })}>REST</button>
      <button type="button" className="inspector-done" onClick={onClose}>DONE</button>
    </div>
  );
}
