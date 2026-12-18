// Forge forecast: when to run today. Opt-in. Your position is rounded to about a mile, sent to Open-Meteo for the
// forecast, and never saved or sent anywhere else.
window.Forecast=(()=>{
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Hours come in as {t:'2026-12-18T07:00',temp,feel,rain,wind,uv,code} in the chosen units (F/mph or C/km/h).
const toC=(v,u)=>u==='c'?v:(v-32)*5/9,toKmh=(v,u)=>u==='c'?v:v*1.609;
function score(h,u='f'){const f=toC(h.feel??h.temp,u),rain=h.rain||0,wind=toKmh(h.wind||0,u);let s=100;
 // Best feel is cool: about 7 to 14 C (45 to 57 F). Heat costs more than cold.
 if(f>14)s-=(f-14)*4;else if(f<7)s-=(7-f)*2.2;
 s-=rain*.5;if(wind>20)s-=(wind-20)*1.2;if((h.uv||0)>=8)s-=8;if([95,96,99].includes(h.code))s-=60;
 return clamp(Math.round(s),0,100)}
const word=s=>s>=80?'Great':s>=60?'Good':s>=40?'Fair':s>=20?'Rough':'Skip it';
function tips(h,u='f'){const f=toC(h.feel??h.temp,u),t=[],k=toKmh(h.wind||0,u);
 if(f>=29)t.push('It will feel hot. Slow your pace, carry water and keep it short.');else if(f>=24)t.push('Warm. Go a little slower and drink before and after.');
 if(f<=-7)t.push('Very cold. Cover your face and hands, or run indoors.');else if(f<=2)t.push('Cold. Wear layers you can take off, and warm up inside first.');
 if((h.rain||0)>=50)t.push('Rain is likely. Wear a cap and shoes you do not mind wetting, and watch for wet paint and leaves.');
 if([95,96,99].includes(h.code))t.push('Thunderstorms are forecast. Stay inside.');
 if(k>=30)t.push('Windy. Start into the wind so it helps you on the way home.');
 if((h.uv||0)>=6)t.push('Strong sun. Sunscreen and a hat.');
 return t}
// What to wear, from how it will feel. Layers first, then rain, sun and wind.
function gear(h,u='f'){const f=toC(h.feel??h.temp,u),k=toKmh(h.wind||0,u),g=[];
 if(f>=27)g.push('Light, loose shorts and a breathable shirt','a cap or visor');
 else if(f>=18)g.push('Shorts and a light shirt');
 else if(f>=10)g.push('Shorts or light tights','a long-sleeve shirt');
 else if(f>=2)g.push('Tights or long pants','a long-sleeve shirt and a light jacket','thin gloves');
 else g.push('Warm tights','a base layer plus a jacket','gloves, a hat and something over your ears');
 if((h.rain||0)>=50)g.push('a rain shell and a cap');
 if(k>=30&&f<18)g.push('a wind-blocking outer layer');
 if((h.uv||0)>=6)g.push('sunglasses and sunscreen');
 return g}
// Picks the best start hour from the daylight hours still ahead, and says why.
function verdict(hours,nowIso,u='f'){const ahead=hours.filter(h=>h.t>=nowIso.slice(0,13)+':00').slice(0,18).filter(h=>{const hr=+h.t.slice(11,13);return hr>=5&&hr<=20});
 if(!ahead.length)return null;const scored=ahead.map(h=>({...h,score:score(h,u)})),best=scored.reduce((a,b)=>b.score>a.score?b:a),now=scored[0];
 return{best,now,word:word(best.score),nowWord:word(now.score),tips:tips(best,u),gear:gear(best,u),hours:scored}}
const hourLabel=t=>{const h=+t.slice(11,13);return `${((h+11)%12)+1} ${h<12?'AM':'PM'}`};
async function fetchHours(lat,lon,u,fetcher=fetch){const la=Math.round(lat*100)/100,lo=Math.round(lon*100)/100;
 const url=`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&hourly=temperature_2m,apparent_temperature,precipitation_probability,wind_speed_10m,uv_index,weather_code&forecast_days=2&timezone=auto&temperature_unit=${u==='c'?'celsius':'fahrenheit'}&wind_speed_unit=${u==='c'?'kmh':'mph'}`;
 const r=await fetcher(url,{referrerPolicy:'no-referrer'});if(!r.ok)throw new Error('forecast');const j=await r.json(),H=j.hourly;if(!H||!Array.isArray(H.time))throw new Error('forecast');
 const n=v=>Number.isFinite(+v)?+v:0;return H.time.map((t,i)=>({t:String(t),temp:n(H.temperature_2m?.[i]),feel:n(H.apparent_temperature?.[i]),rain:n(H.precipitation_probability?.[i]),wind:n(H.wind_speed_10m?.[i]),uv:n(H.uv_index?.[i]),code:n(H.weather_code?.[i])}))}
return{score,word,tips,gear,verdict,hourLabel,fetchHours}})();
