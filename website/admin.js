// Admin tools. Everything here is checked again by the database: hiding a button is not the protection.
(()=>{
let status=null,users=[],wait=0;
const say=(id,t)=>{$(id).textContent=t};
const call=async(name,body={})=>api('/rest/v1/rpc/'+name,{method:'POST',token:await token(),body});
const when=iso=>iso?new Date(iso).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'never';
const mine=u=>u.id===session.id;
// What the person looking may do to this account. The owner is never a target.
const can=u=>!mine(u)&&u.role!=='owner'&&(status.owner||u.role==='member');
const WORDS={suspend:'suspended',restore:'restored',make_admin:'made admin',remove_admin:'removed admin from',remove:'removed',remove_and_block:'removed and blocked',require_new_password:'required a new password from',reset_two_step:'reset two-step sign-in for',unblock:'unblocked'};

async function act(u,question,yes,name,body,done){
 if(!await ask(question,yes))return;say('msg','Working.');
 try{await call(name,body);say('msg',done)}catch(e){say('msg',e.status===401||e.status===403?'You are not allowed to do that. Sign in again with your authenticator code.':'That did not go through. Refresh the list and try again.')}
 await load()}
function card(u){const who=u.email,btn=(t,run,cls='mini')=>el('button',{type:'button',class:cls,onclick:run,'aria-label':`${t}: ${who}`},t);
 const acts=can(u)?[
  status.owner?u.role==='admin'?btn('Remove admin',()=>act(u,`Take admin rights away from ${who}?`,'Remove admin','admin_set_role',{target:u.id,make_admin:false},`${who} is no longer an admin.`))
   :u.suspended?null:btn('Make admin',()=>act(u,`Make ${who} an admin? They will be able to suspend and remove members.`,'Make admin','admin_set_role',{target:u.id,make_admin:true},`${who} is now an admin. They need two-step sign-in turned on to use the tools.`)):null,
  u.suspended?btn('Restore access',()=>act(u,`Let ${who} back in?`,'Restore','admin_set_suspended',{target:u.id,suspend:false},`${who} can use the site again.`))
   :btn('Suspend',()=>act(u,`Suspend ${who}? They keep their data but cannot save, sync or post, and their posts are hidden.`,'Suspend','admin_set_suspended',{target:u.id,suspend:true},`${who} is suspended.`)),
  u.must_change?null:btn('Require new password',()=>act(u,`Sign ${who} out and make them choose a new password?`,'Require it','admin_require_password_change',{target:u.id},`${who} must choose a new password at the next sign-in.`)),
  u.two_step?btn('Reset two-step',()=>act(u,`Reset two-step sign-in for ${who}? Only do this once you are sure the request is really from them.`,'Reset it','admin_reset_two_step',{target:u.id},`Two-step sign-in is off for ${who}. They can set it up again.`)):null,
  btn('Remove',()=>act(u,`Remove ${who} and delete everything they saved and posted? This cannot be undone. They could sign up again.`,'Remove','admin_remove_user',{target:u.id,block:false},`${who} is removed.`)),
  btn('Remove and block',()=>act(u,`Remove ${who}, delete everything they saved and posted, and stop this email signing up again? The deletion cannot be undone.`,'Remove and block','admin_remove_user',{target:u.id,block:true},`${who} is removed and blocked.`))]:[];
 const tags=[u.role==='member'?null:el('span',{class:'tag gold'},u.role==='owner'?'Owner':'Admin'),u.suspended?el('span',{class:'tag red'},'Suspended'):null,u.two_step?el('span',{class:'tag'},'Two-step on'):null,u.must_change?el('span',{class:'tag'},'New password due'):null,mine(u)?el('span',{class:'tag'},'You'):null];
 return el('li',{},el('b',{},who),el('p',{class:'tags'},...tags.filter(Boolean)),el('p',{},`Joined ${when(u.created_at)}. Last sign-in ${when(u.last_sign_in_at)}.`),el('div',{class:'row'},...acts.filter(Boolean)))}
// One queue for every kind of reported post. The database decides who may see or change them.
const KINDS=[['Daily Hammer score','admin_reported_daily','admin_review_daily',r=>`${r.author}: ${r.kind==='time'?runTime(r.score):r.score+' reps'} on ${r.day}`],
 ['PR board entry','admin_reported_entries','admin_review_entry',r=>`${r.author}: ${r.lift}, ${r.score}${r.reps>1?' x '+r.reps:''}`],
 ['Shared plan','admin_reported_plans','admin_review_plan',r=>`${r.author}: ${r.title}${r.about?' - '+String(r.about).slice(0,120):''}`]];
async function reports(){const items=[];
 for(const[label,list,review,text]of KINDS){let rows=[];try{rows=(await call(list))||[]}catch{}
  for(const r of rows){const decide=async keep=>{if(!keep&&!await ask(`Remove this ${label.toLowerCase()} for everyone? This cannot be undone.`,'Remove it'))return;
    try{await call(review,{target:r.id,keep});say('msg',keep?'Put back.':'Removed.')}catch{say('msg','That did not go through. Refresh and try again.')}await reports()};
   items.push(el('li',{},el('p',{class:'tags'},el('span',{class:'tag'},label),r.hidden?el('span',{class:'tag red'},'Hidden'):null,el('span',{class:'tag'},`${r.reports} report${+r.reports===1?'':'s'}`)),el('p',{},text(r)),
    el('div',{class:'row'},el('button',{type:'button',class:'mini','aria-label':`Keep ${label}`,onclick:()=>decide(true)},'Keep'),el('button',{type:'button',class:'mini','aria-label':`Remove ${label}`,onclick:()=>decide(false)},'Remove'))))}}
 $('reports').replaceChildren(...(items.length?items:[el('li',{},'Nothing has been reported.')]))}
async function load(){
 try{users=(await call('admin_list_users',{search:$('search').value.trim()}))||[];
  $('count').textContent=users.length===500?'Showing the newest 500. Search by email to find others.':`${users.length} account${users.length===1?'':'s'}.`;
  $('users').replaceChildren(...users.map(card));
  const blocked=(await call('admin_blocked_emails'))||[];
  $('blocked').replaceChildren(...blocked.map(e=>el('li',{},el('span',{},e),el('button',{type:'button',class:'mini','aria-label':'Unblock '+e,onclick:()=>act(null,`Let ${e} sign up again?`,'Unblock','admin_unblock_email',{address:e},`${e} is unblocked.`)},'Unblock'))));
  if(!blocked.length)$('blocked').append(el('li',{},'Nobody is blocked.'));
  await reports();
  const log=(await call('admin_activity'))||[];
  $('activity').replaceChildren(...log.map(l=>el('li',{},`${new Date(l.at).toLocaleString('en-US')}: ${l.actor_email} ${WORDS[l.action]||l.action} ${l.target_email||''}`)));
  if(!log.length)$('activity').append(el('li',{},'No admin actions yet.'))}
 catch{say('msg','The list could not be loaded. Sign in again with your authenticator code, then retry.')}}
async function start(){const locked=t=>{$('locked').replaceChildren(t,' ',el('a',{href:'account.html'},'Go to your Account page.'));$('locked').hidden=false};
 if(!ready){locked('Sign-in is not switched on for this site yet, so there are no accounts to manage.');return}
 if(!signedIn()){locked('Sign in with your admin account and authenticator code first.');return}
 try{status=await call('my_status')}catch{locked('Your sign-in could not be checked.');return}
 if(!status?.admin){locked('This page is for administrators.');return}
 const claim=JSON.parse(atob(session.access.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
 if(claim.aal!=='aal2'){locked('Turn on two-step sign-in to use the admin tools.');return}
 $('tools').hidden=false;$('role').textContent=status.owner?'You are the owner. Only you can give or take admin rights.':'You are an admin. Only the owner can change who else is one.';
 $('search').oninput=()=>{clearTimeout(wait);wait=setTimeout(load,300)};$('refresh').onclick=load;await load()}
start();
})();
