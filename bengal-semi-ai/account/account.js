/* Account controls. Provider secrets never belong on GitHub Pages. */
(()=>{
'use strict'
const $=q=>document.querySelector(q),bn=document.documentElement.lang==='bn',t=(en,be)=>bn?be:en
const cfg=BengalCloud,dialog=$('#identity'),box=$('#identity-form'),notice=$('#identity-info')
const callback=new URL(bn?'dashboard-bn.html':'dashboard.html',BS.root).href
const query=new URLSearchParams(location.search),frag=new URLSearchParams(location.hash.slice(1))
const code=query.get('code'),bad=query.has('error')||frag.has('error')
if(code||bad||frag.has('access_token'))history.replaceState(null,'',location.pathname)
const field=(type,title,autocomplete)=>`<label>${title}<input type="${type}" required name="${type}" maxlength="${type==='email'?254:128}" ${autocomplete==='new-password'?'minlength="10"':''} autocomplete="${autocomplete}"></label>`
const titles={login:t('Sign in','লগইন'),join:t('Create account','অ্যাকাউন্ট তৈরি'),reset:t('Reset password','পাসওয়ার্ড রিসেট'),change:t('Set new password','নতুন পাসওয়ার্ড দিন'),resend:t('Resend verification','ইমেইল আবার পাঠান'),verify:t('Check your email','ইমেইল দেখুন'),help:t('Account unavailable','অ্যাকাউন্ট চালু হয়নি'),pending:t('Connecting…','সংযোগ হচ্ছে…'),resume:t('Open workspace','কাজগুলো খুলুন')}
let view,address='',busy=false
function msg(text){notice.textContent=text}
function show(next='login',note=''){
 if(!BS.ready||!(cfg.email||cfg.google||cfg.github))next='help'
 view=next
 const main=next==='login'||next==='join',pass=next==='change',useEmail=cfg.email&&(main||pass||['resend','reset'].includes(next))
 const switcher=(id,label=titles[id])=>`<button type="button" class="switch" data-view="${id}">${label}</button>`
 $('#identity-title').textContent=titles[next]
 const providers=main?['google','github'].filter(k=>cfg[k]).map(k=>`<button type="button" class="oauth" data-provider="${k}">${t('Continue with ','')}${k==='google'?'Google':'GitHub'}${t('',' দিয়ে চালিয়ে যান')} ↗</button>`).join(''):''
 box.innerHTML=providers+(providers&&useEmail?'<div class="or">'+t('or use email','অথবা ইমেইল ব্যবহার করুন')+'</div>':'')+
 (useEmail?(!pass?field('email',t('Email','ইমেইল'),'email'):'')+
 (main||pass?field('password',next==='login'?t('Password','পাসওয়ার্ড'):t('Password · at least 10 characters','পাসওয়ার্ড · ন্যূনতম ১০ অক্ষর'),next==='login'?'current-password':'new-password'):'')+
 '<button type="submit" class="btn">'+titles[next]+'</button>':'')+
 (next==='resume'?'<button type="submit" class="btn">'+t('Try again','আবার চেষ্টা করুন')+'</button>':'')+
 (cfg.email&&next==='login'?switcher('reset',t('Forgot password?','পাসওয়ার্ড ভুলে গেছেন?'))+switcher('join')+switcher('resend'):'')+
 (next==='verify'&&cfg.email?switcher('resend'):'')+
 (['join','reset','verify','resend'].includes(next)?switcher('login'):'')+
 (next==='pending'?'':switcher('close',BS.owner?t('Close','বন্ধ করুন'):t('Continue as guest','গেস্ট হিসেবে চালিয়ে যান')))
 if(box.elements.email)box.elements.email.value=address
 msg(next==='help'?t('Cloud sign-in is not connected yet. You can use this dashboard and save your work in this browser.','ক্লাউড লগইন এখনও সংযুক্ত হয়নি। গেস্ট হিসেবে ড্যাশবোর্ড ব্যবহার ও এই ব্রাউজারে কাজ সেভ করতে পারবেন।'):note)
 if(!dialog.open)dialog.showModal()
}
async function initialize(){
 await BS.start()
 sessionStorage.removeItem('bs-design-draft');sessionStorage.removeItem('bs-flow')
 location.replace(callback)
}
function failure(err){
 const message={
  invalid_credentials:t('Check your email and password.','ইমেইল ও পাসওয়ার্ড যাচাই করুন।'),
  email_not_confirmed:t('Verify your email first. You can request a new link.','প্রথমে ইমেইল যাচাই করুন। নতুন লিংক নিতে পারেন।'),
  weak_password:t('Use a longer, more varied password.','আরও শক্তিশালী পাসওয়ার্ড দিন।'),
  over_email_send_rate_limit:t('Please wait before requesting another email.','আবার ইমেইল পাঠানোর আগে অপেক্ষা করুন।')
 }[err?.code]||t('Could not complete the request. Check your connection or request a fresh link in this browser.','অনুরোধটি সম্পন্ন হয়নি। সংযোগ পরীক্ষা করুন অথবা এই ব্রাউজারে নতুন লিংক নিন।')
 if(BS.hasSession()&&!BS.owner&&view!=='change')show('resume',t('Signed in, but your cloud files did not load. Guest files are separate.','লগইন হয়েছে কিন্তু ক্লাউডের কাজ লোড হয়নি। গেস্টের কাজ আলাদা আছে।'))
 else if(view==='pending')show('login',message)
 else msg(message)
}
async function task(fn){
 if(busy)return
 busy=true
 const controls=[...box.elements]
 controls.forEach(e=>e.disabled=true)
 msg(t('Connecting…','সংযোগ হচ্ছে…'))
 try{await fn(await BS.auth())}catch(e){failure(e)}
 finally{busy=false;controls.forEach(e=>e.disabled=false)}
}
box.onclick=e=>{
 const b=e.target.closest('button')
 if(!b||busy)return
 if(b.dataset.view){
  if(box.elements.email)address=box.elements.email.value.trim()
  if(b.dataset.view==='close')dialog.close()
  else show(b.dataset.view)
 }
 if(b.dataset.provider)task(async sdk=>{
  const {error}=await sdk.signInWithOAuth({provider:b.dataset.provider,options:{redirectTo:callback}})
  if(error)throw error
 })
}
box.onsubmit=e=>{
 e.preventDefault()
 if(view==='resume')return task(initialize)
 if(!BS.ready||!cfg.email||!['login','join','change','reset','resend'].includes(view))return
 const op=view,password=box.elements.password?.value,email=box.elements.email?.value.trim()
 if(email)address=email
 task(async sdk=>{
  const options={emailRedirectTo:callback}
  let response
  if(op==='change')response=await sdk.updateUser({password})
  if(op==='reset')response=await sdk.resetPasswordForEmail(email,{redirectTo:callback})
  if(op==='login')response=await sdk.signInWithPassword({email,password})
  if(op==='join')response=await sdk.signUp({email,password,options})
  if(op==='resend')response=await sdk.resend({type:'signup',email,options})
  if(response.error)throw response.error
  if(op==='change'){
   sessionStorage.removeItem('bs-recovery')
   await BS.signOut()
   show('login',t('Password changed. Sign in with the new password.','পাসওয়ার্ড পরিবর্তন হয়েছে। নতুন পাসওয়ার্ড দিয়ে লগইন করুন।'))
  }else if(response.data?.session)await initialize()
  else show('verify',op==='reset'?t('If your account exists, open the reset link in this browser.','অ্যাকাউন্ট থাকলে ইমেইলে পাওয়া রিসেট লিংক এই ব্রাউজারে খুলুন।'):t('Open the confirmation link in this browser to verify your email. Check your spam folder too.','ইমেইল যাচাই করতে এই ব্রাউজারেই কনফার্মেশন লিংকটি খুলুন। স্প্যাম ফোল্ডারও দেখুন।'))
 })
}
$('#identity-close').onclick=()=>dialog.close()
dialog.onclose=()=>{
 box.replaceChildren()
 if(location.hash==='#login')history.replaceState(null,'',location.pathname)
 if(!BS.owner&&BS.hasSession()&&!busy)BS.signOut()
}
async function exit(){
 if(BS.pending&&!confirm(t('Pending changes have not synced. Signing out will discard them from this tab. Continue?','কিছু পরিবর্তন সিঙ্ক হয়নি। লগআউট করলে সেগুলো এই ট্যাব থেকে মুছে যাবে। এগোবেন?')))return
 await BS.signOut()
 location.replace(callback)
}
$('#auth-open').onclick=()=>BS.owner?exit():show()
$('#auth-open').textContent=BS.owner?t('Sign out','লগআউট'):t('Sign in','লগইন')
if(BS.ready&&code){
 show('pending')
 task(async sdk=>{
  const {data,error}=await sdk.exchangeCodeForSession(code)
  if(error)throw error
  if(data.redirectType==='recovery'){
   sessionStorage.setItem('bs-recovery','1')
   show('change')
  }else await initialize()
 })
}else if(bad)show('login',t('That link expired or the request was cancelled.','লিংকের মেয়াদ শেষ অথবা অনুরোধ বাতিল হয়েছে।'))
else if(BS.ready&&BS.hasSession()&&sessionStorage.getItem('bs-recovery'))show('change')
else if(location.hash==='#login'&&!BS.owner)show()
window.addEventListener('hashchange',()=>{if(location.hash==='#login'&&!BS.owner)show()})
})()
