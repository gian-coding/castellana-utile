import {bounds,nearestStreet,wheelZoomFactor,zoomView} from './quiz-core.js';
const palette={paper:'#edf0f5',building:'#c8ced9',outline:'#a4afc1',road:'#ffffff',edge:'#9da8ba',park:'#c8d6b7',blue:'#203e9c',red:'#cc4729'};
const roadWidth=kind=>({primary:9,secondary:8,tertiary:7,residential:5.5,unclassified:5.5,living_street:4,pedestrian:4,service:3,footway:1.6,path:1.4,track:2,steps:1.7}[kind]||4);
export class LocalMap {
 constructor(canvas,data,onPick){
  this.canvas=canvas;this.data=data;this.onPick=onPick;this.center=[0,0];this.scale=.4;this.correct=null;this.wrong=null;this.highlight=null;this.reveal=false;this.refs=true;this.pointers=new Map();this.drag=0;this.frame=0;this.wheelFrame=0;this.wheelDelta=0;this.controller=new AbortController();
  const on=(name,fn,opts={})=>canvas.addEventListener(name,fn,{...opts,signal:this.controller.signal});
  on('focus',()=>this.draw());on('blur',()=>this.draw());
  on('pointerdown',e=>{canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,[e.clientX,e.clientY]);this.drag=0;this.last=[e.clientX,e.clientY];});
  on('pointermove',e=>{
   if(!this.pointers.has(e.pointerId))return;
   const old=this.pointers.get(e.pointerId),next=[e.clientX,e.clientY];
   if(this.pointers.size===2){const other=[...this.pointers.entries()].find(([id])=>id!==e.pointerId)[1];const d0=Math.hypot(old[0]-other[0],old[1]-other[1]),d1=Math.hypot(next[0]-other[0],next[1]-other[1]);if(d0>2)this.zoom(d1/d0);this.drag=20;}
   else{const dx=e.clientX-old[0],dy=e.clientY-old[1];this.center[0]-=dx/this.scale;this.center[1]-=dy/this.scale;this.drag+=Math.hypot(dx,dy);}
   this.pointers.set(e.pointerId,next);this.draw();
  });
  on('pointerup',e=>{const click=this.drag<6&&this.pointers.size===1;this.pointers.delete(e.pointerId);if(click){const r=canvas.getBoundingClientRect();this.pick([this.center[0]+(e.clientX-r.left-this.width/2)/this.scale,this.center[1]+(e.clientY-r.top-this.height/2)/this.scale]);}});
  on('pointercancel',e=>this.pointers.delete(e.pointerId));
  on('wheel',e=>{
   if(!e.ctrlKey&&!e.metaKey)return;
   e.preventDefault();
   const rect=canvas.getBoundingClientRect();
   this.wheelDelta+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?this.height:1);
   this.wheelAnchor=[e.clientX-rect.left-this.width/2,e.clientY-rect.top-this.height/2];
   if(!this.wheelFrame)this.wheelFrame=requestAnimationFrame(()=>{
    const delta=this.wheelDelta;this.wheelDelta=0;this.wheelFrame=0;
    this.zoom(wheelZoomFactor(delta),this.wheelAnchor);
   });
  },{passive:false});
  on('keydown',e=>{const d=65/this.scale;const moves={ArrowLeft:[-d,0],ArrowRight:[d,0],ArrowUp:[0,-d],ArrowDown:[0,d]};if(moves[e.key]){e.preventDefault();this.center=this.center.map((v,i)=>v+moves[e.key][i]);this.draw();}if(['+','=','-'].includes(e.key)){e.preventDefault();this.zoom(e.key==='-'?1/1.4:1.4);}if(e.key==='Enter'){e.preventDefault();this.pick(this.center);} });
  this.observer=new ResizeObserver(()=>{const r=canvas.getBoundingClientRect();const initial=!this.width;this.width=r.width;this.height=r.height;const dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);this.dpr=dpr;if(initial&&this.lastFit)this.fit(...this.lastFit);else this.draw();});this.observer.observe(canvas);
 }
 destroy(){this.observer.disconnect();this.controller.abort();cancelAnimationFrame(this.frame);cancelAnimationFrame(this.wheelFrame);}
 pick(point){if(this.reveal||!this.onPick)return;const street=nearestStreet(point,this.data.streets,14/this.scale);this.onPick(street);}
 zoom(factor,anchor=[0,0]){const next=zoomView(this.center,this.scale,factor,anchor);this.center=next.center;this.scale=next.scale;this.draw();}
 fit(lines,padding=1.35,minWidth=900){this.lastFit=[lines,padding,minWidth];const b=bounds(lines),w=Math.max(b[2]-b[0],minWidth),height=Math.max(b[3]-b[1],minWidth*.65);this.center=[(b[0]+b[2])/2,(b[1]+b[3])/2];this.scale=Math.min((this.width||900)/(w*padding),(this.height||520)/(height*padding));this.draw();}
 focusStreet(street,mode){this.highlight=mode==='name'?street.id:null;this.correct=null;this.wrong=null;this.reveal=false;if(mode==='name')this.fit(street.lines,1.6,500);else if(street.scope==='urbano')this.city();else this.fit(this.data.boundary,1.05,1000);}
 showAnswer(correct,wrong){this.correct=correct.id;this.wrong=wrong?.id;this.highlight=null;this.reveal=true;this.fit([...correct.lines,...(wrong?.lines||[])],1.5,600);}
 city(){this.fit([[[-1800,-1800],[1800,1800]]],1.05,1000);}
 focusLandmark(index){this.center=[...this.data.landmarks[index].point];this.scale=.8;this.draw();}
 draw(){cancelAnimationFrame(this.frame);this.frame=requestAnimationFrame(()=>this.paint());}
 paint(){
  if(!this.width)return;const ctx=this.canvas.getContext('2d'),w=this.width,height=this.height,s=this.scale;ctx.setTransform(this.dpr,0,0,this.dpr,0,0);ctx.fillStyle=palette.paper;ctx.fillRect(0,0,w,height);
  const xy=p=>[(p[0]-this.center[0])*s+w/2,(p[1]-this.center[1])*s+height/2];
  const path=(points,close=false)=>{ctx.beginPath();points.forEach((p,i)=>{const q=xy(p);i?ctx.lineTo(...q):ctx.moveTo(...q);});if(close)ctx.closePath();};
  const visible=points=>{let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;for(const p of points){minX=Math.min(minX,p[0]);maxX=Math.max(maxX,p[0]);minY=Math.min(minY,p[1]);maxY=Math.max(maxY,p[1]);}const l=this.center[0]-w/s/2,r=this.center[0]+w/s/2,t=this.center[1]-height/s/2,b=this.center[1]+height/s/2;return maxX>=l&&minX<=r&&maxY>=t&&minY<=b;};
  ctx.fillStyle=palette.park;for(const p of this.data.parks)if(visible(p)){path(p,true);ctx.fill();}
  if(s>.18){ctx.fillStyle=palette.building;ctx.strokeStyle=palette.outline;ctx.lineWidth=.45;for(const p of this.data.buildings)if(visible(p)){path(p,true);ctx.fill();if(s>.75)ctx.stroke();}}
  ctx.lineJoin='round';ctx.lineCap='round';
  const roads=this.data.roads.filter(r=>visible(r.points));
  for(const edge of [true,false])for(const r of roads){const rw=Math.max(r.kind==='footway'?1:1.8,roadWidth(r.kind)*s);ctx.strokeStyle=edge?palette.edge:palette.road;ctx.lineWidth=rw+(edge?1.1:0);path(r.points);ctx.stroke();}
  ctx.strokeStyle='#868678';ctx.lineWidth=2;ctx.setLineDash([6,5]);for(const p of this.data.rail)if(visible(p)){path(p);ctx.stroke();}ctx.setLineDash([]);
  ctx.strokeStyle='#7c806c';ctx.lineWidth=1;ctx.setLineDash([3,7]);for(const p of this.data.boundary){path(p);ctx.stroke();}ctx.setLineDash([]);
  for(const street of this.data.streets){const color=street.id===this.correct?'#237255':street.id===this.wrong?palette.red:street.id===this.highlight?palette.blue:null;if(!color)continue;for(const line of street.lines){path(line);ctx.strokeStyle='#fffdf3';ctx.lineWidth=10;ctx.stroke();ctx.strokeStyle=color;ctx.lineWidth=6;ctx.stroke();}}
  const labels=[];
  if(this.refs)for(const landmark of [...this.data.landmarks].sort((a,b)=>(a.kind==='church')-(b.kind==='church'))){
   const p=xy(landmark.point);if(p[0]<0||p[0]>w||p[1]<0||p[1]>height)continue;
   const color=landmark.kind==='park'?'#3d6650':landmark.kind==='townhall'?palette.blue:'#875634';
   ctx.fillStyle='#fffdf3';ctx.beginPath();ctx.arc(...p,9,0,Math.PI*2);ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();ctx.fillStyle=color;ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.fillText(landmark.kind==='park'?'♣':landmark.kind==='townhall'?'M':'✝',p[0],p[1]+4);
   const text=landmark.name.replace('Chiesa di ','').replace('Chiesa Rettoria ','').replace(' o Chiesa Madre','').replace('Convento della ','');ctx.font='bold 12px Arial';ctx.textAlign='left';const tw=Math.min(ctx.measureText(text).width+12,w-16),th=23;
   let label;
   for(const [dx,dy] of [[13,-12],[13,9],[-tw-13,-12],[-tw-13,9],[13,-39],[13,34],[-tw-13,-39],[-tw-13,34]]){
    const x=Math.max(5,Math.min(w-tw-5,p[0]+dx)),y=Math.max(3,Math.min(height-th-3,p[1]+dy));const box=[x,y,tw,th];
    if(!labels.some(b=>x<b[0]+b[2]+4&&x+tw>b[0]-4&&y<b[1]+b[3]+3&&y+th>b[1]-3)){label=box;break;}
   }
   if(label){labels.push(label);ctx.fillStyle='#fffdf4f2';ctx.fillRect(...label);ctx.fillStyle=color;ctx.fillText(text,label[0]+6,label[1]+16,tw-12);}
  }
  // Keep the answer geometry above landmark labels, including very short alleys.
  // A small unlabelled dot makes a tiny highlighted street discoverable without revealing its name.
  for(const street of this.data.streets){
   const color=street.id===this.correct?'#237255':street.id===this.wrong?palette.red:street.id===this.highlight?palette.blue:null;
   if(!color)continue;
   let middle=null,length=0;
   for(const line of street.lines){
    path(line);ctx.strokeStyle='#fffdf3';ctx.lineWidth=10;ctx.stroke();ctx.strokeStyle=color;ctx.lineWidth=6;ctx.stroke();
    for(let i=1;i<line.length;i++){const d=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);if(d>length){length=d;middle=[(line[i][0]+line[i-1][0])/2,(line[i][1]+line[i-1][1])/2];}}
   }
   if(middle&&length*s<30){const p=xy(middle);ctx.fillStyle=color;ctx.strokeStyle='#fffdf3';ctx.lineWidth=3;ctx.beginPath();ctx.arc(...p,7,0,Math.PI*2);ctx.fill();ctx.stroke();}
  }
  // Visible keyboard reticle: arrows pan, Enter selects the nearest road at its centre.
  if(document.activeElement===this.canvas&&!this.reveal&&this.onPick){ctx.strokeStyle=palette.blue;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(w/2-10,height/2);ctx.lineTo(w/2+10,height/2);ctx.moveTo(w/2,height/2-10);ctx.lineTo(w/2,height/2+10);ctx.stroke();}
  const units=[20,50,100,200,500,1000,2000,5000].filter(n=>n*s<140).pop()||20;ctx.fillStyle='#fffdf4e8';ctx.fillRect(12,height-39,units*s+22,27);ctx.strokeStyle='#333c30';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(22,height-26);ctx.lineTo(22+units*s,height-26);ctx.stroke();ctx.fillStyle='#333c30';ctx.font='10px Arial';ctx.textAlign='left';ctx.fillText(units>=1000?units/1000+' km':units+' m',22,height-15);
  ctx.fillStyle=palette.blue;ctx.font='bold 13px Arial';ctx.textAlign='right';ctx.fillText('N ↑',w-15,24);
 }
}
