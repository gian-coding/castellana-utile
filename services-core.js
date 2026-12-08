import {addDays,dateKey,isDateKey,weekday} from './core.js';
export const MATERIALS={organico:'Organico',carta_e_cartone:'Carta e cartone',carta_e_cartoncino:'Carta e cartoncino',imballaggi_in_cartone:'Imballaggi in cartone',plastica_e_metalli:'Plastica e metalli',secco_residuo:'Secco residuo',vetro:'Vetro'};
export function pagineGialleUrl(date=dateKey()){
 if(!isDateKey(date))return '#';
 const [year,month,day]=date.split('-');
 return `https://www.paginegialle.it/farmacie-turno/castellana_grotte_(ba)/${day}-${month}-${year}/DAYTIME`;
}
export function pharmacySnapshot(pharmacies,date=dateKey()){
 const valid=isDateKey(date),inWindow=valid&&date>=pharmacies.sourceWindowStart&&date<=pharmacies.sourceWindowEnd;
 const pg=pharmacies.pagineGialle;
 const listingDay=valid&&pg&&date>=pg.windowStart&&date<=pg.windowEnd?pg.days.find(x=>x.date===date)||null:null;
 return {inWindow,date,listingDay,records:pharmacies.records.map(record=>({...record,
  observation:inWindow?record.observations.find(x=>x.date===date)||null:null,
  pagineGialle:listingDay?.entries.find(x=>x.pharmacyId===record.id)||null}))};
}
export function validAnchor(date,rule){return isDateKey(date)&&rule.sourceWeekdays.includes(weekday(date)||7);}
export function wasteEntries(profile,start=dateKey(),days=8,anchors={}){
 const rows=[];
 const rules=[...profile.rules];
 if(profile.organic.mode==='collection')rules.push({material:'organico',sourceWeekdays:profile.organic.weekdays,frequency:'weekly'});
 // Include preceding/following source days because an exposure can precede the collection day.
 for(let i=-1;i<=days+1;i++){
  const sourceDate=addDays(start,i),iso=weekday(sourceDate)||7;
  for(const rule of rules){
   if(!rule.sourceWeekdays.includes(iso))continue;
   let uncertain=!!rule.requiresLaterNoticeReview,reason=uncertain?'Vetro: verifica avviso e adesione della tua utenza':'';
   if(rule.frequency==='biweekly'){
    const anchor=anchors[rule.material];
    if(!validAnchor(anchor,rule)){uncertain=true;reason='Quindicinale: manca una data di ritiro confermata';}
    else{const difference=Math.round((new Date(sourceDate+'T12:00Z')-new Date(anchor+'T12:00Z'))/86400000);if((difference%14+14)%14!==0)continue;}
   }
   const exposureDate=addDays(sourceDate,profile.exposure.startDayOffsetFromSourceDay);
   if(exposureDate<start||exposureDate>=addDays(start,days))continue;
   rows.push({material:rule.material,label:MATERIALS[rule.material],sourceDate,exposureDate,endDate:addDays(sourceDate,profile.exposure.endDayOffsetFromSourceDay),collectionDate:profile.dayMeaningInRules==='exposure'?addDays(sourceDate,1):sourceDate,start:profile.exposure.start,end:profile.exposure.end,uncertain,reason});
  }
 }
 return rows.sort((a,b)=>a.exposureDate.localeCompare(b.exposureDate)||a.start.localeCompare(b.start)||a.label.localeCompare(b.label));
}
