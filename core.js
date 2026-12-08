/** Pure helpers shared by the app, editor and dependency-free tests. */
export const TIME_ZONE = 'Europe/Rome';
export const WASTE_TYPES = ['Organico', 'Carta', 'Plastica e metalli', 'Vetro', 'Indifferenziato'];
export const DAYS = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];

export function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
}

export function safeUrl(value) {
  if (typeof value !== 'string') return '#';
  if (/^tel:\+?[0-9]{3,16}$/.test(value)) return value;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '#';
  } catch { return '#'; }
}

export function normalize(value) {
  return String(value ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('it').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function searchItems(items, query) {
  const tokens = normalize(query).split(' ').filter(Boolean);
  if (!tokens.length) return items;
  return items.map(item => {
    const title = normalize(item.title);
    const body = normalize([item.title, item.description, item.category, item.subtitle, ...(item.tags || [])].join(' '));
    return {item, matches:tokens.every(token=>body.includes(token)), score:tokens.reduce((n,token)=>n+(title.includes(token)?3:1),0)};
  }).filter(row=>row.matches).sort((a,b)=>b.score-a.score).map(row=>row.item);
}

export function dateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {timeZone:TIME_ZONE,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
  const get = type => parts.find(p=>p.type===type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function isDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(+date) && date.toISOString().slice(0,10) === value;
}

export function addDays(key, days) {
  const date = new Date(`${key}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate()+days);
  return date.toISOString().slice(0,10);
}

export function weekday(key) { return new Date(`${key}T12:00:00Z`).getUTCDay(); }
export function formatDate(key, options={day:'numeric',month:'short'}) {
  if (!isDateKey(key)) return 'Da verificare';
  return new Intl.DateTimeFormat('it-IT',{...options,timeZone:'UTC'}).format(new Date(`${key}T12:00:00Z`));
}
export function isStale(key, now=dateKey(), maxDays=90) {
  return !isDateKey(key) || (new Date(`${now}T12:00Z`)-new Date(`${key}T12:00Z`))/86400000 > maxDays;
}

export function upcomingEvents(events, today=dateKey()) {
  return events.filter(event=>event.approved===true && isDateKey(event.date) && (event.endDate || event.date)>=today)
    .sort((a,b)=>a.date.localeCompare(b.date) || (a.time||'').localeCompare(b.time||''));
}

export function validWasteSchedule(value) {
  const schedule = {};
  for (let i=0;i<7;i++) schedule[i] = Array.isArray(value?.[i]) ? [...new Set(value[i].filter(x=>WASTE_TYPES.includes(x)))] : [];
  return schedule;
}

export function wasteForTonight(schedule, today=dateKey()) {
  const collectionDate = addDays(today,1);
  return {collectionDate, types:validWasteSchedule(schedule)[weekday(collectionDate)]};
}

export function escapeICS(value) {
  return String(value).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
}

// RFC 5545 folds content lines at 75 UTF-8 octets, including continuation spaces.
export function foldICS(line) {
  const encoder = new TextEncoder();
  let output='', current='', bytes=0;
  for (const char of line) {
    const length = encoder.encode(char).length;
    if (bytes+length>75) { output+=current+'\r\n'; current=' '; bytes=1; }
    current+=char; bytes+=length;
  }
  return output+current;
}

export function calendarFile(entries, stamp=new Date()) {
  const timestamp=stamp.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Castellana Utile//IT','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
  for (const entry of entries) {
    if (!isDateKey(entry.date)) continue;
    lines.push('BEGIN:VEVENT',`UID:${escapeICS(entry.id)}@castellana-utile.local`,`DTSTAMP:${timestamp}`,
      `DTSTART;VALUE=DATE:${entry.date.replace(/-/g,'')}`,`DTEND;VALUE=DATE:${addDays(entry.endDate||entry.date,1).replace(/-/g,'')}`,
      `SUMMARY:${escapeICS(entry.title)}`,`DESCRIPTION:${escapeICS(entry.description||'')}`);
    if (entry.location) lines.push(`LOCATION:${escapeICS(entry.location)}`);
    if (entry.url && safeUrl(entry.url).startsWith('https:')) lines.push(`URL:${escapeICS(safeUrl(entry.url))}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldICS).join('\r\n')+'\r\n';
}

export function wasteCalendar(schedule, today=dateKey()) {
  const safe=validWasteSchedule(schedule), entries=[];
  for (let i=0;i<28;i++) {
    const exposure=addDays(today,i), collection=addDays(exposure,1), types=safe[weekday(collection)];
    if (types.length) entries.push({id:`rifiuti-${exposure}`,date:exposure,title:`Esponi: ${types.join(' + ')}`,description:`Promemoria personale per il ritiro del ${formatDate(collection)}. Verifica il calendario ufficiale e le variazioni per festività. Generato da Castellana Utile.`});
  }
  return calendarFile(entries);
}

export function validateData(data) {
  const errors=[];
  if (!data || typeof data!=='object' || Array.isArray(data)) return ['Il documento deve essere un oggetto JSON.'];
  if (data.version!==1) errors.push('version deve essere 1.');
  if (!isDateKey(data.checkedAt)) errors.push('checkedAt deve essere una data AAAA-MM-GG valida.');
  const ids=new Set(), sourceIds=new Set(Array.isArray(data.sources)?data.sources.map(s=>s.id):[]);
  for (const collection of ['sources','services','places','events','businesses','news',...(data.eventSources===undefined?[]:['eventSources'])]) {
    if (!Array.isArray(data[collection])) { errors.push(`${collection} deve essere un elenco.`); continue; }
    for (const [index,item] of data[collection].entries()) {
      const at=`${collection}[${index}]`;
      if (!item || typeof item!=='object' || Array.isArray(item)) {errors.push(`${at}: voce non valida.`);continue;}
      if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(item.id||'')) errors.push(`${at}: id non valido.`);
      const unique=`${collection}:${item.id}`;
      if (ids.has(unique)) errors.push(`${at}: id duplicato.`);
      ids.add(unique);
      const label=collection==='sources'?'name':'title';
      if (typeof item[label]!=='string' || !item[label].trim() || item[label].length>300) errors.push(`${at}: ${label} obbligatorio, massimo 300 caratteri.`);
      if (safeUrl(item.url)==='#') errors.push(`${at}: url deve essere HTTPS o un numero tel: valido.`);
      if (collection==='sources' && !safeUrl(item.url).startsWith('https:')) errors.push(`${at}: la fonte richiede HTTPS.`);
      if (collection!=='sources' && !sourceIds.has(item.sourceId)) errors.push(`${at}: sourceId non presente in sources.`);
      if (!isDateKey(item.checkedAt)) errors.push(`${at}: checkedAt non valido.`);
      if (item.tags!==undefined && (!Array.isArray(item.tags)||item.tags.some(x=>typeof x!=='string'))) errors.push(`${at}: tags deve contenere solo testi.`);
      if (['events','news'].includes(collection) && !isDateKey(item.date)) errors.push(`${at}: data non valida.`);
      if (['events','businesses'].includes(collection) && typeof item.approved!=='boolean') errors.push(`${at}: approved deve essere true o false.`);
      if (collection==='eventSources') {
        if (!safeUrl(item.url).startsWith('https:')) errors.push(`${at}: il collegamento richiede HTTPS.`);
        if (item.facebookUrl!==undefined && !safeUrl(item.facebookUrl).startsWith('https:')) errors.push(`${at}: facebookUrl richiede HTTPS.`);
      }
      if (collection==='events') {
        if (item.endDate && (!isDateKey(item.endDate)||item.endDate<item.date)) errors.push(`${at}: endDate non valido o precedente all’inizio.`);
        if (item.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(item.time)) errors.push(`${at}: time non valido, usa HH:MM.`);
      }
      if (collection==='places' && !['grotte','centro','paese'].includes(item.art)) errors.push(`${at}: art deve essere grotte, centro o paese.`);
    }
  }
  if (data.updates!==undefined && (!data.updates||typeof data.updates!=='object'||Array.isArray(data.updates))) errors.push('updates deve essere un oggetto.');
  return errors;
}
