// Shared by every page.
const PAGES=[['index.html','Home'],['myplan.html','My plan'],['log.html','Log'],['run.html','Run'],['pr.html','PRs'],['board.html','PR board'],['exercises.html','Exercises'],['splits.html','Splits'],['community.html','Community'],['warmup.html','Warm-up'],['nutrition.html','Nutrition'],['account.html','Account']];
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
// Phones get a bar along the bottom with the everyday pages, and the rest under More.
const tabs=[['index.html','Home'],['log.html','Log'],['run.html','Run'],['nutrition.html','Food'],['pr.html','PRs']];
const sheet=el('div',{class:'moresheet',id:'moresheet',hidden:true},...PAGES.filter(p=>!tabs.some(t=>t[0]===p[0])).map(([h,t])=>el('a',{href:h,'aria-current':h===cur?'page':false},t)));
const more=el('button',{type:'button','aria-expanded':'false','aria-controls':'moresheet',class:tabs.some(t=>t[0]===cur)?'':'here',onclick:()=>{sheet.hidden=!sheet.hidden;more.setAttribute('aria-expanded',String(!sheet.hidden))}},'More');
document.body.append(sheet,el('nav',{class:'tabbar','aria-label':'Main'},...tabs.map(([h,t])=>el('a',{href:h,'aria-current':h===cur?'page':false},t)),more));
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){sheet.hidden=true;more.setAttribute('aria-expanded','false')}});
// Works offline once it is hosted. Previews and local files skip this.
if(location.protocol==='https:'&&window.top===window&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
document.body.append(el('div',{class:'wrap'},el('footer',{},el('p',{},el('a',{href:'about.html'},'About'),' and ',el('a',{href:'join.html'},'join the launch list'),'. Read our ',el('a',{href:'privacy.html'},'privacy and health data notice'),'.'),'Forge Gainz is in development for iPhone and is not on the App Store yet. Training and food information here is general, not medical advice. New and young lifters should learn each movement with light weight and a qualified adult or coach.')))})();
// Exercise data: [id,name,muscles,equipment,level,category,steps]
const EX=(window.EXERCISES||[]).map(r=>({id:r[0],name:r[1],muscles:r[2],equipment:r[3],level:r[4],category:r[5],steps:r[6]}));
const byId=Object.fromEntries(EX.map(e=>[e.id,e]));
/* The main barbell lifts. Everything else you lift with is secondary work. */
const LIFTS=[
 {key:'squat',name:'Back squat',ids:['Barbell_Squat','Barbell_Full_Squat'],max:1100},
 {key:'bench',name:'Bench press',ids:['Barbell_Bench_Press_-_Medium_Grip','Bench_Press_-_Powerlifting'],max:800},
 {key:'deadlift',name:'Deadlift',ids:['Barbell_Deadlift','Sumo_Deadlift'],max:1100},
 {key:'ohp',name:'Overhead press',ids:['Standing_Military_Press'],max:500},
 {key:'row',name:'Barbell row',ids:['Bent_Over_Barbell_Row'],max:600},
 {key:'front',name:'Front squat',ids:['Front_Barbell_Squat','Front_Squat_Clean_Grip'],max:900},
 {key:'incline',name:'Incline bench press',ids:['Barbell_Incline_Bench_Press_-_Medium_Grip'],max:700},
 {key:'clean',name:'Power clean',ids:['Power_Clean'],max:600},
 {key:'cleanjerk',name:'Clean and jerk',ids:['Clean_and_Jerk'],max:600},
 {key:'snatch',name:'Snatch',ids:['Snatch'],max:500}];
const liftOf=id=>LIFTS.find(l=>l.ids.includes(id));
const tierOf=e=>!e?'':liftOf(e.id)?'Primary':['strength','powerlifting','olympic weightlifting','strongman'].includes(e.category)?'Secondary':'';
const tierTag=e=>{const t=tierOf(e);return t?el('span',{class:'tier '+t.toLowerCase()},t):null};
// Under 18 through the year someone turns 18, going by whatever they have told us.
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
