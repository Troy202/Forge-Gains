// My plan: a few questions, three routines to choose from, then swap whatever you don't like.
const GOAL_INFO={
 muscle:{name:'Build muscle',short:'Add size with steady, hard sets.',kind:'lift',
  how:'Work each big muscle at least twice a week and build toward 10 or more sets for it. Finish sets with 1 to 3 good reps left in you. Eat enough, including protein, and sleep well.'},
 strength:{name:'Get stronger',short:'Lift heavier on the main lifts.',kind:'lift',
  how:'Do the big lift first while you are fresh. Once your form is solid, the weight should be heavy enough that only a few reps are left after each set.'},
 bodybuild:{name:'Bodybuilder style',short:'More sets, more angles, shaped muscle by muscle.',kind:'lift',
  how:'This is high-volume training with extra isolation work. It suits people with several months of steady lifting behind them. Add sets gradually and back off if you stop recovering.'},
 gain:{name:'Gain weight',short:'Put on weight, mostly as muscle.',kind:'lift',
  how:'Lifting tells the body to build; extra food gives it the material. Add food gradually, with protein at each meal. If weight is hard to gain or you have lost weight without trying, see a doctor.'},
 lose:{name:'Lose weight',short:'Burn more, keep your muscle.',kind:'mixed',
  how:'Most weight loss comes from eating somewhat less than you use. Cardio adds to it, and lifting helps you keep muscle while you lose. A doctor or dietitian can set a safe target for you.'},
 tone:{name:'Get toned',short:'Firmer, more defined, fitter.',kind:'mixed',
  how:'A toned look comes from building muscle and, for many people, carrying a little less fat. No exercise removes fat from one spot, so this trains the whole body.'},
 general:{name:'General fitness',short:'Strong, healthy and able.',kind:'mixed',
  how:'Guidelines ask for at least 150 minutes of moderate cardio a week and strength work on two or more days. Regular beats perfect.'},
 endurance:{name:'Stamina and endurance',short:'Last longer without tiring.',kind:'mixed',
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

/* Splits someone can ask for by name (positions in SPLITS; the blank week is left out). */
const CHOICES=SPLITS.slice(0,-1).map((x,i)=>i);
const cycleOf=i=>SPLITS[i].cycle.filter(t=>t!=='rest');
const daysNeeded=i=>Math.max(2,new Set(cycleOf(i)).size);

/* Three routines for these answers. */
function routines(p){const n=p.days,info=GOAL_INFO[p.goal],mixed=info.kind==='mixed',long=Math.min(45,p.mins);
 const finish=mixed?Math.min(FINISH[p.goal],p.mins===30?10:30):0;
 const lifting=types=>week(types.map(type=>({type,cardio:finish})));
 // k lifting days and the rest cardio, taking turns.
 const turns=(lifts,k)=>{const types=[];for(let i=0,a=0,b=0;i<n;i++){if((i%2===0&&a<k)||b>=n-k)types.push({type:lifts[a++%lifts.length]});else{types.push({type:'cardio',cardio:long});b++}}return week(types)};
 const tail=finish?` Each ends with ${finish} minutes of cardio.`:'';
 let list;
 if(p.split!=='auto'){const s=+p.split,cycle=cycleOf(s),days=Math.max(n,daysNeeded(s)),types=Array.from({length:days},(_,i)=>cycle[i%cycle.length]),name=SPLITS[s].name;
  list=[{name:`${name}, classic picks`,about:`The everyday lifts for this split.${tail}`,days:lifting(types),shift:0},
   {name:`${name}, different picks`,about:`Same split with other exercises.${tail}`,days:lifting(types),shift:2}];
  const need=new Set(cycle).size;
  if(mixed&&n>need)list.push({name:`${name} with cardio days`,about:`${need} lifting days and ${n-need} for cardio.`,days:turns(cycle,need),shift:0});
  else if(!mixed&&p.age==='adult'&&p.exp!=='new')list.push({name:`${name}, extra sets`,about:'One more set on the first two lifts of each day.',days:lifting(types),shift:0,extra:true});
  else list.push({name:`${name}, another mix`,about:`A third set of exercises.${tail}`,days:lifting(types),shift:4})}
 else if(!mixed){let layouts=LAYOUTS[n];if(p.goal==='bodybuild'&&BODYBUILD[n])layouts=BODYBUILD[n].map(i=>LAYOUTS[n][i]);
  if(p.equip==='body')layouts=[...layouts.filter(l=>!l.days.some(d=>THIN.includes(d))),...(SPARE[n]||[])].slice(0,3);
  list=layouts.map(l=>({name:l.name,about:l.about,days:lifting(l.days)}))}
 else{const first=LAYOUTS[n][0],second=LAYOUTS[n][1],named=l=>({name:`Lift, then cardio: ${l.name.toLowerCase()}`,about:`${l.about}${tail}`,days:lifting(l.days)});
  list=[named(first)];
  if(n>2){const k=Math.max(2,Math.floor(n/2));list.push({name:'Lifting days and cardio days',about:`${k} days of lifting and ${n-k} of cardio, taking turns.`,days:turns(LAYOUTS[k][0].days,k)})}
  else list.push(named(LAYOUTS[2][2]));
  list.push(named(second))}
 return list.map((r,i)=>({...r,plan:makeRoutine(p,r,i)}))}

const MAJOR={Chest:['chest'],Back:['lats','middle back'],Legs:['quadriceps','hamstrings','glutes'],Shoulders:['shoulders']};
/* For each big muscle group: planned sets a week (by main muscle) and days it is trained. */
function tally(plan){return Object.fromEntries(Object.entries(MAJOR).map(([group,muscles])=>{let sets=0,days=0;
 for(const d of plan.days){const hit=d.items.filter(x=>muscles.includes(byId[x.id].muscles[0]));if(hit.length)days++;sets+=hit.reduce((s,x)=>s+x.sets,0)}
 return[group,{sets,days}]}))}
const cardioMinutes=plan=>plan.days.reduce((s,d)=>s+d.items.filter(x=>byId[x.id].category==='cardio').reduce((a,x)=>a+x.reps,0),0);

/* Muscle goals: add sets, up to 5 an exercise, until each big group reaches 10 where the exercises allow. */
function topUp(plan){const p=plan.profile;if(!['muscle','gain','bodybuild'].includes(plan.goal)||p.age!=='adult'||p.exp==='new')return;
 const room=x=>{const d=plan.days.find(d=>d.items.includes(x));return minutesFor(d.items,p.rest)+(40+p.rest)/60<=p.mins+5};
 for(const muscles of Object.values(MAJOR)){const mine=plan.days.flatMap(d=>d.items).filter(x=>muscles.includes(byId[x.id].muscles[0])&&x.unit==='reps');
  let sets=mine.reduce((s,x)=>s+x.sets,0);
  for(let pass=0;pass<2&&sets<10;pass++)for(const x of mine){if(sets>=10)break;if(x.sets<5&&room(x)){x.sets++;sets++}}}}
function makeRoutine(p,r){const plan={split:-1,name:`${GOAL_INFO[p.goal].name}: ${r.name}`,mode:'week',equip:p.equip,goal:p.goal,
  profile:{age:p.age,exp:p.exp,mins:p.mins,count:p.count,rest:p.rest,injuries:p.injuries},block:{weeks:p.weeks,every:p.every},start:today(),days:r.days.map(d=>({...d,items:[]}))};
 plan.days=refill(plan,(p.shuffle||0)+(r.shift||0));topUp(plan);
 if(r.extra)for(const d of plan.days)d.items.filter(x=>x.unit==='reps').slice(0,2).forEach(x=>x.sets=Math.min(5,x.sets+1));
 return plan}

/* ---------- page ---------- */
const answers={goal:'muscle',split:'auto',days:3,exp:'new',equip:'gym',mins:45,count:0,band:'',under18:'yes',weeks:6,every:2,injuries:[],...store.get('fg.profile',{})};
answers.rest??=REST_DEFAULT[answers.goal];
const ageGroup=(band,under18)=>band==='10'?(under18==='yes'?'teen':'adult'):+band>=60?'older':'adult';
answers.age=ageGroup(answers.band,answers.under18);
let options=[],picked=0,shownWeek=0;
const note=t=>{$('note').textContent=t};

const teen=()=>ageGroup($('band').value,$('under18').value)==='teen';
// Until an age is chosen, goals are kept to the ones that are fine for anyone.
const noAge=()=>!$('band').value;
function goals(){const limited=teen()||noAge();if(limited&&WEIGHT_GOALS.includes(answers.goal))answers.goal='general';
 $('goals').replaceChildren(...Object.entries(GOAL_INFO).filter(([k])=>!(limited&&WEIGHT_GOALS.includes(k))).map(([k,g])=>
  el('label',{class:'plate'},el('input',{type:'radio',name:'goal',value:k,checked:k===answers.goal,onchange:()=>{answers.goal=k;
   // Suggest the rest that suits the goal, unless they have set their own.
   if(!answers.ownRest)$('rest').value=String(REST_DEFAULT[k]);stale()}}),el('b',{},g.name),el('span',{},g.short))));
 $('underrow').hidden=$('band').value!=='10';$('teen').hidden=!teen();$('agehint').hidden=!limited;
 for(const o of $('days').options)o.disabled=teen()&&o.value==='6';
 if(teen()&&$('days').value==='6')$('days').value='5';
 for(const o of $('count').options)o.disabled=teen()&&+o.value>8;
 if(teen()&&+$('count').value>8)$('count').value='8'}
function splits(){$('splits').replaceChildren(...['auto',...CHOICES].map(v=>{const s=v==='auto'?null:SPLITS[v];
 return el('label',{class:'chip'},el('input',{type:'radio',name:'split',value:v,checked:String(v)===String(answers.split),onchange:()=>{answers.split=String(v);
  if(s&&+$('days').value<daysNeeded(v))$('days').value=String(daysNeeded(v));stale()}}),el('span',{},s?s.name:'Suggest one for me'))}))
 ;aboutSplit()}
function aboutSplit(){const v=answers.split;if(v==='auto'){$('splitnote').textContent='We will pick layouts that suit your goal and days.';return}
 const need=daysNeeded(+v),days=+$('days').value;
 $('splitnote').textContent=`${SPLITS[+v].about} It needs at least ${need} days a week.`+(cycleOf(+v).length>1&&days%cycleOf(+v).length?' With your number of days, some parts get one more turn than others.':'')}
function read(){answers.band=$('band').value;answers.under18=$('under18').value;answers.age=ageGroup(answers.band,answers.under18);
 if(answers.split!=='auto'&&+$('days').value<daysNeeded(+answers.split))$('days').value=String(daysNeeded(+answers.split));
 for(const k of['days','mins','count','rest','weeks','every'])answers[k]=+$(k).value;answers.exp=$('exp').value;answers.equip=$('equip').value;
 answers.injuries=[...document.querySelectorAll('#injuries input:checked')].map(i=>i.value)}
function stale(){aboutSplit();if(!$('results').hidden)build()}
function build(){if(noAge()){$('agemsg').textContent='Choose your age first.';$('band').focus();return}$('agemsg').textContent='';read();aboutSplit();store.set('fg.profile',answers);options=routines(answers);picked=Math.min(picked,options.length-1);shownWeek=0;$('results').hidden=false;$('done').replaceChildren();render()}

function strip(plan){return el('span',{class:'strip'},...plan.days.map((d,i)=>el('span',{class:d.type==='rest'?'off':d.type==='cardio'?'run':'lift'},el('i',{},WEEKDAYS[i].slice(0,2)),el('em',{},d.type==='rest'?'Rest':d.type==='cardio'?'Cardio':TYPES[d.type].name))))}
function facts(plan){const t=tally(plan),least=Math.min(...Object.values(t).map(v=>v.days)),c=cardioMinutes(plan);
 return[least>=2?'Big muscles trained twice a week or more':'Some big muscles only once a week',c?`${c} minutes of cardio a week`:'No planned cardio']}

function render(){
 $('options').replaceChildren(...options.map((o,i)=>el('button',{type:'button',class:'option','aria-pressed':String(i===picked),onclick:()=>{picked=i;render()}},
  el('b',{},`Option ${'ABC'[i]}: ${o.name}`),i===0?el('small',{},'Suggested'):null,el('span',{},o.about),strip(o.plan),...facts(o.plan).map(f=>el('span',{class:'fact'},f)))));
 const o=options[picked],plan=o.plan,info=GOAL_INFO[answers.goal];
 $('why').textContent=info.how;
 $('rules').replaceChildren(...[
  el('li',{},`Rest between sets: ${clock(answers.rest)}. The log page times it for you.`),
  el('li',{},answers.every?`Exercises after the first one each day change every ${answers.every===1?'week':'two weeks'}.`:'Exercises stay the same through the block, so you can push each one.'),
  el('li',{},`Week ${answers.weeks} is an easier one with fewer sets. Then the next phase starts${GOAL_INFO[answers.goal].kind==='lift'?', a little heavier with fewer reps':', with a little more cardio'}.`),
  el('li',{},'Choose a weight you can move with good form and still have 1 to 3 reps left.'),
  el('li',{},'When every set reaches the planned reps cleanly, add a little weight next time.'),
  answers.age==='teen'?el('li',{},'Learn each lift with a qualified adult or coach before adding weight, and don\'t test one-rep maxes.'):null,
  answers.age==='older'?el('li',{},'Add balance practice on two or three days, such as standing on one leg beside something sturdy.'):null,
  answers.exp==='new'&&answers.days>4?el('li',{},'Five or more days is a lot to start with. Two to four is plenty for the first months.'):null].filter(Boolean));
 const t=tally(plan),c=cardioMinutes(plan);
 $('numbers').replaceChildren(...Object.entries(t).map(([g,v])=>el('div',{},el('b',{},String(v.sets)),el('span',{},`${g.toLowerCase()} sets a week`))),el('div',{},el('b',{},String(c)),el('span',{},'cardio minutes a week')));
 $('walk').textContent=c<150?'For general health, aim for at least 150 minutes of moderate activity a week. Brisk walks on other days count.':'';
 $('weektabs').replaceChildren(...Array.from({length:plan.block.weeks+1},(_,w)=>el('button',{type:'button',class:'mini','aria-pressed':String(w===shownWeek),onclick:()=>{shownWeek=w;render()}},w===plan.block.weeks?`Week ${w+1}: phase 2`:w===plan.block.weeks-1?`Week ${w+1}: easier`:`Week ${w+1}`)));
 $('weeknote').textContent=shownWeek?'A look ahead. Make swaps on week 1 and they carry through.':'';
 $('week').replaceChildren(...plan.days.map((_,i)=>sessionDay(plan,i,shownWeek)).map((d,i)=>d.type==='rest'?null:el('section',{class:'day'},el('h3',{},`${WEEKDAYS[i]}: ${TYPES[d.type].name}`),el('p',{class:'est'},`${lifts(d)?`${lifts(d)} exercise${lifts(d)>1?'s':''}${d.items.length>lifts(d)?' and cardio':''}, about`:'About'} ${minutesFor(d.items,answers.rest)} minutes`),
  minutesFor(d.items,answers.rest)>answers.mins+5?el('p',{class:'est'},`That is longer than the ${answers.mins} minutes you set. Take an exercise out or shorten your rest.`):null,
  answers.count&&!d.edited&&d.type!=='cardio'&&lifts(d)<answers.count?el('p',{class:'est'},`Only ${lifts(d)} suit this day for your age, experience, equipment and limits. You can add others yourself.`):null,d.items.some(x=>x.spare)?el('p',{class:'est'},'Few moves fit this day with your equipment and limits, so core work fills the gap. Another split or more equipment would give you more.'):null,
  el('ul',{},...d.items.map((x,n)=>{const e=byId[x.id];return el('li',{},el('b',{},e.name,' ',tierTag(e)),el('span',{},x.unit==='reps'?`${x.sets} sets of ${x.reps}`:x.unit==='sec'?`${x.sets} holds of ${x.reps} seconds`:`${x.reps} minutes`),
   el('span',{class:'acts'},el('button',{type:'button',class:'mini','aria-label':'Watch '+e.name,onclick:()=>watch(e)},'Watch'),shownWeek?null:el('button',{type:'button',class:'mini','aria-label':'Swap '+e.name,onclick:()=>swap(plan.days[i],n)},'Swap'),
    shownWeek?null:el('button',{type:'button',class:'mini','aria-label':`I don't like ${e.name}`,onclick:()=>dislike(e)},'Don\'t like it'),shownWeek||d.items.length<2?null:el('button',{type:'button',class:'mini','aria-label':'Remove '+e.name+' from this day',onclick:()=>removeOne(plan.days[i],n)},'Remove')))})),
  shownWeek||d.type==='cardio'||lifts(d)>=12?null:el('button',{type:'button',class:'mini','aria-label':`Add an exercise to ${WEEKDAYS[i]}`,onclick:()=>addOne(plan.days[i])},'Add an exercise'))).filter(Boolean));
 excluded()}

function excluded(){const no=[...avoided()].filter(id=>byId[id]);
 $('excluded').replaceChildren(...(no.length?[el('h3',{},'Exercises you have ruled out'),el('p',{},'These stay out of every routine until you allow them again.'),el('div',{class:'row'},...no.map(id=>el('button',{type:'button',class:'mini','aria-label':'Allow '+byId[id].name+' again',onclick:()=>{store.set('fg.avoid',no.filter(x=>x!==id));note(byId[id].name+' is allowed again.');build()}},byId[id].name+': allow again')))]:[]))}

function watch(e){$('dlg').replaceChildren(el('h3',{},e.name),demo(e),el('ol',{},...e.steps.map(s=>el('li',{},s))),barbell('Close',()=>$('dlg').close()));$('dlg').showModal()}

/* Replace the same exercise everywhere it appears in this routine. */
function replaceEverywhere(plan,from,to){for(const d of plan.days)d.items=d.items.map(x=>x.id===from&&!d.items.some(y=>y.id===to.id)?{...newItem(to,plan.goal,plan.profile),sets:x.sets,...(to.category==='cardio'?{sets:1,reps:x.reps}:{})}:x)}
/* Exercises that train the same thing, familiar ones first. */
function alternatives(e,day,plan){const no=avoided(),common=Object.values(POOL).flat(),slot=Object.entries(POOL).filter(([,ids])=>ids.includes(e.id)).flatMap(([,ids])=>ids);
 const rank=x=>slot.includes(x.id)?0:common.includes(x.id)?1:Figures.has(x.id)?2:3;
 return EX.filter(x=>x.id!==e.id&&!no.has(x.id)&&!hurts(x,plan.profile)&&usable(x,plan.equip)&&x.category===e.category&&(e.category==='cardio'||x.muscles[0]===e.muscles[0])&&!(plan.profile.age==='teen'&&x.level==='expert')&&!day.items.some(y=>y.id===x.id)).sort((a,b)=>rank(a)-rank(b))}
/* A searchable list of exercises to choose one from. */
function pick(title,intro,choices,choose){
 const q=el('input',{type:'search',placeholder:'Search these','aria-label':'Search these exercises'}),list=el('div',{class:'alts'});
 const run=()=>{const hits=Search.find(q.value,choices);
  list.replaceChildren(...hits.slice(0,25).map(x=>el('div',{},el('button',{type:'button',class:'mini pick',onclick:()=>{$('dlg').close();choose(x)}},x.name),el('button',{type:'button',class:'mini','aria-label':'Watch '+x.name,onclick:()=>watch(x)},'Watch'))),el('p',{},hits.length>25?`${hits.length-25} more. Type to narrow the list.`:hits.length?'':'Nothing else matches with your equipment.'))};
 q.oninput=run;$('dlg').replaceChildren(el('h3',{},title),el('p',{},intro),el('div',{class:'row'},q,barbell('Close',()=>$('dlg').close())),list);run();$('dlg').showModal()}
function swap(day,n){const plan=options[picked].plan,e=byId[day.items[n].id];
 pick('Swap '+e.name,'These work the same main muscle.',alternatives(e,day,plan),x=>{replaceEverywhere(plan,e.id,x);note(`Swapped ${e.name} for ${x.name}.`);render()})}

const lifts=d=>d.items.filter(x=>x.unit!=='min').length;
/* Exercises that suit this kind of day, familiar ones first. */
function fits(day,plan){const no=avoided(),slots=TYPES[day.type].slots.filter(s=>s!=='cardio'),pool=new Set(slots.flatMap(s=>POOL[s]));
 const muscles=new Set(slots.map(s=>byId[POOL[s][0]].muscles[0]));if(muscles.has('hamstrings'))muscles.add('glutes');
 // Each muscle's main lift comes first, then its second choice, and so on.
 const rank=x=>pool.has(x.id)?Math.min(...slots.map(s=>POOL[s].indexOf(x.id)).filter(i=>i>=0)):Figures.has(x.id)?100:101;
 return EX.filter(x=>(pool.has(x.id)||x.category==='strength'&&muscles.has(x.muscles[0]))&&!no.has(x.id)&&!hurts(x,plan.profile)&&usable(x,plan.equip)&&!(plan.profile.age==='teen'&&x.level==='expert')&&!day.items.some(y=>y.id===x.id)).sort((a,b)=>rank(a)-rank(b))}
function addOne(day){const plan=options[picked].plan;
 pick(`Add to ${TYPES[day.type].name.toLowerCase()} day`,'These suit the muscles worked that day.',fits(day,plan),x=>{const at=day.items.findIndex(y=>y.unit==='min');
  day.items.splice(at<0?day.items.length:at,0,newItem(x,plan.goal,plan.profile));day.edited=true;note(`Added ${x.name}.`);render()})}
function removeOne(day,n){const[x]=day.items.splice(n,1);day.edited=true;note(`Removed ${byId[x.id].name} from that day.`);render()}
function dislike(e){const no=[...avoided(),e.id];if(!store.set('fg.avoid',no)){note('This browser would not save that. Use Swap instead.');return}
 // Change only this exercise, so other swaps you made stay.
 let used='';for(const o of options)for(const day of o.plan.days){const n=day.items.findIndex(x=>x.id===e.id);if(n<0)continue;
  const next=alternatives(e,day,o.plan)[0];if(next){used=next.name;day.items[n]={...newItem(next,o.plan.goal,o.plan.profile),sets:day.items[n].sets,...(next.category==='cardio'?{sets:1,reps:day.items[n].reps}:{})}}else day.items.splice(n,1)}
 note(used?`${e.name} is out. ${used} is in its place.`:`${e.name} is out.`);render()}

function use(){const plan=structuredClone(options[picked].plan),old=store.get('fg.current');
 if(validPlan(old)){const all=store.get('fg.plans',{});all['Before my new plan']=old;store.set('fg.plans',all)}
 if(!savePlan(plan)){note('This browser would not save the routine.');return}
 $('done').replaceChildren(el('p',{},`${plan.name} is now your routine.`),el('div',{class:'row'},el('a',{class:'bb',href:'log.html'},el('span',{},'Log today\'s workout')),el('a',{class:'bb',href:'splits.html'},el('span',{},'See the calendar')),el('a',{class:'bb',href:'warmup.html'},el('span',{},'Warm up for today'))));
 $('done').scrollIntoView({block:'nearest'})}
function ownRoutine(){if(noAge()){$('agemsg').textContent='Choose your age first.';$('band').focus();return}const old=store.get('fg.current');if(validPlan(old)){const all=store.get('fg.plans',{});all['Before my new plan']=old;store.set('fg.plans',all)}
 read();store.set('fg.profile',answers);const blank=makePlan(SPLITS.length-1,'week',answers.equip,answers.goal,{age:answers.age,exp:answers.exp,mins:answers.mins,count:answers.count,rest:answers.rest,injuries:answers.injuries});
 if(savePlan(blank))location.href='splits.html';else note('This browser would not save it.')}

for(let v=30;v<=120;v+=15)$('mins').append(el('option',{value:v},`${v} minutes`));
for(let v=3;v<=10;v++)$('count').append(el('option',{value:v},`${v} exercises`));
for(let v=30;v<=300;v+=30)$('rest').append(el('option',{value:v},clock(v)));
for(const[k,[label]]of Object.entries(INJURIES))$('injuries').append(el('label',{class:'chip'},el('input',{type:'checkbox',value:k,checked:answers.injuries.includes(k),onchange:stale}),el('span',{},label)));
for(const k of['band','under18','days','exp','equip','mins','count','rest','weeks','every'])$(k).value=String(answers[k]);
for(const k of['days','exp','equip','mins','count','weeks','every'])$(k).onchange=stale;
$('rest').onchange=()=>{answers.ownRest=true;stale()};
$('band').onchange=$('under18').onchange=()=>{goals();stale()};
goals();splits();
$('actions').append(barbell('Show my routines',()=>{build();$('results').scrollIntoView()}),barbell('I\'ll build my own',ownRoutine));
$('again').append(barbell('Different exercises',()=>{answers.shuffle=(answers.shuffle||0)+1;build();note('New picks. Your ruled-out exercises stay out.')}));
$('usebar').append(barbell('Use this routine',use));
