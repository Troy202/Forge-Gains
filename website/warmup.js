// Warm-up and stretches page: builds a timed routine from a day in your split and plays it.
const PHASES={flow:'Mobility flow',core:'Core',raise:'Raise your heart rate',mobility:'Loosen the joints',activate:'Wake up the muscles',practice:'Practice sets for today\'s lifts',stretch:'Stretches'};
const AREA={chest:'chest',shoulders:'shoulders',neck:'shoulders',biceps:'arms',triceps:'arms',forearms:'arms',lats:'back','middle back':'back','lower back':'back',traps:'back',quadriceps:'legs',hamstrings:'legs',glutes:'legs',calves:'legs',adductors:'legs',abductors:'legs',abdominals:'core'};
const HELPERS={chest:{shoulders:.5,arms:.3},back:{arms:.3,shoulders:.3},shoulders:{arms:.3}};
const plan=loadPlan(),hasOwnPlan=validPlan(store.get('fg.current'));
// Stretches come first, then the warm-up, so the page always opens on the stretches.
const prefs={warm:8,stretch:5,mobility:10,core:8,low:false,beep:true,...store.get('fg.warmup',{}),mode:'stretch'};

/* ---------- which day ---------- */
const todayIndex=()=>dayIndexOn(plan);
const mine=el('optgroup',{label:hasOwnPlan?'Your split':'Sample split (build your own on the Split builder page)'},...plan.days.map((d,i)=>el('option',{value:'d'+i},`${dayLabel(plan,i)}: ${TYPES[d.type].name}${i===todayIndex()?' (today)':''}`)));
const any=el('optgroup',{label:'Any workout'},...Object.entries(TYPES).filter(([k])=>k!=='rest'&&k!=='custom').map(([k,v])=>el('option',{value:'t'+k},v.name)));
$('day').append(mine,any);
const asked=new URLSearchParams(location.search).get('day');
$('day').value=asked!==null&&plan.days[+asked]?'d'+(+asked):'d'+todayIndex();
function chosen(){const v=$('day').value;if(v[0]==='d')return sessionDay(plan,+v.slice(1));
 const type=v.slice(1);return{type,items:fill(type,plan.equip,plan.goal,0)}}

/* How much each body area matters today, from the planned sets. */
function weights(day){const w={},add=(a,n)=>w[a]=(w[a]||0)+n;
 for(const x of day.items){const e=byId[x.id];if(e.category==='cardio'){add('legs',2);add('core',.5);continue}
  for(const m of e.muscles){const a=AREA[m];if(!a)continue;add(a,x.sets);for(const[h,f]of Object.entries(HELPERS[a]||{}))add(h,x.sets*f)}}
 if(!Object.keys(w).length)for(const a of['chest','shoulders','arms','back','legs','core'])w[a]=1;
 const top=Math.max(...Object.values(w));for(const a in w)w[a]/=top;return w}

/* Pick moves that serve today's areas, spreading them across the areas. */
let shuffle=0,noise={};
const jitter=id=>shuffle?(noise[id]??=.5+Math.random()):1;
function picker(w){const covered={};return function pick(pool,count){const out=[],left=[...pool];
 while(out.length<count&&pool.length){if(!left.length)left.push(...pool);
  const score=m=>m.areas.reduce((s,a)=>s+(w[a]||0)/(1+(covered[a]||0)),0)/Math.sqrt(m.areas.length)*jitter(m.id);
  left.sort((a,b)=>score(b)-score(a));const m=left.shift();for(const a of m.areas)covered[a]=(covered[a]||0)+1;out.push(m)}
 return out}}
// Days that hit few areas would repeat themselves, so fall back to everything, best matches first.
const relevant=(list,w,least=4)=>{const good=list.filter(m=>m.areas.some(a=>(w[a]||0)>=.25));return good.length>=least?good:list};

// Moves to leave out for the areas someone wants to go easy on (set on My plan).
const SORE={knees:['jacks','jog','rope','knees','heel','lunge','sidelunge','squat','wgs','hipflexor','quad','child'],shoulders:['scappull','scappush','incline','inchworm','slides','sweep','biceps','triceps'],back:['inchworm','hinge','toetouch','cobra','twist','hamstring'],wrists:['inchworm','scappush','incline','catcow','catstretch','birddog','cobra','scappull','wgs']};
const sore=new Set((plan.profile?.injuries||[]).flatMap(k=>SORE[k]||[]).map(id=>'wu_'+id));
function usableMoves(phase){const eq=plan.equip;return WARMUPS.filter(m=>!sore.has(m.id)&&m.phase===phase&&!(prefs.low&&m.jump)&&!(m.gym&&eq!=='gym')&&!(m.bar&&eq==='dumbbell'))}

function practiceSteps(day,count){const lifts=day.items.map(x=>byId[x.id]).filter(e=>e.category!=='cardio'&&e.category!=='stretching').slice(0,3);
 if(!lifts.length||!count)return[];
 const first=e=>e.equipment==='barbell'||e.equipment==='e-z curl bar'?'Empty bar, 8 to 10 smooth reps.':e.equipment==='body only'?'5 to 8 easy reps. Stop well before it gets hard.':'Very light weight, 10 easy reps.';
 const second=e=>e.equipment==='body only'?'A second easy set of 5 to 8 reps.':plan.goal==='strength'?'Add some weight, 3 to 5 crisp reps.':'A little heavier, 5 or 6 reps. Still easy.';
 const twice=Math.max(0,Math.min(count,lifts.length*2)-lifts.length);
 return lifts.slice(0,count).flatMap((e,i)=>{const one={phase:'practice',name:e.name,cue:first(e),lift:e};return i<twice?[one,{...one,cue:second(e)}]:[one]}).slice(0,count)}

const step=m=>({phase:m.phase,name:m.name,cue:m.cue,id:m.id,sides:m.sides});

function buildWarm(day,total){const w=weights(day),pick=picker(w),rest=day.type==='rest';
 const length=total<=240?30:total<=600?45:60,n=Math.max(2,Math.round(total/length));
 const hasLifts=day.items.some(x=>!['cardio','stretching'].includes(byId[x.id].category));
 let p=rest||!hasLifts?0:n<3?0:n<5?1:Math.round(n*.2);
 const r=Math.max(1,Math.round(n*.3));let a=rest||n<4?0:Math.max(1,Math.round(n*.2));
 const practice=practiceSteps(day,p);p=practice.length;
 const mob=Math.max(1,n-r-a-p);a=Math.max(0,n-r-mob-p);
 let raise=usableMoves('raise');if(rest)raise=raise.filter(m=>m.effort<=2);
 // Easiest first, so the effort builds.
 const steps=[...pick(raise,r).sort((x,y)=>x.effort-y.effort),...pick(relevant(usableMoves('mobility'),w),mob),...pick(relevant(usableMoves('activate'),w),a)].map(step).concat(practice);
 const each=Math.floor(total/steps.length);steps.forEach((s,i)=>s.secs=each+(i<total-each*steps.length?1:0));
 return steps}

function buildStretch(day,total){const w=weights(day),pick=picker(w),pool=relevant(usableMoves('stretch'),w,5);
 // About 30 seconds a hold, so a two-sided stretch gets a minute.
 const order=pick(pool,48),steps=[];let used=0;
 for(const m of order){if(used>=total)break;const want=m.sides?60:30;if(used+want<=total){steps.push({...step(m),secs:want});used+=want}}
 let spare=total-used;
 for(let i=0;spare>0&&steps.length;i++,spare--)steps[i%steps.length].secs++;
 return steps}

/* Short stand-alone sessions for rest days or after training. */
function buildMobility(day,total){const w={chest:1,shoulders:1,back:1,legs:1,core:1,arms:.5},pick=picker(w),moves=pick(usableMoves('mobility'),8),holds=pick(usableMoves('stretch'),8);
 const order=moves.flatMap((m,i)=>[m,holds[i]]).filter(Boolean),n=Math.max(2,Math.min(order.length,Math.round(total/50))),steps=order.slice(0,n).map(m=>({...step(m),phase:'flow'}));
 const each=Math.floor(total/steps.length);steps.forEach((s,i)=>s.secs=each+(i<total-each*steps.length?1:0));return steps}
const CORE=['wu_deadbug','Plank','wu_birddog','Crunches','Side_Bridge','Reverse_Crunch','Russian_Twist','Air_Bike'];
function buildCore(day,total){const list=CORE.map(id=>{if(id.startsWith('wu_')){const m=usableMoves('activate').find(x=>x.id===id);return m&&{...step(m),phase:'core'}}
   const e=byId[id];return e&&!hurts(e,plan.profile)&&{phase:'core',name:e.name,cue:'Steady and controlled. Rest if your form slips.',lift:e,core:true}}).filter(Boolean);
 if(shuffle)list.sort((a,b)=>jitter(a.name)-jitter(b.name));
 const n=Math.max(2,Math.round(total/45)),steps=Array.from({length:n},(_,i)=>({...list[i%list.length]})),each=Math.floor(total/n);steps.forEach((s,i)=>s.secs=each+(i<total-each*n?1:0));return steps}
const BUILD={warm:buildWarm,stretch:buildStretch,mobility:buildMobility,core:buildCore};

/* ---------- player ---------- */
let steps=[],total=0,banked=0,began=0,running=false,shown=-1,halved=false,frame=0,audio=null,lock=null;
const elapsed=()=>Math.min(total,banked+(running?(Date.now()-began)/1000:0));
const startOf=i=>steps.slice(0,i).reduce((s,x)=>s+x.secs,0);
function at(t){let sum=0;for(let i=0;i<steps.length;i++){if(t<sum+steps[i].secs)return[i,t-sum];sum+=steps[i].secs}return[steps.length-1,steps.at(-1).secs]}

function beep(high){if(!prefs.beep||!audio)return;try{const o=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime;o.frequency.value=high?880:620;g.gain.setValueAtTime(.18,now);g.gain.exponentialRampToValueAtTime(.001,now+.35);o.connect(g).connect(audio.destination);o.start(now);o.stop(now+.36)}catch{}}

function showStep(i){const s=steps[i];shown=i;
 const art=s.lift?demo(s.lift):Figures.make(s.id,s.name+' demonstration');
 $('art').replaceChildren(art);
 $('phase').textContent=`${PHASES[s.phase]}. Move ${i+1} of ${steps.length}.`;
 $('move').textContent=s.lift&&!s.core?'Practice: '+s.name:s.name;$('cue').textContent=s.cue;
 $('how').hidden=!s.lift;if(s.lift)$('howlist').replaceChildren(...s.lift.steps.map(t=>el('li',{},t)));
 $('next').textContent=steps[i+1]?`Next: ${steps[i+1].name}`:'This is the last one.';
 $('switch').textContent='';
 [...document.querySelectorAll('#routine button')].forEach((b,n)=>{if(n===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');b.classList.toggle('past',n<i)})}

function paint(){const t=elapsed(),[i,into]=at(t),s=steps[i];
 if(i!==shown){const auto=running&&shown>=0;showStep(i);halved=into>s.secs/2;if(auto)beep(true);if(running)$('say').textContent=`${s.name}. ${s.cue}`}
 if(s.sides&&!halved&&into>=s.secs/2){halved=true;$('switch').textContent='Switch sides now.';if(running){beep(false);$('say').textContent='Switch sides.'}}
 const frac=Math.min(1,into/s.secs);
 $('hand').setAttribute('transform',`rotate(${frac*360} 120 132)`);$('arc').style.strokeDashoffset=100-frac*100;
 $('left').textContent=clock(Math.ceil(s.secs-into));$('totalleft').textContent=clock(Math.ceil(total-t))+' left in all';
 if(running&&t>=total)finish()}

function loop(){paint();if(running)frame=requestAnimationFrame(loop)}
setInterval(()=>{if(running&&document.hidden)paint()},500);
function buttons(){const t=elapsed();$('go').firstChild.textContent=running?'Pause':t>=total?'Go again':t>0?'Resume':'Start';
 $('prev').disabled=t===0;$('skip').disabled=t>=total}
async function awake(on){try{if(on)lock=await navigator.wakeLock?.request('screen');else{await lock?.release();lock=null}}catch{}}
function play(){if(elapsed()>=total){banked=0;shown=-1;$('done').textContent=''}
 if(prefs.beep){try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume()}catch{}}
 began=Date.now();running=true;awake(true);beep(true);$('done').textContent='';$('say').textContent=`${steps[at(elapsed())[0]].name}. ${steps[at(elapsed())[0]].cue}`;buttons();loop()}
function pause(){banked=elapsed();running=false;cancelAnimationFrame(frame);awake(false);buttons()}
function finish(){banked=total;running=false;cancelAnimationFrame(frame);awake(false);beep(true);setTimeout(()=>beep(true),260);
 $('done').textContent={warm:'Warm-up done. Go lift.',stretch:'Stretches done. Warm-up next.',mobility:'Mobility done. Nicely done.',core:'Core done. Nicely done.'}[prefs.mode];$('say').textContent=$('done').textContent;
 if(prefs.mode==='stretch')$('done').append(el('br'),barbell('Start the warm-up',()=>{prefs.mode='warm';rebuild();play()}));buttons()}
function jump(i){banked=startOf(Math.max(0,Math.min(steps.length-1,i)));if(running)began=Date.now();shown=-1;$('done').textContent='';paint();buttons()}

/* ---------- building the page ---------- */
function rebuild(){pause();banked=0;shown=-1;
 const day=chosen(),mins=prefs[prefs.mode];total=mins*60;
 steps=BUILD[prefs.mode](day,total);
 $('minsout').textContent=mins===1?'1 minute':mins+' minutes';$('mins').value=mins;
 $('lowrow').hidden=prefs.mode!=='warm';
 $('day').closest('label').hidden=prefs.mode==='mobility'||prefs.mode==='core';
 for(const k of['warm','stretch','mobility','core'])$('mode-'+k).setAttribute('aria-pressed',String(prefs.mode===k));
 const lifts=day.items.map(x=>byId[x.id].name);
 $('about').textContent=prefs.mode==='mobility'?'A whole-body mobility flow for rest days or any time you feel stiff.':prefs.mode==='core'?'A short core and balance session. Good after lifting or on its own.':day.type==='rest'?'This is a rest day, so here is something gentle for the whole body. Pick another day above to match a workout.':
  `Built for ${TYPES[day.type].name.toLowerCase()}${lifts.length?': '+lifts.slice(0,4).join(', ')+(lifts.length>4?` and ${lifts.length-4} more`:''):''}.`;
 $('short').textContent=prefs.mode==='warm'&&mins<5?'This is a quick version. Five to ten minutes is the usual advice before lifting.':'';
 let n=0,last='';const list=[];
 for(const s of steps){if(s.phase!==last){last=s.phase;list.push(el('h3',{},PHASES[s.phase]),el('ol',{}))}
  const i=n++;list.at(-1).append(el('li',{},el('button',{type:'button',onclick:()=>jump(i)},el('span',{},s.name),el('small',{},clock(s.secs)))))}
 $('routine').replaceChildren(...list);$('done').textContent='';paint();buttons();store.set('fg.warmup',prefs)}

$('mode-mobility').onclick=()=>{prefs.mode='mobility';rebuild()};$('mode-core').onclick=()=>{prefs.mode='core';rebuild()};$('mode-warm').onclick=()=>{prefs.mode='warm';rebuild()};$('mode-stretch').onclick=()=>{prefs.mode='stretch';rebuild()};
$('day').onchange=rebuild;
$('mins').oninput=()=>{prefs[prefs.mode]=+$('mins').value;rebuild()};
$('low').checked=prefs.low;$('low').onchange=()=>{prefs.low=$('low').checked;rebuild()};
$('beep').checked=prefs.beep;$('beep').onchange=()=>{prefs.beep=$('beep').checked;store.set('fg.warmup',prefs)};
$('mix').append(barbell('Different moves',()=>{shuffle++;noise={};rebuild()}));
$('controls').append(
 barbell('Back',()=>{const[i,into]=at(elapsed());jump(into>3?i:i-1)},{id:'prev'}),
 barbell('Start',()=>running?pause():play(),{id:'go'}),
 barbell('Skip',()=>{const[i]=at(elapsed());if(i+1<steps.length)jump(i+1);else{finish();paint()}},{id:'skip'}));
// Dial marks.
for(let k=0;k<60;k++){const l=document.createElementNS('http://www.w3.org/2000/svg','line'),big=k%5===0;
 for(const[a,v]of Object.entries({x1:120,y1:132-92,x2:120,y2:132-(big?81:86),stroke:'#2b2d2f','stroke-width':big?3:1,transform:`rotate(${k*6} 120 132)`}))l.setAttribute(a,v);$('ticks').append(l)}
rebuild();
