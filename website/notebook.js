// Coach's notebook: short free-form entries, saved on this device, searchable and tagged by lift or topic.
(()=>{
const TOPICS=['General','Form and cues','Injury or pain','Sleep and recovery','Food','Mindset'];
const LIFTS=(typeof EVENTS!=='undefined'?EVENTS:[]).filter(e=>e.group!=='run').map(e=>e.name);
const tags=[...TOPICS,...LIFTS];
const rows=()=>{const v=store.get('fg.book',[]);return(Array.isArray(v)?v:[]).filter(r=>r&&typeof r.text==='string'&&/^\d{4}-\d\d-\d\d$/.test(r.date))};
$('nd').value=isoDay();$('nt').replaceChildren(...tags.map(t=>el('option',{value:t},t)));$('nf').replaceChildren(el('option',{value:''},'Everything'),...tags.map(t=>el('option',{value:t},t)));
let editing=null;
const left=()=>$('nleft').textContent=1000-$('ntext').value.length+' characters left';$('ntext').oninput=left;left();
$('nsave').append(barbell('Save entry',()=>$('nform').requestSubmit?.()));
$('nform').onsubmit=ev=>{ev.preventDefault();const text=$('ntext').value.trim().slice(0,1000),date=$('nd').value;
 if(!text){$('nmsg').textContent='Write something first.';return}
 if(!/^\d{4}-\d\d-\d\d$/.test(date)||date>isoDay()){$('nmsg').textContent='Pick a date that is not in the future.';return}
 const all=rows(),tag=tags.includes($('nt').value)?$('nt').value:'General';
 const next=editing?all.map(r=>r.id===editing?{...r,date,tag,text}:r):[...all,{id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),date,tag,text}];
 if(!store.set('fg.book',next.slice(-500))){$('nmsg').textContent='This browser would not save it.';return}
 $('nmsg').textContent=editing?'Entry updated.':'Saved to your notebook.';editing=null;$('ntext').value='';left();draw()};
function draw(){const q=$('nq').value.trim().toLowerCase(),f=$('nf').value;
 const rs=rows().filter(r=>(!f||r.tag===f)&&(!q||r.text.toLowerCase().includes(q)||String(r.tag).toLowerCase().includes(q))).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
 $('ncount').textContent=rows().length?`${rs.length} of ${rows().length} entr${rows().length===1?'y':'ies'}.`:'No entries yet. Your first one goes in the box above.';
 $('nlist').replaceChildren(...rs.slice(0,100).map(r=>el('article',{class:'leaf'},
  el('div',{class:'meta'},el('b',{},niceDay(r.date)),el('span',{class:'tagp'},r.tag||'General'),
   el('button',{type:'button',class:'mini','aria-label':'Edit entry from '+niceDay(r.date),onclick:()=>{editing=r.id;$('nd').value=r.date;$('nt').value=r.tag;$('ntext').value=r.text;left();$('ntext').focus();$('nmsg').textContent='Editing. Save to keep your changes.'}},'Edit'),
   el('button',{type:'button',class:'mini','aria-label':'Delete entry from '+niceDay(r.date),onclick:async()=>{if(await ask('Delete this entry for good?','Delete')){store.set('fg.book',rows().filter(x=>x.id!==r.id));draw()}}},'Delete')),
  el('p',{},r.text))))}
$('nq').oninput=draw;$('nf').onchange=draw;draw();
})();
