import { useCallback, useState } from 'react';
import FishStage from './components/FishStage.jsx';
import SequenceLane from './components/SequenceLane.jsx';
import StepInspector from './components/StepInspector.jsx';
import VoicePanel from './components/VoicePanel.jsx';
import {
  cloneSequences, DEFAULT_BPM, FISH_IMAGES,
  INITIAL_SEQUENCES, INITIAL_SETTINGS, STEP_COUNT,
} from './data/music.js';
import { editStep, toggleStepRest, transformSequence, programStepNote } from './data/sequenceUtils.js';
import { useSynth } from './hooks/useSynth.js';
import { useKeyboard } from './hooks/useKeyboard.js';
import { runtimeStore, useRuntime } from './state/runtimeStore.js';

const SAVE_KEY = 'restricted-waters-2-pearl-scene-v2';
const clampBpm = (bpm) => Math.min(168, Math.max(42, Math.round(bpm)));
function isValidSavedScene(saved) {
  const validVoice = (voice) =>
    ['tone', 'reverb', 'level', 'pan'].every((key) =>
      typeof voice?.[key] === 'number' && Number.isFinite(voice[key])) &&
    typeof voice?.muted === 'boolean';
  return Boolean(saved && ['pearl', 'glass'].every((voice) =>
    Array.isArray(saved.sequences?.[voice]) &&
    saved.sequences[voice].length === STEP_COUNT &&
    saved.sequences[voice].every((step) =>
      Array.isArray(step.notes) && step.notes.every((note) => typeof note === 'string') &&
      typeof step.duration === 'string'
    )
  ) && validVoice(saved.settings?.pearl) && validVoice(saved.settings?.glass) &&
    Number.isFinite(saved.settings?.masterDb) && Number.isFinite(saved.bpm));
}
function loadSavedScene() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    return isValidSavedScene(saved) ? saved : null;
  } catch (error) {
    console.warn('Saved scene not readable', error);
    return null;
  }
}

export default function App() {
  const [settings, setSettings] = useState(INITIAL_SETTINGS);
  const [sequences, setSequences] = useState(() => cloneSequences(INITIAL_SEQUENCES));
  const [bpm, setBpm] = useState(DEFAULT_BPM);
  const [page, setPage] = useState(0);
  const [editor, setEditor] = useState(null);
  const [liveVoice, setLiveVoice] = useState('pearl');
  const [octave, setOctave] = useState(4);
  const [lightMode, setLightMode] = useState('soft');
  const [savedScene, setSavedScene] = useState(loadSavedScene);
  const [savedNotice, setSavedNotice] = useState('');
  const runtime = useRuntime();
  const audio = useSynth({ settings, sequences, bpm, fishCount: FISH_IMAGES.length, easing: lightMode });

  const changeVoice = useCallback((voice, field, value) => {
    setSettings((current) => ({
      ...current,
      [voice]: { ...current[voice], [field]: value },
    }));
  }, []);

  const applyStep = useCallback((voice, index, step) => {
    setSequences((current) => ({
      ...current,
      [voice]: editStep(current[voice], index, step),
    }));
  }, []);

  const toggleStep = useCallback((voice, index) => {
    if (index < 0 || index >= STEP_COUNT) return;
    setSequences((current) => ({
      ...current,
      [voice]: toggleStepRest(current[voice], index, voice),
    }));
  }, []);

  const transform = useCallback((voice, action) => {
    setSequences((current) => ({
      ...current,
      [voice]: transformSequence(current[voice], action, voice),
    }));
  }, []);

  const togglePlay = useCallback(() => {
    if (runtimeStore.getSnapshot().playing) audio.stop();
    else audio.play();
  }, [audio]);

  const adjustBpm = useCallback((delta) => setBpm((value) => clampBpm(value + delta)), []);
  const adjustOctave = useCallback((delta) => setOctave((value) => Math.min(6, Math.max(2, value + delta))), []);

  const writeStepNote = useCallback((voice, index, note, addToChord) => {
    setSequences((current) => ({
      ...current,
      [voice]: editStep(current[voice], index, programStepNote(current[voice][index], note, addToChord)),
    }));
  }, []);

  const chooseStep = useCallback((voice, index) => {
    const step = sequences[voice][index];
    if (step.notes.length) audio.previewNote(voice, step.notes);
    setEditor((current) => current?.voice === voice && current?.index === index ? null : { voice, index });
    setLiveVoice(voice);
  }, [audio, sequences]);

  const saveScene = useCallback(() => {
    const scene = { sequences: cloneSequences(sequences), settings: structuredClone(settings), bpm };
    setSavedScene(scene);
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(scene));
      setSavedNotice('SAVED');
    } catch (error) {
      setSavedNotice('SAVED FOR THIS SESSION');
      console.warn('Scene persistence unavailable', error);
    }
  }, [sequences, settings, bpm]);

  const recallScene = useCallback(() => {
    if (!savedScene) return;
    setSequences(cloneSequences(savedScene.sequences));
    setSettings(structuredClone(savedScene.settings));
    setBpm(clampBpm(savedScene.bpm ?? DEFAULT_BPM));
    setSavedNotice('RESTORED');
  }, [savedScene]);

  useKeyboard({
    liveVoice, page, selectedStep: editor, octave, writeStepNote, adjustOctave,
    togglePlay, toggleStep, adjustBpm, randomize: (voice) => transform(voice, 'random'),
    noteOn: audio.noteOn,
    noteOff: audio.noteOff,
    releaseAllKeys: audio.releaseAllKeys,
    closeEditor: () => setEditor(null),
  });

  const selectedStep = editor ? sequences[editor.voice][editor.index] : null;
  const sceneChanged = savedScene && JSON.stringify({ sequences, settings, bpm }) !== JSON.stringify(savedScene);
  const sceneStatus = !savedScene ? 'NO SNAPSHOT' : sceneChanged ? 'MODIFIED' : savedNotice || 'SAVED';
  const message = runtime.error || runtime.activeNote;

  return (
    <main className="synth-layout" data-light={lightMode}>
      <header className="top-bar">
        <h1>RESTRICTED WATERS 2.0</h1>
      </header>

      <div className="studio-grid">
        <VoicePanel id="pearl" settings={settings.pearl}
          onChange={(field, value) => changeVoice('pearl', field, value)} />
        <FishStage index={runtime.fishIndex} playing={runtime.playing} lightMode={lightMode} />
        <VoicePanel id="glass" settings={settings.glass}
          onChange={(field, value) => changeVoice('glass', field, value)} />
      </div>

      <section className="sequencer-area" aria-label="Музыкальные секвенции">
        <div className="sequencer-toolbar">
          <div className="page-buttons" aria-label="Видимые шаги">
            <button type="button" className={page === 0 ? 'is-selected' : ''}
              aria-pressed={page === 0} onClick={() => { setPage(0); setEditor(null); }}>01–08</button>
            <button type="button" className={page === 1 ? 'is-selected' : ''}
              aria-pressed={page === 1} onClick={() => { setPage(1); setEditor(null); }}>09–16</button>
          </div>
        </div>

        <div className="sequence-pair">
          <SequenceLane
            voice="pearl" sequence={sequences.pearl} page={page}
            currentStep={runtime.step} playing={runtime.playing} selectedStep={editor}
            onEdit={chooseStep}
            onRest={toggleStep} onTransform={transform}
          />
          <SequenceLane
            voice="glass" sequence={sequences.glass} page={page}
            currentStep={runtime.step} playing={runtime.playing} selectedStep={editor}
            onEdit={chooseStep}
            onRest={toggleStep} onTransform={transform}
          />
        </div>
      </section>

      <footer className="performance-bar glass-panel" aria-label="Управление синтезатором">
        <div className="performance-primary">
          <div className="footer-group transport-group">
            <span className="footer-label">PLAYBACK</span>
            <div className="transport-actions">
              <button type="button" className={`play-button ${runtime.playing ? 'is-playing' : ''}`}
                onClick={audio.play} disabled={runtime.playing} aria-label="Запустить воспроизведение">
                <span aria-hidden="true">▶</span> PLAY
              </button>
              <button type="button" className="stop-button" onClick={audio.stop} disabled={!runtime.playing}
                aria-label="Остановить воспроизведение">■ STOP</button>
            </div>
          </div>

          <div className="footer-group tempo-box">
            <label className="footer-label" htmlFor="bpm-input">TEMPO / BPM <output htmlFor="bpm-input">{bpm}</output></label>
            <input id="bpm-input" type="range" min="42" max="168" step="1" value={bpm}
              aria-valuetext={`${bpm} ударов в минуту`}
              onChange={(event) => setBpm(clampBpm(Number(event.target.value)))} />
          </div>

          <div className="footer-group master-box">
            <label className="footer-label" htmlFor="master-volume">MASTER <span>{settings.masterDb} dB</span></label>
            <input id="master-volume" type="range" min="-30" max="0" step="1" value={settings.masterDb}
              onChange={(event) => setSettings((current) => ({ ...current, masterDb: Number(event.target.value) }))} />
          </div>
        </div>

        {editor ? (
          <StepInspector selection={editor} step={selectedStep} octave={octave}
            onChange={applyStep} onClose={() => setEditor(null)} />
        ) : (
          <div className="performance-secondary">
            <div className="footer-group live-box">
              <span className="footer-label">LIVE KEYS <span className="keyboard-shortcut">CLICK STEP TO LISTEN</span></span>
              <div className="live-controls">
                <div className="segmented-voice" role="group" aria-label="Голос для ручной игры">
                  <button type="button" aria-pressed={liveVoice === 'pearl'} className={liveVoice === 'pearl' ? 'is-active' : ''}
                    onClick={() => setLiveVoice('pearl')}>PEARL</button>
                  <button type="button" aria-pressed={liveVoice === 'glass'} className={liveVoice === 'glass' ? 'is-active' : ''}
                    onClick={() => setLiveVoice('glass')}>GLASS</button>
                </div>
                <span className="live-hint">A–K / PLAY · SHIFT / OTHER VOICE · Z / X / OCTAVE {octave}</span>
              </div>
            </div>

            <div className="footer-group scene-group">
              <span className="footer-label">SCENE <span className="scene-status" aria-live="polite">{sceneStatus}</span></span>
              <div className="scene-actions">
                <button type="button" onClick={saveScene}>SAVE</button>
                <button type="button" onClick={recallScene} disabled={!savedScene}>RECALL</button>
              </div>
            </div>

            <div className="footer-group light-box">
              <label className="footer-label" htmlFor="light-mode">EASING</label>
              <select id="light-mode" value={lightMode}
                title="Плавность светового отклика; рыбы переключаются мгновенно"
                onChange={(event) => setLightMode(event.target.value)}>
                <option value="soft">SOFT</option>
                <option value="linear">LINEAR</option>
                <option value="snap">SNAP</option>
                <option value="off">OFF</option>
              </select>
            </div>

            <div className="footer-message" role="status" aria-live="polite">{message}</div>
          </div>
        )}
      </footer>
    </main>
  );
}
