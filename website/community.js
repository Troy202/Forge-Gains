// Community plans: upload your own routine, browse other people's, use or save them.
// With no account service configured, uploads stay on this device so the page can still be tried.
(()=>{
const UNITS=['reps','sec','min'];
const clamp=(v,max)=>Math.min(max,Math.max(1,Math.round(+v)||1));
/* What gets shared, and the only shape accepted back: nothing personal, only known exercises. */
function tidy(p){
 if(!p||!Array.isArray(p.days)||!p.days.length||p.days.length>14)return null;
 const days=p.days.map(d=>TYPES[d?.type]&&Array.isArray(d.items)?{type:d.type,items:d.items.filter(i=>byId[i?.id]).slice(0,20).map(i=>({id:i.id,sets:clamp(i.sets,20),reps:clamp(i.reps,200),unit:UNITS.includes(i.unit)?i.unit:'reps'}))}:null);
 if(days.some(d=>!d)||!days.some(d=>d.items.length))return null;
 return{equip:EQUIP[p.equip]?p.equip:'gym',goal:GOALS[p.goal]?p.goal:'general',mode:p.mode==='rolling'?'rolling':'week',days}}
const trainingDays=p=>p.days.filter(d=>d.type!=='rest').length;
const PRIVATE=/(https?:\/\/|www\.|\S+@\S+\.[a-z]{2,}|\d[\d ().-]{8,}\d)/i;
const teen=()=>{const born=+store.get('fg.birthyear',0),p=store.get('fg.profile',null);return born?new Date().getFullYear()-born<=18:store.get('fg.current',null)?.profile?.age==='teen'||!!p&&p.band==='10'&&p.under18!=='no'};
const starters=[[1,'week','general','Three days, whole body'],[2,'week','muscle','Upper and lower, four days'],[3,'week','strength','Push, pull, legs']]
 .filter(([s])=>SPLITS[s]).map(([s,mode,goal,title],n)=>({id:'starter'+n,author:'Forge Gains',title,about:`${SPLITS[s].name}. A starting point you can change on the Splits page.`,plan:tidy(makePlan(s,mode,'gym',goal)),starter:true}));
const local=()=>{const v=store.get('fg.shared',[]);return Array.isArray(v)?v.filter(x=>x&&typeof x.title==='string'&&tidy(x.plan)):[]};
let online=[],mine=new Set();
const say=(id,t)=>{$(id).textContent=t};

function use(entry){return ask(`Use “${entry.title}” as your routine? Your current one is saved on the Splits page.`,'Use it').then(yes=>{if(!yes)return;
 const old=store.get('fg.current',null),all=store.get('fg.plans',{});if(validPlan(old)){all['Before '+entry.title.slice(0,30)]=old;store.set('fg.plans',all)}
 store.set('fg.current',asPlan(entry));say('listmsg',`“${entry.title}” is now your routine. Open Log to start it.`)})}
function asPlan(entry){const p=structuredClone(tidy(entry.plan));if(teen()&&WEIGHT_GOALS.includes(p.goal))p.goal='general';
 return{...p,split:-1,name:entry.title.slice(0,40),start:today()}}
function keepCopy(entry){const all=store.get('fg.plans',{});all[entry.title.slice(0,40)]=asPlan(entry);store.set('fg.plans',all);say('listmsg',`Saved “${entry.title}” to your splits.`)}

function card(entry){
 const p=tidy(entry.plan);if(!p)return null;
 const isMine=entry.local||mine.has(entry.id);
 const button=(t,run)=>el('button',{type:'button',class:'mini',onclick:run},t);
 return el('article',{class:'note'},el('h3',{},entry.title),el('p',{},`By ${entry.author}. ${trainingDays(p)} training days. ${EQUIP[p.equip]}.`),entry.about?el('p',{},entry.about):null,
  el('details',{},el('summary',{},'See the days'),...p.days.map((d,i)=>el('div',{},el('b',{},`${p.mode==='week'&&p.days.length===7?WEEKDAYS[i]:'Day '+(i+1)}: ${TYPES[d.type].name}`),d.items.length?el('ul',{},...d.items.map(x=>el('li',{},`${byId[x.id].name}, ${x.sets} x ${x.reps} ${x.unit}`))):null))),
  el('div',{class:'row'},button('Use this plan',()=>use(entry)),button('Save a copy',()=>keepCopy(entry)),
   isMine?button('Delete',()=>remove(entry)):null,
   !entry.starter&&!entry.local&&!mine.has(entry.id)?button('Report',()=>report(entry)):null))}
function render(){
 const word=$('find').value.trim().toLowerCase(),days=+$('dayfilter').value;
 const all=[...local().map(x=>({...x,local:true})),...online,...starters];
 const shown=all.filter(e=>{const p=tidy(e.plan);if(!p||days&&trainingDays(p)!==days)return false;
  return!word||`${e.title} ${e.author} ${e.about} ${p.days.flatMap(d=>d.items.map(i=>byId[i.id].name)).join(' ')}`.toLowerCase().includes(word)});
 $('list').replaceChildren(...shown.map(card).filter(Boolean));
 if(!shown.length)$('list').append(el('p',{},'No plans match that.'))}

async function load(){
 if(!ready){say('state','Public sharing is not switched on yet. Plans you upload now stay on this device, and only you can see them.');render();return}
 say('state',signedIn()?'':'Sign in on the Account page to upload or report plans. Anyone can browse.');
 try{online=(await api('/rest/v1/shared_plans?select=id,author,title,about,plan&order=created_at.desc&limit=100'))||[];
  if(signedIn()){const t=await token();mine=new Set((await api('/rest/v1/rpc/my_shared_plans',{method:'POST',token:t,body:{}}))||[]);await adminList(t)}}
 catch{say('listmsg','Community plans could not be loaded. Check your connection.')}
 render()}
async function adminList(t){
 const status=await api('/rest/v1/rpc/my_status',{method:'POST',token:t,body:{}}).catch(()=>null);if(!status?.admin)return;
 const rows=await api('/rest/v1/rpc/admin_reported_plans',{method:'POST',token:t,body:{}}).catch(()=>null);if(!rows)return;
 $('admin').hidden=false;
 const decide=async(id,keep)=>{if(!keep&&!await ask('Remove this plan for everyone? This cannot be undone.','Remove it'))return;await api('/rest/v1/rpc/admin_review_plan',{method:'POST',token:await token(),body:{target:id,keep}});await load()};
 $('reported').replaceChildren(...rows.map(r=>el('article',{class:'note'},el('h3',{},r.title),el('p',{},`By ${r.author}. ${r.reports} report${r.reports>1?'s':''}${r.hidden?', hidden':''}.`),el('p',{},r.about),el('div',{class:'row'},el('button',{type:'button',class:'mini',onclick:()=>decide(r.id,true)},'Keep it'),el('button',{type:'button',class:'mini',onclick:()=>decide(r.id,false)},'Remove')))));
 if(!rows.length)$('reported').append(el('p',{},'Nothing has been reported.'))}

async function remove(entry){
 if(!await ask(`Delete “${entry.title}”?`,'Delete it'))return;
 if(entry.local)store.set('fg.shared',local().filter(x=>x.id!==entry.id));
 else try{await api('/rest/v1/shared_plans?id=eq.'+encodeURIComponent(entry.id),{method:'DELETE',token:await token()});online=online.filter(x=>x.id!==entry.id)}catch{say('listmsg','That could not be deleted. Try again.');return}
 say('listmsg','Deleted.');render()}
async function report(entry){
 if(!signedIn()){say('listmsg','Sign in on the Account page to report a plan.');return}
 if(!await ask(`Report “${entry.title}” as unsafe or inappropriate?`,'Report it'))return;
 try{await api('/rest/v1/plan_reports',{method:'POST',token:await token(),headers:{Prefer:'return=minimal'},body:{plan_id:entry.id}});say('listmsg','Thank you. It has been reported.')}
 catch(e){say('listmsg',e.status===409?'You have already reported that one.':'The report did not go through. Try again.')}}

function sources(){const current=store.get('fg.current',null),saved=store.get('fg.plans',{});
 return[...(validPlan(current)?[['My current routine',current]]:[]),...Object.entries(saved).filter(([,p])=>validPlan(p))]}
$('source').append(...sources().map(([n],i)=>el('option',{value:i},n)));
if(!$('source').length)$('source').append(el('option',{value:''},'Build a plan first'));
$('born').value=store.get('fg.birthyear','');
$('dayfilter').append(...[1,2,3,4,5,6,7].map(n=>el('option',{value:n},n)));
$('find').oninput=render;$('dayfilter').onchange=render;
$('share').onsubmit=async ev=>{ev.preventDefault();
 const chosen=sources()[$('source').value],plan=chosen&&tidy(chosen[1]),title=$('title').value.trim(),author=$('author').value.trim(),about=$('about').value.trim(),born=+$('born').value;
 const problem=!plan?'Build a plan on Splits or My plan first.':title.length<3?'Give the plan a name of at least 3 letters.':author.length<2?'Add a nickname to show.':
  !(born>=1900&&new Date().getFullYear()-born>=14)?'Uploading starts from the year you turn 14.':PRIVATE.test(`${author} ${title} ${about}`)?'Take out links, email addresses and phone numbers.':!$('agree').checked?'Tick the box to confirm there is nothing personal in it.':'';
 if(problem){say('sharemsg',problem);return}
 if(!ready){store.set('fg.shared',[{id:'local'+Date.now(),title,author,about,plan},...local()].slice(0,10));say('sharemsg','Saved on this device. It will not be visible to others until public sharing is switched on.')}
 else{if(!signedIn()){say('sharemsg','Sign in on the Account page first.');return}
  say('sharemsg','Uploading.');
  try{await api('/rest/v1/shared_plans',{method:'POST',token:await token(),headers:{Prefer:'return=minimal'},body:{birth_year:born,author,title,about,plan}});say('sharemsg','Your plan is up for everyone to see.')}
  catch(e){say('sharemsg',/ten plans/.test(e.message)?'You can have 10 plans up. Delete one first.':'That did not upload. Check the text and try again.');return}}
 store.set('fg.birthyear',born);$('title').value='';$('about').value='';$('agree').checked=false;await load()};
window.Community={tidy};
load();
})();
