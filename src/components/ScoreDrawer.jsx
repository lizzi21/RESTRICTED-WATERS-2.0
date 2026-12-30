import React from 'react';
import { PITCHES, VOICES } from '../music/score.js';
const LABELS={pearl:'01  PEARL PLUCK',glass:'02  GLASS KEYS',nature:'03  ENVIRONMENT'};
export default function ScoreDrawer({score,selected,onSelect,onClose,onRest,onNote,onDuration}){
  const focus=selected ? score[selected.voice][selected.index] : null;
  return <section className="score-drawer" aria-label="Edit score">
    <header className="score-header"><span>EDIT SCORE <i>/</i> LIVE 16-STEP PARTITURE</span><button onClick={onClose} aria-label="Close score editor">CLOSE ×</button></header>
    <div className="score-lanes">
      {VOICES.map(v=><div className="score-lane" key={v}><div className="score-lane-label">{LABELS[v]}</div><div className="score-grid">
        {score[v].map((s,i)=><button key={i} className={`score-cell ${selected?.voice===v&&selected.index===i?'score-selected':''} ${s.notes.length?'has-note':''}`}
          onClick={()=>onSelect(v,i)} onContextMenu={e=>{e.preventDefault();onRest(v,i)}} aria-label={`${v} step ${i+1} ${s.notes.join(' ')||'rest'}`} title="Click to edit; right-click to toggle rest">
          <span>{i+1}</span><strong>{s.notes[0]||'—'}</strong></button>)}
      </div></div>)}
    </div>
    <footer className="score-footer">
      {selected && focus ? <>
        <span className="inspector-index">{selected.voice.toUpperCase()} / {String(selected.index+1).padStart(2,'0')}</span>
        <label className="inspector-select">NOTE
          <select aria-label="Selected step note" value={focus.notes[0]||''} onChange={e=>{if(e.target.value)onNote(selected.voice,selected.index,e.target.value);else if(focus.notes.length)onRest(selected.voice,selected.index)}}>
            <option value="">REST</option>{PITCHES[selected.voice].map(n=><option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <button onClick={()=>onDuration(selected.voice,selected.index)}>LENGTH {focus.duration}</button>
        <button onClick={()=>onRest(selected.voice,selected.index)}>{focus.notes.length?'REST':'RESTORE'}</button>
        <span className="editor-hint">A–K write notes · SHIFT+A–K builds chords · right-click = rest</span>
      </> : <span className="editor-hint">SELECT A STEP ABOVE TO EDIT NOTES AND DURATION.</span>}
    </footer>
  </section>;
}
