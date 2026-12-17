// The running leaderboard on the Run page. It reads the same public entries as the PR board,
// so nobody appears on it unless they chose to post. Times are self-reported.
(()=>{
let key='5k',division='',online=[],mine=new Set(),asked=0,failed=false;
const event=()=>eventOf(key);
const local=()=>{const v=store.get('fg.board',[]);return Array.isArray(v)?v:[]};
const ok=e=>e&&e.lift===key&&typeof e.author==='string'&&e.score>=event().min&&e.score<=event().max&&(!division||e.division===division);
const ranked=()=>[...local().filter(ok).map(e=>({...e,own:true})),...online.filter(ok).map(e=>({...e,own:mine.has(e.id)}))]
 .sort((a,b)=>a.score-b.score||String(a.lifted_on).localeCompare(String(b.lifted_on)));
const place=n=>n+(['th','st','nd','rd'][n%10>3||Math.floor(n%100/10)===1?0:n%10]);
const gap=s=>runTime(Math.max(1,Math.round(s)));
const button=(t,run,extra={})=>el('button',{type:'button',class:'mini',onclick:run,...extra},t);

// Where your best time would put you, and who is next to catch.
function standing(list){const ev=event(),best=Runs.records(store.get('fg.runs',[]).filter(Runs.okRun)).find(r=>r.m===ev.m)?.record;
 const box=$('lb-you'),others=list.filter(e=>!e.own),posted=list.find(e=>e.own);
 const time_=best?Math.min(Math.floor(best.s),posted?posted.score:Infinity):posted?.score;
 if(!time_){box.replaceChildren(el('p',{},`Run a ${ev.name} to get on this leaderboard.`));return}
 const above=others.filter(e=>e.score<=time_),next=above.at(-1),rank=above.length+1;
 const words=!others.length?`Your best ${ev.name} is ${runTime(time_)}. Nobody else has posted a time to chase yet.`:`Your best is ${runTime(time_)}, ${posted&&posted.score===time_?'holding':'good for'} ${place(rank)} place.`+(next?` ${gap(time_-next.score+1)} faster passes ${next.author}.`:' Nobody is faster.');
 const newer=best&&(!posted||Math.floor(best.s)<posted.score);
 box.replaceChildren(el('p',{},words),newer&&!isMinor()?el('a',{class:'mini',href:`board.html?lift=${key}&v=${Math.floor(best.s)}&reps=1&date=${best.date}`},`Post my ${runTime(best.s)}`):'')}

function row(e,i,first){const bar=el('i');bar.style.width=Math.max(6,first/e.score*100)+'%';
 const cheered=(store.get('fg.cheered',[])||[]).includes(e.id);
 return el('li',{class:(i<3?'m'+(i+1):'')+(e.own?' me':'')},el('b',{class:'rank'},String(i+1)),el('div',{},
  el('p',{},el('b',{},e.author),` ${runTime(e.score)}`,el('small',{},`, ${niceDay(e.lifted_on)}${i?`, ${gap(e.score-first)} behind 1st`:''}`)),el('div',{class:'lbtrack'},bar),
  e.own?el('span',{class:'you'},'You'):el('span',{class:'acts'},
   button('Race this time',()=>{Runs.race({m:event().m,s:e.score,name:e.author});$('target').scrollIntoView({block:'center'})},{'aria-label':`Race ${e.author}'s time`}),
   button(`${cheered?'Cheered':'Cheer'} (${e.cheers||0})`,()=>cheer(e),{disabled:cheered,'aria-label':`Cheer on ${e.author}`}))))}
function render(){const list=ranked();
 for(const b of $('lb-tabs').children)b.setAttribute('aria-pressed',String(b.dataset.key===key));
 standing(list);
 $('lb-list').replaceChildren(...list.slice(0,10).map((e,i)=>row(e,i,list[0].score)));
 if(!list.length)$('lb-list').append(el('li',{class:'none'},`No ${event().name} times posted yet. First place is open.`));
 $('lb-state').textContent=!ready?'The public leaderboard is not switched on yet, so only times you post on this device show here.':failed?'The leaderboard could not be loaded. Check your connection.':signedIn()?'':'Sign in on the Account page to post a time or cheer.'}
async function load(){render();if(!ready)return;const asking=key,turn=++asked;
 try{const rows=(await api(`/rest/v1/board_entries?select=id,author,lift,score,reps,division,lifted_on,cheers&lift=eq.${asking}&order=score.asc&limit=200`))||[];
  const own=signedIn()?(await api('/rest/v1/rpc/my_board_entries',{method:'POST',token:await token(),body:{}}))||[]:[];
  if(turn!==asked)return;online=rows.map(e=>({...e,score:+e.score}));mine=new Set(own);failed=false}
 catch{if(turn!==asked)return;failed=true}
 render()}
async function cheer(e){if(!signedIn()){$('lb-msg').textContent='Sign in on the Account page to cheer.';return}
 try{await api('/rest/v1/board_cheers',{method:'POST',token:await token(),headers:{Prefer:'return=minimal'},body:{entry_id:e.id}});e.cheers=(e.cheers||0)+1}catch(x){if(x.status!==409){$('lb-msg').textContent='That cheer did not go through.';return}}
 store.set('fg.cheered',[...(store.get('fg.cheered',[])||[]),e.id].slice(-500));render()}

$('lb-tabs').append(...RUNS.map(r=>button(r.name,()=>{key=r.key;online=[];$('lb-msg').textContent='';load()},{'data-key':r.key})));
$('lb-division').onchange=()=>{division=$('lb-division').value;render()};
window.addEventListener('runs-changed',render);
load();
})();
