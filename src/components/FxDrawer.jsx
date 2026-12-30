import React from 'react';
const CONTROLS=[
  {key:'cutoff',label:'CUTOFF',hint:'Frequency · tone shaping'},
  {key:'resonance',label:'RES',hint:'Filter resonance'},
  {key:'modRate',label:'RATE',hint:'Movement speed'},
  {key:'modDepth',label:'DEPTH',hint:'Tremolo strength'},
];
export default function FxDrawer({voice,title,settings,onChange,onAudition,onClose}){
  return <section id={`fx-${voice}`} className="fx-drawer" role="dialog" aria-modal="false" aria-label={`${title} modulation and filtering`}>
    <header><span>{title} / EFFECTS</span><button aria-label="Close effects" onClick={onClose}>×</button></header>
    <div className="fx-route">VCO <span>○──────○</span> VCF <span>○──────○</span> AMP</div>
    <div className="fx-grid">{CONTROLS.map(c=><label key={c.key} title={c.hint}>{c.label}
      <input aria-label={`${title} ${c.label}`} type="range" min="0" max="1" step="0.01" value={settings[c.key]??0} onChange={e=>onChange(c.key,+e.target.value)}/>
      <output>{Math.round((settings[c.key]??0)*100)}%</output>
    </label>)}</div>
    <div className="fx-footer">
      <span className="fx-note">LIVE FILTER + MODULATION / CH {voice==='pearl'?'01':voice==='glass'?'02':'03'}<small>PLAY OR HEAR TO TEST CHANGES</small></span>
      <button type="button" className="fx-hear" disabled={Boolean(settings.muted)} title={settings.muted?"Unmute voice to hear effects":"Preview the voice with current effects"} onClick={onAudition}>HEAR</button>
    </div>
  </section>;
}
