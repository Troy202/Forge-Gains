// Shared by every page.
const PAGES=[['index.html','Home'],['myplan.html','My plan'],['log.html','Log'],['run.html','Run'],['calendar.html','Calendar'],['pr.html','PRs'],['board.html','PR board'],['ledger.html','Ledger'],['arena.html','Arena'],['toolbox.html','Toolbox'],['exercises.html','Exercises'],['splits.html','Splits'],['community.html','Community'],['warmup.html','Warm-up'],['nutrition.html','Nutrition'],['body.html','Body'],['notebook.html','Notebook'],['account.html','Account'],['settings.html','Settings']];
// How the site looks: dark or light page, and the colors you chose for buttons and accents.
// Only plain color codes are accepted, and the text color on a button is picked so it stays readable.
const hexOk=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const contrast=(a,b)=>{const x=lum(a),y=lum(b),hi=Math.max(x,y),lo=Math.min(x,y);return(hi+.05)/(lo+.05)};
const bestOn=bg=>contrast(bg,'#17181a')>=contrast(bg,'#f4efe2')?'#17181a':'#f4efe2';
// Darkens (or lightens) a color a step at a time until it reaches the contrast you ask for.
function fitTo(hex,bg,min){let h=hex;for(let i=0;i<20&&contrast(h,bg)<min;i++){const k=lum(bg)>.5?0:255,m=x=>Math.round(x+(k-x)*.12).toString(16).padStart(2,'0');h='#'+[1,3,5].map(j=>m(parseInt(h.slice(j,j+2),16))).join('')}return h}
function pageMode(){let m='dark';try{m=localStorage.getItem('fg.mode')||'dark';m=JSON.parse(m)}catch{}
 if(m==='auto')m=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';return m==='light'?'light':'dark'}
function applyLook(){try{const r=document.documentElement,mode=pageMode();if(mode==='light')r.dataset.mode='light';else delete r.dataset.mode;
 let t=null;try{t=JSON.parse(localStorage.getItem('fg.theme')||'null')}catch{}
 const a=t&&hexOk(t.a)?t.a:null,o=t&&hexOk(t.o)?t.o:null;
 for(const[k,v]of[['--brass',a],['--oxblood',o]])v?r.style.setProperty(k,v):r.style.removeProperty(k);
 const A=a||'#c49a45',O=o||'#9e3b2e';r.style.setProperty('--on-accent',bestOn(A));r.style.setProperty('--on-button',bestOn(O));r.style.setProperty('--brass-d',A);
 // On the light page the accent is darkened until it can be read against the paper.
 if(mode==='light')r.style.setProperty('--brass',fitTo(A,'#f0eadb',3));
 if(t&&t.glow)r.dataset.glow='1';else delete r.dataset.glow}catch{}}
applyLook();
const WHATS_NEW='2026-12-18';

// Sound packs and clock faces. Each unlocks at a rank, like the colors in the Ledger wardrobe.
const SOUNDS=[{id:'classic',name:'Classic beep',rank:0,type:null,mult:1,about:'The original timer tone.'},
 {id:'soft',name:'Soft tone',rank:0,type:'sine',mult:.75,about:'Rounder and quieter on the ears.'},
 {id:'arcade',name:'Arcade',rank:1,type:'square',mult:1.25,about:'Bright and chirpy.'},
 {id:'anvil',name:'Anvil',rank:2,type:'triangle',mult:.5,about:'A deep clang, like iron on iron.'},
 {id:'bell',name:'Foreman\'s bell',rank:3,type:'sine',mult:1.5,about:'A clear shop bell.'},
 {id:'legend',name:'Legend horn',rank:5,type:'sawtooth',mult:.7,about:'Big and brassy. Earned the hard way.'}];
const FACES=[{id:'ivory',name:'Ivory and brass',rank:0,rim:'#c49a45',rim2:'#8a6a2a',face:'#efe6cf',ink:'#17181a',hot:'#9e3b2e',about:'The original.'},
 {id:'slate',name:'Slate',rank:1,rim:'#92a0a8',rim2:'#4d5961',face:'#2a2d30',ink:'#e9e0cc',hot:'#e8924a',about:'Dark face, warm hand.'},
 {id:'blueprint',name:'Blueprint',rank:2,rim:'#c49a45',rim2:'#8a6a2a',face:'#1f4e79',ink:'#dbe9f5',hot:'#ffd36b',about:'Drafting-table blue.'},
 {id:'copper',name:'Copper',rank:3,rim:'#c9783f',rim2:'#7b4120',face:'#ecd9c0',ink:'#3a1f10',hot:'#2f6b5c',about:'Warm copper with a green hand.'},
 {id:'obsidian',name:'Obsidian gold',rank:5,rim:'#ffd36b',rim2:'#9a7420',face:'#101112',ink:'#ffd36b',hot:'#ff6a4a',about:'Gold on black. Forge legends only.'}];
let _ri=null;
// The rank is worked out where the full history is loaded and remembered for pages that only need the number.
function rankIndex(){if(_ri!==null)return _ri;try{_ri=Iron.rank(Iron.read().log).i;store.set('fg.rank',_ri)}catch{_ri=Math.max(0,Math.min(5,+store.get('fg.rank',0)||0))}return _ri}
function chosen(list,key){const id=store.get(key,list[0].id),i=list.find(x=>x.id===id)||list[0];return i.rank<=rankIndex()?i:list[0]}
const Sfx={pack:()=>chosen(SOUNDS,'fg.sfx'),
 // Call right after creating an oscillator: sets its pitch and wave for the chosen pack.
 tune(o,freq,base){const p=this.pack();o.frequency.value=freq*p.mult;if(p.type)o.type=p.type;else if(base)o.type=base}};

// Plain-language help for training words. The first time a term shows in a page's main text it gets a dotted underline; tap or focus it for the meaning.
const GLOSSARY=[['RPE','RPE','Rate of perceived exertion. How hard a set felt from 1 (very easy) to 10 (you could not do one more rep).'],
 ['deload','deload','A lighter week of training so your body can recover before you build back up.'],
 ['superset','superset','Two exercises done back to back with no rest between them.'],
 ['AMRAP','AMRAP','As many rounds or reps as possible in the time given.'],
 ['EMOM','EMOM','Every minute on the minute. Start a set at the top of each minute and rest whatever time is left.'],
 ['1RM','one-rep max','The heaviest weight you could lift one time with good form. Also written 1RM.'],
 ['overload','progressive overload','Slowly adding weight, reps or sets so your body keeps adapting.'],
 ['hypertrophy','hypertrophy','Muscle growth.'],
 ['dropset','drop set','After a hard set, lower the weight and keep going without resting.'],
 ['working','working set','A hard set that counts toward your training, as opposed to a warm-up set.'],
 ['plateau','plateau','A stretch where your numbers stop going up.'],
 ['PR','PR','Personal record. Your best ever for a lift, rep count or run time.']];
(()=>{const m=document.querySelector('main');if(!m)return;
 const pats=[['RPE',/\bRPE\b/],['deload',/\bdeload(?:s|ed)?\b/i],['superset',/\bsuperset(?:s)?\b/i],['AMRAP',/\bAMRAP\b/],['EMOM',/\bEMOM\b/],['1RM',/\b(?:one-rep max|1RM)\b/i],['overload',/\bprogressive overload\b/i],['hypertrophy',/\bhypertrophy\b/i],['dropset',/\bdrop sets?\b/i],['working',/\bworking sets?\b/i],['plateau',/\bplateaus?\b/i]];
 const used=new Set(),skip='script,style,a,button,label,input,textarea,select,option,dialog,summary,h1,h2,h3,h4,[contenteditable],.gl,[hidden],svg,canvas,nav,.tour';
 const tip=el('div',{id:'gltip',role:'tooltip',hidden:true});document.body.append(tip);
 let open=null;const hide=()=>{tip.hidden=true;open?.removeAttribute('aria-describedby');open=null};
 const show=t=>{open?.removeAttribute('aria-describedby');open=t;tip.textContent=t.dataset.tip;tip.hidden=false;t.setAttribute('aria-describedby','gltip');
  const r=t.getBoundingClientRect(),w=Math.min(280,innerWidth-24);tip.style.maxWidth=w+'px';tip.style.left=Math.max(12,Math.min(scrollX+r.left,scrollX+innerWidth-w-12))+'px';tip.style.top=(scrollY+r.bottom+8)+'px'};
 document.addEventListener('click',ev=>{const t=ev.target.closest?.('.gl');if(t){ev.preventDefault();open===t?hide():show(t)}else hide()});
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape')hide();else if((ev.key==='Enter'||ev.key===' ')&&ev.target.classList?.contains('gl')){ev.preventDefault();open===ev.target?hide():show(ev.target)}});
 const w=document.createTreeWalker(m,NodeFilter.SHOW_TEXT),nodes=[];let n;while(n=w.nextNode()){if(n.textContent.trim().length>2&&!n.parentElement.closest(skip))nodes.push(n)}
 for(const node of nodes){let text=node.textContent,hit=null;
  for(const[k,re]of pats){if(used.has(k))continue;const x=re.exec(text);if(x&&(!hit||x.index<hit.i))hit={k,i:x.index,s:x[0]}}
  if(!hit)continue;used.add(hit.k);const g=GLOSSARY.find(x=>x[0]===hit.k),after=text.slice(hit.i+hit.s.length);
  const span=el('span',{class:'gl',tabindex:'0',role:'button','data-tip':g[2],'aria-label':hit.s+': what is this?'});span.textContent=hit.s;
  const frag=document.createDocumentFragment();frag.append(text.slice(0,hit.i),span,after);node.replaceWith(frag)}})();
const $=id=>document.getElementById(id);
function el(tag,attrs={},...kids){const n=document.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(k==='class')n.className=v;else if(k.startsWith('on'))n[k]=v;else if(v!==false&&v!=null)n.setAttribute(k,v===true?'':v)}n.append(...kids.filter(k=>k!=null&&k!==false));return n}
function barbell(text,onclick,extra={}){return el('button',{class:'bb',type:'button',onclick,...extra},el('span',{},text))}
// Some preview windows block the browser's own form sending and pop-ups, so both happen inside the page.
document.addEventListener('click',ev=>{const b=ev.target.closest?.('button'),f=b?.form;if(!f||b.type!=='submit')return;
 ev.preventDefault();if(f.noValidate||f.reportValidity())f.dispatchEvent(new SubmitEvent('submit',{bubbles:true,cancelable:true,submitter:b}))});
function ask(question,yes){return new Promise(done=>{const d=el('dialog',{'aria-label':question},el('p',{},question),el('div',{class:'row'},barbell(yes,()=>d.close('yes')),el('button',{type:'button',class:'mini',autofocus:true,onclick:()=>d.close('no')},'Cancel')));
 d.onclose=()=>{d.remove();done(d.returnValue==='yes')};document.body.append(d);d.showModal()})}
const store={get(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};
(()=>{const here=(location.pathname.split('/').pop()||'index.html').replace('.html','');
const cur=PAGES.some(p=>p[0]===here+'.html')?here+'.html':'index.html';
document.body.prepend(el('div',{class:'wrap'},el('header',{class:'top'},el('a',{class:'mark',href:'index.html'},'Forge Gainz'),el('nav',{},...PAGES.map(([h,t])=>el('a',{href:h,'aria-current':h===cur?'page':false},t))))));
{const m=document.querySelector('main');if(m){m.id=m.id||'main';m.tabIndex=-1;document.body.prepend(el('a',{class:'skip',href:'#'+m.id},'Skip to content'))}}
// Phones get a bar along the bottom with the everyday pages, and the rest under More.
const tabs=[['index.html','Home'],['log.html','Log'],['run.html','Run'],['nutrition.html','Food'],['pr.html','PRs']];
const sheet=el('div',{class:'moresheet',id:'moresheet',hidden:true},...PAGES.filter(p=>!tabs.some(t=>t[0]===p[0])).map(([h,t])=>el('a',{href:h,'aria-current':h===cur?'page':false},t)));
const more=el('button',{type:'button','aria-expanded':'false','aria-controls':'moresheet',class:tabs.some(t=>t[0]===cur)?'':'here',onclick:()=>{sheet.hidden=!sheet.hidden;more.setAttribute('aria-expanded',String(!sheet.hidden))}},'More');
document.body.append(sheet,el('nav',{class:'tabbar','aria-label':'Main'},...tabs.map(([h,t])=>el('a',{href:h,'aria-current':h===cur?'page':false},t)),more));
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){sheet.hidden=true;more.setAttribute('aria-expanded','false')}});
// Works offline once it is hosted. Previews and local files skip this.
if(location.protocol==='https:'&&window.top===window&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').then(reg=>{
 // When a newer copy of the site finishes installing while a page is open, offer a reload. Nothing reloads by itself, so a workout in progress is safe.
 const offer=()=>{if(document.getElementById('upd'))return;const b=el('div',{id:'upd',role:'status',class:'upd'},el('span',{},'A new version of Forge Gainz is ready.'),el('button',{type:'button',class:'mini',onclick:()=>location.reload()},'Reload now'),el('button',{type:'button',class:'mini',onclick:()=>b.remove()},'Later'));document.body.append(b)};
 if(navigator.serviceWorker.controller)reg.addEventListener('updatefound',()=>{const w=reg.installing;w?.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)offer()})})}).catch(()=>{});
document.body.append(el('div',{class:'wrap'},el('footer',{},el('p',{},el('a',{href:'about.html'},'About'),' and ',el('a',{href:'join.html'},'join the launch list'),'. Read our ',el('a',{href:'privacy.html'},'privacy and health data notice'),'. Something wrong? ',el('a',{href:'settings.html#report'},'Report a problem'),'.'),'Forge Gainz is in development for iPhone and is not on the App Store yet. Training and food information here is general, not medical advice. New and young lifters should learn each movement with light weight and a qualified adult or coach.')))})();
// Exercise data: [id,name,muscles,equipment,level,category,steps]
const EX=(window.EXERCISES||[]).map(r=>({id:r[0],name:r[1],muscles:r[2],equipment:r[3],level:r[4],category:r[5],steps:r[6]}));
const byId=Object.fromEntries(EX.map(e=>[e.id,e]));
/* The main barbell lifts. Everything else you lift with is secondary work. */
// Everything that can have a record. Weights are in pounds, running times in seconds.
// min and max are the believable range; goals are the clubs to aim for.
const PLATES=[95,135,185,225,275,315,365,405,455,495,545,585,635];
const LIFTS=[
 {key:'squat',name:'Back squat',ids:['Barbell_Squat','Barbell_Full_Squat'],min:45,max:1100,group:'primary',goals:PLATES},
 {key:'bench',name:'Bench press',ids:['Barbell_Bench_Press_-_Medium_Grip','Bench_Press_-_Powerlifting'],min:45,max:800,group:'primary',goals:PLATES},
 {key:'deadlift',name:'Deadlift',ids:['Barbell_Deadlift','Sumo_Deadlift'],min:45,max:1100,group:'primary',goals:PLATES},
 {key:'ohp',name:'Overhead press',ids:['Standing_Military_Press'],min:45,max:500,group:'primary',goals:PLATES},
 {key:'row',name:'Barbell row',ids:['Bent_Over_Barbell_Row'],min:45,max:600,group:'primary',goals:PLATES},
 {key:'front',name:'Front squat',ids:['Front_Barbell_Squat','Front_Squat_Clean_Grip'],min:45,max:900,group:'primary',goals:PLATES},
 {key:'incline',name:'Incline bench press',ids:['Barbell_Incline_Bench_Press_-_Medium_Grip'],min:45,max:700,group:'primary',goals:PLATES},
 {key:'clean',name:'Power clean',ids:['Power_Clean'],min:45,max:600,group:'primary',goals:PLATES},
 {key:'cleanjerk',name:'Clean and jerk',ids:['Clean_and_Jerk'],min:45,max:600,group:'primary',goals:PLATES},
 {key:'snatch',name:'Snatch',ids:['Snatch'],min:45,max:500,group:'primary',goals:PLATES},
 {key:'legpress',name:'Leg press',ids:['Leg_Press','Narrow_Stance_Leg_Press'],min:45,max:2000,group:'more',goals:[180,270,360,450,540,630,720,810,900,1000,1200]},
 {key:'hack',name:'Hack squat',ids:['Hack_Squat','Barbell_Hack_Squat'],min:45,max:1200,group:'more',goals:PLATES},
 {key:'hipthrust',name:'Hip thrust',ids:['Barbell_Hip_Thrust'],min:45,max:1200,group:'more',goals:PLATES},
 {key:'rdl',name:'Romanian deadlift',ids:['Romanian_Deadlift'],min:45,max:900,group:'more',goals:PLATES},
 {key:'trapbar',name:'Trap bar deadlift',ids:['Trap_Bar_Deadlift'],min:45,max:1100,group:'more',goals:PLATES},
 {key:'pushpress',name:'Push press',ids:['Push_Press'],min:45,max:600,group:'more',goals:PLATES},
 {key:'dbbench',name:'Dumbbell bench press (each hand)',ids:['Dumbbell_Bench_Press'],min:5,max:250,group:'more',goals:[25,40,50,60,70,80,90,100]},
 {key:'curl',name:'Barbell curl',ids:['Barbell_Curl'],min:10,max:350,group:'more',goals:[45,65,95,115,135,155]},
 {key:'pulldown',name:'Lat pulldown',ids:['Wide-Grip_Lat_Pulldown','Close-Grip_Front_Lat_Pulldown'],min:10,max:500,group:'more',goals:[70,100,140,180,225]},
 {key:'pullups',name:'Pull-ups',ids:['Pullups'],min:1,max:100,group:'reps',goals:[1,5,10,15,20,30]},
 {key:'chinups',name:'Chin-ups',ids:['Chin-Up'],min:1,max:100,group:'reps',goals:[1,5,10,15,20,30]},
 {key:'pushups',name:'Push-ups',ids:['Pushups'],min:1,max:300,group:'reps',goals:[10,20,30,50,75,100]},
 {key:'dips',name:'Dips',ids:['Dips_-_Triceps_Version','Dips_-_Chest_Version'],min:1,max:150,group:'reps',goals:[5,10,20,30,50]}];
const RUNS=[
 {key:'mile',name:'1 mile',m:1609.344,min:222,max:3600,group:'run',goals:[720,600,480,420,360]},
 {key:'5k',name:'5K',m:5000,min:750,max:10800,group:'run',goals:[2400,1800,1500,1200]},
 {key:'10k',name:'10K',m:10000,min:1560,max:21600,group:'run',goals:[4800,3600,3000,2400]},
 {key:'half',name:'Half marathon',m:21097.5,min:3390,max:36000,group:'run',goals:[10800,9000,7200,6300]}];
const EVENTS=[...LIFTS,...RUNS],eventOf=key=>EVENTS.find(e=>e.key===key);
const GROUPS=[['primary','Primary lifts'],['more','More lifts'],['reps','Bodyweight reps'],['run','Running']];
const runTime=s=>{s=Math.floor(s);const h=Math.floor(s/3600);return(h?h+':':'')+String(Math.floor(s/60)%60).padStart(h?2:1,'0')+':'+String(s%60).padStart(2,'0')};
const liftOf=id=>LIFTS.find(l=>l.ids.includes(id));
const tierOf=e=>!e?'':liftOf(e.id)?.group==='primary'?'Primary':['strength','powerlifting','olympic weightlifting','strongman'].includes(e.category)?'Secondary':'';
const tierTag=e=>{const t=tierOf(e);return t?el('span',{class:'tier '+t.toLowerCase()},t):null};
// Under 18 through the year someone turns 18, going by whatever they have told us.
// Posting to the shared boards and joining crews starts at 14, the same as accounts.
const MIN_COMPETE=14;
function canCompete(){const born=+store.get('fg.birthyear',0);return born?new Date().getFullYear()-born>=MIN_COMPETE:!isMinor()}
function isMinor(){const born=+store.get('fg.birthyear',0),p=store.get('fg.profile',null);if(born)return new Date().getFullYear()-born<=18;
 return store.get('fg.current',null)?.profile?.age==='teen'||!!p&&p.band==='10'&&p.under18!=='no'}
const isoDay=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const niceDay=iso=>{const[y,m,d]=iso.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})};
// Weeks in a row (Monday start) with something done. This week counts once you've done it, and doesn't break the run before then.
function weekStreak(dates){const week=iso=>{const[y,m,d]=iso.split('-').map(Number),t=Date.UTC(y,m-1,d)/864e5;return Math.floor((t+3)/7)};
 const had=new Set(dates.map(week));let w=week(isoDay()),n=0;if(!had.has(w))w--;while(had.has(w)){n++;w--}return n}
// A short burst of confetti for a new record.
function celebrate(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const box=el('div',{class:'confetti','aria-hidden':'true'});for(let i=0;i<70;i++){const bit=el('i');bit.style.left=Math.random()*100+'%';bit.style.background=['#c49a45','#9e3b2e','#e9e0cc','#6fa8c4'][i%4];bit.style.animationDelay=Math.random()*.5+'s';bit.style.animationDuration=1.6+Math.random()+'s';box.append(bit)}
 document.body.append(box);setTimeout(()=>box.remove(),3200)}
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const isTimed=e=>e.category==='cardio'||e.category==='stretching'||/Plank|Hold|Wall Sit/.test(e.name);
function demo(e){return window.Figures&&Figures.has(e.id)?Figures.make(e.id,e.name+' demonstration'):el('div',{class:'demo none'},'Written steps only for this one.')}

// Water reminders. They run only while a Forge Gainz page is open, because a website cannot wake your phone on its own.
(()=>{const w=store.get('fg.water',null);if(!w||!w.on)return;const every=Math.max(1,Math.min(6,+w.every||2)),from=+w.from||8,to=+w.to||20;
 const check=()=>{const now=new Date(),h=now.getHours(),cur=store.get('fg.water',null);if(!cur||!cur.on||h<from||h>=to)return;
  const last=+cur.last||0;if(Date.now()-last<every*36e5)return;
  const food=store.get('fg.food.'+now.toDateString(),{}),g=+food.glasses||0;
  cur.last=Date.now();store.set('fg.water',cur);
  const msg=g?`Time for a glass of water. You are at ${g} today.`:'Time for a glass of water.';
  try{if('Notification'in window&&Notification.permission==='granted'){new Notification('Forge Gainz',{body:msg});return}}catch{}
  const b=el('div',{role:'status',class:'upd'},el('span',{},msg),el('a',{class:'mini',href:'nutrition.html'},'Log it'),el('button',{type:'button',class:'mini',onclick:()=>b.remove()},'Dismiss'));document.body.append(b);setTimeout(()=>b.remove(),20000)};
 setTimeout(check,4000);setInterval(check,60000)})();
