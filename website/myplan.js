// My plan: a few questions, three routines to choose from, then swap whatever you don't like.
const GOAL_INFO={
 muscle:{name:'Build muscle',short:'Add size with steady, hard sets.',kind:'lift',rest:'1 to 2 minutes',
  how:'Work each big muscle at least twice a week and build toward 10 or more sets for it. Finish sets with 1 to 3 good reps left in you. Eat enough, including protein, and sleep well.'},
 strength:{name:'Get stronger',short:'Lift heavier on the main lifts.',kind:'lift',rest:'2 to 3 minutes',
  how:'Do the big lift first while you are fresh. Once your form is solid, the weight should be heavy enough that only a few reps are left after each set.'},
 bodybuild:{name:'Bodybuilder style',short:'More sets, more angles, shaped muscle by muscle.',kind:'lift',rest:'1 to 2 minutes',
  how:'This is high-volume training with extra isolation work. It suits people with several months of steady lifting behind them. Add sets gradually and back off if you stop recovering.'},
 gain:{name:'Gain weight',short:'Put on weight, mostly as muscle.',kind:'lift',rest:'2 minutes',
  how:'Lifting tells the body to build; extra food gives it the material. Add food gradually, with protein at each meal. If weight is hard to gain or you have lost weight without trying, see a doctor.'},
 lose:{name:'Lose weight',short:'Burn more, keep your muscle.',kind:'mixed',rest:'45 to 90 seconds',
  how:'Most weight loss comes from eating somewhat less than you use. Cardio adds to it, and lifting helps you keep muscle while you lose. A doctor or dietitian can set a safe target for you.'},
 tone:{name:'Get toned',short:'Firmer, more defined, fitter.',kind:'mixed',rest:'45 to 90 seconds',
  how:'A toned look comes from building muscle and, for many people, carrying a little less fat. No exercise removes fat from one spot, so this trains the whole body.'},
 general:{name:'General fitness',short:'Strong, healthy and able.',kind:'mixed',rest:'1 to 2 minutes',
  how:'Guidelines ask for at least 150 minutes of moderate cardio a week and strength work on two or more days. Regular beats perfect.'},
 endurance:{name:'Stamina and endurance',short:'Last longer without tiring.',kind:'mixed',rest:'30 to 60 seconds',
  how:'Higher reps, short rests and regular cardio. Build the minutes up gradually, about a little more each week.'}};

/* Layouts: [name, what it is, day types in order]. Listed with the best first for each number of days. */
const L=(name,about,days)=>({name,about,days:days.split(' ')});
const LAYOUTS={
 2:[L('Full body','Everything, twice.','full full'),L('Upper and lower','One day up top, one day legs.','upper lower'),L('Front and back','Pushing muscles one day, pulling the next.','anterior posterior')],
 3:[L('Full body','Every muscle, three times.','full full full'),L('Upper, lower, full','Two focused days and one of everything.','upper lower full'),L('Push, pull, legs','One long look at each group. Each muscle once a week.','push pull legs')],
 4:[L('Upper and lower','Each half twice.','upper lower upper lower'),L('Back-bi, chest-shoulder-tri, legs, full','Muscles that work together, plus a full-body day.','back_bi chest_sh_tri legs full'),L('Torso and limbs','Trunk days and arm-and-leg days.','torso limbs torso limbs')],
 5:[L('Push, pull, legs, upper, lower','Five days with a second pass at everything.','push pull legs upper lower'),L('Upper, lower and full','Halves twice, then everything once.','upper lower upper lower full'),L('One muscle a day','The classic bodybuilding week. Each muscle once.','chest back legs shoulders arms')],
 6:[L('Push, pull, legs, twice','Each group on two days.','push pull legs push pull legs'),L('Back-bi, chest-shoulder-tri, legs, twice','Muscles that work together, twice over.','back_bi chest_sh_tri legs back_bi chest_sh_tri legs'),L('Arnold','Chest with back, shoulders with arms, then legs. Very high volume.','chest_back sh_arms legs chest_back sh_arms legs')]};
// Used when bodyweight training can't fill a single-muscle day.
const SPARE={5:[L('Full body and halves','Everything, then upper and lower, then everything again.','full upper lower full full')],6:[L('Upper, lower and full','Halves and whole-body days, twice over.','full upper lower full upper lower'),L('Front and back','Pushing muscles one day, pulling the next.','anterior posterior anterior posterior anterior posterior')]};
const THIN=['chest','back','shoulders','arms','sh_arms'];
const BODYBUILD={3:[2,1,0],4:[1,0,2],5:[2,0,1],6:[2,0,1]};
// Which weekdays to train, leaving rest in between.
const SPOTS={2:[0,3],3:[0,2,4],4:[0,1,3,4],5:[0,1,2,4,5],6:[0,1,2,3,4,5]};
const FINISH={lose:20,tone:15,general:15,endurance:20};

function week(types){const out=Array(7).fill(null).map(()=>({type:'rest',items:[]}));SPOTS[types.length].forEach((day,i)=>out[day]={...types[i],items:[]});return out}

/* Three routines for these answers. */
function routines(p){const n=p.days,info=GOAL_INFO[p.goal],long=Math.min(45,p.mins);
 const finish=Math.min(FINISH[p.goal]||0,p.mins===30?10:30);
 let list;
 if(info.kind==='lift'){let layouts=LAYOUTS[n];if(p.goal==='bodybuild'&&BODYBUILD[n])layouts=BODYBUILD[n].map(i=>LAYOUTS[n][i]);
  if(p.equip==='body')layouts=[...layouts.filter(l=>!l.days.some(d=>THIN.includes(d))),...(SPARE[n]||[])].slice(0,3);
  list=layouts.map(l=>({name:l.name,about:l.about,days:week(l.days.map(type=>({type})))}))}
 else{const withFinish=(l,title,about)=>({name:title,about,days:week(l.days.map(type=>({type,cardio:finish})))});
  const first=LAYOUTS[n][0],second=LAYOUTS[n][1];
  list=[withFinish(first,`Lift, then cardio: ${first.name.toLowerCase()}`,`${n} days of lifting, each ending with ${finish} minutes of cardio.`)];
  if(n>2){const k=Math.max(2,Math.floor(n/2)),lifts=LAYOUTS[k][0].days,cardio=n-k,types=[];
   // Alternate lifting and cardio.
   for(let i=0,a=0,b=0;i<n;i++){if((i%2===0&&a<k)||b>=cardio)types.push({type:lifts[a++]});else{types.push({type:'cardio',cardio:long});b++}}
   list.push({name:'Lifting days and cardio days',about:`${k} days of lifting and ${cardio} of cardio, taking turns.`,days:week(types)})}
  else list.push(withFinish(LAYOUTS[2][2],`Lift, then cardio: front and back`,LAYOUTS[2][2].about));
  list.push(withFinish(second,`Lift, then cardio: ${second.name.toLowerCase()}`,second.about))}
 return list.map((r,i)=>({...r,plan:makeRoutine(p,r,i)}))}

const MAJOR={Chest:['chest'],Back:['lats','middle back'],Legs:['quadriceps','hamstrings','glutes'],Shoulders:['shoulders']};
/* For each big muscle group: planned sets a week (by main muscle) and days it is trained. */
function tally(plan){return Object.fromEntries(Object.entries(MAJOR).map(([group,muscles])=>{let sets=0,days=0;
 for(const d of plan.days){const hit=d.items.filter(x=>muscles.includes(byId[x.id].muscles[0]));if(hit.length)days++;sets+=hit.reduce((s,x)=>s+x.sets,0)}
 return[group,{sets,days}]}))}
const cardioMinutes=plan=>plan.days.reduce((s,d)=>s+d.items.filter(x=>byId[x.id].category==='cardio').reduce((a,x)=>a+x.reps,0),0);

/* Muscle goals: add sets, up to 5 an exercise, until each big group reaches 10 where the exercises allow. */
function topUp(plan){const p=plan.profile;if(!['muscle','gain','bodybuild'].includes(plan.goal)||p.age!=='adult'||p.exp==='new')return;
 for(const muscles of Object.values(MAJOR)){const mine=plan.days.flatMap(d=>d.items).filter(x=>muscles.includes(byId[x.id].muscles[0])&&x.unit==='reps');
  let sets=mine.reduce((s,x)=>s+x.sets,0);
  for(let pass=0;pass<2&&sets<10;pass++)for(const x of mine){if(sets>=10)break;if(x.sets<5){x.sets++;sets++}}}}
function makeRoutine(p,r,variant){const plan={split:-1,name:`${GOAL_INFO[p.goal].name}: ${r.name}`,mode:'week',equip:p.equip,goal:p.goal,profile:{age:p.age,exp:p.exp,mins:p.mins},start:today(),days:r.days.map(d=>({...d,items:[]}))};
 plan.days=refill(plan,p.shuffle||0);topUp(plan);return plan}

/* ---------- page ---------- */
const answers={goal:'muscle',days:3,exp:'new',equip:'gym',mins:45,age:'adult',...store.get('fg.profile',{})};
let options=[],picked=0;
const note=t=>{$('note').textContent=t};

function goals(){const teen=$('age').value==='teen';
 if(teen&&WEIGHT_GOALS.includes(answers.goal))answers.goal='general';
 $('goals').replaceChildren(...Object.entries(GOAL_INFO).filter(([k])=>!(teen&&WEIGHT_GOALS.includes(k))).map(([k,g])=>
  el('label',{class:'plate'},el('input',{type:'radio',name:'goal',value:k,checked:k===answers.goal,onchange:()=>{answers.goal=k;stale()}}),el('b',{},g.name),el('span',{},g.short))));
 $('teen').hidden=!teen;
 for(const o of $('days').options)o.disabled=teen&&o.value==='6';
 if(teen&&$('days').value==='6')$('days').value='5'}
function read(){answers.age=$('age').value;answers.days=+$('days').value;answers.exp=$('exp').value;answers.equip=$('equip').value;answers.mins=+$('mins').value}
function stale(){if(!$('results').hidden)build()}
function build(){read();store.set('fg.profile',answers);options=routines(answers);picked=Math.min(picked,options.length-1);$('results').hidden=false;render()}

function strip(plan){return el('span',{class:'strip'},...plan.days.map((d,i)=>el('span',{class:d.type==='rest'?'off':d.type==='cardio'?'run':'lift'},el('i',{},WEEKDAYS[i].slice(0,2)),el('em',{},d.type==='rest'?'Rest':d.type==='cardio'?'Cardio':TYPES[d.type].name))))}
function facts(plan){const t=tally(plan),least=Math.min(...Object.values(t).map(v=>v.days)),c=cardioMinutes(plan);
 return[least>=2?'Big muscles trained twice a week or more':'Some big muscles only once a week',c?`${c} minutes of cardio a week`:'No planned cardio']}

function render(){
 $('options').replaceChildren(...options.map((o,i)=>el('button',{type:'button',class:'option','aria-pressed':String(i===picked),onclick:()=>{picked=i;render()}},
  el('b',{},`Option ${'ABC'[i]}: ${o.name}`),i===0?el('small',{},'Suggested'):null,el('span',{},o.about),strip(o.plan),...facts(o.plan).map(f=>el('span',{class:'fact'},f)))));
 const o=options[picked],plan=o.plan,info=GOAL_INFO[answers.goal];
 $('why').textContent=info.how;
 $('rules').replaceChildren(...[
  el('li',{},`Rest between sets: ${info.rest}.`),
  el('li',{},'Choose a weight you can move with good form and still have 1 to 3 reps left.'),
  el('li',{},'When every set reaches the planned reps cleanly, add a little weight next time.'),
  answers.age==='teen'?el('li',{},'Learn each lift with a qualified adult or coach before adding weight, and don\'t test one-rep maxes.'):null,
  answers.age==='older'?el('li',{},'Add balance practice on two or three days, such as standing on one leg beside something sturdy.'):null,
  answers.exp==='new'&&answers.days>4?el('li',{},'Five or more days is a lot to start with. Two to four is plenty for the first months.'):null].filter(Boolean));
 const t=tally(plan),c=cardioMinutes(plan);
 $('numbers').replaceChildren(...Object.entries(t).map(([g,v])=>el('div',{},el('b',{},String(v.sets)),el('span',{},`${g.toLowerCase()} sets a week`))),el('div',{},el('b',{},String(c)),el('span',{},'cardio minutes a week')));
 $('walk').textContent=c<150?'For general health, aim for at least 150 minutes of moderate activity a week. Brisk walks on other days count.':'';
 $('week').replaceChildren(...plan.days.map((d,i)=>d.type==='rest'?null:el('section',{class:'day'},el('h3',{},`${WEEKDAYS[i]}: ${TYPES[d.type].name}`),
  el('ul',{},...d.items.map((x,n)=>{const e=byId[x.id];return el('li',{},el('b',{},e.name),el('span',{},x.unit==='reps'?`${x.sets} sets of ${x.reps}`:x.unit==='sec'?`${x.sets} holds of ${x.reps} seconds`:`${x.reps} minutes`),
   el('span',{class:'acts'},el('button',{type:'button',class:'mini','aria-label':'Watch '+e.name,onclick:()=>watch(e)},'Watch'),el('button',{type:'button',class:'mini','aria-label':'Swap '+e.name,onclick:()=>swap(d,n)},'Swap'),
    el('button',{type:'button',class:'mini','aria-label':`I don't like ${e.name}`,onclick:()=>dislike(e)},'Don\'t like it')))})))).filter(Boolean));
 excluded()}

function excluded(){const no=[...avoided()].filter(id=>byId[id]);
 $('excluded').replaceChildren(...(no.length?[el('h3',{},'Exercises you have ruled out'),el('p',{},'These stay out of every routine until you allow them again.'),el('div',{class:'row'},...no.map(id=>el('button',{type:'button',class:'mini','aria-label':'Allow '+byId[id].name+' again',onclick:()=>{store.set('fg.avoid',no.filter(x=>x!==id));note(byId[id].name+' is allowed again.');build()}},byId[id].name+': allow again')))]:[]))}

function watch(e){$('dlg').replaceChildren(el('h3',{},e.name),demo(e),el('ol',{},...e.steps.map(s=>el('li',{},s))),barbell('Close',()=>$('dlg').close()));$('dlg').showModal()}

/* Replace the same exercise everywhere it appears in this routine. */
function replaceEverywhere(plan,from,to){for(const d of plan.days)d.items=d.items.map(x=>x.id===from&&!d.items.some(y=>y.id===to.id)?{...newItem(to,plan.goal,plan.profile),sets:x.sets,...(to.category==='cardio'?{sets:1,reps:x.reps}:{})}:x)}
/* Exercises that train the same thing, familiar ones first. */
function alternatives(e,day,plan){const no=avoided(),common=Object.values(POOL).flat(),slot=Object.entries(POOL).filter(([,ids])=>ids.includes(e.id)).flatMap(([,ids])=>ids);
 const rank=x=>slot.includes(x.id)?0:common.includes(x.id)?1:Figures.has(x.id)?2:3;
 return EX.filter(x=>x.id!==e.id&&!no.has(x.id)&&usable(x,plan.equip)&&x.category===e.category&&(e.category==='cardio'||x.muscles[0]===e.muscles[0])&&!(plan.profile.age==='teen'&&x.level==='expert')&&!day.items.some(y=>y.id===x.id)).sort((a,b)=>rank(a)-rank(b))}
function swap(day,n){const plan=options[picked].plan,e=byId[day.items[n].id];
 const q=el('input',{type:'search',placeholder:'Search these','aria-label':'Search alternatives'}),list=el('div',{class:'alts'});
 const choose=x=>{replaceEverywhere(plan,e.id,x);$('dlg').close();note(`Swapped ${e.name} for ${x.name}.`);render()};
 const run=()=>{const hits=Search.find(q.value,alternatives(e,day,plan));
  list.replaceChildren(...hits.slice(0,25).map(x=>el('div',{},el('button',{type:'button',class:'mini pick',onclick:()=>choose(x)},x.name),el('button',{type:'button',class:'mini','aria-label':'Watch '+x.name,onclick:()=>watch(x)},'Watch'))),el('p',{},hits.length>25?`${hits.length-25} more. Type to narrow the list.`:hits.length?'':'Nothing else matches with your equipment.'))};
 q.oninput=run;$('dlg').replaceChildren(el('h3',{},'Swap '+e.name),el('p',{},'These work the same main muscle.'),el('div',{class:'row'},q,barbell('Close',()=>$('dlg').close())),list);run();$('dlg').showModal()}
function dislike(e){const no=[...avoided(),e.id];if(!store.set('fg.avoid',no)){note('This browser would not save that. Use Swap instead.');return}
 // Change only this exercise, so other swaps you made stay.
 let used='';for(const o of options)for(const day of o.plan.days){const n=day.items.findIndex(x=>x.id===e.id);if(n<0)continue;
  const next=alternatives(e,day,o.plan)[0];if(next){used=next.name;day.items[n]={...newItem(next,o.plan.goal,o.plan.profile),sets:day.items[n].sets,...(next.category==='cardio'?{sets:1,reps:day.items[n].reps}:{})}}else day.items.splice(n,1)}
 note(used?`${e.name} is out. ${used} is in its place.`:`${e.name} is out.`);render()}

function use(){const plan=structuredClone(options[picked].plan),old=store.get('fg.current');
 if(validPlan(old)){const all=store.get('fg.plans',{});all['Before my new plan']=old;store.set('fg.plans',all)}
 if(!savePlan(plan)){note('This browser would not save the routine.');return}
 $('done').replaceChildren(el('p',{},`${plan.name} is now your routine.`),el('div',{class:'row'},el('a',{class:'bb',href:'splits.html'},el('span',{},'See the calendar')),el('a',{class:'bb',href:'warmup.html'},el('span',{},'Warm up for today'))));
 $('done').scrollIntoView({block:'nearest'})}
function ownRoutine(){const old=store.get('fg.current');if(validPlan(old)){const all=store.get('fg.plans',{});all['Before my new plan']=old;store.set('fg.plans',all)}
 read();store.set('fg.profile',answers);const blank=makePlan(SPLITS.length-1,'week',answers.equip,answers.goal,{age:answers.age,exp:answers.exp,mins:answers.mins});
 if(savePlan(blank))location.href='splits.html';else note('This browser would not save it.')}

for(const k of['age','days','exp','equip','mins'])$(k).value=String(answers[k]);
for(const k of['days','exp','equip','mins'])$(k).onchange=stale;
$('age').onchange=()=>{answers.age=$('age').value;goals();stale()};
goals();
$('actions').append(barbell('Show my routines',()=>{build();$('results').scrollIntoView()}),barbell('I\'ll build my own',ownRoutine));
$('again').append(barbell('Different exercises',()=>{answers.shuffle=(answers.shuffle||0)+1;build();note('New picks. Your ruled-out exercises stay out.')}));
$('usebar').append(barbell('Use this routine',use));
