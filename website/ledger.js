// Iron Ledger: quests, badges, the Foreman's report, the year in iron and the wardrobe.
(()=>{
const I=Iron,L=LedgerLib,KG=I.KG,unit=store.get('fg.unit','lb')==='kg'?'kg':'lb',today=I.iso(new Date()),NS='http://www.w3.org/2000/svg';
const num=n=>Math.round(n).toLocaleString('en-US'),inU=lb=>unit==='kg'?lb*KG:lb,showLb=lb=>`${num(inU(lb))} ${unit}`;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const sv=(t,a={},...k)=>{const n=document.createElementNS(NS,t);for(const x in a)n.setAttribute(x,a[x]);n.append(...k.filter(Boolean));return n};
const D=I.read(),days=I.byDay(D),fresh=L.sync(D,today,unit),key=today.slice(0,7);
const cleanName=v=>String(v||'').replace(/[<>]/g,'').trim().slice(0,24);

/* ---------- quests ---------- */
function quests(){const qs=L.quests(D,key,today,unit),reg=L.sealed(),season=L.seasonMonths(key),sealedN=Object.keys(reg).filter(k=>season.keys.includes(k.slice(0,7))).length;
 const last=new Date(+key.slice(0,4),+key.slice(5,7),0).getDate()-new Date().getDate();
 $('sname').textContent=`${season.name}: ${I.MONTHS[+key.slice(5,7)-1]}`;
 const tier=sealedN>=12?'gold':sealedN>=8?'silver':sealedN>=4?'bronze':'';
 $('smedal').replaceChildren(el('span',{class:'medal '+tier},tier?`${cap(tier)} medal`:'No medal yet'));
 $('sline').textContent=`${last} day${last===1?'':'s'} left this month. ${sealedN} quest${sealedN===1?'':'s'} sealed this season${tier==='gold'?'.':`. Seal ${(tier==='silver'?12:tier==='bronze'?8:4)-sealedN} more for ${tier==='silver'?'gold':tier==='bronze'?'silver':'bronze'}.`}`;
 $('qlist').replaceChildren(...qs.map(q=>{const pct=Math.min(100,q.have/q.goal*100),b=el('i');b.style.width=pct+'%';
  return el('article',{class:'q'+(q.done?' done':''),'aria-label':`${q.name}: ${q.done?'sealed':L.showHave(q,unit)+' of '+L.showGoal(q,unit)}`},el('h4',{},q.name),el('p',{},q.desc),
   el('div',{class:'bar',role:'progressbar','aria-valuemin':0,'aria-valuemax':100,'aria-valuenow':Math.round(pct),'aria-label':q.name},b),el('p',{},q.id==='record'?`${Math.floor(q.have)} record${Math.floor(q.have)===1?'':'s'} broken this month`:`${L.showHave(q,unit)} of ${L.showGoal(q,unit)}`))}));
 const st=I.streak(I.activeDates(D),today);
 $('sn').textContent=st.n;$('stext').textContent=st.n?`week${st.n>1?'s':''} in a row. Best: ${st.best}.${st.frozen.length?` A freeze has covered ${st.frozen.length} missed week${st.frozen.length>1?'s':''}.`:''}`:'Train or run this week to start one.';
 $('sfreeze').replaceChildren(...[0,1].map(i=>el('i',{class:i<st.bank?'':'empty'})));
 $('sfreeze').title=`${st.bank} freeze${st.bank===1?'':'s'} in the bank`;
$('stext').append(el('span',{class:'sr'},` ${st.bank} freezes in the bank.`))}

/* ---------- medals ---------- */
const G={
 plate:()=>[sv('circle',{r:13,fill:'none',stroke:'#17181a','stroke-width':5}),sv('circle',{r:4,fill:'#17181a'})],
 barbell:()=>[sv('rect',{x:-17,y:-2,width:34,height:4,fill:'#17181a'}),...[[-17,10],[-12,7],[9,7],[14,10]].map(([x,h])=>sv('rect',{x,y:-h,width:4,height:h*2,rx:1,fill:'#17181a'}))],
 crown:()=>[sv('path',{d:'M-15 10V-8l8 8 7-13 7 13 8-8v18z',fill:'#17181a'})],
 anvil:()=>[sv('path',{d:'M-16 -8h30c-2 6-8 8-12 8v6h8v6h-24v-6h8v-6c-6 0-10-3-10-8z',fill:'#17181a'})],
 hammer:()=>[sv('rect',{x:-2,y:-4,width:5,height:20,fill:'#17181a',transform:'rotate(25)'}),sv('rect',{x:-13,y:-14,width:26,height:10,rx:2,fill:'#17181a',transform:'rotate(25)'})],
 shield:()=>[sv('path',{d:'M0 -16l14 5v10c0 9-6 14-14 18-8-4-14-9-14-18v-10z',fill:'#17181a'})],
 arrow:()=>[sv('path',{d:'M0 -16l14 15h-9v17h-10v-17h-9z',fill:'#17181a'})],
 star:()=>[sv('path',{d:'M0 -16l4.7 10 11 1.2-8.2 7.4 2.3 10.8-9.8-5.5-9.8 5.5 2.3-10.8-8.2-7.4 11-1.2z',fill:'#17181a'})],
 flame:()=>[sv('path',{d:'M0 -17c3 8 12 10 12 21 0 8-5 12-12 12s-12-4-12-12c0-5 3-8 5-10 0 4 2 5 3 5-2-7 0-12 4-16z',fill:'#17181a'})],
 boot:()=>[sv('path',{d:'M-14 -14h10v12c0 3 3 4 6 5l10 3v8h-26z',fill:'#17181a'})],
 sun:()=>[sv('circle',{r:7,fill:'#17181a'}),...Array.from({length:8},(_,i)=>sv('rect',{x:-1.5,y:-16,width:3,height:6,fill:'#17181a',transform:`rotate(${i*45})`}))],
 moon:()=>[sv('path',{d:'M6 -15a15 15 0 1 0 9 22A12 12 0 0 1 6 -15z',fill:'#17181a'})],
 calendar:()=>[sv('rect',{x:-14,y:-12,width:28,height:26,rx:3,fill:'none',stroke:'#17181a','stroke-width':3}),sv('rect',{x:-14,y:-12,width:28,height:8,fill:'#17181a'}),sv('rect',{x:-8,y:2,width:5,height:5,fill:'#17181a'}),sv('rect',{x:3,y:2,width:5,height:5,fill:'#17181a'})],
 drop:()=>[sv('path',{d:'M0 -16c8 10 12 15 12 21a12 12 0 0 1-24 0c0-6 4-11 12-21z',fill:'#17181a'})]};
function medal(glyph,earned,id){const g=sv('svg',{viewBox:'0 0 84 100',role:'img','aria-hidden':'true'});
 g.append(sv('path',{d:'M26 56l-8 40 14-8 8 10 4-36z',fill:earned?'var(--oxblood)':'#8a8470',stroke:'#17181a','stroke-width':2}),sv('path',{d:'M58 56l8 40-14-8-8 10-4-36z',fill:earned?'var(--oxblood)':'#8a8470',stroke:'#17181a','stroke-width':2}),
  sv('circle',{cx:42,cy:40,r:36,fill:earned?'var(--brass)':'#b9b29c',stroke:'#17181a','stroke-width':3}),sv('circle',{cx:42,cy:40,r:29,fill:earned?'#efe6cf':'#d8d1bc',stroke:'#17181a','stroke-width':2,'stroke-dasharray':'2 3'}),
  sv('g',{transform:'translate(42 40)'},...(G[glyph]||G.plate)()));return g}
function badges(){const got=store.get('fg.badges',{}),b=got&&typeof got==='object'?got:{},n=L.BADGES.filter(x=>b[x.id]).length;
 $('bcount').textContent=`${n} of ${L.BADGES.length} earned.`;
 $('blist').replaceChildren(...L.BADGES.map(x=>{const at=b[x.id];
  return el('div',{class:'bd'+(at?'':' locked'),role:'group','aria-label':`${x.name}: ${at?'earned '+niceDay(at):'locked. '+x.desc}`},medal(x.glyph,!!at),el('b',{},x.name),el('small',{},at?niceDay(at):x.desc))}))}

/* ---------- Foreman ---------- */
function foreman(){let pl=[];try{pl=I.plateaus(D.log,unit,today)}catch{}
 const r=I.report(D,today,unit,{plateaus:pl}),ups=L.levelUps(D.log,I.addDays(today,-6),today);
 $('fnote').replaceChildren(el('p',{},el('b',{},`Week of ${niceDay(r.range[0])} to ${niceDay(r.range[1])}`)),el('ul',{},...r.lines.map(t=>el('li',{},t))),el('p',{class:'sign'},'\u2014 The Foreman'));
 $('fstats').replaceChildren(...[[r.sessions,'sessions'],[showLb(r.vol),'moved'],[(r.runM/1609.344).toFixed(1),'miles run'],[ups,'level-ups']].map(([a,b])=>el('div',{},el('b',{},String(a)),el('small',{},b))))}

/* ---------- Year in Iron ---------- */
const years=L.yearsWithData(D);
$('yearsel').replaceChildren(...(years.length?years:[new Date().getFullYear()]).map(y=>el('option',{value:y},String(y))));
let story=null;
const FONT="'Alfa Slab One',Georgia,serif",BODY="'Zilla Slab',Georgia,serif";
function count(node,to,fmt=num){if(reduced()||to<=0){node.textContent=fmt(to);return}const t0=performance.now(),dur=1100;const step=t=>{const p=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-p,3);node.textContent=fmt(to*e);if(p<1&&node.isConnected)requestAnimationFrame(step)};requestAnimationFrame(step)}
const slideBase=(kick,huge,line,more)=>el('div',{class:'slide'},kick?el('p',{class:'kick'},kick):null,huge,line?el('p',{class:'line'},line):null,more||null);
function slides(r){const out=[],who=cleanName(store.get('fg.name','')),big=(v,fmt)=>{const n=el('div',{class:'huge','aria-live':'off'},'0');n._go=()=>count(n,v,fmt);return n};
 out.push(()=>slideBase('Forge Gainz',el('h3',{},`${who?who+', your':'Your'} ${r.year} in iron`),'Ready for the numbers?'));
 out.push(()=>{const mx=Math.max(1,...r.monthSessions),n=big(r.days),top=r.busiest;
  const bars=el('div',{class:'months','aria-hidden':'true'},...r.monthSessions.map((v,i)=>{const b=el('i',{class:i===top?'top':''});b.style.height=Math.max(3,v/mx*100)+'%';return b})),lab=el('div',{class:'mlab','aria-hidden':'true'},...'JFMAMJJASOND'.split('').map(c=>el('span',{},c)));
  return slideBase('You trained on',n,`days. That is ${r.sessions} workouts, ${num(r.sets)} sets and ${num(r.reps)} reps.${top>=0?` Busiest month: ${I.MONTHS[top]}.`:''}`,el('div',{},bars,lab))});
 out.push(()=>{const n=big(inU(r.vol));return slideBase(`You moved (${unit})`,n,r.equiv?`That is ${r.equiv.text}.`:'Every pound counts, and it adds up.')});
 if(r.top)out.push(()=>slideBase('Your heaviest set',el('div',{class:'huge'},`${num(r.top.w)} ${r.top.unit}`),`${r.top.name}, ${r.top.r} rep${r.top.r===1?'':'s'}, on ${niceDay(r.top.date)}.`,el('p',{class:'line'},`${r.most?`You trained ${r.most.name} the most: ${r.most.sets} sets. `:''}You added weight ${r.ups} time${r.ups===1?'':'s'} and broke ${r.records} record${r.records===1?'':'s'}.`)));
 out.push(()=>{const n=big(r.longestStreak);return slideBase('Your longest streak',n,`week${r.longestStreak===1?'':'s'} in a row.${r.favDay?` You trained most on ${r.favDay}s.`:''}${r.mins?` About ${Math.round(r.mins/60)} hours on the clock.`:''}`)});
 if(r.runs)out.push(()=>{const n=big(r.runM/1609.344,v=>v.toFixed(1));return slideBase('You ran',n,`miles in ${r.runs} run${r.runs===1?'':'s'}. Your longest was ${(r.longRun/1609.344).toFixed(1)} miles.`)});
 out.push(()=>{const sameRank=r.rankStart.i===r.rankEnd.i;return slideBase('Your rank',el('h3',{},r.rankEnd.name),sameRank?`Still ${r.rankEnd.name}, ${Math.round(r.rankEnd.pct*100)}% of the way up.`:`You climbed from ${r.rankStart.name} to ${r.rankEnd.name}.`,el('p',{class:'line'},`${r.sealed} quest${r.sealed===1?'':'s'} sealed in the ledger.`))});
 out.push(()=>{const box=el('div',{class:'slide poster'},el('p',{class:'kick'},'Save it, share it'),el('div',{id:'postbox'}));return box});
 return out}
async function poster(r,host){try{await document.fonts?.load(`40px ${FONT}`);await document.fonts?.load(`600 30px ${BODY}`)}catch{}
 const A=I.accent(),W=1080,H=1350,c=el('canvas',{width:W,height:H,role:'img','aria-label':`${r.year} in iron: ${num(inU(r.vol))} ${unit} moved in ${r.sessions} workouts`}),x=c.getContext('2d'),who=cleanName(store.get('fg.name',''));
 x.fillStyle='#2b2d2f';x.fillRect(0,0,W,H);for(let i=0;i<2600;i++){x.fillStyle=i%2?'#ffffff08':'#00000014';x.fillRect(Math.random()*W,Math.random()*H,2,2)}
 x.strokeStyle=A;x.lineWidth=14;x.strokeRect(30,30,W-60,H-60);x.lineWidth=3;x.strokeRect(58,58,W-116,H-116);
 const mid=(t,y,font,col,max=W-200)=>{x.font=font;x.fillStyle=col;x.textAlign='center';let f=+font.match(/(\d+)px/)[1];while(x.measureText(t).width>max&&f>20){f-=2;x.font=font.replace(/\d+px/,f+'px')}x.fillText(t,W/2,y)};
 x.fillStyle='#9e3b2e';const ox=getComputedStyle(document.documentElement).getPropertyValue('--oxblood').trim()||'#9e3b2e';x.fillStyle=ox;x.fillRect(110,120,W-220,120);x.strokeStyle='#e9e0cc';x.lineWidth=4;x.strokeRect(122,132,W-244,96);
 mid(`${r.year} IN IRON`,205,`66px ${FONT}`,'#e9e0cc');mid(who||'My year of training',290,`600 40px ${BODY}`,'#bdb5a3');
 mid(num(inU(r.vol)),530,`190px ${FONT}`,A);mid(`${unit} moved`,596,`600 50px ${BODY}`,'#e9e0cc');if(r.equiv)mid(`${r.equiv.text}`,650,`italic 600 36px ${BODY}`,'#e8dcb0',W-260);
 const cells=[[r.sessions,'workouts'],[num(r.sets),'sets'],[r.longestStreak,'week streak'],[r.runM?(r.runM/1609.344).toFixed(0):'0','miles run'],[r.ups,'level-ups'],[r.records,'records']];
 cells.forEach(([v,l],i)=>{const col=i%3,row=Math.floor(i/3),bw=(W-220)/3-24,bx=110+col*(W-220)/3+12,by=700+row*170;x.strokeStyle='#e9e0cc88';x.setLineDash([10,8]);x.lineWidth=3;x.strokeRect(bx,by,bw,140);x.setLineDash([]);x.textAlign='center';x.fillStyle=A;x.font=`62px ${FONT}`;x.fillText(String(v),bx+bw/2,by+72);x.fillStyle='#bdb5a3';x.font=`600 30px ${BODY}`;x.fillText(l,bx+bw/2,by+116)});
 if(r.top)mid(`Heaviest set: ${r.top.name}, ${num(r.top.w)} ${r.top.unit} x ${r.top.r}`,1090,`600 38px ${BODY}`,'#e9e0cc');
 mid(r.rankEnd.name,1180,`56px ${FONT}`,'#e9e0cc');mid('FORGE GAINZ',1295,`30px ${FONT}`,A);
 const blob=await new Promise(res=>c.toBlob(res,'image/png')),name=`forge-gainz-${r.year}.png`,file=blob&&new File([blob],name,{type:'image/png'});
 c.style.cssText='width:100%;max-width:340px;height:auto;display:block;margin:8px auto;border-radius:4px';
 const save=el('a',{class:'mini',role:'button',href:blob?URL.createObjectURL(blob):'#',download:name,style:'text-decoration:none;display:inline-block;padding:8px 12px'},'Save picture');
 const can=file&&navigator.canShare&&navigator.canShare({files:[file]});
 host.replaceChildren(c,el('div',{class:'row center'},save,can?el('button',{type:'button',class:'mini',onclick:()=>navigator.share({files:[file],title:`My ${r.year} in iron`}).catch(()=>{})},'Share'):null),el('p',{class:'src'},'Nothing is uploaded. Your name shows only if you typed one.'))}
function openYear(){const year=+$('yearsel').value,r=L.recap(D,year,unit,today);
 if(!r.sessions&&!r.runs){$('yearmsg').textContent=`No workouts or runs logged in ${year} yet. Log one and your year starts building.`;return}
 $('yearmsg').textContent='';const list=slides(r);let i=0;const d=$('story'),body=el('div'),dots=el('div',{class:'dots','aria-hidden':'true'},...list.map(()=>el('i'))),back=el('button',{type:'button',class:'mini'},'Back'),next=el('button',{type:'button',class:'mini'},'Next'),close=el('button',{type:'button',class:'mini',onclick:()=>d.close()},'Close'),live=el('p',{class:'sr',role:'status'});
 const show=()=>{const s=list[i]();body.replaceChildren(s);s.querySelectorAll('.huge').forEach(n=>n._go&&n._go());[...dots.children].forEach((x,k)=>x.classList.toggle('on',k===i));back.disabled=i===0;next.hidden=i===list.length-1;live.textContent=`Slide ${i+1} of ${list.length}`;
  if(i===list.length-1)poster(r,s.querySelector('#postbox'))};
 back.onclick=()=>{if(i>0){i--;show()}};next.onclick=()=>{if(i<list.length-1){i++;show()}};
 d.onkeydown=ev=>{if(ev.key==='ArrowRight')next.onclick();if(ev.key==='ArrowLeft')back.onclick()};
 d.replaceChildren(body,el('div',{class:'sctl'},back,dots,next,close),live);d.onclose=()=>$('yearbtn').focus();show();d.showModal()}
$('yearbtn').onclick=openYear;window.LedgerPage={openYear,slides:()=>slides(L.recap(D,+$('yearsel').value,unit,today)).length};

/* ---------- wardrobe ---------- */
function wardrobe(){const rk=I.rank(D.log),cur=store.get('fg.theme',null)?.id||'brass';
 $('wrank').textContent=`Your rank: ${rk.name}. ${rk.next?`${showLb(rk.toNext)} to go until ${rk.next}.`:'You have every color.'}`;
 $('tlist').replaceChildren(...I.THEMES.map(t=>{const open=rk.i>=t.rank;
  return el('button',{type:'button',class:'th','aria-pressed':String(cur===t.id),disabled:!open,onclick:()=>{const v=t.id==='brass'?null:{id:t.id,a:t.a,o:t.o,glow:!!t.glow};if(v)store.set('fg.theme',v);else try{localStorage.removeItem('fg.theme')}catch{}I.applyTheme(v);wardrobe()}},
   (()=>{const w=el('span',{class:'sw','aria-hidden':'true'});for(const c of [t.a,t.o,t.a]){const i=el('i');i.style.background=c;w.append(i)}return w})(),el('b',{},t.name),el('small',{},open?t.about:`Locked. Reach ${I.RANKS[t.rank][1]}.`))}))}

quests();badges();foreman();wardrobe();
/* ---------- best week, best month, season challenge ---------- */
function bests(){const wk=new Map(),mo=new Map();
 for(const[d,v]of days){if(!(v.vol>0||v.sessions.length||v.runs.length))continue;const w=I.weekStart(d),m=d.slice(0,7);
  for(const[map,k]of[[wk,w],[mo,m]]){const x=map.get(k)||{vol:0,days:0};x.vol+=v.vol;x.days++;map.set(k,x)}}
 const top=map=>[...map].sort((a,b)=>b[1].vol-a[1].vol||b[1].days-a[1].days)[0],bw=top(wk),bm=top(mo),cw=wk.get(I.weekStart(today))||{vol:0,days:0},cm=mo.get(key)||{vol:0,days:0};
 const monthName=k=>new Date(+k.slice(0,4),+k.slice(5,7)-1,1).toLocaleDateString('en-US',{month:'long',year:'numeric'});
 const card=(t,big,small)=>el('div',{},el('small',{},t),el('b',{},big),el('small',{},small));
 const list=$('bestlist');
 if(!bw){list.replaceChildren(el('p',{},'Log a few workouts and your best week and month show up here.'));$('bestnote').textContent=''}
 else{list.replaceChildren(card('Best week',showLb(bw[1].vol),`Week of ${niceDay(bw[0])}, ${bw[1].days} active day${bw[1].days>1?'s':''}`),card('This week',showLb(cw.vol),bw[0]===I.weekStart(today)?'This is your best week so far.':cw.vol>=bw[1].vol*.8?'Close to your best.':`${Math.round(100*cw.vol/bw[1].vol)}% of your best`),
  card('Best month',showLb(bm[1].vol),`${monthName(bm[0])}, ${bm[1].days} active days`),card('This month',showLb(cm.vol),bm[0]===key?'This is your best month so far.':`${Math.round(100*cm.vol/bm[1].vol)}% of your best`));
  $('bestnote').textContent='Totals count the weight you lifted in ticked sets: weight times reps.'}
 // Season challenge: train on enough days across the season. Opt in; nothing is sent anywhere.
 const season=L.seasonMonths(key),goal=36,ch=store.get('fg.season',null),on=ch&&ch.id===season.keys[0]&&ch.on;
 let n=0;for(const[d,v]of days)if(season.keys.includes(d.slice(0,7))&&(v.sessions.length||v.runs.length))n++;
 $('chh').textContent=season.name+' challenge';
 $('chtext').textContent=on?`${Math.min(n,goal)} of ${goal} training days so far.${n>=goal?' Done. The season is yours.':''}`:`Train on ${goal} days between now and the end of the season. Lifting or running counts. You are at ${n} so far.`;
 $('chbar').style.width=Math.min(100,Math.round(100*n/goal))+'%';
 $('chjoin').hidden=!!on;$('chjoin').onclick=()=>{store.set('fg.season',{id:season.keys[0],on:true});bests()}}
bests();

if(fresh.added.length||fresh.badges?.length)setTimeout(celebrate,300);
})();
