// Sign-in shared by the Account, Nutrition and Community pages. Only the publishable (anon) key is used here.
const C=window.FORGE_CONFIG||{},ready=!!(C.supabaseUrl&&C.anonKey);
let session=store.get('fg.session',null);
async function api(path,{method='GET',body,token,headers={}}={}){
 const r=await fetch(C.supabaseUrl+path,{method,headers:{apikey:C.anonKey,Authorization:'Bearer '+(token||C.anonKey),'Content-Type':'application/json',...headers},body:body&&JSON.stringify(body)});
 const text=await r.text();let json=null;try{json=text?JSON.parse(text):null}catch{}
 if(!r.ok)throw Object.assign(new Error(json?.msg||json?.message||'Request failed'),{status:r.status});return json}
const keep=s=>{session=s&&{access:s.access_token,refresh:s.refresh_token,expires:Date.now()+(s.expires_in-60)*1000,email:s.user?.email,id:s.user?.id,mfa:(s.user?.factors||[]).filter(f=>f.status==='verified').map(f=>f.id)};
 if(session)store.set('fg.session',session);else try{localStorage.removeItem('fg.session')}catch{}};
async function token(){if(!session)throw new Error('signed out');
 if(Date.now()>session.expires){try{keep(await api('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh}}))}catch(e){keep(null);window.onSignedOut?.();throw e}}
 return session.access}
// A two-step account that stopped after the emailed code still owes the second one, even after a reload.
function needsSecond(){try{return!!session.mfa.length&&JSON.parse(atob(session.access.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).aal!=='aal2'}catch{return false}}
// Signed in, including the second step for accounts that have one.
const signedIn=()=>ready&&!!session&&!needsSecond();
