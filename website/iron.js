// Iron: the numbers behind the Calendar, Ledger, Toolbox, Home and Log pages.
// It reads only what is already saved in this browser. Nothing in here is sent anywhere.
window.Iron=(()=>{
const KG=0.45359237,arr=v=>Array.isArray(v)?v:[],okDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d);
const num=n=>Math.round(n).toLocaleString('en-US');
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parse=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addDays=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return iso(d)};
const between=(a,b)=>Math.round((Date.UTC(...b.split('-').map((v,i)=>i===1?v-1:+v))-Date.UTC(...a.split('-').map((v,i)=>i===1?v-1:+v)))/864e5);
const dayNo=s=>Math.round(Date.UTC(...s.split('-').map((v,i)=>i===1?v-1:+v))/864e5);
const weekId=s=>Math.floor((dayNo(s)+3)/7);                // Monday-start weeks
const weekStart=s=>addDays(s,-((parse(s).getDay()+6)%7));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,+v||a));
const toLb=(w,u)=>u==='kg'?w/KG:w;
const fromLb=(w,u)=>u==='kg'?w*KG:w;
const half=v=>Math.round(v*2)/2;
const BY=()=>typeof byId!=='undefined'?byId:{};

/* ---------- what is saved ---------- */
const RANKS=[[0,'Apprentice'],[10000,'Journeyman'],[50000,'Ironworker'],[150000,'Foreman'],[400000,'Master smith'],[1000000,'Forge legend']];
const okRun=r=>r&&okDate(r.date)&&r.m>0&&r.m<=200000&&r.s>0&&r.s<=200000&&r.m/r.s<=7.7;
const doneSets=s=>arr(s.ex).reduce((n,x)=>n+arr(x&&x.sets).filter(t=>t&&t.done).length,0);
const volLb=s=>arr(s.ex).reduce((n,x)=>n+(x&&x.kind==='reps'?arr(x.sets).reduce((m,t)=>m+(t&&t.done?(+t.w||0)*(+t.r||0):0),0):0),0)/(s.unit==='kg'?KG:1);
function cleanNotes(v){const out={};if(!v||typeof v!=='object')return out;
 for(const[k,n]of Object.entries(v)){if(!okDate(k)||!n||typeof n!=='object')continue;
  const g=(x,a,b)=>x>=a&&x<=b?Math.round(x*2)/2:0;
  out[k]={sleep:g(+n.sleep,1,16),energy:g(+n.energy,1,5)|0,sore:g(+n.sore,1,5)|0,mood:['rough','meh','fine','good','great'].includes(n.mood)?n.mood:'',text:String(n.text||'').slice(0,280)}}
 return out}
function read(){
 const log=arr(store.get('fg.log',[])).filter(s=>s&&okDate(s.date)&&Array.isArray(s.ex)&&doneSets(s)>0);
 const runs=arr(store.get('fg.runs',[])).filter(okRun);
 const dailyRaw=store.get('fg.daily',{}),daily={};
 if(dailyRaw&&typeof dailyRaw==='object')for(const[k,v]of Object.entries(dailyRaw))if(okDate(k)&&v&&typeof v==='object'&&+v.score>0)daily[k]={score:+v.score,kind:v.kind==='time'?'time':'amrap',title:String(v.title||'').slice(0,40)};
 return{log,runs,daily,notes:cleanNotes(store.get('fg.notes',{}))}}
const foodOf=s=>{const f=store.get('fg.food.'+parse(s).toDateString(),{}),o=f&&typeof f==='object'?f:{};return{glasses:Math.max(0,+o.glasses||0),items:arr(o.items).length,kcal:arr(o.items).reduce((n,m)=>n+(+m?.t?.kcal||0),0)}};
function byDay(d){const m=new Map(),get=k=>{let v=m.get(k);if(!v){v={date:k,sessions:[],runs:[],vol:0,sets:0,mins:0,runM:0,daily:null};m.set(k,v)}return v};
 for(const s of d.log){const v=get(s.date);v.sessions.push(s);v.vol+=volLb(s);v.sets+=doneSets(s);v.mins+=+s.mins||0}
 for(const r of d.runs){const v=get(r.date);v.runs.push(r);v.runM+=r.m}
 for(const[k,x]of Object.entries(d.daily))get(k).daily=x;
 return m}
const activeDates=d=>[...byDay(d).keys()].sort();

/* ---------- streak, with freezes ----------
   Weeks in a row with something done. Every fourth week in a row earns a freeze (hold up to two).
   A missed week uses a freeze instead of breaking the run. This week never breaks it before it ends. */
function streak(dates,today=iso(new Date())){const had=new Set(dates.map(weekId));if(!had.size)return{n:0,best:0,bank:0,frozen:[]};
 const first=Math.min(...had),now=weekId(today);let n=0,best=0,bank=0;const frozen=[];
 for(let w=first;w<=now;w++){
  if(had.has(w)){n++;best=Math.max(best,n);if(n%4===0)bank=Math.min(2,bank+1)}
  else if(w===now){}
  else if(bank>0){bank--;frozen.push(w)}
  else n=0}
 return{n,best,bank,frozen}}
function totalLb(log){return arr(log).reduce((n,s)=>n+volLb(s),0)}
function rankAt(lb){let r=0;RANKS.forEach(([v],i)=>{if(lb>=v)r=i});return r}
function rank(log){const lb=totalLb(log),i=rankAt(lb),nx=RANKS[i+1];return{i,name:RANKS[i][1],lb,next:nx?nx[1]:'',toNext:nx?nx[0]-lb:0,pct:nx?(lb-RANKS[i][0])/(nx[0]-RANKS[i][0]):1}}

/* ---------- plates, one-rep max, warm-ups ---------- */
const PLATES={lb:[45,35,25,10,5,2.5],kg:[25,20,15,10,5,2.5,1.25]};
const BARS={lb:[[45,'Standard bar, 45 lb'],[35,'Women\'s bar, 35 lb'],[15,'Training bar, 15 lb'],[0,'No bar']],kg:[[20,'Standard bar, 20 kg'],[15,'Women\'s bar, 15 kg'],[10,'Training bar, 10 kg'],[0,'No bar']]};
// Plates for one side of the bar, biggest first. "left" is what could not be loaded with these plates.
function platesFor(total,unit='lb',bar,have){bar??=unit==='kg'?20:45;total=+total;const set=(have&&have.length?have:PLATES[unit]).slice().sort((a,b)=>b-a);
 if(!(total>=bar))return{side:[],left:0,loaded:bar,ok:false};
 let side=(total-bar)/2;const out=[];
 for(const p of set){const n=Math.floor(side/p+1e-9);if(n){out.push({p,n});side-=n*p}}
 const loaded=bar+2*out.reduce((s,o)=>s+o.p*o.n,0);
 return{side:out,left:Math.round(side*2*100)/100,loaded:Math.round(loaded*100)/100,ok:side<.001}}
const FORMULAS={epley:(w,r)=>r===1?w:w*(1+r/30),brzycki:(w,r)=>r===1?w:r<37?w*36/(37-r):0,lander:(w,r)=>r===1?w:100*w/(101.3-2.67123*r)};
function oneRepMax(w,r){w=+w;r=Math.round(+r);if(!(w>0)||!(r>=1)||r>30)return null;const v={};for(const k in FORMULAS)v[k]=FORMULAS[k](w,r);
 const vals=Object.values(v).filter(x=>x>0);return{...v,avg:vals.reduce((a,b)=>a+b,0)/vals.length,reliable:r<=10}}
const PCT=[[100,'1'],[95,'2'],[90,'4'],[85,'6'],[80,'8'],[75,'10'],[70,'12'],[65,'15'],[60,'20'],[55,'25 or more'],[50,'30 or more']];
const loadable=(w,unit)=>{const g=unit==='kg'?2.5:5;return Math.round(w/g)*g};
function percentTable(max,unit='lb'){return PCT.map(([p,reps])=>({pct:p,w:loadable(max*p/100,unit),reps}))}
// Warm-up sets that climb toward the first working weight. They are not counted as volume.
function ramp(work,unit='lb',bar){bar??=unit==='kg'?20:45;work=+work;const g=unit==='kg'?2.5:5;if(!(work>bar))return[];
 const plan=work>=bar*4?[[null,10],[.5,5],[.7,3],[.85,2],[.92,1]]:work>=bar*2.4?[[null,10],[.55,5],[.75,3],[.9,1]]:work>=bar*1.4?[[null,8],[.7,3]]:[[null,8]];
 const out=[];for(const[f,r]of plan){const w=f==null?bar:Math.max(bar,Math.round(work*f/g)*g);if(w>=work||(out.length&&w<=out.at(-1).w))continue;out.push({w,r})}
 return out}

/* ---------- interval timer ---------- */
// A list of timed pieces: [{name, secs, round, kind}]. The page keeps the clock, so a slow phone cannot make it drift.
function schedule(mode,o={}){const s=[],add=(name,secs,round,kind)=>{if(secs>0)s.push({name,secs:Math.round(secs),round,kind})};
 add('Get ready',clamp(o.ready??10,0,60),0,'ready');
 if(mode==='emom'){const n=clamp(o.rounds||10,1,90),every=clamp(o.every||60,15,300);for(let i=1;i<=n;i++)add('Go',every,i,'work')}
 else if(mode==='amrap')add('Work',clamp(o.minutes||10,1,90)*60,1,'work');
 else{const n=clamp(o.rounds||(mode==='tabata'?8:5),1,60),w=clamp(o.work||(mode==='tabata'?20:40),5,600),r=clamp(o.rest??(mode==='tabata'?10:20),0,600);
  for(let i=1;i<=n;i++){add('Work',w,i,'work');if(r&&i<n)add('Rest',r,i,'rest')}}
 return s}
const totalSecs=sch=>sch.reduce((n,x)=>n+x.secs,0);

/* ---------- plateaus ---------- */
// A lift whose top weight has not gone up in three or more sessions across two or more weeks.
function plateaus(log,unit='lb',today=iso(new Date())){const out=[],by=BY(),conv=(w,from)=>from===unit?w:half(unit==='kg'?w*KG:w/KG);
 const ids=new Set(arr(log).flatMap(s=>arr(s.ex).map(x=>x&&x.id)));
 for(const id of ids){
  const sess=arr(log).filter(s=>!s.easy).map(s=>({s,x:arr(s.ex).find(x=>x&&x.id===id&&x.kind==='reps')})).filter(o=>o.x&&arr(o.x.sets).some(t=>t.done&&+t.w>0)).sort((a,b)=>a.s.date.localeCompare(b.s.date)).map(({s,x})=>{
   const done=arr(x.sets).filter(t=>t.done);return{date:s.date,top:Math.max(...done.map(t=>conv(+t.w||0,s.unit))),hit:done.length>=x.planned&&done.every(t=>+t.r>=x.target),hard:x.feel==='hard'}});
  if(sess.length<4)continue;
  let k=0,max=sess[0].top;for(let i=1;i<sess.length;i++)if(sess[i].top>max+.4){k=i;max=sess[i].top}
  const stuck=sess.length-1-k,days=between(sess[k].date,sess.at(-1).date),recent=between(sess.at(-1).date,today)<=45;
  if(stuck<3||days<14||!recent)continue;
  const last=sess.slice(k+1),hits=last.filter(o=>o.hit).length,grind=last.filter(o=>o.hard||!o.hit).length,w=sess.at(-1).top,g=unit==='kg'?2.5:5;
  out.push({id,name:by[id]?.name||id,w:max,sessions:stuck+1,days,reason:hits>=3&&hits===last.length?'ready':'stuck',hits,grind,deload:Math.round(max*.9/g)*g,micro:unit==='kg'?1.25:2.5})}
 return out.sort((a,b)=>b.days-a.days)}

/* ---------- the Foreman's weekly report ---------- */
const pick=(list,seed)=>list[Math.abs(seed)%list.length];
function report(d,today=iso(new Date()),unit='lb',opts={}){
 const days=byDay(d),from=addDays(today,-6),pFrom=addDays(today,-13),pTo=addDays(today,-7),seed=weekId(today);
 const inR=(k,a,b)=>k>=a&&k<=b,sum=(a,b,f)=>[...days.values()].filter(v=>inR(v.date,a,b)).reduce((n,v)=>n+f(v),0);
 const sessions=sum(from,today,v=>v.sessions.length),trained=sum(from,today,v=>v.sessions.length?1:0),vol=sum(from,today,v=>v.vol),pvol=sum(pFrom,pTo,v=>v.vol);
 const runM=sum(from,today,v=>v.runM),pRunM=sum(pFrom,pTo,v=>v.runM),mi=m=>(m/1609.344).toFixed(1);
 // Lifts that went up: this week's top weight beat everything before the week.
 const tops=new Map();for(const s of d.log)for(const x of arr(s.ex)){if(x.kind!=='reps')continue;const w=Math.max(0,...arr(x.sets).filter(t=>t.done).map(t=>toLb(+t.w||0,s.unit)));if(!w)continue;
  const t=tops.get(x.id)||{before:0,week:0};if(s.date<from)t.before=Math.max(t.before,w);else if(s.date<=today)t.week=Math.max(t.week,w);tops.set(x.id,t)}
 const ups=[...tops].filter(([,t])=>t.before>0&&t.week>t.before+.5).map(([id,t])=>({name:BY()[id]?.name||id,from:half(fromLb(t.before,unit)),to:half(fromLb(t.week,unit)),gain:t.week-t.before})).sort((a,b)=>b.gain-a.gain);
 let water=0;for(let i=0;i<7;i++)if(foodOf(addDays(today,-i)).glasses>=6)water++;
 const st=streak(activeDates(d),today),lines=[],say=t=>lines.push(t),big=ups[0];
 const none=!d.log.length&&!d.runs.length;
 if(none)say('Nothing on the sheet yet. Do one session and I will have something to say.');
 else{
  if(!sessions&&!runM)say(pick(['No sessions on the sheet this week. The iron is patient, but it is getting dusty.','Quiet week. Come back when you can. One light session is plenty to start again.','Nothing logged in seven days. No lecture from me. Pick the easiest day on your plan and begin.'],seed));
  else if(sessions>=4)say(pick([`${sessions} sessions in seven days. That is a full week of work.`,`${sessions} times under the bar this week. Acceptable. More than acceptable.`],seed));
  else if(sessions>=2)say(pick([`${sessions} sessions this week. Steady work beats heroic work.`,`${sessions} sessions on the sheet. A solid week.`],seed));
  else if(sessions===1)say('One session this week. That counts, and it keeps the habit warm.');
  else say(`No lifting this week, but you ran ${mi(runM)} miles. Good.`);
  if(big)say(`${big.name} went from ${big.from} to ${big.to} ${unit}. ${ups.length>1?`${ups.length-1} more lift${ups.length>2?'s':''} went up too. `:''}${pick(['That is how it is done.','Earned, not given.'],seed)}`);
  if(pvol>0&&vol>0){const ch=Math.round((vol-pvol)/pvol*100);
   if(ch>=10)say(`Weight moved is up ${ch}% on last week. Keep an eye on sleep so it keeps going.`);
   else if(ch<=-10)say(`Weight moved is down ${-ch}% on last week. A lighter week is fine if you meant it.`)}
  if(runM>0&&sessions)say(`You also ran ${mi(runM)} miles${pRunM>0&&runM>pRunM*1.1?', more than last week':''}.`);
  if(water>=5)say(`Water: you hit six glasses on ${water} of 7 days. Good habit.`);
  else if(opts.water!==false&&water===0&&sessions)say('Water: no day reached six glasses. The home page has a one-tap glass button.');
  if(opts.plateaus?.length){const p=opts.plateaus[0];say(`${p.name} has sat at ${p.w} ${unit} for ${p.sessions} sessions. The plateau detective on the Log page has ideas.`)}
  if(st.n>=2)say(`${st.n} weeks in a row${st.bank?`, with ${st.bank} freeze${st.bank>1?'s':''} in the bank`:''}.`);
  else if(st.frozen.includes(weekId(addDays(today,-7))))say('A freeze covered last week, so your streak is safe. Train this week to keep it.')}
 return{lines,sessions,trained,vol,pvol,runM,ups,water,streak:st,sign:'The Foreman',range:[from,today]}}

/* ---------- themes: accent colors that unlock with rank ---------- */
const THEMES=[
 {id:'brass',name:'Forge brass',rank:0,a:'#c49a45',o:'#9e3b2e',about:'The original. Brass on charcoal.'},
 {id:'ember',name:'Ember',rank:1,a:'#e8924a',o:'#8e2f22',about:'Hot iron, fresh from the fire.'},
 {id:'steel',name:'Cold steel',rank:2,a:'#92b8cf',o:'#41607a',about:'Quench-blue tool steel.'},
 {id:'verdigris',name:'Verdigris',rank:3,a:'#73c7ac',o:'#2f6b5c',about:'Old copper gone green.'},
 {id:'royal',name:'Royal plum',rank:4,a:'#cba6ec',o:'#5d3c8a',about:'A master smith\'s maker\'s mark.'},
 {id:'legend',name:'Forge legend',rank:5,a:'#ffd36b',o:'#7a1f1f',about:'Gold leaf on oxblood. Earned the hard way.',glow:true}];
const hexOk=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
function applyTheme(t=store.get('fg.theme',null),root=document.documentElement){
 if(t&&hexOk(t.a)&&hexOk(t.o)){root.style.setProperty('--brass',t.a);root.style.setProperty('--oxblood',t.o);root.dataset.glow=t.glow?'1':''}
 else{root.style.removeProperty('--brass');root.style.removeProperty('--oxblood');delete root.dataset.glow}}
const accent=()=>{const t=store.get('fg.theme',null);return t&&hexOk(t.a)?t.a:'#c49a45'};

/* ---------- speaking a set: "bench 135 for 8" ---------- */
const ONES={zero:0,oh:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19};
const TENS={twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
const isNW=w=>w in ONES||w in TENS||w==='hundred';
// Turns runs of number words into digits: "one thirty five" is 135, "two twenty five" is 225.
function numberWords(text){const t=String(text).toLowerCase().replace(/[,]/g,' ').replace(/-/g,' ').split(/\s+/).filter(Boolean),out=[];
 for(let i=0;i<t.length;){
  if(!isNW(t[i])||t[i]==='hundred'){out.push(t[i]);i++;continue}
  const w=t[i];let n=null,used=1;
  const teen=x=>x in ONES&&ONES[x]>=10,one=x=>x in ONES&&ONES[x]<10&&x!=='zero';
  if(w==='oh'||w==='zero'){out.push(w==='oh'&&!one(t[i+1])?'oh':'0');i++;continue}
  if(w in TENS){n=TENS[w];if(one(t[i+1])){n+=ONES[t[i+1]];used=2}}
  else if(teen(w)){n=ONES[w]}
  else if(t[i+1]==='hundred'){n=ONES[w]*100;used=2;let j=i+2;if(t[j]==='and')j++;
   if(t[j]in TENS){n+=TENS[t[j]];used=j-i+1;if(one(t[j+1])){n+=ONES[t[j+1]];used++}}else if(teen(t[j])){n+=ONES[t[j]];used=j-i+1}else if(one(t[j])){n+=ONES[t[j]];used=j-i+1}}
  else if(one(w)&&(t[i+1]in TENS||teen(t[i+1]))){const h=ONES[w]*100;if(t[i+1]in TENS){n=h+TENS[t[i+1]];used=2;if(one(t[i+2])){n+=ONES[t[i+2]];used=3}}else{n=h+ONES[t[i+1]];used=2}}
  else if(one(w)&&t[i+1]==='oh'&&one(t[i+2])){n=ONES[w]*100+ONES[t[i+2]];used=3}
  else n=ONES[w];
  out.push(String(n));i+=used}
 return out.join(' ')}
const SYN=[[/\bdead\s*lifts?\b/g,'deadlift'],[/\bpull\s*ups?\b/g,'pullup'],[/\bpush\s*ups?\b/g,'pushup'],[/\bchin\s*ups?\b/g,'chinup'],[/\bpull\s*downs?\b/g,'pulldown'],[/\bsit\s*ups?\b/g,'situp'],[/\bo\.?h\.?p\.?\b/g,'military press'],[/\boverhead\b/g,'military'],[/\bbenching\b/g,'bench'],[/\bsquatting\b/g,'squat']];
const STOP=new Set(['barbell','dumbbell','dumbbells','the','a','on','with','grip','medium','wide','close','narrow','powerlifting','version','and','my','set','of','at','for','to','press_']);
const stem=w=>w.length>3&&w.endsWith('s')&&!w.endsWith('ss')?w.slice(0,-1):w;
const toks=s=>{let t=String(s).toLowerCase().replace(/[_-]/g,' ');for(const[re,to]of SYN)t=t.replace(re,to);return t.replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(Boolean).map(stem).filter(w=>!STOP.has(w))};
// Which exercise on the sheet was named? Returns an index, or -1.
function matchExercise(text,names){const said=new Set(toks(text.replace(/\d+(\.\d+)?/g,' ')));let best=-1,score=0;
 names.forEach((n,i)=>{const t=toks(n);if(!t.length)return;const hit=t.filter(w=>said.has(w)).length;if(!hit)return;const s=hit+hit/t.length;if(s>score){score=s;best=i}});
 return best}
// {kind:'undo'|'set', ex, w, r, unit}. w and r may be null when they were not said.
function parseVoice(text,names=[]){const raw=String(text||'').trim();if(!raw)return null;
 const t=numberWords(raw).toLowerCase().replace(/[,]/g,' ').replace(/\bpounds?\b|\blbs?\b/g,' lb ').replace(/\bkilos?\b|\bkilograms?\b|\bkgs?\b/g,' kg ').replace(/\s+/g,' ').trim();
 if(/^(undo|cancel|scratch that|take that back|remove last)\b/.test(t))return{kind:'undo'};
 const unit=/\bkg\b/.test(t)?'kg':/\blb\b/.test(t)?'lb':'',ex=matchExercise(t,names);
 const nums=[...t.matchAll(/(\d+(?:\.\d+)?)/g)].map(m=>({v:+m[1],i:m.index,end:m.index+m[0].length}));
 let w=null,r=null;
 const rep=t.match(/(\d+)\s*(?:reps?|times|repetitions)\b/);if(rep)r=+rep[1];
 const wt=t.match(/(\d+(?:\.\d+)?)\s*(lb|kg)\b/)||t.match(/\bat\s+(\d+(?:\.\d+)?)\b/);if(wt)w=+wt[1];
 if(w==null||r==null){const rest=nums.filter(n=>n.v!==w&&n.v!==r||(n.v===w&&n.v===r));
  if(w==null&&r==null){
   if(nums.length>=2){const[a,b]=nums,between_=t.slice(a.end,b.i);
    if(/\b(for|x|by|times|into|and)\b|×|\*/.test(between_)||true){w=a.v;r=b.v;if(/^\s*(?:reps?\s+(?:at|of)|at)\b/.test(between_)){w=b.v;r=a.v}}}
   else if(nums.length===1){if(/reps?\b/.test(t))r=nums[0].v;else if(nums[0].v>50)w=nums[0].v;else r=nums[0].v}}
  else if(w==null&&nums.length){const o=nums.find(n=>n.v!==r);if(o)w=o.v}
  else if(r==null&&nums.length){const o=nums.find(n=>n.v!==w);if(o)r=o.v}}
 if(w!=null&&r!=null&&w<r&&!unit&&nums.length>=2&&w<=30&&r>30){[w,r]=[r,w]}
 if(r!=null&&(r<1||r>300))r=null;if(w!=null&&(w<0||w>2500))w=null;
 if(w==null&&r==null&&!/\b(done|stamp|finished|next)\b/.test(t))return null;
 return{kind:'set',ex,w,r,unit}}

/* ---------- small things the pages share ---------- */
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const SEASONS=[['Winter forge',[11,0,1]],['Spring thaw',[2,3,4]],['Summer heat',[5,6,7]],['Autumn iron',[8,9,10]]];
const seasonOf=m=>SEASONS.find(([,ms])=>ms.includes(m))||SEASONS[0];
return{BY,KG,RANKS,THEMES,PCT,PLATES,BARS,FORMULAS,iso,parse,addDays,between,weekId,weekStart,clamp,toLb,fromLb,half,num,okDate,okRun,read,byDay,activeDates,foodOf,volLb,doneSets,
 streak,totalLb,rankAt,rank,platesFor,oneRepMax,percentTable,loadable,ramp,schedule,totalSecs,plateaus,report,applyTheme,accent,hexOk,numberWords,matchExercise,parseVoice,MONTHS,SEASONS,seasonOf,cleanNotes}})();
