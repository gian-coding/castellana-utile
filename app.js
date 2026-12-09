import {configureExtras,extraSummary,extraHome,extraView,mountExtras,unmountExtras,clearExtras,exportExtras} from './extras.js';
import {escapeHTML as h,safeUrl,searchItems,dateKey,addDays,weekday,formatDate,isStale,upcomingEvents,DAYS,WASTE_TYPES,validWasteSchedule,wasteForTonight,wasteCalendar,calendarFile,validateData} from './core.js';

const paths={
  home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  calendar:'M5 5h14a2 2 0 0 1 2 2v13H3V7a2 2 0 0 1 2-2Zm2-3v6m10-6v6M3 11h18m-14 4h3m4 0h3m-10 3h3',
  shop:'m3 9 2-6h14l2 6M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M4 12v9h16v-9M9 21v-7h6v7',
  compass:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm4-16-2 8-8 4 2-8Z',
  heart:'M20 4c-3-2-6 0-8 3-2-3-5-5-8-3-5 4 1 11 8 16 7-5 13-12 8-16Z',
  bookmark:'M6 3h12v19l-6-4-6 4Z',
  pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0ZM12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  search:'M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm6-2 6 6',
  arrow:'M4 12h16m-6-6 6 6-6 6',
  external:'M14 3h7v7m0-7-11 11m0-11H3v18h18v-7',
  close:'m6 6 12 12M6 18 18 6',
  leaf:'M20 3C8 1 1 8 5 16s18 3 15-13ZM4 21 16 9',
  pill:'m4 12 8-8a6 6 0 0 1 8 8l-8 8a6 6 0 0 1-8-8Zm4-4 8 8',
  recycle:'m8 5 3-3 4 6m-4-6L7 9m11 0 4 6-4 1m4-1h-8M8 20H2l1-5m-1 5 4-7m5 7h8l-1-4',
  shield:'m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6Zm-4 9 3 3 5-6',
  building:'M3 9h18L12 3Zm2 3v7m7-7v7m7-7v7M2 22h20',
  laptop:'M4 3h16v13H4ZM1 21h22l-3-5H4Z',
  phone:'m5 2 4 5-3 3c2 4 4 6 8 8l3-3 5 4c-2 6-7 3-11 1S-1 8 5 2Z',
  message:'M3 3h18v14H8l-5 5Z',
  bus:'M5 3h14v15H5ZM5 9h14m-9-6v6M7 18v3m10-3v3M7 14h1m8 0h1',
  info:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-12v7m0-11v1',
  sun:'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0-15v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  users:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9v-3c0-5 14-5 14 0v3Zm15-9a4 4 0 0 0 0-8m2 11c3 0 3 3 3 6',
  check:'m5 12 4 4L20 5',
  news:'M4 3h14v18H4Zm14 4h4v12a2 2 0 0 1-4 0M7 7h8m-8 4h8m-8 4h8m-8 3h5'
};
const icon=(name,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]||paths.grid}"/></svg>`;
const $=selector=>document.querySelector(selector);
const STORAGE='castellana-utile-v1';
const navItems=[['oggi','home','Oggi'],['servizi','grid','Servizi utili'],['eventi','calendar','Eventi'],['volontariato','heart','Volontariato'],['scopri','compass','Scopri Castellana'],['giochi','compass','Giochi di paese'],['preferiti','bookmark','Salvati']];
let data, query='', filter='Tutti', toastTimer, deferredInstall, storageAvailable=true, cachedData=false;
let preferences={favorites:[],waste:null};
try {
  const stored=JSON.parse(localStorage.getItem(STORAGE)||'{}');
  preferences.favorites=Array.isArray(stored.favorites)?stored.favorites.filter(x=>typeof x==='string'):[];
  if(stored.waste && typeof stored.waste==='object') preferences.waste={zone:String(stored.waste.zone||'').slice(0,70),schedule:validWasteSchedule(stored.waste.schedule)};
} catch {storageAvailable=false;}

function hydrateIcons(root=document){root.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=icon(el.dataset.icon);});}
function externalAttrs(url){return safeUrl(url).startsWith('https:')?' target="_blank" rel="noopener noreferrer"':'';}
function extLink(url,label,cls='text-link'){return `<a class="${cls}" href="${h(safeUrl(url))}"${externalAttrs(url)}>${label}${icon(safeUrl(url).startsWith('tel:')?'phone':'external')}</a>`;}
function toast(message){clearTimeout(toastTimer);$('#toast').textContent=message;$('#toast').classList.add('visible');toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3500);}
function savePreferences(){try{localStorage.setItem(STORAGE,JSON.stringify(preferences));storageAvailable=true;return true;}catch{storageAvailable=false;toast('Memoria del browser non disponibile: le preferenze durano solo questa sessione.');return false;}}
function route(){const value=location.hash.slice(1).split('?')[0];if(value==='attivita')return 'eventi';return [...navItems.map(x=>x[0]),'farmacie','raccolta','geografia','cultura'].includes(value)?value:'oggi';}
function favoriteButton(type,id,title){const saved=preferences.favorites.includes(`${type}:${id}`);return `<button class="icon-button ${saved?'saved':''}" data-action="favorite" data-type="${h(type)}" data-id="${h(id)}" aria-label="${saved?'Rimuovi':'Salva'} ${h(title)} ${saved?'dai':'nei'} preferiti" aria-pressed="${saved}">${icon('bookmark')}</button>`;}
function sourceNote(item){const source=data.sources.find(s=>s.id===item.sourceId);const stale=isStale(item.checkedAt);return `<p class="source-note ${stale?'stale':''}">${source?`Fonte: <a href="${h(safeUrl(source.url))}" target="_blank" rel="noopener noreferrer">${h(source.name)}</a> · `:''}${stale?'Da ricontrollare':'Controllato'} ${h(formatDate(item.checkedAt,{day:'2-digit',month:'2-digit',year:'numeric'}))}</p>`;}
function empty(title,description,action='',symbol='search'){return `<div class="empty-state"><span class="icon-tile">${icon(symbol)}</span><h2>${h(title)}</h2><p>${h(description)}</p>${action}</div>`;}
function sectionHeading(title,action='',sub=''){return `<div class="section-heading"><div><h2>${h(title)}</h2>${sub?`<p>${h(sub)}</p>`:''}</div>${action}</div>`;}
function heading(){
  document.body.dataset.page=query?'ricerca':route();
  $('#search-form').hidden=!query&&['giochi','geografia','cultura','raccolta','farmacie'].includes(route());
  if(!query&&route()==='oggi'){
    $('#page-heading').innerHTML=`<div class="edition-line"><span>LA VITA, QUI.</span><span>${h(formatDate(dateKey(),{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}</span><span>GRATUITA. PUNTO.</span></div><section class="hero" aria-label="Benvenuto a Castellana"><div class="hero-copy"><p class="hero-label"><span class="identity-line"></span> PICCOLE COSE. VITA DI PAESE.</p><h1>Ci si vede<br><em>in paese.</em><svg class="hero-underline" viewBox="0 0 450 27" aria-hidden="true"><path d="M4 17C109 3 304 0 442 10M67 25c129-12 244-12 325-7"/></svg></h1><p class="hero-description">Per chi ci vive. Per chi ci passa.<br>Le cose da sapere, senza fare il giro del paese.</p><a class="button button-primary" href="#servizi">Le cose utili ${icon('arrow')}</a><span class="hero-handnote" aria-hidden="true">sì, anche la raccolta!</span></div><div class="hero-picture"><img class="hero-art" src="./assets/grave-illustrata.png" alt="La Grave stilizzata: luce dall’apertura nella volta, un albero sul bordo e rocce nei toni ocra e verde" width="1200" height="800"><span class="picture-caption">LA GRAVE · CASTELLANA GROTTE</span><span class="hero-stamp" aria-hidden="true">MOLTO<br><em>locale.</em><span>↘</span></span></div></section>`;
    return;
  }
  const titles={volontariato:['Volontariato a Castellana.','Le associazioni, quello che fanno e come partecipare.'],giochi:['Il paese, per gioco.','Per chi conosce ogni angolo. E per chi vuole scoprirlo.'],geografia:['Il gioco delle vie.','Un nome, una mappa, il tuo senso dell’orientamento.'],cultura:['Quante ne sai di Castellana?','Storia, tradizioni e curiosità. Con le risposte, impari qualcosa.'],farmacie:['Una farmacia, quando serve.','Contatti verificati e orari pubblicati, con la fonte in chiaro.'],raccolta:['Il giorno giusto, il bidone giusto.','I calendari di Multiservizi, distinti per utenza e zona.'],oggi:['La tua giornata, qui.','Le cose utili di Castellana, tutte in un posto.'],servizi:['Una mano, quando serve.','Contatti, sportelli e risposte per la vita di tutti i giorni.'],eventi:['Ci vediamo in paese.','Gli appuntamenti pubblicati e le idee per il tempo libero.'],scopri:['Vicino casa, un mondo.','Luoghi e percorsi per guardare Castellana con occhi nuovi.'],preferiti:['Le tue cose utili.','I servizi e i luoghi che vuoi ritrovare, salvati su questo dispositivo.']};
  const [title,subtitle]=query?['Troviamo quello che cerchi.','Cerca tra servizi, luoghi, eventi, associazioni e avvisi.']:titles[route()];
  $('#page-heading').innerHTML=`<div class="page-intro"><div><div class="eyebrow date-eyebrow">${icon('sun')}${h(formatDate(dateKey(),{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}</div><h1>${title}</h1><p class="intro-subtitle">${subtitle}</p></div><span class="today-pill"><span class="status-dot"></span> Gratuita, per tutti</span></div>`;
}
function renderNav(){
  $('#navigation').innerHTML=navItems.map(([id,symbol,label],index)=>`<a class="nav-link ${(route()===id||(id==='giochi'&&['geografia','cultura'].includes(route()))||(id==='servizi'&&['farmacie','raccolta'].includes(route())))?'active':''}" href="#${id}" ${route()===id?'aria-current="page"':''}><span class="nav-index" aria-hidden="true">0${index+1}</span>${label}${id==='preferiti'&&preferences.favorites.filter(x=>!x.startsWith('businesses:')).length?`<span class="nav-count">${preferences.favorites.filter(x=>!x.startsWith('businesses:')).length}</span>`:''}${icon(id==='preferiti'?'bookmark':'arrow')}</a>`).join('');
  $('#mobile-navigation').innerHTML=navItems.filter(x=>x[0]!=='preferiti').map(([id,symbol,label])=>`<a href="#${id}" class="${(route()===id||(id==='giochi'&&['geografia','cultura'].includes(route()))||(id==='servizi'&&['farmacie','raccolta'].includes(route())))?'active':''}" ${route()===id?'aria-current="page"':''}>${icon(symbol)}<span>${id==='volontariato'?'Aiuto':id==='scopri'?'Scopri':id==='giochi'?'Giochi':id==='servizi'?'Servizi':label}</span></a>`).join('');
}
function home(){
  const daily=extraSummary();
  const alerts=data.services.find(item=>item.id==='allerta-meteo');
  const news=[...data.news].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3);
  const newsState=data.updates?.news;
  const newsStatus=newsState?.status==='ok'?'Ultimo recupero RSS':newsState?.status==='error'?'Aggiornamento non riuscito · ultimi dati validi':'Contenuti controllati';
  return `<section aria-labelledby="daily-title"><div class="section-heading"><h2 id="daily-title"><span class="section-number">01 /</span> Prima le cose utili.</h2><span class="eyebrow">LA GIORNATA COMINCIA QUI</span></div><div class="daily-grid">
    <article class="daily-card health"><span class="card-number" aria-hidden="true">a.</span><div class="card-top"><span class="icon-tile clay">${icon('pill')}</span><span class="small-label">FARMACIE E REPERIBILITÀ</span></div><h3>Farmacie<br>e salute.</h3><p>${h(daily.pharmacy)}</p><a class="text-link" href="#farmacie">Consulta farmacie e date ${icon('arrow')}</a></article>
    <article class="daily-card waste"><span class="card-number" aria-hidden="true">b.</span><div class="card-top"><span class="icon-tile">${icon('recycle')}</span><span class="small-label">CALENDARI PER ZONA</span></div><h3>Facciamo<br>la differenza.</h3><p>${h(daily.waste)}</p><a class="text-link" href="#raccolta">La tua raccolta ${icon('arrow')}</a></article>
    <article class="daily-card alerts"><span class="card-number" aria-hidden="true">c.</span><div class="card-top"><span class="icon-tile blue">${icon('shield')}</span><span class="small-label">FONTE UFFICIALE</span></div><h3>Occhio<br>agli avvisi.</h3><p>Consulta il bollettino nazionale per la Puglia e gli aggiornamenti del Comune. Verifica sempre la data di validità.</p>${alerts?extLink(alerts.url,h(alerts.action)):''}${extLink('https://www.comune.castellanagrotte.ba.it/it/news','Avvisi del Comune')}</article>
  </div></section>
  <section class="shortcuts-section">${sectionHeading('Senza fare il giro.','<a class="text-link" href="#servizi">Tutti i servizi '+icon('arrow')+'</a>')}<div class="quick-links">${[['building','Il Comune','#servizi',''],['recycle','La raccolta','#','waste'],['bus','Come muoversi','#servizi','mobility'],['calendar','Cosa fare','#eventi',''],['compass','Giochi di paese','#giochi',''],['message','Segnala un problema','https://www.comune.castellanagrotte.ba.it/it/new-issue','']].map(([symbol,label,url,action])=>action?`<button class="quick-link" data-action="${action}">${icon(symbol)}<span>${label}</span>${icon('arrow')}</button>`:`<a class="quick-link" href="${url}"${externalAttrs(url)}>${icon(symbol)}<span>${label}</span>${icon('arrow')}</a>`).join('')}</div></section>
  <div class="home-columns"><section>${sectionHeading('Dal paese',`<a class="text-link" href="https://www.comune.castellanagrotte.ba.it/it/news" target="_blank" rel="noopener noreferrer">Tutti gli avvisi ${icon('arrow')}</a>`)}${news.length?`<div class="news-list">${news.map(item=>`<a class="news-item" href="${h(safeUrl(item.url))}" target="_blank" rel="noopener noreferrer"><span class="news-meta"><span class="notice-label">${h(item.category||'Dal Comune')}</span><span>·</span>${h(formatDate(item.date))}${isStale(item.date)?'<span>· Archivio</span>':''}</span><h3>${h(item.title)}${icon('arrow')}</h3></a>`).join('')}</div><p class="source-note ${newsState?.status==='error'?'stale':''}">Fonte: Comune di Castellana Grotte · ${h(newsStatus)} ${h(formatDate(newsState?.lastSuccess,{day:'numeric',month:'short',year:'numeric'}))}. ${navigator.onLine&&!cachedData?'':'Copia salvata.'}</p>`:empty('Nessun avviso disponibile','Consulta le notizie direttamente sul portale comunale.')}</section>
  <section>${sectionHeading('Riscopri Castellana','<a class="text-link" href="#scopri">Lasciati ispirare '+icon('arrow')+'</a>')}<a class="discover-card" href="#scopri"><img src="./assets/grotte.svg" alt="Illustrazione di una grotta illuminata" width="800" height="460" loading="lazy"><div class="discover-copy"><span class="eyebrow">A DUE PASSI DA TE</span><h3>La meraviglia,<br>qui sotto.</h3><p>Un viaggio nelle Grotte e tra le bellezze del nostro territorio.</p><span class="text-link">Scopri i luoghi ${icon('arrow')}</span></div></a></section></div>
  ${volunteerTeaser()}${extraHome()}<section class="community-banner"><span class="community-doodle" aria-hidden="true">Ehi!</span><div class="community-left"><div><span class="eyebrow">LA BACHECA È DI TUTTI</span><h3>Le cose belle si passano parola.</h3><p>Conosci un evento in paese? Facciamogli spazio.</p></div></div><button class="button button-outline button-small" data-action="propose">Proponi un evento ${icon('arrow')}</button></section>`;
}
function volunteerTeaser(){
  if(!data.services.some(item=>item.id==='noiper'&&item.association))return '';
  return `<section class="volunteer-teaser" aria-labelledby="volunteer-home-title"><div><p class="eyebrow">VOLONTARIATO · NOI PER ODV</p><h2 id="volunteer-home-title">Una mano, in paese.</h2><p>Dispensa sociale, recupero degli alimenti e volontariato. Scopri Noi Per e come metterti in contatto.</p></div><a class="button button-outline" href="#volontariato">Conosci l’associazione ${icon('arrow')}</a></section>`;
}
function volunteerView(){
  const item=data.services.find(service=>service.id==='noiper'),association=item?.association;
  if(!association)return empty('Informazioni in aggiornamento','I riferimenti delle associazioni saranno disponibili qui.','','heart');
  const activities=Array.isArray(association.activities)?association.activities:[];
  return `<section class="volunteer-profile" aria-labelledby="noiper-title"><div class="volunteer-story"><div class="card-top"><span class="eyebrow">${h(association.kind)}</span>${favoriteButton('services',item.id,item.title)}</div><h2 id="noiper-title">${h(association.name)}<span>Castellana Grotte</span></h2><p class="volunteer-lead">${h(item.description)}</p><div class="volunteer-actions">${extLink(association.contactsUrl,'Chiedi informazioni','button button-primary')}${extLink(association.volunteerUrl,'Voglio dare una mano','button button-outline')}</div><p class="volunteer-note">Per conoscere modalità di accesso alla dispensa, disponibilità e orari, contatta direttamente l’associazione prima di andare in sede.</p></div><aside class="volunteer-contacts" aria-labelledby="noiper-contacts-title"><h3 id="noiper-contacts-title">I contatti di Noi Per</h3><dl><div><dt>Telefono</dt><dd>${extLink(association.phoneUrl,h(association.phone))}</dd></div><div><dt>Sede</dt><dd>${h(association.address)}</dd></div><div><dt>Email</dt><dd>${h(association.email)}</dd></div></dl>${extLink(item.url,'Sito ufficiale di Noi Per')}${sourceNote(item)}</aside></section><section class="volunteer-activities" aria-labelledby="noiper-activities-title"><div class="section-heading"><h2 id="noiper-activities-title">Cosa fa l’associazione</h2></div><div class="volunteer-activity-grid">${activities.map((activity,index)=>`<article><span class="eyebrow">0${index+1} /</span><h3>${h(activity.title)}</h3><p>${h(activity.description)}</p></article>`).join('')}</div></section><section class="volunteer-follow" aria-labelledby="noiper-follow-title"><div><h2 id="noiper-follow-title">Le iniziative, alla fonte.</h2><p>Segui i canali indicati dal sito ufficiale per gli aggiornamenti dell’associazione.</p></div><div class="volunteer-social">${extLink(association.initiativesUrl,'Iniziative sul sito')}${extLink(association.facebookUrl,'Gruppo Facebook')}${extLink(association.instagramUrl,'Instagram')}</div></section>`;
}
function serviceCard(item,type='services'){
  const internal=type==='services'?{farmacie:['farmacie','Apri le farmacie'],raccolta:['raccolta','Apri i calendari'],noiper:['volontariato','Scopri Noi Per']}[item.id]:null;
  const action=internal?`<a class="text-link" href="#${internal[0]}">${internal[1]} ${icon('arrow')}</a>`:extLink(item.url,h(item.action||'Scopri di più'));
  return `<article class="catalog-card"><div class="card-top"><span class="icon-tile ${item.category==='Salute'?'clay':''}">${icon(item.icon||'shop')}</span>${favoriteButton(type,item.id,item.title)}</div><h3>${h(item.title)}</h3><p>${h(item.description||'')}</p><div class="card-actions">${action}<span class="small-label">${h(item.category||'Attività')}</span></div>${sourceNote(item)}</article>`;
}
function eventCard(item){return `<article class="catalog-card event-card"><div class="card-top"><div class="event-date"><strong>${h(formatDate(item.date,{day:'numeric'}))}</strong><span>${h(formatDate(item.date,{month:'short'}))}</span></div>${favoriteButton('events',item.id,item.title)}</div><h3>${h(item.title)}</h3><div class="event-meta">${h(item.location||'Vedi il programma')}${item.time?' · '+h(item.time):''}${item.endDate?' · fino al '+h(formatDate(item.endDate)):''}</div><p>${h(item.description||'')}</p><div class="card-actions">${extLink(item.url,'Programma e dettagli')}<button class="icon-button" data-action="event-calendar" data-id="${h(item.id)}" aria-label="Aggiungi ${h(item.title)} al calendario">${icon('calendar')}</button></div>${sourceNote(item)}</article>`;}
function placeCard(item){return `<article class="catalog-card place-card"><img class="place-art" src="./assets/${['grotte','centro','paese'].includes(item.art)?item.art:'paese'}.svg" alt="Illustrazione del territorio" width="800" height="460" loading="lazy"><div class="place-body"><div class="card-top"><span class="eyebrow">${h(item.subtitle||item.category||'Scopri')}</span>${favoriteButton('places',item.id,item.title)}</div><h3>${h(item.title)}</h3><p>${h(item.description||'')}</p><div class="card-actions">${extLink(item.url,'Visita il sito ufficiale')}</div>${sourceNote(item)}</div></article>`;}
function newsCard(item){return `<article class="catalog-card"><div class="card-top"><span class="icon-tile gold">${icon('news')}</span><span class="small-label">${h(formatDate(item.date))}</span></div><h3>${h(item.title)}</h3><p>${h(item.description||'')}</p><div class="card-actions">${extLink(item.url,'Leggi l’avviso')}</div>${sourceNote(item)}</article>`;}
function cards(items,type){return `<div class="catalog-grid">${items.map(item=>type==='events'?eventCard(item):type==='eventSources'?eventSourceCard(item):type==='places'?placeCard(item):type==='news'?newsCard(item):serviceCard(item,type)).join('')}</div>`;}
function filters(categories){return `<div class="filter-row" role="group" aria-label="Filtra per categoria">${categories.map(category=>`<button class="filter-chip ${filter===category?'active':''}" data-action="filter" data-value="${h(category)}" aria-pressed="${filter===category}">${h(category)}</button>`).join('')}</div>`;}
function searchView(){
  const collections=[['services','Servizi'],['places','Luoghi'],['events','Eventi'],['eventSources','Associazioni e riferimenti'],['news','Avvisi']];
  const groups=collections.map(([type,label])=>({type,label,items:searchItems(type==='events'?upcomingEvents(data.events):(data[type]||[]),query)}));
  const total=groups.reduce((n,g)=>n+g.items.length,0);
  return `<p class="results-count" role="status">${total} ${total===1?'risultato':'risultati'} per “${h(query)}”</p>`+(total?groups.filter(g=>g.items.length).map(g=>sectionHeading(`${g.label} · ${g.items.length}`)+cards(g.items,g.type)).join(''):empty('Non l’abbiamo ancora trovato','Prova una parola più semplice, come “documenti”, “trasporti”, “raccolta” o “grotte”.','<button class="button button-soft" data-action="clear-search">Mostra tutti i servizi</button>'));
}
function eventSourceCard(item){
  return `<article class="catalog-card event-source-card"><div class="card-top"><span class="eyebrow">${h(item.category)}</span>${icon(item.icon||'users')}</div><h3>${h(item.title)}</h3><p>${h(item.description)}</p><div class="card-actions">${extLink(item.url,h(item.action||'Apri la pagina'))}${item.facebookUrl?extLink(item.facebookUrl,'Facebook'):''}</div>${sourceNote(item)}</article>`;
}
function eventSourcesView(){
  const sources=data.eventSources||[];
  if(!sources.length)return '';
  return `<section class="event-sources" aria-labelledby="event-sources-title"><div class="section-heading"><div><p class="eyebrow">IL PASSAPAROLA, ONLINE</p><h2 id="event-sources-title">Chi fa vivere il paese.</h2><p>Notizie, musica e cultura: le pagine da seguire per scoprire cosa succede a Castellana.</p></div>${extLink('https://www.comune.castellanagrotte.ba.it/it/events','Calendario del Comune')}</div>${cards(sources,'eventSources')}<p class="event-sources-note">Le pagine si aprono sui rispettivi siti. Facebook può richiedere l’accesso. Controlla con gli organizzatori date, orari ed eventuali prenotazioni.</p></section>`;
}
function eventsView(){
  const all=upcomingEvents(data.events),today=dateKey();
  const distanceToSaturday=(6-weekday(today)+7)%7;
  const saturday=addDays(today,distanceToSaturday===6?-1:distanceToSaturday), sunday=addDays(saturday,1);
  const items=all.filter(item=>filter==='Tutti'||filter==='Oggi'?(filter==='Tutti'||item.date<=today&&(item.endDate||item.date)>=today):filter==='Questo weekend'?(item.date<=sunday&&(item.endDate||item.date)>=saturday):item.category===filter);
  return eventSourcesView()+`<section aria-label="Calendario degli appuntamenti">`+sectionHeading('Gli appuntamenti in calendario.')+filters(['Tutti','Oggi','Questo weekend',...new Set(all.map(x=>x.category).filter(Boolean))])+`<div class="trust-banner">${icon('info')}<span>Qui trovi eventi con data e fonte controllate. Prima di partire verifica il programma originale.</span></div>`+(items.length?cards(items,'events'):`<div class="event-calendar-empty"><div><h3>Nessun appuntamento pubblicato per questo periodo.</h3><p>Intanto puoi consultare le pagine qui sopra. Conosci un evento in paese?</p></div><button class="button button-outline" data-action="propose">Proponi un evento ${icon('arrow')}</button></div>`)+`</section>`;
}
function favoritesView(){let found=0,html='';for(const [type,label]of [['services','Servizi'],['places','Luoghi'],['events','Eventi salvati']]){const items=data[type].filter(x=>preferences.favorites.includes(`${type}:${x.id}`)&&(type!=='events'||x.approved===true));if(items.length){found+=items.length;html+=sectionHeading(label)+cards(items,type);}}return found?html:empty('Tieni vicino quello che ti serve.','Tocca il segnalibro su un servizio o un luogo: lo ritroverai qui, su questo dispositivo.','<a class="button button-primary" href="#servizi">Esplora i servizi '+icon('arrow')+'</a>','bookmark');}
function render(){
  if(!data)return;
  unmountExtras();heading();renderNav();$('#clear-search').hidden=!query;
  let html='';
  if(query)html=searchView();
  else switch(route()){
    case 'giochi':case 'farmacie':case 'raccolta':case 'geografia':case 'cultura':html=extraView(route());break;
    case 'servizi':{const categories=['Tutti',...new Set(data.services.map(x=>x.category))];const items=data.services.filter(x=>filter==='Tutti'||x.category===filter);html='<div class="service-links service-entry-links"><a class="button button-primary" href="#farmacie">Farmacie e reperibilità ↗</a><a class="button button-outline" href="#raccolta">Calendari della raccolta ↗</a><a class="text-link" href="#preferiti">I tuoi salvati ↗</a></div>'+filters(categories)+cards(items,'services');break;}
    case 'eventi':html=eventsView();break;
    case 'volontariato':html=volunteerView();break;
    case 'scopri':html=`<div class="trust-banner">${icon('compass')}<span>Illustrazioni originali del progetto. Per orari, prezzi, accessibilità e disponibilità consulta sempre il sito del luogo che vuoi visitare.</span></div>`+`<div class="service-links">${extLink('https://www.grottedicastellana.it/','Grotte di Castellana · sito ufficiale','button button-primary')}</div>`+cards(data.places,'places');break;
    case 'preferiti':html=favoritesView();break;
    default:html=home();
  }
  $('#content').innerHTML=html;
  if(!query&&['giochi','farmacie','raccolta','geografia','cultura'].includes(route()))mountExtras(route());
}
function showDialog(content){$('#dialog-content').innerHTML=content;hydrateIcons($('#dialog'));if(!$('#dialog').open)$('#dialog').showModal();}
function download(filename,content,type='application/json'){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}

function wasteDialog(){
  const schedule=validWasteSchedule(preferences.waste?.schedule);
  showDialog(`<h2 id="dialog-title">La raccolta, a modo tuo.</h2><p>Trascrivi i <strong>giorni di ritiro</strong> dal calendario ufficiale della tua zona. La Home ti ricorderà cosa esporre la sera precedente. Questo è un promemoria personale: non certifica orari o variazioni festive.</p><form id="waste-form"><label class="field"><span>La tua zona (facoltativo)</span><input name="zone" maxlength="70" placeholder="Es. la zona indicata sul tuo calendario" value="${h(preferences.waste?.zone||'')}"></label><div>${[1,2,3,4,5,6,0].map(day=>`<div class="waste-day"><strong>${DAYS[day]}</strong><div class="waste-choices">${WASTE_TYPES.map((type,index)=>`<label><input type="checkbox" name="day-${day}" value="${index}" ${schedule[day].includes(type)?'checked':''}>${type}</label>`).join('')}</div></div>`).join('')}</div><p>Le preferenze restano in questo browser. Nessun indirizzo viene trasmesso.</p><div class="dialog-actions"><button class="button button-primary" type="submit">Salva il calendario ${icon('check')}</button>${preferences.waste?'<button type="button" class="button button-outline" data-action="waste-calendar">Esporta promemoria · 4 settimane</button>':''}</div></form>`);
  $('#waste-form').addEventListener('submit',event=>{
    event.preventDefault();const form=new FormData(event.currentTarget),updated={};
    for(let day=0;day<7;day++)updated[day]=form.getAll(`day-${day}`).map(value=>WASTE_TYPES[Number(value)]).filter(Boolean);
    preferences.waste={zone:String(form.get('zone')||'').trim(),schedule:updated};
    const saved=savePreferences();$('#dialog').close();render();if(saved)toast('Calendario salvato su questo dispositivo.');
  });
}

function proposalDialog(kind='event'){
  const event=kind==='event';
  showDialog(`<h2 id="dialog-title">${event?'Un evento da condividere.':'La tua attività, in paese.'}</h2><p>Prepara una scheda e scaricala in formato JSON. <strong>Non viene inviata né pubblicata automaticamente.</strong> Consegnala a chi gestisce il progetto per la verifica.</p><form id="proposal-form"><label class="field"><span>${event?'Titolo dell’evento':'Nome dell’attività'}</span><input name="title" required maxlength="150" placeholder="${event?'Come si chiama l’appuntamento?':'Il nome che le persone conoscono'}"></label>${event?'<label class="field"><span>Data dell’evento</span><input name="date" type="date" required min="'+dateKey()+'"></label><label class="field"><span>Ora (facoltativa)</span><input name="time" type="time"></label>':''}<label class="field"><span>${event?'Luogo':'Indirizzo o zona'}</span><input name="location" required maxlength="200" placeholder="A Castellana Grotte…"></label><label class="field"><span>Categoria</span><input name="category" required maxlength="60" placeholder="${event?'Es. cultura, sport, bambini':'Es. artigianato, negozio, professionista'}"></label><label class="field"><span>Descrizione</span><textarea name="description" required maxlength="1500" placeholder="Le informazioni essenziali, in poche righe."></textarea></label><label class="field"><span>Link alla fonte pubblica</span><input name="url" type="url" required placeholder="https://…"><small>Un sito o una pagina pubblica che permetta di controllare le informazioni.</small></label><p id="proposal-error" class="form-error" role="alert"></p><button class="button button-primary" type="submit">Scarica la proposta ${icon('download')}</button></form>`);
  $('#proposal-form').addEventListener('submit',ev=>{
    ev.preventDefault();const values=Object.fromEntries(new FormData(ev.currentTarget));
    if(!safeUrl(values.url).startsWith('https:')){$('#proposal-error').textContent='Inserisci un indirizzo HTTPS valido.';return;}
    const proposal={...values,id:`proposta-${crypto.randomUUID()}`,kind:event?'event':'business',approved:false,checkedAt:dateKey()};
    download(`proposta-${event?'evento':'attivita'}.json`,JSON.stringify(proposal,null,2)+'\n');toast('Proposta scaricata. Nessun dato è stato inviato.');
  });
}

function aboutDialog(){
  showDialog(`<h2 id="dialog-title">Un posto utile.<br>Per il nostro paese.</h2><p>Castellana Utile è un <strong>progetto indipendente</strong>, senza affiliazione al Comune. Raccoglie collegamenti e informazioni pubbliche per rendere più semplice la vita quotidiana.</p><h3>Le fonti, in chiaro</h3><p>Ogni scheda riporta la propria fonte e la data di controllo. Dopo 90 giorni viene segnalata come da ricontrollare. Le notizie mantengono la data di pubblicazione originale.</p><table class="info-table"><thead><tr><th>Fonte</th><th>Ultimo controllo</th></tr></thead><tbody>${data.sources.map(source=>`<tr><td>${extLink(source.url,h(source.name))}</td><td>${h(formatDate(source.checkedAt,{day:'2-digit',month:'2-digit',year:'numeric'}))}</td></tr>`).join('')}</tbody></table><h3>Informazioni con validità limitata</h3><p>Gli orari PagineGialle derivano da sette ricerche giornaliere e riportano la data del controllo; l’assenza dai risultati non prova una chiusura. Le fasce possono comprendere servizio di turno. I turni di FarmacieDiTurno.org restano una copia separata della fonte secondaria: oltre il periodo coperto gli orari vengono nascosti. I calendari della raccolta distinguono esposizione e ritiro e segnalano alternanze e vetro da verificare con il gestore. Prezzi dei carburanti e disponibilità dei trasporti non sono forniti in tempo reale. I quiz usano fonti documentate e una mappa locale © OpenStreetMap contributors, licenza ODbL. Lo stradario del gioco non certifica la completezza dello stradario comunale.</p><h3>Privacy essenziale</h3><p>Nessun account richiesto ai visitatori, pubblicità o servizio AI. Preferiti, calendario e record dei quiz vengono salvati soltanto nel browser; il sito non li invia al servizio di statistiche. La mappa del gioco è inclusa nel sito e non contatta fornitori di mappe esterni. Le proposte vengono scaricate sul dispositivo, senza invio. Aprendo un sito esterno si applicano le sue condizioni; il gestore dell’hosting può registrare dati tecnici di accesso.</p><h3>Statistiche di utilizzo</h3><p>Usiamo Cloudflare Web Analytics per consultare statistiche aggregate sull’utilizzo e sulle prestazioni del sito. Il browser carica uno script da Cloudflare e invia al servizio misure tecniche di navigazione, come pagina visualizzata, provenienza e prestazioni. Secondo la documentazione di Cloudflare, il servizio non usa cookie, localStorage o fingerprinting per identificare i visitatori. Le statistiche sono consultabili dal gestore del progetto nel proprio pannello Cloudflare. ${extLink('https://www.cloudflare.com/web-analytics/','Come funziona Cloudflare Web Analytics')} · ${extLink('https://www.cloudflare.com/privacypolicy/','Informativa privacy di Cloudflare')}.</p><p>Offline vedi l’ultima copia disponibile: controlla le date e consulta le fonti per informazioni urgenti. Le risorse esterne richiedono connessione.</p><div class="dialog-actions"><button class="button button-outline" data-action="export-preferences">Esporta preferenze</button><button class="button button-outline" data-action="reset-preferences">Cancella preferenze locali</button></div><p>Font e illustrazioni sono inclusi localmente. Il progetto non richiede servizi a pagamento; la pubblicazione su GitHub Pages segue i limiti e le condizioni del piano gratuito.</p>`);
}

async function installApp(){
  if(deferredInstall){await deferredInstall.prompt();const result=await deferredInstall.userChoice;if(result.outcome==='accepted')toast('Installazione avviata.');deferredInstall=null;return;}
  showDialog(`<h2 id="dialog-title">Castellana, sulla Home.</h2><p>Puoi usare il sito direttamente dal browser oppure aggiungerlo alla schermata principale del telefono.</p><h3>iPhone o iPad · Safari</h3><p>Apri il menu <strong>Condividi</strong>, scegli <strong>Aggiungi alla schermata Home</strong> e conferma.</p><h3>Android · Chrome</h3><p>Apri il menu <strong>⋮</strong> e scegli <strong>Installa app</strong> oppure <strong>Aggiungi a schermata Home</strong>, se disponibile.</p><h3>Computer</h3><p>Su Chrome o Edge cerca l’icona di installazione nella barra degli indirizzi o la voce di installazione nel menu del browser.</p><p>Da un telefono il sito deve essere pubblicato in HTTPS per l’installazione e la consultazione offline. L’anteprima locale su questo computer è già adatta ai test.</p>`);
}

document.addEventListener('click',async event=>{
  const link=event.target.closest('a[href]');
  if(query&&link?.getAttribute('href')===`#${route()}`&&!event.defaultPrevented&&event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){
    event.preventDefault();query='';$('#search-input').value='';filter='Tutti';render();window.scrollTo({top:0,behavior:'instant'});$('#main').focus({preventScroll:true});return;
  }
  const element=event.target.closest('[data-action]');if(!element)return;
  const action=element.dataset.action;
  switch(action){
    case 'close-dialog':$('#dialog').close();break;
    case 'about':aboutDialog();break;
    case 'install':await installApp();break;
    case 'waste':location.hash='raccolta';break;
    case 'waste-manual':wasteDialog();break;
    case 'propose':proposalDialog();break;
    case 'mobility':query='';$('#search-input').value='';filter='Mobilità';if(route()==='servizi')render();else location.hash='servizi';break;
    case 'filter':{filter=element.dataset.value;render();[...document.querySelectorAll('[data-action="filter"]')].find(x=>x.dataset.value===filter)?.focus({preventScroll:true});break;}
    case 'clear-search':query='';$('#search-input').value='';filter='Tutti';if(route()!=='servizi')location.hash='servizi';render();$('#search-input').focus();break;
    case 'favorite':{
      const key=`${element.dataset.type}:${element.dataset.id}`,saved=preferences.favorites.includes(key);
      preferences.favorites=saved?preferences.favorites.filter(x=>x!==key):[...preferences.favorites,key];
      const persisted=savePreferences();render();if(persisted)toast(saved?'Rimosso dai preferiti.':'Salvato nei tuoi preferiti.');
      [...document.querySelectorAll('[data-action="favorite"]')].find(x=>`${x.dataset.type}:${x.dataset.id}`===key)?.focus({preventScroll:true});break;
    }
    case 'waste-calendar':{
      // Read current unsaved form as well, so the export matches the visible selection.
      const form=$('#waste-form');let schedule=preferences.waste?.schedule;
      if(form){const fields=new FormData(form);schedule={};for(let day=0;day<7;day++)schedule[day]=fields.getAll(`day-${day}`).map(v=>WASTE_TYPES[Number(v)]).filter(Boolean);}
      if(!Object.values(validWasteSchedule(schedule)).some(x=>x.length)){toast('Seleziona almeno un giorno di ritiro.');break;}
      download('raccolta-castellana-4-settimane.ics',wasteCalendar(schedule),'text/calendar;charset=utf-8');toast('Promemoria scaricati. Le festività vanno verificate.');break;
    }
    case 'event-calendar':{const item=data.events.find(x=>x.id===element.dataset.id&&x.approved===true);if(item){download(`${item.id}.ics`,calendarFile([{...item,description:`${item.description||''}${item.time?' Orario del programma: '+item.time+'.':''} Verifica il programma originale. Promemoria per l’intera giornata.`}]),'text/calendar;charset=utf-8');toast('Promemoria per la giornata scaricato.');}break;}
    case 'export-preferences':download('castellana-preferenze.json',JSON.stringify({...preferences,...exportExtras()},null,2));toast('Preferenze esportate.');break;
    case 'reset-preferences':clearExtras();preferences={favorites:[],waste:null};try{localStorage.removeItem(STORAGE);}catch{}$('#dialog').close();render();toast('Preferenze locali cancellate.');break;
  }
});
$('#dialog').addEventListener('click',event=>{if(event.target===$('#dialog')){const rect=$('#dialog').getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)$('#dialog').close();}});
$('#search-form').addEventListener('submit',event=>event.preventDefault());
$('.skip-link').addEventListener('click',event=>{event.preventDefault();$('#main').focus();});
$('#search-input').addEventListener('input',event=>{query=event.target.value.trim();filter='Tutti';render();});
$('#clear-search').addEventListener('click',()=>{query='';$('#search-input').value='';render();$('#search-input').focus();});
document.addEventListener('keydown',event=>{if(event.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)&&!$('#dialog').open){event.preventDefault();$('#search-input').focus();}if(event.key==='Escape'&&query&&!$('#dialog').open){query='';$('#search-input').value='';render();}});
window.addEventListener('hashchange',()=>{query='';$('#search-input').value='';if(filter!=='Mobilità'||route()!=='servizi')filter='Tutti';render();window.scrollTo({top:0,behavior:'instant'});$('#main').focus({preventScroll:true});});
function connectionStatus(){$('#connection').textContent=!navigator.onLine?'Sei offline · copia salvata':cachedData?'Copia salvata · verifica le date':'';$('#connection').className=`connection ${navigator.onLine&&!cachedData?'online':'offline'}`;}
window.addEventListener('online',connectionStatus);window.addEventListener('offline',()=>{connectionStatus();if(!['geografia','cultura'].includes(route()))render();});
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferredInstall=event;});
window.addEventListener('appinstalled',()=>{$('#install-button').hidden=true;deferredInstall=null;});
if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone)$('#install-button').hidden=true;

async function start(){
  hydrateIcons();connectionStatus();
  try{
    const response=await fetch('./data/site.json',{cache:'no-cache'});if(!response.ok)throw new Error('Dati non disponibili');
    cachedData=response.headers.get('X-Castellana-Cache')==='offline';connectionStatus();
    const loaded=await response.json(),errors=validateData(loaded);if(errors.length)throw new Error('Formato dei dati non valido');
    data=loaded;
    try{const response=await fetch('./data/services.json',{cache:'no-cache'});if(response.ok)configureExtras(await response.json());}catch{}
    render();
    if(!storageAvailable)toast('Preferenze disponibili solo per questa sessione.');
  }catch(error){$('#page-heading').innerHTML='<h1>Torniamo subito.</h1>';$('#content').innerHTML=empty('Non riusciamo a caricare i contenuti.','Avvia il progetto con “Avvia Castellana.command” oppure verifica la connessione. Se sei offline, occorre aver aperto il sito almeno una volta online.',extLink('https://www.comune.castellanagrotte.ba.it/it','Vai al sito del Comune','button button-primary'),'info');console.error(error.message);}
  if('serviceWorker'in navigator){try{await navigator.serviceWorker.register('./sw.js',{scope:'./'});}catch(error){console.warn('Consultazione offline non disponibile:',error.message);}}
}
start();
// Refresh the day after a suspended tab is reopened, including across Rome midnight/DST.
let renderedDay=dateKey();
document.addEventListener('visibilitychange',()=>{if(!document.hidden){const now=dateKey();if(now!==renderedDay){renderedDay=now;if(!['geografia','cultura'].includes(route()))render();}}});
