export default function Knob({ label, value, onChange, min = 0, max = 1, format }) {
  const angle = -135 + ((value - min) / (max - min)) * 270;
  const shown = format ? format(value) : `${Math.round(value * 100)}%`;
  return (
    <label className="knob-unit" title={`${label}: ${shown}`}>
      <span className="knob-circle" style={{ '--dial-angle': `${angle}deg` }}>
        <span className="knob-tick" />
        <input
          type="range" min={min} max={max} step="0.01" value={value}
          aria-label={`${label}: ${shown}`} onChange={(event) => onChange(Number(event.target.value))}
        />
      </span>
      <span className="control-label">{label}</span>
    </label>
  );
}
