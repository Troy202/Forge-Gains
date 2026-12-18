// Toolbox: plate loader, one-rep max, percentage chart, warm-up ramp and an interval timer.
// Everything runs in this page. Nothing is sent anywhere.
(()=>{
const I=Iron,KG=I.KG,NS='http://www.w3.org/2000/svg';
let unit=store.get('fg.unit','lb')==='kg'?'kg':'lb';
const svgEl=(t,a={},x)=>{const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);if(x!=null)n.textContent=x;return n};
const fmt=v=>String(Math.round(v*100)/100),val=id=>+$(id).value,reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const conv=(v,to)=>to==='kg'?v*KG:v/KG;
for(const d of document.querySelectorAll('details.drawer'))d.name='chest';
const openFromHash=()=>{const d=document.getElementById(location.hash.slice(1));if(d?.matches('details.drawer'))d.open=true};openFromHash();addEventListener('hashchange',openFromHash);

/* ---------- one unit for every drawer ---------- */
const UNITS=['pu','mu','cu','wu'],NUMS=['pw','mw','cw','ww'];
function setUnit(u){if(u===unit)return;const was=unit;unit=u;
 for(const id of NUMS){const v=val(id);if(v>0)$(id).value=fmt(id==='pw'||id==='cw'||id==='ww'?I.loadable(conv(v,u),u):I.half(conv(v,u)))}
 for(const id of UNITS)$(id).value=u;all()}
for(const id of UNITS){$(id).value=unit;$(id).onchange=()=>setUnit($(id).value)}

/* ---------- plate loader ---------- */
const KGCOL={25:'#c0392b',20:'#2f6db3',15:'#d4b52a',10:'#2e8b57',5:'#e9e0cc',2.5:'#c0392b',1.25:'#aeb4b9'};
const PH={lb:{45:170,35:150,25:124,10:92,5:70,2.5:54},kg:{25:170,20:170,15:150,10:124,5:92,2.5:70,1.25:54}},PW={lb:{45:24,35:20,25:16,10:12,5:9,2.5:7},kg:{25:24,20:22,15:19,10:15,5:11,2.5:8,1.25:6}};
let have=new Set(I.PLATES[unit]),side=[],manual=false;
const sideText=(p,w)=>p.side.length?p.side.map(o=>o.n>1?`${o.n} x ${o.p}`:String(o.p)).join(' + ')+(p.ok?'':' (close)'):w>0&&p.ok?'bar only':'';
function chips(){const set=I.PLATES[unit];if(![...have].every(p=>set.includes(p))||!have.size)have=new Set(set);
 $('pchips').replaceChildren(...set.map(p=>el('button',{type:'button','aria-pressed':String(have.has(p)),'aria-label':`${p} ${unit} plates`,onclick:()=>{have.has(p)?have.size>1&&have.delete(p):have.add(p);plateTool()}},String(p))));
 $('pcoins').replaceChildren(...set.map(p=>el('button',{type:'button',class:'coin','aria-label':`Add a ${p} ${unit} plate to each side`,onclick:()=>{if(side.length<12){side.push(p);side.sort((a,b)=>b-a);manual=true;drawBar()}}},String(p))));
 const cur=$('pb').value;$('pb').replaceChildren(...I.BARS[unit].map(([w,t])=>el('option',{value:w},t)));if([...$('pb').options].some(o=>o.value===cur))$('pb').value=cur}
function drawBar(){const flat=side,svg=svgEl('svg',{viewBox:'0 0 720 200',role:'img','aria-label':flat.length?`The loaded bar, each side: ${flat.join(', ')}`:'Empty bar'});
 const defs=svgEl('defs'),gr=svgEl('linearGradient',{id:'steel',x1:0,y1:0,x2:0,y2:1});gr.append(svgEl('stop',{offset:'0','stop-color':'#eee'}),svgEl('stop',{offset:'1','stop-color':'#777'}));defs.append(gr);
 svg.append(defs,svgEl('rect',{x:0,y:94,width:720,height:12,rx:6,fill:'url(#steel)'}));
 const totalW=flat.reduce((s,p)=>s+PW[unit][p]+3,0),k=Math.min(1,150/Math.max(totalW,1)),GAP=62;
 // Same look as the home page: black plates with a brass edge, biggest plate nearest the middle, both sides alike.
 for(const dir of[-1,1]){let x=0;flat.forEach((p,i)=>{const h=PH[unit][p],w=PW[unit][p]*k,left=360+dir*(GAP+x)-(dir<0?w:0),g=svgEl('g',{class:'pl',style:`animation-delay:${reduced()?0:i*70}ms`});
  const fill=unit==='kg'?KGCOL[p]:'#17181a',ink=unit==='kg'&&[5,1.25,15].includes(p)?'#17181a':'#e9e0cc';
  g.append(svgEl('rect',{x:left,y:100-h/2,width:w,height:h,rx:5,fill,stroke:'#c49a45','stroke-width':2}));
  if(w>=9)g.append(svgEl('text',{x:left+w/2,y:100,transform:`rotate(-90 ${left+w/2} 100)`,'text-anchor':'middle','dominant-baseline':'central',fill:ink,'font-size':12,'font-family':'Zilla Slab, Georgia, serif','font-weight':700},String(p)));
  svg.append(g);x+=w+3*k})}
  $('bar').replaceChildren(svg);total()}
function plateTool(){manual=false;chips();const w=val('pw'),bar=+$('pb').value,set=[...have];
 for(const b of $('pchips').children)b.setAttribute('aria-pressed',String(have.has(+b.textContent)));
 if(!(w>0)){$('pside').textContent='';$('pnote').textContent='Enter a weight, or tap plates below to load the bar yourself.';side=[];drawBar();return}
 if(w<bar){$('pside').textContent='Under the bar';$('pnote').textContent=`The bar alone is ${bar} ${unit}.`;side=[];drawBar();return}
 const p=I.platesFor(w,unit,bar,set);
 $('pside').textContent=p.side.length?`Each side: ${sideText(p,w)}`:'Just the bar';
 if(p.ok)$('pnote').textContent=`Loaded: ${fmt(p.loaded)} ${unit}.`;
 else{const small=Math.min(...set),up=p.loaded+2*small;$('pnote').textContent=`${fmt(w)} ${unit} cannot be loaded with these plates. Closest: ${fmt(p.loaded)} ${unit} (${fmt(w-p.loaded)} under) or ${fmt(up)} ${unit} (${fmt(up-w)} over).`}
 side=p.side.flatMap(o=>Array(o.n).fill(o.p)).sort((a,b)=>b-a);drawBar()}
function total(){const bar=+$('pb').value,sum=side.reduce((a,b)=>a+b,0);
 if(manual){const g=[];for(const p of side){const l=g[g.length-1];l&&l.p===p?l.n++:g.push({p,n:1})}
  $('pside').textContent=side.length?`Each side: ${g.map(o=>o.n>1?`${o.n} x ${o.p}`:o.p).join(' + ')}`:'Just the bar';$('pnote').textContent=`On the bar: ${fmt(bar+2*sum)} ${unit}.`}
 $('ptotal').textContent=`${fmt(bar+2*sum)} ${unit} on the bar${side.length?`. Each side: ${side.join(' + ')}`:''}`}
$('pclear').onclick=()=>{side=[];manual=true;drawBar()};$('pw').oninput=plateTool;$('pb').onchange=plateTool;

/* ---------- one-rep max ---------- */
function maxTool(){const w=val('mw'),r=Math.round(val('mr')),o=I.oneRepMax(w,r),body=$('mtab').tBodies[0];
 if(!o){body.replaceChildren();$('mbig').textContent='';$('mnote').textContent=!(w>0)?'Enter the weight you lifted.':'Enter 1 to 30 reps.';return}
 const show=v=>`${Math.round(v)} ${unit}`;
 $('mbig').textContent=`About ${show(o.avg)}`;
 body.replaceChildren(...[['Epley',o.epley],['Brzycki',o.brzycki],['Lander',o.lander],['Average',o.avg]].map(([n,v],i)=>el('tr',{class:i===3?'hl':''},el('td',{},n),el('td',{},show(v)))));
 $('mnote').textContent=r===1?'That is your max, as lifted.':o.reliable?'':'Past about 10 reps these estimates get rough. A heavier, shorter set gives a better number.'}
function fromLog(){const log=I.read().log,best=new Map();
 for(const s of log)for(const x of s.ex){if(x.kind!=='reps'||!byId[x.id])continue;for(const t of x.sets){if(!t.done||!(+t.w>0)||!(+t.r>=1&&+t.r<=10))continue;
  const lb=I.toLb(+t.w,s.unit),e=lb*(1+t.r/30),cur=best.get(x.id);if(!cur||e>cur.e)best.set(x.id,{id:x.id,e,lb,r:+t.r,date:s.date})}}
 return[...best.values()].sort((a,b)=>byId[a.id].name.localeCompare(byId[b.id].name))}
let picks=[];
function pickList(){picks=fromLog();$('fromlog').hidden=!picks.length;
 $('mpick').replaceChildren(el('option',{value:''},'Choose a lift'),...picks.map((p,i)=>el('option',{value:i},`${byId[p.id].name}: ${fmt(I.half(I.fromLb(p.lb,unit)))} x ${p.r}`)))}
$('mpick').onchange=()=>{const p=picks[+$('mpick').value];if(!p)return;$('mw').value=fmt(I.half(I.fromLb(p.lb,unit)));$('mr').value=p.r;maxTool()};
$('mw').oninput=$('mr').oninput=maxTool;
$('tochart').onclick=()=>{const o=I.oneRepMax(val('mw'),val('mr'));if(!o)return;$('cw').value=fmt(I.loadable(o.avg,unit));percent();$('percent').open=true;$('percent').scrollIntoView({behavior:reduced()?'auto':'smooth'})};

/* ---------- percentage chart ---------- */
function percent(){const m=val('cw'),body=$('ctab').tBodies[0];if(!(m>0)){body.replaceChildren();return}
 body.replaceChildren(...I.percentTable(m,unit).map(r=>{const bar=unit==='kg'?20:45,p=I.platesFor(r.w,unit,bar);
  return el('tr',{class:r.pct===100?'hl':''},el('td',{},r.pct+'%'),el('td',{},`${fmt(r.w)} ${unit}`),el('td',{},r.reps),el('td',{},r.w>bar?sideText(p,r.w):r.w===bar?'bar only':'under the bar'))}))}
$('cw').oninput=percent;

/* ---------- warm-up ramp ---------- */
function warm(){const w=val('ww'),bar=unit==='kg'?20:45,body=$('wtab').tBodies[0],steps=I.ramp(w,unit);
 if(!(w>bar)){body.replaceChildren();$('wnote').textContent=w>0?`Your working weight is at or under the bar (${bar} ${unit}). A few easy reps with the bar is plenty.`:'Enter your first working weight.';return}
 $('wnote').textContent=steps.length?'':'This is light enough to start right away with a few easy reps.';
 const row=(label,wt,reps)=>{const p=I.platesFor(wt,unit,bar);return el('tr',{class:label==='Work'?'hl':''},el('td',{},label),el('td',{},`${fmt(wt)} ${unit}`),el('td',{},reps),el('td',{},wt>bar?sideText(p,wt):'bar only'))};
 body.replaceChildren(...steps.map((s,i)=>row(`Warm-up ${i+1}`,s.w,s.r)),row('Work',w,'your sets'))}
$('ww').oninput=warm;

/* ---------- interval timer ---------- */
const LADDER=[[60,90,8,'Run 1 minute, walk 90 seconds, 8 times.'],[90,120,6,'Run 90 seconds, walk 2 minutes, 6 times.'],[180,90,5,'Run 3 minutes, walk 90 seconds, 5 times.'],[300,120,3,'Run 5 minutes, walk 2 minutes, 3 times.'],[480,180,2,'Run 8 minutes, walk 3 minutes, twice.'],[600,120,2,'Run 10 minutes, walk 2 minutes, twice.'],[900,120,2,'Run 15 minutes, walk 2 minutes, twice.'],[1200,0,1,'Run 20 minutes straight.'],[1800,0,1,'Run 30 minutes straight. That is about a 5K for many people.']];
const MODES={
 emom:{name:'EMOM',about:'Every minute on the minute. Start a task when each round begins and rest whatever time is left.',fields:[['rounds','Rounds',1,90,10],['every','Seconds per round',15,300,60]]},
 tabata:{name:'Tabata',about:'Short, hard work with a short rest. The classic is 20 seconds on, 10 off, 8 rounds.',fields:[['work','Work (s)',5,600,20],['rest','Rest (s)',0,600,10],['rounds','Rounds',1,60,8]]},
 amrap:{name:'AMRAP',about:'As many rounds as possible before time runs out. Tap +1 round each time you finish a lap.',fields:[['minutes','Minutes',1,90,12]]},
 runwalk:{name:'Run and walk',about:'Alternate running and walking, like a couch-to-5K plan. Walk 5 minutes first to warm up and 5 minutes after to cool down.',names:{work:'Run',rest:'Walk'},fields:[['run','Run (s)',15,3600,60],['walk','Walk (s)',0,900,90],['rounds','Rounds',1,30,8]]},
 custom:{name:'Custom',about:'Pick your own work and rest, and how many rounds.',fields:[['work','Work (s)',5,600,40],['rest','Rest (s)',0,600,20],['rounds','Rounds',1,60,6]]}};
const saved=(()=>{const v=store.get('fg.interval',{});return v&&typeof v==='object'?v:{}})();
let mode=MODES[saved.mode]?saved.mode:'tabata';const vals={};
for(const[k,m]of Object.entries(MODES)){vals[k]={};for(const[f,,lo,hi,d]of m.fields){const v=+saved.vals?.[k]?.[f];vals[k][f]=v>=lo&&v<=hi?Math.round(v):d}}
let ready=saved.ready>=0&&saved.ready<=60?Math.round(saved.ready):10;
$('tsound').checked=saved.sound!==false;$('tbuzz').checked=saved.buzz!==false;
const persist=()=>store.set('fg.interval',{mode,vals,ready,sound:$('tsound').checked,buzz:$('tbuzz').checked});
let sch=[],bounds=[],totalS=0,running=false,startMs=0,elapsed=0,seg=-1,lastSec=-1,laps=0,tick=0,finished=false,audio=null,lock=null;
const opts=()=>({...vals[mode],ready});
const mmss=s=>{s=Math.max(0,Math.ceil(s-1e-6));return`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
const nRounds=()=>mode==='amrap'?0:vals[mode].rounds;
function build(){sch=I.schedule(mode,opts());let t=0;bounds=sch.map(x=>t+=x.secs);totalS=t;
 $('ttotal').textContent=`Total time ${mmss(totalS)}${ready?`, including ${ready} seconds to get ready`:''}.`;
 $('tplus').hidden=mode!=='amrap';
 const n=nRounds();$('tdots').replaceChildren(...(n&&n<=30?Array.from({length:n},()=>el('i')):[]))}
function fields(){$('modes').replaceChildren(...Object.entries(MODES).map(([k,m])=>el('button',{type:'button','aria-pressed':String(k===mode),onclick:()=>{mode=k;persist();fields();reset()}},m.name)));
 $('mabout').textContent=MODES[mode].about;
 const f=MODES[mode].fields.map(([key,label,lo,hi])=>el('label',{},label,el('input',{type:'number',inputmode:'numeric',min:lo,max:hi,step:1,value:vals[mode][key],'aria-label':label,oninput:ev=>{const v=Math.round(+ev.target.value);if(v>=lo&&v<=hi){vals[mode][key]=v;persist();reset()}}})));
 f.push(el('label',{},'Get ready (s)',el('input',{type:'number',inputmode:'numeric',min:0,max:60,step:1,value:ready,'aria-label':'Get ready seconds',oninput:ev=>{const v=Math.round(+ev.target.value);if(v>=0&&v<=60){ready=v;persist();reset()}}})));
 $('tfields').replaceChildren(...f);
 const lad=$('tladder');lad.hidden=mode!=='runwalk';
 if(mode==='runwalk')lad.replaceChildren(el('h3',{},'Couch to 5K style steps'),el('p',{class:'src'},'A simplified ladder: the same run and walk lengths each round. Do three sessions a week and move up a step when the last one felt manageable. Real programs vary a little, and you can stop at any step.'),
  el('div',{class:'modes',role:'group','aria-label':'Steps'},...LADDER.map((x,k)=>el('button',{type:'button','aria-pressed':String(vals.runwalk.run===x[0]&&vals.runwalk.walk===x[1]&&vals.runwalk.rounds===x[2]),title:x[3],onclick:()=>{Object.assign(vals.runwalk,{run:x[0],walk:x[1],rounds:x[2]});persist();fields();reset()}},'Step '+(k+1)))),
  el('p',{id:'ladnote'},(()=>{const k=LADDER.findIndex(x=>vals.runwalk.run===x[0]&&vals.runwalk.walk===x[1]&&vals.runwalk.rounds===x[2]);return k<0?'Custom lengths.':'Step '+(k+1)+': '+LADDER[k][3]})()))}
function beep(freq=880,len=.18,vol=.25){if(!$('tsound').checked)return;try{if(!audio)return;const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;Sfx.tune(o,freq,'square');g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len+.02)}catch{}}
const buzz=p=>{if($('tbuzz').checked)try{navigator.vibrate?.(p)}catch{}};
async function awake(on){try{if(on&&navigator.wakeLock&&!lock){lock=await navigator.wakeLock.request('screen');lock.addEventListener?.('release',()=>{lock=null})}else if(!on&&lock){await lock.release();lock=null}}catch{lock=null}}
document.addEventListener('visibilitychange',()=>{if(running&&document.visibilityState==='visible')awake(true)});
const pos=()=>Math.min(totalS,running?elapsed+(Date.now()-startMs)/1000:elapsed);
const C=2*Math.PI*96;$('ring').style.strokeDasharray=C;
function paint(){const e=pos();let i=bounds.findIndex(b=>e<b-1e-9);const over=i<0;if(over)i=sch.length-1;
 const s=sch[i],start=i?bounds[i-1]:0,into=over?s.secs:e-start,left=s.secs-into;
 const box=$('ringbox');box.className=over?'done':s.kind;
 $('tleft').textContent=over?'0:00':mmss(left);
 $('tphase').textContent=over?'Done':s.kind==='ready'?'Get ready':MODES[mode].names?.[s.kind]||(s.kind==='rest'?'Rest':mode==='emom'?'Go':'Work');
 const n=nRounds();$('tround').textContent=over?(mode==='amrap'?`${laps} round${laps===1?'':'s'}`:`${n} rounds`):s.kind==='ready'?'':mode==='amrap'?`Rounds: ${laps}`:`Round ${s.round} of ${n}`;
 $('ring').style.strokeDashoffset=C*(over?1:1-left/s.secs);
 if(!over&&!running&&!e)$('ring').style.strokeDashoffset=0;
 [...$('tdots').children].forEach((d,k)=>d.classList.toggle('on',over||(s.kind!=='ready'&&k<s.round-1)||(k===s.round-1&&s.kind==='rest')));
 $('treset').disabled=!e&&!laps&&!running;
 $('tgo').firstChild.textContent=running?'Pause':over?'Again':e>0?'Resume':'Start';
 if(!running)return;
 if(over){finish();return}
 if(i!==seg){const first=seg===-1;seg=i;lastSec=-1;
  if(s.kind==='work'){beep(1046,.3);buzz([200,80,200])}else if(s.kind==='rest'){beep(520,.3);buzz(120)}
  $('tsay').textContent=`${$('tphase').textContent}${s.kind==='ready'||mode==='amrap'?'':`, round ${s.round} of ${n}`}`;
  if(!first&&!reduced()&&s.kind==='work'){box.classList.add('pulse');setTimeout(()=>box.classList.remove('pulse'),520)}}
 const secLeft=Math.ceil(left-1e-6);if(secLeft!==lastSec){lastSec=secLeft;if(secLeft<=3&&secLeft>=1&&s.secs>3)beep(660,.1,.18)}}
function finish(){running=false;elapsed=totalS;clearInterval(tick);awake(false);finished=true;beep(1046,.25);setTimeout(()=>beep(1318,.25),260);setTimeout(()=>beep(1568,.5),520);buzz([300,100,300,100,500]);$('tsay').textContent='Done.';if(!reduced())celebrate();paint()}
function go(){if(running){elapsed=pos();running=false;clearInterval(tick);awake(false);paint();return}
 try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume()}catch{}
 if(pos()>=totalS)reset(true);
 running=true;startMs=Date.now();seg=-1;clearInterval(tick);tick=setInterval(paint,100);awake(true);paint()}
function reset(){running=false;clearInterval(tick);elapsed=0;seg=-1;lastSec=-1;laps=0;finished=false;awake(false);build();paint()}
$('tgo').onclick=go;$('treset').onclick=()=>reset();$('tplus').onclick=()=>{laps++;beep(740,.08,.15);paint()};
$('tsound').onchange=$('tbuzz').onchange=persist;

function all(){chips();plateTool();total();pickList();maxTool();percent();warm()}
all();fields();build();paint();
window.Toolbox={state:()=>({mode,running,seg,laps,total:totalS,sched:sch.length})};
})();
