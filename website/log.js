// Workout log: record sets, time the rest, say when to add weight, and keep the history.
const plan=loadPlan();
const KG=0.45359237;
let unit=store.get('fg.unit','lb');
const cleanLog=l=>(Array.isArray(l)?l:[]).filter(s=>s&&/^\d{4}-\d\d-\d\d$/.test(s.date)&&Array.isArray(s.ex));
let log=cleanLog(store.get('fg.log',[]));
const restStart=plan.profile?.rest||REST_DEFAULT[plan.goal]||90;
let rest=store.get('fg.rest',null)||restStart;
const convert=(w,from)=>from===unit?w:Math.round((unit==='kg'?w*KG:w/KG)*2)/2;
const toLb=(w,u)=>u==='kg'?w/KG:w;
const isoDate=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const nice=iso=>{const[y,m,d]=iso.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})};
const num=n=>Math.round(n).toLocaleString('en-US');
const FEEL={easy:'easy',good:'solid',hard:'a grind'};
const cleanName=v=>String(v||'').replace(/[<>]/g,'').trim().slice(0,24);
const clockLong=s=>{s=Math.max(0,Math.floor(s));const h=Math.floor(s/3600);return(h?h+':'+String(Math.floor(s%3600/60)).padStart(2,'0'):Math.floor(s/60))+':'+String(s%60).padStart(2,'0')};

/* ---------- when to add weight ---------- */
const lastTimes=(id,before)=>log.filter(s=>s.date<before&&s.ex.some(x=>x.id===id&&x.sets.some(t=>t.done))).sort((a,b)=>b.date.localeCompare(a.date))
 .map(s=>{const x=s.ex.find(x=>x.id===id);return{date:s.date,unit:s.unit,target:x.target,planned:x.planned,sets:x.sets.filter(t=>t.done),easy:s.easy,feel:x.feel||''}});
const lowerBody=e=>['quadriceps','hamstrings','glutes','lower back'].includes(e.muscles[0]);
let backWeeks=0;
const bodyweight=e=>e.equipment==='body only';
const hitEvery=h=>!!h&&h.sets.length>=h.planned&&h.sets.every(t=>+t.r>=h.target);
const topOf=h=>Math.max(0,...h.sets.map(t=>convert(+t.w||0,h.unit)));
/* The rule: finish every planned set with no missed reps and the weight goes up.
   If it felt easy the jump is bigger. If it was a grind, repeat it once first.
   Two rough sessions in a row bring the weight down a little. */
function progress(e,item,day,all){const history=all.filter(h=>!h.easy),last=history[0]||all[0];
 if(!last)return{last:null,weight:'',text:item.unit!=='reps'?'First time: hold what you can with good form.':bodyweight(e)?'First time: stop with 2 or 3 good reps left.':'First time: pick a weight you could lift 2 or 3 more times than planned.'};
 const top=topOf(last),reps=last.sets.map(t=>+t.r||0);
 const summary=`Last time (${nice(last.date)}): ${reps.length} set${reps.length>1?'s':''} of ${reps.join(', ')}${top?` at up to ${top} ${unit}`:''}${last.feel?`, felt ${FEEL[last.feel]}`:''}.`;
 if(item.unit!=='reps')return{last:summary,weight:top||'',text:'Aim to match it or hold a little longer.'};
 // A deload week the plateau detective set up: lighter for a week, then the normal rule takes over.
 const dl=store.get('fg.deload',{})[e.id];
 if(dl&&dl.until>=isoDate(new Date())){const w=convert(dl.w,dl.unit);return{last:summary,weight:w,text:`Deload week: ${w} ${unit}, about 90%. Keep every rep easy, then build back up.`}}
 // Comeback mode: after time away the numbers restart lower so getting back in is safe.
 const away=Math.floor((Date.parse(isoDate(new Date())+'T12:00:00')-Date.parse(last.date+'T12:00:00'))/864e5);
 if(away>=14&&!day.easy&&top&&!bodyweight(e)){const f=away>=56?.7:away>=28?.8:.9,grid2=unit==='kg'?1.25:2.5,w=Math.max(grid2,Math.round(top*f/grid2)*grid2);backWeeks=Math.max(backWeeks,Math.floor(away/7));
  return{last:summary,weight:w,back:true,text:`Welcome back after ${Math.floor(away/7)} weeks. Start at ${w} ${unit} (${Math.round(f*100)}% of your last), keep every rep easy and build up.`}}
 if(day.easy)return{last:summary,weight:top||'',text:'Easier week: keep the weight, do fewer sets, leave more in the tank.'};
 const hitAll=hitEvery(last),struggled=h=>h&&h.sets.every(t=>+t.r<h.target-2);
 if(bodyweight(e)&&!top)return{last:summary,weight:'',up:hitAll,text:hitAll?(last.feel==='easy'?'Every rep, and it felt easy. Add 2 reps to each set, or try a harder version.':'You hit every rep. Add 1 rep to each set, or try a harder version.'):`Aim for ${item.reps} on every set.`};
 const micro=!!store.get('fg.micro',{})[e.id],teen=plan.profile?.age==='teen',heavy=!micro&&!teen&&lowerBody(e)&&e.equipment!=='dumbbell',grid=micro?(unit==='kg'?1.25:2.5):(unit==='kg'?2.5:5);
 const step=micro?grid:unit==='kg'?(heavy?5:2.5):(heavy?10:5);
 const inc=last.feel==='easy'?Math.min(step*2,Math.max(step,Math.round(top*.1/grid)*grid)):step;
 // A weight logged in the other unit is rounded to something that can be loaded.
 const next=last.unit===unit?top+inc:Math.round((top+inc)/grid)*grid;
 if(hitAll&&top){
  if(last.feel==='hard'&&!(hitEvery(history[1])&&topOf(history[1])===top))return{last:summary,weight:top,hit:true,text:`You hit every rep, but it was a grind. Repeat ${top} ${unit} once more, then go up.`};
  return{last:summary,weight:next,up:true,from:top,text:`${last.feel==='easy'?'Every rep, and it felt easy. ':'You hit every rep. '}Try ${next} ${unit}.`}}
 if(top&&struggled(history[0])&&struggled(history[1])){const down=Math.round(top*.9/2.5)*2.5;return{last:summary,weight:down,text:`Two tough sessions in a row. Drop to ${down} ${unit} and build back.`}}
 return{last:summary,weight:top||'',text:top?`Stay at ${top} ${unit} until every set reaches ${item.reps}.`:`Aim for ${item.reps} on every set.`}}
const suggest=(e,item,day)=>progress(e,item,day,lastTimes(e.id,isoDate(new Date())));

/* ---------- plates ---------- */
const PLATE_LB=[45,35,25,10,5,2.5],PLATE_KG=[25,20,15,10,5,2.5,1.25];
function plates(w){const bar=unit==='kg'?20:45;w=+w;if(!(w>bar))return'';
 let side=(w-bar)/2;const parts=[];
 for(const p of unit==='kg'?PLATE_KG:PLATE_LB){const n=Math.floor(side/p+1e-9);if(n){parts.push(n>1?`${n} x ${p}`:String(p));side-=n*p}}
 return`Each side: ${parts.join(' + ')}${side>.01?' (close)':''}`}

/* ---------- today's sheet ---------- */
let draft=null,current=null,gym=!!store.get('fg.gym',false);
const stampOf=new Map(),rowOf=new Map();
const saveDraft=()=>store.set('fg.draft',draft);
function start(i){backWeeks=0;const d=sessionDay(plan,i),date=isoDate(new Date()),label=`${dayLabel(plan,i)}: ${TYPES[d.type].name}`;
 const kept=store.get('fg.draft'),saved=log.find(s=>s.date===date&&s.day===label);
 if(kept&&kept.date===date&&kept.day===label&&Array.isArray(kept.ex))draft=kept;
 else if(saved)draft=structuredClone(saved);
 else draft={id:date+'-'+Date.now().toString(36),date,day:label,unit,easy:!!d.easy,ex:d.items.map(x=>{const e=byId[x.id],s=x.unit==='reps'?suggest(e,x,d):{weight:''};
   return{id:x.id,kind:x.unit,target:x.reps,planned:x.sets,feel:'',sets:Array.from({length:x.sets},()=>({w:s.weight,r:x.reps,done:false}))}})};
 if(draft.unit!==unit){for(const x of draft.ex)for(const t of x.sets)if(t.w!=='')t.w=convert(+t.w,draft.unit);draft.unit=unit}
 $('phase').textContent=(plan.block&&d.week?`Week ${d.week}, phase ${d.phase}${d.easy?': an easier week':''}. `:'')+(backWeeks?`Comeback mode: you have been away about ${backWeeks} weeks, so today's weights start lighter.`:'');
 render(d)}
function stepper(value,label,max,step,onchange){
 const input=el('input',{type:'number',inputmode:'decimal',min:0,max,step:'any',value,'aria-label':label,onchange:()=>commit(input.value)});
 const commit=v=>{const n=v===''?'':Math.min(max,Math.max(0,Math.round((+v||0)*100)/100));input.value=n;onchange(n)};
 const bump=dir=>commit(Math.max(0,(+input.value||0)+dir*step));
 return el('div',{class:'step'},el('button',{type:'button','aria-label':`Less: ${label}`,onclick:()=>bump(-1)},'\u2212'),input,el('button',{type:'button','aria-label':`More: ${label}`,onclick:()=>bump(1)},'+'))}
const CHEER=['Set in the books.','That is the work.','One more down.','Iron does not lie.','Steady. Breathe.','Good set.'];
let cheerAt=0;
const cheer=t=>{$('cheer').textContent=t};
function verdictFor(e,x){if(x.kind!=='reps'||!x.sets.every(t=>t.done))return null;
 if(draft.easy)return{text:'Easier week: keep the weight and leave more in the tank.'};
 const cur={date:draft.date,unit:draft.unit,target:x.target,planned:x.planned,sets:x.sets,easy:false,feel:x.feel||''};
 const r=progress(e,{unit:x.kind,reps:x.target,sets:x.planned},{easy:false},[cur,...lastTimes(e.id,draft.date)]);
 const missed=x.sets.map((t,k)=>+t.r<x.target?k+1:0).filter(Boolean);
 return{up:!!r.up,text:r.up?`Level up! ${r.text}`:missed.length?`Missed reps on set ${missed.join(', ')}. Next time: ${r.text.replace(/^Stay at/,'stay at')}`:r.text}}
function exerciseCard(x,d){const e=byId[x.id];if(!e)return null;
 const item={unit:x.kind,reps:x.target,sets:x.planned},s=suggest(e,item,d),cardio=x.kind==='min',isBar=e.equipment==='barbell';
 const unitName=x.kind==='reps'?'reps':x.kind==='sec'?'seconds':'minutes';
 const pips=el('div',{class:'pips','aria-hidden':'true'}),verdict=el('p',{class:'verdict',role:'status',hidden:true}),feel=el('fieldset',{class:'feel',hidden:true},el('legend',{},'How did it feel?'));
 const card=el('section',{class:'ex'},el('h3',{},e.name),tierTag(e),
  el('p',{class:'plan'},cardio?`${x.target} minutes`:`${x.planned} sets of ${x.target} ${x.kind==='sec'?'seconds':'reps'}`),
  s.last?el('p',{class:'last'},s.last):null,cardio?null:el('p',{class:'tip'},s.text),pips);
 const update=()=>{pips.replaceChildren(...x.sets.map(t=>el('i',{class:t.done?'on':''})));
  card.classList.toggle('complete',x.sets.every(t=>t.done));
  const v=verdictFor(e,x);verdict.hidden=!v;feel.hidden=x.kind!=='reps'||!x.sets.every(t=>t.done);
  if(v){verdict.textContent=v.text;verdict.classList.toggle('up',!!v.up)}
  for(const b of feel.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.k===x.feel));count()};
 x.sets.forEach((t,k)=>{const name=`${e.name}, set ${k+1}`,plateNote=el('span',{class:'plates'},isBar?plates(t.w):'');
  const stamp=el('button',{type:'button',class:'stamp','aria-pressed':String(t.done)});stampOf.set(t,stamp);
  const paint=()=>{row.classList.toggle('done',t.done);stamp.setAttribute('aria-pressed',String(t.done));stamp.textContent=t.done?'Done':'Stamp it';stamp.setAttribute('aria-label',`${t.done?'Undo':'Mark done'}: ${name}`)};
  stamp.onclick=()=>{t.done=!t.done;if(t.done){draft.began??=Date.now();draft.ended=null;cheerAt++;
    const last=x.sets.every(y=>y.done);cheer(last?`${e.name} is done.`:CHEER[cheerAt%CHEER.length])}
   saveDraft();paint();beat();update();if(t.done&&!cardio)startRest();if(t.done)reveal()};
  const prev=x.kind==='reps'?lastTimes(e.id,draft.date)[0]:null,pt=prev?prev.sets[Math.min(k,prev.sets.length-1)]:null,ghost=el('span',{class:'ghost'},pt?`Last time: ${convert(+pt.w||0,prev.unit)||'bodyweight'}${+pt.w?' '+unit:''} x ${pt.r}`:'');
  const pv=pt?convert(+pt.w||0,prev.unit)*(+pt.r||0):0,beat=()=>{const now=(+t.w||0)*(+t.r||0);ghost.classList.toggle('beat',!!pv&&t.done&&now>pv);if(pt)ghost.textContent=`Last time: ${convert(+pt.w||0,prev.unit)||'bodyweight'}${+pt.w?' '+unit:''} x ${pt.r}${pv&&t.done&&now>pv?' \u2014 you beat it':''}`};
  const row=el('div',{class:'set'},el('span',{class:'n','aria-hidden':'true'},k+1),
   x.kind==='reps'?el('div',{class:'field'},el('span',{},`Weight (${unit})`),stepper(t.w,`${name}, weight in ${unit}`,1500,unit==='kg'?2.5:5,v=>{t.w=v;plateNote.textContent=isBar?plates(v):'';saveDraft();count()})):null,
   el('div',{class:'field',style:x.kind==='reps'?'':'grid-column:span 2'},el('span',{},cardio?'Minutes':x.kind==='sec'?'Seconds':'Reps'),stepper(t.r,`${name}, ${unitName}`,x.kind==='sec'?3600:300,x.kind==='sec'?5:1,v=>{t.r=v;saveDraft();update()})),
   el('div',{class:'foot'},ghost,plateNote,stamp));
  rowOf.set(t,row);paint();card.append(row)});
 const opts=el('div',{class:'opts'});feel.append(opts);
 for(const[k,label]of[['easy','Easy'],['good','Solid'],['hard','Grind']])opts.append(el('button',{type:'button','data-k':k,'aria-pressed':'false',onclick:()=>{x.feel=x.feel===k?'':k;saveDraft();update()}},label));
 card.append(feel,verdict,el('div',{class:'minirow'},isBar&&x.kind==='reps'?el('button',{type:'button',class:'mini','aria-expanded':'false',onclick:ev=>toggleRamp(ev.currentTarget,x,card)},'Warm-up sets'):null,cardio?null:el('button',{type:'button',class:'mini',onclick:()=>{const t=x.sets.at(-1)||{w:'',r:x.target};x.sets.push({w:t.w,r:t.r,done:false});saveDraft();render(d)}},'Add set'),
   cardio||x.sets.length<2?null:el('button',{type:'button',class:'mini',onclick:()=>{x.sets.pop();saveDraft();render(d)}},'Remove set'),
   el('button',{type:'button',class:'mini','aria-label':'Something hurts doing '+e.name,onclick:()=>hurt(draft.ex.indexOf(x))},'This hurts'),
   el('button',{type:'button',class:'mini','aria-label':'Watch '+e.name,onclick:()=>{$('dlg').replaceChildren(el('h3',{},e.name),demo(e),el('ol',{},...e.steps.map(t=>el('li',{},t))),barbell('Close',()=>$('dlg').close()));$('dlg').showModal()}},'Watch')));
 update();return card}
const volumeOf=(ex,from)=>ex.reduce((n,x)=>n+(x.kind==='reps'?x.sets.reduce((m,t)=>m+(t.done?(+t.w||0)*(+t.r||0):0),0):0),0);
function paintClock(){if(!draft)return;const end=draft.ended||Date.now();$('stTime').textContent=draft.began?clockLong((end-draft.began)/1000):'0:00'}
function count(){if(!draft)return;const all=draft.ex.flatMap(x=>x.sets),n=all.filter(t=>t.done).length;
 $('progress').textContent=`${n} of ${all.length} sets done`;$('stSets').textContent=`${n}/${all.length}`;
 $('bar').style.width=(all.length?n/all.length*100:0)+'%';
 $('stVol').textContent=num(volumeOf(draft.ex));$('stVolU').textContent=`${unit} moved`;paintClock();paintNext()}
function render(d){current=d;stampOf.clear();rowOf.clear();
 $('sheet').replaceChildren(...draft.ex.map(x=>exerciseCard(x,d)).filter(Boolean));
 if(!draft.ex.length)$('sheet').append(el('p',{},'Nothing planned for this day. Choose another day above, or add exercises in the split builder.'));
 $('finishrow').hidden=!draft.ex.length;count()}
function finish(){if(!draft.ex.some(x=>x.sets.some(t=>t.done))){$('saved').textContent='Stamp at least one set as done first.';return}
 const now=Date.now();draft.ended=now;draft.mins=draft.began?Math.max(1,Math.min(360,Math.round((now-draft.began)/60000))):0;saveDraft();
 const next=[...log.filter(s=>!(s.date===draft.date&&s.day===draft.day)),structuredClone(draft)].slice(-600);
 const had=LIFTS.map(l=>PR.best(l.key));
 if(!store.set('fg.log',next)){$('saved').textContent='This browser would not save the workout.';return}
 log=next;stopRest();drawHistory();streak();count();
 const fresh=LIFTS.filter((l,i)=>{const n=PR.best(l.key);return n&&had[i]&&PR.beats(n,had[i])});
 $('saved').replaceChildren('Workout saved. ',...(fresh.length?[el('b',{},`New record: ${fresh.map(l=>l.name.toLowerCase()).join(', ')}! `),el('a',{href:'pr.html'},'See your wall')]:[]));
 let wins=[];try{const q=LedgerLib.sync(Iron.read(),isoDate(new Date()),unit);wins=[...q.current.map(a=>`Quest sealed: ${a.name}`),...q.badges.map(b=>`Badge: ${b.name}`)]}catch{}
 if(wins.length)$('saved').append(' '+wins.join('. ')+'.');
 drawPlateaus();summary(fresh,wins);if(fresh.length||wins.length)celebrate()}
function summary(fresh,wins=[]){const sets=draft.ex.flatMap(x=>x.sets).filter(t=>t.done).length,who=cleanName(store.get('fg.name',''));
 const ups=draft.ex.map(x=>{const e=byId[x.id],v=e&&verdictFor(e,x);return v&&v.up?`${e.name}: ${v.text.replace('Level up! ','')}`:null}).filter(Boolean);
 const d=el('dialog',{'aria-label':'Workout complete'},el('h3',{},who?`Workout complete, ${who}.`:'Workout complete.'),
  el('div',{class:'stats'},el('div',{},el('b',{},String(sets)),el('small',{},'sets')),el('div',{},el('b',{},num(volumeOf(draft.ex))),el('small',{},`${unit} moved`)),el('div',{},el('b',{},draft.mins?clockLong(draft.mins*60):'-'),el('small',{},'time'))),
  fresh.length?el('p',{},el('b',{},`New record: ${fresh.map(l=>l.name.toLowerCase()).join(', ')}!`)):null,
  wins.length?el('div',{},el('p',{},el('b',{},'Earned today:')),el('ul',{},...wins.map(t=>el('li',{},t)))):null,
  ups.length?el('div',{},el('p',{},el('b',{},'Add weight next time:')),el('ul',{},...ups.map(t=>el('li',{},t)))):el('p',{},'Hit every rep on every set of a lift and it shows up here with the next weight to try.'),
  el('div',{class:'row'},barbell('Make a share card',async()=>{const lb=totalLb(),r=rankAt(lb),nx=RANKS[r+1];
    let best=null;for(const x of draft.ex)if(x.kind==='reps'&&byId[x.id])for(const t of x.sets)if(t.done&&+t.w&&(!best||+t.w>best.w))best={w:+t.w,r:t.r,n:byId[x.id].name};
    const n=new Date();await showCard({who,unit,date:n.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'}),day:draft.day,vol:volumeOf(draft.ex),reps:draft.ex.reduce((n,x)=>n+x.sets.reduce((m,t)=>m+(t.done&&x.kind==='reps'?+t.r||0:0),0),0),sets,exercises:draft.ex.filter(x=>x.sets.some(t=>t.done)).length,mins:draft.mins,
     top:best?`${best.n}, ${best.w} ${unit} x ${best.r}`:'',prs:fresh.map(l=>l.name),rank:RANKS[r][1],rankPct:nx?(lb-RANKS[r][0])/(nx[0]-RANKS[r][0]):1,line:CHEER[cheerAt%CHEER.length]},$('cardbox'))}),barbell('Close',()=>d.close())),el('div',{id:'cardbox'}));
 d.onclose=()=>d.remove();document.body.append(d);d.showModal()}
function streak(){const st=Iron.streak(Iron.activeDates(Iron.read())),n=st.n;$('streak').textContent=n?`${n} week${n>1?'s':''} in a row. ${n>=4?'That is a real habit.':'Keep it going.'}${st.bank?` ${st.bank} freeze${st.bank>1?'s':''} in the bank.`:''}`:''}

/* ---------- rest timer ---------- */
let ends=0,ticking=null,audio=null;
function buzz(){try{navigator.vibrate?.([250,100,250])}catch{}}
function beep(){try{if(!audio)return;const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.frequency.value=880;g.gain.setValueAtTime(.2,t);g.gain.exponentialRampToValueAtTime(.001,t+.6);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.65)}catch{}}
function paintRest(){const left=ends?Math.max(0,Math.ceil((ends-Date.now())/1000)):rest;
 $('restleft').textContent=clock(left);$('resttimer').classList.toggle('running',!!ends);
 $('restgo').firstChild.textContent=ends?'Skip rest':'Start rest';
 if(ends&&left===0){stopRest();beep();buzz();$('restsay').textContent='Rest over. Next set.';$('restleft').textContent='Go'}}
function startRest(){try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume()}catch{}
 ends=Date.now()+rest*1000;clearInterval(ticking);ticking=setInterval(paintRest,200);$('restsay').textContent='';paintRest()}
function stopRest(){ends=0;clearInterval(ticking);paintRest()}

/* ---------- logbook ---------- */
const RANKS=Iron.RANKS;
const setText=(x,u)=>x.sets.filter(t=>t.done).map(t=>x.kind==='reps'?(+t.w?`${t.w}\u00d7${t.r}`:`${t.r} reps`):`${t.r} ${x.kind}`).join(', ');
const totalLb=()=>log.reduce((n,s)=>n+toLb(volumeOf(s.ex),s.unit),0);
const rankAt=lb=>{let r=0;RANKS.forEach(([v],i)=>{if(lb>=v)r=i});return r};
/* ---------- share card: a poster of the workout, drawn on a canvas ---------- */
const FONT="'Alfa Slab One',Georgia,'Times New Roman',serif",BODY="'Zilla Slab',Georgia,serif";
async function shareCard(info){const A=Iron.accent();try{await document.fonts?.load(`40px ${FONT}`);await document.fonts?.load(`600 30px ${BODY}`)}catch{}
 const W=1080,H=1350,c=el('canvas',{width:W,height:H,role:'img','aria-label':`Workout card: ${info.vol?num(info.vol)+' '+info.unit+' moved':num(info.reps)+' reps'} in ${info.sets} sets`}),x=c.getContext('2d');
 x.fillStyle='#2b2d2f';x.fillRect(0,0,W,H);
 for(let i=0;i<2600;i++){x.fillStyle=i%2?'#ffffff08':'#00000014';x.fillRect(Math.random()*W,Math.random()*H,2,2)}
 x.strokeStyle=A;x.lineWidth=14;x.strokeRect(30,30,W-60,H-60);x.lineWidth=3;x.strokeRect(58,58,W-116,H-116);
 for(const[px,py]of[[44,44],[W-44,44],[44,H-44],[W-44,H-44]]){x.fillStyle=A;x.beginPath();x.arc(px,py,9,0,7);x.fill()}
 const center=(t,y,font,col,max=W-200)=>{x.font=font;x.fillStyle=col;x.textAlign='center';let f=+font.match(/(\d+)px/)[1];while(x.measureText(t).width>max&&f>20){f-=2;x.font=font.replace(/\d+px/,f+'px')}x.fillText(t,W/2,y)};
 // ribbon
 x.fillStyle='#9e3b2e';x.fillRect(110,120,W-220,110);x.strokeStyle='#e9e0cc';x.lineWidth=4;x.strokeRect(122,132,W-244,86);
 center('WORKOUT COMPLETE',196,`58px ${FONT}`,'#e9e0cc');
 center(info.who?`${info.who}, ${info.date}`:info.date,290,`600 40px ${BODY}`,'#bdb5a3');
 center(info.day,336,`600 34px ${BODY}`,'#bdb5a3');
 // big number
 center(num(info.vol||info.reps),560,`200px ${FONT}`,A);
 center(info.vol?`${info.unit} moved`:'reps done',625,`600 52px ${BODY}`,'#e9e0cc');
 // stats
 const stats=[[String(info.sets),'sets'],[String(info.exercises),'lifts'],[info.mins?clockLong(info.mins*60):'-','time']];
 stats.forEach(([v,l],i)=>{const bx=110+i*(W-220)/3+12,bw=(W-220)/3-24;x.strokeStyle='#e9e0cc88';x.setLineDash([10,8]);x.lineWidth=3;x.strokeRect(bx,690,bw,150);x.setLineDash([]);
  x.textAlign='center';x.fillStyle=A;x.font=`64px ${FONT}`;x.fillText(v,bx+bw/2,775);x.fillStyle='#bdb5a3';x.font=`600 32px ${BODY}`;x.fillText(l,bx+bw/2,820)});
 if(info.top)center(`Top set: ${info.top}`,910,`600 44px ${BODY}`,'#e9e0cc');
 // record stamp
 if(info.prs.length){x.save();x.translate(W/2,1015);x.rotate(-.05);x.strokeStyle='#d0523f';x.lineWidth=8;x.strokeRect(-330,-62,660,124);x.lineWidth=2;x.strokeRect(-318,-50,636,100);
  x.textAlign='center';x.fillStyle='#d0523f';x.font=`46px ${FONT}`;x.fillText('NEW RECORD',0,-6);x.font=`600 32px ${BODY}`;let t=info.prs.join(', ');while(x.measureText(t).width>600&&t.length>8)t=t.slice(0,-2);x.fillText(t,0,38);x.restore()}
 else center(info.line,1010,`italic 600 40px ${BODY}`,'#e8dcb0',W-260);
 // rank
 center(info.rank,1120,`46px ${FONT}`,'#e9e0cc');
 x.fillStyle='#0008';x.fillRect(230,1145,W-460,22);x.fillStyle=A;x.fillRect(230,1145,(W-460)*info.rankPct,22);x.strokeStyle='#e9e0cc66';x.lineWidth=2;x.strokeRect(230,1145,W-460,22);
 // crest mark
 x.save();x.translate(W/2-70,1190);x.scale(.5,.5);x.fillStyle='#e9e0cc';x.fillRect(0,28,140,8);x.fillStyle='#9e3b2e';x.strokeStyle=A;x.lineWidth=3;
 for(const[a,b,w,h]of[[4,0,16,64],[22,10,12,44],[108,0,16,64],[96,10,12,44]]){x.fillRect(a,b,w,h);x.strokeRect(a,b,w,h)}
 x.fillStyle=A;x.fill(new Path2D('M20 60h110v16c-18 0-30 5-34 16v10h20v14H40v-14h20v-10c-3-10-16-16-32-18-9-2-14-6-8-14z'));x.restore();
 center('FORGE GAINZ',1300,`30px ${FONT}`,A);
 return c}
async function showCard(info,host){const c=await shareCard(info);c.style.cssText='width:100%;max-width:360px;height:auto;display:block;margin:10px auto;border-radius:4px';
 const blob=await new Promise(r=>c.toBlob(r,'image/png')),file=blob&&new File([blob],'forge-gainz-workout.png',{type:'image/png'});
 const save=el('a',{class:'mini',role:'button',href:blob?URL.createObjectURL(blob):'#',download:'forge-gainz-workout.png',style:'text-decoration:none;display:inline-block;padding:8px 12px'},'Save picture');
 const canShare=file&&navigator.canShare&&navigator.canShare({files:[file]});
 host.replaceChildren(c,el('div',{class:'row center'},save,canShare?el('button',{type:'button',class:'mini',onclick:()=>navigator.share({files:[file],title:'My Forge Gainz workout'}).catch(()=>{})},'Share'):null),el('p',{class:'src'},'The picture has your name only if you typed one. Nothing is uploaded.'))}
function drawHistory(){const ids=[...new Set(log.flatMap(s=>s.ex.filter(x=>x.sets.some(t=>t.done)).map(x=>x.id)))].filter(id=>byId[id]).sort((a,b)=>byId[a].name.localeCompare(byId[b].name));
 const keep=$('pick').value;
 $('pick').replaceChildren(...ids.map(id=>el('option',{value:id},byId[id].name)));if(ids.includes(keep))$('pick').value=keep;
 $('book').hidden=!ids.length;$('nohistory').hidden=!!ids.length;if(!ids.length)return;
 const lb=totalLb(),sets=log.reduce((n,s)=>n+s.ex.flatMap(x=>x.sets).filter(t=>t.done).length,0);
 const r=rankAt(lb),nextR=RANKS[r+1];
 $('rankname').textContent=RANKS[r][1];
 const show=v=>unit==='kg'?v*KG:v;
 $('ranknext').textContent=nextR?`${num(show(nextR[0]-lb))} ${unit} to go until ${nextR[1]}.`:'You have reached the top rank.';
 $('rankbar').style.width=(nextR?(lb-RANKS[r][0])/(nextR[0]-RANKS[r][0])*100:100)+'%';
 const week=new Set(log.filter(s=>(Date.now()-new Date(s.date+'T00:00:00'))/864e5<7).map(s=>s.date+s.day)).size;
 $('allstats').replaceChildren(...[[log.length,'workouts'],[sets,'sets'],[num(show(lb)),`${unit} moved`],[week,'this week']].map(([a,b])=>el('div',{},el('b',{},String(a)),el('small',{},b))));
 chart();byExercise();drawPlateaus();
 $('history').replaceChildren(...[...log].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,30).map(s=>el('details',{},
  el('summary',{},`${nice(s.date)}. ${s.day}`,s.mins?` (${s.mins} min)`:''),
  el('table',{class:'hist'},el('thead',{},el('tr',{},el('th',{},'Exercise'),el('th',{},'Sets'),el('th',{},'Felt'))),
   el('tbody',{},...s.ex.map(x=>{if(!x.sets.some(t=>t.done)||!byId[x.id])return null;return el('tr',{},el('td',{},byId[x.id].name),el('td',{},`${setText(x)}${x.kind==='reps'&&x.sets.some(t=>+t.w)?' '+s.unit:''}`),el('td',{},x.feel?FEEL[x.feel]:''))}).filter(Boolean))),
  el('p',{},`${num(volumeOf(s.ex))} ${s.unit} moved.`),
  el('button',{type:'button',class:'mini',onclick:async()=>{if(await ask('Delete this workout?','Delete it')){log=log.filter(y=>y!==s);store.set('fg.log',log);drawHistory()}}},'Delete workout'))))}
function byExercise(){const id=$('pick').value,box=$('byex');if(!id){box.replaceChildren();return}
 const rows=log.filter(s=>s.ex.some(x=>x.id===id&&x.sets.some(t=>t.done))).sort((a,b)=>a.date.localeCompare(b.date)).map(s=>{const x=s.ex.find(x=>x.id===id);return{s,x,top:Math.max(0,...x.sets.filter(t=>t.done).map(t=>convert(+t.w||0,s.unit)))}});
 const body=rows.map((r,i)=>{const prev=rows[i-1],diff=prev&&r.top&&prev.top?Math.round((r.top-prev.top)*10)/10:0;
  return el('tr',{},el('td',{},nice(r.s.date)),el('td',{},setText(r.x)),el('td',{},r.top?`${r.top} ${unit}`:'-',diff>0?el('span',{class:'up'},` \u2191 +${diff}`):null),el('td',{},r.x.feel?FEEL[r.x.feel]:''))}).reverse();
 box.replaceChildren(el('table',{class:'hist'},el('thead',{},el('tr',{},el('th',{},'Date'),el('th',{},'Sets'),el('th',{},'Top weight'),el('th',{},'Felt'))),el('tbody',{},...body.slice(0,40))))}
function csv(){const q=v=>{let t=String(v??'');if(/^[=+\-@\t\r]/.test(t))t="'"+t;return/[",\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t};
 const rows=[['date','workout','exercise','set','weight','unit','reps_or_time','felt']];
 for(const s of [...log].sort((a,b)=>a.date.localeCompare(b.date)))for(const x of s.ex)x.sets.forEach((t,k)=>{if(t.done&&byId[x.id])rows.push([s.date,s.day,byId[x.id].name,k+1,x.kind==='reps'?t.w:'',s.unit,t.r,x.feel?FEEL[x.feel]:''])});
 const a=el('a',{href:URL.createObjectURL(new Blob([rows.map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv'})),download:'forge-gainz-history.csv'});document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
function chart(){const id=$('pick').value,box=$('chart');if(!id){box.replaceChildren();return}
 const points=log.filter(s=>s.ex.some(x=>x.id===id&&x.sets.some(t=>t.done))).sort((a,b)=>a.date.localeCompare(b.date)).slice(-20).map(s=>{const x=s.ex.find(x=>x.id===id),done=x.sets.filter(t=>t.done),w=Math.max(...done.map(t=>convert(+t.w||0,s.unit)));
  return{date:s.date,v:w||Math.max(...done.map(t=>+t.r||0)),weighted:!!w,kind:x.kind}});
 const weighted=points.some(p=>p.weighted),list=points.filter(p=>p.weighted===weighted),measure=weighted?`Heaviest set, ${unit}`:list[0].kind==='reps'?'Most reps in a set':list[0].kind==='sec'?'Longest hold, seconds':'Minutes';
 const NS='http://www.w3.org/2000/svg',node=(t,a,text)=>{const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);if(text!=null)n.textContent=text;return n};
 const svg=node('svg',{viewBox:'0 0 360 190',role:'img','aria-label':`${measure} for ${byId[id].name}: ${list.map(p=>`${nice(p.date)} ${p.v}`).join('; ')}`});
 const lo=Math.min(...list.map(p=>p.v)),hi=Math.max(...list.map(p=>p.v)),pad=(hi-lo)*.2||hi*.1||1,min=Math.max(0,lo-pad),max=hi+pad;
 const X=i=>list.length===1?195:44+i*(300/(list.length-1)),Y=v=>160-(v-min)/(max-min)*135;
 for(const v of[lo,hi].filter((v,i,a)=>a.indexOf(v)===i)){svg.append(node('line',{x1:40,y1:Y(v),x2:348,y2:Y(v),stroke:'#e9e0cc33'}),node('text',{x:34,y:Y(v)+4,'text-anchor':'end'},v))}
 svg.append(node('polyline',{points:list.map((p,i)=>`${X(i)},${Y(p.v)}`).join(' '),fill:'none',stroke:'#c49a45','stroke-width':3,'stroke-linejoin':'round'}));
 list.forEach((p,i)=>{const c=node('circle',{cx:X(i),cy:Y(p.v),r:5,fill:'#c49a45'});c.append(node('title',{},`${nice(p.date)}: ${p.v}`));svg.append(c)});
 svg.append(node('text',{x:44,y:183},nice(list[0].date)));if(list.length>1)svg.append(node('text',{x:344,y:183,'text-anchor':'end'},nice(list.at(-1).date)));
 box.replaceChildren(el('p',{},`${measure}.${list.length===1?' Log it again to see a trend.':''}`),svg)}

/* ---------- gym mode: big buttons, the screen stays on, one tap per set ---------- */
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function nextSet(){if(!draft)return null;for(let i=0;i<draft.ex.length;i++){const x=draft.ex[i],e=byId[x.id];if(!e)continue;const k=x.sets.findIndex(t=>!t.done);if(k>=0)return{x,e,t:x.sets[k],k,i}}return null}
function reveal(){if(!gym)return;const n=nextSet();if(n)setTimeout(()=>rowOf.get(n.t)?.scrollIntoView({block:'center',behavior:reduced()?'auto':'smooth'}),80)}
function paintNext(){const box=$('upnext');if(!box)return;box.hidden=!gym||!draft||!draft.ex.length;if(box.hidden)return;
 const had=box.contains(document.activeElement),n=nextSet();
 if(!n)box.replaceChildren(el('b',{class:'big'},'All sets done'),el('span',{class:'what'},'Nice work. Finish the workout to save it.'),el('button',{type:'button',class:'bigstamp',onclick:finish},'Finish workout'));
 else{const x=n.x,t=n.t,what=x.kind==='reps'?(+t.w?`${t.w} ${unit} x ${t.r}`:`${t.r} reps`):x.kind==='sec'?`${t.r} seconds`:`${t.r} minutes`,bar=n.e.equipment==='barbell'&&x.kind==='reps'?plates(t.w):'';
  box.replaceChildren(el('small',{},`Up next: set ${n.k+1} of ${x.sets.length}`),el('b',{class:'big'},n.e.name),el('span',{class:'what'},what),bar?el('small',{},bar):null,
   el('button',{type:'button',class:'bigstamp',onclick:()=>stampOf.get(t)?.click()},'Stamp it'),el('button',{type:'button',class:'mini',onclick:()=>rowOf.get(t)?.scrollIntoView({block:'center'})},'Change the numbers'))}
 if(had)box.querySelector('.bigstamp')?.focus()}
let lock=null;
async function awake(on){const note=$('gymnote');
 try{if(on){if(!navigator.wakeLock){note.textContent='This browser cannot keep the screen on. Turn off auto-lock in your phone settings.';return}
   if(!lock){lock=await navigator.wakeLock.request('screen');lock.addEventListener?.('release',()=>{lock=null})}note.textContent='The screen will stay on while you train.'}
  else{await lock?.release();lock=null;note.textContent=''}}
 catch{lock=null;note.textContent='The screen could not be kept on. Turn off auto-lock in your phone settings.'}}
document.addEventListener('visibilitychange',()=>{if(gym&&document.visibilityState==='visible')awake(true)});
function setGym(on){gym=on;store.set('fg.gym',on);document.body.classList.toggle('gym',on);$('gym').setAttribute('aria-pressed',String(on));$('gym').textContent=on?'Exit gym mode':'Gym mode';awake(on);paintNext();if(on)reveal()}

/* ---------- warm-up sets ---------- */
function toggleRamp(btn,x,card){const old=card.querySelector('.ramp');if(old){old.remove();btn.setAttribute('aria-expanded','false');return}
 const work=+x.sets[0]?.w,steps=Iron.ramp(work,unit),bar=unit==='kg'?20:45;
 const box=el('div',{class:'ramp'},el('p',{},el('b',{},'Warm-up ramp')),
  steps.length?el('ol',{},...steps.map(r=>el('li',{},el('label',{},el('input',{type:'checkbox'}),` ${r.w} ${unit} x ${r.r}`,el('small',{},r.w>bar?` ${plates(r.w)}`:' bar only'))))):el('p',{},work?'Your first set is light. A few easy reps with the bar is plenty.':'Enter your working weight on set 1 and open this again.'),
  el('p',{class:'src'},'Warm-ups are not stamped and do not count toward your total.'));
 card.querySelector('.set')?.before(box);btn.setAttribute('aria-expanded','true')}

/* ---------- "this hurts": a gentler swap ---------- */
const AREAS=[['knees','Knees'],['shoulders','Shoulders'],['back','Lower back'],['wrists','Wrists'],['elbows','Elbows'],['other','Somewhere else']];
const ELBOWS=/Skullcrusher|Curl|Dips|Close-Grip|Triceps|Preacher|Chin|Pull-?ups?|Pullups|Extension/i,LEVEL={beginner:0,intermediate:1,expert:2};
function swaps(e,area){const have=new Set(draft.ex.map(x=>x.id)),eq=plan.equip||'gym';
 return EX.filter(o=>o.id!==e.id&&!have.has(o.id)&&o.muscles[0]===e.muscles[0]&&!['stretching','cardio'].includes(o.category)&&e.category!=='cardio'&&usable(o,eq)&&LEVEL[o.level]<=LEVEL[e.level]
   &&!(area==='elbows'?ELBOWS.test(o.name):area&&area!=='other'&&hurts(o,{injuries:[area]})))
  .sort((a,b)=>(EASY.includes(b.id)-EASY.includes(a.id))||((b.equipment===e.equipment)-(a.equipment===e.equipment))||a.name.localeCompare(b.name)).slice(0,6)}
function hurt(i){const x=draft.ex[i],e=x&&byId[x.id];if(!e)return;let area='';
 const d=$('dlg'),list=el('div',{class:'swaps'}),areas=el('div',{class:'opts'}),keep=el('input',{type:'checkbox'});
 const draw=()=>{for(const b of areas.children)b.setAttribute('aria-pressed',String(b.dataset.k===area));const opts=area?swaps(e,area):[];
  list.replaceChildren(el('p',{},!area?'Where does it hurt? That narrows the swaps.':opts.length?'Gentler options that train the same muscles:':'No close swaps found. Skip it today and ask a coach or physio about it.'),...opts.map(o=>el('button',{type:'button',class:'mini',onclick:()=>swap(i,o,keep.checked)},o.name)))};
 for(const[k,t]of AREAS)areas.append(el('button',{type:'button','data-k':k,'aria-pressed':'false',class:'mini',onclick:()=>{area=k;draw()}},t));
 d.replaceChildren(el('h3',{},`${e.name}: does something hurt?`),el('p',{},'Stop the set. Sharp or sudden pain, numbness, swelling, or pain that lingers means stop training that area and see a doctor or physio. Forge Gainz cannot diagnose pain, and this is not medical advice.'),areas,list,
  el('label',{class:'check'},keep,' Do not suggest this exercise in future plans'),el('div',{class:'row'},el('button',{type:'button',class:'mini',onclick:()=>swap(i,null,keep.checked)},'Skip it today'),barbell('Close',()=>d.close())));
 draw();d.showModal()}
function swap(i,o,never){const x=draft.ex[i];if(!x)return;if(never)store.set('fg.avoid',[...new Set([...store.get('fg.avoid',[]),x.id])]);
 const kept=x.sets.filter(t=>t.done);let at=i;
 if(kept.length){x.sets=kept;x.planned=kept.length;at=i+1}else draft.ex.splice(i,1);
 if(o){const it=newItem(o,plan.goal,plan.profile),s=it.unit==='reps'?suggest(o,it,current):{weight:''};
  draft.ex.splice(at,0,{id:o.id,kind:it.unit,target:it.reps,planned:it.sets,feel:'',sets:Array.from({length:it.sets},()=>({w:s.weight,r:it.reps,done:false}))})}
 saveDraft();$('dlg').close();render(current);cheer(o?`Swapped in ${o.name}.`:'Skipped. Listen to your body.')}

/* ---------- voice: "bench 135 for 8" ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null,lastVoice=null;
const say=t=>{$('voicesay').textContent=t};
async function listen(){if(rec){rec.stop();return}
 if(!store.get('fg.voiceok',false)){if(!await ask('Voice logging uses your browser\'s speech service. Chrome sends the audio to Google, and Safari sends it to Apple, to turn it into text. Forge Gainz never receives the audio. Turn it on?','Turn it on'))return;store.set('fg.voiceok',true)}
 try{rec=new SR();rec.lang='en-US';rec.interimResults=false;rec.maxAlternatives=1;
  rec.onresult=ev=>applyVoice(ev.results?.[0]?.[0]?.transcript||'');
  rec.onerror=ev=>say(ev.error==='not-allowed'||ev.error==='service-not-allowed'?'The microphone is blocked for this site. Allow it in your browser settings.':ev.error==='no-speech'?'I did not hear anything. Try again.':'Voice logging stopped. Try again.');
  rec.onend=()=>{rec=null;$('mic').setAttribute('aria-pressed','false');$('mic').textContent='Log by voice'};
  $('mic').setAttribute('aria-pressed','true');$('mic').textContent='Listening. Tap to stop';say('Say something like: bench 135 for 8.');rec.start()}
 catch{rec=null;say('Voice logging could not start in this browser.')}}
function applyVoice(text){const p=Iron.parseVoice(text,draft.ex.map(x=>byId[x.id]?.name||''));
 if(!p){say(`Heard "${text}". Try: bench 135 for 8, or say undo.`);return}
 if(p.kind==='undo'){if(lastVoice?.t.done){stampOf.get(lastVoice.t)?.click();say('Took the last set back.')}else say('Nothing to undo.');lastVoice=null;return}
 let x,t,k;
 if(p.ex>=0){x=draft.ex[p.ex];k=x.sets.findIndex(s=>!s.done);if(k<0){say(`All sets of ${byId[x.id].name} are done. Tap Add set to log more.`);return}t=x.sets[k]}
 else{const n=nextSet();if(!n){say('Every set is already done.');return}x=n.x;t=n.t;k=n.k}
 if(p.w!=null&&x.kind==='reps')t.w=p.unit&&p.unit!==unit?convert(p.w,p.unit):p.w;
 if(p.r!=null)t.r=p.r;
 saveDraft();render(current);stampOf.get(t)?.click();lastVoice={t};
 say(`Heard "${text}". ${byId[x.id].name}, set ${k+1}${x.kind==='reps'&&+t.w?`, ${t.w} ${unit}`:''} x ${t.r}. Stamped. Say undo to take it back.`)}

/* ---------- plateau detective ---------- */
function drawPlateaus(){const box=$('plateau');if(!box)return;const now=isoDate(new Date()),hide=store.get('fg.dismiss',{}),micro=store.get('fg.micro',{}),dl=store.get('fg.deload',{});
 const cases=Iron.plateaus(log,unit).filter(p=>!(hide[p.id]>=now));
 const set=(k,id,v)=>{const o=store.get(k,{});o[id]=v;store.set(k,o);drawPlateaus()};
 box.replaceChildren(...(cases.length?cases.map(p=>{const weeks=Math.max(2,Math.round(p.days/7)),live=dl[p.id]&&dl[p.id].until>=now;
  return el('article',{class:'case'},el('h4',{},`${p.name}: ${p.w} ${unit} for ${p.sessions} sessions`),el('p',{class:'src'},`About ${weeks} weeks without a heavier top set.`),
   el('p',{},p.reason==='ready'?`You hit every rep in your last ${p.sessions-1} sessions here, but the weight never went up. You look ready for more. Try smaller jumps of ${p.micro} ${unit}, or add a rep to every set first.`
     :`Reps were missed or it felt like a grind in ${p.grind} of your last ${p.sessions-1} sessions. That is normal. Sleep, food and 3 to 5 minutes of rest between heavy sets matter most. A lighter week at about 90% often breaks it, then climb back in smaller jumps.`),
   el('div',{class:'minirow'},micro[p.id]?el('b',{},`Using ${p.micro} ${unit} jumps.`):el('button',{type:'button',class:'mini',onclick:()=>set('fg.micro',p.id,true)},`Use ${p.micro} ${unit} jumps`),
    p.reason==='stuck'?(live?el('b',{},`Deload week is on: ${dl[p.id].w} ${dl[p.id].unit}.`):el('button',{type:'button',class:'mini',onclick:()=>set('fg.deload',p.id,{w:p.deload,unit,until:Iron.addDays(now,7)})},`Deload week at ${p.deload} ${unit}`)):null,
    el('button',{type:'button',class:'mini',onclick:()=>set('fg.dismiss',p.id,Iron.addDays(now,28))},'Dismiss for 4 weeks')))})
  :[el('p',{},log.length<4?'Log a few more sessions and I will watch for lifts that stop moving.':'No stuck lifts. Everything you train is moving.')]))}

/* ---------- page ---------- */
const training=plan.days.map((d,i)=>[d,i]).filter(([d])=>d.type!=='rest');
$('day').append(...training.map(([d,i])=>el('option',{value:i},`${dayLabel(plan,i)}: ${TYPES[d.type].name}${i===dayIndexOn(plan)?' (today)':''}`)));
const today_=dayIndexOn(plan),asked=training.find(([,i])=>i===+new URLSearchParams(location.search).get('day')),first=asked||training.find(([,i])=>i>=today_)||training[0];
$('planname').textContent=validPlan(store.get('fg.current'))?`Following: ${splitName(plan)}.`:'Showing a sample split. Make your own on My plan.';
const hour=new Date().getHours(),greet=hour<5?'Burning the midnight oil':hour<12?'Good morning':hour<17?'Good afternoon':'Good evening';
const hello=()=>{const n=cleanName(store.get('fg.name',''));$('hello').textContent=n?`${greet}, ${n}`:greet};
$('name').value=cleanName(store.get('fg.name',''));
$('name').oninput=()=>{store.set('fg.name',cleanName($('name').value));hello()};hello();
$('unit').value=unit;
for(let v=30;v<=300;v+=30)$('rest').append(el('option',{value:v},clock(v)));
$('rest').value=String(rest);
$('rest').onchange=()=>{rest=+$('rest').value;store.set('fg.rest',rest);if(ends)startRest();else paintRest()};
$('unit').onchange=()=>{unit=$('unit').value;store.set('fg.unit',unit);if(draft){start(+$('day').value)}drawHistory()};
$('day').onchange=()=>{$('saved').textContent='';cheer('');start(+$('day').value)};
$('pick').onchange=()=>{chart();byExercise()};
$('csv').onclick=csv;
$('repeat').onclick=()=>{if(!draft)return;let n=0;for(const x of draft.ex){if(x.kind!=='reps')continue;const l=lastTimes(x.id,draft.date)[0];if(!l)continue;x.sets.forEach((t,k)=>{if(t.done)return;const q=l.sets[Math.min(k,l.sets.length-1)],w=convert(+q.w||0,l.unit);t.w=w||'';t.r=+q.r||t.r});n++}
 if(!n){cheer('Nothing to copy yet. Finish a session first.');return}saveDraft();render(current);cheer(`Last time's weights and reps are in for ${n} exercise${n>1?'s':''}. Change anything, then stamp.`)};
$('gym').onclick=()=>setGym(!gym);
if(SR){$('mic').hidden=false;$('mic').onclick=listen}
$('restbtns').append(barbell('Start rest',()=>ends?stopRest():startRest(),{id:'restgo'}),el('button',{type:'button',class:'mini',id:'plus15','aria-label':'Add 15 seconds of rest',onclick:()=>{if(ends){ends+=15000;paintRest()}}},'+15 s'));
$('finishrow').append(barbell('Finish workout',finish));
if(first){$('day').value=String(first[1]);start(first[1])}else{$('sheet').append(el('p',{},'Your split has no training days yet. Add one in the split builder or on My plan.'));$('finishrow').hidden=true}
setGym(gym);
setInterval(paintClock,1000);
paintRest();drawHistory();streak();
