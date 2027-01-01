(()=>{
'use strict'
const $=q=>document.querySelector(q),bn=document.documentElement.lang==='bn',t=(en,be)=>bn?be:en,ext=bn?'-bn.html':'.html'
const labels=window.courseLabels
const levels=[
 [1,t('First signal','প্রথম সংকেত'),'#e49c68','#70331b','M-25 0h9l5 -15 10 29L6 -6l4 6h15'],
 [4,t('Logic builder','লজিক বিল্ডার'),'#87ceff','#214d92','M-17 -13h15A13 13 0 0 1 -2 13h-15z M-26 -7h9m-9 14h9M11 0h14'],
 [8,t('Timing explorer','টাইমিং এক্সপ্লোরার'),'#63e1d0','#086159','M-24 10h8v-20H0v20h16v-20h9'],
 [12,t('RTL designer','RTL ডিজাইনার'),'#c8afff','#6635a1','M-10 -11l-12 11 12 11M10 -11l12 11 -12 11M5 -17L-5 17'],
 [16,t('Silicon architect','সিলিকন আর্কিটেক্ট'),'#ffd372','#91510f','M-13 -13h26v26h-26zM-5 -5h10v10h-10z M-7 -20v7m14 -7v7m-14 26v7m14 -7v7M-20 -7h7m-7 14h7M13 -7h7m-7 14h7']
]
const num=n=>n.toLocaleString(bn?'bn':'en')
const date=d=>new Date(d).toLocaleDateString(bn?'bn-BD':'en-GB',{day:'numeric',month:'short',year:'numeric'})
function medal(i){
 const [,,tone,shade,path]=levels[i],uid='gem'+i
 const p=(angle,r)=>[60+Math.sin(angle)*r,57-Math.cos(angle)*r].map(x=>x.toFixed(2)).join(',')
 const shape=(sides,r)=>Array.from({length:sides},(_,j)=>p((j+.5)*Math.PI*2/sides,r)).join(' ')
 const sides=[6,8,10,12,16][i]
 return `<svg class="medal" viewBox="0 0 120 122" aria-hidden="true">
 <defs>
 <linearGradient id="${uid}" x2=".8" y2="1"><stop stop-color="#fffadf"/><stop offset=".23" stop-color="${tone}"/><stop offset=".48" stop-color="${shade}"/><stop offset=".59" stop-color="#fff8e0"/><stop offset=".8" stop-color="${tone}"/><stop offset="1" stop-color="${shade}"/></linearGradient>
 <radialGradient id="${uid}c" cx=".35" cy=".2" r=".82"><stop stop-color="${shade}"/><stop offset="1" stop-color="#07142b"/></radialGradient>
 </defs>
 <polygon points="${shape(sides,55)}" fill="${shade}" transform="translate(0 4)"/>
 <polygon points="${shape(sides,55)}" fill="url(#${uid})" stroke="${shade}" stroke-width="1"/>
 <polygon points="${shape(sides,49)}" fill="url(#${uid}c)" stroke="#fffae99e"/>
 <polygon points="${shape(sides,46)}" fill="none" stroke="${tone}" stroke-width=".75"/>
 <circle cx="60" cy="57" r="37" fill="none" stroke="${tone}" stroke-width="2.6" stroke-dasharray="1 4.8"/>
 <circle cx="60" cy="57" r="32" fill="#04163066" stroke="url(#${uid})"/>
 <path d="${path}" transform="translate(60 57)" fill="none" stroke="${tone}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
 <path d="M37 89h46l-6 10H43Z" fill="${shade}" stroke="${tone}"/>
 ${Array.from({length:i+1},(_,n)=>`<path d="M${60-i*3+6*n} 91l2.5 3-2.5 3-2.5-3z" fill="#fff5c3"/>`).join('')}
 </svg>`
}
const node=(tag,text,cls='')=>{let el=document.createElement(tag);el.className=cls;el.textContent=text;return el}
const action=(text,fn)=>{const a=node('button',text,'text-action');a.type='button';a.onclick=fn;return a}
function download(name,body){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
let data
const states={
 guest:t('Guest · Saved in this browser','গেস্ট · এই ব্রাউজারে সেভ করা'),
 pending:t('Changes waiting to sync','সিঙ্কের অপেক্ষায়'),
 synced:t('Cloud up to date','ক্লাউডে সেভ হয়েছে'),
 syncing:t('Syncing…','সিঙ্ক হচ্ছে…'),
 error:t('Cloud unavailable. Keep this tab open and retry.','ক্লাউডে সংযোগ নেই। ট্যাব খোলা রেখে আবার চেষ্টা করুন।'),
 conflict:t('Another device saved changes. Back up this tab before choosing a version.','অন্য ডিভাইসেও পরিবর্তন হয়েছে। একটি সংস্করণ বেছে নেওয়ার আগে ব্যাকআপ নিন।'),
 session:t('Session expired. Back up unsynced work before signing in again.','সেশনের মেয়াদ শেষ। আবার লগইন করার আগে ব্যাকআপ নিন।')
}
function status(){
 $('#cloud-state').textContent=states[BS.state]
 $('#resolve').hidden=BS.state!=='conflict'
 $('#sync').hidden=!BS.owner
 $('#sync').disabled=BS.state==='syncing'
 $('#bring').hidden=!BS.owner
 $('#save-note').textContent=BS.owner?t('Signed in for this tab. Saved work syncs to your account. Check sync before leaving.','এই ট্যাবে লগইন করা আছে। কাজ সেভ করলে সিঙ্ক হয়। বের হওয়ার আগে সিঙ্ক দেখে নিন।'):t('Guest work stays in this browser profile. Download a backup before clearing site data.','গেস্টের কাজ এই ব্রাউজারে থাকে। ডেটা মুছে ফেলার আগে ব্যাকআপ ডাউনলোড করুন।')
}
function render(){
 data=BS.read()
 const book=data.book,done=labels.filter((_,i)=>book[i+1]?.done).length
 const level=levels.filter(m=>done>=m[0]).length
 const next=labels.findIndex((_,i)=>!book[i+1]?.done)
 const prefix='lab/?lang='+(data.lang||t('en','bn'))+'#'
 $('#who').textContent=data.name?t('Welcome, ','স্বাগতম, ')+data.name:t('My dashboard','আমার ড্যাশবোর্ড')
 $('#name-input').value=data.name
 $('#pref-lang').value=data.lang||t('en','bn')
 $('#level-label').textContent=level? t('Level ','লেভেল ')+num(level)+'  /  '+levels[level-1][1]:t('Bengal Semi Academy','বেঙ্গল সেমি একাডেমি')
 $('#count').textContent=num(done)
 $('#ring').style.setProperty('--deg',done*22.5+'deg')
 $('#next').textContent=level===levels.length?t('All five badges earned.','পাঁচটি ব্যাজই অর্জিত হয়েছে।'):t('Complete '+(levels[level][0]-done)+' more '+(levels[level][0]-done===1?'lab':'labs')+' for ','আর '+num(levels[level][0]-done)+'টি ল্যাব শেষ করলেই পাবেন ')+levels[level][1]+'.'
 $('#resume').href=prefix+(next<0?'portfolio':next+1)
 $('#resume').textContent=next<0?t('Review notebook','নোটবুক দেখুন'):t(done?'Continue lab ':'Start lab ',done?'পরের ল্যাব ':'ল্যাব শুরু ')+num(next+1)+' →'
 $('#medals').innerHTML=levels.map(([count,title],i)=>`<li class="${i<level?'earned':'locked'}">${medal(i)}<small>${t('Level ','লেভেল ')}${num(i+1)} · ${i<level?t('Earned','অর্জিত'):t('Locked','বাকি')}</small><strong>${title}</strong><span>${num(count)} ${t(count===1?'lab':'labs','ল্যাব')}</span></li>`).join('')
 $('#labs-list').replaceChildren()
 labels.forEach((name,i)=>{
  const lab=book[i+1],a=node('a','','lesson')
  a.href=prefix+(i+1)
  a.append(node('b',lab?.done?'✓':num(i+1),lab?.done?'complete':''),node('span',name),node('small',lab?.done?t('Done','সম্পন্ন'):lab?.edited?t('In progress','চলছে'):'→'))
  $('#labs-list').append(a)
 })
 for(const [k,type] of [['designs','design'],['reports','report']]){
  const list=$('#'+k)
  list.replaceChildren()
  if(!data[k].length)list.append(node('p',type==='design'?t('Use “Save design” in RTL Studio or Chip Design Studio to keep a copy here.','RTL Studio বা Chip Design Studio থেকে “Save design” চাপলে এখানে পাবেন।'):t('Create a project report in Portfolio to see it here.','পোর্টফোলিওতে রিপোর্ট তৈরি করলে এখানে পাবেন।')))
  for(const entry of data[k]){
   const row=node('details',''),summary=node('summary',entry.name)
   row.append(summary)
   if(type==='design'){
    row.append(node('small',entry.source+' · '+date(entry.date)),node('pre',entry.result),node('pre',entry.code))
    for(const [filename,content] of [[entry.filename,entry.code],['tb.sv',entry.bench],['vectors.csv',entry.vectors]])if(content)row.append(action('↓ '+filename,()=>download(filename.replace(/[^\w.-]/g,'_'),content)))
    row.append(action(t('Delete','মুছুন'),()=>{
     if(confirm(t('Delete this design?','এই ডিজাইনটি মুছবেন?'))){
      BS.store.setItem('bs-designs-v1',JSON.stringify(BS.read().designs.filter(r=>r.id!==entry.id)))
      render()
     }
    }))
   }else{
    row.append(node('p',entry.goal),node('p',entry.result))
    const a=node('a',t('Edit report →','রিপোর্ট এডিট করুন →'),'text-action')
    a.href='portfolio'+ext+'?project='+encodeURIComponent(entry.id)+'#editor';row.append(a)
   }
   list.append(row)
  }
 }
 status()
}
$('#preferences').onsubmit=e=>{
 e.preventDefault()
 try{
  BS.store.setItem('bs-name',$('#name-input').value.trim())
  BS.store.setItem('bs-language',$('#pref-lang').value)
  render()
  $('#pref-notice').textContent=t('Saved.','সেভ হয়েছে।')
 }catch{$('#pref-notice').textContent=t('Storage unavailable.','সেভ হয়নি।')}
}
$('#backup').onclick=()=>download('bengal-semi-work.json',JSON.stringify(BS.read(),null,2))
$('#restore').onclick=()=>$('#backup-file').click()
$('#backup-file').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 try{
  if(file.size>5000000)throw Error('size')
  const data=JSON.parse(await file.text())
  if(!confirm(BS.owner?t('Add missing items from this backup to your cloud account? Existing entries are kept.','ব্যাকআপের নতুন কাজগুলো ক্লাউড অ্যাকাউন্টে যোগ করবেন? আগের কাজ থাকবে।'):t('Restore missing items to this browser? Existing entries are kept.','এই ব্রাউজারে ব্যাকআপের নতুন কাজগুলো যোগ করবেন? আগের কাজ থাকবে।')))return
  const n=BS.importGuest(data);render()
  $('#restored').textContent=t('New items restored · ','যোগ হয়েছে · ')+num(n)
 }catch{$('#restored').textContent=t('Could not restore. Check the file format and available space.','ফেরানো যায়নি। ফাইল ও স্টোরেজ যাচাই করুন।')}
}
$('#sync').onclick=()=>BS.sync()
$('#bring').onclick=()=>{
 if(!confirm(t('Copy missing labs, designs and reports from this browser into this account? Existing cloud entries are kept.','এই ব্রাউজারের গেস্ট কাজ অ্যাকাউন্টে কপি করবেন? আগের এন্ট্রিগুলো থাকবে।')))return
 try{BS.importGuest();render()}catch{$('#cloud-state').textContent=t('Could not import. Check available space.','ইমপোর্ট হয়নি। স্টোরেজ পরীক্ষা করুন।')}
}
for(const btn of document.querySelectorAll('#resolve button'))btn.onclick=()=>{
 if(confirm(t('Replace the other version with your selection?','নির্বাচিত সংস্করণ দিয়ে অন্যটি বদলে ফেলবেন?')))BS.sync(btn.dataset.mode)
}
document.addEventListener('bs-sync',status)
document.addEventListener('bs-loaded',render)
window.addEventListener('storage',e=>{if(!BS.owner&&e.key?.startsWith('bs-'))render()})
render()
if(BS.owner)BS.sync()
})()
