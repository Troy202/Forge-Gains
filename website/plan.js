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
 cardio:['Bicycling_Stationary','Mountain_Climbers','Jogging_Treadmill','Elliptical_Trainer','Rowing_Stationary','Rope_Jumping']};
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
const GOALS={general:['General fitness',3,10],muscle:['Build muscle',4,10],strength:['Get stronger',5,5],endurance:['Endurance',3,15]};
const EQUIP={gym:'Full gym',dumbbell:'Dumbbells',body:'Bodyweight'};
const WEEKDAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
// Done with a bar or straps and your own weight.
const BAR=new Set(['Inverted_Row','Inverted_Row_with_Straps','Scapular_Pull-Up']);
const usable=(e,eq)=>!!e&&(eq==='gym'||e.equipment==='body only'||BAR.has(e.id)||(eq==='dumbbell'&&e.equipment==='dumbbell'));
function newItem(e,goal){if(e.category==='cardio')return{id:e.id,sets:1,reps:15,unit:'min'};if(isTimed(e))return{id:e.id,sets:3,reps:30,unit:'sec'};const g=GOALS[goal]||GOALS.general;return{id:e.id,sets:g[1],reps:g[2],unit:'reps'}}
// variant shifts which exercise is picked, so repeated day types differ.
function fill(type,equip,goal,variant=0){const used=new Set();return TYPES[type].slots.map(slot=>{const list=POOL[slot].map(id=>byId[id]).filter(e=>usable(e,equip));if(!list.length)return null;
 for(let k=0;k<list.length;k++){const e=list[(variant+k)%list.length];if(!used.has(e.id)){used.add(e.id);return newItem(e,goal)}}return null}).filter(Boolean)}
function buildDays(types,equip,goal){const seen={};return types.map(t=>{const n=seen[t]=(seen[t]??-1)+1;return{type:t,items:fill(t,equip,goal,n)}})}
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
function makePlan(split,mode,equip,goal){return{split,mode,equip,goal,start:today(),days:buildDays(SPLITS[split][mode==='week'?'week':'cycle'],equip,goal)}}
const validPlan=p=>p&&Array.isArray(p.days)&&p.days.length&&SPLITS[p.split]&&p.days.every(d=>TYPES[d.type]&&Array.isArray(d.items));
function loadPlan(){const p=store.get('fg.current');if(validPlan(p)){p.days.forEach(d=>d.items=d.items.filter(i=>byId[i.id]));return p}return makePlan(2,'week','gym','general')}
const savePlan=p=>store.set('fg.current',p);
const dayLabel=(p,i)=>p.mode==='week'?WEEKDAYS[i]:'Day '+(i+1);
