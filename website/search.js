// Exercise search: word order does not matter, and a dropdown suggests what you might mean.
(()=>{
const word=w=>w.length<4?w:/ies$/.test(w)?w.slice(0,-3)+'y':/(ches|sses|shes)$/.test(w)?w.slice(0,-2):/[^s]s$/.test(w)?w.slice(0,-1):w;
const words=s=>s.toLowerCase().replace(/fly(e|es)\b|flies\b/g,'fly').replace(/\b(push|pull|chin|sit|step)[\s-]*ups?\b/g,'$1 up').replace(/\b(pull|push)[\s-]*downs?\b/g,'$1 down').replace(/\b(tricep|bicep)\b/g,'$1s').split(/[^a-z0-9]+/).filter(Boolean).map(word);
const cache=new Map();
const info=e=>{let c=cache.get(e.id);if(!c){const name=words(e.name);if(/crossover|cross over|iron cross|butterfly/i.test(e.name))name.push('fly');c={name,all:[...name,...words(e.equipment),...e.muscles.flatMap(words)],phrase:' '+name.join(' ')};cache.set(e.id,c)}return c};
const hit=(list,t)=>list.some(w=>w.startsWith(t));
// Matches from list, best first. Ties keep the order of the list.
function find(q,list){const t=words(q);if(!t.length)return list;const phrase=' '+t.join(' ');
 return list.map((e,i)=>{const c=info(e);if(!t.every(x=>hit(c.all,x)))return null;
  return[e,(c.phrase.includes(phrase)?4:0)+(t.every(x=>hit(c.name,x))?2:0)+(window.Figures&&Figures.has(e.id)?1:0),i]}).filter(Boolean).sort((a,b)=>b[1]-a[1]||a[2]-b[2]).map(r=>r[0])}
const MOVES=['row','fly','curl','press','raise','extension','push down','pull down','pull over','pull up','push up','crunch','squat','deadlift','lunge','shrug','kickback','crossover','bench','stretch','twist','clean','snatch','swing'];
// Longer searches built from what was typed, e.g. "cable" -> "cable row", "cable fly".
function phrases(q,list){const t=words(q);if(!t.length)return[];const base=find(q,list);
 return MOVES.filter(m=>!words(m).every(x=>t.includes(x))).map(m=>({text:`${q.trim().toLowerCase()} ${m}`,n:base.filter(e=>words(m).every(x=>info(e).name.includes(x))).length})).filter(p=>p.n>0&&p.n<base.length).sort((a,b)=>b.n-a.n).slice(0,6)}
let serial=0;
// Food search passes its own find, phrases and labels; exercises use the defaults.
function attach(input,{list,pick,find:match=find,phrases:related=phrases,small=e=>e.muscles[0],head:title='Exercises',none='No exercise matches that.',more:rest='in the results below'}){
 const id='suggest'+(++serial),host=input.closest('label')||input,box=el('div',{class:'searchbox'}),menu=el('div',{class:'suggest',id,role:'listbox','aria-label':'Related searches',hidden:true});
 host.replaceWith(box);box.append(host,menu);
 for(const[k,v]of Object.entries({role:'combobox','aria-autocomplete':'list','aria-controls':id,'aria-expanded':'false',autocomplete:'off'}))input.setAttribute(k,v);
 let options=[],active=-1;
 const close=()=>{menu.hidden=true;active=-1;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant')};
 const mark=n=>{active=n;options.forEach((o,i)=>o.setAttribute('aria-selected',String(i===n)));if(n>=0){input.setAttribute('aria-activedescendant',options[n].id);options[n].scrollIntoView({block:'nearest'})}};
 function open(){
  const q=input.value.trim();if(!q){close();return}
  const all=list(),found=match(q,all),more=related(q,all);options=[];menu.replaceChildren();active=-1;
  const option=(cls,run,...kids)=>{const o=el('div',{class:cls,role:'option',id:`${id}-${options.length}`,'aria-selected':'false'},...kids);o.onmousedown=ev=>ev.preventDefault();o.onclick=run;options.push(o);menu.append(o)};
  const head=t=>menu.append(el('p',{role:'presentation'},t));
  if(more.length){head('Related searches');for(const p of more)option('phrase',()=>{input.value=p.text;input.dispatchEvent(new Event('input'));input.focus()},el('span',{},p.text),el('small',{},String(p.n)))}
  if(found.length){head(typeof title==='function'?title(q):title);for(const e of found.slice(0,12))option('name',()=>{close();pick(e)},el('span',{},e.name),el('small',{},small(e)));
   if(found.length>12)menu.append(el('p',{role:'presentation'},`${found.length-12} more ${rest}`))}
  if(!options.length)head(none);
  menu.hidden=false;input.setAttribute('aria-expanded','true')}
 input.addEventListener('input',open);input.addEventListener('focus',open);input.addEventListener('blur',close);
 input.addEventListener('keydown',ev=>{
  if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){ev.preventDefault();if(menu.hidden){open();return}const n=options.length;if(n)mark(ev.key==='ArrowDown'?(active+1)%n:(active<=0?n-1:active-1))}
  else if(ev.key==='Enter'){ev.preventDefault();if(!menu.hidden&&active>=0)options[active].click();else close()}
  else if(ev.key==='Escape'&&!menu.hidden){ev.preventDefault();ev.stopPropagation();close()}});
}
window.Search={find,phrases,attach,words};
})();
