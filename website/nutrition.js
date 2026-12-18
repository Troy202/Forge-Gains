// Nutrition page: food search, today's log, totals and water.
// Nutrient order matches tools/build_foods.py (all per 100 g).
const KEYS=['kcal','p','c','f','sugar','fiber','sat','na','caf','va','vc','vd','ve','vk','b6','b12','fol','ca','fe','mg','k','zn'];
const LABEL={kcal:['Calories',''],p:['Protein','g'],c:['Carbs','g'],f:['Fat','g'],sugar:['Total sugar','g'],fiber:['Fiber','g'],sat:['Saturated fat','g'],na:['Sodium','mg'],caf:['Caffeine','mg'],
 va:['Vitamin A','mcg'],vc:['Vitamin C','mg'],vd:['Vitamin D','mcg'],ve:['Vitamin E','mg'],vk:['Vitamin K','mcg'],b6:['Vitamin B6','mg'],b12:['Vitamin B12','mcg'],fol:['Folate','mcg'],ca:['Calcium','mg'],fe:['Iron','mg'],mg:['Magnesium','mg'],k:['Potassium','mg'],zn:['Zinc','mg']};
const MICRO=['va','vc','vd','ve','vk','b6','b12','fol','ca','fe','mg','k','zn'];
const MEALS=['Breakfast','Lunch','Dinner','Snacks and drinks'];
const LBKG=0.45359237;

/* ---------- foods ---------- */
const USDA=(window.FOOD_DATA?.rows||[]).map(r=>({name:r[0],detail:r[1],words:r[2],cat:window.FOOD_DATA.cats[r[3]],portions:r[4],per:Object.fromEntries(KEYS.map((k,i)=>[k,r[5][i]])),src:'usda'}));
const BY_NAME=new Map(USDA.map(f=>[f.detail||f.name,f]));
// Products you have scanned or typed in are searchable too.
const okFood=f=>f&&typeof f.name==='string'&&Array.isArray(f.portions)&&f.per&&typeof f.per==='object';
const myFoods=()=>{const v=store.get('fg.myfoods',[]);return Array.isArray(v)?v.filter(okFood):[]};
// Fast food and quick-service items, per serving, labelled with the chain and the year of its figures.
const ALIASES={"McDonald's":'mcd mc donalds','Burger King':'bk','Chick-fil-A':'chickfila chick fil a','KFC':'kentucky fried chicken',"Dunkin'":'dunkin donuts','In-N-Out Burger':'innout in n out',"Domino's":'dominos pizza',"Carl's Jr.":'carls junior'};
const MENU=(window.MENU_DATA?.rows||[]).map(([c,item,year,serving,v])=>{const chain=window.MENU_DATA.chains[c];
 return{name:`${chain}: ${item}`,chain,item,year,serving,cat:chain,words:`${chain} ${ALIASES[chain]||''} fast food restaurant`,portions:[['1 serving',100]],src:'menu',
  per:Object.fromEntries(['kcal','p','c','f','sugar','fiber','sat','na','caf'].map((k,i)=>[k,v[i]]).filter(([,x])=>x!=null))}});
const allFoods=()=>[...myFoods(),...USDA,...MENU];
// Restaurant, typed and photo entries are counted in servings; their weight is not known.
const byServing=f=>f.src==='menu'||f.src==='own';
function remember(food){store.set('fg.myfoods',[food,...myFoods().filter(f=>f.name!==food.name)].slice(0,100))}

/* ---------- search ---------- */
// Everyday foods that should lead their searches.
const STAPLES=new Set(['Coffee, brewed','Egg, whole, boiled or poached','Egg, whole, fried no added fat','Soft drink, cola','Soft drink, cola, diet','Milk, NFS','Rice, white, cooked, no added fat','Rice, brown, cooked, no added fat','Chicken breast, baked, broiled, or roasted, skin not eaten, from raw','Banana, raw','Apple, raw','Orange, raw','Bread, white','Bread, whole wheat','Water, tap','Oatmeal, regular or quick, made with water, no added fat','Yogurt, Greek, nonfat milk, plain','Peanut butter','Tea, hot, leaf, black','Orange juice, 100%, NFS','Chicken Alfredo pasta, restaurant','Fettuccine Alfredo, restaurant']);
const tokens=s=>Search.words(String(s).replace(/['’]/g,''));
const cache=new WeakMap();
function info(f){let c=cache.get(f);if(!c){const name=tokens(f.name);c={name,all:[...name,...tokens(`${f.detail||''} ${f.words||''} ${f.cat||''}`)],phrase:' '+name.join(' ')};cache.set(f,c)}return c}
let vocab=null;
function vocabulary(){if(!vocab){vocab=new Map();for(const f of allFoods())for(const w of info(f).all)vocab.set(w,(vocab.get(w)||0)+1)}return vocab}
// Edit distance with swapped letters, stopping once it passes max.
function distance(a,b,max){if(Math.abs(a.length-b.length)>max)return max+1;let two=[],one=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){const row=[i];for(let j=1;j<=b.length;j++){row[j]=Math.min(one[j]+1,row[j-1]+1,one[j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])row[j]=Math.min(row[j],two[j-2]+1)}
  if(Math.min(...row)>max)return max+1;two=one;one=row}
 return one[b.length]}
/* Words nobody's food uses are swapped for the closest one, so "alfrado" still finds Alfredo. */
function spell(q){const v=vocabulary(),list=[...v.keys()];return tokens(q).map(t=>{if(t.length<4||list.some(w=>w.startsWith(t)))return t;
 const max=t.length>6?2:1;let best=t,score=max+1,seen=0;for(const w of list){const d=distance(t,w,max);if(d<=max&&(d<score||d===score&&v.get(w)>seen)){best=w;score=d;seen=v.get(w)}}return best}).join(' ')}
function matches(t,list){const phrase=' '+t.join(' ');
 return list.map(f=>{const c=info(f);if(!t.every(x=>c.all.some(w=>w.startsWith(x))))return null;
  const inName=t.filter(x=>c.name.some(w=>w.startsWith(x))).length;
  // Names that hold what was typed come first, then plain everyday entries over long special ones.
  const score=(c.phrase.includes(phrase)?6:0)+(inName===t.length?5:inName)+(c.name[0]?.startsWith(t[0])?3:0)+(f.src==='menu'?(f.year-2013)*.1-2:f.src!=='usda'?4:0)+t.filter(x=>c.name.includes(x)).length*3+(STAPLES.has(f.name)&&c.name.slice(0,3).some(w=>w.startsWith(t[0]))?5:0)+(/\bNFS\b/.test(f.name)?2:0)-c.name.length*.3;
  return[f,score]}).filter(Boolean).sort((a,b)=>b[1]-a[1]||a[0].name.length-b[0].name.length).map(r=>r[0])}
function findFoods(q,list=allFoods()){const t=tokens(q);if(!t.length)return[];const hits=matches(t,list);return hits.length?hits:matches(tokens(spell(q)),list)}
const BEFORE=['chicken','shrimp','beef','turkey','grilled','fried','diet','iced'],AFTER=['sauce','pasta','salad','sandwich','soup','with cheese','latte','juice'];
// Longer searches built from what was typed, e.g. "alfredo" -> "chicken alfredo", "shrimp alfredo".
function foodPhrases(q,list=allFoods()){const t=tokens(q);if(!t.length)return[];const base=findFoods(q,list),typed=q.trim().toLowerCase();
 const make=(text,word)=>tokens(word).every(x=>t.includes(x))?null:{text,n:base.filter(f=>tokens(word).every(x=>info(f).name.includes(x))).length};
 // Wait for a whole word, and don't stack a second "chicken" or "fried" on the first.
 if(!vocabulary().has(t.at(-1)))return[];
 const before=BEFORE.some(w=>t.includes(w))?[]:BEFORE;
 return[...before.map(w=>make(`${w} ${typed}`,w)),...AFTER.map(w=>make(`${typed} ${w}`,w))].filter(p=>p&&p.n>1&&p.n<base.length).slice(0,5)}

/* ---------- today's log ---------- */
const dayKey=()=>'fg.food.'+new Date().toDateString();
// Entries saved by the first version of this page were short lists; turn them into the new shape.
const upgrade=m=>Array.isArray(m)?{n:String(m[0]),meal:MEALS[3],amount:'',t:{kcal:+m[1]||0,p:+m[2]||0,c:+m[3]||0,f:+m[4]||0},src:'own'}:m;
function readDay(){const d=store.get(dayKey(),{});return{items:(Array.isArray(d.items)?d.items:[]).map(upgrade).filter(m=>m&&typeof m.n==='string'&&m.t),glasses:+d.glasses||0}}
let today_=readDay(),shownDay=dayKey();
function saveDay(){if(!store.set(shownDay,today_))note('This browser is not saving the list, so it will be lost when you leave.')}
// Start a fresh sheet if the page was left open past midnight.
function freshDay(){if(dayKey()!==shownDay){today_=readDay();shownDay=dayKey()}}
const note=t=>{$('note').textContent=t};
const nutrientsFor=(food,grams)=>Object.fromEntries(KEYS.filter(k=>Number.isFinite(food.per[k])).map(k=>[k,food.per[k]*grams/100]));
const mealNow=()=>{const h=new Date().getHours();return MEALS[h<11?0:h<15?1:h<21?2:3]};
function addEntry(entry){freshDay();today_.items.push(entry);saveDay();renderDay()}
function addFood(food,grams,amount,meal){const entry={n:food.name,meal,amount,g:byServing(food)?undefined:Math.round(grams),t:nutrientsFor(food,grams),src:food.src};addEntry(entry);return entry}
function undoBar(text,entry){$('note').replaceChildren(text+' ',el('button',{type:'button',class:'mini',onclick:()=>{today_.items=today_.items.filter(x=>x!==entry);saveDay();renderDay();note('Removed.')}},'Undo'))}

const round=(v,k)=>['kcal','na','caf','mg','k','ca','va'].includes(k)||v>=20?Math.round(v):Math.round(v*10)/10;
const show=(v,k)=>`${round(v,k).toLocaleString('en-US')}${LABEL[k][1]?' '+LABEL[k][1]:''}`;
const facts=(t,keys)=>keys.map(k=>Number.isFinite(t[k])?`${LABEL[k][0].toLowerCase()} ${show(t[k],k)}`:null).filter(Boolean).join(', ');

/* The panel for choosing how much of a food to log. */
function choose(food){
 const amounts=food.portions.length?food.portions:[['100 g',100]];
 const counted=byServing(food);
 const size=el('select',{'aria-label':'Serving size'},...amounts.map(([l,g],i)=>el('option',{value:i},counted?(food.serving?`${l}: ${food.serving}`:l):l==='100 g'?l:`${l} (${Math.round(g)} g)`)),counted?null:el('option',{value:'g'},'grams'));
 const qty=el('input',{type:'number',min:'0.25',step:'any',value:1,inputmode:'decimal','aria-label':'How many'});
 const meal=el('select',{'aria-label':'Meal'},...MEALS.map(m=>el('option',{value:m},m)));meal.value=mealNow();
 const preview=el('p',{class:'preview','aria-live':'polite'});
 const grams=()=>{const n=+qty.value;return size.value==='g'?n:amounts[+size.value][1]*n};
 const update=()=>{const g=grams();preview.textContent=g>0&&g<=5000?`${facts(nutrientsFor(food,g),hidden()?['caf']:['kcal','p','c','f','sugar','na','caf'])||'Ready to add.'}`:'Enter an amount.'};
 size.onchange=()=>{if(size.value==='g')qty.value=Math.round(amounts[0][1]);else if(+qty.value>20)qty.value=1;update()};qty.oninput=update;
 $('pick').replaceChildren(...[el('h3',{},food.name),food.detail?el('p',{class:'src'},`USDA lists this as “${food.detail}”.`):null,
  food.src==='menu'?el('p',{class:'src'},`${food.chain} figures from ${food.year}${food.year<2020?'. Recipes may have changed since, so check the chain\u2019s current numbers if it matters':''}.`):null,
  el('div',{class:'row'},el('label',{},'How many',qty),el('label',{},'Serving',size),el('label',{},'Meal',meal)),preview,
  el('div',{class:'row'},el('button',{type:'button',class:'mini go',onclick:()=>{const g=grams();if(!(g>0&&g<=5000)){preview.textContent='Enter an amount first.';return}
    const amount=size.value==='g'?`${Math.round(g)} g`:`${+qty.value} × ${amounts[+size.value][0]}`,entry=addFood(food,g,amount,meal.value);
    $('pick').replaceChildren();$('q').value='';undoBar(`Added ${food.name}.`,entry)}},'Add to today'),
   el('button',{type:'button',class:'mini',onclick:()=>$('pick').replaceChildren()},'Cancel'))].filter(Boolean));
 update();$('pick').scrollIntoView({block:'nearest'})}

/* ---------- totals ---------- */
// Set by the diet planner: {kcal,p,c,f,...} or null. hidden() is true when numbers are switched off.
let targets=null,limits={},hideNumbers=false;
const hidden=()=>hideNumbers;
function meter(k,had,goal,isMax){const over=isMax&&had>goal;
 return el('div',{class:'meter'+(over?' over':'')},el('span',{},LABEL[k][0]),el('b',{},`${show(had,k)} ${isMax?'of at most':'of'} ${show(goal,k)}`),el('progress',{max:goal||1,value:Math.min(had,goal),'aria-label':`${LABEL[k][0]}: ${show(had,k)} ${isMax?'of at most':'of'} ${show(goal,k)}`}))}
function renderDay(){
 const sum=k=>today_.items.reduce((s,m)=>s+(+m.t[k]||0),0),missing=k=>today_.items.some(m=>!Number.isFinite(m.t[k]));
 $('ticket').replaceChildren(...MEALS.flatMap(meal=>{const items=today_.items.filter(m=>(MEALS.includes(m.meal)?m.meal:MEALS[3])===meal);if(!items.length)return[];
  const mp=items.reduce((s,m)=>s+(+m.t.p||0),0);return[el('h3',{},meal,hidden()||!mp?null:el('small',{class:'mp'},` ${Math.round(mp)} g protein`)),...items.map(m=>el('div',{class:'line'},el('span',{},m.n,m.amount?el('small',{},m.amount):null),el('span',{class:'dots'}),hidden()||!Number.isFinite(m.t.kcal)?null:el('span',{},Math.round(m.t.kcal)+' cal'),
    el('button',{type:'button',class:'mini','aria-label':'Remove '+m.n,onclick:()=>{today_.items.splice(today_.items.indexOf(m),1);saveDay();renderDay()}},'Remove')))]}));
 if(!today_.items.length)$('ticket').append(el('p',{},'Nothing logged yet today. Search for a food or drink, or scan a barcode.'));
 const big=hidden()?[]:['kcal','p','c','f'];
 $('totals').replaceChildren(...big.map(k=>targets?meter(k,sum(k),targets[k]):el('div',{class:'meter'},el('span',{},LABEL[k][0]),el('b',{},show(sum(k),k)))));
 const watch=hidden()?['caf','na']:['sugar','fiber','sat','na','caf'];
 $('watch').replaceChildren(...watch.map(k=>{const goal=k==='fiber'?targets?.fiber:limits[k];return goal?meter(k,sum(k),goal,k!=='fiber'):el('div',{class:'meter'},el('span',{},LABEL[k][0]),el('b',{},show(sum(k),k)))}));
 $('micro').replaceChildren(...MICRO.map(k=>{const goal=targets?.micro?.[k];return goal?meter(k,sum(k),goal):el('div',{class:'meter'},el('span',{},LABEL[k][0]),el('b',{},show(sum(k),k)))}));
 $('pnote')&&($('pnote').textContent=!hidden()&&targets?.p&&today_.items.length?`Protein works best spread out. About ${Math.round(targets.p/3)} g at each main meal gets you to ${Math.round(targets.p)} g.`:'');
 $('gaps').textContent=MICRO.some(missing)&&today_.items.length?'Some entries, such as scanned or typed foods, do not list every vitamin, so these totals may be low.':'';
 renderWater()}
function renderWater(){const goal=targets?.cups||8;
 $('oz').textContent=`${today_.glasses*8} oz today${targets?.cups?`, aiming for about ${goal*8} oz of water`:''}`;
 $('glasses').replaceChildren(...[...Array(Math.max(goal,Math.min(24,today_.glasses+1)))].map((_,i)=>el('button',{type:'button',class:'glass','aria-pressed':String(i<today_.glasses),'aria-label':`Set ${i+1} glasses`,onclick:()=>{freshDay();today_.glasses=today_.glasses===i+1?i:i+1;saveDay();renderWater()}})))}

/* ---------- saved meals ---------- */
const tplRead=()=>{const v=store.get('fg.mealtpl',[]);return(Array.isArray(v)?v:[]).filter(t=>t&&typeof t.name==='string'&&Array.isArray(t.items)&&t.items.length)};
function renderTpl(){const list=tplRead();$('tplmeal').replaceChildren(...MEALS.map(m=>el('option',{value:m},m)));
 $('tpls').replaceChildren(...list.map(t=>{const kcal=Math.round(t.items.reduce((s,m)=>s+(+m.t?.kcal||0),0));
  return el('div',{class:'line'},el('button',{type:'button',class:'mini go',onclick:()=>{freshDay();const meal=mealNow();for(const m of t.items)today_.items.push({...structuredClone(m),meal});saveDay();renderDay();$('tplmsg').textContent=`Added ${t.name}: ${t.items.length} item${t.items.length>1?'s':''}.`}},'Add '+t.name),
   el('span',{class:'dots'}),hidden()||!kcal?null:el('span',{},kcal+' cal'),
   el('button',{type:'button',class:'mini','aria-label':'Delete meal '+t.name,onclick:async()=>{if(await ask('Delete the saved meal "'+t.name+'"?','Delete')){store.set('fg.mealtpl',tplRead().filter(x=>x.id!==t.id));renderTpl()}}},'Delete'))}));
 if(!list.length)$('tpls').replaceChildren(el('p',{},'No saved meals yet. Log a meal, then save it here.'))}
$('tplsave').onclick=()=>{freshDay();const meal=$('tplmeal').value,items=today_.items.filter(m=>(MEALS.includes(m.meal)?m.meal:MEALS[3])===meal),name=$('tplname').value.replace(/[<>]/g,'').trim().slice(0,30);
 if(!items.length){$('tplmsg').textContent=`Nothing is logged under ${meal} yet.`;return}
 if(!name){$('tplmsg').textContent='Give the meal a name first.';$('tplname').focus();return}
 const all=tplRead();if(all.length>=20){$('tplmsg').textContent='You have 20 saved meals. Delete one to make room.';return}
 if(!store.set('fg.mealtpl',[...all,{id:Date.now().toString(36),name,items:items.slice(0,12).map(({n,amount,g,t,src})=>({n,amount,g,t,src}))}])){$('tplmsg').textContent='This browser would not save it.';return}
 $('tplname').value='';$('tplmsg').textContent=`Saved ${name}.`;renderTpl()};
renderTpl();
function initLog(){
 Search.attach($('q'),{list:allFoods,pick:f=>{$('q').value=f.name;choose(f)},find:findFoods,phrases:foodPhrases,small:f=>hidden()?f.cat||'yours':`${Math.round((f.per.kcal||0)*(f.portions[0]?.[1]||100)/100)} cal${f.src==='menu'?`, ${f.year} menu`:''}`,
  head:q=>{const t=tokens(q).join(' '),s=spell(q);return s!==t&&!matches(tokens(q),allFoods()).length?`Showing results for “${s}”`:'Foods and drinks'},none:'Nothing matches. Add it yourself below.',more:'matches. Type more to narrow them.'});
 $('own').onsubmit=ev=>{ev.preventDefault();const d=new FormData(ev.target),name=String(d.get('n')).trim();if(!name)return;
  const per={};for(const k of['kcal','p','c','f','sugar','na','caf']){const v=d.get(k);if(v!==''&&v!=null)per[k]=+v}
  // Typed numbers are for one serving, stored as if the serving weighed 100 g.
  const food={name,portions:[['1 serving',100]],per,src:'own'};remember(food);vocab=null;
  const entry=addFood(food,100,'1 serving',mealNow());ev.target.reset();undoBar(`Added ${name}.`,entry)};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){freshDay();renderDay()}})}
