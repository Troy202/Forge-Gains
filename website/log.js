// Workout log: record sets, time the rest, suggest the next weight and chart progress.
const plan=loadPlan();
const KG=0.45359237;
let unit=store.get('fg.unit','lb');
const cleanLog=l=>(Array.isArray(l)?l:[]).filter(s=>s&&/^\d{4}-\d\d-\d\d$/.test(s.date)&&Array.isArray(s.ex));
let log=cleanLog(store.get('fg.log',[]));
const restStart=plan.profile?.rest||REST_DEFAULT[plan.goal]||90;
let rest=store.get('fg.rest',null)||restStart;
const convert=(w,from)=>from===unit?w:Math.round((unit==='kg'?w*KG:w/KG)*2)/2;
const isoDate=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const nice=iso=>{const[y,m,d]=iso.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})};

/* ---------- next weight ---------- */
const lastTimes=(id,before)=>log.filter(s=>s.date<before&&s.ex.some(x=>x.id===id&&x.sets.some(t=>t.done))).sort((a,b)=>b.date.localeCompare(a.date))
 .map(s=>{const x=s.ex.find(x=>x.id===id);return{date:s.date,unit:s.unit,target:x.target,planned:x.planned,sets:x.sets.filter(t=>t.done),easy:s.easy}});
const lowerBody=e=>['quadriceps','hamstrings','glutes','lower back'].includes(e.muscles[0]);
const bodyweight=e=>e.equipment==='body only';
/* Add weight once every planned set reaches the target; ease off after two hard sessions. */
function suggest(e,item,day){const all=lastTimes(e.id,isoDate(new Date())),history=all.filter(h=>!h.easy),last=history[0]||all[0];
 if(!last)return{last:null,weight:'',text:item.unit!=='reps'?'First time: hold what you can with good form.':bodyweight(e)?'First time: stop with 2 or 3 good reps left.':'First time: pick a weight you could lift 2 or 3 more times than planned.'};
 const top=Math.max(...last.sets.map(t=>convert(+t.w||0,last.unit))),reps=last.sets.map(t=>+t.r||0);
 const summary=`Last time (${nice(last.date)}): ${reps.length} set${reps.length>1?'s':''} of ${reps.join(', ')}${top?` at up to ${top} ${unit}`:''}.`;
 if(item.unit!=='reps')return{last:summary,weight:top||'',text:'Aim to match it or hold a little longer.'};
 if(day.easy)return{last:summary,weight:top||'',text:'Easier week: keep the weight, do fewer sets, leave more in the tank.'};
 const hitAll=last.sets.length>=last.planned&&last.sets.every(t=>+t.r>=last.target);
 const struggled=h=>h&&h.sets.every(t=>+t.r<h.target-2);
 if(bodyweight(e)&&!top)return{last:summary,weight:'',text:hitAll?'You hit every rep. Add 1 rep to each set, or try a harder version.':`Aim for ${item.reps} on every set.`};
 const teen=plan.profile?.age==='teen';
 const step=unit==='kg'?(!teen&&lowerBody(e)&&e.equipment!=='dumbbell'?5:2.5):(!teen&&lowerBody(e)&&e.equipment!=='dumbbell'?10:5);
 // A weight logged in the other unit is rounded to something that can be loaded.
 const grid=unit==='kg'?2.5:5,next=last.unit===unit?top+step:Math.round((top+step)/grid)*grid;
 if(hitAll&&top)return{last:summary,weight:next,text:`You hit every rep. Try ${next} ${unit}.`};
 if(top&&struggled(history[0])&&struggled(history[1])){const down=Math.round(top*.9/2.5)*2.5;return{last:summary,weight:down,text:`Two tough sessions in a row. Drop to ${down} ${unit} and build back.`}}
 return{last:summary,weight:top||'',text:top?`Stay at ${top} ${unit} until every set reaches ${item.reps}.`:`Aim for ${item.reps} on every set.`}}

/* ---------- today's sheet ---------- */
let draft=null;
const saveDraft=()=>store.set('fg.draft',draft);
function start(i){const d=sessionDay(plan,i),date=isoDate(new Date()),label=`${dayLabel(plan,i)}: ${TYPES[d.type].name}`;
 const kept=store.get('fg.draft'),saved=log.find(s=>s.date===date&&s.day===label);
 if(kept&&kept.date===date&&kept.day===label&&Array.isArray(kept.ex))draft=kept;
 else if(saved)draft=structuredClone(saved);
 else draft={id:date+'-'+Date.now().toString(36),date,day:label,unit,easy:!!d.easy,ex:d.items.map(x=>{const e=byId[x.id],s=x.unit==='reps'?suggest(e,x,d):{weight:''};
   return{id:x.id,kind:x.unit,target:x.reps,planned:x.sets,sets:Array.from({length:x.sets},()=>({w:s.weight,r:x.reps,done:false}))}})};
 if(draft.unit!==unit){for(const x of draft.ex)for(const t of x.sets)if(t.w!=='')t.w=convert(+t.w,draft.unit);draft.unit=unit}
 $('phase').textContent=plan.block&&d.week?`Week ${d.week}, phase ${d.phase}${d.easy?': an easier week':''}.`:'';
 render(d)}
function number(value,label,max,step,onchange){return el('input',{type:'number',inputmode:'decimal',min:0,max,step,value,'aria-label':label,onchange:ev=>{const v=ev.target.value;onchange(v===''?'':Math.min(max,Math.max(0,+v||0)));saveDraft()}})}
function exerciseCard(x,n,d){const e=byId[x.id];if(!e)return null;
 const item={unit:x.kind,reps:x.target,sets:x.planned},s=suggest(e,item,d),cardio=x.kind==='min';
 const rows=x.sets.map((t,k)=>{const name=`${e.name}, set ${k+1}`;
  return el('div',{class:'set'+(t.done?' done':'')},el('b',{},cardio?'Time':`Set ${k+1}`),
   x.kind==='reps'?el('label',{},number(t.w,`${name}, weight in ${unit}`,1500,0.5,v=>t.w=v),unit):null,
   el('label',{},number(t.r,`${name}, ${x.kind==='reps'?'reps':x.kind==='sec'?'seconds':'minutes'}`,x.kind==='sec'?3600:300,1,v=>t.r=v),x.kind==='reps'?'reps':x.kind),
   el('label',{class:'tick'},el('input',{type:'checkbox',checked:t.done,'aria-label':`Done: ${name}`,onchange:ev=>{t.done=ev.target.checked;saveDraft();ev.target.closest('.set').classList.toggle('done',t.done);count();
     if(t.done&&!cardio)startRest()}}),'Done'))});
 return el('section',{class:'ex'},el('h3',{},e.name),tierTag(e),
  el('p',{class:'plan'},cardio?`${x.target} minutes`:`${x.planned} sets of ${x.target} ${x.kind==='sec'?'seconds':'reps'}`),
  s.last?el('p',{class:'last'},s.last):null,cardio?null:el('p',{class:'tip'},s.text),...rows,
  el('div',{class:'row'},cardio?null:el('button',{type:'button',class:'mini',onclick:()=>{const t=x.sets.at(-1)||{w:'',r:x.target};x.sets.push({w:t.w,r:t.r,done:false});saveDraft();render(d)}},'Add set'),
   cardio||x.sets.length<2?null:el('button',{type:'button',class:'mini',onclick:()=>{x.sets.pop();saveDraft();render(d)}},'Remove set'),
   el('button',{type:'button',class:'mini','aria-label':'Watch '+e.name,onclick:()=>{$('dlg').replaceChildren(el('h3',{},e.name),demo(e),el('ol',{},...e.steps.map(t=>el('li',{},t))),barbell('Close',()=>$('dlg').close()));$('dlg').showModal()}},'Watch')))}
function count(){const all=draft.ex.flatMap(x=>x.sets),n=all.filter(t=>t.done).length;$('progress').textContent=`${n} of ${all.length} sets done`}
let current=null;
function render(d){current=d;
 $('sheet').replaceChildren(...draft.ex.map((x,n)=>exerciseCard(x,n,d)).filter(Boolean));
 if(!draft.ex.length)$('sheet').append(el('p',{},'Nothing planned for this day. Choose another day above, or add exercises in the split builder.'));
 $('finishrow').hidden=!draft.ex.length;count()}
function finish(){if(!draft.ex.some(x=>x.sets.some(t=>t.done))){$('saved').textContent='Tick at least one set as done first.';return}
 const next=[...log.filter(s=>!(s.date===draft.date&&s.day===draft.day)),structuredClone(draft)].slice(-600);
 const had=LIFTS.map(l=>PR.best(l.key));
 if(!store.set('fg.log',next)){$('saved').textContent='This browser would not save the workout.';return}
 log=next;stopRest();history();streak();
 const fresh=LIFTS.filter((l,i)=>{const now=PR.best(l.key);return now&&had[i]&&(now.w>had[i].w+.01||Math.abs(now.w-had[i].w)<.01&&now.reps>had[i].reps)});
 $('saved').replaceChildren('Workout saved. ',...(fresh.length?[el('b',{},`New record: ${fresh.map(l=>l.name.toLowerCase()).join(', ')}! `),el('a',{href:'pr.html'},'See your wall')]:[]));
 if(fresh.length)celebrate()}
function streak(){const n=weekStreak(log.map(s=>s.date));$('streak').textContent=n?`${n} week${n>1?'s':''} in a row. ${n>=4?'That is a real habit.':'Keep it going.'}`:''}

/* ---------- rest timer ---------- */
let ends=0,ticking=null,audio=null;
function beep(){try{if(!audio)return;const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.frequency.value=880;g.gain.setValueAtTime(.2,t);g.gain.exponentialRampToValueAtTime(.001,t+.6);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.65)}catch{}}
function paintRest(){const left=ends?Math.max(0,Math.ceil((ends-Date.now())/1000)):rest;
 $('restleft').textContent=clock(left);$('resttimer').classList.toggle('running',!!ends);
 $('restgo').firstChild.textContent=ends?'Skip rest':'Start rest';
 if(ends&&left===0){stopRest();beep();$('restsay').textContent='Rest over. Next set.';$('restleft').textContent='Go'}}
function startRest(){try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume()}catch{}
 ends=Date.now()+rest*1000;clearInterval(ticking);ticking=setInterval(paintRest,200);$('restsay').textContent='';paintRest()}
function stopRest(){ends=0;clearInterval(ticking);paintRest()}

/* ---------- progress and history ---------- */
function history(){const ids=[...new Set(log.flatMap(s=>s.ex.filter(x=>x.sets.some(t=>t.done)).map(x=>x.id)))].filter(id=>byId[id]).sort((a,b)=>byId[a].name.localeCompare(byId[b].name));
 const keep=$('pick').value;
 $('pick').replaceChildren(...ids.map(id=>el('option',{value:id},byId[id].name)));if(ids.includes(keep))$('pick').value=keep;
 $('progressbox').hidden=!ids.length;$('nohistory').hidden=!!ids.length;chart();
 $('history').replaceChildren(...[...log].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,30).map(s=>el('details',{},el('summary',{},`${nice(s.date)}. ${s.day}`),
  el('ul',{},...s.ex.map(x=>{const done=x.sets.filter(t=>t.done);if(!done.length||!byId[x.id])return null;
   return el('li',{},`${byId[x.id].name}: ${done.map(t=>x.kind==='reps'?(t.w!==''&&+t.w?`${t.w} ${s.unit} x ${t.r}`:`${t.r} reps`):`${t.r} ${x.kind}`).join(', ')}`)}).filter(Boolean)),
  el('button',{type:'button',class:'mini',onclick:async()=>{if(await ask('Delete this workout?','Delete it')){log=log.filter(y=>y!==s);store.set('fg.log',log);history()}}},'Delete workout'))))}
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

/* ---------- page ---------- */
const training=plan.days.map((d,i)=>[d,i]).filter(([d])=>d.type!=='rest');
$('day').append(...training.map(([d,i])=>el('option',{value:i},`${dayLabel(plan,i)}: ${TYPES[d.type].name}${i===dayIndexOn(plan)?' (today)':''}`)));
const today_=dayIndexOn(plan),first=training.find(([,i])=>i>=today_)||training[0];
$('planname').textContent=validPlan(store.get('fg.current'))?`Following: ${splitName(plan)}.`:'Showing a sample split. Make your own on My plan.';
$('unit').value=unit;
for(let v=30;v<=300;v+=30)$('rest').append(el('option',{value:v},clock(v)));
$('rest').value=String(rest);
$('rest').onchange=()=>{rest=+$('rest').value;store.set('fg.rest',rest);if(ends)startRest();else paintRest()};
$('unit').onchange=()=>{unit=$('unit').value;store.set('fg.unit',unit);if(draft){start(+$('day').value)}history()};
$('day').onchange=()=>{$('saved').textContent='';start(+$('day').value)};
$('pick').onchange=chart;
$('restbtns').append(barbell('Start rest',()=>ends?stopRest():startRest(),{id:'restgo'}));
$('finishrow').append(barbell('Finish workout',finish));
if(first){$('day').value=String(first[1]);start(first[1])}else{$('sheet').append(el('p',{},'Your split has no training days yet. Add one in the split builder or on My plan.'));$('finishrow').hidden=true}
paintRest();history();streak();
