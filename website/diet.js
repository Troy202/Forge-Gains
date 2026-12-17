// Diet planner: daily targets and a week of meals from your details.
// Sources: Mifflin-St Jeor (energy), Dietary Guidelines for Americans 2025-2030, National Academies
// reference intakes (vitamins, minerals, water), FDA (caffeine). Not medical advice.
(()=>{
const ACTIVITY={sedentary:['Mostly sitting, little exercise',1.2],light:['Light: on your feet or 1 to 3 workouts a week',1.375],moderate:['Moderate: active or 3 to 5 workouts a week',1.55],very:['Very active: physical job or 6 or more workouts',1.725]};
const PACE={gentle:['Gentle, about half a pound a week',250],steady:['Steady, about 1 pound a week',500],faster:['Faster, about 1.5 pounds a week',750]};
const AVOID={d:'Dairy',e:'Eggs',g:'Gluten',pn:'Peanuts',n:'Tree nuts',y:'Soy',f:'Fish',s:'Shellfish',se:'Sesame'};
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
 const keep=direction==='lose'&&!!a.keepMuscle;
 if(direction==='lose'){const cut=Math.min(PACE[a.pace][1],burn*(keep?.2:.25)),floor=a.sex==='male'?1500:1200;kcal=Math.max(floor,burn-cut);
  if(cut<PACE[a.pace][1])notes.push(`The pace was slowed so the cut is no more than a ${keep?'fifth':'quarter'} of what you burn.`);
  if(burn-cut<floor)notes.push(`Calories are held at ${floor}. Going lower makes it hard to get enough nutrients without a clinician watching.`)}
 if(direction==='gain'){kcal=burn+Math.min(PACE[a.pace][1],500);if(PACE[a.pace][1]>500)notes.push('Gaining faster than a pound a week mostly adds fat, so the surplus is capped there.')}
 // A nudge accepted from the weight trend.
 const adjust=Math.max(-300,Math.min(300,+a.adjust||0));if(adjust&&direction!=='keep'){kcal+=adjust;notes.push(`Adjusted by ${adjust>0?'+':''}${adjust} calories from your weight trend.`)}
 kcal=Math.round(Math.max(kcal,a.sex==='male'?1500:1200)/10)*10;
 const daily=Math.abs(kcal-burn),weeks=direction==='keep'||daily<100||direction==='lose'&&kcal>=burn?null:Math.round(Math.abs(diff)/(daily*7/3500));
 if(direction==='lose'&&weeks===null)notes.push('There is very little room to cut safely. More activity will move things more than eating less.');
 // Protein: 1.2 to 1.6 g per kg. At higher body weights it is based on a healthy-range weight.
 const basis=bmi>=30?Math.min(kg,Math.max(goalKg,25*m*m)):kg;
 const perKg=keep?2:direction!=='keep'?1.6:a.train>=2?1.4:1.2;
 const protein=Math.round(Math.min(perKg*basis,kcal*.35/4)/5)*5;
 let fatShare=.28,carbs=(kcal-protein*4-kcal*fatShare)/4;if(carbs<130){fatShare=.22;carbs=Math.max(130,(kcal-protein*4-kcal*fatShare)/4)}
 const carbsG=Math.round(carbs/5)*5,fat=Math.round((kcal-protein*4-carbsG*4)/9);
 if(keep)notes.push('Protein is set higher to help hold on to muscle. Lift at least 2 days a week, and losing about 0.5 to 1 percent of your weight a week is plenty.');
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
/* ---------- ingredients you can leave out ---------- */
// [name shown, USDA food, grams when swapped in, tags, meals it suits (b breakfast, m lunch or dinner, s snack)]
const CATS=[['meat','Meat and poultry','protein'],['fish','Fish and seafood','protein'],['dairy','Eggs and dairy','protein'],['beans','Beans and soy','protein'],
 ['veg','Vegetables','veg'],['fruit','Fruit','fruit'],['grain','Carbs: grains and potatoes','grain'],['fat','Nuts, seeds and fats','fat']];
const FOODS=[];const I=(cat,label,food,g,tags='',meals='bms')=>FOODS.push({key:food,cat,label,food,g,tags:tags.split(' ').filter(Boolean),meals});
I('meat','Chicken breast',CHICKEN,120,'m pl','m');I('meat','Turkey','Turkey, light meat, roasted, skin not eaten',100,'m pl','m');I('meat','Ground turkey','Turkey, ground',120,'m pl','m');
I('meat','Beef steak','Beef, steak, sirloin, lean only eaten',120,'m','m');I('meat','Pork chop','Pork, chop, lean only eaten',120,'m po','m');
I('fish','Salmon',SALMON,130,'f','m');I('fish','Tuna','Fish, tuna, canned',110,'f','m');I('fish','Tilapia','Fish, tilapia, baked or broiled',130,'f','m');I('fish','Cod','Fish, cod, baked or broiled',140,'f','m');I('fish','Shrimp','Shrimp, steamed or boiled',120,'s','m');
I('dairy','Eggs',EGG,100,'e','bs');I('dairy','Greek yogurt',YOG,200,'d','bs');I('dairy','Cottage cheese','Cheese, cottage, low fat',200,'d','bs');I('dairy','Milk',MILK,300,'d','bs');
I('beans','Black beans',BEANS,200,'','bm');I('beans','Lentils',LENTIL,220,'','m');I('beans','Chickpeas',CHICK,180,'','ms');I('beans','Edamame',EDAM,170,'y','ms');I('beans','Soy milk',SOY,300,'y','bs');I('beans','Kidney beans','Kidney beans, from canned, no added fat',200,'','m');I('beans','White beans','White beans, from canned, no added fat',200,'','bm');
I('veg','Broccoli',BROC,130);I('veg','Green beans',GREEN,130);I('veg','Spinach',SPIN,50);I('veg','Tomatoes',TOM,100);I('veg','Carrots',CARROT,80);
I('veg','Cauliflower','Cauliflower, fresh, cooked, no added fat',130);I('veg','Mushrooms','Mushrooms, fresh, cooked, fat added, NS as to fat type',80);I('veg','Kale','Kale, fresh, cooked, no added fat',80);I('veg','Brussels sprouts','Brussels sprouts, fresh, cooked, no added fat',120);I('veg','Green peas','Green peas, canned, cooked, no added fat',100);I('veg','Corn','Corn, canned, cooked, no added fat',100);I('veg','Green pepper','Pepper, sweet, green, raw',100);I('veg','Lettuce','Lettuce, raw',80);
I('fruit','Blueberries',BERRY,100);I('fruit','Strawberries',STRAW,120);I('fruit','Bananas',BANANA,120);I('fruit','Apples',APPLE,160);I('fruit','Oranges',ORANGE,130);
I('fruit','Grapes','Grapes, raw',120);I('fruit','Pears','Pear, raw',160);I('fruit','Peaches','Peach, raw',150);I('fruit','Mango','Mango, raw',140);I('fruit','Watermelon','Watermelon, raw',250);I('fruit','Raspberries','Raspberries, raw',100);I('fruit','Kiwi','Kiwi fruit, raw',140);
I('grain','Brown rice',RICE,170,'','m');I('grain','White rice',WRICE,170,'','m');I('grain','Quinoa',QUINOA,170,'','m');I('grain','Sweet potato',SWEET,200,'','m');I('grain','Potatoes',POTATO,220,'','m');I('grain','Pasta',PASTA,170,'g','m');I('grain','Couscous','Couscous, plain, cooked',170,'g','m');I('grain','Rice noodles','Rice noodles, cooked',180,'','m');
I('grain','Bread',BREAD,70,'g','bm');I('grain','Corn tortillas',CORN,60,'','bm');I('grain','Flour tortillas','Tortilla, flour',70,'g','bm');I('grain','Bagel','Bagel',90,'g','b');I('grain','Oatmeal',OATS,220,'','b');
I('fat','Olive oil',OIL,8);I('fat','Avocado',AVO,50);I('fat','Almonds',ALM,25,'n','s');I('fat','Peanut butter',PB,24,'pn','s');I('fat','Cashews','Cashews, unsalted',25,'n','s');I('fat','Walnuts','Walnuts, excluding honey roasted',25,'n','s');I('fat','Sunflower seeds','Sunflower seeds, plain, unsalted',25,'','s');
const FOOD=Object.fromEntries(FOODS.map(f=>[f.key,f])),GROUP=Object.fromEntries(CATS.map(c=>[c[0],c[2]]));
const stem=w=>w.toLowerCase().trim().replace(/(es|s)$/,'');
// True when this person can't have, or doesn't want, an ingredient.
function blocked(a){const tags=new Set([...(STYLE[a.style]||STYLE.any)[1],...(a.avoid||[])]),out=[...(a.skip||[]),...(a.allergic||[])];
 const keys=new Set(out.filter(x=>FOOD[x])),words=out.filter(x=>!FOOD[x]).map(stem).filter(w=>w.length>1);
 return f=>keys.has(f.key)||f.tags.some(t=>tags.has(t))||words.some(w=>`${f.label} ${f.food}`.toLowerCase().includes(w))}
/* The meal ideas with anything left out swapped for something like it. */
function allowed(a){const no=blocked(a);
 return MEAL_LIST.flatMap((meal,n)=>{let swapped=false;const items=[],used=new Set(meal.items.map(i=>i[0]));
  const slot=meal.slot==='b'?'b':meal.slot==='s'?'s':'m';
  for(const[food,g,role]of meal.items){const f=FOOD[food];if(!f||!no(f)){items.push([food,g,role]);continue}
   const fits=x=>!no(x)&&!used.has(x.food)&&GROUP[x.cat]===GROUP[f.cat]&&x.meals.includes(slot);
   let pool=FOODS.filter(x=>fits(x)&&x.cat===f.cat);if(!pool.length)pool=FOODS.filter(fits);
   swapped=true;
   if(!pool.length){if(role==='x')continue;return[]}
   const pick=pool[(n+(a.shuffle||0))%pool.length];used.add(pick.food);items.push([pick.food,pick.g,role])}
  if(!swapped)return[meal];
  const names=items.filter(i=>!EXTRAS.includes(i[0])).map(i=>FOOD[i[0]]?.label.toLowerCase()).filter(Boolean);
  if(!names.length)return[];
  return[{...meal,items,name:cap(names.length>1?`${names.slice(0,-1).join(', ')} and ${names.at(-1)}`:names[0])}]})}

/* ---------- when you eat ---------- */
const EATING={1:'1 meal',2:'2 meals',3:'3 meals',4:'3 meals and a snack',5:'3 meals and 2 snacks',0:'Fasting day'};
// Hours without food, then hours in the eating window.
const WINDOWS={none:['No set eating window'],14:['14:10, eat within 10 hours'],16:['16:8, eat within 8 hours'],18:['18:6, eat within 6 hours'],20:['20:4, eat within 4 hours']};
// Each sitting is one or more dishes. Fewer meals means a bigger plate, built from more than one dish.
const SITTINGS={1:[[['d',.4],['l',.4],['s',.2]]],2:[[['l',.38],['s',.12]],[['d',.38],['s',.12]]],3:[[['b',.25]],[['l',.32]],[['d',.33]]],4:[[['b',.25]],[['l',.32]],[['s',.1]],[['d',.33]]],5:[[['b',.25]],[['s',.1]],[['l',.32]],[['s',.1]],[['d',.33]]]};
const SLOT_NAME={b:'Breakfast',l:'Lunch',d:'Dinner',s:'Snack'};
const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const codesOf=a=>Array.from({length:7},(_,i)=>{const c=a.days?.[i]??a.meals??4;return EATING[c]?+c:4});
const clockText=m=>`${(Math.floor(m/60)+11)%12+1}:${String(m%60).padStart(2,'0')} ${m%1440<720?'AM':'PM'}`;
function times(a,count){if(!WINDOWS[a.window]||a.window==='none')return null;
 const[h,m]=String(a.first||'12:00').split(':').map(Number),start=(h||0)*60+(m||0),length=(24-a.window)*60;
 return{start,end:start+length,at:Array.from({length:count},(_,i)=>start+(count<2?0:Math.round(i*(length-45)/(count-1)/15)*15))}}
/* Fasting days move their food onto the other days, never above what the body burns by much. */
function schedule(a,t){const codes=codesOf(a),fasts=codes.filter(c=>c===0).length,windowed=WINDOWS[a.window]&&a.window!=='none';
 const kg=a.weight*LBKG,m=(a.feet*12+a.inches)*.0254;
 if((fasts||windowed||codes.some(c=>c>0&&c<3))&&kg/(m*m)<18.5)return{error:'Your current weight is below the healthy range, so this will not plan fasting or fewer than 3 meals. Choose 3 or more meals with no eating window, and please check in with a doctor.'};
 if(!fasts)return{codes,t,fasts,notes:[]};
 if(fasts>2)return{error:'Choose no more than 2 fasting days a week.'};
 if(codes.some((c,i)=>c===0&&codes[(i+1)%7]===0))return{error:'Keep a day of eating between fasting days, Sunday and Monday included.'};
 if(t.direction==='gain')return{error:'Fasting days work against gaining weight. Use an eating window instead, or set every day to an eating day.'};
 const kcal=Math.round(Math.min(t.kcal*7/(7-fasts),t.burn*(t.direction==='keep'?1.25:1))/10)*10,average=kcal*(7-fasts)/7,floor=a.sex==='male'?1500:1200;
 if(average<floor)return{error:`With ${fasts} fasting day${fasts>1?'s':''} your weekly average would drop under ${floor} calories a day. Use ${fasts>1?'one fasting day or none':'no fasting day'}.`};
 const extra=kcal-t.kcal,day={...t,kcal,c:Math.round((t.c+extra*.6/4)/5)*5,f:Math.round(t.f+extra*.4/9),fiber:Math.round(kcal*14/1000),sat:Math.round(kcal*.1/9)};
 const gap=t.burn-average;day.weeks=t.direction==='lose'&&gap>=100?Math.round((a.weight-a.goal)/(gap*7/3500)):null;
 return{codes,t:day,fasts,notes:[`Eating days are ${kcal.toLocaleString('en-US')} calories, which averages ${Math.round(average).toLocaleString('en-US')} a day over the week.`,
  'On fasting days drink plenty of water, keep training light, and eat if you feel faint, dizzy or unwell.']}}
function week(a,t,shuffle=0){const pool=allowed({...a,shuffle}),codes=codesOf(a),used={},fits={};
 // For each dish, keep the meals that fit these numbers well (at least three, so the week has variety).
 const choices=(slot,share)=>{const key=slot+share;if(fits[key])return fits[key];
  const sized=pool.filter(x=>x.slot===slot).map(meal=>({meal,...size(meal,t.p*share,t.kcal*share)})).sort((x,y)=>x.miss-y.miss);
  const good=sized.filter(x=>x.miss<=(sized[0]?.miss||0)+.35);return fits[key]=sized.slice(0,Math.max(3,good.length))};
 return codes.map(code=>{if(!code)return[];const sittings=SITTINGS[code],total=sittings.flat().reduce((s,d)=>s+d[1],0);
  return sittings.map(dishes=>{const made=dishes.map(([slot,share])=>{const list=choices(slot,share/total);if(!list.length)return null;
     used[slot]=(used[slot]??shuffle)+1;const pick=list[(used[slot]+(slot==='d'?1:0))%list.length];return{name:pick.meal.name,items:pick.items}}).filter(Boolean);
   return made.length?{slot:dishes[0][0],name:made.map(x=>x.name).join(', plus '),items:made.flatMap(x=>x.items)}:null}).filter(Boolean)})}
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
 return{born:num('born'),sex:v('sex'),feet:num('feet'),inches:num('inches')||0,weight:num('weight'),goal:num('goalwt'),activity:v('activity'),train:num('train')||0,pace:v('pace'),days:[...document.querySelectorAll('#week select')].map(x=>+x.value),window:v('window'),first:v('first')||'12:00',
  style:v('style'),avoid:checked('avoid'),skip:[...left.skip],allergic:[...left.allergic],health:checked('health'),shuffle:saved()?.shuffle||0,own:saved()?.own||{}}}
/* Meals you choose yourself are remembered per day and meal. */
const amountsOf=items=>Object.fromEntries(KEYS.map(k=>[k,items.reduce((s,x)=>s+(+x.per[k]||0)*x.count,0)]));
function ownMeal(a,key,budget,redraw){
 const mine=a.own[key],save=()=>{store.set('fg.diet',a);redraw()},have=amountsOf(mine.items);
 const q=el('input',{type:'search',placeholder:'Search any food or fast food item','aria-label':'Search for your own meal',maxlength:60,id:'own-'+key.replace(':','-')});
 const box=el('div',{class:'meal yours'},el('h4',{},mine.label+': your choice'),
  el('p',{class:'src'},hideNumbers?'Add what you want to eat here.':`Room for about ${Math.round(budget.kcal).toLocaleString('en-US')} calories and ${Math.round(budget.p)} g protein. You have picked ${Math.round(have.kcal).toLocaleString('en-US')} calories and ${Math.round(have.p)} g protein.`,
   !hideNumbers&&have.kcal>budget.kcal*1.15?el('b',{},` That is ${Math.round(have.kcal-budget.kcal)} calories over this meal.`):null),
  el('ul',{},...mine.items.map((x,i)=>el('li',{},el('span',{},x.n,el('small',{},` ${x.unit}`)),el('span',{},
   el('input',{type:'number',min:'0.25',max:'20',step:'0.25',value:x.count,'aria-label':'How many '+x.n,onchange:ev=>{x.count=Math.min(20,Math.max(.25,+ev.target.value||1));save()}}),
   el('button',{type:'button',class:'mini','aria-label':'Remove '+x.n,onclick:()=>{mine.items.splice(i,1);save()}},'Remove'))))),
  el('label',{},'Add a food',q),
  el('div',{class:'row'},mine.items.length?el('button',{type:'button',class:'mini',onclick:()=>{for(const x of mine.items)addEntry({n:x.n,meal:mine.meal,amount:`${x.count} × ${x.unit}`,t:Object.fromEntries(KEYS.filter(k=>Number.isFinite(x.per[k])).map(k=>[k,x.per[k]*x.count])),src:'plan'});note('Added your meal to today.')}},'Log this meal'):null,
   el('button',{type:'button',class:'mini',onclick:()=>{delete a.own[key];save()}},'Plan it for me instead')));
 queueMicrotask(()=>{if(q.isConnected)Search.attach(q,{list:allFoods,find:findFoods,phrases:foodPhrases,head:'Foods and drinks',none:'Nothing matches that.',more:'matches. Type more to narrow them.',
  small:f=>hideNumbers?f.cat||'yours':`${Math.round((f.per.kcal||0)*(f.portions[0]?.[1]||100)/100)} cal`,
  pick:f=>{const[unit,g]=f.portions[0]||['100 g',100];mine.items.push({n:f.name,unit,count:1,per:nutrientsFor(f,g)});save()}})});
 return box}

/* Sets the targets used by today's totals, and draws the plan. */
function apply(a){
 targets=null;hideNumbers=!!a?.health?.includes('eating');limits={na:2300,caf:400};
 const out=$('plan'),open=new Set([...out.querySelectorAll('.mealday[open]')].map(d=>+d.dataset.day));out.replaceChildren();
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
 const age=year-a.born,base=targetsFor({...a,age});
 if(base.error){put(el('p',{class:'warn'},base.error));renderDay();return}
 const plan=schedule(a,base);
 if(plan.error){put(el('p',{class:'warn'},plan.error));renderDay();return}
 const t=plan.t;a.own=a.own||{};
 targets=t;limits={sugar:null,sat:t.sat,na:t.na,caf:t.caf};
 const aim={lose:`Lose ${Math.round(a.weight-a.goal)} lb`,gain:`Gain ${Math.round(a.goal-a.weight)} lb`,keep:'Hold your weight'}[t.direction];
 const row=(k,v,why)=>el('tr',{},el('th',{scope:'row'},k),el('td',{},v),el('td',{},why));
 const days=week(a,t,a.shuffle),today=(new Date().getDay()+6)%7;
 const redraw=()=>{const y=scrollY;apply(a);scrollTo(0,y)};
 const dayCard=(day,i)=>{
  if(!plan.codes[i])return el('details',{class:'mealday',open:open.has(i)||i===today,'data-day':i},el('summary',{},el('b',{},DAYS[i]),el('span',{},'Fasting day')),
   el('p',{},'No meals planned. Water, black coffee and unsweetened tea are fine. Eat if you feel faint, dizzy or unwell.'));
  const clock=times(a,day.length),plain=!clock&&plan.codes[i]>2;
  let snacks=0,mains=0;
  const cards=day.map((meal,n)=>{const label=plain?SLOT_NAME[meal.slot]:meal.slot==='s'?'Snack'+(++snacks>1?' '+snacks:''):'Meal '+(++mains),
     when=clock?` at ${clockText(clock.at[n])}`:'',logAs=meal.slot==='s'?MEALS[3]:SLOT_NAME[meal.slot],key=`${i}:${n}`;
    if(a.own[key]){Object.assign(a.own[key],{label:label+when,meal:logAs});return{node:ownMeal(a,key,totalsOf([meal]),redraw),sum:amountsOf(a.own[key].items)}}
    return{sum:totalsOf([meal]),node:el('div',{class:'meal'},el('h4',{},`${label}${when}: ${meal.name}`),
     el('ul',{},...meal.items.map(([f,g])=>el('li',{},el('span',{},BY_NAME.get(f).name),el('span',{},`${g} g${measure(f,g)}`)))),
     el('div',{class:'row'},el('button',{type:'button',class:'mini',onclick:()=>{for(const[f,g]of meal.items)addFood(BY_NAME.get(f),g,g+' g',logAs);note(`Added ${meal.name} to today.`)}},'Log this meal'),
      el('button',{type:'button',class:'mini',onclick:()=>{a.own[key]={label:label+when,meal:logAs,items:[]};store.set('fg.diet',a);redraw()}},'I\u2019ll choose this meal')))}});
  const sum=Object.fromEntries(KEYS.map(k=>[k,cards.reduce((s,c)=>s+(c.sum[k]||0),0)])),low=MICRO.filter(k=>sum[k]<t.micro[k]*.7).map(k=>LABEL[k][0].toLowerCase());
  return el('details',{class:'mealday',open:open.size?open.has(i):i===today,'data-day':i},el('summary',{},el('b',{},DAYS[i]),el('span',{},facts(sum,['kcal','p','c','f']))),
   clock?el('p',{class:'src'},`Eat between ${clockText(clock.start)} and ${clockText(clock.end)}, then ${a.window} hours without food.`):null,
   ...cards.map(c=>c.node),
   el('p',{class:'src'},`Sugar ${show(sum.sugar,'sugar')}, fiber ${show(sum.fiber,'fiber')}, sodium ${show(sum.na,'na')} before added salt, caffeine ${show(sum.caf,'caf')}.`),
   low.length?el('p',{class:'src'},`Under 70% of your target this day: ${low.join(', ')}.`):null)};
 const allergies=[...(a.avoid||[]).map(k=>AVOID[k]),...(a.allergic||[]).map(k=>FOOD[k]?.label||k)].filter(Boolean);
 put(el('h2',{},'Your daily targets'),
  el('p',{},`${aim}. You burn about ${t.burn.toLocaleString('en-US')} calories a day.`,t.weeks?` At this rate the goal is roughly ${t.weeks} week${t.weeks>1?'s':''} away. Progress usually slows, so treat that as a guess.`:''),
  ...[...t.notes,...plan.notes].map(n=>el('p',{class:'warn'},n)),
  el('div',{class:'scroll'},el('table',{},el('tbody',{},
   row('Calories',t.kcal.toLocaleString('en-US'),'Energy for the day'),
   row('Protein',`${t.p} g`,'Keeps and builds muscle. Spread it over your meals'),
   row('Carbs',`${t.c} g`,'Main fuel for training'),
   row('Fat',`${t.f} g`,`Saturated fat under ${t.sat} g`),
   row('Fiber',`${t.fiber} g`,'Fruit, vegetables, beans and whole grains'),
   row('Added sugar','As little as you can','No more than 10 g in any one meal'),
   row('Sodium','Under 2,300 mg','Most of it hides in packaged food'),
   row('Caffeine','No more than 400 mg','About two to three 12 oz coffees'),
   row('Water',`About ${t.cups} cups`,'More on hot or hard training days')))),
  el('details',{},el('summary',{},'Vitamin and mineral targets'),el('div',{class:'vits'},...MICRO.map(k=>el('div',{},el('span',{},LABEL[k][0]),el('b',{},show(t.micro[k],k)))))),
  el('h2',{},'Your week of meals'),
  allergies.length?el('p',{class:'warn'},`Planned without: ${allergies.join(', ')}. Check every label and ask when eating out. Foods you pick yourself are not screened.`):null,
  days.some((d,i)=>plan.codes[i]&&d.length<SITTINGS[plan.codes[i]].length)?el('p',{class:'warn'},'With these limits there are no ready-made options for some meals. Fill those from the food search.'):null,
  el('p',{},'Portions are sized to your protein and calories, so daily totals land close, not exact. Weigh rice, pasta and beans after cooking.'),
  el('div',{class:'row'},barbell('Different meals',()=>{const next={...a,shuffle:(a.shuffle||0)+1};store.set('fg.diet',next);apply(next)})),
  ...days.map(dayCard));
 renderDay()}

/* Foods to leave out: pick a category, search inside it, and tap what you don't want. */
let left={skip:new Set(),allergic:new Set()},why='skip',cat='veg';
function picker(){
 const search=$('foodq'),typed=search.value.trim(),word=typed.toLowerCase();
 const has=k=>left.skip.has(k)||left.allergic.has(k);
 const toggle=k=>{const on=left[why].has(k);left.skip.delete(k);left.allergic.delete(k);if(!on)left[why].add(k);picker();changed()};
 for(const b of $('why').children)b.setAttribute('aria-pressed',String(b.dataset.why===why));
 $('cats').replaceChildren(...CATS.map(([k,name])=>el('button',{type:'button',class:'chipb','aria-pressed':String(!typed&&k===cat),onclick:()=>{cat=k;search.value='';picker()}},name)));
 const found=FOODS.filter(f=>typed?f.label.toLowerCase().includes(word)||f.food.toLowerCase().includes(word):f.cat===cat);
 $('foods').replaceChildren(...found.map(f=>el('button',{type:'button',class:'chipb'+(left.allergic.has(f.key)?' allergy':''),'aria-pressed':String(has(f.key)),onclick:()=>toggle(f.key)},f.label)),
  ...(word.length>1&&!FOODS.some(f=>f.label.toLowerCase()===word)?[el('button',{type:'button',class:'chipb','aria-pressed':String(has(word)),onclick:()=>toggle(word.slice(0,30))},`Leave out “${typed.slice(0,30)}”`)]:[]));
 const summary=(set,title)=>set.size?el('p',{},el('b',{},title+' '),...[...set].map(k=>el('button',{type:'button',class:'mini','aria-label':`Put ${FOOD[k]?.label||k} back`,onclick:()=>{set.delete(k);picker();changed()}},`${FOOD[k]?.label||k} ✕`))):null;
 $('leftout').replaceChildren(...[summary(left.skip,'Don’t like:'),summary(left.allergic,'Allergic to:')].filter(Boolean))}
// Once a plan exists, changes to what's left out redraw it straight away.
function changed(){const a=saved();if(!a||isTeen(a)||a.health?.length)return;const next={...a,skip:[...left.skip],allergic:[...left.allergic]};store.set('fg.diet',next);apply(next)}
function initDiet(){
 const a=saved()||{},profile=store.get('fg.profile',{}),select=(id,options,value)=>{$(id).append(...Object.entries(options).map(([k,v])=>el('option',{value:k},Array.isArray(v)?v[0]:v)));if(value!=null&&options[value])$(id).value=value};
 select('activity',ACTIVITY,a.activity||'light');select('pace',PACE,a.pace||'steady');select('style',STYLE,a.style||'any');
 for(const[id,set]of[['avoid',AVOID],['health',HEALTH]])$(id).append(...Object.entries(set).map(([k,v])=>el('label',{class:'chip'},el('input',{type:'checkbox',value:k,checked:!!a[id]?.includes(k)}),el('span',{},v))));
 if(a.sex)$('sex').value=a.sex;const codes=codesOf(a);
 $('week').replaceChildren(...DAYS.map((d,i)=>{const x=el('select',{},...[1,2,3,4,5,0].map(c=>el('option',{value:c},EATING[c])));x.value=codes[i];return el('label',{},d,x)}));
 $('all').replaceChildren(el('option',{value:''},'Choose'),...[1,2,3,4,5].map(c=>el('option',{value:c},EATING[c])));
 $('all').onchange=()=>{if($('all').value)for(const x of document.querySelectorAll('#week select'))x.value=$('all').value};
 select('window',WINDOWS,a.window||'none');$('first').value=a.first||'12:00';
 left={skip:new Set(a.skip||[]),allergic:new Set(a.allergic||[])};picker();
 $('keepmuscle').checked=!!a.keepMuscle;
 const fill={born:a.born||store.get('fg.birthyear',''),feet:a.feet,inches:a.inches,weight:a.weight||store.get('fg.bodyweight',''),goalwt:a.goal,train:a.train??profile.days??3};
 for(const[id,v]of Object.entries(fill))$(id).value=v??'';
 $('foodq').oninput=picker;$('foodq').onkeydown=ev=>{if(ev.key==='Enter')ev.preventDefault()};
 for(const b of $('why').children)b.onclick=()=>{why=b.dataset.why;picker()};
 $('dietform').onsubmit=ev=>{ev.preventDefault();const next=read(),missing=problems(next),before=saved();next.keepMuscle=$('keepmuscle').checked;
  // A weight-trend nudge carries over only while the goal and pace stay the same.
  if(before&&before.goal===next.goal&&before.pace===next.pace){next.adjust=before.adjust;next.adjustedOn=before.adjustedOn}
  // A day whose meals changed gets a fresh plan.
  if(before){const was=codesOf(before),now=codesOf(next);for(const key of Object.keys(next.own)){const d=+key.split(':')[0];if(was[d]!==now[d])delete next.own[key]}}
  if(isTeen(next)){if(next.born){store.set('fg.birthyear',next.born);try{localStorage.removeItem('fg.diet')}catch{}}apply(null);return}
  if(!next.health.length&&missing.length){$('formmsg').textContent=`Check your ${missing.join(', ')}.`;return}
  $('formmsg').textContent=store.set('fg.diet',next)?'':'This browser will not save the plan.';apply(next);$('plan').scrollIntoView({block:'start'})};
 $('forget').onclick=()=>{try{localStorage.removeItem('fg.diet')}catch{}$('dietform').reset();left={skip:new Set(),allergic:new Set()};picker();apply(null);$('formmsg').textContent='Your details and plan are erased from this device.'};
 apply(saved())}
window.initDiet=initDiet;
window.Diet={apply,targetsFor,schedule,week,totalsOf,micros,times,MEAL_LIST,FOODS,STYLE,AVOID,allowed,blocked};
})();
