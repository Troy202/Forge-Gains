// Body weight log for adults: a trend line, and a calorie nudge for the diet plan when real progress drifts.
(()=>{
const list=()=>{const v=store.get('fg.weights',[]);return(Array.isArray(v)?v:[]).filter(x=>x&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&x.lb>=60&&x.lb<=700).sort((a,b)=>a.date.localeCompare(b.date))};
const dayNo=iso=>{const[y,m,d]=iso.split('-').map(Number);return Date.UTC(y,m-1,d)/864e5};
// Each point averaged with the week before it, which smooths out water swings.
const trend=all=>all.map(p=>{const w=all.filter(q=>dayNo(p.date)-dayNo(q.date)>=0&&dayNo(p.date)-dayNo(q.date)<7);return{date:p.date,lb:w.reduce((s,q)=>s+q.lb,0)/w.length}});
/* Pounds a week over the last four weeks (straight line fit). Needs 6 weigh-ins across 2 weeks. */
function rate(all,since='',today=isoDay()){const pts=all.filter(p=>dayNo(today)-dayNo(p.date)<28&&p.date>=since);
 if(pts.length<6||dayNo(pts.at(-1).date)-dayNo(pts[0].date)<14)return null;
 const x=pts.map(p=>dayNo(p.date)),mx=x.reduce((a,b)=>a+b)/x.length,my=pts.reduce((a,p)=>a+p.lb,0)/pts.length;
 return 7*x.reduce((s,v,i)=>s+(v-mx)*(pts[i].lb-my),0)/x.reduce((s,v)=>s+(v-mx)**2,0)}
/* Change calories by 150 when progress is under half, or over one and a half times, the planned pace. */
function suggestion(plan,all,today){if(!plan?.goal||!plan.weight)return null;const diff=plan.goal-plan.weight;if(Math.abs(diff)<=2)return null;
 const want=({gentle:.5,steady:1,faster:1.5})[plan.pace]||1,dir=diff<0?-1:1,r=rate(all,plan.adjustedOn||'',today);if(r===null)return null;
 const got=r*dir,pace=dir>0?Math.min(want,1):want;
 const change=got<pace*.5?150*dir:got>pace*1.5?-150*dir:0;
 return{rate:r,change:Math.max(-300,Math.min(300,(plan.adjust||0)+change))-(plan.adjust||0)}}
window.Weights={list,trend,rate,suggestion};
function chart(all){const NS='http://www.w3.org/2000/svg',node=(t,a,text)=>{const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);if(text!=null)n.textContent=text;return n};
 const pts=all.slice(-60),line=trend(all).slice(-60),lo=Math.min(...pts.map(p=>p.lb))-1,hi=Math.max(...pts.map(p=>p.lb))+1,first=dayNo(pts[0].date),span=dayNo(pts.at(-1).date)-first||1;
 const x=p=>44+(dayNo(p.date)-first)/span*306,y=v=>150-(v-lo)/(hi-lo)*135;
 const svg=node('svg',{viewBox:'0 0 360 170',role:'img','aria-label':`Body weight from ${niceDay(pts[0].date)} to ${niceDay(pts.at(-1).date)}. Latest trend ${line.at(-1).lb.toFixed(1)} pounds.`});
 for(const v of[lo+1,hi-1])svg.append(node('text',{x:2,y:y(v)+4},v.toFixed(0)));
 for(const p of pts)svg.append(node('circle',{cx:x(p),cy:y(p.lb),r:3,fill:'#bdb5a3'}));
 svg.append(node('polyline',{points:line.map(p=>`${x(p)},${y(p.lb)}`).join(' '),fill:'none',stroke:'#c49a45','stroke-width':3}));return svg}
window.initWeight=()=>{
 const plan=()=>store.get('fg.diet',null);
 function render(){
  // Weight tracking is left out for under 18s and anyone who ticked the eating-disorder box.
  const off=isMinor()||plan()?.health?.includes('eating');$('weighbox').hidden=off;if(off)return;
  const all=list(),r=rate(all);
  $('weighsum').textContent=all.length?`Trend: ${trend(all).at(-1).lb.toFixed(1)} lb.${r===null?' Weigh in about three times a week; after two weeks you will see your weekly rate.':` ${Math.abs(r)<.1?'Holding steady':`${r<0?'Down':'Up'} about ${Math.abs(r).toFixed(1)} lb a week`}.`}`:'Weigh in first thing in the morning, about three times a week.';
  $('weighchart').replaceChildren(...(all.length>1?[chart(all)]:[]));
  $('weighlist').replaceChildren(...all.slice(-10).reverse().map(p=>el('li',{},`${niceDay(p.date)}: ${p.lb} lb `,el('button',{type:'button',class:'mini','aria-label':`Delete the weigh-in from ${niceDay(p.date)}`,onclick:()=>{store.set('fg.weights',list().filter(x=>x.date!==p.date));render()}},'Delete'))));
  const a=plan(),s=a&&!a.health?.length?suggestion(a,all):null;
  $('weighadvice').replaceChildren(...(s?.change?[el('p',{class:'warn'},`You're ${Math.abs(s.rate)<.1?'holding steady':`${s.rate<0?'losing':'gaining'} about ${Math.abs(s.rate).toFixed(1)} lb a week`}, which is off your planned pace. Try ${Math.abs(s.change)} calories a day ${s.change>0?'more':'fewer'}.`),
   el('button',{type:'button',class:'mini',onclick:()=>{const next={...a,adjust:(a.adjust||0)+s.change,adjustedOn:isoDay()};store.set('fg.diet',next);window.Diet.apply(next);render()}},'Update my plan')]:s?[el('p',{},'You are on pace. No change needed.')]:[]))}
 $('wdate').value=$('wdate').max=isoDay();
 $('weigh').onsubmit=ev=>{ev.preventDefault();const lb=Math.round(+$('wlb').value*10)/10,date=$('wdate').value;
  if(!(lb>=60&&lb<=700&&date&&date<=isoDay())){$('weighmsg').textContent='Enter a weight from 60 to 700 lb and a date.';return}
  $('weighmsg').textContent=store.set('fg.weights',[...list().filter(x=>x.date!==date),{date,lb}].slice(-1000))?'':'This browser would not save it.';$('wlb').value='';render()};
 $('dietform').addEventListener('submit',()=>queueMicrotask(render));render()};
})();
