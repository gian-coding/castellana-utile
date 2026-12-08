import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pharmacySnapshot,pagineGialleUrl,wasteEntries,validAnchor} from '../services-core.js';
import {makeDeck,matchesStreet,gradeRound,nearestStreet,distanceToSegment,wheelZoomFactor,zoomView} from '../quiz-core.js';
const load=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)));
const services=load('services'),map=load('streets'),trivia=load('trivia');
const profile=id=>services.waste.calendars.find(p=>p.id===id);
test('pharmacy snapshot expires and never reuses another date or an old turn',()=>{
 assert.equal(pharmacySnapshot(services.pharmacies,'2026-12-01').records.filter(r=>r.observation?.turnPlusOpeningAsPublished).length,1);
 assert.equal(pharmacySnapshot(services.pharmacies,'2026-12-07').records.filter(r=>r.observation?.turnPlusOpeningAsPublished).length,2);
 for(const date of ['2026-11-30','2026-12-12','2027-12-01','2026-02-30']){const snapshot=pharmacySnapshot(services.pharmacies,date);assert.equal(snapshot.inWindow,false);assert.ok(snapshot.records.every(r=>r.observation===null));}
});
test('urban guide exposure days become next-day collections; historic centre stays same morning',()=>{
 const urban=wasteEntries(profile('domestiche-centro'),'2026-12-06',1);
 assert.equal(urban.find(x=>x.material==='organico').collectionDate,'2026-12-07');
 assert.equal(urban.find(x=>x.material==='organico').start,'21:00');
 assert.equal(urban.find(x=>x.material==='vetro').uncertain,true);
 const historic=wasteEntries(profile('domestiche-centro-storico'),'2026-12-07',1).find(x=>x.material==='organico');
 assert.equal(historic.exposureDate,historic.collectionDate);assert.equal(historic.start,'06:00');assert.equal(historic.end,'09:00');
});
test('agro phase is unknown until independently confirmed; domestic organics are composted',()=>{
 const p=profile('domestiche-agro-e1-e2-e3'),rule=p.rules.find(r=>r.material==='carta_e_cartone');
 assert.equal(validAnchor('2026-12-08',rule),false);assert.equal(validAnchor('2026-12-07',rule),true);
 const unknown=wasteEntries(p,'2026-12-06',15);
 assert.ok(unknown.filter(x=>['vetro','carta_e_cartone'].includes(x.material)).every(x=>x.uncertain));
 assert.ok(unknown.every(x=>x.material!=='organico'));
 const known=wasteEntries(p,'2026-12-06',16,{carta_e_cartone:'2026-12-07',vetro:'2026-12-14'});
 assert.deepEqual(known.filter(x=>x.material==='carta_e_cartone').map(x=>x.collectionDate),['2026-12-07','2026-12-21']);
 assert.deepEqual(known.filter(x=>x.material==='vetro').map(x=>x.collectionDate),['2026-12-14']);
});
test('business agro organic pickup and overnight business urban exposure are handled',()=>{
 const rural=wasteEntries(profile('aziende-agro-e4-e5-e6'),'2026-12-06',1).find(x=>x.material==='organico');
 assert.equal(rural.collectionDate,'2026-12-07');assert.equal(rural.exposureDate,'2026-12-06');
 const urban=wasteEntries(profile('aziende-urbano'),'2026-12-06',1).find(x=>x.material==='organico');
 assert.equal(urban.start,'21:00');assert.equal(urban.end,'06:00');assert.equal(urban.endDate,'2026-12-07');
});
test('decks do not repeat or mutate the source; score counts actual answers only',()=>{
 const source=Array.from({length:339},(_,id)=>({id}));const before=[...source];
 const all=makeDeck(source,339,()=>.4);assert.equal(new Set(all.map(x=>x.id)).size,339);assert.deepEqual(source,before);assert.notDeepEqual(all,source);
 assert.equal(makeDeck([1,2],10).length,2);assert.deepEqual(gradeRound([{correct:true},{correct:false},{correct:false}]),{correct:1,total:3,percentage:33});
 assert.equal(gradeRound([]).percentage,0);
});
test('written names accept accents, case, punctuation and optional prefixes but not a different person',()=>{
 assert.ok(matchesStreet('  nicolò DE BELLIS ',{name:'Via Nicolò de Bellis'}));
 assert.ok(matchesStreet('Corso G. Garibaldi',{name:'Corso Giuseppe Garibaldi',aliases:['Corso G. Garibaldi']}));
 assert.equal(matchesStreet('Via Giuseppe Mazzini',{name:'Via Giuseppe Garibaldi'}),false);
 assert.equal(matchesStreet('',{name:'Via Roma'}),false);
 assert.equal(matchesStreet('San Francesco',{name:'Via San Francesco da Paola'}),false);
});
test('road picking uses segment distance, including short and zero-length segments',()=>{
 assert.equal(distanceToSegment([5,3],[0,0],[10,0]),3);assert.equal(distanceToSegment([3,4],[0,0],[0,0]),5);
 const streets=[{id:'a',lines:[[[0,0],[10,0]]]},{id:'b',lines:[[[0,10],[10,10]]]}];
 assert.equal(nearestStreet([4,8],streets,3).id,'b');assert.equal(nearestStreet([40,80],streets,3),null);
});
test('local map has unique named geometry across the municipality and real primary landmarks',()=>{
 assert.equal(map.boundaryRelation,40791);assert.ok(map.streets.length>=300);assert.equal(new Set(map.streets.map(s=>s.id)).size,map.streets.length);
 assert.ok(map.streets.some(s=>s.scope==='agro'));assert.ok(map.streets.some(s=>s.scope==='urbano'));
 for(const street of map.streets){assert.ok(street.name&&street.osmWayIds.length);assert.ok(street.lines.every(l=>l.length>1&&l.every(p=>p.length===2&&p.every(Number.isFinite))));}
 for(const kind of ['townhall','park','church'])assert.ok(map.landmarks.some(l=>l.kind===kind));
 assert.ok(map.landmarks.some(l=>l.name.includes('Tacconi')));assert.ok(map.buildings.length>1000);
});
test('each cultural question has four distinct choices, an explanation and a documented source',()=>{
 const ids=new Set();assert.ok(trivia.questions.length>=30);
 for(const q of trivia.questions){assert.ok(!ids.has(q.id));ids.add(q.id);assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);assert.ok(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4);assert.ok(q.explanation.length>30);assert.ok(trivia.sources.some(s=>s.id===q.sourceId&&(s.url?.startsWith('https://')||s.kind==='local-knowledge')));}
});

test('Mac trackpad zoom follows gesture distance with bounded, symmetric increments',()=>{
 assert.equal(wheelZoomFactor(0),1);
 assert.ok(wheelZoomFactor(-1)>1&&wheelZoomFactor(-1)<1.003);
 assert.ok(Math.abs(wheelZoomFactor(8)*wheelZoomFactor(-8)-1)<1e-12);
 assert.ok(wheelZoomFactor(-10000)<1.11);
 assert.ok(wheelZoomFactor(10000)>.9);
 assert.ok(wheelZoomFactor(-1)**100<1.3);
 assert.equal(wheelZoomFactor(NaN),1);
});
test('zoom keeps the point beneath the cursor fixed, including at scale limits',()=>{
 for(const factor of [1.1,.9,1000,.00001]){
  const center=[125,-90],scale=.5,anchor=[200,-100];
  const next=zoomView(center,scale,factor,anchor);
  for(let i=0;i<2;i++)assert.ok(Math.abs((center[i]+anchor[i]/scale)-(next.center[i]+anchor[i]/next.scale))<1e-9);
  assert.ok(next.scale>=.025&&next.scale<=8);
 }
});


test('PagineGialle snapshots use exact dates, preserve missing entries and expire independently from on-call data',()=>{
 const pharmacy={sourceWindowStart:'2026-12-01',sourceWindowEnd:'2026-12-11',records:[{id:'one',observations:[{date:'2026-12-06',openingAsPublished:'Chiusa',turnPlusOpeningAsPublished:''}]}],pagineGialle:{windowStart:'2026-12-02',windowEnd:'2026-12-08',days:[{date:'2026-12-05',entries:[{pharmacyId:'one',hoursAsPublished:'08:30–13:00'}]},{date:'2026-12-06',entries:[]}]}};
 assert.equal(pharmacySnapshot(pharmacy,'2026-12-05').records[0].pagineGialle.hoursAsPublished,'08:30–13:00');
 const absent=pharmacySnapshot(pharmacy,'2026-12-06');
 assert.ok(absent.listingDay);assert.equal(absent.records[0].pagineGialle,null);
 for(const day of ['2026-12-04','2026-12-12','2027-12-05','2026-02-30']){
  const state=pharmacySnapshot(pharmacy,day);assert.equal(state.listingDay,null);assert.equal(state.records[0].pagineGialle,null);
 }
 delete pharmacy.pagineGialle;
 assert.equal(pharmacySnapshot(pharmacy,'2026-12-06').records[0].observation.openingAsPublished,'Chiusa');
 assert.equal(pagineGialleUrl('2027-01-01'),'https://www.paginegialle.it/farmacie-turno/castellana_grotte_(ba)/01-01-2027/DAYTIME');
 assert.equal(pagineGialleUrl('2026-02-30'),'#');
});
