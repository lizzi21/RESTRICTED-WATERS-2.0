import React from 'react';
import Knob from './Knob.jsx';
const CONTROLS={
  pearl:[{label:'TONE',key:'tone'},{label:'REVERB',key:'reverb'}],
  glass:[{label:'SMOOTH',key:'tone'},{label:'DISPLAY',key:'reverb'}],
  nature:[{label:'SMOOTH',key:'tone'},{label:'DISPLAY',key:'density'}],
};
export default function VoiceModule({id,number,title,settings,selected,effectsOpen=false,onSelect,onSetting,onEffects}){
  return <section className={`voice-module voice-${id} ${selected?'is-active':''}`} aria-label={`${title} voice`}>
    <div className="voice-heading">
      <button className="voice-power" aria-label={`${title} ${settings.muted?'enable':'mute'}`} title="Mute / unmute" aria-pressed={!settings.muted} onClick={()=>onSetting(id,'muted',!settings.muted)}><span className={settings.muted?'off':''}/></button>
      <button className="voice-name" title="Open advanced effects" aria-expanded={effectsOpen} aria-controls={`fx-${id}`} onClick={()=>{onSelect(id);onEffects(id)}}>{title}</button>
      <button className={`voice-fx ${effectsOpen?'is-open':''}`} title={`Open ${title} effects`} aria-label={`${title} effects`} aria-expanded={effectsOpen} aria-controls={`fx-${id}`} onClick={()=>{onSelect(id);onEffects(id)}}>FX</button>
    </div>
    <span className="voice-index">CH {number}</span>
    <div className="voice-knobs">
      {CONTROLS[id].map(c=><Knob key={c.key} label={c.label} value={settings[c.key]} onChange={v=>onSetting(id,c.key,v)} display={Math.round(settings[c.key]*100)} />)}
    </div>
    <div className="voice-faders">
      <div className="fader-row"><label htmlFor={`${id}-level`}>LEVEL</label><input id={`${id}-level`} aria-label={`${title} level`} type="range" min="0" max="1" step="0.01" value={settings.level} onChange={e=>onSetting(id,'level',+e.target.value)}/></div>
      <div className="fader-row"><label htmlFor={`${id}-pan`}>PAN</label><input id={`${id}-pan`} aria-label={`${title} stereo pan`} type="range" min="-1" max="1" step="0.01" value={settings.pan} onChange={e=>onSetting(id,'pan',+e.target.value)}/></div>
    </div>
  </section>;
}
