// First-visit tour: a few small things to do, led by the Foreman. Skippable, and it can be replayed from the home page.
(()=>{
const NS='http://www.w3.org/2000/svg',mk=(t,a,x)=>{const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);if(x!=null)n.textContent=x;return n};
const cleanName=v=>String(v||'').replace(/[<>]/g,'').trim().slice(0,24);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const css=el('style',{},`
.tour{width:min(560px,94vw);max-height:92vh;overflow:auto;padding:0;border-width:4px}
.tour .top{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 14px;border-bottom:2px solid #c49a4555}
.tour .dots{display:flex;gap:7px}.tour .dots i{width:11px;height:11px;border-radius:50%;border:2px solid var(--brass)}.tour .dots i.on{background:var(--brass)}.tour .dots i.now{background:var(--oxblood);border-color:var(--chalk)}
.tour .body{padding:16px 18px 6px}
.tour h2{margin:0 0 8px;font:1.7rem var(--display)}
.tour .says{display:flex;gap:12px;align-items:flex-start;margin-bottom:12px}
.tour .face{flex:none;width:54px;height:54px;border-radius:50%;background:var(--iron);border:3px solid var(--brass);display:grid;place-items:center;font:1.4rem var(--display);color:var(--brass)}
.tour .bubble{background:var(--iron);border:2px solid #c49a4577;border-radius:4px 14px 14px 14px;padding:10px 14px;margin:0;font-size:1.05rem}
.tour .nav{display:flex;justify-content:space-between;gap:10px;padding:12px 18px 16px;flex-wrap:wrap}
.tour .opts{display:flex;flex-wrap:wrap;gap:8px;margin-block:8px}
.tour .opt{min-height:44px;padding:8px 14px;border:2px solid var(--brass);background:var(--iron);color:var(--chalk);border-radius:6px;font:600 1rem var(--body);cursor:pointer}
.tour .opt[aria-pressed=true]{background:var(--oxblood);border-color:var(--chalk)}
.tour .opt:hover{background:var(--oxblood)}
.tour .good{color:#f0c46a;font-weight:700}.tour .bad{color:#ffb3a6;font-weight:700}
.tour .bar{width:100%;height:auto;display:block;background:#232a26;border-radius:6px;margin-block:8px}
.tour .sum{font:1.6rem var(--display);text-align:center;margin:4px 0}.tour .sum b{color:var(--brass)}
.tour .rooms{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.tour .room{min-height:64px;text-align:left}
.tour .rule{display:grid;gap:8px;margin-block:10px}.tour .rule p{margin:0;padding:8px 10px;background:var(--iron);border-left:4px solid var(--brass)}
.tour .mset{display:grid;grid-template-columns:1fr 1fr;gap:8px 12px;background:var(--chalk);color:var(--iron);padding:12px;border-radius:4px;margin-block:8px}
.tour .mset h3{grid-column:1/-1;margin:0;font-size:1.1rem}
.tour .mset .field{display:flex;flex-direction:column;gap:2px;font-weight:600;font-size:.85rem}
.tour .mset .step{display:flex}.tour .mset .step button{width:38px;min-height:42px;border:2px solid var(--iron);background:var(--iron);color:var(--chalk);font:700 1.3rem var(--body);cursor:pointer;padding:0}
.tour .mset .step input{width:100%;min-width:2.6em;text-align:center;background:#fff;color:var(--iron);border:2px solid var(--iron);border-inline:0;border-radius:0;font:700 1.1rem var(--body)}
.tour .mset .stamp{grid-column:1/-1;min-height:46px;border:3px solid var(--oxblood);border-radius:6px;background:transparent;color:var(--oxblood);font:1.05rem var(--display);cursor:pointer}
.tour .mset .stamp[aria-pressed=true]{background:var(--oxblood);color:var(--chalk);animation:tourthunk .3s ease-out}
@keyframes tourthunk{0%{transform:scale(1.4) rotate(-8deg);opacity:.2}100%{transform:scale(1) rotate(-1deg);opacity:1}}
.tour .rank{text-align:center;margin:10px 0}.tour .rank b{display:block;font:2rem var(--display);color:var(--brass)}
.tour .ctas{display:flex;flex-direction:column;gap:10px;align-items:center;margin-block:12px}
`);
document.head.append(css);

const LB=[95,135,155,185,205,225],KGT=[60,80,100,120];
const PL={lb:[[45,96,14,'#9e3b2e'],[25,72,12,'#c49a45'],[10,52,10,'#e9e0cc'],[5,40,9,'#6fa8c4'],[2.5,30,8,'#bdb5a3']],kg:[[25,96,14,'#9e3b2e'],[20,86,13,'#6fa8c4'],[10,60,11,'#c49a45'],[5,46,9,'#e9e0cc'],[2.5,36,8,'#bdb5a3'],[1.25,28,7,'#8a8577']]};
const ROOMS=[['myplan.html','My plan','Answer a few questions and get a week of workouts that fits you.'],['log.html','Workout log','Stamp your sets, time your rest, and see when to add weight.'],['run.html','Run','Time a run, set records and race your own best.'],['nutrition.html','Nutrition','Log meals, scan barcodes, track your water.'],['warmup.html','Warm-up and stretches','Timed routines for the day you train.'],['board.html','PR board','Friendly competition with other lifters and runners.']];

function open(){
 const st={name:cleanName(store.get('fg.name','')),unit:store.get('fg.unit','lb')==='kg'?'kg':'lb',goal:store.get('fg.tourgoal',''),room:'myplan.html',barOn:0,stamped:false,quiz:null,sets:{w:135,r:5}};
 let i=0,done=false;
 const d=el('dialog',{class:'tour','aria-label':'Tour of Forge Gainz'});
 const finishTour=v=>{store.set('fg.tour',v);d.close()};
 const save=()=>{if(st.name)store.set('fg.name',st.name);store.set('fg.unit',st.unit);if(st.goal)store.set('fg.tourgoal',st.goal);window.homeRefresh?.()};
 const say=(t)=>el('div',{class:'says'},el('div',{class:'face','aria-hidden':'true'},'F'),el('p',{class:'bubble'},t));
 const bar=()=>st.unit==='kg'?20:45,table=()=>PL[st.unit];

 // ----- steps: each returns {title, body, ready, hint}
 const steps=[
  ()=>({title:'Welcome to the forge',body:[say('Well, look who walked in. I am the Foreman. I run this place, and I will show you around in about two minutes. You will actually do a few things, so no sleeping. What do I call you?'),
    el('label',{},'Your name or nickname',el('input',{value:st.name,maxlength:24,autocomplete:'nickname',placeholder:'Name',oninput:ev=>{st.name=cleanName(ev.target.value)}})),
    el('p',{},'Weights in:'),el('div',{class:'opts'},...['lb','kg'].map(u=>el('button',{type:'button',class:'opt','aria-pressed':String(st.unit===u),onclick:ev=>{st.unit=u;st.barOn=0;ev.target.parentNode.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===ev.target)))}},u==='lb'?'Pounds':'Kilograms'))),
    el('p',{},'What are you here for?'),el('div',{class:'opts'},...['Get stronger','Build muscle','Run farther','Feel better and move more'].map(g=>el('button',{type:'button',class:'opt','aria-pressed':String(st.goal===g),onclick:ev=>{st.goal=st.goal===g?'':g;ev.target.parentNode.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===st.goal)))}},g))),
    el('p',{class:'src'},'Your name and choices stay in this browser. Nothing is sent anywhere.')],ready:true}),
  ()=>{if(!st.target)st.target=pick(st.unit==='kg'?KGT:LB);if(st.targetUnit!==st.unit){st.target=pick(st.unit==='kg'?KGT:LB);st.targetUnit=st.unit;st.sideSet=[]}
   st.sideSet??=[];
   const total=()=>bar()+2*st.sideSet.reduce((a,b)=>a+b,0),msg=el('p',{role:'status',class:'sum'}),svg=mk('svg',{class:'bar',viewBox:'0 0 360 120',role:'img','aria-label':'A barbell with plates'});
   const draw=()=>{svg.replaceChildren(mk('rect',{x:8,y:58,width:344,height:6,rx:3,fill:'#bdb5a3'}),mk('rect',{x:112,y:50,width:6,height:22,fill:'#8a8577'}),mk('rect',{x:242,y:50,width:6,height:22,fill:'#8a8577'}));
    let off=0;for(const p of st.sideSet){const[,h,w,col]=table().find(x=>x[0]===p);svg.append(mk('rect',{x:252+off,y:61-h/2,width:w,height:h,rx:3,fill:col,stroke:'#17181a','stroke-width':2}),mk('rect',{x:108-off-w,y:61-h/2,width:w,height:h,rx:3,fill:col,stroke:'#17181a','stroke-width':2}));off+=w+3}
    const t=total(),left=st.target-t;st.barOn=t===st.target?1:0;
    msg.replaceChildren(`${t} ${st.unit} loaded. Target: `,el('b',{},`${st.target}`));
    hint.className=t===st.target?'good':left<0?'bad':'';
    hint.textContent=t===st.target?pick(['Clean. Not a plate wasted.','That is the number. Nicely loaded.','Right on the money.']):left<0?`${-left} ${st.unit} too heavy. Take a plate off.`:`${left} ${st.unit} to go.`;
    d.querySelector('[data-next]')&&paintNav()};
   const hint=el('p',{role:'status'});
   const add=p=>{if(st.sideSet.reduce((n,x)=>n+table().find(y=>y[0]===x)[2]+3,0)+table().find(y=>y[0]===p)[2]+3>92){hint.className='bad';hint.textContent='That is all the sleeve holds.';return}st.sideSet.push(p);st.sideSet.sort((a,b)=>b-a);draw()};
   const btns=el('div',{class:'opts'},...table().map(([p])=>el('button',{type:'button',class:'opt','aria-label':`Add a ${p} ${st.unit} plate to each side`,onclick:()=>add(p)},`+ ${p}`)),el('button',{type:'button',class:'opt',onclick:()=>{st.sideSet.pop();draw()}},'Undo'),el('button',{type:'button',class:'opt',onclick:()=>{st.sideSet=[];draw()}},'Clear'));
   const body=[say(`Rule one: a bar is only as heavy as what you put on it. The empty bar is ${bar()} ${st.unit}. Load it to ${st.target}. Each tap puts a plate on both sides.`),svg,msg,btns,hint];queueMicrotask(draw);
   return{title:'Load the bar',body,get ready(){return st.barOn===1},nudge:'Load it first, or skip this one.'}},
  ()=>{const body=[say('Now the real job. Set the weight and reps, then stamp the set when it is done. Go on, give it a stamp.')],
    mset=el('div',{class:'mset'},el('h3',{},'Practice squat, set 1'));
   const step=(label,key,inc)=>{const input=el('input',{type:'number',value:st.sets[key],'aria-label':label,onchange:()=>{st.sets[key]=Math.max(0,+input.value||0);input.value=st.sets[key]}});
    return el('div',{class:'field'},el('span',{},label),el('div',{class:'step'},el('button',{type:'button','aria-label':'Less '+label,onclick:()=>{st.sets[key]=Math.max(0,st.sets[key]-inc);input.value=st.sets[key]}},'\u2212'),input,el('button',{type:'button','aria-label':'More '+label,onclick:()=>{st.sets[key]+=inc;input.value=st.sets[key]}},'+')))};
   if(st.unit==='kg'&&st.sets.w===135)st.sets.w=60;
   const out=el('p',{role:'status'});
   const stamp=el('button',{type:'button',class:'stamp','aria-pressed':String(st.stamped),onclick:()=>{st.stamped=!st.stamped;stamp.setAttribute('aria-pressed',String(st.stamped));stamp.textContent=st.stamped?'Done':'Stamp it';
     out.textContent=st.stamped?pick(['Stamped. In the real log your rest timer starts right now, so you can put the phone down and breathe.','That is the work. The rest timer would be counting down by now.','One in the books. Rest, then go again.']):'';paintNav()}},st.stamped?'Done':'Stamp it');
   mset.append(step(`Weight (${st.unit})`,'w',st.unit==='kg'?2.5:5),step('Reps','r',1),stamp);body.push(mset,out);
   return{title:'Stamp a set',body,get ready(){return st.stamped},nudge:'Stamp the set, or skip this one.'}},
  ()=>{const up=st.unit==='kg'?5:10,opts=[`Stay at ${st.unit==='kg'?60:135}`,`Try ${st.unit==='kg'?60+up:135+up} ${st.unit}`,`Drop to ${st.unit==='kg'?40:95} ${st.unit}`],ans=el('p',{role:'status'});
   const body=[say(`Here is the part that makes people stronger. Last time you did 3 sets of 5 squats at ${st.unit==='kg'?60:135} ${st.unit}. Every rep was clean. No misses. What does the log tell you to do next?`),
    el('div',{class:'opts'},...opts.map((o,k)=>el('button',{type:'button',class:'opt','aria-pressed':String(st.quiz===k),onclick:ev=>{st.quiz=k;ev.target.parentNode.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===k)));
      ans.className=k===1?'good':'bad';ans.textContent=k===1?`Right. Every set, every rep, no misses: add weight. Lower-body lifts go up ${up} ${st.unit}, upper-body lifts go up ${st.unit==='kg'?2.5:5}.`:k===0?'Playing it safe, but you earned more iron. Hit every rep and the log says go up.':'Whoa. Nobody who hit every rep needs to drop weight.';paintNav()}},o))),ans,
    el('div',{class:'rule'},el('p',{},el('b',{},'Hit every rep: '),'the weight goes up next time.'),el('p',{},el('b',{},'Felt easy: '),'a bigger jump.'),el('p',{},el('b',{},'Felt like a grind: '),'repeat it once, then go up.'),el('p',{},el('b',{},'Missed reps: '),'stay put until you own the weight.'))];
   return{title:'Level up',body,get ready(){return st.quiz===1},nudge:'Pick an answer, or skip this one.'}},
  ()=>{const out=el('p',{role:'status',class:'src'},'Tap a room to hear about it.');
   const body=[say('The place has a few rooms. Tap each to hear what it is for, and pick the one you want to see first.'),
    el('div',{class:'rooms'},...ROOMS.map(([h,t,x])=>el('button',{type:'button',class:'opt room','aria-pressed':String(st.room===h&&st.roomPicked),onclick:ev=>{st.room=h;st.roomPicked=1;ev.currentTarget.parentNode.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===ev.currentTarget)));out.textContent=`${t}: ${x}`;paintNav()}},t))),out];
   return{title:'The rooms',body,get ready(){return !!st.roomPicked},nudge:'Pick a first room, or skip this one.'}},
  ()=>{save();return{title:st.name?`You are in, ${st.name}`:'You are in',body:[say(st.goal?`${st.goal}. Good. That is a fine reason to show up. Every rep you log goes in the book, and the book never forgets.`:'Every rep you log goes in the book, and the book never forgets. Welcome to the forge.'),
    el('div',{class:'rank'},'Your rank',el('b',{},'Apprentice'),el('small',{},'Lift, run and log to climb to Journeyman, Ironworker, Foreman, Master smith and Forge legend.')),
    el('div',{class:'ctas'},barbell('Take me to '+ROOMS.find(r=>r[0]===st.room)[1],()=>{finishTour('done');location.href=st.room}),el('button',{type:'button',class:'mini',onclick:()=>finishTour('done')},'Just look around'))],ready:true,last:true}}];

 const topbar=el('div',{class:'top'}),dots=el('div',{class:'dots','aria-hidden':'true'}),skip=el('button',{type:'button',class:'mini',onclick:()=>finishTour(done?'done':'skipped')},'Skip tour');
 const nav=el('div',{class:'nav'}),back=el('button',{type:'button',class:'mini',onclick:()=>{i=Math.max(0,i-1);show()}},'Back'),next=el('button',{type:'button',class:'mini','data-next':'1'});
 let cur=null;
 const paintNav=()=>{if(!cur)return;back.hidden=i===0;next.hidden=!!cur.last;const r=cur.ready;next.textContent=r?'Next':'Skip this bit';next.classList.toggle('ok',!!r);next.title=r?'':cur.nudge||''}
 next.onclick=()=>{i++;show()};
 const stepHead=el('h2',{id:'tourhead'});
 function show(){if(i>=steps.length)i=steps.length-1;cur=steps[i]();done=i===steps.length-1;
  dots.replaceChildren(...steps.map((_,k)=>el('i',{class:k<i?'on':k===i?'now':''})));stepHead.textContent=cur.title;
  const body=el('div',{class:'body'},stepHead,...cur.body);
  skip.textContent=cur.last?'Close':'Skip tour';topbar.replaceChildren(dots,skip);nav.replaceChildren(back,next);d.replaceChildren(topbar,body,nav);paintNav();
  if(cur.last&&!matchMedia('(prefers-reduced-motion: reduce)').matches)celebrate();
  stepHead.setAttribute('tabindex','-1');stepHead.focus({preventScroll:true})}
 d.onclose=()=>{if(!store.get('fg.tour'))store.set('fg.tour','skipped');save();d.remove()};
 document.body.append(d);show();d.showModal()}

window.Tour={open};
if(!store.get('fg.tour')&&!/[?&]notour\b/.test(location.search))setTimeout(()=>{if(!document.querySelector('dialog[open]'))open()},700);
})();
