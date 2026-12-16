// Account page: file backup (works now) and sign-in with sync (needs config.js filled in).
const C=window.FORGE_CONFIG||{},ready=!!(C.supabaseUrl&&C.anonKey);
const KEYS=['fg.current','fg.plans','fg.profile','fg.avoid','fg.log','fg.unit','fg.rest','fg.warmup'];
const say=(id,t)=>{$(id).textContent=t};

/* ---------- collecting and restoring ---------- */
function snapshot(){const data={};for(const k of KEYS){const v=store.get(k,undefined);if(v!==undefined)data[k]=v}return data}
const isObject=v=>v&&typeof v==='object'&&!Array.isArray(v);
const okPlan=p=>isObject(p)&&typeof p.equip==='string'&&Array.isArray(p.days)&&p.days.length<=14&&p.days.every(d=>isObject(d)&&typeof d.type==='string'&&Array.isArray(d.items));
const okSession=s=>isObject(s)&&/^\d{4}-\d\d-\d\d$/.test(s.date)&&typeof s.day==='string'&&Array.isArray(s.ex)&&s.ex.every(x=>isObject(x)&&typeof x.id==='string'&&Array.isArray(x.sets));
const CHECK={'fg.current':okPlan,'fg.plans':v=>isObject(v)&&Object.values(v).every(okPlan),'fg.profile':isObject,'fg.avoid':v=>Array.isArray(v)&&v.every(x=>typeof x==='string'),
 'fg.log':v=>Array.isArray(v)&&v.every(okSession),'fg.unit':v=>v==='lb'||v==='kg','fg.rest':v=>v>=30&&v<=300,'fg.warmup':isObject};
/* Replace what's here with a saved copy. Workouts from both are kept. */
function restore(data){if(!isObject(data))return 0;let n=0;
 for(const k of KEYS){if(!(k in data)||!CHECK[k](data[k]))continue;let v=data[k];
  if(k==='fg.log'){const byKey=new Map([...store.get(k,[]),...v].filter(okSession).map(s=>[s.date+s.day,s]));v=[...byKey.values()].sort((a,b)=>a.date.localeCompare(b.date)).slice(-600)}
  if(store.set(k,v))n++}
 return n}
function summary(){const log=store.get('fg.log',[]),plans=Object.keys(store.get('fg.plans',{})).length;
 say('have',`On this device: ${store.get('fg.current')?'a routine':'no routine yet'}, ${plans} saved split${plans===1?'':'s'} and ${log.length} logged workout${log.length===1?'':'s'}.`)}

/* ---------- backup ---------- */
const backupText=()=>JSON.stringify({app:'forge-gains',version:1,saved:new Date().toISOString(),data:snapshot()});
async function load(text){let file;try{file=JSON.parse(text)}catch{say('backupmsg','That is not a Forge Gains backup.');return}
 if(file?.app!=='forge-gains'){say('backupmsg','That is not a Forge Gains backup.');return}
 if(!await ask('Replace the routine and settings on this device with the backup? Logged workouts from both are kept.','Replace them'))return;
 say('backupmsg',restore(file.data)?'Backup restored.':'Nothing in that file could be restored.');summary()}
$('backup').append(
 barbell('Download backup',()=>{const a=el('a',{href:URL.createObjectURL(new Blob([backupText()],{type:'application/json'})),download:'forge-gains-backup.json'});document.body.append(a);a.click();a.remove();say('backupmsg','If no file appeared, use Copy backup instead.')}),
 barbell('Copy backup',async()=>{try{await navigator.clipboard.writeText(backupText());say('backupmsg','Copied. Paste it somewhere safe.')}catch{$('paste').value=backupText();$('paste').select();say('backupmsg','Select the text in the box and copy it.')}}),
 barbell('Restore pasted text',()=>load($('paste').value)));
$('file').onchange=async()=>{const f=$('file').files[0];if(!f)return;if(f.size>2e6){say('backupmsg','That file is too big to be a backup.');return}load(await f.text());$('file').value=''};

/* ---------- sign-in ---------- */
let session=store.get('fg.session',null),pending=null;
async function api(path,{method='GET',body,token,headers={}}={}){
 const r=await fetch(C.supabaseUrl+path,{method,headers:{apikey:C.anonKey,Authorization:'Bearer '+(token||C.anonKey),'Content-Type':'application/json',...headers},body:body&&JSON.stringify(body)});
 const text=await r.text();let json=null;try{json=text?JSON.parse(text):null}catch{}
 if(!r.ok)throw Object.assign(new Error(json?.msg||json?.message||'Request failed'),{status:r.status});return json}
const keep=s=>{session=s&&{access:s.access_token,refresh:s.refresh_token,expires:Date.now()+(s.expires_in-60)*1000,email:s.user?.email,id:s.user?.id,mfa:(s.user?.factors||[]).filter(f=>f.status==='verified').map(f=>f.id)};
 if(session)store.set('fg.session',session);else try{localStorage.removeItem('fg.session')}catch{}};
async function token(){if(!session)throw new Error('signed out');
 if(Date.now()>session.expires){try{keep(await api('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh}}))}catch(e){keep(null);show();throw e}}
 return session.access}
// A two-step account that stopped after the emailed code still owes the second one, even after a reload.
function needsSecond(){try{return!!session.mfa.length&&JSON.parse(atob(session.access.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).aal!=='aal2'}catch{return false}}
function show(step){const state=step||(session?(needsSecond()?'two':'in'):'email');
 for(const s of['email','code','two','in'])$('step-'+s).hidden=!ready||s!==state;
 $('off').hidden=ready;if(state==='in'&&session){say('who',`Signed in as ${session.email}.`);$('year-again').value=store.get('fg.birthyear','')}}
const oldEnough=y=>Number.isInteger(y)&&y>=1900&&new Date().getFullYear()-y>=14;
/* Every form: stop the page reloading, block double sends, report failures plainly. */
function form(id,msg,run){$(id).onsubmit=async ev=>{ev.preventDefault();const b=ev.target.querySelector('button');b.disabled=true;say(msg,'Working.');
 try{await run()}catch(e){say(msg,e.status===429?'Too many tries. Wait a minute, then try again.':'That did not work. Check what you typed and your connection, then try again.')}finally{b.disabled=false}}}

form('step-email','accountmsg',async()=>{const email=$('email').value.trim().toLowerCase(),year=+$('year').value;
 if(!oldEnough(year)){say('accountmsg','Accounts start from the year you turn 14. You can still use every page without one.');return}
 await api('/auth/v1/otp',{method:'POST',body:{email,create_user:true}});pending={email,year};say('accountmsg','We sent a code to your email.');show('code')});
form('step-code','accountmsg',async()=>{if(!pending){show('email');return}
 const s=await api('/auth/v1/verify',{method:'POST',body:{type:'email',email:pending.email,token:$('code').value.trim()}});
 store.set('fg.birthyear',pending.year);keep(s);$('code').value='';
 if(session.mfa.length){say('accountmsg','Now enter the code from your authenticator app.');show('two')}else{say('accountmsg','Signed in.');show()}});
form('step-two','accountmsg',async()=>{await secondStep(session.mfa[0],$('totp').value.trim());$('totp').value='';say('accountmsg','Signed in.');show()});
async function secondStep(factor,code){const t=await token();
 const c=await api(`/auth/v1/factors/${encodeURIComponent(factor)}/challenge`,{method:'POST',token:t});
 const s=await api(`/auth/v1/factors/${encodeURIComponent(factor)}/verify`,{method:'POST',token:t,body:{challenge_id:c.id,code}});
 keep({...s,user:s.user||{email:session.email,id:session.id,factors:[{id:factor,status:'verified'}]}})}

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
function signOut(){return guarded(async()=>{try{await api('/auth/v1/logout',{method:'POST',token:await token()})}catch{}keep(null);say('syncmsg','');say('accountmsg','Signed out. What is on this device stays here.');show()})}
async function remove(){if(!await ask('Delete your account and everything saved in it? This cannot be undone.','Delete my account'))return;
 return guarded(async()=>{await api('/rest/v1/rpc/delete_my_account',{method:'POST',token:await token(),body:{}});keep(null);say('syncmsg','');say('accountmsg','Your account is deleted.');show()})}
function enroll(){return guarded(async()=>{const f=await api('/auth/v1/factors',{method:'POST',token:await token(),body:{factor_type:'totp',friendly_name:'Website '+Date.now()}});
 const svg=f.totp.qr_code,src=svg.startsWith('data:')?svg:'data:image/svg+xml;utf8,'+encodeURIComponent(svg);
 const code=el('input',{inputmode:'numeric',autocomplete:'one-time-code',maxlength:6,'aria-label':'Six-digit code'});
 $('enroll').replaceChildren(el('p',{},'Scan this with an authenticator app, or type in the key, then enter the code it shows.'),el('img',{src,alt:'QR code for your authenticator app',width:180,height:180}),el('p',{class:'key'},f.totp.secret),
  el('div',{class:'row'},code,barbell('Turn on',()=>guarded(async()=>{await secondStep(f.id,code.value.trim());$('enroll').replaceChildren();say('syncmsg','Two-step sign-in is on.')}))));say('syncmsg','')})}
$('syncbtns').append(barbell('Save to my account',push),barbell('Load from my account',pull));
$('safety').append(barbell('Turn on two-step sign-in',enroll),barbell('Sign out',signOut),el('button',{type:'button',class:'mini',onclick:remove},'Delete my account'));
show();summary();
