// Shared by every page.
const PAGES=[['index.html','Home'],['myplan.html','My plan'],['log.html','Log'],['exercises.html','Exercises'],['splits.html','Splits'],['community.html','Community'],['warmup.html','Warm-up'],['nutrition.html','Nutrition'],['account.html','Account']];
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
document.body.append(el('div',{class:'wrap'},el('footer',{},el('p',{},el('a',{href:'about.html'},'About'),' and ',el('a',{href:'join.html'},'join the launch list')),'Forge Gainz is in development for iPhone and is not on the App Store yet. Training and food information here is general, not medical advice. New and young lifters should learn each movement with light weight and a qualified adult or coach.')))})();
// Exercise data: [id,name,muscles,equipment,level,category,steps]
const EX=(window.EXERCISES||[]).map(r=>({id:r[0],name:r[1],muscles:r[2],equipment:r[3],level:r[4],category:r[5],steps:r[6]}));
const byId=Object.fromEntries(EX.map(e=>[e.id,e]));
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const isTimed=e=>e.category==='cardio'||e.category==='stretching'||/Plank|Hold|Wall Sit/.test(e.name);
function demo(e){return window.Figures&&Figures.has(e.id)?Figures.make(e.id,e.name+' demonstration'):el('div',{class:'demo none'},'Written steps only for this one.')}
// The Z in Gainz is drawn backwards wherever the name shows on a page, including text added later.
(()=>{const name='Forge Gainz',skip='script,style,textarea,option,svg,.gz';
function flip(root){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),found=[];for(let t=root.nodeType===3?root:w.nextNode();t;t=w.nextNode()){if(t.data.includes(name)&&!t.parentElement?.closest(skip))found.push(t);if(t===root)break}
 for(const t of found){const parts=t.data.split(name),out=[parts[0]];for(const rest of parts.slice(1))out.push(el('span',{class:'gz'},'Forge Gain',el('span',{class:'z'},'z')),rest);
  // One wrapper, so flex rows keep the sentence together.
  t.replaceWith(el('span',{},...out))}}
flip(document.body);new MutationObserver(list=>{for(const m of list)for(const n of m.addedNodes)if(n.isConnected)flip(n)}).observe(document.body,{childList:true,subtree:true})})();
