// The public PR board. Entries are typed by members, so they are labelled self-reported.
// With no account service configured, your entries stay on this device.
(()=>{
const query=new URLSearchParams(location.search);
let lift=eventOf(query.get('lift'))?query.get('lift'):'squat',division='',online=[],mine=new Set(),asked=0;
const now=()=>eventOf(lift),kind=key=>{const g=eventOf(key).group;return g==='run'||g==='reps'?g:'lift'};
// Entries saved before running and reps were added called the number weight_lb.
const local=()=>{const v=store.get('fg.board',[]);return Array.isArray(v)?v.map(e=>e&&e.score===undefined?{...e,score:e.weight_lb}:e).filter(ok):[]};
const ok=e=>e&&!!eventOf(e.lift)&&e.score>=eventOf(e.lift).min&&e.score<=eventOf(e.lift).max&&typeof e.author==='string';
const say=(id,t)=>{$(id).textContent=t};
const PRIVATE=/(https?:\/\/|www\.|\S+@\S+\.[a-z]{2,}|\d[\d ().-]{8,}\d)/i;
const result=(key,score,reps)=>kind(key)==='run'?runTime(score):kind(key)==='reps'?`${score} rep${score===1?'':'s'}`:`${score} lb x ${reps}`;
const club=(key,g)=>kind(key)==='run'?`Under ${runTime(g)}`:kind(key)==='reps'?`${g} rep club`:`${g} lb club`;
// Fastest first for running, biggest first for everything else.
const ranked=()=>[...local().map(e=>({...e,local:true})),...online].filter(e=>ok(e)&&e.lift===lift&&(!division||e.division===division))
 .sort((a,b)=>(kind(lift)==='run'?a.score-b.score:b.score-a.score||b.reps-a.reps)||String(a.lifted_on).localeCompare(String(b.lifted_on)));
const button=(t,run,extra={})=>el('button',{type:'button',class:'mini',onclick:run,...extra},t);
function acts(e){const own=e.local||mine.has(e.id),cheered=(store.get('fg.cheered',[])||[]).includes(e.id);
 return el('span',{class:'acts'},own?button('Delete',()=>remove(e)):button(cheered?`Cheered (${e.cheers||0})`:`Cheer (${e.cheers||0})`,()=>cheer(e),{disabled:cheered,'aria-label':`Cheer on ${e.author}`}),own?null:button('Report',()=>report(e)))}
function render(){const list=ranked(),ev=now(),run=kind(lift)==='run',first=list[0]?.score;
 // Bars show how close each result is to the best one, or to the next club.
 const top=Math.max(first||0,ev.goals.find(g=>g>(first||0))||ev.max),share=e=>Math.max(6,(run?first/e.score:e.score/top)*100);
 for(const b of $('groups').children)b.setAttribute('aria-pressed',String(b.dataset.key===ev.group));
 for(const b of $('tabs').children){b.hidden=eventOf(b.dataset.key).group!==ev.group;b.setAttribute('aria-pressed',String(b.dataset.key===lift))}
 $('title').textContent=ev.name;
 // Second, first, third: the way a podium stands.
 $('podium').replaceChildren(...[1,0,2].map(i=>{const e=list[i];return el('div',{class:`step p${i+1}`},el('div',{class:'who'},i===0?el('span',{class:'crown','aria-hidden':'true'},'★'):null,el('b',{},e?e.author:'Open spot'),el('span',{},e?result(lift,e.score,e.reps):'Claim it')),el('div',{class:'block'},el('span',{},['1st','2nd','3rd'][i])))}));
 $('chart').replaceChildren(...list.slice(0,25).map((e,i)=>{const bar=el('i');bar.style.setProperty('--w',share(e)+'%');bar.style.animationDelay=i*60+'ms';
  return el('li',{class:'r'+(i+1)+(e.local||mine.has(e.id)?' me':'')},el('b',{class:'rank'},String(i+1)),el('div',{},el('p',{},el('b',{},e.author),` ${result(lift,e.score,e.reps)}`,el('small',{},`, ${niceDay(e.lifted_on)}${e.local?', only on this device':''}`)),el('div',{class:'track'},bar),acts(e)))}));
 if(!list.length)$('chart').append(el('li',{class:'none'},`Nobody is on the ${ev.name.toLowerCase()} board yet. Be the first.`));
 $('goals').replaceChildren(...ev.goals.filter(g=>g<=ev.max&&g>=ev.min).map(g=>el('span',{class:'goal'+(list.some(e=>(e.local||mine.has(e.id))&&(run?e.score<g:e.score>=g))?' got':'')},club(lift,g))))}
async function load(){
 if(!ready){say('state','The public board is not switched on yet. Entries you add now stay on this device, and only you can see them.');render();return}
 say('state',signedIn()?'':'Sign in on the Account page to post, cheer or report. Anyone can look.');
 const key=lift,turn=++asked;
 try{const rows=(await api(`/rest/v1/board_entries?select=id,author,lift,score,reps,division,lifted_on,cheers&lift=eq.${key}&order=score.${kind(key)==='run'?'asc':'desc'}&limit=200`))||[];
  if(turn!==asked)return;online=rows.map(e=>({...e,score:+e.score}));
  if(signedIn()){const t=await token();mine=new Set((await api('/rest/v1/rpc/my_board_entries',{method:'POST',token:t,body:{}}))||[]);await adminList(t)}}
 catch{say('listmsg','The board could not be loaded. Check your connection.')}
 render()}
async function adminList(t){const status=await api('/rest/v1/rpc/my_status',{method:'POST',token:t,body:{}}).catch(()=>null);if(!status?.admin)return;
 const rows=await api('/rest/v1/rpc/admin_reported_entries',{method:'POST',token:t,body:{}}).catch(()=>null);if(!rows)return;$('admin').hidden=false;
 const decide=async(id,keep)=>{if(!keep&&!await ask('Remove this entry for everyone?','Remove it'))return;await api('/rest/v1/rpc/admin_review_entry',{method:'POST',token:await token(),body:{target:id,keep}});await load()};
 $('reported').replaceChildren(...rows.map(r=>el('p',{},`${r.author}: ${eventOf(r.lift)?.name} ${eventOf(r.lift)?result(r.lift,+r.score,r.reps):r.score}, ${r.reports} report(s)${r.hidden?', hidden':''}. `,button('Keep it',()=>decide(r.id,true)),' ',button('Remove',()=>decide(r.id,false)))));
 if(!rows.length)$('reported').append(el('p',{},'Nothing has been reported.'))}
async function cheer(e){if(!signedIn()){say('listmsg','Sign in on the Account page to cheer.');return}
 try{await api('/rest/v1/board_cheers',{method:'POST',token:await token(),headers:{Prefer:'return=minimal'},body:{entry_id:e.id}});e.cheers=(e.cheers||0)+1}catch(x){if(x.status!==409){say('listmsg','That cheer did not go through.');return}}
 store.set('fg.cheered',[...(store.get('fg.cheered',[])||[]),e.id].slice(-500));render()}
async function report(e){if(!signedIn()){say('listmsg','Sign in on the Account page to report.');return}
 if(!await ask(`Report ${e.author}'s result as not believable or inappropriate?`,'Report it'))return;
 try{await api('/rest/v1/board_reports',{method:'POST',token:await token(),headers:{Prefer:'return=minimal'},body:{entry_id:e.id}});say('listmsg','Thank you. It has been reported.')}
 catch(x){say('listmsg',x.status===409?'You have already reported that one.':'The report did not go through.')}}
async function remove(e){if(!await ask('Take your result off the board?','Take it off'))return;
 if(e.local)store.set('fg.board',local().filter(x=>x.id!==e.id));
 else try{await api('/rest/v1/board_entries?id=eq.'+encodeURIComponent(e.id),{method:'DELETE',token:await token()});online=online.filter(x=>x.id!==e.id)}catch{say('listmsg','That could not be removed.');return}
 say('listmsg','Removed.');render()}

const show_=key=>{lift=key;$('lift').value=key;online=[];say('listmsg','');fields();render();if(ready)load()};
$('groups').append(...GROUPS.map(([g,t])=>button(t,()=>show_(EVENTS.find(e=>e.group===g).key),{'data-key':g})));
$('tabs').append(...EVENTS.map(e=>button(e.name,()=>show_(e.key),{'data-key':e.key})));
$('lift').append(...GROUPS.map(([g,t])=>el('optgroup',{label:t},...EVENTS.filter(e=>e.group===g).map(e=>el('option',{value:e.key},e.name)))));$('lift').value=lift;
// The form asks only for what the chosen event needs.
function fields(){const k=kind($('lift').value);for(const n of document.querySelectorAll('[data-for]'))n.hidden=!n.dataset.for.split(' ').includes(k)}
$('lift').onchange=()=>show_($('lift').value);fields();
$('division').onchange=()=>{division=$('division').value;render()};
const minor=!canCompete();$('post').hidden=minor;$('teennote').hidden=!minor;
$('born').value=store.get('fg.birthyear','');$('author').value=store.get('fg.nick','');
$('date').value=$('date').max=isoDay();
// Arriving from a record on the PR page fills the form in.
const given=+query.get('v');
if(given>0){if(kind(lift)==='run'){$('hr').value=Math.floor(given/3600)||'';$('min').value=Math.floor(given/60)%60;$('sec').value=Math.floor(given%60)}
 else if(kind(lift)==='reps')$('reps').value=Math.round(given);else{$('weight').value=Math.round(given);$('reps').value=Math.round(+query.get('reps'))||1}
 if(/^\d{4}-\d\d-\d\d$/.test(query.get('date')))$('date').value=query.get('date')}
$('post').onsubmit=async ev=>{ev.preventDefault();
 const e=eventOf($('lift').value),k=kind(e.key),author=$('author').value.trim(),born=+$('born').value,date=$('date').value,div=$('mydivision').value;
 const score=k==='run'?(+$('hr').value||0)*3600+(+$('min').value||0)*60+(+$('sec').value||0):k==='reps'?Math.round(+$('reps').value):Math.round(+$('weight').value*10)/10;
 const reps=k==='lift'?Math.round(+$('reps').value):1;
 const range=k==='run'?`Enter a time from ${runTime(e.min)} to ${runTime(e.max)}.`:k==='reps'?`Enter ${e.min} to ${e.max} reps.`:`Enter a weight from ${e.min} to ${e.max} lb.`;
 const problem=author.length<2||author.length>24?'Add a nickname to show.':PRIVATE.test(author)?'No links, email addresses or phone numbers.':
  !(born>=1900&&new Date().getFullYear()-born>=MIN_COMPETE)?'The board is for ages 14 and up, by the end of this year.':!(score>=e.min&&score<=e.max)?range:!(reps>=1&&reps<=30)?'Enter 1 to 30 reps.':!(date&&date<=isoDay())?'Check the date.':!$('agree').checked?'Tick the box to say this is a real result of yours.':'';
 if(problem){say('postmsg',problem);return}
 if(!ready){store.set('fg.board',[{id:'local'+Date.now(),author,lift:e.key,score,reps,division:div,lifted_on:date,cheers:0},...local().filter(x=>x.lift!==e.key)]);say('postmsg','Saved on this device. Others will see it once the public board is switched on.')}
 else{if(!signedIn()){say('postmsg','Sign in on the Account page first.');return}say('postmsg','Posting.');
  try{await api('/rest/v1/rpc/post_board_entry',{method:'POST',token:await token(),body:{p_birth_year:born,p_author:author,p_lift:e.key,p_score:score,p_reps:reps,p_division:div,p_date:date}});say('postmsg','Your result is on the board.')}
  catch{say('postmsg','That did not post. Check what you typed and try again.');return}}
 store.set('fg.birthyear',born);store.set('fg.nick',author);lift=e.key;$('agree').checked=false;celebrate();await load()};
load();
})();
