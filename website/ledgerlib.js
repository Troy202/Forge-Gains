// Quests, seasons, badges and the yearly recap. Built on Iron. Only reads what is saved in this browser.
window.LedgerLib=(()=>{
const I=Iron,arr=v=>Array.isArray(v)?v:[],lbToUnit=(lb,u)=>u==='kg'?lb*I.KG:lb;
const ym=iso=>iso.slice(0,7),monthOf=s=>+s.slice(5,7)-1;
const prevMonth=(key,n=1)=>{const[y,m]=key.split('-').map(Number),d=new Date(y,m-1-n,1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`};
const lastDayOf=key=>{const[y,m]=key.split('-').map(Number);return I.iso(new Date(y,m,0))};
const sealed=()=>{const v=store.get('fg.sealed',{});return v&&typeof v==='object'&&!Array.isArray(v)?v:{}};
const nice=(v,step)=>Math.max(step,Math.round(v/step)*step);

/* ---------- a month's numbers ---------- */
function monthStats(d,key,today=I.iso(new Date()),days=I.byDay(d)){
 const out={sessions:0,trained:0,vol:0,runM:0,sets:0,mins:0,water:0,active:0};
 for(const v of days.values()){if(!v.date.startsWith(key))continue;out.sessions+=v.sessions.length;out.vol+=v.vol;out.runM+=v.runM;out.sets+=v.sets;out.mins+=v.mins;
  if(v.sessions.length)out.trained++;if(v.sessions.length||v.runs.length||v.daily)out.active++}
 const[y,m]=key.split('-').map(Number),n=new Date(y,m,0).getDate();
 for(let i=1;i<=n;i++){const k=`${key}-${String(i).padStart(2,'0')}`;if(k>today)break;if(I.foodOf(k).glasses>=6)out.water++}
 return out}
// Records broken in a month: a lift that beat an earlier best (the very first entry does not count).
function recordsIn(key){if(!window.PR)return null;let n=0;for(const l of LIFTS)try{n+=PR.history(l.key).filter((e,i)=>i>0&&e.date.startsWith(key)).length}catch{}return n}

/* ---------- quests: monthly goals set from your own recent months ---------- */
function quests(d,key,today=I.iso(new Date()),unit='lb'){
 const days=I.byDay(d),cur=monthStats(d,key,today,days),prior=[1,2,3].map(n=>monthStats(d,prevMonth(key,n),today,days)).filter(s=>s.active>0);
 const avg=f=>prior.length?prior.reduce((n,s)=>n+f(s),0)/prior.length:0,has=prior.length>0;
 const goalSessions=has&&avg(s=>s.trained)>0?I.clamp(Math.ceil(avg(s=>s.trained)*1.1),4,26):8;
 const av=avg(s=>s.vol),goalVol=av>0?nice(av*1.1,av>200000?10000:av>50000?5000:1000):40000;
 const ar=avg(s=>s.runM)/1609.344,goalRun=ar>0?Math.max(3,Math.round(ar*1.1)):6;
 const rec=recordsIn(key);
 const q=[
  {id:'days',name:'Show up',desc:`Train on ${goalSessions} different days.`,have:cur.trained,goal:goalSessions,fmt:'days'},
  {id:'iron',name:'Move the iron',desc:`Move ${num(lbToUnit(goalVol,unit))} ${unit} in total.`,have:cur.vol,goal:goalVol,fmt:'lb'},
  {id:'road',name:'Road work',desc:`Run ${goalRun} miles.`,have:cur.runM/1609.344,goal:goalRun,fmt:'mi'},
  {id:'water',name:'Water carrier',desc:'Drink six glasses of water on 12 days.',have:cur.water,goal:12,fmt:'days'}];
 if(rec!==null)q.push({id:'record',name:'Break a record',desc:'Beat one of your own records.',have:rec,goal:1,fmt:'count'});
 for(const x of q)x.done=x.have>=x.goal-1e-9;
 return q}
const num=n=>Math.round(n).toLocaleString('en-US');
const showHave=(x,unit)=>x.fmt==='lb'?`${num(lbToUnit(x.have,unit))} ${unit}`:x.fmt==='mi'?`${x.have.toFixed(1)} mi`:String(Math.floor(x.have));
const showGoal=(x,unit)=>x.fmt==='lb'?`${num(lbToUnit(x.goal,unit))} ${unit}`:x.fmt==='mi'?`${x.goal} mi`:String(x.goal);
// The months of the season that holds `key`, as keys. Winter runs from December to February.
function seasonMonths(key){const[y,m]=key.split('-').map(Number),mi=m-1,[name,ms]=I.seasonOf(mi),winter=name==='Winter forge',start=winter&&mi<2?y-1:y;
 const keys=ms.map(k=>`${winter&&k<2?start+1:start}-${String(k+1).padStart(2,'0')}`);return{name,keys}}
// Seal every finished quest in the ledger, once. Past months are filled in from your history.
function sync(d,today=I.iso(new Date()),unit='lb'){
 const reg=sealed(),added=[],dates=I.activeDates(d);if(!dates.length)return{added,current:[]};
 let key=ym(dates[0]);const stop=ym(today);const keys=[];
 while(key<=stop&&keys.length<120){keys.push(key);key=prevMonth(key,-1)}
 for(const k of keys)for(const x of quests(d,k,today,unit)){const id=`${k}:${x.id}`;if(x.done&&!reg[id]){reg[id]=k===stop?today:lastDayOf(k);added.push({id,key:k,name:x.name})}}
 const badgeAdded=syncBadges(d,today,reg);
 if(added.length||badgeAdded.length)store.set('fg.sealed',reg);
 return{added,current:added.filter(a=>a.key===stop),badges:badgeAdded}}
function syncBadges(d,today,reg=sealed()){const got=store.get('fg.badges',{}),b=got&&typeof got==='object'&&!Array.isArray(got)?got:{},fresh=[];
 const ctx=context(d,today,reg);
 for(const x of BADGES){if(b[x.id])continue;const r=x.test(ctx);if(r){b[x.id]=typeof r==='string'?r:today;fresh.push(x)}}
 if(fresh.length)store.set('fg.badges',b);return fresh}

/* ---------- counting level-ups ---------- */
// A level up is a session where an exercise's top weight beat the one before it.
function levelUps(log,from='0000-00-00',to='9999-99-99'){let n=0;const last=new Map();
 for(const s of [...log].sort((a,b)=>a.date.localeCompare(b.date)))for(const x of arr(s.ex)){if(x.kind!=='reps')continue;
  const w=Math.max(0,...arr(x.sets).filter(t=>t.done).map(t=>I.toLb(+t.w||0,s.unit)));if(!w)continue;
  const p=last.get(x.id);if(p&&w>p+.5&&s.date>=from&&s.date<=to)n++;last.set(x.id,w)}
 return n}

/* ---------- badges ---------- */
function context(d,today,reg){const days=I.byDay(d),sess=[...d.log].sort((a,b)=>a.date.localeCompare(b.date)),st=I.streak(I.activeDates(d),today);
 const nth=n=>sess.length>=n?sess[n-1].date:'';
 let run=0;const rankDate=[];sess.forEach(s=>{const before=I.rankAt(run);run+=I.volLb(s);const after=I.rankAt(run);for(let r=before+1;r<=after;r++)rankDate[r]=s.date});
 const big=sess.reduce((m,s)=>Math.max(m,I.volLb(s)),0),bigDay=sess.find(s=>I.volLb(s)===big)?.date||'';
 const hour=s=>s.began?new Date(s.began).getHours():-1;
 const early=sess.find(s=>hour(s)>=4&&hour(s)<7),night=sess.find(s=>hour(s)>=21),
  warrior=sess.find(s=>{const day=new Date(s.date+'T00:00:00').getDay();return day===6&&sess.some(o=>o.date===I.addDays(s.date,1))||day===0&&sess.some(o=>o.date===I.addDays(s.date,-1))});
 const longest=d.runs.reduce((m,r)=>Math.max(m,r.m),0),totalRun=d.runs.reduce((n,r)=>n+r.m,0);
 const firstRun=[...d.runs].sort((a,b)=>a.date.localeCompare(b.date))[0];
 let rec=0;if(window.PR)for(const l of LIFTS)try{rec+=Math.max(0,PR.history(l.key).length-1)}catch{}
 const water=[...days.values()].some(v=>I.foodOf(v.date).glasses>=8)||I.foodOf(today).glasses>=8;
 return{d,days,sess,st,nth,rankDate,big,bigDay,early,night,warrior,longest,totalRun,firstRun,rec,ups:levelUps(d.log),sealedN:Object.keys(reg).length,notes:Object.keys(d.notes).length,water,dailyN:Object.keys(d.daily).length,today}}
const B=(id,name,desc,glyph,test)=>({id,name,desc,glyph,test});
const BADGES=[
 B('first','First stamp','Finish your first workout.','plate',c=>c.nth(1)),
 B('ten','Regular','Finish 10 workouts.','plate',c=>c.nth(10)),
 B('fifty','Fifty strong','Finish 50 workouts.','barbell',c=>c.nth(50)),
 B('hundred','Centurion','Finish 100 workouts.','crown',c=>c.nth(100)),
 B('ton','A ton in a day','Move 2,000 lb in one workout.','anvil',c=>c.big>=2000&&c.bigDay),
 B('tenton','Ten tons','Move 20,000 lb in one workout.','anvil',c=>c.big>=20000&&c.bigDay),
 B('journeyman','Journeyman','Reach the Journeyman rank.','hammer',c=>c.rankDate[1]),
 B('ironworker','Ironworker','Reach the Ironworker rank.','hammer',c=>c.rankDate[2]),
 B('foreman','Foreman','Reach the Foreman rank.','shield',c=>c.rankDate[3]),
 B('master','Master smith','Reach the Master smith rank.','shield',c=>c.rankDate[4]),
 B('legend','Forge legend','Reach the top rank.','crown',c=>c.rankDate[5]),
 B('levelup','Level up','Add weight to a lift after hitting every rep.','arrow',c=>c.ups>=1),
 B('climber','Climber','Add weight to your lifts 10 times.','arrow',c=>c.ups>=10),
 B('breaker','Record breaker','Beat one of your own records.','star',c=>c.rec>=1),
 B('collector','Record collector','Beat your records 5 times.','star',c=>c.rec>=5),
 B('streak4','Four in a row','Train 4 weeks in a row.','flame',c=>c.st.best>=4),
 B('streak12','Twelve in a row','Train 12 weeks in a row.','flame',c=>c.st.best>=12),
 B('streak26','Half a year','Train 26 weeks in a row.','flame',c=>c.st.best>=26),
 B('firstrun','First run','Log a run.','boot',c=>c.firstRun&&c.firstRun.date),
 B('fiveK','Five kilometers','Run 5K in one go.','boot',c=>c.longest>=4975&&(c.d.runs.find(r=>r.m>=4975)||{}).date),
 B('marathon','Marathon, all told','Run 26.2 miles in total.','boot',c=>c.totalRun>=42195&&c.today),
 B('early','Early bird','Start a workout before 7 in the morning.','sun',c=>c.early&&c.early.date),
 B('night','Night owl','Start a workout after 9 at night.','moon',c=>c.night&&c.night.date),
 B('weekend','Weekend warrior','Train on a Saturday and the Sunday after.','calendar',c=>c.warrior&&c.warrior.date),
 B('water','Water works','Drink eight glasses in a day.','drop',c=>c.water&&c.today),
 B('journal','Journal keeper','Write 7 days of notes on the Calendar.','calendar',c=>c.notes>=7&&c.today),
 B('daily','Daily hammer','Finish the daily workout.','hammer',c=>c.dailyN>=1&&c.today),
 B('sealed','Quest sealed','Finish a monthly quest.','shield',c=>c.sealedN>=1&&c.today),
 B('sealed10','Ten seals','Finish 10 monthly quests.','shield',c=>c.sealedN>=10&&c.today)];

/* ---------- the year in iron ---------- */
const EQUIV=[[400000,'freight locomotives','a freight locomotive'],[90000,'passenger jets (empty)','a passenger jet, empty'],[24000,'school buses','a school bus'],[5000,'pickup trucks','a pickup truck'],[800,'grand pianos','a grand piano'],[200,'grown lions','a grown lion']];
function equivalent(lb){for(const[w,many,one]of EQUIV){const n=lb/w;if(n>=1)return{n,text:n>=2?`${num(n)} ${many}`:`about ${one}`,each:w}}return null}
function yearsWithData(d){const ys=new Set();for(const s of d.log)ys.add(+s.date.slice(0,4));for(const r of d.runs)ys.add(+r.date.slice(0,4));return[...ys].sort((a,b)=>b-a)}
function recap(d,year,unit='lb',today=I.iso(new Date())){
 const from=`${year}-01-01`,to=`${year}-12-31`,sess=d.log.filter(s=>s.date>=from&&s.date<=to).sort((a,b)=>a.date.localeCompare(b.date)),runs=d.runs.filter(r=>r.date>=from&&r.date<=to);
 const out={year,sessions:sess.length,days:new Set(sess.map(s=>s.date)).size,sets:0,reps:0,vol:0,monthVol:Array(12).fill(0),monthSessions:Array(12).fill(0),weekday:Array(7).fill(0),mins:0,top:null,most:null,ups:levelUps(d.log,from,to)};
 const sets=new Map();
 for(const s of sess){const v=I.volLb(s);out.vol+=v;out.monthVol[monthOf(s.date)]+=v;out.monthSessions[monthOf(s.date)]++;out.weekday[(new Date(s.date+'T00:00:00').getDay()+6)%7]++;out.mins+=+s.mins||0;
  for(const x of arr(s.ex)){const done=arr(x.sets).filter(t=>t.done);out.sets+=done.length;if(x.kind==='reps'){for(const t of done){out.reps+=+t.r||0;const lb=I.toLb(+t.w||0,s.unit);if(lb>0&&(!out.top||lb>out.top.lb))out.top={lb,w:+t.w,r:+t.r,unit:s.unit,id:x.id,date:s.date}}}
   if(done.length)sets.set(x.id,(sets.get(x.id)||0)+done.length)}}
 const best=[...sets].sort((a,b)=>b[1]-a[1])[0];if(best)out.most={id:best[0],sets:best[1],name:I.BY()[best[0]]?.name||best[0]};
 if(out.top)out.top.name=I.BY()[out.top.id]?.name||out.top.id;
 const mv=out.monthSessions.indexOf(Math.max(...out.monthSessions));out.busiest=out.sessions?mv:-1;
 const wd=out.weekday.indexOf(Math.max(...out.weekday));out.favDay=out.sessions?['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][wd]:'';
 out.longestStreak=I.streak([...sess.map(s=>s.date),...runs.map(r=>r.date)],to<today?to:today).best;
 out.runM=runs.reduce((n,r)=>n+r.m,0);out.runs=runs.length;out.longRun=runs.reduce((m,r)=>Math.max(m,r.m),0);
 const upTo=d.log.filter(s=>s.date<=to),before=d.log.filter(s=>s.date<from);
 out.rankEnd=I.rank(upTo);out.rankStart=I.rank(before);
 out.records=0;if(window.PR)for(const l of LIFTS)try{out.records+=PR.history(l.key).filter((e,i)=>i>0&&e.date>=from&&e.date<=to).length}catch{}
 out.sealed=Object.entries(sealed()).filter(([k])=>k.startsWith(String(year))).length;
 out.equiv=equivalent(out.vol);out.unit=unit;
 return out}

return{quests,monthStats,seasonMonths,sync,syncBadges,BADGES,context,levelUps,recap,yearsWithData,equivalent,showHave,showGoal,sealed,prevMonth,lastDayOf,recordsIn}})();
