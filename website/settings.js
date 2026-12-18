// Settings: page color, button and accent colors, and backup of the data kept on this device.
const CLASSIC={a:'#c49a45',o:'#9e3b2e'};
const PICKS=[
 {n:'Forge brass',a:'#c49a45',o:'#9e3b2e'},{n:'Ember',a:'#e8924a',o:'#8e2f22'},{n:'Cold steel',a:'#92b8cf',o:'#41607a'},
 {n:'Verdigris',a:'#73c7ac',o:'#2f6b5c'},{n:'Royal plum',a:'#cba6ec',o:'#5d3c8a'},{n:'Gold leaf',a:'#ffd36b',o:'#7a1f1f'},
 {n:'Field green',a:'#b9d46a',o:'#3f6b2a'},{n:'Rose copper',a:'#e7a08f',o:'#8a3a52'},{n:'Ocean',a:'#6fd0e8',o:'#1f5f8b'},{n:'Mono',a:'#d8d8d8',o:'#454a50'}];
const COLORNAMES=[['#ff0000','red'],['#ff8000','orange'],['#ffd000','gold'],['#80ff00','lime'],['#00c040','green'],['#00c8c8','teal'],['#0080ff','blue'],['#6030ff','indigo'],['#c030ff','purple'],['#ff30a0','pink'],['#808080','gray'],['#ffffff','white'],['#000000','black'],['#7a4a22','brown']];
function nameOf(h){let best='',d=1e9;for(const[c,n]of COLORNAMES){const e=[1,3,5].reduce((s,i)=>s+(parseInt(h.slice(i,i+2),16)-parseInt(c.slice(i,i+2),16))**2,0);if(e<d){d=e;best=n}}return best}
const cur=()=>{const t=store.get('fg.theme',null);return{a:t&&hexOk(t.a)?t.a:CLASSIC.a,o:t&&hexOk(t.o)?t.o:CLASSIC.o,id:t?.id,glow:!!t?.glow}};
function save(a,o,id,glow){const same=a.toLowerCase()===CLASSIC.a&&o.toLowerCase()===CLASSIC.o;
 if(same)try{localStorage.removeItem('fg.theme')}catch{}else store.set('fg.theme',{id:id||'custom',a:a.toLowerCase(),o:o.toLowerCase(),glow:!!glow});applyLook();paint()}
function note(){const c=cur(),n=$('colornote');const onBtn=bestOn(c.o),r=contrast(onBtn,c.o);
 const pageBg=pageMode()==='light'?'#f0eadb':'#2b2d2f',ra=contrast(c.a,pageBg);
 const msgs=[];if(r<4.5)msgs.push('Button text is hard to read on that color, so try one that is lighter or darker.');
 if(pageMode()==='light'&&ra<3)msgs.push('That accent is darkened a little on the light page so it stays readable.');
 if(contrast(c.o,pageBg)<1.6)msgs.push('That button color is close to the page color, so buttons will be hard to spot. Borders still outline them.');
 n.textContent=msgs.join(' ')||'Text on buttons and accents stays readable with these colors.'}
function paint(){const c=cur(),m=store.get('fg.mode','dark');
 for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===m));
 $('cb').value=c.o;$('ca').value=c.a;$('cbname').textContent=nameOf(c.o);$('caname').textContent=nameOf(c.a);
 for(const b of $('sw').children)b.setAttribute('aria-pressed',String(b.dataset.a===c.a&&b.dataset.o===c.o));note()}
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{store.set('fg.mode',b.dataset.mode);applyLook();paint()};
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change',()=>{applyLook();paint()});
$('sw').replaceChildren(...PICKS.map(p=>{const b=el('button',{type:'button','aria-pressed':'false',onclick:()=>save(p.a,p.o,p.n.toLowerCase().replace(/ /g,'-'),p.n==='Gold leaf')},
 (()=>{const w=el('span',{class:'sw','aria-hidden':'true'});for(const x of[p.a,p.o,p.a]){const i=el('i');i.style.background=x;w.append(i)}return w})(),p.n);b.dataset.a=p.a;b.dataset.o=p.o;return b}));
$('cb').oninput=()=>save(cur().a,$('cb').value);
$('ca').oninput=()=>save($('ca').value,cur().o);
$('reset').onclick=()=>{try{localStorage.removeItem('fg.theme')}catch{}applyLook();paint();$('colornote').textContent='Back to the classic brass and oxblood.'};
/* ---------- backup ---------- */
const mine=()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('fg.'))o[k]=localStorage.getItem(k)}return o};
$('exportbtn').append(barbell('Save a backup',()=>{const data=mine(),n=Object.keys(data).length;
 const blob=new Blob([JSON.stringify({app:'Forge Gainz',version:1,saved:new Date().toISOString(),data},null,1)],{type:'application/json'});
 const a=el('a',{href:URL.createObjectURL(blob),download:`forge-gainz-backup-${isoDay(new Date())}.json`});document.body.append(a);a.click();a.remove();
 $('datamsg').textContent=`Saved ${n} items to a file called ${a.download}.`}));
$('imp').onchange=async()=>{const f=$('imp').files[0];$('imp').value='';if(!f)return;const msg=$('datamsg');
 try{if(f.size>8e6)throw 0;const j=JSON.parse(await f.text());if(!j||j.app!=='Forge Gainz'||typeof j.data!=='object'||!j.data)throw 0;
  const keys=Object.keys(j.data).filter(k=>/^fg\.[a-z0-9._-]{1,60}$/i.test(k)&&typeof j.data[k]==='string'&&j.data[k].length<4e6);
  for(const k of keys)JSON.parse(j.data[k]);
  if(!keys.length)throw 0;
  if(!await ask(`Replace the data on this device with ${keys.length} items from this backup? It overwrites matching items.`,'Replace'))return;
  for(const k of keys)localStorage.setItem(k,j.data[k]);applyLook();paint();msg.textContent=`Imported ${keys.length} items. Open any page to see them.`}
 catch{msg.textContent='That file is not a Forge Gainz backup, so nothing was changed.'}};
/* ---------- weekly goals ---------- */
(()=>{const g=store.get('fg.goals',{sessions:0,runs:0});
 for(const[id,k,max]of[['gs','sessions',7],['gr','runs',7]]){const s=$(id);for(let i=0;i<=max;i++)s.append(el('option',{value:i},i?String(i):'No goal'));s.value=String(Math.min(max,Math.max(0,+g[k]||0)));
  s.onchange=()=>{const v=store.get('fg.goals',{sessions:0,runs:0});v[k]=+s.value;store.set('fg.goals',v);const n=(+v.sessions||0),r=(+v.runs||0);$('goalmsg').textContent=n||r?`Saved. Your week: ${[n?n+' workout'+(n>1?'s':''):'',r?r+' run'+(r>1?'s':''):''].filter(Boolean).join(' and ')}.`:'Goal cleared.'}}})();
/* ---------- what is new ---------- */
const NEWS=[
 ['Settings','Light or dark page, your own button and accent colors, and backups.'],
 ['Repeat last time','One tap on the Log page fills in last session\'s weights and reps.'],
 ['Ghost sets','Each set shows what you did last time, and tells you when you beat it.'],
 ['Comeback mode','After two weeks away, the weights start lighter and build back up.'],
 ['Weekly goals','Set workouts and runs per week and watch the home page fill in.'],
 ['Pick up where you left off','A half-finished workout now has a shortcut on the home page.'],
 ['Rest day ideas','Rest days suggest a stretch, a walk or mobility work.']];
$('newlist').replaceChildren(...NEWS.map(([t,d])=>el('li',{},el('b',{},t+'. '),d)));
store.set('fg.seen',WHATS_NEW);
paint();
