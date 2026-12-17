// Run tracker: a timer with optional GPS distance, a log of runs, records and a light game.
// Only time and distance are saved. The route is never stored or sent.
(()=>{
const MILE=1609.344,TARGETS=[['1 mile',MILE],['5K',5000],['10K',10000],['Half marathon',21097.5]];
// Faster than this over a whole run is a typo or a car (about 3:30 a mile).
const FASTEST=7.7;
let unit=store.get('fg.rununit','mi');
const size=()=>unit==='mi'?MILE:1000;
const okRun=r=>r&&/^\d{4}-\d\d-\d\d$/.test(r.date)&&r.m>0&&r.m<=200000&&r.s>0&&r.s<=200000&&r.m/r.s<=FASTEST;
const runs=()=>{const v=store.get('fg.runs',[]);return Array.isArray(v)?v.filter(okRun):[]};
const dist=m=>`${(m/size()).toFixed(2)} ${unit}`;
const pace=(m,s)=>{if(!m||!s)return'--';const p=Math.round(s/(m/size()));return p>3600?'--':`${Math.floor(p/60)}:${String(p%60).padStart(2,'0')} /${unit}`};
const time=s=>{s=Math.floor(s);const h=Math.floor(s/3600);return(h?h+':':'')+String(Math.floor(s/60)%60).padStart(h?2:1,'0')+':'+String(s%60).padStart(2,'0')};

/* ---------- records and the game ---------- */
// A run counts for a distance if it covered it: GPS runs keep their fastest stretch, others count when the run was that length.
function timeFor(run,m){if(run.best?.[m]>0)return run.best[m];return run.m>=m*.995&&run.m<=m*1.03?run.s*m/run.m:0}
function records(list){return TARGETS.map(([name,m])=>{let out=null;for(const r of list){const t=timeFor(r,m);if(t&&m/t<=FASTEST&&(!out||t<out.s))out={s:t,date:r.date}}return{name,m,record:out}})}
const RANKS=['Fresh Laces','Road Rookie','Pace Setter','Trail Blazer','Tempo Machine','Iron Lungs','Road Warrior','Forge Flyer','Gainz Legend'];
/* Points come from distance (the first 10 miles of a day), showing up, and beating your own times.
   Weekly points are capped on purpose, so resting never costs you. */
function game(list){const sorted=[...list].sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id);let xp=0,beaten=0;const day={},week={},best={};
 for(const r of sorted){const had=day[r.date]||0,add=Math.max(0,Math.min(r.m,10*MILE-had));day[r.date]=had+add;xp+=Math.round(add/MILE*100);
  const[y,m,d]=r.date.split('-').map(Number),wk=Math.floor((Date.UTC(y,m-1,d)/864e5+3)/7);if(!had){week[wk]=(week[wk]||0)+1;if(week[wk]<=4)xp+=50}
  for(const[,m]of TARGETS){const t=timeFor(r,m);if(!t||m/t>FASTEST)continue;if(best[m]&&t<best[m]-.5){xp+=250;beaten++}if(!best[m]||t<best[m])best[m]=t}}
 let level=0;const need=n=>n*n*250;while(need(level+1)<=xp&&level<RANKS.length-1)level++;
 return{xp,level,name:RANKS[level],from:need(level),to:level<RANKS.length-1?need(level+1):null,beaten}}
const thisWeek=list=>{const n=new Date(),monday=new Date(n.getFullYear(),n.getMonth(),n.getDate()-(n.getDay()+6)%7),start=isoDay(monday);return list.filter(r=>r.date>=start)};
function badges(list){const total=list.reduce((s,r)=>s+r.m,0),long=Math.max(0,...list.map(r=>r.m));
 return[['First run',list.length>0],['First 5K',long>=4975],['First 10K',long>=9950],['Half marathoner',long>=21000],['Beat yourself',game(list).beaten>0],['26.2 miles all told',total>=42195],['100 miles all told',total>=100*MILE],['Four week streak',weekStreak(list.map(r=>r.date))>=4]]}
window.Runs={game,records,okRun,timeFor,badges};
if(!$('go'))return;

/* ---------- the live run ---------- */
// Kept in storage as it goes, so a reload or a locked phone doesn't lose it.
let live=store.get('fg.runlive',null),watch=null,tick=null,lock=null,last=null,gpsNote='';
if(!live||typeof live.ms!=='number'||!Array.isArray(live.marks))live=null;
const secs=()=>live?(live.ms+(live.since?Date.now()-live.since:0))/1000:0;
const save=()=>store.set('fg.runlive',live);
const rad=d=>d*Math.PI/180;
const apart=(a,b)=>{const h=Math.sin(rad(b.lat-a.lat)/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(rad(b.lon-a.lon)/2)**2;return 12742000*Math.asin(Math.sqrt(h))};
function fix(pos){const c=pos.coords;if(!live?.since)return;
 if(c.accuracy>35){gpsNote='Waiting for a better GPS signal.';return}
 const now={lat:c.latitude,lon:c.longitude,t:pos.timestamp};gpsNote='GPS is tracking.';
 if(!last){last=now;return}
 const step=apart(last,now),gap=(now.t-last.t)/1000;
 // Ignore jitter while standing and jumps no runner could make.
 if(step<4||gap<=0)return;if(step/gap>FASTEST+2){last=now;return}
 live.m+=step;last=now;live.marks.push([Math.round(live.m),Math.round(secs()*10)/10]);if(live.marks.length>6000)live.marks=live.marks.filter((_,i)=>i%2===0);save();paint()}
function startGps(){last=null;if(!$('gps').checked)return;
 if(!navigator.geolocation){gpsNote='This browser has no GPS. Enter the distance when you finish.';return}
 gpsNote='Finding you.';watch=navigator.geolocation.watchPosition(fix,e=>{gpsNote=e.code===1?'Location is blocked here. Time still runs; enter the distance when you finish.':'No GPS signal right now.';paint()},{enableHighAccuracy:true,maximumAge:1000})}
function stopGps(){if(watch!=null)navigator.geolocation?.clearWatch(watch);watch=null}
async function awake(on){try{if(on)lock=await navigator.wakeLock?.request('screen');else{await lock?.release();lock=null}}catch{}}
/* Your best pace at the chosen distance, so you can race it. */
let rival=null;
function ghost(){const m=+$('target').value;if(!m)return null;if(rival?.m===m)return rival;const r=records(runs()).find(x=>x.m===m)?.record;return r?{m,s:r.s}:null}
function paint(){const s=secs(),m=live?.m||0,g=ghost(),goal=+$('target').value;
 $('time').textContent=time(s);$('dist').textContent=dist(m);$('pace').textContent=pace(m,s);$('gpsnote').textContent=live?gpsNote:'';
 $('go').firstChild.textContent=!live?'Start run':live.since?'Pause':'Resume';$('finish').hidden=!live;$('toss').hidden=!live;
 // Race track: you against your record.
 $('track').hidden=!goal;
 if(goal){const you=Math.min(1,m/goal),them=g?Math.min(1,s/g.s):0;$('you').style.left=you*100+'%';$('ghost').style.left=them*100+'%';$('ghost').hidden=!g;
  const ahead=g&&m>20?g.s*(Math.min(m,goal)/goal)-s:0;
  const whose=g?.name?`${g.name}'s time`:'your record';
  $('race').textContent=!g?'No record at this distance yet. This run sets the one to beat.':m<=20?`Racing ${whose}: ${time(g.s)}.`:Math.abs(ahead)<1?`Level with ${whose}.`:ahead>0?`${time(ahead)} ahead of ${whose}.`:`${time(-ahead)} behind ${whose}.`}
 else $('race').textContent=''}
function run(){clearInterval(tick);tick=setInterval(paint,250);startGps();awake(true)}
$('go').onclick=()=>{$('done').replaceChildren();$('finishbox').hidden=true;
 if(!live)live={ms:0,since:Date.now(),m:0,marks:[],date:isoDay()};
 else if(live.since){live.ms+=Date.now()-live.since;live.since=0;save();clearInterval(tick);stopGps();awake(false);paint();return}
 else live.since=Date.now();
 save();run();paint()};
$('finish').onclick=()=>{if(!live)return;if(live.since){live.ms+=Date.now()-live.since;live.since=0;save()}clearInterval(tick);stopGps();awake(false);
 $('finishbox').hidden=false;$('finaldist').value=live.m?(live.m/size()).toFixed(2):'';$('finalunit').textContent=unit;paint();$('finaldist').focus()};
$('toss').onclick=async()=>{if(!await ask('Throw away this run?','Throw it away'))return;end()};
function end(){clearInterval(tick);stopGps();awake(false);live=null;try{localStorage.removeItem('fg.runlive')}catch{}$('finishbox').hidden=true;paint()}
// Fastest stretch of each distance inside a GPS run.
function splits(marks){const out={};for(const[,d]of TARGETS){let i=0,best=0;const pts=[[0,0],...marks];
 for(let j=1;j<pts.length;j++){while(i+1<j&&pts[j][0]-pts[i+1][0]>=d)i++;const run=pts[j][0]-pts[i][0];if(run>=d){const t=(pts[j][1]-pts[i][1])*d/run;if(t>0&&d/t<=FASTEST&&(!best||t<best))best=t}}
 if(best)out[d]=Math.round(best*10)/10}return out}
function add(entry){const before=game(runs()),old=records(runs()),list=[...runs(),entry].slice(-2000);
 if(!store.set('fg.runs',list))return'This browser would not save it.';
 const after=game(list),fresh=records(list).filter((r,i)=>r.record&&old[i].record&&r.record.s<old[i].record.s-.5);
 render();
 $('done').replaceChildren(el('div',{class:'cheer'},el('b',{},fresh.length?'New record!':after.level>before.level?'Level up!':'Run saved.'),
  el('p',{},`${dist(entry.m)} in ${time(entry.s)}, ${pace(entry.m,entry.s)}. +${after.xp-before.xp} points.`),...fresh.map(r=>el('p',{},`${r.name}: ${time(r.record.s)}, ${time(old.find(o=>o.m===r.m).record.s-r.record.s)} faster.`)),after.level>before.level?el('p',{},`You're now a ${after.name}.`):null));
 if(fresh.length||after.level>before.level)celebrate();return''}
$('finishbox').onsubmit=ev=>{ev.preventDefault();const m=+$('finaldist').value*size(),s=Math.round(secs()*10)/10;
 const entry={id:Date.now(),date:live.date,m:Math.round(m),s,src:live.marks.length?'gps':'timer'};
 // Stretch times only count when the GPS distance was kept as it was.
 if(live.marks.length&&Math.abs(m-live.m)<live.m*.02+20)entry.best=splits(live.marks);
 if(!okRun(entry)){$('finishmsg').textContent=m?'That pace is faster than anyone runs. Check the distance.':'Enter how far you went.';return}
 const problem=add(entry);if(problem){$('finishmsg').textContent=problem;return}$('finishmsg').textContent='';end()};
$('manual').onsubmit=ev=>{ev.preventDefault();const s=(+$('mh').value||0)*3600+(+$('mm').value||0)*60+(+$('ms').value||0),entry={id:Date.now(),date:$('mdate').value,m:Math.round(+$('mdist').value*size()),s,src:'typed'};
 if(!okRun(entry)||entry.date>isoDay()){$('manualmsg').textContent='Check the date, distance and time.';return}
 $('manualmsg').textContent=add(entry);if(!$('manualmsg').textContent)ev.target.reset(),$('mdate').value=isoDay()};

/* ---------- the board of you ---------- */
function chart(list){const last=[...list].sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id).slice(-20);$('chartbox').hidden=last.length<2;if(last.length<2)return;
 const NS='http://www.w3.org/2000/svg',node=(t,a,text)=>{const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);if(text!=null)n.textContent=text;return n};
 const p=last.map(r=>r.s/(r.m/size())),lo=Math.min(...p),hi=Math.max(...p),x=i=>60+i*290/(last.length-1),y=v=>hi===lo?80:20+(v-lo)/(hi-lo)*120;
 const svg=node('svg',{viewBox:'0 0 360 165',role:'img','aria-label':'Pace of your last runs: '+last.map(r=>`${niceDay(r.date)} ${pace(r.m,r.s)}`).join('; ')});
 for(const v of[lo,hi])svg.append(node('text',{x:4,y:y(v)+4},pace(size(),v).split(' ')[0]));
 svg.append(node('polyline',{points:p.map((v,i)=>`${x(i)},${y(v)}`).join(' '),fill:'none',stroke:'#c49a45','stroke-width':3}));
 p.forEach((v,i)=>svg.append(node('circle',{cx:x(i),cy:y(v),r:4,fill:'#e9e0cc'})));$('chart').replaceChildren(svg)}
function render(){window.dispatchEvent(new Event('runs-changed'));const list=runs(),g=game(list),week=thisWeek(list),goal=+store.get('fg.rungoal',3),streak=weekStreak(list.map(r=>r.date));
 $('rank').textContent=`Level ${g.level+1}: ${g.name}`;$('xp').textContent=g.to?`${g.xp} points. ${g.to-g.xp} to level ${g.level+2}.`:`${g.xp} points. Top level.`;
 $('xpbar').max=g.to?g.to-g.from:1;$('xpbar').value=g.to?g.xp-g.from:1;
 $('weekgoal').value=String(goal);$('weekdots').replaceChildren(...Array.from({length:Math.max(goal,week.length)},(_,i)=>el('i',{class:i<week.length?'on':''})));
 $('weektext').textContent=`${week.length} of ${goal} runs this week, ${dist(week.reduce((s,r)=>s+r.m,0))}. ${streak} week${streak===1?'':'s'} in a row.`;
 $('records').replaceChildren(...records(list).map(r=>el('div',{class:r.record?'got':''},el('span',{},r.name),el('b',{},r.record?time(r.record.s):'--'),el('small',{},r.record?niceDay(r.record.date):'Not set yet'))));
 $('badges').replaceChildren(...badges(list).map(([n,got])=>el('span',{class:'badge'+(got?' got':''),'aria-label':`${n}: ${got?'earned':'not yet earned'}`},n)));
 chart(list);
 $('history').replaceChildren(...[...list].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id).slice(0,50).map(r=>el('li',{},el('span',{},`${niceDay(r.date)}: ${dist(r.m)} in ${time(r.s)}, ${pace(r.m,r.s)}`),
  el('button',{type:'button',class:'mini','aria-label':`Delete the run from ${niceDay(r.date)}`,onclick:async()=>{if(!await ask('Delete this run?','Delete it'))return;store.set('fg.runs',runs().filter(x=>x.id!==r.id));render()}},'Delete'))));
 if(!list.length)$('history').append(el('li',{},'No runs yet. Your first one starts the game.'))}
$('unit').value=unit;$('unit').onchange=()=>{unit=$('unit').value;store.set('fg.rununit',unit);$('munit').textContent=$('finalunit').textContent=unit;render();paint()};
$('munit').textContent=unit;$('mdate').value=$('mdate').max=isoDay();
$('target').append(el('option',{value:0},'Just run'),...TARGETS.map(([n,m])=>el('option',{value:m},`Race my ${n}`)));
$('target').onchange=()=>{rival=null;paint()};
window.Runs.race=r=>{rival=r;$('target').value=String(r.m);paint()};
$('weekgoal').append(...[1,2,3,4,5].map(n=>el('option',{value:n},n)));
$('weekgoal').onchange=()=>{store.set('fg.rungoal',+$('weekgoal').value);render()};
if(live?.since){$('gps').checked=true;run()}
render();paint();
})();
