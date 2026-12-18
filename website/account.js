// Account page: file backup (works now) and sign-in with sync (needs config.js filled in).
const KEYS=['fg.current','fg.plans','fg.profile','fg.avoid','fg.log','fg.unit','fg.rest','fg.warmup','fg.shared','fg.prs','fg.runs','fg.board','fg.nick','fg.rununit','fg.rungoal','fg.goals','fg.body','fg.book','fg.mealtpl','fg.notes','fg.theme','fg.mode','fg.sfx','fg.face','fg.water','fg.season'];
const say=(id,t)=>{$(id).textContent=t};

/* ---------- collecting and restoring ---------- */
function snapshot(){const data={};for(const k of KEYS){const v=store.get(k,undefined);if(v!==undefined)data[k]=v}return data}
const isObject=v=>v&&typeof v==='object'&&!Array.isArray(v);
const okPlan=p=>isObject(p)&&typeof p.equip==='string'&&Array.isArray(p.days)&&p.days.length<=14&&p.days.every(d=>isObject(d)&&typeof d.type==='string'&&Array.isArray(d.items));
const okSession=s=>isObject(s)&&/^\d{4}-\d\d-\d\d$/.test(s.date)&&typeof s.day==='string'&&Array.isArray(s.ex)&&s.ex.every(x=>isObject(x)&&typeof x.id==='string'&&Array.isArray(x.sets));
const CHECK={'fg.current':okPlan,'fg.plans':v=>isObject(v)&&Object.values(v).every(okPlan),'fg.profile':isObject,'fg.avoid':v=>Array.isArray(v)&&v.every(x=>typeof x==='string'),
 'fg.shared':v=>Array.isArray(v)&&v.every(x=>isObject(x)&&typeof x.title==='string'&&isObject(x.plan)),'fg.log':v=>Array.isArray(v)&&v.every(okSession),'fg.unit':v=>v==='lb'||v==='kg','fg.rest':v=>v>=30&&v<=300,
 'fg.prs':v=>Array.isArray(v)&&v.every(x=>isObject(x)&&typeof x.lift==='string'&&x.w>=0),'fg.runs':v=>Array.isArray(v)&&v.every(x=>isObject(x)&&x.m>0&&x.s>0),'fg.board':v=>Array.isArray(v)&&v.every(x=>isObject(x)&&typeof x.author==='string'),'fg.nick':v=>typeof v==='string'&&v.length<=24,'fg.rununit':v=>v==='mi'||v==='km','fg.rungoal':v=>v>=1&&v<=5,'fg.warmup':isObject};
 const isoD=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x);
Object.assign(CHECK,{'fg.goals':v=>isObject(v)&&(+v.sessions||0)>=0&&(+v.sessions||0)<=7&&(+v.runs||0)>=0&&(+v.runs||0)<=7,
 'fg.body':v=>Array.isArray(v)&&v.length<=800&&v.every(x=>isObject(x)&&isoD(x.date)),
 'fg.book':v=>Array.isArray(v)&&v.length<=500&&v.every(x=>isObject(x)&&typeof x.id==='string'&&isoD(x.date)&&typeof x.text==='string'&&x.text.length<=1000),
 'fg.mealtpl':v=>Array.isArray(v)&&v.length<=20&&v.every(x=>isObject(x)&&typeof x.id==='string'&&typeof x.name==='string'&&Array.isArray(x.items)&&x.items.length<=12),
 'fg.notes':v=>isObject(v)&&Object.keys(v).length<=800&&Object.keys(v).every(isoD),
 'fg.theme':v=>isObject(v)&&/^#[0-9a-f]{6}$/i.test(v.a||'')&&/^#[0-9a-f]{6}$/i.test(v.o||''),'fg.mode':v=>['dark','light','auto'].includes(v),
 'fg.sfx':v=>typeof v==='string'&&v.length<=20,'fg.face':v=>typeof v==='string'&&v.length<=20,
 'fg.water':v=>isObject(v)&&(+v.every||0)>=1&&(+v.every||0)<=6,'fg.season':v=>isObject(v)&&typeof v.id==='string'});
/* Replace what's here with a saved copy. Workouts from both are kept. */
function restore(data){if(!isObject(data))return 0;let n=0;
 for(const k of KEYS){if(!(k in data)||!CHECK[k](data[k]))continue;let v=data[k];
  if(k==='fg.prs'||k==='fg.runs'){const key=x=>k==='fg.runs'?x.id:`${x.lift}${x.date}${x.w}${x.reps}`;v=[...new Map([...store.get(k,[]),...v].map(x=>[key(x),x])).values()]}
  if(k==='fg.body'||k==='fg.book'||k==='fg.mealtpl'){const key=x=>k==='fg.body'?x.date:x.id;v=[...new Map([...store.get(k,[]),...v].map(x=>[key(x),x])).values()].slice(k==='fg.body'?-800:k==='fg.book'?-500:-20)}
  if(k==='fg.notes'){v={...store.get(k,{}),...v}}
  if(k==='fg.log'){const byKey=new Map([...store.get(k,[]),...v].filter(okSession).map(s=>[s.date+s.day,s]));v=[...byKey.values()].sort((a,b)=>a.date.localeCompare(b.date)).slice(-600)}
  if(store.set(k,v))n++}
 return n}
function summary(){const log=store.get('fg.log',[]),plans=Object.keys(store.get('fg.plans',{})).length;
 say('have',`On this device: ${store.get('fg.current')?'a routine':'no routine yet'}, ${plans} saved split${plans===1?'':'s'} and ${log.length} logged workout${log.length===1?'':'s'}.`)}

/* ---------- backup ---------- */
const backupText=()=>JSON.stringify({app:'forge-gains',version:1,saved:new Date().toISOString(),data:snapshot()});
async function load(text){let file;try{file=JSON.parse(text)}catch{say('backupmsg','That is not a Forge Gainz backup.');return}
 if(file?.app!=='forge-gains'){say('backupmsg','That is not a Forge Gainz backup.');return}
 if(!await ask('Replace the routine and settings on this device with the backup? Logged workouts from both are kept.','Replace them'))return;
 say('backupmsg',restore(file.data)?'Backup restored.':'Nothing in that file could be restored.');summary()}
$('backup').append(
 barbell('Download backup',()=>{const a=el('a',{href:URL.createObjectURL(new Blob([backupText()],{type:'application/json'})),download:'forge-gainz-backup.json'});document.body.append(a);a.click();a.remove();say('backupmsg','If no file appeared, use Copy backup instead.')}),
 barbell('Copy backup',async()=>{try{await navigator.clipboard.writeText(backupText());say('backupmsg','Copied. Paste it somewhere safe.')}catch{$('paste').value=backupText();$('paste').select();say('backupmsg','Select the text in the box and copy it.')}}),
 barbell('Restore pasted text',()=>load($('paste').value)));
$('file').onchange=async()=>{const f=$('file').files[0];if(!f)return;if(f.size>2e6){say('backupmsg','That file is too big to be a backup.');return}load(await f.text());$('file').value=''};

/* ---------- sign-up, sign-in and passwords ---------- */
let pending=null,status=null,factors=[],state='';
window.onSignedOut=()=>show();
const STEPS=['signin','create','code','forgot','two','newpass','in'];
function show(step){state=step||(session?(needsSecond()?'two':'in'):'signin');
 for(const s of STEPS)$('step-'+s).hidden=!ready||s!==state;
 $('off').hidden=ready;say('accountmsg','');if(state==='in'&&ready&&session)enter()}
const note=t=>say('accountmsg',t);
const oldEnough=y=>Number.isInteger(y)&&y>=1900&&new Date().getFullYear()-y>=14;
const address=id=>$(id).value.trim().toLowerCase();
const PROBLEMS={invalid_credentials:'That email and password do not match.',otp_expired:'That code is wrong or has expired.',weak_password:'Choose a longer or less common password.',same_password:'Choose a password you have not used before.',otp_disabled:'There is no account for that email.',signup_disabled:'New accounts are closed right now.',email_address_not_authorized:'Supabase would not send to that email. Use the email on your Supabase account, or set up custom SMTP.',over_email_send_rate_limit:'The email limit is used up. Wait an hour, then try again.'};
const explain=e=>PROBLEMS[e.code]||(e.status===429?'Too many tries. Wait a minute, then try again.':`That did not work (${e.message}). Check what you typed and your connection, then try again.`);
/* Every form: stop the page reloading, block double sends, report failures plainly. */
function form(id,msg,run){$(id).onsubmit=async ev=>{ev.preventDefault();const b=ev.target.querySelector('button.bb');b.disabled=true;say(msg,'Working.');
 try{await run()}catch(e){say(msg,explain(e))}finally{b.disabled=false}}}

// What happens once an email code or password has been accepted.
async function arrived(){
 if(needsSecond()){show('two');note('Now enter the code from your authenticator app.');return}
 if(pending?.type==='recovery'){show('newpass');return}
 pending=null;show('in');note('Signed in.')}
async function sendCode(type,email){
 if(type==='signup')await api('/auth/v1/resend',{method:'POST',body:{type:'signup',email}});
 else if(type==='recovery')await api('/auth/v1/recover',{method:'POST',body:{email}});
 else await api('/auth/v1/otp',{method:'POST',body:{email,create_user:false}})}
function askCode(type,email,extra={}){pending={type,email,...extra};show('code');
 $('codehint').textContent=type==='signup'?`We sent a code to ${email} to confirm it is yours. If the email has a link instead of a code, click it, then choose Back to sign in and use your password. The page the link opens may not load, and that is fine.`:`If ${email} has an account, we sent it a code.`}

form('step-create','accountmsg',async()=>{const email=address('new-email'),password=$('new-password').value,year=+$('year').value;
 if(!/^\S+@\S+\.\S+$/.test(email)){note('Check your email address.');return}
 if(!oldEnough(year)){note('Accounts start from the year you turn 14. You can still use every page without one.');return}
 const problem=await passwordProblem(password,email);if(problem){note(problem);return}
 const s=await api('/auth/v1/signup',{method:'POST',body:{email,password}});$('new-password').value='';store.set('fg.birthyear',year);
 if(s?.access_token){keep(s);await arrived()}else askCode('signup',email)});

form('step-signin','accountmsg',async()=>{const email=address('email'),password=$('password').value;if(!email||!password){note('Enter your email and password.');return}
 pending=null;
 try{keep(await api('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}}))}
 catch(e){if(e.code!=='email_not_confirmed')throw e;await sendCode('signup',email);askCode('signup',email);return}
 $('password').value='';await arrived()});

$('codelink').onclick=async()=>{const email=address('email');if(!email){note('Type your email first.');return}
 try{await sendCode('email',email);askCode('email',email)}catch(e){note(explain(e))}};

form('step-code','accountmsg',async()=>{if(!pending){show('signin');return}
 keep(await api('/auth/v1/verify',{method:'POST',body:{type:pending.type,email:pending.email,token:$('code').value.trim()}}));$('code').value='';await arrived()});
$('resend').onclick=async()=>{if(!pending)return;try{await sendCode(pending.type,pending.email);note('Sent. Check your inbox and spam folder.')}catch(e){note(explain(e))}};

form('step-forgot','accountmsg',async()=>{const email=address('forgot-email');if(!email){note('Enter your email.');return}await sendCode('recovery',email);askCode('recovery',email)});

form('step-two','accountmsg',async()=>{await secondStep(session.mfa[0],$('totp').value.trim());$('totp').value='';await arrived()});
async function secondStep(factor,code){const t=await token();
 const c=await api(`/auth/v1/factors/${encodeURIComponent(factor)}/challenge`,{method:'POST',token:t});
 const s=await api(`/auth/v1/factors/${encodeURIComponent(factor)}/verify`,{method:'POST',token:t,body:{challenge_id:c.id,code}});
 keep({...s,user:s.user||{email:session.email,id:session.id,factors:[{id:factor,status:'verified'}]}})}

async function setPassword(password){await api('/auth/v1/user',{method:'PUT',token:await token(),body:{password}})}
form('step-newpass','accountmsg',async()=>{const password=$('set-password').value,problem=await passwordProblem(password,session?.email);if(problem){note(problem);return}
 await setPassword(password);$('set-password').value='';pending=null;show('in');note('Your new password is saved.')});
form('changepass','passmsg',async()=>{const password=$('changed-password').value,problem=await passwordProblem(password,session.email);if(problem){say('passmsg',problem);return}
 await setPassword(password);$('changed-password').value='';say('passmsg','Password changed.')});

/* ---------- signed in ---------- */
async function enter(){$('who').textContent=`Signed in as ${session.email}.`;$('year-again').value=store.get('fg.birthyear','');
 $('adminlink').hidden=true;$('suspended').hidden=true;
 try{status=await api('/rest/v1/rpc/my_status',{method:'POST',token:await token(),body:{}});
  if(!session||state!=='in')return;
  // A new password goes through an emailed code, which works with every password setting on the server.
  if(status?.must_change){show('forgot');$('forgot-email').value=session.email;note('An administrator asked you to choose a new password before you carry on. We will email you a code.');return}
  $('suspended').hidden=!status?.suspended;$('adminlink').hidden=!status?.admin;
  await twoStep()}catch{if(session)say('syncmsg','Some account details could not be loaded. Check your connection.')}}
async function twoStep(){const user=await api('/auth/v1/user',{token:await token()});factors=user?.factors||[];
 const on=factors.filter(f=>f.status==='verified');session.mfa=on.map(f=>f.id);store.set('fg.session',session);
 $('twostate').textContent=on.length?'Two-step sign-in is on.':status?.admin?'Two-step sign-in is off. Turn it on to use the admin tools.':'Two-step sign-in is off. It is optional, and adds a code from your phone when you sign in.';
 $('enroll').replaceChildren();
 $('twobtns').replaceChildren(on.length?el('button',{type:'button',class:'mini',onclick:turnOff},'Turn off two-step sign-in'):barbell('Turn on two-step sign-in',enroll))}
function enroll(){return guarded(async()=>{
 // A setup someone started and left unfinished would block a new one.
 for(const f of factors.filter(f=>f.status!=='verified'))await api('/auth/v1/factors/'+encodeURIComponent(f.id),{method:'DELETE',token:await token()});
 const f=await api('/auth/v1/factors',{method:'POST',token:await token(),body:{factor_type:'totp',friendly_name:'Website '+Date.now(),issuer:'Forge Gainz'}});factors=[{id:f.id,status:'unverified'}];
 const uri=String(f.totp.uri||'').startsWith('otpauth://')?f.totp.uri:'';
 const svg=f.totp.qr_code,src=svg.startsWith('data:')?svg:'data:image/svg+xml;utf8,'+encodeURIComponent(svg);
 const code=el('input',{inputmode:'numeric',autocomplete:'one-time-code',maxlength:6,'aria-label':'Six-digit code'});
 $('enroll').replaceChildren(el('ol',{},el('li',{},'Open any authenticator app, such as Google Authenticator, Microsoft Authenticator, Authy, 1Password, Duo or Apple Passwords.'),el('li',{},'Add an account and scan the QR code. Or type in the key below it.'),el('li',{},'Enter the six digits the app shows.')),
  el('img',{src,alt:'QR code for your authenticator app',width:180,height:180}),el('p',{class:'key'},f.totp.secret),uri?el('p',{},el('a',{href:uri},'Setting up on this phone? Open my authenticator app')):'',el('p',{},'Keep the key somewhere safe. It gets you back in if you lose your phone.'),
  el('div',{class:'row'},code,barbell('Turn it on',()=>guarded(async()=>{await secondStep(f.id,code.value.trim());await twoStep();say('syncmsg','Two-step sign-in is on.')}))));say('syncmsg','')})}
async function turnOff(){if(!await ask('Turn off two-step sign-in? Your account will be easier to break into.','Turn it off'))return;
 return guarded(async()=>{for(const f of factors)await api('/auth/v1/factors/'+encodeURIComponent(f.id),{method:'DELETE',token:await token()});
  keep(await api('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh}}));await twoStep();say('syncmsg','Two-step sign-in is off.')})}

/* ---------- sync ---------- */
const row=()=>`/rest/v1/web_data?user_id=eq.${encodeURIComponent(session.id)}`;
async function guarded(run){say('syncmsg','Working.');try{await run()}catch(e){say('syncmsg',e.status===401||e.status===403?'Please sign out and sign in again.':'That did not go through. Try again in a moment.')}}
function push(){return guarded(async()=>{const year=+$('year-again').value;
 if(!oldEnough(year)){say('syncmsg','Enter your birth year first.');return}
 store.set('fg.birthyear',year);
 await api('/rest/v1/web_data?on_conflict=user_id',{method:'POST',token:await token(),headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:{user_id:session.id,birth_year:year,data:snapshot()}});
 say('syncmsg','Saved to your account.')})}
function pull(){return guarded(async()=>{const rows=await api(row()+'&select=data,updated_at',{token:await token()});
 if(!rows?.length){say('syncmsg','Nothing saved in your account yet.');return}
 if(!await ask('Replace the routine and settings on this device with your account\'s copy? Logged workouts from both are kept.','Replace them')){say('syncmsg','Left as it was.');return}
 restore(rows[0].data);summary();say('syncmsg',`Loaded the copy saved ${new Date(rows[0].updated_at).toLocaleString('en-US')}.`)})}
function signOut(everywhere){return guarded(async()=>{try{await api('/auth/v1/logout?scope='+(everywhere?'global':'local'),{method:'POST',token:await token()})}catch(e){if(everywhere)throw e}
 keep(null);pending=null;say('syncmsg','');show();note(everywhere?'Signed out on every device.':'Signed out. What is on this device stays here.')})}
async function remove(){if(status?.owner){say('syncmsg','The owner account cannot be deleted here.');return}
 if(!await ask('Delete your account and everything saved in it? This cannot be undone.','Delete my account'))return;
 return guarded(async()=>{await api('/rest/v1/rpc/delete_my_account',{method:'POST',token:await token(),body:{}});keep(null);say('syncmsg','');show();note('Your account is deleted.')})}
for(const b of document.querySelectorAll('[data-go]'))b.onclick=()=>{pending=null;show(b.dataset.go)};
for(const b of document.querySelectorAll('[data-peek]'))b.onclick=()=>{const i=$(b.dataset.peek),hidden=i.type==='password';i.type=hidden?'text':'password';b.textContent=hidden?'Hide':'Show'};
$('syncbtns').append(barbell('Save to my account',push),barbell('Load from my account',pull));
$('safety').append(barbell('Sign out',()=>signOut(false)),el('button',{type:'button',class:'mini',onclick:()=>signOut(true)},'Sign out everywhere'),el('button',{type:'button',class:'mini',onclick:remove},'Delete my account'));
show();summary();
