import Knob from './Knob.jsx';

export default function VoicePanel({ id, settings, onChange }) {
  const isPearl = id === 'pearl';
  const title = isPearl ? 'PEARL PLUCK' : 'GLASS KEYS';
  const channel = isPearl ? 'CH 01' : 'CH 02';
  return (
    <section className={`voice-panel glass-panel voice-panel--${id}`} aria-label={`${channel}: ${title}`}>
      <header className="voice-panel__top">
        <span>{channel}</span>
        <button
          type="button"
          className={`power-toggle ${settings.muted ? '' : 'is-on'}`}
          aria-pressed={!settings.muted}
          aria-label={`${title}: ${settings.muted ? 'включить' : 'выключить'}`}
          onClick={() => onChange('muted', !settings.muted)}
        >
          {settings.muted ? 'OFF' : 'ON'}
        </button>
      </header>

      <h2>{title}</h2>

      <div className="knobs-row">
        <Knob
          label={isPearl ? 'TONE' : 'BRIGHT'}
          value={settings.tone}
          onChange={(value) => onChange('tone', value)}
        />
        <Knob
          label={isPearl ? 'REVERB' : 'DELAY'}
          value={settings.reverb}
          onChange={(value) => onChange('reverb', value)}
        />
      </div>

      <div className="panel-sliders">
        <span className="slider-heading">LEVEL / PAN</span>
        <div className="slider-row slider-row--minimal">
          <input id={`${id}-level`} type="range" min="0" max="1" step="0.01"
            aria-label={`${title}: уровень ${Math.round(settings.level * 100)}%`}
            value={settings.level} onChange={(event) => onChange('level', Number(event.target.value))} />
        </div>
        <div className="slider-row slider-row--minimal">
          <input id={`${id}-pan`} type="range" min="-1" max="1" step="0.01"
            aria-label={`${title}: панорама ${Math.round(settings.pan * 100)}`}
            value={settings.pan} onChange={(event) => onChange('pan', Number(event.target.value))} />
        </div>
      </div>
    </section>
  );
}
