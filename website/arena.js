// Arena: the Daily Hammer (same bodyweight workout for everyone, picked by the date) and Crews.
// The workout is made on this device from the date alone, so nobody needs a server to get it.
(()=>{
const I=Iron,today=()=>I.iso(new Date()),say=(id,t)=>{$(id).textContent=t},reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const num=n=>Math.round(n).toLocaleString('en-US'),unit=store.get('fg.unit','lb')==='kg'?'kg':'lb',showVol=lb=>unit==='kg'?`${num(lb*I.KG)} kg`:`${num(lb)} lb`;
const PRIVATE=/(https?:\/\/|www\.|\S+@\S+\.[a-z]{2,}|\d[\d ().-]{8,}\d)/i;
const online=()=>typeof ready!=='undefined'&&ready;

/* ---------- the workout ---------- */
const MOVES=[
 {n:'Air squats',h:"Stand with feet shoulder-width apart, toes slightly out. Push your hips back and bend your knees like you are sitting into a chair, chest up, heels flat. Go down until your thighs are about level with the floor, then push through your heels to stand tall. One rep is one down and up.",r:[10,25],e:'Squat to a chair or box.'},{n:'Push-ups',h:"Start in a plank: hands under your shoulders, body in one straight line from head to heels. Bend your elbows to lower your chest toward the floor, elbows about 45 degrees from your sides. Push the floor away to straighten your arms. Do not let your hips sag.",r:[6,20],e:'Hands on a bench or the wall.'},
 {n:'Sit-ups',h:"Lie on your back, knees bent, feet flat. Cross your arms over your chest. Curl your upper body up until your chest is near your knees, then lower with control. Do not pull on your neck.",r:[8,20],e:'Crunches, hands across the chest.'},{n:'Reverse lunges',h:"Stand tall. Step one foot straight back and lower until both knees are bent about 90 degrees and the back knee hovers just above the floor. Push through the front foot to stand and bring your feet together. Count each leg as one rep, so 10 means 5 per leg.",r:[8,20],e:'Hold a wall or rail for balance.',note:'total'},
 {n:'Glute bridges',h:"Lie on your back, knees bent, feet flat and hip-width apart. Push through your heels and lift your hips until your body makes a straight line from shoulders to knees. Squeeze your glutes at the top for a second, then lower slowly.",r:[10,25],e:'Same move, smaller range.'},{n:'Mountain climbers',h:"Start in a plank with hands under your shoulders. Drive one knee toward your chest, then switch legs, like running in place on the floor. Keep your hips low and your back flat. Each knee drive counts as one, so the total includes both legs.",r:[10,30],e:'Slow it down and keep a hand on a bench.',note:'total'},
 {n:'Jumping jacks',h:"Stand with feet together and arms at your sides. Jump your feet out wide as your arms swing overhead, then jump back to the start. One full out-and-back is one rep.",r:[15,40],e:'Step-jacks with no jump.'},{n:'High knees',h:"Run in place, lifting each knee to about hip height and pumping your arms. Stay tall and land softly on the balls of your feet. Each knee lift counts as one, so the total includes both legs.",r:[20,50],e:'March, with no hop.',note:'total'},
 {n:'Plank shoulder taps',h:"Start in a plank with feet slightly wider than hip-width. Lift one hand and tap the opposite shoulder, put it back, then switch. Keep your hips from rocking side to side. Each tap counts as one.",r:[8,20],e:'Do it from the knees.',note:'total'},{n:'Supermans',h:"Lie face down with arms stretched overhead. Lift your arms, chest and legs a few inches off the floor, look at the floor, and hold for a second. Lower slowly. Do not crank your neck up.",r:[8,16],e:'Lift only the arms or only the legs.'},
 {n:'Step-back burpees',h:"Stand tall, then place your hands on the floor and step your feet back one at a time into a plank. Step your feet back in one at a time and stand up, reaching overhead. No jump and no push-up in this version. One full cycle is one rep.",r:[4,12],e:'Skip the push-up and the jump.'},{n:'Bodyweight good mornings',h:"Stand with feet hip-width apart, hands behind your head or crossed on your chest, knees slightly soft. Push your hips back and tilt your chest forward with a flat back until you feel a stretch in the backs of your legs, then stand tall by squeezing your glutes.",r:[10,20],e:'Hands on hips, small bend.'}];
const NAMES=['Anvil Dance','Cold Iron','Hot Metal','The Quench','Sparks','Slag Heap','Hammer and Tongs','Bellows','Ingot','Forge Fire','Rivet Rally','Blacksmith Blues','Clang','Steel Rain','Furnace Door'];
function rng(seed){let h=1779033703^seed.length;for(let i=0;i<seed.length;i++){h=Math.imul(h^seed.charCodeAt(i),3432918353);h=h<<13|h>>>19}
 return()=>{h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);h^=h>>>16;return(h>>>0)/4294967296}}
function make(day){const R=rng('forge-hammer-'+day),pick=a=>a[Math.floor(R()*a.length)],between=(a,b)=>a+Math.floor(R()*(b-a+1));
 const fmtR=R(),format=fmtR<.55?'amrap':'time',count=between(3,4),pool=[...MOVES],moves=[];
 while(moves.length<count){const m=pool.splice(Math.floor(R()*pool.length),1)[0],r=Math.round(between(m.r[0],m.r[1])/2)*2||2;moves.push({name:m.n,how:m.h,reps:r,easier:m.e,each:m.note==='total'?' (total)':''})}
 const title=pick(NAMES);
 if(format==='amrap'){const minutes=between(2,5)*2+2;return{day,title,format,kind:'reps',minutes,moves,per:moves.reduce((n,m)=>n+m.reps,0),
  desc:`As many rounds as you can in ${minutes} minutes. Do the moves in order, then start again.`}}
 const rounds=between(3,5);return{day,title,format,kind:'time',rounds,moves,per:moves.reduce((n,m)=>n+m.reps,0),desc:`${rounds} rounds, as fast as you can with good form. The clock stops on your last rep.`}}
const W=make(today());
const fmtScore=(k,s)=>k==='time'?runTime(s):`${num(s)} rep${s===1?'':'s'}`;

/* ---------- local scores ---------- */
const daily=()=>{const v=store.get('fg.daily',{});return v&&typeof v==='object'&&!Array.isArray(v)?v:{}};
function saveLocal(score){const d=daily(),old=d[W.day],better=!old||old.kind!==W.kind||(W.kind==='reps'?score>old.score:score<old.score);
 if(better)d[W.day]={score,kind:W.kind,title:W.title};
 // Keep the table small: the newest 400 days.
 const keys=Object.keys(d).sort();for(const k of keys.slice(0,Math.max(0,keys.length-400)))delete d[k];store.set('fg.daily',d);return better}
function paintMe(){const d=daily(),days=Object.keys(d).filter(k=>d[k]&&typeof d[k].score==='number').sort().reverse(),mine=d[W.day];
 $('dme').replaceChildren(...[[mine?fmtScore(mine.kind,mine.score):'Not yet','today'],[days.length,'Hammers done'],[I.streak(days,today()).n,'week streak (all training)']].map(([a,b])=>el('div',{},el('b',{},String(a)),el('span',{},b))));
 $('dhist').replaceChildren(...days.slice(0,6).map(k=>el('li',{},el('span',{},`${niceDay(k)}: ${d[k].title||'Hammer'}`),el('b',{},fmtScore(d[k].kind,d[k].score)))))}

/* ---------- the board and timer ---------- */
$('dtoday').textContent=new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
$('fmt').textContent=W.format==='amrap'?'AMRAP':'FOR TIME';$('dh').textContent=`The Daily Hammer: ${W.title}`;$('ddesc').textContent=W.desc;
$('dmoves').replaceChildren(...W.moves.map(m=>el('li',{},el('b',{},String(m.reps)),el('span',{},m.name+m.each,el('small',{},'Easier: '+m.easier),el('details',{class:'how'},el('summary',{},'How to do it'),el('p',{},m.how))))));
$('dscale').textContent=W.format==='amrap'?`One round is ${W.per} reps. Tap +1 round each time you finish one.`:`One round is ${W.per} reps. Tap +1 round as you go so you can see where you are.`;
let t0=0,tick=0,running=false,rounds=0,lock=null,audio=null,elapsed=0,sounds=true;
const secs=()=>running?(Date.now()-t0)/1000:elapsed;
const beep=(f=880,l=.2)=>{if(!sounds)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;Sfx.tune(o,f);g.gain.setValueAtTime(.2,t);g.gain.exponentialRampToValueAtTime(.001,t+l);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+l)}catch{}};
const buzz=p=>{try{navigator.vibrate?.(p)}catch{}};
async function awake(on){try{if(on&&navigator.wakeLock&&!lock){lock=await navigator.wakeLock.request('screen');lock.addEventListener?.('release',()=>{lock=null})}else if(!on&&lock){await lock.release();lock=null}}catch{}}
const paint=()=>{const s=secs();$('dclock').textContent=W.format==='amrap'?runTime(Math.max(0,Math.ceil(W.minutes*60-s))):runTime(s);
 $('dround').textContent=running||rounds?`Rounds: ${rounds}${W.format==='time'?` of ${W.rounds}`:''}`:''};
let lastBeep=-1;
function loop(){paint();const left=W.minutes*60-secs();
 if(W.format==='amrap'){const l=Math.ceil(left);if(l<=3&&l>=1&&l!==lastBeep){lastBeep=l;beep(660,.12)}if(left<=0){finish()}}}
function start(){if(running)return;running=true;t0=Date.now()-elapsed*1000;rounds=0;lastBeep=-1;$('dform').hidden=true;say('dmsg','');
 $('dgo').hidden=true;$('dplus').hidden=false;$('dstop').hidden=false;$('dreset').hidden=true;beep(1046,.3);buzz(150);awake(true);tick=setInterval(loop,200);loop()}
function finish(){if(!running)return;running=false;clearInterval(tick);elapsed=(Date.now()-t0)/1000;if(W.format==='amrap')elapsed=Math.min(elapsed,W.minutes*60);paint();awake(false);beep(520,.5);buzz([200,80,200]);
 $('dplus').hidden=true;$('dstop').hidden=true;$('dreset').hidden=false;$('dgo').hidden=true;
 if(W.format==='amrap'){$('dextrawrap').hidden=false;$('dsum').textContent=`Time. You finished ${rounds} round${rounds===1?'':'s'} (${rounds*W.per} reps). Add any reps from a round you did not finish.`;$('dform').hidden=false;$('dextra').focus()}
 else{$('dextrawrap').hidden=true;$('dsum').textContent=`Finished in ${runTime(elapsed)}. Save it?`;$('dform').hidden=false}}
function reset(){running=false;clearInterval(tick);elapsed=0;rounds=0;$('dgo').hidden=false;$('dplus').hidden=true;$('dstop').hidden=true;$('dreset').hidden=true;$('dform').hidden=true;awake(false);paint()}
$('dgo').onclick=start;$('dstop').onclick=finish;$('dreset').onclick=reset;$('dplus').onclick=()=>{rounds++;beep(780,.08);buzz(40);paint()};
$('dform').onsubmit=e=>{e.preventDefault();const score=W.format==='amrap'?Math.max(1,Math.min(2000,rounds*W.per+Math.max(0,Math.min(W.per,Math.floor(+$('dextra').value||0)))) ):Math.max(20,Math.round(elapsed));
 const better=saveLocal(score);$('dform').hidden=true;say('dmsg',better?`Saved: ${fmtScore(W.kind,score)}. That is your best for today.`:`Saved. Your earlier score today was better, so that one stays.`);
 paintMe();celebrate();lastScore=daily()[W.day]?.score??score;showPost()};
let lastScore=null;
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&running)awake(true)});
paintMe();paint();

/* ---------- today's scores (public board) ---------- */
const minor=!canCompete();
async function loadScores(){const list=$('slist');
 if(!online()){list.replaceChildren(el('li',{class:'none'},'The shared board needs the account service, which is not switched on for this site. Your own scores above still work.'));$('pnote').textContent='';return}
 try{const asc=W.kind==='time',rows=await api(`/rest/v1/daily_scores?select=id,author,score&day=eq.${W.day}&kind=eq.${W.kind}&order=score.${asc?'asc':'desc'}&limit=20`);
  const row=(r,i)=>{const who=String(r.author).slice(0,24),btn=el('button',{type:'button',class:'mini',style:'margin-left:6px','aria-label':`Report ${who}'s score`,onclick:()=>report(r.id)},'Report');
   return el('li',{},el('span',{class:'n'},String(i+1)),el('span',{},who),el('span',{},el('b',{},fmtScore(W.kind,+r.score)),' ',btn))};
  list.replaceChildren(...(rows?.length?rows.map(row):[el('li',{class:'none'},'No scores yet today. Be the first on the board.')]))}
 catch{list.replaceChildren(el('li',{class:'none'},'Could not load the board. Check your connection and reload.'))}}
async function report(id){if(!signedIn()){say('smsg','Sign in on the Account page to report a score.');return}
 if(!await ask('Report this score as not believable? Three reports hide it until an admin looks.','Report'))return;
 try{await api('/rest/v1/daily_reports',{method:'POST',token:await token(),headers:{Prefer:'return=minimal'},body:{score_id:id}});say('smsg','Thanks. It has been reported.')}catch(e){say('smsg',e.status===409?'You already reported that score.':'That did not go through.')}}
function showPost(){const can=online()&&signedIn()&&!minor&&lastScore!==null&&!!daily()[W.day];$('pform').hidden=!can;
 $('pnote').textContent=minor?'The shared board starts at age 14. Your scores stay on this device.':!online()?'':!signedIn()?'Sign in on the Account page to post your score.':lastScore===null?'Finish today\'s Hammer to post your score.':'';}
$('pborn').value=store.get('fg.birthyear','');$('pnick').value=store.get('fg.nick','');
$('pform').onsubmit=async e=>{e.preventDefault();const born=+$('pborn').value,nick=$('pnick').value.trim(),d=daily()[W.day];
 if(!d||d.kind!==W.kind){say('pmsg','Finish today\'s Hammer first.');return}
 if(!born||new Date().getFullYear()-born<MIN_COMPETE){say('pmsg','The shared board is for ages 14 and up.');return}
 if(nick.length<2||PRIVATE.test(nick)){say('pmsg','Use a nickname of 2 to 24 characters with no email, link or phone number.');return}
 if(!$('pagree').checked){say('pmsg','Tick the box to confirm.');return}
 say('pmsg','Posting.');try{await api('/rest/v1/rpc/post_daily_score',{method:'POST',token:await token(),body:{p_birth_year:born,p_author:nick,p_day:W.day,p_kind:d.kind,p_score:d.score}});
  store.set('fg.birthyear',born);store.set('fg.nick',nick);say('pmsg','You are on the board.');$('pagree').checked=false;celebrate();loadScores()}
 catch(err){say('pmsg',err.status===401||err.status===403?'Sign in again on the Account page.':/14 or older/.test(err.message)?'The shared board is for ages 14 and up.':'That did not go through. Check the numbers and try again.')}};

/* ---------- crews ---------- */
const weekNow=()=>I.weekStart(today()),weekOf=w=>w==='last'?I.addDays(weekNow(),-7):weekNow();
let which='this',crewsSeq=0;
const rpc=async(name,body={})=>api('/rest/v1/rpc/'+name,{method:'POST',token:await token(),body});
const errText=e=>e.status===401||e.status===403?'Sign in again on the Account page.':/14 or older/.test(e.message)?'Crews are for ages 14 and up.':/3 crews/.test(e.message)?'You can be in 3 crews at most.':/full/.test(e.message)?'That crew is full (12 people).':/wrong codes/.test(e.message)?'Too many wrong codes. Wait a few minutes.':/duplicate|unique/i.test(e.message)?'That nickname is taken in this crew.':'That did not go through. Check what you typed and try again.';
function myWeek(){const days=I.byDay(I.read()),from=weekOf(which),to=I.addDays(from,6);let vol=0,sessions=0;for(const v of days.values())if(v.date>=from&&v.date<=to){vol+=v.vol;sessions+=v.sessions.length}return{vol:Math.round(vol),sessions}}
async function crewList(){const seq=++crewsSeq,box=$('clist');
 let crews=[];try{crews=await rpc('my_crews')||[]}catch(e){say('cmsg',errText(e));return}
 if(seq!==crewsSeq)return;
 if(!crews.length){box.replaceChildren(el('p',{},'You are not in a crew yet. Start one above, then share the invite code with friends.'));return}
 const cards=[];
 for(const c of crews){let rows=[];try{rows=await rpc('crew_board',{p_crew:c.id,p_week:weekOf(which)})||[]}catch{}
  const max=Math.max(1,...rows.map(r=>r.vol_lb)),mine=rows.find(r=>r.is_me),lead=rows[0]&&rows[0].vol_lb>0?rows[0]:null;
  const race=el('ol',{class:'race','aria-label':`${c.name} this ${which==='last'?'last week':'week'}`},...rows.map(r=>{const f=el('i',{class:'fill'});requestAnimationFrame(()=>{f.style.width=Math.max(r.vol_lb?3:0,r.vol_lb/max*100)+'%'});
   return el('li',{class:(r.is_me?'me ':'')+(lead&&r===lead?'lead':'')},el('div',{class:'top'},el('b',{},String(r.nick)),el('span',{},`${showVol(r.vol_lb)}, ${r.sessions} session${r.sessions===1?'':'s'}`)),el('div',{class:'track'},f),
    c.is_owner&&!r.is_me?el('button',{type:'button',class:'mini','aria-label':`Remove ${r.nick} from the crew`,onclick:async()=>{if(!await ask(`Remove ${r.nick} from ${c.name}?`,'Remove'))return;try{await rpc('remove_crew_member',{p_crew:c.id,p_nick:r.nick});crewList()}catch(e){say('cmsg',errText(e))}}},'Remove'):null)}));
  const now=myWeek(),post=el('button',{type:'button',class:'mini',onclick:async()=>{try{await rpc('post_crew_week',{p_crew:c.id,p_week:weekOf(which),p_vol:Math.min(400000,now.vol),p_sessions:Math.min(21,now.sessions)});say('cmsg',`Posted ${showVol(now.vol)} for ${which==='last'?'last week':'this week'}.`);celebrate();crewList()}catch(e){say('cmsg',errText(e))}}},`Post my ${which==='last'?'last ':''}week (${showVol(now.vol)})`);
  const tools=el('div',{class:'row',style:'justify-content:flex-start'},post);
  if(c.is_owner){tools.append(el('button',{type:'button',class:'mini',onclick:async()=>{if(!await ask('Make a new invite code? The old one stops working.','New code'))return;try{await rpc('new_crew_code',{p_crew:c.id});crewList()}catch(e){say('cmsg',errText(e))}}},'New code'),
   el('button',{type:'button',class:'mini',onclick:async()=>{if(!await ask(`Delete ${c.name} for everyone?`,'Delete'))return;try{await rpc('delete_crew',{p_crew:c.id});crewList()}catch(e){say('cmsg',errText(e))}}},'Delete crew'))}
  else tools.append(el('button',{type:'button',class:'mini',onclick:async()=>{if(!await ask(`Leave ${c.name}?`,'Leave'))return;try{await rpc('leave_crew',{p_crew:c.id});crewList()}catch(e){say('cmsg',errText(e))}}},'Leave'));
  cards.push(el('article',{class:'crewcard'},el('h3',{},c.name,el('small',{style:'font-weight:400'},`  ${c.members} member${c.members===1?'':'s'}`)),
   c.is_owner&&c.code?el('p',{},'Invite code: ',el('span',{class:'code'},c.code),el('span',{class:'note'},'  Share it only with people you trust.')):null,
   c.max_members===2?await partnerStrip(c):null,
   rows.length?race:el('p',{},'Nobody has posted yet.'),tools))}
 box.replaceChildren(...cards)}
// Partner crews: a 14-day strip of the days each of you trained, and a button to stamp today.
async function partnerStrip(c){let rows=[];try{rows=await rpc('crew_days_board',{p_crew:c.id})||[]}catch{}
 const days=Array.from({length:14},(_,k)=>{const d=new Date();d.setDate(d.getDate()-13+k);return isoDay(d)}),nicks=[...new Set(rows.map(r=>r.nick))];
 let me=rows.find(r=>r.is_me)?.nick||store.get('fg.nick','You');if(!nicks.includes(me))nicks.unshift(me);
 const wrap=el('div',{class:'pair',role:'group','aria-label':'Days you each trained in the last 14 days'});
 for(const n of nicks.slice(0,2)){wrap.append(el('b',{},n));for(const d of days)wrap.append(el('i',{class:rows.some(r=>r.nick===n&&String(r.day).slice(0,10)===d)?'on':'','aria-label':`${n}, ${niceDay(d)}: ${rows.some(r=>r.nick===n&&String(r.day).slice(0,10)===d)?'trained':'no check-in'}`}))}
 const both=days.filter(d=>nicks.length>1&&nicks.slice(0,2).every(n=>rows.some(r=>r.nick===n&&String(r.day).slice(0,10)===d))).length;
 wrap.append(el('small',{},c.members<2?'Waiting for your partner. Share the invite code.':`${both} day${both===1?'':'s'} you both trained in the last 14.`));
 const stamp=el('button',{type:'button',class:'mini',onclick:async()=>{try{await rpc('post_crew_day',{p_crew:c.id,p_day:isoDay()});say('cmsg','Checked in for today.');celebrate();crewList()}catch(e){say('cmsg',errText(e))}}},'I trained today');
 return el('div',{},wrap,stamp)}
function crewSetup(){
 if(minor){say('cstate','Crews start at age 14, so they are switched off on this device. The Daily Hammer is for everyone.');return}
 if(!online()){say('cstate','Crews need the account service, which is not switched on for this site yet.');return}
 if(!signedIn()){say('cstate','Sign in on the Account page to start or join a crew.');return}
 $('cwrap').hidden=false;const born=store.get('fg.birthyear','');for(const id of['cborn','cjborn'])$(id).value=born;for(const id of['cnick','cjnick'])$(id).value=store.get('fg.nick','');
 const bad=(born,nick)=>!(+born&&new Date().getFullYear()-born>=MIN_COMPETE)?'Crews are for ages 14 and up.':(nick.trim().length<2||PRIVATE.test(nick))?'Use a nickname of 2 to 20 characters with no email, link or phone number.':'';
 $('cnew').onsubmit=async e=>{e.preventDefault();const name=$('cname').value.trim(),nick=$('cnick').value.trim(),born=+$('cborn').value,b=bad(born,nick);if(b||name.length<3||PRIVATE.test(name)){say('cmsg',b||'Use a crew name of 3 to 30 characters with no email, link or phone number.');return}
  try{await rpc('create_crew',{p_name:name,p_nick:nick,p_birth_year:born,p_partner:$('cpair').checked});store.set('fg.birthyear',born);store.set('fg.nick',nick);$('cname').value='';say('cmsg','Crew started. Your invite code is on the crew card.');celebrate();crewList()}catch(err){say('cmsg',errText(err))}};
 $('cjoin').onsubmit=async e=>{e.preventDefault();const code=$('ccode').value.trim().toUpperCase(),nick=$('cjnick').value.trim(),born=+$('cjborn').value,b=bad(born,nick);if(b){say('cmsg',b);return}
  if(!/^[A-HJ-NP-Z2-9]{8}$/.test(code)){say('cmsg','Codes are 8 letters and numbers.');return}
  try{const id=await rpc('join_crew',{p_code:code,p_nick:nick,p_birth_year:born});if(!id){say('cmsg','No crew has that code. Check it with whoever invited you.');return}
   store.set('fg.birthyear',born);store.set('fg.nick',nick);$('ccode').value='';say('cmsg','You are in.');celebrate();crewList()}catch(err){say('cmsg',errText(err))}};
 const pick=w=>{which=w;$('wthis').setAttribute('aria-pressed',String(w==='this'));$('wlast').setAttribute('aria-pressed',String(w==='last'));crewList()};
 $('wthis').onclick=()=>pick('this');$('wlast').onclick=()=>pick('last');crewList()}

window.Arena={make,W,fmtScore,rng};
loadScores();showPost();crewSetup();
})();
