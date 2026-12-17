// Personal records for the main lifts. Records come from two places: sets ticked off in the
// workout log, and lifts typed in here. Weights are kept in pounds and shown in your unit.
(()=>{
const KG=0.45359237,CLUBS=[95,135,185,225,275,315,365,405,455,495,545,585,635];
let unit=store.get('fg.unit','lb');
const show=lb=>`${Math.round((unit==='kg'?lb*KG:lb)*2)/2} ${unit}`;
const toLb=v=>unit==='kg'?v/KG:v;
const okRecord=r=>r&&LIFTS.some(l=>l.key===r.lift)&&r.w>0&&r.w<=1500&&r.reps>=1&&r.reps<=100&&/^\d{4}-\d\d-\d\d$/.test(r.date);
const typed=()=>{const v=store.get('fg.prs',[]);return Array.isArray(v)?v.filter(okRecord):[]};
function fromLog(){const log=store.get('fg.log',[]),out=[];
 for(const s of Array.isArray(log)?log:[])for(const x of s?.ex||[]){const lift=liftOf(x.id);if(!lift||x.kind!=='reps')continue;
  for(const t of x.sets||[]){const w=s.unit==='kg'?+t.w/KG:+t.w,r={lift:lift.key,w,reps:+t.r,date:s.date,from:'log'};if(t.done&&okRecord(r))out.push(r)}}
 return out}
const all=()=>[...fromLog(),...typed()];
// Heavier wins; at the same weight, more reps wins.
const beats=(a,b)=>!b||a.w>b.w+0.01||Math.abs(a.w-b.w)<=0.01&&a.reps>b.reps;
/* Each entry that was a new record on its day, oldest first. */
function history(key,entries=all()){const out=[];let best=null;
 for(const r of entries.filter(r=>r.lift===key).sort((a,b)=>a.date.localeCompare(b.date)||a.w-b.w||a.reps-b.reps))if(beats(r,best)){best=r;if(out.at(-1)?.date===r.date)out[out.length-1]=r;else out.push(r)}
 return out}
const best=(key,entries)=>history(key,entries).at(-1)||null;
// Epley's estimate of a one-rep max. It gets unreliable past 10 reps.
const estimate=entries=>Math.max(0,...entries.filter(r=>r.reps<=10).map(r=>r.reps===1?r.w:r.w*(1+r.reps/30)));
window.PR={history,best,estimate,all,fromLog};

if(!$('wall'))return;
const minor=isMinor();
function chart(points){const NS='http://www.w3.org/2000/svg',node=(t,a,text)=>{const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);if(text!=null)n.textContent=text;return n};
 const svg=node('svg',{viewBox:'0 0 320 120',role:'img','aria-label':'Record history: '+points.map(p=>`${niceDay(p.date)} ${show(p.w)}`).join('; ')});
 const lo=points[0].w,hi=points.at(-1).w,x=i=>points.length===1?160:14+i*292/(points.length-1),y=v=>hi===lo?60:100-(v-lo)/(hi-lo)*80;
 svg.append(node('polyline',{points:points.map((p,i)=>`${x(i)},${y(p.w)}`).join(' '),fill:'none',stroke:'#9e3b2e','stroke-width':3}));
 points.forEach((p,i)=>svg.append(node('circle',{cx:x(i),cy:y(p.w),r:5,fill:'#c49a45',stroke:'#17181a','stroke-width':2})));
 return svg}
function plaque(lift,entries){const h=history(lift.key,entries),top=h.at(-1),mine=entries.filter(r=>r.lift===lift.key);
 if(!top)return el('article',{class:'plaque empty'},el('h3',{},lift.name),el('p',{},'No record yet.'),el('button',{type:'button',class:'mini',onclick:()=>{$('lift').value=lift.key;$('weight').focus();$('add').scrollIntoView()}},'Add one'));
 const max=estimate(mine),clubs=CLUBS.filter(c=>top.w>=c-0.5),next=CLUBS.find(c=>top.w<c-0.5);
 return el('article',{class:'plaque'},el('h3',{},lift.name),
  el('p',{class:'big'},show(top.w)),el('p',{},`${top.reps} rep${top.reps>1?'s':''}, ${niceDay(top.date)}`),
  minor||!max||top.reps===1&&max<=top.w+0.5?null:el('p',{class:'est'},`Estimated one-rep max: ${show(max)}. An estimate, not something to test alone.`),
  clubs.length?el('p',{},el('span',{class:'club'},`${show(clubs.at(-1))} club`)):null,
  next&&!minor?el('p',{},`Next plate club: ${show(next)}, ${show(next-top.w)} to go.`):minor?el('p',{},'Next goal: the same weight for one more clean rep.'):null,
  h.length>1?el('p',{class:'gain'},`Up ${show(top.w-h[0].w)} since ${niceDay(h[0].date)}.`):null,
  h.length>1?chart(h):null,
  el('details',{},el('summary',{},`Record history (${h.length})`),el('ol',{reversed:true},...[...h].reverse().map(r=>el('li',{},`${niceDay(r.date)}: ${show(r.w)} x ${r.reps}${r.from==='log'?', from your log':''}`,
   r.from==='log'?null:el('button',{type:'button',class:'mini','aria-label':`Delete ${lift.name} from ${niceDay(r.date)}`,onclick:async()=>{if(!await ask('Delete this lift?','Delete it'))return;const list=typed(),i=list.findIndex(x=>x.lift===r.lift&&x.date===r.date&&x.w===r.w&&x.reps===r.reps);if(i>=0)list.splice(i,1);store.set('fg.prs',list);render()}},'Delete'))))),
  minor?null:el('div',{class:'row'},el('a',{class:'mini',href:`board.html?lift=${lift.key}&w=${Math.round(top.w*10)/10}&reps=${top.reps}&date=${top.date}`},'Put it on the PR board')))}
function render(){const entries=all(),have=LIFTS.filter(l=>best(l.key,entries));
 $('wall').replaceChildren(...LIFTS.map(l=>plaque(l,entries)));
 const big=['squat','bench','deadlift'].map(k=>best(k,entries)),total=big.every(Boolean)?big.reduce((s,r)=>s+r.w,0):0;
 const dates=[...(store.get('fg.log',[])||[]).map(s=>s?.date).filter(d=>/^\d{4}-\d\d-\d\d$/.test(d))];
 const month=isoDay().slice(0,7),fresh=LIFTS.flatMap(l=>history(l.key,entries).slice(1)).filter(r=>r.date.startsWith(month)).length,streak=weekStreak(dates);
 $('stats').replaceChildren(...[[have.length,'lifts with a record'],[fresh,'records broken this month'],[streak,`week${streak===1?'':'s'} in a row training`],...(total?[[show(total),'squat, bench and deadlift total']]:[])].map(([v,t])=>el('div',{},el('b',{},String(v)),el('span',{},t))))}
$('lift').append(...LIFTS.map(l=>el('option',{value:l.key},l.name)));
$('date').value=$('date').max=isoDay();$('unit').value=unit;
$('unit').onchange=()=>{unit=$('unit').value;store.set('fg.unit',unit);$('unitname').textContent=unit;render()};$('unitname').textContent=unit;
$('teennote').hidden=!minor;
$('add').onsubmit=ev=>{ev.preventDefault();const lift=LIFTS.find(l=>l.key===$('lift').value),r={lift:lift.key,w:Math.round(toLb(+$('weight').value)*100)/100,reps:Math.round(+$('reps').value),date:$('date').value};
 if(!okRecord(r)||r.w>lift.max||r.date>isoDay()){$('addmsg').textContent='Check the weight, reps and date.';return}
 const before=best(lift.key);if(!store.set('fg.prs',[...typed(),r])){$('addmsg').textContent='This browser would not save it.';return}
 const record=beats(r,before);$('addmsg').textContent=record?`New ${lift.name.toLowerCase()} record. ${before?'The old one stays in your history.':'Your first one is on the wall.'}`:`Saved. Your record is still ${show(before.w)} x ${before.reps}.`;
 if(record)celebrate();$('weight').value='';render()};
render();
})();
