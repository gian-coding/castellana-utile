import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {dateKey,addDays,isDateKey,isStale,wasteForTonight,wasteCalendar,validWasteSchedule,upcomingEvents,searchItems,safeUrl,escapeHTML,calendarFile,validateData} from '../core.js';

test('Rome day boundaries use the Italian timezone in winter and summer',()=>{
  assert.equal(dateKey(new Date('2026-12-01T23:30:00Z')),'2026-12-02');
  assert.equal(dateKey(new Date('2026-07-01T22:30:00Z')),'2026-07-02');
  assert.equal(dateKey(new Date('2026-03-29T01:30:00Z')),'2026-03-29');
});
test('collection reminder uses tomorrow, across year and daylight-saving changes',()=>{
  const schedule={4:['Vetro'],0:['Carta'],1:['Organico']};
  assert.deepEqual(wasteForTonight(schedule,'2026-12-31'),{collectionDate:'2027-01-01',types:[]});
  assert.deepEqual(wasteForTonight(schedule,'2026-03-28'),{collectionDate:'2026-03-29',types:['Carta']});
  assert.deepEqual(wasteForTonight(schedule,'2026-10-25'),{collectionDate:'2026-10-26',types:['Organico']});
  assert.equal(addDays('2028-02-28',1),'2028-02-29');
});
test('untrusted stored schedules cannot introduce arbitrary content',()=>{
  const schedule=validWasteSchedule({1:['Carta','Carta','fake'],2:'Vetro'});
  assert.deepEqual(schedule[1],['Carta']);assert.deepEqual(schedule[2],[]);
});
test('only approved and ongoing or future events are listed',()=>{
  const events=[{id:'draft',date:'2026-12-10',approved:false},{id:'past',date:'2026-11-30',approved:true},{id:'ongoing',date:'2026-11-29',endDate:'2026-12-02',approved:true},{id:'next',date:'2026-12-04',approved:true}];
  assert.deepEqual(upcomingEvents(events,'2026-12-01').map(x=>x.id),['ongoing','next']);
});
test('search ignores accents, matches tags and requires all query terms',()=>{
  const rows=[{title:'Mobilità e trasporti',tags:['treni','autobus']},{title:'Documenti',tags:['carta identità']}];
  assert.equal(searchItems(rows,'MOBILITA')[0].title,'Mobilità e trasporti');
  assert.equal(searchItems(rows,'carta identita')[0].title,'Documenti');
  assert.equal(searchItems(rows,'treni identità').length,0);
});
test('untrusted links and HTML are not executable',()=>{
  for(const url of ['javascript:alert(1)','data:text/html,x','//evil.test','http://example.org','https://name:pass@example.org'])assert.equal(safeUrl(url),'#');
  assert.equal(safeUrl('tel:112'),'tel:112');
  assert.equal(safeUrl('https://example.org/path?a=1'),'https://example.org/path?a=1');
  assert.equal(escapeHTML('<img src=x onerror="alert(1)">'),'&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
});
test('calendar escapes injection and folds long Unicode lines to 75 UTF-8 bytes',()=>{
  const file=calendarFile([{id:'one',date:'2026-12-01',title:'Caffè, tè; '.repeat(30)+'\nBEGIN:VEVENT',description:'Prima\nSeconda'}],new Date('2026-12-01T09:00:00Z'));
  assert.ok(file.includes('DTEND;VALUE=DATE:20261202'));
  assert.equal(file.match(/^BEGIN:VEVENT$/gm)?.length,1);
  assert.ok(file.includes('DESCRIPTION:Prima\\nSeconda'));
  for(const line of file.split('\r\n'))assert.ok(Buffer.byteLength(line)<=75);
});
test('waste calendar exports 4 weeks of evening-before dates',()=>{
  const file=wasteCalendar({2:['Organico']},'2026-12-01');
  assert.equal(file.match(/BEGIN:VEVENT/g)?.length,4);
  assert.ok(file.includes('DTSTART;VALUE=DATE:20261207'));
  assert.ok(!file.includes('DTSTART;VALUE=DATE:20261208'));
});
test('content contract accepts initial archive and rejects broken source references and dates',async()=>{
  const data=JSON.parse(await readFile(new URL('../data/site.json',import.meta.url),'utf8'));
  assert.deepEqual(validateData(data),[]);
  const broken=structuredClone(data);broken.services[0].url='javascript:alert(1)';broken.services[0].sourceId='missing';
  assert.ok(validateData(broken).length>=2);
  assert.equal(isDateKey('2026-02-30'),false);assert.equal(isDateKey('2028-02-29'),true);
  assert.equal(isStale('2026-08-01','2026-12-01'),true);
});

test('event references stay compatible with old archives and reject unsafe or incomplete entries',async()=>{
  const archive=JSON.parse(await readFile(new URL('../data/site.json',import.meta.url),'utf8'));
  const legacy=structuredClone(archive);delete legacy.eventSources;
  assert.deepEqual(validateData(legacy),[]);
  for(const change of [
    row=>{row.facebookUrl='javascript:alert(1)';},
    row=>{row.url='tel:112';},
    row=>{row.sourceId='missing';},
    row=>{row.checkedAt='2026-02-30';}
  ]){
    const broken=structuredClone(archive);change(broken.eventSources[0]);
    assert.ok(validateData(broken).some(message=>message.startsWith('eventSources[0]')));
  }
  const broken=structuredClone(archive);broken.eventSources={};
  assert.ok(validateData(broken).some(message=>message.startsWith('eventSources')));
});
