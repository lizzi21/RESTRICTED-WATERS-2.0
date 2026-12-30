import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as Tone from 'tone';
import { AudioEngine } from './audio/engine.js';
import { VOICES, cycleDuration, keyboardPitch, mutate, newScore, programNote, toggleRest } from './music/score.js';
import Knob from './components/Knob.jsx';
import VoiceModule from './components/VoiceModule.jsx';
import StepRail from './components/StepRail.jsx';
import ScoreDrawer from './components/ScoreDrawer.jsx';
import SeaCanvas from './components/SeaCanvas.jsx';
import DotPattern from './components/DotPattern.jsx';
import FxDrawer from './components/FxDrawer.jsx';
const defaults = {
  pearl: { tone: .78, reverb: .25, level: .76, pan: -.24, muted: false, cutoff: .72, resonance: .18, modRate: .33, modDepth: .09 },
  glass: { tone: .66, reverb: .36, level: .68, pan: .24, muted: false, cutoff: .68, resonance: .18, modRate: .43, modDepth: .13 },
  nature: { tone: .38, reverb: .72, density: .50, level: .48, pan: 0, muted: false, cutoff: .42, resonance: .1, modRate: .22, modDepth: .27 },
  master: .7,
};
const VOICE_NAMES = { pearl: 'PEARL PLUCK', glass: 'GLASS KEYS', nature: 'ENVIRONMENT' };
export default function App() {
  const [settings, setSettings] = useState(defaults);
  const [score, setScore] = useState(newScore);
  const [bpm, setBpm] = useState(102);
  const [easing, setEasing] = useState('soft');
  const [playing, setPlaying] = useState(false);
  const [playingStep, setPlayingStep] = useState(-1);
  const [fishPulse, setFishPulse] = useState(0);
  const [fxOpen, setFxOpen] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [scale, setScale] = useState(() => typeof window === 'undefined' ? 1 : Math.min(window.innerWidth / 1468, window.innerHeight / 831));
  const [compact, setCompact] = useState(() => typeof window !== 'undefined' && (window.innerWidth <= 1000 || (window.innerWidth <= 1200 && window.innerHeight > window.innerWidth)));
  const [mobileTransforms, setMobileTransforms] = useState(false);

  const [page, setPage] = useState({ pearl: 0, glass: 0 });
  const [selected, setSelected] = useState(null);
  const [activeVoice, setActiveVoice] = useState('pearl');
  const [openEditor, setOpenEditor] = useState(false);
  const [message, setMessage] = useState('SWIM / LISTEN / COMPOSE');
  const [octave, setOctave] = useState(0);
  const [audioError, setAudioError] = useState('');
  const engine = useRef(null); const creating = useRef(null); const keysHeld = useRef(new Map()); const readyRef = useRef(null);
  useEffect(() => { const resize = () => { setScale(Math.min(window.innerWidth / 1468, window.innerHeight / 831)); setCompact(window.innerWidth <= 1000 || (window.innerWidth <= 1200 && window.innerHeight > window.innerWidth)); }; resize(); window.addEventListener('resize', resize); return () => window.removeEventListener('resize', resize); }, []);
  const sceneRef = useRef({ score, settings, bpm, easing });
  sceneRef.current = { score, settings, bpm, easing };
  const ready = useCallback(async () => {
    if (engine.current) return engine.current;
    if (creating.current) return creating.current;
    creating.current = (async () => {
      await Tone.start();
      const s = sceneRef.current;
      const a = new AudioEngine({ score: s.score, bpm: s.bpm, onStep: (i) => { setPlayingStep(i); setFishPulse(i % 3 === 0 ? 1 : 0) } });
      a.setEasing(s.easing); a.updateSettings(s.settings);
      engine.current = a; return a;
    })();
    try { return await creating.current; } catch (err) { creating.current = null; setAudioError(`Audio: ${err.message}`); throw err; }
  }, []);
  const play = useCallback(async () => { try { const a = await ready(); a.start(); setPlaying(true); setAudioError(''); setMessage('SIGNAL / ACTIVE'); } catch { setPlaying(false); } }, [ready]);
  const stop = useCallback(() => { engine.current?.stop(); setPlaying(false); setPlayingStep(-1); setMessage('SIGNAL / IDLE'); }, []);
  useEffect(() => { engine.current?.updateScore(score); }, [score]);
  useEffect(() => { engine.current?.updateSettings(settings); }, [settings]);
  useEffect(() => { engine.current?.setTempo(bpm); }, [bpm]);
  useEffect(() => { engine.current?.setEasing(easing); }, [easing]);
  useEffect(() => () => { engine.current?.dispose(); }, []);
  const setVoiceField = (voice, field, value) => setSettings(old => ({ ...old, [voice]: { ...old[voice], [field]: value } }));
  const hearFx = useCallback(async voice => {
    if (sceneRef.current.settings[voice]?.muted) { setMessage(`${VOICE_NAMES[voice]} / MUTED`); return; }
    try {
      const a = await ready();
      const note = sceneRef.current.score[voice].find(step => step.notes.length)?.notes || (voice === 'nature' ? ['C3'] : ['C5']);
      a.preview(voice, note);
      setMessage(`${VOICE_NAMES[voice]} / FX PREVIEW`);
    } catch { }
  }, [ready]);

  const selectStep = useCallback(async (voice, index) => {
    setActiveVoice(voice); setSelected({ voice, index }); setMessage(`${VOICE_NAMES[voice]} / STEP ${String(index + 1).padStart(2, '0')}`);
    try { const a = await ready(); a.preview(voice, sceneRef.current.score[voice][index].notes); } catch { }
  }, [ready]);
  const selectRest = (voice, index) => setScore(old => toggleRest(old, voice, index));
  const mod = (voice, mode) => {
    const updated = mutate(sceneRef.current.score, voice, mode);
    // Generate RANDOM exactly once; preview, UI and transport must share the same notes.
    sceneRef.current = { ...sceneRef.current, score: updated };
    setScore(updated);
    engine.current?.updateScore(updated);
    setActiveVoice(voice);
    setFeedback({ voice, mode, stamp: Date.now() });
    setMessage(`${VOICE_NAMES[voice]} / ${mode.toUpperCase()}`);
    const nextNote = updated[voice]?.[engine.current?.index ?? 0]?.notes;
    if (nextNote?.length) engine.current?.preview(voice, nextNote);
  };
  useEffect(() => { if (!feedback) return; const id = setTimeout(() => setFeedback(null), 1150); return () => clearTimeout(id); }, [feedback]);
  // Refs keep global keyboard listeners up to date without reattaching on every tick.
  const actions = useRef({});
  actions.current = { play, stop, playing, openEditor, activeVoice, selected, octave, score, easing, settings, ready };
  useEffect(() => {
    const down = async e => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || e.target?.getAttribute?.('role') === 'slider') return;
      if (e.repeat && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const a = actions.current; const key = e.key.toLowerCase();
      if (e.code === 'Space') { e.preventDefault(); if (a.playing) a.stop(); else await a.play(); return; }
      if (key === 'e') { e.preventDefault(); setOpenEditor(v => !v); return; }
      if (key === 'escape') { setOpenEditor(false); setSelected(null); return; }
      if (key === 'z' || key === 'x') { setOctave(v => Math.max(-2, Math.min(2, v + (key === 'z' ? -1 : 1)))); return; }
      if (['1', '2', '3'].includes(key)) { setActiveVoice(VOICES[+key - 1]); setSelected(null); return; }
      const voice = a.selected?.voice || a.activeVoice;
      const note = keyboardPitch(key, voice, a.octave);
      if (note) {
        e.preventDefault(); if (keysHeld.current.has(key)) return;
        keysHeld.current.set(key, { voice, note });
        if (a.selected) setScore(old => programNote(old, a.selected.voice, a.selected.index, note, e.shiftKey));
        try { const synth = await a.ready(); if (keysHeld.current.has(key)) synth.noteOn(voice, note); } catch { }
      }
    };
    const up = e => { const key = e.key.toLowerCase(); const note = keysHeld.current.get(key); if (!note) return; engine.current?.noteOff(note.voice, note.note); keysHeld.current.delete(key); };
    const blur = () => { for (const n of keysHeld.current.values()) engine.current?.noteOff(n.voice, n.note); keysHeld.current.clear(); };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); };
  }, []);
  return <main className="console-shell" aria-label="Restricted Waters 2.0 interactive synthesizer">
    <div className="stage-pattern" aria-hidden="true"><DotPattern /></div>
    <div className="console-grid" style={compact ? undefined : { transform: `translate(-50%, -50%) scale(${scale})` }}>
      <header className="project-header">
        <div className="project-name">RESTRICTED WATERS <span>2.0</span></div>

      </header>
      <div className="transport controls-group" role="group" aria-label="Transport controls">
        <button onClick={play} disabled={playing} className={playing ? 'lit' : ''}>PLAY</button>
        <button onClick={stop} disabled={!playing}>STOP</button>
      </div>
      <div className="top-tools controls-group">
        <button onClick={() => setOpenEditor(s => !s)} aria-expanded={openEditor}>EDIT</button>
      </div>
      <StepRail voice="pearl" steps={score.pearl} page={page.pearl} onPage={n => setPage(p => ({ ...p, pearl: n }))} selected={selected} playingStep={playingStep} onSelect={selectStep} onRest={selectRest} />
      <StepRail voice="glass" steps={score.glass} page={page.glass} onPage={n => setPage(p => ({ ...p, glass: n }))} selected={selected} playingStep={playingStep} onSelect={selectStep} onRest={selectRest} />
      <VoiceModule id="nature" number="03" title="ENVIRONMENT" settings={settings.nature} selected={activeVoice === 'nature'} effectsOpen={fxOpen === 'nature'} onSelect={setActiveVoice} onSetting={setVoiceField} onEffects={v => setFxOpen(s => s === v ? null : v)} />
      <VoiceModule id="pearl" number="01" title="PEARL PLUCK" settings={settings.pearl} selected={activeVoice === 'pearl'} effectsOpen={fxOpen === 'pearl'} onSelect={setActiveVoice} onSetting={setVoiceField} onEffects={v => setFxOpen(s => s === v ? null : v)} />
      <VoiceModule id="glass" number="02" title="GLASS KEYS" settings={settings.glass} selected={activeVoice === 'glass'} effectsOpen={fxOpen === 'glass'} onSelect={setActiveVoice} onSetting={setVoiceField} onEffects={v => setFxOpen(s => s === v ? null : v)} />
      <section className="easing-module controls-group" aria-label="Easing controls">
        <div className="module-heading">EASING</div>
        <div className="easing-buttons">
          {['soft', 'snap', 'linear'].map(m => <button key={m} className={easing === m ? 'is-current' : ''} onClick={() => setEasing(m)} aria-pressed={easing === m}>{m.toUpperCase()}</button>)}
        </div>
      </section>
      <section className="tempo-module controls-group" aria-label="Tempo control"><Knob label="BPM" value={bpm} min={55} max={168} step={1} display={bpm} onChange={setBpm} compact /></section>
      <section className="master-module controls-group" aria-label="Master volume control"><Knob label="MASTER" value={settings.master} min={0} max={1} step={.01} display={`${Math.round(settings.master * 100)}%`} onChange={v => setSettings(s => ({ ...s, master: v }))} compact /></section>
      {VOICES.map(voice => <section key={voice} className={`modifier-module modifier-${voice} controls-group`} aria-label={`${voice} sequence transforms`}>
        <div className="module-heading">TRANSFORM</div>
        <div className="modifier-buttons">{['shift', 'reverse', 'frag', 'random'].map(m => <button key={m} className={feedback?.voice === voice && feedback.mode === m ? 'mod-hit' : ''} onClick={() => mod(voice, m)} aria-label={`${voice} ${m} sequence`}>{m.toUpperCase()}</button>)}</div>
      </section>)}
      <button className="mobile-transform-trigger" aria-expanded={mobileTransforms} onClick={() => setMobileTransforms(v => !v)}>TRANSFORM</button>
      <div className="bottom-data" role="status">{message}</div>
    </div>
    <SeaCanvas playing={playing} easing={easing} pulse={fishPulse} bpm={bpm} />
    {compact && mobileTransforms && <div className="mobile-transform-overlay" role="dialog" aria-label="Sequence transformations">
      <button className="mobile-transform-backdrop" onClick={() => setMobileTransforms(false)} aria-label="Close transforms" />
      <div className="mobile-transform-sheet">
        <div className="mobile-sheet-header">TRANSFORM <button onClick={() => setMobileTransforms(false)} aria-label="Close">×</button></div>
        <div className="mobile-transform-lanes">
          {VOICES.map(voice => <section className="mobile-transform-lane" key={voice} aria-label={`${VOICE_NAMES[voice]} transforms`}>
            <div className="mobile-lane-title">{VOICE_NAMES[voice]}</div>
            <div className="mobile-mod-grid">{['shift', 'reverse', 'frag', 'random'].map(m => <button key={m} className={feedback?.voice === voice && feedback.mode === m ? 'mod-hit' : ''} onClick={() => mod(voice, m)}>{m.toUpperCase()}</button>)}</div>
          </section>)}
        </div>
      </div>
    </div>}
    {openEditor && <ScoreDrawer score={score} selected={selected} onClose={() => setOpenEditor(false)} onSelect={selectStep} onRest={selectRest} onNote={(v, i, n) => setScore(old => programNote(old, v, i, n))} onDuration={(v, i) => setScore(old => cycleDuration(old, v, i))} />}
    {audioError && <div className="error-toast" role="alert">{audioError}</div>}
    {fxOpen && <FxDrawer voice={fxOpen} title={VOICE_NAMES[fxOpen]} settings={settings[fxOpen]} onChange={(field, value) => setVoiceField(fxOpen, field, value)} onAudition={() => hearFx(fxOpen)} onClose={() => setFxOpen(null)} />}
  </main>;
}
