// The public PR board. Entries are typed by members, so they are labelled self-reported.
// With no account service configured, your entries stay on this device.
(()=>{
const query=new URLSearchParams(location.search);
let lift=LIFTS.some(l=>l.key===query.get('lift'))?query.get('lift'):'squat',division='',online=[],mine=new Set();
const liftNow=()=>LIFTS.find(l=>l.key===lift);
const ok=e=>e&&LIFTS.some(l=>l.key===e.lift)&&e.weight_lb>0&&e.weight_lb<=1100&&typeof e.author==='string';
const local=()=>{const v=store.get('fg.board',[]);return Array.isArray(v)?v.filter(ok):[]};
const say=(id,t)=>{$(id).textContent=t};
const PRIVATE=/(https?:\/\/|www\.|\S+@\S+\.[a-z]{2,}|\d[\d ().-]{8,}\d)/i;
const ranked=()=>[...local().map(e=>({...e,local:true})),...online].filter(e=>ok(e)&&e.lift===lift&&(!division||e.division===division))
 .sort((a,b)=>b.weight_lb-a.weight_lb||b.reps-a.reps||String(a.lifted_on).localeCompare(String(b.lifted_on)));
const PLATES=[135,225,315,405,495];
const button=(t,run,extra={})=>el('button',{type:'button',class:'mini',onclick:run,...extra},t);
function acts(e){const own=e.local||mine.has(e.id),cheered=(store.get('fg.cheered',[])||[]).includes(e.id);
 return el('span',{class:'acts'},own?button('Delete',()=>remove(e)):button(cheered?`Cheered (${e.cheers||0})`:`Cheer (${e.cheers||0})`,()=>cheer(e),{disabled:cheered,'aria-label':`Cheer on ${e.author}`}),own?null:button('Report',()=>report(e)))}
function render(){const list=ranked(),l=liftNow(),top=Math.max(list[0]?.weight_lb||0,PLATES.find(p=>p>(list[0]?.weight_lb||0))||l.max);
 for(const b of $('tabs').children)b.setAttribute('aria-pressed',String(b.dataset.key===lift));
 $('title').textContent=l.name;
 // Second, first, third: the way a podium stands.
 $('podium').replaceChildren(...[1,0,2].map(i=>{const e=list[i];return el('div',{class:`step p${i+1}`},el('div',{class:'who'},i===0?el('span',{class:'crown','aria-hidden':'true'},'★'):null,el('b',{},e?e.author:'Open spot'),el('span',{},e?`${e.weight_lb} lb x ${e.reps}`:'Claim it')),el('div',{class:'block'},el('span',{},['1st','2nd','3rd'][i])))}));
 $('chart').replaceChildren(...list.slice(0,25).map((e,i)=>{const bar=el('i');bar.style.setProperty('--w',Math.max(6,e.weight_lb/top*100)+'%');bar.style.animationDelay=i*60+'ms';
  return el('li',{class:'r'+(i+1)+(e.local||mine.has(e.id)?' me':'')},el('b',{class:'rank'},String(i+1)),el('div',{},el('p',{},el('b',{},e.author),` ${e.weight_lb} lb x ${e.reps}`,el('small',{},`, ${niceDay(e.lifted_on)}${e.local?', only on this device':''}`)),el('div',{class:'track'},bar),acts(e)))}));
 if(!list.length)$('chart').append(el('li',{class:'none'},`Nobody is on the ${l.name.toLowerCase()} board yet. Be the first.`));
 $('goals').replaceChildren(...PLATES.filter(p=>p<=l.max).map(p=>el('span',{class:'goal'+((list.some(e=>(e.local||mine.has(e.id))&&e.weight_lb>=p))?' got':'')},`${p} lb club`)))}
async function load(){
 if(!ready){say('state','The public board is not switched on yet. Entries you add now stay on this device, and only you can see them.');render();return}
 say('state',signedIn()?'':'Sign in on the Account page to post, cheer or report. Anyone can look.');
 try{online=(await api('/rest/v1/board_entries?select=id,author,lift,weight_lb,reps,division,lifted_on,cheers&order=weight_lb.desc&limit=1000'))||[];
  online=online.map(e=>({...e,weight_lb:+e.weight_lb}));
  if(signedIn()){const t=await token();mine=new Set((await api('/rest/v1/rpc/my_board_entries',{method:'POST',token:t,body:{}}))||[]);await adminList(t)}}
 catch{say('listmsg','The board could not be loaded. Check your connection.')}
 render()}
async function adminList(t){const status=await api('/rest/v1/rpc/my_status',{method:'POST',token:t,body:{}}).catch(()=>null);if(!status?.admin)return;
 const rows=await api('/rest/v1/rpc/admin_reported_entries',{method:'POST',token:t,body:{}}).catch(()=>null);if(!rows)return;$('admin').hidden=false;
 const decide=async(id,keep)=>{if(!keep&&!await ask('Remove this entry for everyone?','Remove it'))return;await api('/rest/v1/rpc/admin_review_entry',{method:'POST',token:await token(),body:{target:id,keep}});await load()};
 $('reported').replaceChildren(...rows.map(r=>el('p',{},`${r.author}: ${r.lift} ${r.weight_lb} lb x ${r.reps}, ${r.reports} report(s)${r.hidden?', hidden':''}. `,button('Keep it',()=>decide(r.id,true)),' ',button('Remove',()=>decide(r.id,false)))));
 if(!rows.length)$('reported').append(el('p',{},'Nothing has been reported.'))}
async function cheer(e){if(!signedIn()){say('listmsg','Sign in on the Account page to cheer.');return}
 try{await api('/rest/v1/board_cheers',{method:'POST',token:await token(),headers:{Prefer:'return=minimal'},body:{entry_id:e.id}});e.cheers=(e.cheers||0)+1}catch(x){if(x.status!==409){say('listmsg','That cheer did not go through.');return}}
 store.set('fg.cheered',[...(store.get('fg.cheered',[])||[]),e.id].slice(-500));render()}
async function report(e){if(!signedIn()){say('listmsg','Sign in on the Account page to report.');return}
 if(!await ask(`Report ${e.author}'s lift as not believable or inappropriate?`,'Report it'))return;
 try{await api('/rest/v1/board_reports',{method:'POST',token:await token(),headers:{Prefer:'return=minimal'},body:{entry_id:e.id}});say('listmsg','Thank you. It has been reported.')}
 catch(x){say('listmsg',x.status===409?'You have already reported that one.':'The report did not go through.')}}
async function remove(e){if(!await ask('Take your lift off the board?','Take it off'))return;
 if(e.local)store.set('fg.board',local().filter(x=>x.id!==e.id));
 else try{await api('/rest/v1/board_entries?id=eq.'+encodeURIComponent(e.id),{method:'DELETE',token:await token()});online=online.filter(x=>x.id!==e.id)}catch{say('listmsg','That could not be removed.');return}
 say('listmsg','Removed.');render()}

$('tabs').append(...LIFTS.map(l=>button(l.name,()=>{lift=l.key;$('lift').value=l.key;render()},{'data-key':l.key})));
$('lift').append(...LIFTS.map(l=>el('option',{value:l.key},l.name)));$('lift').value=lift;
$('division').onchange=()=>{division=$('division').value;render()};
const minor=isMinor();$('post').hidden=minor;$('teennote').hidden=!minor;
$('born').value=store.get('fg.birthyear','');$('author').value=store.get('fg.nick','');
$('date').value=$('date').max=isoDay();
// Arriving from a record on the PR page fills the form in.
if(+query.get('w')>0){$('weight').value=Math.round(+query.get('w'));$('reps').value=Math.round(+query.get('reps'))||1;if(/^\d{4}-\d\d-\d\d$/.test(query.get('date')))$('date').value=query.get('date')}
$('post').onsubmit=async ev=>{ev.preventDefault();
 const l=LIFTS.find(x=>x.key===$('lift').value),author=$('author').value.trim(),born=+$('born').value,w=Math.round(+$('weight').value*10)/10,reps=Math.round(+$('reps').value),date=$('date').value,div=$('mydivision').value;
 const problem=author.length<2||author.length>24?'Add a nickname to show.':PRIVATE.test(author)?'No links, email addresses or phone numbers.':
  !(born>=1900&&new Date().getFullYear()-born>=19)?'The board is for adults, 19 and up by the end of this year.':!(w>=45&&w<=l.max)?`Enter a weight from 45 to ${l.max} lb.`:!(reps>=1&&reps<=30)?'Enter 1 to 30 reps.':!(date&&date<=isoDay())?'Check the date.':!$('agree').checked?'Tick the box to say this is a real lift of yours.':'';
 if(problem){say('postmsg',problem);return}
 if(!ready){store.set('fg.board',[{id:'local'+Date.now(),author,lift:l.key,weight_lb:w,reps,division:div,lifted_on:date,cheers:0},...local().filter(e=>e.lift!==l.key)]);say('postmsg','Saved on this device. Others will see it once the public board is switched on.')}
 else{if(!signedIn()){say('postmsg','Sign in on the Account page first.');return}say('postmsg','Posting.');
  try{await api('/rest/v1/rpc/post_board_entry',{method:'POST',token:await token(),body:{p_birth_year:born,p_author:author,p_lift:l.key,p_weight:w,p_reps:reps,p_division:div,p_date:date}});say('postmsg','Your lift is on the board.')}
  catch{say('postmsg','That did not post. Check what you typed and try again.');return}}
 store.set('fg.birthyear',born);store.set('fg.nick',author);lift=l.key;$('agree').checked=false;celebrate();await load()};
load();
})();
