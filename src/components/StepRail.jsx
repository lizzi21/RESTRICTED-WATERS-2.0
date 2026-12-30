import React from 'react';
export default function StepRail({voice,steps,page,onPage,playingStep,selected,onSelect,onRest}){
  return <aside className={`step-rail step-${voice}`} aria-label={`${voice} sequence steps`}>
    <div className="rail-list">
      {steps.slice(page*8,page*8+8).map((step,i)=>{
        const index=i+page*8;
        return <button key={index} className={`step-unit ${playingStep===index?'is-playing':''} ${selected?.voice===voice&&selected.index===index?'is-selected':''} ${!step.notes.length?'is-rest':''}`}
          title="Click to select/preview; right-click to rest; A–K to program" onClick={()=>onSelect(voice,index)} onContextMenu={e=>{e.preventDefault();onRest(voice,index)}}>
          <span className="step-index">{String(index+1).padStart(2,'0')}</span>
          <span className="step-note">{step.notes.length?step.notes.join('+'):'—'}</span>
          <span className="step-duration">{step.duration}</span>
        </button>;
      })}
    </div>
    <button className="rail-page" onClick={()=>onPage((page+1)%2)} aria-label={`Show steps ${page===0?'9–16':'1–8'} of ${voice}`} title="Switch between steps 1–8 and 9–16"><svg aria-hidden="true" width="13" height="12" viewBox="0 0 16 16" fill="none" style={{display:"block",margin:"0 auto"}}><path d="M2 5h11m0 0-3-3m3 3-3 3M14 11H3m0 0 3-3m-3 3 3 3" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
  </aside>;
}
