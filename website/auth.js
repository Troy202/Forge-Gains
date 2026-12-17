// Sign-in shared by the Account, Nutrition and Community pages. Only the publishable (anon) key is used here.
const C=window.FORGE_CONFIG||{},ready=!!(C.supabaseUrl&&C.anonKey);
let session=store.get('fg.session',null);
async function api(path,{method='GET',body,token,headers={}}={}){
 const r=await fetch(C.supabaseUrl+path,{method,headers:{apikey:C.anonKey,Authorization:'Bearer '+(token||C.anonKey),'Content-Type':'application/json',...headers},body:body&&JSON.stringify(body)});
 const text=await r.text();let json=null;try{json=text?JSON.parse(text):null}catch{}
 if(!r.ok)throw Object.assign(new Error(json?.msg||json?.message||'Request failed'),{status:r.status,code:json?.error_code});return json}
const keep=s=>{session=s&&{access:s.access_token,refresh:s.refresh_token,expires:Date.now()+(s.expires_in-60)*1000,email:s.user?.email,id:s.user?.id,mfa:(s.user?.factors||[]).filter(f=>f.status==='verified').map(f=>f.id)};
 if(session)store.set('fg.session',session);else try{localStorage.removeItem('fg.session')}catch{}};
async function token(){if(!session)throw new Error('signed out');
 if(Date.now()>session.expires){try{keep(await api('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh}}))}catch(e){keep(null);window.onSignedOut?.();throw e}}
 return session.access}
// A two-step account that stopped after the emailed code still owes the second one, even after a reload.
function needsSecond(){try{return!!session.mfa.length&&JSON.parse(atob(session.access.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).aal!=='aal2'}catch{return false}}
// Signed in, including the second step for accounts that have one.
const signedIn=()=>ready&&!!session&&!needsSecond();

/* ---------- passwords ---------- */
// At least 8 characters with a letter, a number and a special character, and nothing that is common
// or has turned up in a data breach. No forced changes on a timer. Set the Supabase dashboard to
// match (supabase/SETUP.md), since a browser check alone can be skipped.
const PASSWORD_MIN=8;
const COMMON=['password1!','password12!','password123!','passw0rd!','p@ssw0rd','p@ssword1','p@ssw0rd1','welcome1!','welcome123!','qwerty1!','qwerty123!','abc123!@#','abc12345!','letmein1!','admin123!','changeme1!','iloveyou1!','forgegainz1!','forgegainz123!'];
// Sends only the first five characters of a scrambled copy (SHA-1), never the password.
async function breached(password){try{const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-1',new TextEncoder().encode(password)))].map(b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
  const r=await fetch('https://api.pwnedpasswords.com/range/'+hash.slice(0,5),{headers:{'Add-Padding':'true'},referrerPolicy:'no-referrer'});if(!r.ok)return false;
  return(await r.text()).split('\n').some(line=>{const[tail,count]=line.trim().split(':');return tail===hash.slice(5)&&+count>0})}
 catch{return false}}
async function passwordProblem(password,email=''){
 if([...password].length<PASSWORD_MIN)return`Use at least ${PASSWORD_MIN} characters.`;
 if(!/[a-z]/i.test(password)||!/\d/.test(password)||!/[^\p{L}\p{N}\s]/u.test(password))return'Include a letter, a number and a special character such as ! or ?.';
 if(new TextEncoder().encode(password).length>72)return'Keep it to 72 characters or fewer.';
 const low=password.toLowerCase();
 if(/^(.)\1*$/u.test(password)||COMMON.includes(low)||email&&(low===email.toLowerCase()||low===email.split('@')[0].toLowerCase()))return'That is too easy to guess. Choose something else.';
 if(await breached(password))return'That password has appeared in a data breach. Choose a different one.';
 return''}
