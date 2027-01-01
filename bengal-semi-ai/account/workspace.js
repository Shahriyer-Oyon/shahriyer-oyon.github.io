/* Shared with Silicon Lab, RTL Studio, design flow and portfolio.
   Keep the existing guest keys. A signed-in workspace is tab scoped. */
(()=>{
'use strict'
const cfg=window.BengalCloud||{},root=new URL('../',document.currentScript.src)
const ready=/^https:\/\/[a-z0-9]{12,40}\.supabase\.co$/.test(cfg.url)&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(cfg.publishableKey)
const key='bs-account-2',authKey='bs-auth-2',bk='bs-silicon-v1',pk='bs-portfolio-v1',dk='bs-designs-v1',lk='bs-language',nk='bs-name'
const map={[bk]:'book',[pk]:'reports',[dk]:'designs',[lk]:'lang',[nk]:'name'}
const get=(k,storage='localStorage')=>{try{return window[storage].getItem(k)}catch{return null}}
const parse=(s,def)=>{try{return JSON.parse(s)??def}catch{return def}}
const local=()=>parse(get(key,'sessionStorage'),null)
const active=()=>parse(get(authKey,'sessionStorage'),null)?.user?.id
const owner=ready&&local()?.owner===active()&&active()||null
const validId=s=>typeof s==='string'&&/^[\w-]{1,80}$/.test(s)
const clean=text=>typeof text==='string'?text:''
const validLab=d=>d&&typeof d==='object'&&typeof d.done==='boolean'&&typeof d.notes==='string'&&typeof d.code==='string'&&Array.isArray(d.rows)&&d.rows.length>0&&d.rows.length<=512&&d.rows.every(r=>Array.isArray(r)&&r.length>0&&r.length<=32&&r.every(Number.isSafeInteger))
function normalize(a){
 const book={}
 for(let n=1;n<=16;n++){
  let r=a?.book?.[n]
  if(r!==undefined){if(!validLab(r))throw Error('invalid');book[n]={rows:r.rows,done:r.done,notes:r.notes,code:r.code,edited:Number(r.edited)||0}}
 }
 const list=(items,fields)=>Array.isArray(items)?items.map(row=>{
  if(!validId(row?.id)||typeof row?.name!=='string'||(fields.includes('date')&&!Number.isFinite(Date.parse(row.date))))throw Error('invalid')
  return {id:row.id,...Object.fromEntries(fields.map(k=>[k,clean(row[k])]))}
 }):[]
 return {book,reports:list(a?.reports,['name','goal','method','result','url']),designs:list(a?.designs,['name','code','result','filename','date','source','bench','vectors']),name:clean(a?.name).slice(0,48),lang:['bn','de','en'].includes(a?.lang)?a.lang:''}
}
function guest(){
 return normalize({book:parse(get(bk),{}),reports:parse(get(pk),[]),designs:parse(get(dk),[]),name:get(nk),lang:get(lk)})
}
function saved(){
 const row=local()
 if(!owner||owner!==active()||row?.owner!==owner)throw Error('session')
 return row
}
const read=()=>owner?normalize(saved().snapshot):guest()
let state=owner?(local()?.dirty?'pending':'synced'):'guest',timer,clientPromise,busy=false
function status(val){
 state=val
 document.dispatchEvent(new CustomEvent('bs-sync',{detail:val}))
}
function put(row){
 if(new Blob([JSON.stringify(row.snapshot)]).size>2400000)throw Error('size')
 sessionStorage.setItem(key,JSON.stringify(row))
}
function commit(snapshot){
 const row=saved()
 row.snapshot=normalize(snapshot);row.dirty=true;row.change=(row.change||0)+1
 put(row)
 clearTimeout(timer)
 status('pending')
 timer=setTimeout(()=>sync(),700)
}
const store={
 getItem(k){
  if(!owner||!map[k])return get(k)
  const value=read()[map[k]]
  return typeof value==='string'?value:JSON.stringify(value)
 },
 setItem(k,v){
  if(!owner||!map[k])return localStorage.setItem(k,v)
  const snap=read()
  snap[map[k]]=k===lk||k===nk?String(v):JSON.parse(v)
  commit(snap)
 }
}
function saveDesign(item){
 const designs=read().designs
 const id=crypto.randomUUID()
 const snap=normalize({designs:[{...item,id,date:new Date().toISOString()},...designs]})
 store.setItem(dk,JSON.stringify(snap.designs))
 return id
}
async function auth(){
 if(!ready)throw Error('setup')
 if(!clientPromise)clientPromise=new Promise((resolve,reject)=>{
  const tag=document.createElement('script')
  tag.src=new URL('account/supabase-auth-2.121.0.js',root).href
  tag.onerror=()=>{clientPromise=null;reject(Error('sdk'))}
  tag.onload=()=>{
   try{
    // Only the one-time PKCE verifier needs to follow email links across tabs.
    const storage=k=>k.endsWith('-code-verifier')?localStorage:sessionStorage
    resolve(new BengalAuth.AuthClient({
     url:cfg.url+'/auth/v1',headers:{apikey:cfg.publishableKey},
     storageKey:authKey,flowType:'pkce',detectSessionInUrl:false,
     autoRefreshToken:true,persistSession:true,
     storage:{getItem:k=>storage(k).getItem(k),setItem:(k,v)=>storage(k).setItem(k,v),removeItem:k=>storage(k).removeItem(k)}
    }))
   }catch(e){reject(e)}
  }
  document.head.append(tag)
 })
 return clientPromise
}
async function api(uid,method='GET',row){
 const sdk=await auth(),{data,error}=await sdk.getSession()
 if(error||!data.session||data.session.user.id!==uid)throw Error('session')
 const url=new URL(cfg.url+'/rest/v1/bs_workspaces')
 url.searchParams.set('select','owner,revision,snapshot,changed_at')
 if(method!=='POST')url.searchParams.set('owner','eq.'+uid)
 if(method==='PATCH')url.searchParams.set('revision','eq.'+row.revision)
 const res=await fetch(url,{method,headers:{apikey:cfg.publishableKey,Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json',Prefer:'return=representation'},body:row?JSON.stringify({snapshot:row.snapshot}):undefined,cache:'no-store',signal:AbortSignal.timeout(15000)})
 if(!res.ok)throw Error(res.status===409?'conflict':res.status===401?'session':'error')
 const result=await res.json()
 if(!result.length&&method!=='GET')throw Error('conflict')
 if(result.length&&result[0].owner!==uid)throw Error('session')
 return result[0]
}
function record(uid,remote){
 return {owner:uid,revision:remote?.revision||0,dirty:false,change:0,snapshot:normalize(remote?.snapshot)}
}
async function start(){
 const sdk=await auth(),{data,error}=await sdk.getUser()
 if(error||!data.user||!data.user.email_confirmed_at)throw Error('session')
 const uid=data.user.id
 if(!local()?.dirty||local().owner!==uid)put(record(uid,await api(uid)))
}
async function sync(action='save'){
 if(!owner||busy)return false
 busy=true;clearTimeout(timer)
 try{
  const row=saved()
  status('syncing')
  if(action==='remote'||action==='overwrite'||!row.dirty){
   const remote=await api(owner)
   if(row.change!==saved().change){status('pending');return false}
   if(action!=='overwrite'){
    const next=record(owner,remote)
    if(next.revision!==row.revision||action==='remote'){put(next);document.dispatchEvent(new Event('bs-loaded'))}
    status('synced');return true
   }
   row.revision=remote?.revision||0
  }
  const result=await api(owner,row.revision?'PATCH':'POST',row)
  const latest=saved()
  latest.revision=result.revision
  latest.dirty=latest.change!==row.change
  put(latest)
  status(latest.dirty?'pending':'synced')
  return !latest.dirty
 }catch(e){status(['session','conflict'].includes(e.message)?e.message:'error');return false}
 finally{busy=false;if(state==='pending')timer=setTimeout(()=>sync(),700)}
}
async function signOut(){
 clearTimeout(timer)
 let ok=false
 try{const sdk=await auth(); ok=!(await sdk.signOut({scope:'local'})).error}catch{}
 for(const k of [key,authKey,authKey+'-user','bs-design-draft','bs-flow','bs-recovery'])sessionStorage.removeItem(k)
 localStorage.removeItem(authKey+'-code-verifier')
 return ok
}
function importGuest(from=guest()){
 if(!from||typeof from!=='object'||!Array.isArray(from.reports)||!Array.isArray(from.designs)||!from.book||typeof from.book!=='object')throw Error('invalid')
 from=normalize(from)
 const to=read()
 let added=0
 for(const n of Object.keys(from.book))if(!to.book[n]){to.book[n]=from.book[n];added++}
 for(const k of ['reports','designs'])for(const r of from[k]){
  if(to[k].some(d=>d.id===r.id))continue
  to[k].push(r);added++
 }
 if(!to.name)to.name=from.name
 if(!to.lang)to.lang=from.lang
 if(owner)commit(to)
 else{
  const prev=[bk,pk,dk,nk,lk].map(k=>[k,get(k)])
  try{
   for(const [k] of prev)localStorage.setItem(k,typeof to[map[k]]==='string'?to[map[k]]:JSON.stringify(to[map[k]]))
  }catch(e){
   for(const [k,v] of prev)if(v===null)localStorage.removeItem(k);else if(v!==get(k))localStorage.setItem(k,v)
   throw e
  }
 }
 return added
}
window.BS=Object.freeze({store,read,saveDesign,auth,start,sync,signOut,importGuest,guest,ready,owner,root,get state(){return state},get pending(){return !!(owner&&local()?.dirty)},hasSession:()=>!!active(),validLab})
if(owner){
 window.addEventListener('online',()=>{if(local()?.dirty)sync()})
 if(local()?.dirty)timer=setTimeout(()=>sync(),300)
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
}
})()
