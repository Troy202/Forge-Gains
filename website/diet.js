// Diet planner: daily targets and a week of meals from your details.
// Sources: Mifflin-St Jeor (energy), Dietary Guidelines for Americans 2025-2030, National Academies
// reference intakes (vitamins, minerals, water), FDA (caffeine). Not medical advice.
(()=>{
const ACTIVITY={sedentary:['Mostly sitting, little exercise',1.2],light:['Light: on your feet or 1 to 3 workouts a week',1.375],moderate:['Moderate: active or 3 to 5 workouts a week',1.55],very:['Very active: physical job or 6 or more workouts',1.725]};
const PACE={gentle:['Gentle, about half a pound a week',250],steady:['Steady, about 1 pound a week',500],faster:['Faster, about 1.5 pounds a week',750]};
const AVOID={d:'Dairy',e:'Eggs',g:'Gluten',pn:'Peanuts',n:'Tree nuts',y:'Soy',f:'Fish',s:'Shellfish'};
const HEALTH={pregnant:'I am pregnant or breastfeeding',eating:'I have, or have had, an eating disorder',medical:'I have diabetes, kidney, heart or liver disease, or a condition or medicine that affects what I can eat'};

/* ---------- targets ---------- */
function micros(sex,age){const m=sex==='male';
 return{va:m?900:700,vc:m?90:75,vd:age>70?20:15,ve:15,vk:m?120:90,b6:age<=50?1.3:m?1.7:1.5,b12:2.4,fol:400,
  ca:age>70||!m&&age>50?1200:1000,fe:m||age>50?8:18,mg:m?(age<=30?400:420):(age<=30?310:320),k:m?3400:2600,zn:m?11:8}}
function targetsFor(a){
 const kg=a.weight*LBKG,goalKg=a.goal*LBKG,m=(a.feet*12+a.inches)*.0254,age=a.age,bmi=kg/(m*m);
 const floorLb=Math.ceil(18.5*m*m/LBKG);
 if(goalKg/(m*m)<18.5)return{error:`That goal is below the healthy range for your height. The lowest this will plan for is ${floorLb} lb.`};
 const bmr=10*kg+6.25*m*100-5*age+(a.sex==='male'?5:-161),burn=bmr*ACTIVITY[a.activity][1];
 const diff=a.goal-a.weight,direction=Math.abs(diff)<=2?'keep':diff<0?'lose':'gain',notes=[];
 let kcal=burn;
 if(direction==='lose'){const cut=Math.min(PACE[a.pace][1],burn*.25),floor=a.sex==='male'?1500:1200;kcal=Math.max(floor,burn-cut);
  if(cut<PACE[a.pace][1])notes.push('The pace was slowed so the cut is no more than a quarter of what you burn.');
  if(burn-cut<floor)notes.push(`Calories are held at ${floor}. Going lower makes it hard to get enough nutrients without a clinician watching.`)}
 if(direction==='gain'){kcal=burn+Math.min(PACE[a.pace][1],500);if(PACE[a.pace][1]>500)notes.push('Gaining faster than a pound a week mostly adds fat, so the surplus is capped there.')}
 kcal=Math.round(Math.max(kcal,a.sex==='male'?1500:1200)/10)*10;
 const daily=Math.abs(kcal-burn),weeks=direction==='keep'||daily<100||direction==='lose'&&kcal>=burn?null:Math.round(Math.abs(diff)/(daily*7/3500));
 if(direction==='lose'&&weeks===null)notes.push('There is very little room to cut safely. More activity will move things more than eating less.');
 // Protein: 1.2 to 1.6 g per kg. At higher body weights it is based on a healthy-range weight.
 const basis=bmi>=30?Math.min(kg,Math.max(goalKg,25*m*m)):kg;
 const perKg=direction!=='keep'?1.6:a.train>=2?1.4:1.2;
 const protein=Math.round(Math.min(perKg*basis,kcal*.35/4)/5)*5;
 let fatShare=.28,carbs=(kcal-protein*4-kcal*fatShare)/4;if(carbs<130){fatShare=.22;carbs=Math.max(130,(kcal-protein*4-kcal*fatShare)/4)}
 const carbsG=Math.round(carbs/5)*5,fat=Math.round((kcal-protein*4-carbsG*4)/9);
 if(age>=65)notes.push('Past 65, keep protein at every meal and ask your doctor about vitamin D and B12.');
 if(bmi<18.5)notes.push('Your current weight is below the healthy range. Please check in with a doctor.');
 return{kcal,p:protein,c:carbsG,f:fat,fiber:Math.round(kcal*14/1000),sat:Math.round(kcal*.1/9),na:2300,caf:400,cups:a.sex==='male'?13:9,
  burn:Math.round(burn/10)*10,direction,weeks,notes,micro:micros(a.sex,age)}}

/* ---------- meals ---------- */
// Items are [USDA food, grams, role]. 'p' and 'k' portions are resized to hit protein and calories.
// Tags: m meat, po pork, pl poultry, f fish, s shellfish, d dairy, e eggs, g gluten, pn peanuts, n tree nuts, y soy.
const M=(slot,name,tags,...items)=>({slot,name,tags:tags.split(' ').filter(Boolean),items});
const RICE='Rice, brown, cooked, no added fat',WRICE='Rice, white, cooked, no added fat',QUINOA='Quinoa, no added fat',SWEET='Sweet potato, baked, no added fat',POTATO='Potato, baked, peel eaten',PASTA='Pasta, whole grain, cooked',BREAD='Bread, whole wheat',CORN='Tortilla, corn',
 CHICKEN='Chicken breast, baked, broiled, or roasted, skin not eaten, from raw',SALMON='Fish, salmon, baked or broiled',OIL='Olive oil',BROC='Broccoli, fresh, cooked, no added fat',GREEN='Green beans, fresh, cooked, no added fat',SPIN='Spinach, raw',TOM='Tomatoes, raw',CARROT='Carrots, raw',YOG='Yogurt, Greek, nonfat milk, plain',
 BERRY='Blueberries, raw',STRAW='Strawberries, raw',BANANA='Banana, raw',APPLE='Apple, raw',ORANGE='Orange, raw',OATS='Oatmeal, regular or quick, made with water, no added fat',MILK='Milk, low fat (1%)',SOY='Soy milk',BEANS='Black beans, from dried, no added fat',LENTIL='Lentils, from dried, no added fat',CHICK='Chickpeas, from dried, no added fat',EDAM='Edamame, cooked',EGG='Egg, whole, boiled or poached',AVO='Avocado, raw',ALM='Almonds, unsalted',PB='Peanut butter';
const MEAL_LIST=[
 M('b','Greek yogurt, berries and oats','d',[YOG,200,'p'],[OATS,200,'k'],[BERRY,100,'x']),
 M('b','Eggs on toast with fruit','e g',[EGG,100,'p'],[BREAD,70,'k'],[ORANGE,130,'x'],[SPIN,30,'x']),
 M('b','Oatmeal with milk and banana','d',[MILK,300,'p'],[OATS,250,'k'],[BANANA,120,'x']),
 M('b','Oats with soy milk and strawberries','y',[SOY,300,'p'],[OATS,250,'k'],[STRAW,120,'x']),
 M('b','Black bean and avocado tortillas with orange','',[BEANS,150,'p'],[CORN,60,'k'],[AVO,50,'x'],[ORANGE,130,'x'],[TOM,60,'x']),
 M('b','Cottage cheese, fruit and toast','d g',['Cheese, cottage, low fat',200,'p'],[BREAD,70,'k'],[STRAW,120,'x']),
 M('l','Chicken rice bowl','m pl',[CHICKEN,120,'p'],[RICE,180,'k'],[BROC,120,'x'],[CARROT,60,'x'],[OIL,8,'x']),
 M('l','Turkey sandwich and salad','m pl g',['Turkey, light meat, roasted, skin not eaten',100,'p'],[BREAD,90,'k'],[SPIN,40,'x'],[TOM,80,'x'],[AVO,40,'x'],[APPLE,150,'x']),
 M('l','Tuna and potato plate','f',['Fish, tuna, canned',110,'p'],[POTATO,220,'k'],[GREEN,120,'x'],[OIL,10,'x']),
 M('l','Lentils and rice','',[LENTIL,220,'p'],[RICE,150,'k'],[SPIN,60,'x'],[CARROT,70,'x'],[OIL,8,'x']),
 M('l','Chickpea quinoa bowl','',[CHICK,180,'p'],[QUINOA,160,'k'],[TOM,100,'x'],[SPIN,50,'x'],[OIL,10,'x']),
 M('l','Edamame and rice bowl','y',[EDAM,170,'p'],[RICE,160,'k'],[BROC,100,'x'],[CARROT,70,'x'],[OIL,6,'x']),
 M('l','Shrimp rice bowl','s',['Shrimp, steamed or boiled',120,'p'],[WRICE,180,'k'],[BROC,120,'x'],[OIL,10,'x']),
 M('d','Salmon, sweet potato and greens','f',[SALMON,130,'p'],[SWEET,200,'k'],[BROC,150,'x'],[OIL,5,'x']),
 M('d','Chicken pasta with vegetables','m pl g',[CHICKEN,120,'p'],[PASTA,180,'k'],[TOM,120,'x'],[SPIN,60,'x'],[OIL,8,'x']),
 M('d','Sirloin, baked potato and green beans','m',['Beef, steak, sirloin, lean only eaten',120,'p'],[POTATO,230,'k'],[GREEN,150,'x'],[OIL,5,'x']),
 M('d','Pork chop, rice and broccoli','m po',['Pork, chop, lean only eaten',120,'p'],[RICE,170,'k'],[BROC,150,'x']),
 M('d','Black bean rice plate','',[BEANS,230,'p'],[RICE,180,'k'],[TOM,100,'x'],[AVO,60,'x'],[SPIN,50,'x']),
 M('d','Lentil pasta night','g',[LENTIL,200,'p'],[PASTA,170,'k'],[TOM,150,'x'],[SPIN,60,'x'],[OIL,8,'x']),
 M('d','Edamame, quinoa and roasted vegetables','y',[EDAM,180,'p'],[QUINOA,180,'k'],[BROC,120,'x'],[CARROT,80,'x'],[OIL,10,'x']),
 M('s','Greek yogurt and strawberries','d',[YOG,170,'p'],[STRAW,150,'k']),
 M('s','Apple and peanut butter','pn',[PB,24,'p'],[APPLE,180,'k']),
 M('s','Banana and almonds','n',[ALM,25,'p'],[BANANA,120,'k']),
 M('s','Milk and a banana','d',[MILK,240,'p'],[BANANA,120,'k']),
 M('s','Soy milk and berries','y',[SOY,250,'p'],[BERRY,120,'k']),
 M('s','Edamame and an orange','y',[EDAM,100,'p'],[ORANGE,140,'k']),
 M('s','Chickpeas and carrots','',[CHICK,100,'p'],[CARROT,100,'k']),
 M('s','Egg and fruit','e',[EGG,100,'p'],[APPLE,180,'k'])];
const STYLE={any:['Anything',[]],nopork:['No pork',['po']],vegetarian:['Vegetarian',['m','po','pl','f','s']],vegan:['Vegan',['m','po','pl','f','s','d','e']]};
const SLOTS={3:['b','l','d'],4:['b','l','s','d'],5:['b','s','l','s','d']},SHARE={b:.25,l:.32,d:.33,s:.1},SLOT_NAME={b:'Breakfast',l:'Lunch',d:'Dinner',s:'Snack'};
const allowed=a=>{const no=new Set([...STYLE[a.style][1],...a.avoid]);return MEAL_LIST.filter(x=>!x.tags.some(t=>no.has(t)))};
const sumOf=(items,k)=>items.reduce((s,[f,g])=>s+(BY_NAME.get(f)?.per[k]||0)*g/100,0);
/* Pick portion sizes that land near the meal's share of protein and calories while staying a sensible size. */
const EXTRAS=[OIL,AVO],steps=(from,to,by)=>Array.from({length:Math.round((to-from)/by)+1},(_,i)=>from+i*by);
function size(meal,protein,kcal){
 const group=i=>i[2]==='p'?0:i[2]==='k'?1:EXTRAS.includes(i[0])?2:3,parts=[0,1,2,3].map(n=>meal.items.filter(i=>group(i)===n));
 const P=parts.map(x=>sumOf(x,'p')),K=parts.map(x=>sumOf(x,'kcal'));
 let best=null;
 for(const a of steps(.5,2,.1))for(const b of steps(.4,2.4,.1))for(const c of parts[2].length?[0,.5,1,1.5]:[1]){
  const p=a*P[0]+b*P[1]+c*P[2]+P[3],k=a*K[0]+b*K[1]+c*K[2]+K[3];
  const miss=2*Math.abs(p/protein-1)+2*Math.abs(k/kcal-1)+.1*(Math.abs(a-1)+Math.abs(b-1)+Math.abs(c-1));
  if(!best||miss<best.miss)best={a,b,c,miss}}
 const by=[best.a,best.b,best.c,1];
 return{miss:best.miss,items:meal.items.map(i=>[i[0],Math.round(i[1]*by[group(i)]/5)*5]).filter(i=>i[1]>0)}}
function week(a,t,shuffle=0){const pool=allowed(a),slots=SLOTS[a.meals],total=slots.reduce((s,x)=>s+SHARE[x],0),used={};
 // For each slot, keep the meals that fit these numbers well (at least three, so the week has variety).
 const fits={};for(const slot of new Set(slots)){const share=SHARE[slot]/total;
  const sized=pool.filter(x=>x.slot===slot).map(meal=>({meal,...size(meal,t.p*share,t.kcal*share)})).sort((x,y)=>x.miss-y.miss);
  const good=sized.filter(x=>x.miss<=(sized[0]?.miss||0)+.35);fits[slot]=sized.slice(0,Math.max(3,good.length))}
 return Array.from({length:7},()=>slots.map(slot=>{const list=fits[slot];if(!list.length)return null;
  used[slot]=(used[slot]??shuffle)+1;const pick=list[(used[slot]+(slot==='d'?1:0))%list.length];
  return{slot,name:pick.meal.name,items:pick.items}}).filter(Boolean))}
/* A kitchen measure to go with the grams, where one is clear. */
const UNIT={[BREAD]:/regular slice|^1 slice/,[CORN]:/tortilla/,[EGG]:/\begg\b/,[BANANA]:/banana/,[APPLE]:/apple/,[ORANGE]:/orange|fruit/,[OIL]:/tablespoon|tbsp/,[PB]:/tablespoon|tbsp/};
function measure(f,g){const portion=BY_NAME.get(f).portions.find(x=>x[0].startsWith('1 ')&&(UNIT[f]||/cup/).test(x[0]));if(!portion)return'';
 const n=Math.round(g/portion[1]*2)/2;return n<.5?'':n===1?` (about ${portion[0]})`:` (about ${n} × ${portion[0].slice(2)})`}
const totalsOf=day=>{const items=day.flatMap(m=>m.items);return Object.fromEntries(KEYS.map(k=>[k,sumOf(items,k)]))};

/* ---------- page ---------- */
const TEEN=['Eat regular meals and snacks. A growing body needs fuel.','Include a protein, a carbohydrate and fruit or vegetables at meals.','Make water or milk your main drinks.',"Don't diet, skip meals or take supplements unless a doctor says so.",'Sleep 8 to 10 hours.'];
const saved=()=>{const v=store.get('fg.diet',null);return v&&typeof v==='object'?v:null};
const year=new Date().getFullYear();
// Through the year someone turns 18 there are no weight goals or calorie targets.
function isTeen(a){const profile=store.get('fg.profile',null),born=+a?.born||+store.get('fg.birthyear',0);
 if(born)return year-born<=18;
 return store.get('fg.current',null)?.profile?.age==='teen'||!!profile&&profile.band==='10'&&profile.under18!=='no'}
function problems(a){const n=[];if(!(a.born>=1900&&a.born<=year))n.push('birth year');if(!(a.feet>=3&&a.feet<=8&&a.inches>=0&&a.inches<12))n.push('height');if(!(a.weight>=60&&a.weight<=700))n.push('current weight');if(!(a.goal>=60&&a.goal<=700))n.push('goal weight');return n}
function read(){const v=id=>$(id).value,num=id=>v(id)===''?NaN:+v(id),checked=id=>[...document.querySelectorAll(`#${id} input:checked`)].map(i=>i.value);
 return{born:num('born'),sex:v('sex'),feet:num('feet'),inches:num('inches')||0,weight:num('weight'),goal:num('goalwt'),activity:v('activity'),train:num('train')||0,pace:v('pace'),meals:+v('meals'),style:v('style'),avoid:checked('avoid'),health:checked('health'),shuffle:saved()?.shuffle||0}}

/* Sets the targets used by today's totals, and draws the plan. */
function apply(a){
 targets=null;hideNumbers=!!a?.health?.includes('eating');limits={na:2300,caf:400};
 const out=$('plan');out.replaceChildren();
 const put=(...nodes)=>out.append(...nodes.filter(Boolean));
 const list=items=>el('ul',{},...items.map(t=>el('li',{},t)));
 if(isTeen(a)){$('dietform').hidden=true;limits={na:2300};
  put(el('h2',{},'Eating well while you grow'),el('p',{},'Under 18, this page does not set weight goals or calorie targets. A parent, doctor or dietitian can help if you have questions about food or weight.'),list(TEEN),
   +store.get('fg.birthyear',0)||a?.born?el('button',{type:'button',class:'mini',onclick:()=>{try{localStorage.removeItem('fg.birthyear');localStorage.removeItem('fg.diet')}catch{}$('born').value='';apply(null)}},'I typed my birth year wrong'):el('p',{},'Age set wrong? ',el('a',{href:'myplan.html'},'Change it on My plan'),'.'));renderDay();return}
 $('dietform').hidden=false;
 if(!a){renderDay();return}
 if(a.health?.length){put(el('h2',{},'Talk with a professional first'),el('p',{},'Because of what you ticked, a calculator should not set your numbers. A doctor or registered dietitian can build a plan that is safe for you.'),
   list(['Eat regular meals built from vegetables or fruit, a protein, a whole grain and some healthy fat.','Choose water as your main drink.',a.health.includes('pregnant')?'Keep caffeine under 200 mg a day and ask about a prenatal vitamin.':'Bring a few days of your food log to the appointment.']),
   a.health.includes('eating')?el('p',{},'Calorie and macro numbers are now hidden on this page. If food or weight is feeling hard right now, the National Alliance for Eating Disorders helpline is 1-866-662-1235.'):null);
  if(a.health.includes('pregnant'))limits.caf=200;renderDay();return}
 const age=year-a.born,t=targetsFor({...a,age});
 if(t.error){put(el('p',{class:'warn'},t.error));renderDay();return}
 targets=t;limits={sugar:null,sat:t.sat,na:t.na,caf:t.caf};
 const aim={lose:`Lose ${Math.round(a.weight-a.goal)} lb`,gain:`Gain ${Math.round(a.goal-a.weight)} lb`,keep:'Hold your weight'}[t.direction];
 const row=(k,v,why)=>el('tr',{},el('th',{scope:'row'},k),el('td',{},v),el('td',{},why));
 const days=week(a,t,a.shuffle),names=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
 const dayCard=(day,i)=>{const sum=totalsOf(day),low=MICRO.filter(k=>sum[k]<t.micro[k]*.7).map(k=>LABEL[k][0].toLowerCase());
  return el('details',{class:'mealday',open:i===(new Date().getDay()+6)%7},el('summary',{},el('b',{},names[i]),el('span',{},facts(sum,['kcal','p','c','f']))),
   ...day.map(meal=>el('div',{class:'meal'},el('h4',{},`${SLOT_NAME[meal.slot]}: ${meal.name}`),
    el('ul',{},...meal.items.map(([f,g])=>el('li',{},el('span',{},BY_NAME.get(f).name),el('span',{},`${g} g${measure(f,g)}`)))),
    el('button',{type:'button',class:'mini',onclick:()=>{for(const[f,g]of meal.items){const food=BY_NAME.get(f);addFood(food,g,g+' g',meal.slot==='s'?MEALS[3]:SLOT_NAME[meal.slot])}note(`Added ${meal.name} to today.`)}},'Log this meal'))),
   el('p',{class:'src'},`Sugar ${show(sum.sugar,'sugar')}, fiber ${show(sum.fiber,'fiber')}, sodium ${show(sum.na,'na')} before added salt, caffeine ${show(sum.caf,'caf')}.`),
   low.length?el('p',{class:'src'},`Under 70% of your target this day: ${low.join(', ')}.`):null)};
 put(el('h2',{},'Your daily targets'),
  el('p',{},`${aim}. You burn about ${t.burn.toLocaleString('en-US')} calories a day.`,t.weeks?` At this rate the goal is roughly ${t.weeks} week${t.weeks>1?'s':''} away. Progress usually slows, so treat that as a guess.`:''),
  ...t.notes.map(n=>el('p',{class:'warn'},n)),
  el('div',{class:'scroll'},el('table',{},el('tbody',{},
   row('Calories',t.kcal.toLocaleString('en-US'),'Energy for the day'),
   row('Protein',`${t.p} g`,'Keeps and builds muscle. Spread it over your meals'),
   row('Carbs',`${t.c} g`,'Main fuel for training'),
   row('Fat',`${t.f} g`,`Saturated fat under ${t.sat} g`),
   row('Fiber',`${t.fiber} g`,'Fruit, vegetables, beans and whole grains'),
   row('Added sugar','As little as you can','No more than 10 g in any one meal'),
   row('Sodium','Under 2,300 mg','Most of it hides in packaged food'),
   row('Caffeine','No more than 400 mg','About two to three 12 oz coffees'),
   row('Drinks',`About ${t.cups} cups`,'More on hot or hard training days')))),
  el('details',{},el('summary',{},'Vitamin and mineral targets'),el('div',{class:'vits'},...MICRO.map(k=>el('div',{},el('span',{},LABEL[k][0]),el('b',{},show(t.micro[k],k)))))),
  el('h2',{},'Your week of meals'),
  days[0].length<SLOTS[a.meals].length?el('p',{class:'warn'},'With these limits there are no ready-made options for some meals. Fill those from the food search.'):null,
  el('p',{},'Portions are sized to your protein and calories, so daily totals land close, not exact. Weigh rice, pasta and beans after cooking.'),
  el('div',{class:'row'},barbell('Different meals',()=>{const next={...a,shuffle:(a.shuffle||0)+1};store.set('fg.diet',next);apply(next)})),
  ...days.map(dayCard));
 renderDay()}

function initDiet(){
 const a=saved()||{},profile=store.get('fg.profile',{}),select=(id,options,value)=>{$(id).append(...Object.entries(options).map(([k,v])=>el('option',{value:k},Array.isArray(v)?v[0]:v)));if(value!=null&&options[value])$(id).value=value};
 select('activity',ACTIVITY,a.activity||'light');select('pace',PACE,a.pace||'steady');select('style',STYLE,a.style||'any');
 for(const[id,set]of[['avoid',AVOID],['health',HEALTH]])$(id).append(...Object.entries(set).map(([k,v])=>el('label',{class:'chip'},el('input',{type:'checkbox',value:k,checked:!!a[id]?.includes(k)}),el('span',{},v))));
 if(a.sex)$('sex').value=a.sex;$('meals').value=a.meals||4;
 const fill={born:a.born||store.get('fg.birthyear',''),feet:a.feet,inches:a.inches,weight:a.weight||store.get('fg.bodyweight',''),goalwt:a.goal,train:a.train??profile.days??3};
 for(const[id,v]of Object.entries(fill))$(id).value=v??'';
 $('dietform').onsubmit=ev=>{ev.preventDefault();const next=read(),missing=problems(next);
  if(isTeen(next)){if(next.born){store.set('fg.birthyear',next.born);try{localStorage.removeItem('fg.diet')}catch{}}apply(null);return}
  if(!next.health.length&&missing.length){$('formmsg').textContent=`Check your ${missing.join(', ')}.`;return}
  $('formmsg').textContent=store.set('fg.diet',next)?'':'This browser will not save the plan.';apply(next);$('plan').scrollIntoView({block:'start'})};
 $('forget').onclick=()=>{try{localStorage.removeItem('fg.diet')}catch{}$('dietform').reset();apply(null);$('formmsg').textContent='Your details and plan are erased from this device.'};
 apply(saved())}
window.initDiet=initDiet;
window.Diet={targetsFor,week,totalsOf,micros,MEAL_LIST,STYLE,AVOID,allowed};
})();
