let plan=loadPlan(),offset=0,undo=null;
const say=t=>{$('status').textContent=t;$('hint').textContent=t};
function commit(){savePlan(plan);render()}
function replacePlan(next,msg){undo=structuredClone(plan);plan=next;offset=0;commit();say(msg)}
for(const[k,v]of Object.entries(EQUIP))$('equip').append(el('option',{value:k},v));
for(const[k,v]of Object.entries(GOALS))if(!(plan.profile?.age==='teen'&&WEIGHT_GOALS.includes(k)))$('goal').append(el('option',{value:k},`${v[0]} (${v[1]} x ${v[2]})`));
$('mode').onchange=()=>replacePlan(plan.split<0?{...plan,mode:$('mode').value}:{...makePlan(plan.split,$('mode').value,plan.equip,plan.goal,plan.profile),start:plan.start},'Schedule changed. Undo brings your old days back.');
$('equip').onchange=()=>replacePlan({...plan,equip:$('equip').value,days:refill({...plan,equip:$('equip').value})},'Exercises refilled for your equipment. Undo brings the old ones back.');
$('goal').onchange=()=>{plan.goal=$('goal').value;plan.days.forEach(d=>d.items=d.items.map(i=>byId[i.id].category==='cardio'?i:newItem(byId[i.id],plan.goal,plan.profile)));commit()};
$('start').onchange=()=>{if($('start').value){plan.start=$('start').value;offset=0;commit()}};
$('tools').append(
 barbell('Shuffle exercises',()=>{const n=1+Math.floor(Math.random()*6);replacePlan({...plan,days:refill(plan,n)},'Shuffled. Undo brings the old exercises back.')}),
 barbell('Undo',()=>{if(!undo){say('Nothing to undo yet.');return}[plan,undo]=[undo,plan];commit();say('Restored.')}),
 barbell('Copy as text',async()=>{const t=asText();try{await navigator.clipboard.writeText(t);say('Copied.')}catch{$('text').hidden=false;$('text').value=t;$('text').select();say('Select the text below and copy it.')}}));
const asText=()=>`Forge Gainz: ${splitName(plan)}\n`+plan.days.map((d,i)=>`\n${dayLabel(plan,i)}: ${TYPES[d.type].name}\n`+d.items.map(x=>`  ${byId[x.id].name}  ${x.sets} x ${x.reps} ${x.unit}\n`).join('')).join('');
function move(i,step){const j=i+step;[plan.days[i],plan.days[j]]=[plan.days[j],plan.days[i]];commit()}
function dayCard(d,i){
 const type=el('select',{'aria-label':`Type of ${dayLabel(plan,i)}`,onchange:ev=>{undo=structuredClone(plan);const t=ev.target.value;plan.days[i]={type:t,items:dayItems({type:t},plan,plan.days.filter((x,k)=>k<i&&x.type===t).length)};commit()}},...Object.entries(TYPES).map(([k,v])=>el('option',{value:k},v.name)));
 type.value=d.type;
 const items=d.items.map((x,n)=>{const e=byId[x.id];
  const num=(key,max,label)=>el('input',{type:'number',min:1,max,value:x[key],'aria-label':`${label} for ${e.name}`,onchange:ev=>{x[key]=Math.min(max,Math.max(1,Math.round(+ev.target.value)||1));commit()}});
  return el('div',{class:'item'},el('span',{},e.name,tierTag(e)),el('button',{class:'mini','aria-label':'Remove '+e.name,onclick:()=>{d.items.splice(n,1);commit()}},'Remove'),
   el('span',{},num('sets',20,'Sets'),'x',num('reps',200,x.unit==='reps'?'Reps':'Time'),x.unit),
   el('span',{},el('button',{class:'mini',onclick:()=>pick(e.muscles[0],c=>{d.items[n]=newItem(c,plan.goal,plan.profile);commit()},'Swap '+e.name,d.items)},'Swap'),el('button',{class:'mini',onclick:()=>show(e)},'Watch')))});
 const rolling=plan.mode==='rolling';
 return el('div',{class:'daycard'+(d.type==='rest'?' rest':'')},
  el('header',{},el('b',{},dayLabel(plan,i)),
   el('button',{class:'mini',disabled:i===0,'aria-label':`Move ${dayLabel(plan,i)} earlier`,onclick:()=>move(i,-1)},'Earlier'),
   el('button',{class:'mini',disabled:i===plan.days.length-1,'aria-label':`Move ${dayLabel(plan,i)} later`,onclick:()=>move(i,1)},'Later'),
   rolling?el('button',{class:'mini',disabled:plan.days.length===1,onclick:()=>{undo=structuredClone(plan);plan.days.splice(i,1);commit()}},'Delete day'):null),
  type,...items,
  d.type!=='rest'?el('p',{},el('button',{class:'mini',onclick:()=>pick('',c=>{d.items.push(newItem(c,plan.goal,plan.profile));commit()},'Add to '+dayLabel(plan,i),d.items)},'Add exercise'),' ',el('a',{class:'mini warm',href:'warmup.html?day='+i},'Warm up and stretch')):null)}
function show(e){$('dlg').replaceChildren(el('h3',{},e.name),el('p',{},tierTag(e)),demo(e),el('ol',{},...e.steps.map(s=>el('li',{},s))),barbell('Close',()=>$('dlg').close()));$('dlg').showModal()}
function pick(muscle,done,title,skip=[]){
 const q=el('input',{type:'search',placeholder:'Search by name','aria-label':'Search exercises'}),m=el('select',{'aria-label':'Muscle'},el('option',{value:''},'Any muscle'),...[...new Set(EX.flatMap(e=>e.muscles))].sort().map(v=>el('option',{value:v},cap(v)))),list=el('div',{class:'results'});
 m.value=muscle;
 // Familiar lifts first.
 const common=new Set(Object.values(POOL).flat());
 const pool=()=>EX.filter(e=>usable(e,plan.equip)&&!skip.some(x=>x.id===e.id)&&(!m.value||e.muscles.includes(m.value))).sort((a,b)=>common.has(b.id)-common.has(a.id));
 const run=()=>{const hits=Search.find(q.value,pool());
  list.replaceChildren(...hits.slice(0,30).map(e=>el('button',{class:'mini',onclick:()=>{$('dlg').close();done(e)}},e.name)),el('p',{},hits.length>30?`${hits.length-30} more. Type to narrow the list.`:hits.length?'':'Nothing matches with your equipment.'))};
 q.oninput=m.onchange=run;$('dlg').replaceChildren(el('h3',{},title),el('div',{class:'row'},q,m,barbell('Close',()=>$('dlg').close())),list);Search.attach(q,{list:pool,pick:e=>{$('dlg').close();done(e)}});run();$('dlg').showModal()}
function volume(){const sum={};for(const d of plan.days)for(const x of d.items){const e=byId[x.id];if(e.category!=='cardio')for(const m of e.muscles)sum[m]=(sum[m]||0)+x.sets}
 const k=plan.mode==='week'?1:7/plan.days.length;const rows=Object.entries(sum).map(([m,v])=>[m,Math.round(v*k)]).sort((a,b)=>b[1]-a[1]);
 const max=Math.max(1,...rows.map(r=>r[1]));
 $('volume').replaceChildren(...rows.map(([m,v])=>{const bar=el('span');bar.style.width=v/max*100+'%';return el('div',{class:'meter'},el('b',{},cap(m)),bar,el('i',{},v+' sets'))}));
 if(!rows.length)$('volume').append(el('p',{},'No exercises yet. Add a training day to see your sets.'))}
function calendar(){
 const [y,mo,dd]=plan.start.split('-').map(Number),start=new Date(y,mo-1,dd);
 const monday=new Date(start);monday.setDate(start.getDate()-(start.getDay()+6)%7+offset*28);
 const cells=WEEKDAYS.map(w=>el('div',{class:'head'},w.slice(0,3)));
 for(let n=0;n<28;n++){const d=new Date(monday);d.setDate(monday.getDate()+n);
  // Count whole calendar days, ignoring daylight saving shifts.
  const since=Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(y,mo-1,dd))/864e5);
  const day=since<0?null:plan.days[plan.mode==='week'?(d.getDay()+6)%7:since%plan.days.length];
  cells.push(el('div',{class:(day&&day.type!=='rest'?'on':'')+(d.toDateString()===new Date().toDateString()?' now':'')},el('b',{},d.toLocaleDateString('en-US',{month:'short',day:'numeric'})),day?TYPES[day.type].name:''))}
 $('cal').replaceChildren(...cells);
 const end=new Date(monday);end.setDate(end.getDate()+27);const f=d=>d.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});
 $('calnav').replaceChildren(barbell('Earlier',()=>{offset--;calendar()}),el('b',{},`${f(monday)} to ${f(end)}`),barbell('Later',()=>{offset++;calendar()}))}
function saved(){const all=store.get('fg.plans',{});
 $('saved').replaceChildren(...Object.keys(all).map(n=>el('span',{},barbell(n,()=>{if(validPlan(all[n]))replacePlan(structuredClone(all[n]),'Loaded '+n+'.')}),el('button',{class:'mini','aria-label':'Delete '+n,onclick:()=>{delete all[n];store.set('fg.plans',all);saved()}},'Delete'))));
 if(!Object.keys(all).length)$('saved').append(el('span',{},'No saved splits yet. Name this one and save it to compare later.'))}
$('savebar').append(barbell('Save split',()=>{const n=$('name').value.trim();if(!n){say('Type a name first.');return}const all=store.get('fg.plans',{});all[n]=structuredClone(plan);say(store.set('fg.plans',all)?'Saved '+n+'.':'This browser would not save it.');saved()}));
function render(){
 $('note').textContent=plan.block?`This routine ${plan.block.every?'changes some exercises every '+(plan.block.every===1?'week':'two weeks'):'keeps the same exercises'} and eases off every ${plan.block.weeks} weeks. The days below show week 1; the workout log shows the current week.`:plan.equip==='body'?'Bodyweight choices for back and shoulders are limited, so some days are shorter. A pull-up bar is needed for several of them.':'';
 $('presets').replaceChildren(...SPLITS.map((s,i)=>el('button',{class:'preset','aria-pressed':String(i===plan.split),onclick:()=>replacePlan({...makePlan(i,plan.mode,plan.equip,plan.goal,plan.profile),start:plan.start},`${s.name} loaded. Undo brings your last split back.`)},el('b',{},s.name),s.about)));
 $('mode').value=plan.mode;$('equip').value=plan.equip;$('goal').value=plan.goal;$('start').value=plan.start;
 $('days').replaceChildren(...plan.days.map(dayCard));
 if(plan.mode==='rolling'&&plan.days.length<14)$('days').append(el('div',{class:'daycard rest'},barbell('Add a day',()=>{plan.days.push({type:'rest',items:[]});commit()})));
 volume();calendar()}
render();saved();
