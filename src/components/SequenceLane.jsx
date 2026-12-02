import { STEPS_PER_PAGE } from '../data/music.js';

function nameStep(step) {
  if (!step.notes.length) return '—';
  if (step.notes.length === 1) return step.notes[0];
  return `${step.notes[0]} +${step.notes.length - 1}`;
}

export default function SequenceLane({ voice, sequence, page, currentStep, playing, selectedStep, onEdit, onRest, onTransform }) {
  const title = voice === 'pearl' ? 'CH 01 / PEARL' : 'CH 02 / GLASS';
  const start = page * STEPS_PER_PAGE;
  return (
    <section className="sequence-lane" aria-label={`${title}: редактируемая последовательность`}>
      <div className="sequence-lane__header">
        <h3>{title}</h3>
        <div className="transform-buttons" aria-label={`Изменить ${title}`}>
          <button type="button" onClick={() => onTransform(voice, 'shift')} title="Сдвинуть все 16 шагов на одну позицию">SHIFT</button>
          <button type="button" onClick={() => onTransform(voice, 'reverse')} title="Проиграть последовательность в обратном порядке">REVERSE</button>
          <button type="button" onClick={() => onTransform(voice, 'fragment')} title="Разрядить рисунок, убрав часть нот">FRAG</button>
          <button type="button" onClick={() => onTransform(voice, 'random')} title="Создать новый вариант мелодии">RANDOM</button>
        </div>
      </div>
      <div className="sequence-lane__steps">
        {sequence.slice(start, start + STEPS_PER_PAGE).map((step, index) => {
          const absolute = start + index;
          return (
            <button
              type="button"
              key={absolute}
              className={`sequence-step glass-panel ${step.notes.length ? 'has-note' : 'is-rest'} ${currentStep === absolute && playing ? 'is-current' : ''} ${selectedStep?.voice === voice && selectedStep?.index === absolute ? 'is-selected' : ''}`}

              title={`Шаг ${absolute + 1}: ${step.notes.length ? step.notes.join(', ') : 'пауза'}. Нажать — прослушать и выбрать; A–K — записать ноту; правая кнопка — переключить паузу.`}
              aria-label={`${title}: шаг ${absolute + 1}, ${step.notes.length ? step.notes.join(' ') : 'пауза'}`}
              aria-pressed={selectedStep?.voice === voice && selectedStep?.index === absolute}
              onClick={() => onEdit(voice, absolute)}
              onContextMenu={(event) => { event.preventDefault(); onRest(voice, absolute); }}
            >
              <span className="step-index">{String(absolute + 1).padStart(2, '0')}</span>
              <span className="step-note">{nameStep(step)}</span>
              <span className="step-duration">{step.notes.length ? step.duration : '\u00a0'}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
