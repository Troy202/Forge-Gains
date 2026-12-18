// Wall calendar: a month of workouts, runs and notes. Notes stay in this browser.
(()=>{
const I=Iron,KG=I.KG,unit=store.get('fg.unit','lb')==='kg'?'kg':'lb',runUnit=store.get('fg.rununit','mi')==='km'?'km':'mi';
const num=n=>Math.round(n).toLocaleString('en-US'),showLb=lb=>`${num(unit==='kg'?lb*KG:lb)} ${unit}`;
const today=I.iso(new Date()),minor=isMinor(),diet=store.get('fg.diet',null),noNumbers=minor||!!diet?.health?.includes?.('eating');
const dist=m=>runUnit==='km'?`${(m/1000).toFixed(1)} km`:`${(m/1609.344).toFixed(1)} mi`;
let D=I.read(),days=I.byDay(D);
const plan=validPlan(store.get('fg.current',null))?store.get('fg.current'):null;
const qs=new URLSearchParams(location.search);
let year=new Date().getFullYear(),month=new Date().getMonth();
{const m=/^(\d{4})-(\d\d)$/.exec(qs.get('m')||'')||/^(\d{4})-(\d\d)-\d\d$/.exec(qs.get('d')||'');if(m&&+m[2]>=1&&+m[2]<=12){year=+m[1];month=+m[2]-1}}
const planOn=iso=>{if(!plan||iso<plan.start)return null;const i=dayIndexOn(plan,I.parse(iso)),x=plan.days[i];return x&&x.type?{i,type:x.type,name:TYPES[x.type]?.name||x.type,rest:x.type==='rest'}:null};
const longDay=iso=>I.parse(iso).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
const label=s=>String(s.day||'').split(': ').pop()||'Lift';
const setText=(x,u)=>x.sets.filter(t=>t.done).map(t=>x.kind==='reps'?(+t.w?`${t.w}\u00d7${t.r}`:`${t.r} reps`):`${t.r} ${x.kind==='sec'?'sec':'min'}`).join(', ');
const MOOD={rough:'Rough',meh:'Meh',fine:'Fine',good:'Good',great:'Great'};

/* ---------- the month ---------- */
const heads=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
$('heads').replaceChildren(...heads.map(h=>el('th',{scope:'col'},h)));
{const g=$('rays');for(let i=0;i<9;i++){const a=(-80+i*20)*Math.PI/180;g.append(Object.assign(document.createElementNS('http://www.w3.org/2000/svg','line'),{}));const l=g.lastChild;l.setAttribute('x1',470);l.setAttribute('y1',150);l.setAttribute('x2',470+Math.sin(a)*400);l.setAttribute('y2',150-Math.cos(a)*400)}}
function describe(iso){const v=days.get(iso),n=D.notes[iso],p=planOn(iso),bits=[];
 if(v?.sessions.length)bits.push(v.sessions.length>1?`${v.sessions.length} workouts`:label(v.sessions[0])+' workout');
 if(v?.runs.length)bits.push(`ran ${dist(v.runM)}`);if(v?.daily)bits.push('daily workout');if(n)bits.push('has a note');
 if(!bits.length&&p&&!p.rest)bits.push('planned: '+p.name);return`${longDay(iso)}${bits.length?': '+bits.join(', '):''}${iso===today?', today':''}`}
function draw(dir){const first=new Date(year,month,1),lead=(first.getDay()+6)%7,dim=new Date(year,month+1,0).getDate(),key=`${year}-${String(month+1).padStart(2,'0')}`;
 $('mtitle').textContent=`${I.MONTHS[month]} ${year}`;const season=I.seasonOf(month)[0];$('season').textContent=season;$('paper').dataset.season=season;
 const maxVol=Math.max(1,...[...days.values()].filter(v=>v.date.startsWith(key)).map(v=>v.vol));
 const cells=[];for(let i=0;i<lead;i++)cells.push(null);for(let d=1;d<=dim;d++)cells.push(d);while(cells.length%7)cells.push(null);
 const rows=[];
 for(let r=0;r<cells.length;r+=7)rows.push(el('tr',{},...cells.slice(r,r+7).map(d=>{if(!d)return el('td',{});
  const iso=`${key}-${String(d).padStart(2,'0')}`,v=days.get(iso),p=planOn(iso),lifted=!!v?.sessions.length,h=lifted?Math.max(.18,v.vol/maxVol):v?.runs.length||v?.daily?.1:0,marks=[];
  if(lifted)marks.push(el('span',{class:'k lift'},v.sessions.length>1?`Lift x${v.sessions.length}`:label(v.sessions[0])));
  if(v?.runs.length)marks.push(el('span',{class:'k run'},dist(v.runM)));if(v?.daily)marks.push(el('span',{class:'k dh'},'Daily'));
  if(!marks.length&&p&&!p.rest)marks.push(el('span',{class:'k plan'},p.name));
  const b=el('button',{type:'button',class:'d'+(iso===today?' now':'')+(h>.55?' heavy':''),'data-date':iso,'aria-label':describe(iso),onclick:()=>openDay(iso)},el('span',{class:'n'},String(d)),el('span',{class:'marks'},...marks),D.notes[iso]?el('i',{class:'fold','aria-hidden':'true'}):null);
  b.style.setProperty('--h',h.toFixed(2));return el('td',{},b)})));
 $('grid').tBodies[0].replaceChildren(...rows);
 if(dir&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const p=$('paper');p.classList.remove('flip-next','flip-prev');void p.offsetWidth;p.classList.add(dir>0?'flip-next':'flip-prev')}
 sums(key);insights()}
function sums(key){const s=LedgerLib.monthStats(D,key,today,days),notes=Object.keys(D.notes).filter(k=>k.startsWith(key)),en=notes.map(k=>D.notes[k].energy).filter(Boolean);
 const box=[[s.trained,'training days'],[showLb(s.vol),'moved'],[(s.runM/(runUnit==='km'?1000:1609.344)).toFixed(1),`${runUnit} run`],[notes.length,'notes']];
 if(en.length>=3)box.push([(en.reduce((a,b)=>a+b,0)/en.length).toFixed(1)+' of 5','average energy']);
 $('sums').replaceChildren(...box.map(([a,b])=>el('div',{},el('b',{},String(a)),el('small',{},b))))}
function insights(){const out=[],avg=a=>a.reduce((x,y)=>x+y,0)/a.length,notes=D.notes;
 const w=[...days.values()].filter(v=>v.sessions.length&&notes[v.date]?.sleep),hi=w.filter(v=>notes[v.date].sleep>=7),lo=w.filter(v=>notes[v.date].sleep<7);
 if(hi.length>=3&&lo.length>=3){const a=avg(hi.map(v=>v.vol)),b=avg(lo.map(v=>v.vol));if(b>0){const ch=Math.round((a-b)/b*100);if(Math.abs(ch)>=8)out.push(`On training days after 7 or more hours of sleep, you moved about ${Math.abs(ch)}% ${ch>0?'more':'less'} weight than after less sleep (${hi.length} days against ${lo.length}).`)}}
 const tr=Object.keys(notes).filter(k=>notes[k].energy&&days.get(k)?.sessions.length),rest=Object.keys(notes).filter(k=>notes[k].energy&&!days.get(k)?.sessions.length);
 if(tr.length>=4&&rest.length>=4){const a=avg(tr.map(k=>notes[k].energy)),b=avg(rest.map(k=>notes[k].energy));if(Math.abs(a-b)>=.5)out.push(`Your energy notes average ${a.toFixed(1)} on training days and ${b.toFixed(1)} on rest days.`)}
 $('insights').replaceChildren(...out.map(t=>el('p',{class:'insight'},t)),...(out.length?[el('p',{class:'src'},'Patterns in your own notes. They are not medical advice, and a few days is a small sample.')]:[]))}
$('prev').onclick=()=>{month--;if(month<0){month=11;year--}draw(-1)};
$('next').onclick=()=>{month++;if(month>11){month=0;year++}draw(1)};
$('today').onclick=()=>{const n=new Date();year=n.getFullYear();month=n.getMonth();draw(0);document.querySelector('.d.now')?.focus()};

/* ---------- one day ---------- */
function openDay(iso){const d=$('day'),v=days.get(iso),p=planOn(iso),f=I.foodOf(iso),n={...(D.notes[iso]||{})},future=iso>today,kids=[];
 kids.push(el('h3',{},longDay(iso)));
 if(p)kids.push(el('p',{class:'sub'},p.rest?'Your plan: a rest day.':`Your plan: ${p.name}.`),iso===today&&!p.rest?el('a',{class:'mini',href:`log.html?day=${p.i}`,style:'text-decoration:none;display:inline-block'},'Open this workout'):null);
 for(const s of v?.sessions||[]){const t=s.began?new Date(s.began).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}):'';
  kids.push(el('h4',{},s.day||'Workout'),el('p',{class:'sub'},[t,s.mins?`${s.mins} min`:'',`${I.doneSets(s)} sets`,showLb(I.volLb(s))+' moved'].filter(Boolean).join(', ')),
   el('ul',{},...s.ex.filter(x=>x&&byId[x.id]&&x.sets.some(t=>t.done)).map(x=>el('li',{},`${byId[x.id].name}: ${setText(x)}${x.kind==='reps'&&x.sets.some(t=>+t.w)?' '+s.unit:''}${x.feel?`, felt ${{easy:'easy',good:'solid',hard:'like a grind'}[x.feel]}`:''}`))))}
 for(const r of v?.runs||[])kids.push(el('h4',{},'Run'),el('p',{class:'sub'},`${dist(r.m)} in ${runTime(r.s)}`));
 if(v?.daily)kids.push(el('h4',{},'Daily workout'),el('p',{class:'sub'},`${v.daily.title||'Daily'}: ${v.daily.kind==='time'?runTime(v.daily.score):v.daily.score+' reps'}`));
 if(f.glasses||f.items)kids.push(el('h4',{},'Food and water'),el('p',{class:'sub'},[f.glasses?`${f.glasses} glass${f.glasses>1?'es':''} of water`:'',f.items?`${f.items} food${f.items>1?'s':''} logged`:'',!noNumbers&&f.kcal?`${num(f.kcal)} calories`:''].filter(Boolean).join(', ')));
 if(!v&&!f.glasses&&!f.items)kids.push(el('p',{class:'sub'},future?'Nothing yet. This day is still ahead.':'Nothing logged this day.'));
 if(!future){
  const pills=(key,max,lab)=>{const box=el('div',{class:'pills'});for(let i=1;i<=max;i++)box.append(el('button',{type:'button','aria-pressed':String(n[key]===i),'aria-label':`${lab} ${i} of ${max}`,onclick:()=>{n[key]=n[key]===i?0:i;for(const b of box.children)b.setAttribute('aria-pressed',String(n[key]===+b.textContent))}},String(i)));return box};
  const mood=el('div',{class:'pills'});for(const[k,t]of Object.entries(MOOD))mood.append(el('button',{type:'button','data-k':k,'aria-pressed':String(n.mood===k),onclick:()=>{n.mood=n.mood===k?'':k;for(const b of mood.children)b.setAttribute('aria-pressed',String(n.mood===b.dataset.k))}},t));
  const sleep=el('select',{'aria-label':'Hours slept'},el('option',{value:''},'Not sure'),...Array.from({length:25},(_,i)=>4+i*.5).map(h=>el('option',{value:h},h+' hours')));sleep.value=n.sleep?String(n.sleep):'';sleep.onchange=()=>{n.sleep=+sleep.value||0};
  const text=el('textarea',{maxlength:280,'aria-label':'Note',placeholder:'How did it go? Sleep, food, mood, aches, anything.'});text.value=n.text||'';text.oninput=()=>{n.text=text.value;count.textContent=`${280-text.value.length} left`};
  const count=el('small',{class:'src'},`${280-(n.text||'').length} left`);
  const e1=pills('energy',5,'Energy'),s1=pills('sore',5,'Soreness');
  kids.push(el('h4',{},'Your note'),el('p',{class:'src'},'Stays in this browser. Nothing is uploaded.'),
   el('label',{},'Hours slept',sleep),el('fieldset',{},el('legend',{},'Energy (1 low, 5 high)'),e1),el('fieldset',{},el('legend',{},'Soreness (1 none, 5 a lot)'),s1),el('fieldset',{},el('legend',{},'Mood'),mood),text,count,
   el('div',{class:'row'},barbell('Save note',()=>save(iso,n,d)),D.notes[iso]?el('button',{type:'button',class:'mini',onclick:async()=>{if(await ask('Delete this note?','Delete it')){const all=store.get('fg.notes',{});delete all[iso];store.set('fg.notes',all);d.close();refresh()}}},'Delete note'):null,el('button',{type:'button',class:'mini',onclick:()=>d.close()},'Close')))}
 else kids.push(el('div',{class:'row'},el('button',{type:'button',class:'mini',onclick:()=>d.close()},'Close')));
 d.replaceChildren(...kids.filter(Boolean));d.onclose=()=>document.querySelector(`.d[data-date="${iso}"]`)?.focus();d.showModal()}
function save(iso,n,d){const all=store.get('fg.notes',{}),o=all&&typeof all==='object'&&!Array.isArray(all)?all:{};
 const empty=!n.sleep&&!n.energy&&!n.sore&&!n.mood&&!String(n.text||'').trim();
 if(empty)delete o[iso];else o[iso]={sleep:n.sleep||0,energy:n.energy||0,sore:n.sore||0,mood:n.mood||'',text:String(n.text||'').trim().slice(0,280)};
 if(!store.set('fg.notes',o)){alert_('This browser would not save the note.');return}
 d.close();refresh();try{LedgerLib.syncBadges(D,today)}catch{}}
const alert_=t=>{$('icsmsg').textContent=t};
function refresh(){D=I.read();days=I.byDay(D);draw(0)}

/* ---------- calendar file ---------- */
const esc=t=>String(t).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
const fold=l=>{const out=[];while(l.length>70){out.push(l.slice(0,70));l=' '+l.slice(70)}out.push(l);return out.join('\r\n')};
const stamp=(d,h,m)=>`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}T${String(h).padStart(2,'0')}${String(m).padStart(2,'0')}00`;
function icsText({start,weeks,time,len,rem}){const[h,m]=time.split(':').map(Number),L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Forge Gainz//Training plan//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH'],now=new Date().toISOString().replace(/[-:]|\.\d{3}/g,''),ev=[];
 for(let k=0;k<weeks*7;k++){const iso=I.addDays(start,k),p=planOn(iso);if(!p||p.rest)continue;
  const date=I.parse(iso),end=new Date(date.getFullYear(),date.getMonth(),date.getDate(),h,m+len),sd=sessionDay(plan,p.i,weekOf(plan,date));
  const items=(sd.items||[]).filter(x=>byId[x.id]).map(x=>`${byId[x.id].name}: ${x.unit==='min'?x.reps+' min':x.sets+' x '+x.reps+(x.unit==='sec'?' sec':'')}`);
  L.push('BEGIN:VEVENT',`UID:fg-${iso}-${p.i}@forge-gainz.local`,`DTSTAMP:${now}`,`DTSTART:${stamp(date,h,m)}`,`DTEND:${stamp(end,end.getHours(),end.getMinutes())}`,`SUMMARY:${esc('Forge Gainz: '+p.name)}`,`DESCRIPTION:${esc(items.join('\n')||p.name)}`);
  if(rem)L.push('BEGIN:VALARM',`TRIGGER:-PT${rem}M`,'ACTION:DISPLAY','DESCRIPTION:Workout soon','END:VALARM');
  L.push('END:VEVENT');ev.push(iso)}
 L.push('END:VCALENDAR');return{text:L.map(fold).join('\r\n')+'\r\n',count:ev.length}}
window.CalendarFile={icsText};
$('icsstart').value=today;$('icsstart').min=today;$('icslen').value=plan?.profile?.mins>=15&&plan.profile.mins<=240?plan.profile.mins:60;
for(let w=1;w<=8;w++)$('icsweeks').append(el('option',{value:w},`${w} week${w>1?'s':''}`));$('icsweeks').value='4';
$('icsgo').onclick=()=>{if(!plan){$('icsmsg').textContent='Make a plan on the My plan page first, then come back.';return}
 const start=$('icsstart').value;if(!I.okDate(start)){$('icsmsg').textContent='Pick a start date.';return}
 const len=Math.round(+$('icslen').value);if(!(len>=15&&len<=240)){$('icsmsg').textContent='Length should be 15 to 240 minutes.';return}
 const r=icsText({start,weeks:+$('icsweeks').value,time:$('icstime').value||'18:00',len,rem:+$('icsrem').value});
 if(!r.count){$('icsmsg').textContent='Your plan has no training days in that stretch.';return}
 const a=el('a',{href:URL.createObjectURL(new Blob([r.text],{type:'text/calendar'})),download:'forge-gainz-plan.ics'});document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);
 $('icsmsg').textContent=`${r.count} workout${r.count>1?'s':''} in the file. Open it to add them to your calendar.`};

/* ---------- gym card ---------- */
function lastTime(id){const s=[...D.log].filter(s=>s.ex.some(x=>x.id===id&&x.sets.some(t=>t.done))).sort((a,b)=>b.date.localeCompare(a.date))[0];if(!s)return'';const x=s.ex.find(x=>x.id===id);return`Last time (${niceDay(s.date)}): ${setText(x)}${x.kind==='reps'&&x.sets.some(t=>+t.w)?' '+s.unit:''}`}
function card(i){const box=$('printcard');if(!plan){box.replaceChildren(el('p',{},'Make a plan on the My plan page and your card shows up here.'));return}
 const sd=sessionDay(plan,i),name=`${dayLabel(plan,i)}: ${TYPES[sd.type]?.name||sd.type}`;
 box.replaceChildren(el('h4',{},'Forge Gainz gym card'),el('p',{class:'when'},`${name}${sd.easy?' (an easier week)':''}. Date: ____________`),
  ...(sd.items||[]).filter(x=>byId[x.id]).flatMap(x=>{const e=byId[x.id],cardio=x.unit==='min',n=Math.max(1,x.sets);
   return[el('p',{class:'ex'},e.name,` \u2013 ${cardio?x.reps+' minutes':`${x.sets} x ${x.reps}${x.unit==='sec'?' seconds':''}`}`),el('p',{class:'last'},lastTime(x.id)||'First time: pick a weight you could lift 2 or 3 more times than planned.'),
    cardio?null:el('table',{},el('thead',{},el('tr',{},el('th',{},'Set'),el('th',{},x.unit==='reps'?`Weight (${unit})`:'-'),el('th',{},x.unit==='sec'?'Seconds':'Reps'),el('th',{},'Done'))),
     el('tbody',{},...Array.from({length:n},(_,k)=>el('tr',{},el('td',{},String(k+1)),el('td',{},'\u00a0'),el('td',{},'\u00a0'),el('td',{},el('span',{class:'box'}))))))]}),
  el('p',{class:'last'},'Notes: ____________________________________________'))}
if(plan){const train=plan.days.map((d,i)=>[d,i]).filter(([d])=>d.type!=='rest');
 $('prday').replaceChildren(...train.map(([d,i])=>el('option',{value:i},`${dayLabel(plan,i)}: ${TYPES[d.type]?.name||d.type}`)));
 const now=dayIndexOn(plan),pick=train.find(([,i])=>i>=now)||train[0];if(pick)$('prday').value=String(pick[1]);
 $('prday').onchange=()=>card(+$('prday').value);if(pick)card(pick[1]);else card(0)}else{$('prday').disabled=true;$('prgo').disabled=true;card(0)}
/* ---------- week planner ---------- */
function planner(){const box=$('printcard'),ws=I.weekStart(I.iso(new Date())),g=store.get('fg.goals',null);
 const days=Array.from({length:7},(_,k)=>I.addDays(ws,k));
 const rows=days.map(d=>{const p=planOn(d),sd=p&&plan?sessionDay(plan,p.i):null,ex=sd&&!p.rest?(sd.items||[]).filter(x=>byId[x.id]).map(x=>byId[x.id].name.replace(/ - .*$/,'')).slice(0,6).join(', '):'';
  return el('tr',{},el('td',{},el('b',{},new Date(d+'T12:00:00').toLocaleDateString('en-US',{weekday:'short'})),el('br'),niceDay(d).replace(/, \d{4}$/,'')),el('td',{},p?(p.rest?'Rest day. Stretch or walk.':p.name+(ex?': '+ex:'')):'Free day'),el('td',{},'\u00a0'),el('td',{},'Water: \u25a1 \u25a1 \u25a1 \u25a1 \u25a1 \u25a1 \u25a1 \u25a1'))});
 box.replaceChildren(el('h4',{},'Forge Gainz week planner'),el('p',{class:'when'},`Week of ${niceDay(ws)}.`+(g&&(+g.sessions||+g.runs)?` Goal: ${[+g.sessions?g.sessions+' workouts':'',+g.runs?g.runs+' runs':''].filter(Boolean).join(' and ')}.`:' Goal: ____________________')),
  el('table',{class:'wk'},el('thead',{},el('tr',{},el('th',{},'Day'),el('th',{},'Plan'),el('th',{},'Done / how it went'),el('th',{},'Water'))),el('tbody',{},...rows)),
  el('p',{class:'last'},'This week I will: ____________________________________________'),el('p',{class:'last'},'Notes: ____________________________________________'))}
const kindSwap=()=>{const wk=$('prkind').value==='week';$('prdaylab').style.display=wk?'none':'';if(wk)planner();else card(+$('prday').value||0)};
$('prkind').onchange=kindSwap;
$('prgo').onclick=()=>window.print();

draw(0);
const asked=/^\d{4}-\d\d-\d\d$/.test(qs.get('d')||'')?qs.get('d'):'';if(asked&&asked.startsWith(`${year}-${String(month+1).padStart(2,'0')}`))openDay(asked);
window.Calendar={openDay,draw,state:()=>({year,month})};
})();
