// Food history: look back at past days, and put recent, favorite or yesterday's food on today in one tap.
(()=>{
const pre='fg.food.';
const dayOf=date=>pre+date.toDateString();
const read=key=>{const d=store.get(key,{});return(Array.isArray(d.items)?d.items:[]).map(upgrade).filter(m=>m&&typeof m.n==='string'&&m.t)};
function days(){const out=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k.startsWith(pre))continue;const d=new Date(k.slice(pre.length));if(!isNaN(d))out.push({k,d,items:read(k)})}}catch{}
 return out.filter(x=>x.items.length).sort((a,b)=>b.d-a.d)}
const favs=()=>{const v=store.get('fg.favs',[]);return Array.isArray(v)?v.filter(x=>x&&typeof x.n==='string'&&x.t):[]};
const same=(a,b)=>a.n===b.n&&a.amount===b.amount;
const copy=m=>({n:m.n,meal:m.meal,amount:m.amount,g:m.g,t:{...m.t},src:m.src});
function again(m,meal){const entry={...copy(m),meal:meal||mealNow()};addEntry(entry);return entry}
function copyAll(items,label){const added=items.map(m=>again(m,m.meal));
 $('note').replaceChildren(`Added ${added.length} item${added.length>1?'s':''} from ${label}. `,el('button',{type:'button',class:'mini',onclick:()=>{today_.items=today_.items.filter(x=>!added.includes(x));saveDay();renderDay();note('Removed.')}},'Undo'))}
const cal=m=>hidden()||!Number.isFinite(m.t.kcal)?'':`, ${Math.round(m.t.kcal)} cal`;
function quick(m,starred){return el('div',{class:'quick'},el('button',{type:'button',class:'mini add','aria-label':`Add ${m.n} to today`,onclick:()=>{const e=again(m);undoBar(`Added ${m.n}.`,e)}},`+ ${m.n}${m.amount?` (${m.amount})`:''}${cal(m)}`),
 el('button',{type:'button',class:'mini star','aria-pressed':String(starred),'aria-label':starred?`Remove ${m.n} from favorites`:`Add ${m.n} to favorites`,onclick:()=>{store.set('fg.favs',starred?favs().filter(f=>!same(f,m)):[copy(m),...favs()].slice(0,40));render()}},starred?'★':'☆'))}
let shown=null;
function render(){freshDay();
 const all=days(),past=all.filter(x=>x.k!==dayKey()),f=favs(),recent=[];
 for(const day of all)for(const m of[...day.items].reverse()){if(recent.length>=12)break;if(!recent.some(r=>same(r,m))&&!f.some(r=>same(r,m)))recent.push(m)}
 $('favs').replaceChildren(...f.map(m=>quick(m,true)));$('favhead').hidden=!f.length;
 $('recent').replaceChildren(...recent.map(m=>quick(m,false)));$('recenthead').hidden=!recent.length;
 const y=new Date();y.setDate(y.getDate()-1);const yesterday=read(dayOf(y));
 $('yesterday').hidden=!yesterday.length;$('yesterday').onclick=()=>copyAll(read(dayOf(y)),'yesterday');
 $('noquick').hidden=!!(f.length||recent.length);
 $('pastbox').hidden=!past.length;
 if(!past.length)return;
 if(!past.some(x=>x.k===shown))shown=past[0].k;
 $('pastday').replaceChildren(...past.slice(0,90).map(x=>el('option',{value:x.k},x.d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}))));$('pastday').value=shown;
 const day=past.find(x=>x.k===shown),sum=k=>Math.round(day.items.reduce((s,m)=>s+(+m.t[k]||0),0));
 $('pastsum').textContent=hidden()?'':`${sum('kcal')} cal, ${sum('p')} g protein, ${sum('c')} g carbs, ${sum('f')} g fat.`;
 $('pastlist').replaceChildren(...day.items.map(m=>el('li',{},`${m.n}${m.amount?` (${m.amount})`:''}${cal(m)}`)));
 $('copyday').onclick=()=>copyAll(day.items,day.d.toLocaleDateString('en-US',{month:'short',day:'numeric'}))}
window.initHistory=()=>{$('pastday').onchange=()=>{shown=$('pastday').value;render()};
 // Redraw whenever today's list changes.
 new MutationObserver(render).observe($('ticket'),{childList:true});render()};
})();
