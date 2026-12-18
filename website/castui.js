// The button on the Run page for the Forge forecast.
(()=>{const F=Forecast,say=t=>{$('castmsg').textContent=t};
const u=()=>store.get('fg.rununit','mi')==='km'?'c':'f';
async function paint(lat,lon){const unit=u();say('Getting the forecast.');
 try{const hours=await F.fetchHours(lat,lon,unit),now=new Date(),nowIso=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}T${String(now.getHours()).padStart(2,'0')}:00`,v=F.verdict(hours,nowIso,unit);
  if(!v){say('No good running hours are left today. Check again tomorrow morning.');$('castout').hidden=true;return}
  const deg=unit==='c'?'\u00b0C':'\u00b0F',spd=unit==='c'?'km/h':'mph';say('');
  $('castout').replaceChildren(el('p',{class:'big'},`${v.word}: best at ${F.hourLabel(v.best.t)}`),el('p',{},`About ${Math.round(v.best.feel)}${deg} (feels like), ${Math.round(v.best.rain)}% chance of rain, wind ${Math.round(v.best.wind)} ${spd}. Right now: ${v.nowWord.toLowerCase()}.`),
   ...v.tips.map(t=>el('p',{},t)),v.gear?.length?el('p',{class:'gear'},el('b',{},'What to wear: '),v.gear.join(', ')+'.'):null,el('ul',{class:'hrs','aria-label':'Hours ahead'},...v.hours.map(h=>{const bar=el('i');bar.style.width=Math.max(4,h.score*.5)+'px';return el('li',{class:h===v.hours.find(x=>x.t===v.best.t)?'best':''},el('b',{},F.hourLabel(h.t)),el('small',{},`${Math.round(h.feel)}${deg}`),bar,el('small',{},F.word(h.score)))})),
   el('p',{class:'src',style:'font-size:.9rem;color:var(--dim)'},'Weather data by Open-Meteo.com. A guide, not a guarantee. Do not run through storms, ice or heat warnings.'));
  $('castout').hidden=false}catch{say('Could not get the forecast. Check your connection and try again.')}}
$('castgo').onclick=()=>{if(!navigator.geolocation){say('This browser cannot share a location.');return}say('Asking for your location.');
 navigator.geolocation.getCurrentPosition(p=>paint(p.coords.latitude,p.coords.longitude),e=>say(e.code===1?'Location is off for this site, so there is no forecast. Nothing was sent.':'Could not find your location. Try again outdoors or with Wi-Fi on.'),{timeout:12000,maximumAge:600000})}})();
