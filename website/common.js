// Shared by every page.
const PAGES=[['index.html','Home'],['exercises.html','Exercises'],['splits.html','Split builder'],['nutrition.html','Nutrition'],['about.html','About'],['join.html','Join']];
const $=id=>document.getElementById(id);
function el(tag,attrs={},...kids){const n=document.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(k==='class')n.className=v;else if(k.startsWith('on'))n[k]=v;else if(v!==false&&v!=null)n.setAttribute(k,v===true?'':v)}n.append(...kids.filter(k=>k!=null&&k!==false));return n}
function barbell(text,onclick,extra={}){return el('button',{class:'bb',type:'button',onclick,...extra},el('span',{},text))}
const store={get(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};
(()=>{const here=(location.pathname.split('/').pop()||'index.html').replace('.html','');
const cur=PAGES.some(p=>p[0]===here+'.html')?here+'.html':'index.html';
document.body.prepend(el('div',{class:'wrap'},el('header',{class:'top'},el('a',{class:'mark',href:'index.html'},'Forge Gains'),el('nav',{},...PAGES.map(([h,t])=>el('a',{href:h,'aria-current':h===cur?'page':false},t))))));
document.body.append(el('div',{class:'wrap'},el('footer',{},'Forge Gains is in development for iPhone and is not on the App Store yet. Training and food information here is general, not medical advice. New and young lifters should learn each movement with light weight and a qualified adult or coach.')))})();
// Exercise data: [id,name,muscles,equipment,level,category,steps,sheet,row]
const EX=(window.EXERCISES||[]).map(r=>({id:r[0],name:r[1],muscles:r[2],equipment:r[3],level:r[4],category:r[5],steps:r[6],sheet:r[7],row:r[8]}));
const byId=Object.fromEntries(EX.map(e=>[e.id,e]));
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const isTimed=e=>e.category==='cardio'||e.category==='stretching'||/Plank|Hold|Wall Sit/.test(e.name);
function demo(e){if(e.sheet<0)return el('div',{class:'demo none'},'No photos yet. Read the steps.');
const d=el('div',{class:'demo',role:'img','aria-label':e.name+' demonstration'});
for(const x of [0,100]){const i=el('i');i.style.backgroundImage=`url(sheets/${e.sheet}.jpg)`;i.style.backgroundPosition=`${x}% ${e.row/7*100}%`;d.append(i)}return d}
