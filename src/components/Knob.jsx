import React, { useRef } from 'react';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/** A continuous 360° dial: its spoke touches the ring at every angle. */
export default function Knob({label,value,onChange,min=0,max=1,step=.01,display,compact=false}){
  const dragging=useRef(false);
  const fraction=clamp((value-min)/(max-min),0,1);
  const change=v=>onChange(clamp(Math.round(v/step)*step,min,max));
  function point(e){
    const r=e.currentTarget.getBoundingClientRect();
    const cx=r.left+r.width/2,cy=r.top+r.height/2;
    const angle=(Math.atan2(e.clientX-cx,cy-e.clientY)+Math.PI*2)%(Math.PI*2);
    change(min+(angle/(Math.PI*2))*(max-min));
  }
  function down(e){if(e.button!==0)return;e.preventDefault();dragging.current=true;e.currentTarget.setPointerCapture(e.pointerId);point(e);}
  function move(e){if(dragging.current)point(e);}
  function up(){dragging.current=false;}
  function keys(e){
    if(e.key==='ArrowRight'||e.key==='ArrowUp'){e.preventDefault();change(value+step*(e.shiftKey?10:1));}
    else if(e.key==='ArrowLeft'||e.key==='ArrowDown'){e.preventDefault();change(value-step*(e.shiftKey?10:1));}
    else if(e.key==='Home'){e.preventDefault();change(min);}
    else if(e.key==='End'){e.preventDefault();change(max);}
  }
  return <div className={`knob-control ${compact?'knob-compact':''}`}>
    <svg viewBox="0 0 100 100" className="knob-dial" role="slider" tabIndex={0} aria-label={label}
      aria-valuemin={min} aria-valuemax={max} aria-valuenow={Number(value.toFixed(3))} aria-valuetext={String(display??value)}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}
      onKeyDown={keys} onDoubleClick={()=>change((min+max)/2)}>
      <circle cx="50" cy="50" r="47" fill="rgba(0,0,0,.03)" stroke="rgba(247,249,249,.93)" strokeWidth="1.7"/>
      <line x1="50" y1="50" x2="50" y2="3" stroke="rgba(247,249,249,.95)" strokeWidth="1.65" transform={`rotate(${fraction*360} 50 50)`}/>
    </svg>
    <output className="knob-readout">{display??Math.round(value*100)}</output>
    <span className="knob-name">{label}</span>
  </div>;
}
