// Personal records for lifts, bodyweight reps and running. Lifts and reps come from sets ticked
// off in the workout log or typed in here; running times come from the run log.
(()=>{
const KG=0.45359237;
let unit=store.get('fg.unit','lb');
const show=lb=>`${Math.round((unit==='kg'?lb*KG:lb)*2)/2} ${unit}`;
const toLb=v=>unit==='kg'?v/KG:v;
const isReps=key=>eventOf(key)?.group==='reps',isRun=key=>eventOf(key)?.group==='run';
const okRecord=r=>r&&!!liftOf(r.lift?eventOf(r.lift)?.ids?.[0]:'')&&(isReps(r.lift)?r.w>=0&&r.w<=1500&&r.reps<=500:r.w>0&&r.w<=2500&&r.reps<=100)&&r.reps>=1&&/^\d{4}-\d\d-\d\d$/.test(r.date);
const typed=()=>{const v=store.get('fg.prs',[]);return Array.isArray(v)?v.filter(okRecord):[]};
function fromLog(){const log=store.get('fg.log',[]),out=[];
 for(const s of Array.isArray(log)?log:[])for(const x of s?.ex||[]){const lift=liftOf(x.id);if(!lift||x.kind!=='reps')continue;
  for(const t of x.sets||[]){const w=s.unit==='kg'?+t.w/KG:+t.w,r={lift:lift.key,w,reps:+t.r,date:s.date,from:'log'};if(t.done&&okRecord(r))out.push(r)}}
 return out}
const all=()=>[...fromLog(),...typed()];
// Running: faster wins. Reps: more wins. Lifting: heavier wins, then more reps at that weight.
const beats=(a,b)=>!b||(isRun(a.lift)?a.s<b.s-.5:isReps(a.lift)?a.reps>b.reps:a.w>b.w+0.01||Math.abs(a.w-b.w)<=0.01&&a.reps>b.reps);
function runEntries(key){if(!window.Runs)return[];const{m}=eventOf(key),v=store.get('fg.runs',[]);
 return(Array.isArray(v)?v.filter(Runs.okRun):[]).map(r=>({lift:key,s:Runs.timeFor(r,m),date:r.date,id:r.id,from:r.src==='typed'?'typed':'run'})).filter(r=>r.s>=eventOf(key).min)}
/* Each entry that was a new record on its day, oldest first. */
function history(key,entries=all()){const out=[];let best=null;
 const list=isRun(key)?runEntries(key).sort((a,b)=>a.date.localeCompare(b.date)||b.s-a.s):entries.filter(r=>r.lift===key).sort((a,b)=>a.date.localeCompare(b.date)||(isReps(key)?a.reps-b.reps:a.w-b.w||a.reps-b.reps));
 for(const r of list)if(beats(r,best)){best=r;if(out.at(-1)?.date===r.date)out[out.length-1]=r;else out.push(r)}
 return out}
const best=(key,entries)=>history(key,entries).at(-1)||null;
// Epley's estimate of a one-rep max. It gets unreliable past 10 reps.
const estimate=entries=>Math.max(0,...entries.filter(r=>r.reps<=10).map(r=>r.reps===1?r.w:r.w*(1+r.reps/30)));
window.PR={history,best,estimate,beats,all,fromLog};

if(!$('wall'))return;
const minor=isMinor();
const value=r=>isRun(r.lift)?r.s:isReps(r.lift)?r.reps:r.w;
const amount=(key,v)=>isRun(key)?runTime(v):isReps(key)?`${v} rep${v===1?'':'s'}`:show(v);
const line=r=>isRun(r.lift)?runTime(r.s):isReps(r.lift)?amount(r.lift,r.reps):`${show(r.w)} x ${r.reps}`;
const club=(key,g)=>isRun(key)?`Under ${runTime(g)}`:`${amount(key,g).replace(/ reps?$/,' rep')} club`;
// Higher on the chart is always better, so running times are flipped.
function chart(points){const NS='http://www.w3.org/2000/svg',node=(t,a)=>{const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);return n};
 const key=points[0].lift,v=points.map(p=>isRun(key)?-value(p):value(p)),lo=v[0],hi=v.at(-1),x=i=>14+i*292/(v.length-1),y=n=>hi===lo?60:100-(n-lo)/(hi-lo)*80;
 const svg=node('svg',{viewBox:'0 0 320 120',role:'img','aria-label':'Record history: '+points.map(p=>`${niceDay(p.date)} ${line(p)}`).join('; ')});
 svg.append(node('polyline',{points:v.map((n,i)=>`${x(i)},${y(n)}`).join(' '),fill:'none',stroke:'#9e3b2e','stroke-width':3}));
 v.forEach((n,i)=>svg.append(node('circle',{cx:x(i),cy:y(n),r:5,fill:'#c49a45',stroke:'#17181a','stroke-width':2})));
 return svg}
async function drop(ev,r){const run=isRun(ev.key);
 if(!await ask(run?'Delete this run? It comes out of your run log too.':'Delete this record?','Delete it'))return;
 if(run){const v=store.get('fg.runs',[]);store.set('fg.runs',v.filter(x=>x.id!==r.id))}
 else{const list=typed(),i=list.findIndex(x=>x.lift===r.lift&&x.date===r.date&&x.w===r.w&&x.reps===r.reps);if(i>=0)list.splice(i,1);store.set('fg.prs',list)}
 render()}
function plaque(ev,h,entries){const top=h.at(-1),key=ev.key,run=isRun(key),reps=isReps(key);
 const max=run||reps?0:estimate(entries.filter(r=>r.lift===key)),done=ev.goals.filter(g=>run?top.s<g:value(top)>=g-(reps?0:.5));
 const next=run?[...ev.goals].sort((a,b)=>b-a).find(g=>top.s>=g):ev.goals.find(g=>value(top)<g-(reps?0:.5));
 const won=done.length?(run?Math.min(...done):Math.max(...done)):null;
 const href=`board.html?lift=${key}&v=${Math.round(value(top)*10)/10}&reps=${run||reps?1:top.reps}&date=${top.date}`;
 return el('article',{class:'plaque'},el('h3',{},ev.name),
  el('p',{class:'big'},amount(key,value(top))),el('p',{},run||reps?niceDay(top.date):`${top.reps} rep${top.reps>1?'s':''}, ${niceDay(top.date)}`),
  minor||!max||top.reps===1&&max<=top.w+0.5?null:el('p',{class:'est'},`Estimated one-rep max: ${show(max)}. An estimate, not something to test alone.`),
  won===null?null:el('p',{},el('span',{class:'club'},club(key,won))),
  run?next?el('p',{},`Next goal: ${club(key,next).toLowerCase()}.`):null:next&&!minor?el('p',{},`Next: ${club(key,next)}, ${amount(key,next-value(top))} to go.`):minor?el('p',{},reps?'Next goal: one more clean rep.':'Next goal: the same weight for one more clean rep.'):null,
  h.length>1?el('p',{class:'gain'},run?`${runTime(h[0].s-top.s)} faster than ${niceDay(h[0].date)}.`:`Up ${amount(key,value(top)-value(h[0]))} since ${niceDay(h[0].date)}.`):null,
  h.length>1?chart(h):null,
  el('details',{},el('summary',{},`Record history (${h.length})`),el('ol',{reversed:true},...[...h].reverse().map(r=>el('li',{},`${niceDay(r.date)}: ${line(r)}${r.from==='log'?', from your log':r.from==='run'?', from your run log':''}`,
   r.from==='log'||r.from==='run'?null:el('button',{type:'button',class:'mini','aria-label':`Delete ${ev.name} from ${niceDay(r.date)}`,onclick:()=>drop(ev,r)},'Delete'))))),
  minor?null:el('div',{class:'row'},el('a',{class:'mini',href},'Put it on the PR board')))}
function pick(key){$('lift').value=key;fields();$('add').scrollIntoView();(isRun(key)?$('min'):isReps(key)?$('reps'):$('weight')).focus({preventScroll:true})}
function render(){const entries=all(),sections=[];let have=0,fresh=0;const month=isoDay().slice(0,7);
 for(const[group,title]of GROUPS){const cards=[],open=[];
  for(const ev of EVENTS.filter(e=>e.group===group)){const h=history(ev.key,entries);
   if(!h.length){open.push(el('button',{type:'button',class:'mini',onclick:()=>pick(ev.key)},ev.name));continue}
   have++;fresh+=h.slice(1).filter(r=>r.date.startsWith(month)).length;cards.push(plaque(ev,h,entries))}
  sections.push(el('h3',{class:'group'},title),cards.length?el('div',{class:'wall-grid'},...cards):null,
   open.length?el('p',{class:'open-label'},'Add a first record:'):null,open.length?el('div',{class:'open'},...open):null)}
 $('wall').replaceChildren(...sections.filter(Boolean));
 const big=['squat','bench','deadlift'].map(k=>best(k,entries)),total=big.every(Boolean)?big.reduce((s,r)=>s+r.w,0):0;
 const dates=[...(store.get('fg.log',[])||[]),...(store.get('fg.runs',[])||[])].map(s=>s?.date).filter(d=>/^\d{4}-\d\d-\d\d$/.test(d));
 const streak=weekStreak(dates);
 $('stats').replaceChildren(...[[have,'records on the wall'],[fresh,'records broken this month'],[streak,`week${streak===1?'':'s'} in a row training`],...(total?[[show(total),'squat, bench and deadlift total']]:[])].map(([v,t])=>el('div',{},el('b',{},String(v)),el('span',{},t))))}
// The form asks only for what the chosen event needs.
function fields(){const key=$('lift').value,run=isRun(key),reps=isReps(key);
 for(const n of document.querySelectorAll('[data-for]'))n.hidden=!n.dataset.for.split(' ').includes(run?'run':reps?'reps':'lift')}
$('lift').append(...GROUPS.map(([g,t])=>el('optgroup',{label:t},...EVENTS.filter(e=>e.group===g).map(e=>el('option',{value:e.key},e.name)))));
$('lift').onchange=()=>{$('addmsg').textContent='';fields()};fields();
$('date').value=$('date').max=isoDay();$('unit').value=unit;
$('unit').onchange=()=>{unit=$('unit').value;store.set('fg.unit',unit);$('unitname').textContent=unit;render()};$('unitname').textContent=unit;
$('teennote').hidden=!minor;
$('add').onsubmit=ev=>{ev.preventDefault();const event=eventOf($('lift').value),key=event.key,date=$('date').value,run=isRun(key),reps=isReps(key);
 const say=t=>{$('addmsg').textContent=t},before=best(key);let r;
 if(run){const s=(+$('hr').value||0)*3600+(+$('min').value||0)*60+(+$('sec').value||0);r={lift:key,s,date};
  if(!(s>=event.min&&s<=event.max&&date&&date<=isoDay())){say('Check the time and date.');return}
  const v=store.get('fg.runs',[]);if(!store.set('fg.runs',[...(Array.isArray(v)?v:[]),{id:Date.now(),date,m:Math.round(event.m),s,src:'typed'}])){say('This browser would not save it.');return}}
 else{r={lift:key,w:reps?0:Math.round(toLb(+$('weight').value)*100)/100,reps:Math.round(+$('reps').value),date};
  if(!okRecord(r)||(reps?r.reps>event.max:r.w>event.max)||date>isoDay()){say(reps?'Check the reps and date.':'Check the weight, reps and date.');return}
  if(!store.set('fg.prs',[...typed(),r])){say('This browser would not save it.');return}}
 const record=beats(r,before);say(record?`New ${event.name.toLowerCase()} record. ${before?'The old one stays in your history.':'Your first one is on the wall.'}`:`Saved. Your record is still ${line(before)}.`);
 if(record)celebrate();for(const id of['weight','hr','min','sec'])$(id).value='';render()};
/* ---------- strength trend: best estimated 1RM per day for one lift ---------- */
function trend(){const entries=all(),keys=EVENTS.filter(e=>e.group!=='run'&&e.group!=='reps'&&entries.some(r=>r.lift===e.key&&r.reps<=10));
 const sel=$('tlift'),keep=sel.value;sel.replaceChildren(...keys.map(e=>el('option',{value:e.key},e.name)));if(keys.some(e=>e.key===keep))sel.value=keep;
 const box=$('trend');if(!keys.length){box.replaceChildren(el('p',{},'Log a few sets of a barbell lift and your trend line appears here.'));$('trendnote').textContent='';return}
 const key=sel.value,by={};for(const r of entries.filter(r=>r.lift===key&&r.reps<=10)){const e=estimate([r]);if(!by[r.date]||e>by[r.date])by[r.date]=e}
 const pts=Object.entries(by).sort((a,b)=>a[0].localeCompare(b[0]));
 if(pts.length<2){box.replaceChildren(el('p',{},`One day logged so far: ${show(pts[0][1])} estimated. Train this lift again and the line will draw.`));$('trendnote').textContent='';return}
 const NS='http://www.w3.org/2000/svg',node=(t,a,txt)=>{const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);if(txt!=null)n.textContent=txt;return n};
 const v=pts.map(p=>unit==='kg'?p[1]*KG:p[1]),lo=Math.min(...v),hi=Math.max(...v),pad=(hi-lo)*.15||5,y0=lo-pad,y1=hi+pad,W=640,H=260,L=46,R=14,T=14,B=30;
 const t0=Date.parse(pts[0][0]),t1=Date.parse(pts.at(-1)[0]),X=d=>L+(Date.parse(d)-t0)/(t1-t0||1)*(W-L-R),Y=n=>T+(1-(n-y0)/(y1-y0))*(H-T-B);
 const svg=node('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':`Estimated one-rep max for ${EVENTS.find(e=>e.key===key).name}: from ${Math.round(v[0])} to ${Math.round(v.at(-1))} ${unit} over ${pts.length} days.`});
 for(let i=0;i<=3;i++){const n=y0+(y1-y0)*i/3;svg.append(node('line',{x1:L,x2:W-R,y1:Y(n),y2:Y(n),class:'gd'}),node('text',{x:L-6,y:Y(n)+4,'text-anchor':'end'},String(Math.round(n))))}
 svg.append(node('text',{x:L,y:H-8},niceDay(pts[0][0])),node('text',{x:W-R,y:H-8,'text-anchor':'end'},niceDay(pts.at(-1)[0])));
 svg.append(node('polyline',{class:'ln',points:pts.map((p,i)=>`${X(p[0])},${Y(v[i])}`).join(' ')}));
 pts.forEach((p,i)=>svg.append(node('circle',{class:'dt',cx:X(p[0]),cy:Y(v[i]),r:5})));
 box.replaceChildren(svg);const d=v.at(-1)-v[0];
 $('trendnote').textContent=`${Math.round(v.at(-1))} ${unit} now, ${d>=0?'up':'down'} ${Math.abs(Math.round(d))} ${unit} since ${niceDay(pts[0][0])}. Highest day: ${Math.round(hi)} ${unit}.`}
$('tlift').onchange=trend;

render();trend();
})();
