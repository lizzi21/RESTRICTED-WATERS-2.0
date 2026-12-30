import React, { useEffect, useRef } from 'react';

// Only the traveller is rendered in this layer. Nothing else crosses the artwork.
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
function drawTraveller(ctx, x, y, angle, time, velocity, pulse) {
  const wave = Math.sin(time * (7.2 + velocity * .42));
  const tail = Math.sin(time * (8.5 + velocity * .48) - 1.25);
  const fin = Math.sin(time * 7.3 + .9);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const glow = Math.min(1, .5 + pulse * .55);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.shadowColor = '#faffff';
  ctx.shadowBlur = 21 + 10 * glow;
  ctx.fillStyle = `rgba(255,255,255,${.21 + glow * .11})`;
  ctx.beginPath();ctx.ellipse(-3, 0, 27, 11, 0, 0, Math.PI * 2);ctx.fill();ctx.restore();
  // The tail is attached to the bending rear section, not a static sprite.
  const bend = wave * 4.5;
  ctx.save();ctx.translate(-23,bend);ctx.rotate(tail*.16);
  const membrane = ctx.createLinearGradient(-42,-30,3,7);
  membrane.addColorStop(0,'rgba(249,252,255,.065)');
  membrane.addColorStop(.52,'rgba(241,250,255,.34)');
  membrane.addColorStop(1,'rgba(255,255,255,.72)');
  ctx.fillStyle=membrane;ctx.strokeStyle='rgba(248,252,255,.33)';ctx.lineWidth=.6;
  ctx.beginPath();ctx.moveTo(2,0);ctx.bezierCurveTo(-13,-6,-29,-24-tail*4,-47,-30-tail*4);
  ctx.quadraticCurveTo(-35,-7,-31,0);ctx.quadraticCurveTo(-35,7,-47,30-tail*4);
  ctx.bezierCurveTo(-29,24-tail*4,-13,6,2,0);ctx.fill();ctx.stroke();ctx.restore();
  for(const side of [-1,1]){
    const flap = side*fin*4;
    ctx.save();ctx.translate(1,side*7);
    ctx.fillStyle='rgba(240,249,255,.21)';ctx.strokeStyle='rgba(249,252,255,.3)';ctx.lineWidth=.55;
    ctx.beginPath();ctx.moveTo(0,0);
    ctx.bezierCurveTo(-10,side*(15+flap),-21,side*(25+flap),-6,side*(29+flap));
    ctx.quadraticCurveTo(10,side*18,0,0);ctx.fill();ctx.stroke();ctx.restore();
  }
  const body=ctx.createRadialGradient(13,-6,2,-3,1,39);
  body.addColorStop(0,'rgba(255,255,255,1)');body.addColorStop(.51,'rgba(255,250,247,.98)');
  body.addColorStop(.84,'rgba(246,250,255,.78)');body.addColorStop(1,'rgba(234,244,251,.4)');
  ctx.fillStyle=body;ctx.strokeStyle='rgba(255,255,255,.46)';ctx.lineWidth=.5;
  ctx.beginPath();ctx.moveTo(27,0);ctx.bezierCurveTo(22,-12,6,-14,-13,-10);
  ctx.quadraticCurveTo(-21,-6+bend*.23,-25,bend);
  ctx.quadraticCurveTo(-21,6+bend*.23,-13,10);
  ctx.bezierCurveTo(6,14,22,12,27,0);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#192025';for(const side of [-1,1]){ctx.beginPath();ctx.arc(18,side*4.5,1.05,0,Math.PI*2);ctx.fill();}
  ctx.restore();
}
export default function SeaCanvas({playing, easing, pulse=0, bpm=102}) {
  const canvasRef=useRef(null);
  const animation=useRef({playing,easing,pulse,bpm});
  useEffect(()=>{animation.current={playing,easing,pulse,bpm};},[playing,easing,pulse,bpm]);
  useEffect(()=>{
    const canvas=canvasRef.current;const ctx=canvas.getContext('2d');
    const fish={x:.49,y:.63,heading:-.3,vx:0,vy:0,tx:.6,ty:.5,timer:0,tempo:1,motionTime:0};
    const keys=new Set();let w=0,h=0,raf=0,previous=0,alive=true;
    function resize(){const rect=canvas.getBoundingClientRect();w=rect.width;h=rect.height;const dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);}
    resize();const observer=new ResizeObserver(resize);observer.observe(canvas);
    function down(e){if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
      if(e.target instanceof HTMLElement&&e.target.closest('input,button,select,[role="slider"]'))return;
      keys.add(e.key);e.preventDefault();}
    function up(e){keys.delete(e.key);}
    function loop(ms){if(!alive)return;const dt=Math.min(.04,previous?(ms-previous)/1000:1/60);previous=ms;
      const a=animation.current;
      // Ease toward BPM-driven motion instead of jumping to a new speed.
      const targetTempo=clamp(a.bpm/102, .58, 1.7);
      fish.tempo+=(targetTempo-fish.tempo)*Math.min(1,dt*1.9);
      const travelTempo=fish.tempo*(a.playing?1:.76);
      fish.motionTime+=dt*(.40+travelTempo*.80);
      const time=fish.motionTime;
      ctx.clearRect(0,0,w,h);
      let ix=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0);
      let iy=(keys.has('ArrowDown')?1:0)-(keys.has('ArrowUp')?1:0);
      if(ix||iy){const n=Math.hypot(ix,iy);fish.vx+=(ix/n*.21*travelTempo-fish.vx)*Math.min(1,dt*4.4);fish.vy+=(iy/n*.28*travelTempo-fish.vy)*Math.min(1,dt*4.4);fish.timer=1.6;}
      else{
        fish.timer-=dt*travelTempo;if(fish.timer<=0){fish.tx=.12+Math.random()*.76;fish.ty=.17+Math.random()*.69;fish.timer=1.8+Math.random()*3.2;}
        const dx=fish.tx-fish.x,dy=fish.ty-fish.y,dist=Math.hypot(dx,dy);
        const smoothing={soft:1.75,linear:3.1,snap:6.5}[a.easing]||1.75;
        fish.vx+=(dx/(dist||1)*Math.min(.18,dist*.32)*travelTempo-fish.vx)*Math.min(1,dt*smoothing);
        fish.vy+=(dy/(dist||1)*Math.min(.20,dist*.32)*travelTempo-fish.vy)*Math.min(1,dt*smoothing);
      }
      fish.x=clamp(fish.x+fish.vx*dt,.052,.945);fish.y=clamp(fish.y+fish.vy*dt,.10,.9);
      const angle=Math.atan2(fish.vy*h,fish.vx*w);
      let d=angle-fish.heading;while(d>Math.PI)d-=Math.PI*2;while(d< -Math.PI)d+=Math.PI*2;
      fish.heading+=d*Math.min(1,dt*(3.0+fish.tempo*.9));
      const vel=Math.hypot(fish.vx*w,fish.vy*h)/100;
      drawTraveller(ctx,fish.x*w,fish.y*h,fish.heading,time,vel,a.playing?.4+a.pulse*.55:.2);
      raf=requestAnimationFrame(loop);
    }
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);
    raf=requestAnimationFrame(loop);
    return()=>{alive=false;cancelAnimationFrame(raf);observer.disconnect();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);};
  },[]);
  return <canvas ref={canvasRef} className="sea-canvas" aria-hidden="true"/>;
}
