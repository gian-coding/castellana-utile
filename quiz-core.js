import {normalize} from './core.js';
export function shuffle(items,random=Math.random){const result=[...items];for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;}
export function makeDeck(items,count=10,random=Math.random){return shuffle(items,random).slice(0,Math.min(count,items.length));}
export function streetName(value){return normalize(value).replace(/^(via|viale|vicolo|piazza|piazzale|largo|corso|strada comunale|strada provinciale|strada|contrada|traversa)\s+/,'');}
// Exact normalized names or explicit source aliases only: no fuzzy acceptance of different people/saints.
export function matchesStreet(answer,street){const a=streetName(answer);return !!a&&[street.name,...(street.aliases||[])].some(x=>streetName(x)===a);}
export function gradeRound(answers){const correct=answers.filter(x=>x.correct).length;return {correct,total:answers.length,percentage:answers.length?Math.round(correct/answers.length*100):0};}
export function distanceToSegment(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy;const t=length?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/length)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);}
export function nearestStreet(point,streets,maxDistance){let closest=null,distance=maxDistance;for(const street of streets)for(const line of street.lines)for(let i=1;i<line.length;i++){const d=distanceToSegment(point,line[i-1],line[i]);if(d<distance){distance=d;closest=street;}}return closest;}
export function bounds(lines){const points=lines.flat();return [Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];}

// Trackpad pinch produces many tiny wheel deltas. Scale by distance, never by event count.
export function wheelZoomFactor(deltaPixels){
 if(!Number.isFinite(deltaPixels))return 1;
 return Math.exp(-Math.max(-40,Math.min(40,deltaPixels))*.0025);
}
export function zoomView(center,scale,factor,anchor=[0,0]){
 const next=Math.max(.025,Math.min(8,scale*factor));
 return {scale:next,center:center.map((value,i)=>value+anchor[i]*(1/scale-1/next))};
}
