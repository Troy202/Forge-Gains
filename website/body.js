// Body measurements (saved as plain numbers) and progress photos (saved in IndexedDB on this device).
(()=>{
const d=store.get('fg.diet',null);
if(isMinor()||d?.health?.includes?.('eating')){$('all').hidden=true;$('gate').hidden=false;return}
const unit=store.get('fg.unit','lb'),KG=0.45359237,IN=2.54;
$('lenu').textContent=unit==='kg'?'centimeters':'inches';
const FIELDS=[['mw','w','Weight',unit],['mc','chest','Chest',unit==='kg'?'cm':'in'],['mwa','waist','Waist',unit==='kg'?'cm':'in'],['mh','hips','Hips',unit==='kg'?'cm':'in'],['ma','arm','Arm',unit==='kg'?'cm':'in'],['mt','thigh','Thigh',unit==='kg'?'cm':'in']];
const rows=()=>{const v=store.get('fg.body',[]);return(Array.isArray(v)?v:[]).filter(r=>r&&/^\d{4}-\d\d-\d\d$/.test(r.date)).sort((a,b)=>a.date.localeCompare(b.date))};
let metric='w';
$('md').value=isoDay();
const num=s=>{const n=parseFloat(String(s).replace(',','.'));return Number.isFinite(n)?n:null};
$('msave').append(barbell('Save',()=>$('mform').dispatchEvent(new Event('submit',{cancelable:true}))));
$('mform').onsubmit=ev=>{ev.preventDefault();const date=$('md').value;if(!/^\d{4}-\d\d-\d\d$/.test(date)||date>isoDay()){$('mmsg').textContent='Pick a date that is not in the future.';return}
 const r={date};let any=false;
 for(const[id,k,name]of FIELDS){const raw=$(id).value.trim();if(!raw)continue;const n=num(raw);const lim=k==='w'?[20,700]:[5,200];
  if(n==null||n<lim[0]||n>lim[1]){$('mmsg').textContent=`${name} should be a number between ${lim[0]} and ${lim[1]}.`;return}
  r[k]=k==='w'?(unit==='kg'?n/KG:n):(unit==='kg'?n/IN:n);any=true}
 if(!any){$('mmsg').textContent='Enter at least one measurement.';return}
 const all=rows().filter(x=>x.date!==date);const old=rows().find(x=>x.date===date);
 if(!store.set('fg.body',[...all,{...old,...r}].slice(-800))){$('mmsg').textContent='This browser would not save it.';return}
 for(const[id]of FIELDS)$(id).value='';$('mmsg').textContent='Saved.';draw()};
const shown=(k,v)=>k==='w'?Math.round((unit==='kg'?v*KG:v)*10)/10:Math.round((unit==='kg'?v*IN:v)*10)/10;
function draw(){const rs=rows();
 $('mtabs').replaceChildren(...FIELDS.map(([,k,name])=>el('button',{type:'button','aria-pressed':String(metric===k),onclick:()=>{metric=k;draw()}},name)));
 const pts=rs.filter(r=>typeof r[metric]==='number'),unitTxt=FIELDS.find(f=>f[1]===metric)[3],name=FIELDS.find(f=>f[1]===metric)[2];
 const box=$('bchart');
 if(pts.length<2){box.replaceChildren(el('p',{},pts.length?`One entry so far: ${shown(metric,pts[0][metric])} ${unitTxt}. Add another later and the line will draw.`:`No ${name.toLowerCase()} entries yet.`));$('bnote').textContent=''}
 else{const NS='http://www.w3.org/2000/svg',node=(t,a,txt)=>{const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);if(txt!=null)n.textContent=txt;return n};
  const v=pts.map(p=>shown(metric,p[metric])),lo=Math.min(...v),hi=Math.max(...v),pad=(hi-lo)*.2||1,y0=lo-pad,y1=hi+pad,W=640,H=240,L=46,R=14,T=14,B=30,t0=Date.parse(pts[0].date),t1=Date.parse(pts.at(-1).date);
  const X=dt=>L+(Date.parse(dt)-t0)/(t1-t0||1)*(W-L-R),Y=n=>T+(1-(n-y0)/(y1-y0))*(H-T-B);
  const svg=node('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':`${name}: from ${v[0]} to ${v.at(-1)} ${unitTxt} over ${pts.length} entries.`});
  for(let i=0;i<=3;i++){const n=y0+(y1-y0)*i/3;svg.append(node('line',{x1:L,x2:W-R,y1:Y(n),y2:Y(n),class:'gd'}),node('text',{x:L-6,y:Y(n)+4,'text-anchor':'end'},String(Math.round(n*10)/10)))}
  svg.append(node('text',{x:L,y:H-8},niceDay(pts[0].date)),node('text',{x:W-R,y:H-8,'text-anchor':'end'},niceDay(pts.at(-1).date)),node('polyline',{class:'ln',points:pts.map((p,i)=>`${X(p.date)},${Y(v[i])}`).join(' ')}));
  pts.forEach((p,i)=>svg.append(node('circle',{class:'dt',cx:X(p.date),cy:Y(v[i]),r:5})));box.replaceChildren(svg);
  const df=Math.round((v.at(-1)-v[0])*10)/10;$('bnote').textContent=`${v.at(-1)} ${unitTxt} now, ${df===0?'unchanged':(df>0?'up ':'down ')+Math.abs(df)+' '+unitTxt} since ${niceDay(pts[0].date)}.`}
 const t=$('mtable');t.replaceChildren(el('thead',{},el('tr',{},el('th',{},'Date'),...FIELDS.map(f=>el('th',{},f[2])),el('th',{},''))),el('tbody',{},...rs.slice().reverse().slice(0,30).map(r=>el('tr',{},el('td',{},niceDay(r.date)),...FIELDS.map(f=>el('td',{},typeof r[f[1]]==='number'?String(shown(f[1],r[f[1]])):'')),
  el('td',{},el('button',{type:'button',class:'mini','aria-label':'Delete entry from '+niceDay(r.date),onclick:async()=>{if(await ask('Delete the entry from '+niceDay(r.date)+'?','Delete')){store.set('fg.body',rows().filter(x=>x.date!==r.date));draw()}}},'Delete'))))))}
/* ---------- photos in IndexedDB ---------- */
const DB='fg-photos';
const open=()=>new Promise((ok,no)=>{try{const q=indexedDB.open(DB,1);q.onupgradeneeded=()=>q.result.createObjectStore('p',{keyPath:'id'});q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)}catch(e){no(e)}});
const tx=async(mode,fn)=>{const db=await open();return new Promise((ok,no)=>{const t=db.transaction('p',mode),s=t.objectStore('p'),r=fn(s);t.oncomplete=()=>{db.close();ok(r?.result)};t.onerror=()=>{db.close();no(t.error)}})};
const list=async()=>(await tx('readonly',s=>s.getAll()))||[];
const urls=[];
async function shrink(file){const bmp=await createImageBitmap(file),k=Math.min(1,1200/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
 return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(),'image/jpeg',.82))}
async function photos(){for(const u of urls.splice(0))URL.revokeObjectURL(u);let ps=[];
 try{ps=(await list()).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id))}catch{$('pmsg').textContent='This browser is not letting the site save photos, so this section is off.';$('pin').disabled=true;return}
 $('photos').replaceChildren(...ps.map(p=>{const u=URL.createObjectURL(p.blob);urls.push(u);const i=el('img',{src:u,alt:'Progress photo from '+niceDay(p.date),loading:'lazy'});
  return el('figure',{},i,el('figcaption',{},niceDay(p.date),el('button',{type:'button',class:'mini','aria-label':'Delete photo from '+niceDay(p.date),onclick:async()=>{if(await ask('Delete this photo for good?','Delete')){await tx('readwrite',s=>s.delete(p.id));photos()}}},'Delete')))}));
 if(!ps.length)$('photos').replaceChildren(el('p',{},'No photos yet. Same light and same spot each time makes the best comparison.'));
 $('pcmp').disabled=ps.length<2;$('cmp').hidden=true;$('pcmp').onclick=()=>{const a=ps[0],b=ps.at(-1),mk=p=>{const u=URL.createObjectURL(p.blob);urls.push(u);return el('figure',{},el('img',{src:u,alt:'Photo from '+niceDay(p.date)}),el('figcaption',{},niceDay(p.date)))};$('cmp').replaceChildren(mk(a),mk(b));$('cmp').hidden=false}}
$('pin').onchange=async()=>{const f=$('pin').files[0];$('pin').value='';if(!f)return;
 if(!/^image\//.test(f.type)){$('pmsg').textContent='Pick an image file.';return}
 try{const blob=await shrink(f);await tx('readwrite',s=>s.put({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),date:isoDay(),blob}));$('pmsg').textContent='Photo saved on this device.';photos()}
 catch{$('pmsg').textContent='That photo could not be saved. Try a different picture.'}};
draw();photos();
})();
