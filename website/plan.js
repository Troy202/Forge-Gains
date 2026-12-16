// Split builder logic, shared by the split page and the exercise library.
const POOL={
 chest:['Barbell_Bench_Press_-_Medium_Grip','Dumbbell_Bench_Press','Pushups','Barbell_Incline_Bench_Press_-_Medium_Grip','Incline_Dumbbell_Press','Decline_Push-Up','Cable_Crossover','Dumbbell_Flyes','Dips_-_Chest_Version','Push-Up_Wide'],
 shoulders:['Standing_Military_Press','Dumbbell_Shoulder_Press','Handstand_Push-Ups','Side_Lateral_Raise','Arnold_Dumbbell_Press','Front_Dumbbell_Raise','Face_Pull','Seated_Bent-Over_Rear_Delt_Raise','Decline_Push-Up','Push_Up_to_Side_Plank'],
 triceps:['Triceps_Pushdown','Standing_Dumbbell_Triceps_Extension','Bench_Dips','EZ-Bar_Skullcrusher','Close-Grip_Barbell_Bench_Press','Push-Ups_-_Close_Triceps_Position','Dips_-_Triceps_Version'],
 vpull:['Wide-Grip_Lat_Pulldown','Pullups','Bent-Arm_Dumbbell_Pullover','Chin-Up','V-Bar_Pullup'],
 row:['Seated_Cable_Rows','One-Arm_Dumbbell_Row','Inverted_Row','Inverted_Row_with_Straps','Scapular_Pull-Up','Bent_Over_Barbell_Row','Bent_Over_Two-Dumbbell_Row'],
 biceps:['Barbell_Curl','Dumbbell_Bicep_Curl','Chin-Up','Hammer_Curls','Preacher_Curl','Concentration_Curls','Incline_Dumbbell_Curl'],
 quads:['Barbell_Squat','Goblet_Squat','Bodyweight_Squat','Leg_Press','Dumbbell_Lunges','Bodyweight_Walking_Lunge','Leg_Extensions','Dumbbell_Squat'],
 posterior:['Romanian_Deadlift','Stiff-Legged_Dumbbell_Deadlift','Single_Leg_Glute_Bridge','Lying_Leg_Curls','Barbell_Deadlift','Barbell_Hip_Thrust','Butt_Lift_Bridge','Natural_Glute_Ham_Raise'],
 calves:['Standing_Calf_Raises','Standing_Dumbbell_Calf_Raise','Seated_Calf_Raise','Calf_Press_On_The_Leg_Press_Machine'],
 abs:['Plank','Crunches','Dead_Bug','Hanging_Leg_Raise','Russian_Twist','Air_Bike','Reverse_Crunch'],
 cardio:['Bicycling_Stationary','Walking_Treadmill','Elliptical_Trainer','Trail_Running_Walking','Rowing_Stationary','Jogging_Treadmill','Recumbent_Bike','Mountain_Climbers','Jumping_Jacks','Rope_Jumping']};
const T=(name,slots)=>({name,slots});
const TYPES={rest:T('Rest',[]),
 push:T('Push',['chest','shoulders','chest','shoulders','triceps']),pull:T('Pull',['vpull','row','shoulders','biceps','biceps']),legs:T('Legs',['quads','posterior','quads','posterior','calves']),
 back_bi:T('Back and biceps',['vpull','row','row','biceps','biceps']),chest_sh_tri:T('Chest, shoulders and triceps',['chest','chest','shoulders','shoulders','triceps']),
 upper:T('Upper body',['chest','row','shoulders','vpull','biceps','triceps']),lower:T('Lower body',['quads','posterior','quads','calves','abs']),
 full:T('Full body',['quads','chest','row','posterior','shoulders','abs']),abs:T('Abs',['abs','abs','abs','abs']),
 chest_back:T('Chest and back',['chest','vpull','chest','row']),sh_arms:T('Shoulders and arms',['shoulders','shoulders','biceps','triceps','biceps','triceps']),
 chest:T('Chest',['chest','chest','chest','chest']),back:T('Back',['vpull','row','vpull','row']),shoulders:T('Shoulders',['shoulders','shoulders','shoulders','shoulders']),arms:T('Arms',['biceps','triceps','biceps','triceps']),
 anterior:T('Front of body',['quads','chest','shoulders','triceps','abs']),posterior:T('Back of body',['posterior','row','vpull','biceps','calves']),
 torso:T('Torso',['chest','row','shoulders','vpull','abs']),limbs:T('Arms and legs',['quads','posterior','biceps','triceps','calves']),
 cardio:T('Cardio',['cardio']),custom:T('My own day',[])};
const S=(name,week,cycle,about)=>({name,week:week.split(' '),cycle:cycle.split(' '),about});
const R='rest';
const SPLITS=[
 S('Full body','full rest full rest full rest rest','full rest','The whole body each session. A strong start for new lifters.'),
 S('Upper and lower','upper lower rest upper lower rest rest','upper lower rest','Each half gets its own day, about twice a week.'),
 S('Push, pull, legs','push pull legs rest push pull legs','push pull legs rest','Pressing, pulling and legs.'),
 S('Back-bi, chest-shoulder-tri, legs','back_bi chest_sh_tri legs rest back_bi chest_sh_tri legs','back_bi chest_sh_tri legs rest','Muscles that work together train together.'),
 S('Push, pull, legs, upper, lower','push pull legs rest upper lower rest','push pull legs rest upper lower rest','Five days with a second pass at everything.'),
 S('Arnold','chest_back sh_arms legs chest_back sh_arms legs rest','chest_back sh_arms legs rest','Chest with back, shoulders with arms, then legs. High volume.'),
 S('One muscle a day','chest back legs shoulders arms rest rest','chest back shoulders legs arms rest','The classic bodybuilding week.'),
 S('Front and back','anterior posterior rest anterior posterior rest rest','anterior posterior rest','Front-of-body and back-of-body days.'),
 S('Torso and limbs','torso limbs rest torso limbs rest rest','torso limbs rest','Trunk one day, arms and legs the next.'),
 S('Upper, lower, abs','upper lower abs rest upper lower rest','upper lower abs rest','Upper and lower with a short core day.'),
 S('Blank week','rest rest rest rest rest rest rest','custom rest','Start from nothing and build it yourself.')];
const GOALS={general:['General fitness',3,10],muscle:['Build muscle',4,10],strength:['Get stronger',5,5],endurance:['Endurance',3,15],lose:['Lose weight',3,12],gain:['Gain weight',4,8],tone:['Get toned',3,12],bodybuild:['Bodybuilder style',4,10]};
// Weight goals are not offered to anyone under 18.
const WEIGHT_GOALS=['lose','gain'];
const EQUIP={gym:'Full gym',dumbbell:'Dumbbells',body:'Bodyweight'};
const WEEKDAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
// Done with a bar or straps and your own weight.
const BAR=new Set(['Inverted_Row','Inverted_Row_with_Straps','Scapular_Pull-Up']);
const usable=(e,eq)=>!!e&&(eq==='gym'||e.equipment==='body only'||BAR.has(e.id)||(eq==='dumbbell'&&e.equipment==='dumbbell'));
// profile (optional): {age:'teen'|'adult'|'older', exp:'new'|'some'|'experienced', mins}. Set on the My plan page.
const avoided=()=>new Set(store.get('fg.avoid',[]));
// Movements to hold back until someone has some training behind them.
const HARD=new Set(['Handstand_Push-Ups','Natural_Glute_Ham_Raise','Pullups','Chin-Up','V-Bar_Pullup','Dips_-_Chest_Version','Dips_-_Triceps_Version','Decline_Push-Up','Barbell_Deadlift','EZ-Bar_Skullcrusher']);
// Easier to learn, or kinder to the joints, so offered first to new and older lifters.
const EASY=['Leg_Press','Goblet_Squat','Bodyweight_Squat','Dumbbell_Bench_Press','Pushups','Wide-Grip_Lat_Pulldown','Seated_Cable_Rows','One-Arm_Dumbbell_Row','Dumbbell_Shoulder_Press','Side_Lateral_Raise','Romanian_Deadlift','Butt_Lift_Bridge','Dumbbell_Bicep_Curl','Triceps_Pushdown','Dead_Bug','Plank','Inverted_Row'];
const JUMPY=new Set(['Mountain_Climbers','Jumping_Jacks','Rope_Jumping','Jogging_Treadmill']);
// Areas someone wants to go easy on. This narrows choices; it is not medical advice.
const INJURIES={
 knees:['Knees',/Jump|Lunge|Pistol|Step.?Ups?\b|Step-up|Leg Extension|Barbell (Full )?Squat|Hack Squat|Sissy|Mountain Climber|Rope Jumping|Jogging|Running, Treadmill|Stair|Step Mill|Burpee/i],
 shoulders:['Shoulders',/Overhead|Military|Shoulder Press|Arnold|Handstand|Dips|Upright|Behind|Pull-?ups?\b|Chin-?Up|Pullover|Fly|Crossover|Side Plank|Decline Push/i],
 back:['Lower back',/Deadlift|Barbell (Full )?Squat|Bent[ -]Over|Good Morning|Military|Russian Twist|Sit-?Up|Crunch|Hyperextension|Superman|Clean|Snatch|Swing|Air Bike/i],
 wrists:['Wrists',/Push-?ups?\b|Pushup|Handstand|Front.*Squat|Clean|Dips|Barbell Curl|Plank|Mountain Climber|Skullcrusher|Wrist/i]};
const hurts=(e,profile)=>!!profile?.injuries?.some(k=>INJURIES[k]?.[1].test(e.name));
const REST_DEFAULT={strength:180,muscle:90,bodybuild:90,gain:120,general:90,lose:60,tone:60,endurance:60};
const gentle=p=>!!p&&(p.age==='older'||p.exp==='new');
function candidates(slot,equip,profile,goal){const no=avoided();
 let list=POOL[slot].map(id=>byId[id]).filter(e=>usable(e,equip)&&!no.has(e.id)&&!hurts(e,profile));
 if(profile&&(gentle(profile)||profile.age==='teen'||goal==='lose')){
  const safe=list.filter(e=>slot==='cardio'?!JUMPY.has(e.id):!(gentle(profile)&&HARD.has(e.id))&&!/Handstand/.test(e.name));if(safe.length)list=safe;
  // Nobody starts on pull-ups: build the hang and the row first.
  else if(slot==='vpull'||slot==='biceps')list=['Scapular_Pull-Up','Inverted_Row'].map(id=>byId[id]).filter(e=>e&&usable(e,equip)&&!no.has(e.id)&&!hurts(e,profile))}
 // A pullover mostly works the chest, so it shouldn't stand in for the week's back pull.
 if(profile&&slot==='vpull'){const back=list.filter(e=>e.muscles[0]!=='chest');if(back.length)list=back}
 if(gentle(profile)&&slot!=='cardio'){const r=e=>{const i=EASY.indexOf(e.id);return i<0?99:i};list=[...list].sort((a,b)=>r(a)-r(b))}
 return list}
function newItem(e,goal,profile){if(e.category==='cardio')return{id:e.id,sets:1,reps:15,unit:'min'};if(isTimed(e))return{id:e.id,sets:3,reps:30,unit:'sec'};
 let[,sets,reps]=GOALS[goal]||GOALS.general;
 if(profile){if(profile.exp==='new'){sets=Math.max(2,sets-1);if(reps<8)reps=8}
  // Under 18: technique first, no heavy low-rep work. Over 64: moderate loads.
  if(profile.age==='teen'){sets=Math.min(3,sets);reps=Math.max(8,reps)}
  if(profile.age==='older'){sets=Math.min(3,sets);reps=Math.max(10,reps)}}
 return{id:e.id,sets,reps,unit:'reps'}}
const setsFor=(goal,profile)=>newItem({id:'',name:'',category:'strength'},goal,profile).sets;
// How many lifts fit: about 40 seconds a set plus the rest, after 5 minutes to warm up.
function exercisesFor(goal,profile,cardio){if(profile?.count)return profile.count;if(!profile?.mins)return 0;const per=setsFor(goal,profile)*(40+(profile.rest||REST_DEFAULT[goal]||90))/60;
 return Math.min(10,Math.max(3,Math.round((profile.mins-5-cardio)/per)))}
const minutesFor=(items,rest)=>Math.round(5+items.reduce((s,x)=>s+(x.unit==='min'?x.reps:x.sets*(40+rest)/60),0));
// Longer sessions repeat slots; shorter ones drop repeats first, so no muscle disappears.
function sized(slots,n){const out=[...slots];if(!n||!out.length)return out;
 for(let i=0;out.length<n;i++)out.push(slots[i%slots.length]);
 while(out.length>n){let k=out.length-1;while(k>0&&out.indexOf(out[k])===k)k--;out.splice(k||out.length-1,1)}
 return out}
// variant shifts which exercise is picked, so repeated day types differ.
function fill(type,equip,goal,variant=0,profile,cardio=0){const used=new Set();let slots=TYPES[type].slots;
 // Every other full-body day leads with shoulders and a pull-down, so short sessions still cover everything.
 if(profile&&type==='full'&&variant%2)slots=['quads','shoulders','vpull','posterior','chest','abs'];
 if(profile&&type!=='cardio')slots=sized(slots,exercisesFor(goal,profile,cardio));
 const lifts=slots.map(slot=>{let list=candidates(slot,equip,profile,goal);
  if(!list.length){const no=avoided(),like=POOL[slot].map(id=>byId[id]).find(Boolean);list=EX.filter(e=>like&&e.muscles[0]===like.muscles[0]&&e.category===like.category&&e.level==='beginner'&&usable(e,equip)&&!no.has(e.id)&&!hurts(e,profile))}
  // New lifters repeat the familiar first choices instead of rotating far down the list.
  const spread=gentle(profile)&&slot!=='cardio'?Math.min(3,list.length):list.length;
  for(let k=0;k<list.length;k++){const e=list[k<spread?(variant+k)%spread:k];if(!used.has(e.id)){used.add(e.id);return newItem(e,goal,profile)}}return null}).filter(Boolean);
 // A limit can rule out nearly a whole day, so core work fills the gap and the day says so.
 if(lifts.length<3&&slots.length>=3)for(const e of candidates('abs',equip,profile,goal)){if(lifts.length>=3)break;if(!used.has(e.id)){used.add(e.id);lifts.push({...newItem(e,goal,profile),spare:true})}}
 return lifts}
function cardioItem(equip,goal,profile,variant,minutes){const list=candidates('cardio',equip,profile,goal);return list.length?{id:list[variant%list.length].id,sets:1,reps:minutes,unit:'min'}:null}
// A day is {type, cardio}: cardio is the minutes on a cardio day, or a finisher after lifting.
function dayItems(day,plan,variant=0){const{type}=day,{equip,goal,profile}=plan;if(type==='rest')return[];
 const c=type==='cardio'?day.cardio||30:day.cardio;
 const lifts=type==='cardio'?[]:fill(type,equip,goal,variant,profile,c||0);
 return[...lifts,c?cardioItem(equip,goal,profile,variant,c):null].filter(Boolean)}
// Fill every day of a plan again, leaving hand-built days alone.
function refill(plan,shift=0){const seen={};return plan.days.map((d,i)=>{const n=seen[d.type]=(seen[d.type]??-1)+1;return d.type==='custom'?d:{...d,items:dayItems(d,plan,n+(shift?shift+i:0))}})}
/* A routine with a block rotates its exercises and ends each block with an easier week.
   Week 1 is the routine as saved; later weeks are worked out from it, so swaps carry through. */
const dayNumber=d=>Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);
const startDate=plan=>{const[y,m,d]=plan.start.split('-').map(Number);return new Date(y,m-1,d)};
function weekOf(plan,date=new Date()){const s=startDate(plan);return Math.max(0,Math.floor((dayNumber(date)-dayNumber(s)+(plan.mode==='week'?(s.getDay()+6)%7:0))/7))}
function dayIndexOn(plan,date=new Date()){if(plan.mode==='week')return(date.getDay()+6)%7;const n=dayNumber(date)-dayNumber(startDate(plan));return n<0?0:n%plan.days.length}
const LIFT_GOALS=['muscle','strength','bodybuild','gain'];
function sessionDay(plan,i,week=weekOf(plan)){const day=plan.days[i],b=plan.block;if(!day||!b||day.type==='custom')return{...day,items:day?day.items:[],week:week+1};
 const phase=Math.floor(week/b.weeks),easy=week%b.weeks===b.weeks-1,turn=b.every?Math.floor(week/b.every):0,used=new Set(day.items.map(x=>x.id));
 const items=day.items.map((x,n)=>{let id=x.id;const e=byId[id];
  // The first lift stays put so there is something to measure progress on.
  if(turn&&n&&e.category!=='cardio'){const slot=Object.keys(POOL).find(k=>POOL[k].includes(id)&&k!=='cardio');
   const like=slot?candidates(slot,plan.equip,plan.profile,plan.goal).filter(c=>c.muscles[0]===e.muscles[0]&&c.id!==id&&!used.has(c.id)).slice(0,3):[];
   const ring=[id,...like.map(c=>c.id)];id=ring[turn%ring.length];used.add(id)}
  const item=id===x.id?{...x}:{...newItem(byId[id],plan.goal,plan.profile),sets:x.sets};
  // Every second block is a heavier one for lifting goals, and a longer-cardio one for the rest.
  if(phase%2===1){if(LIFT_GOALS.includes(plan.goal)&&item.unit==='reps')item.reps=Math.max(plan.profile?.age==='adult'?5:8,item.reps-2);else if(item.unit==='min')item.reps+=5}
  if(easy&&item.unit!=='min')item.sets=Math.max(1,Math.round(item.sets*2/3));
  return item});
 return{...day,items,week:week+1,phase:phase+1,easy}}
function buildDays(types,equip,goal,profile){return refill({equip,goal,profile,days:types.map(type=>({type,items:[]}))})}
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
function makePlan(split,mode,equip,goal,profile){return{split,mode,equip,goal,profile,start:today(),days:buildDays(SPLITS[split][mode==='week'?'week':'cycle'],equip,goal,profile)}}
const splitName=p=>p.split<0?p.name:SPLITS[p.split].name;
const validPlan=p=>p&&Array.isArray(p.days)&&p.days.length&&(SPLITS[p.split]||(p.split===-1&&typeof p.name==='string'))&&p.days.every(d=>TYPES[d.type]&&Array.isArray(d.items));
function loadPlan(){const p=store.get('fg.current');if(validPlan(p)){p.days.forEach(d=>d.items=d.items.filter(i=>byId[i.id]));return p}return makePlan(2,'week','gym','general')}
const savePlan=p=>store.set('fg.current',p);
const clock=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
const dayLabel=(p,i)=>p.mode==='week'?WEEKDAYS[i]:'Day '+(i+1);
