(()=>{
const $=s=>document.querySelector(s),bn=document.documentElement.lang==='bn',t=(en,be)=>bn?be:en
const theme=v=>{document.documentElement.dataset.theme=v;$('#theme').textContent=v==='dark'?'☀':'◐';try{localStorage.setItem('bs-theme',v)}catch{}}
try{theme(localStorage.getItem('bs-theme')||'light')}catch{}
$('#theme').onclick=()=>theme(document.documentElement.dataset.theme==='dark'?'light':'dark')
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('#nav').classList.toggle('open'))
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#nav').classList.contains('open')){$('#menu').click();$('#menu').focus()}})
$('#language').onclick=function(){this.hash=location.hash;this.search=location.search}
if($('#track')){
 const track=$('#track'),cards=document.querySelectorAll('.track')
 const change=()=>cards.forEach((card,i)=>card.hidden=i!==track.selectedIndex)
 const id=Number(new URLSearchParams(location.search).get('track'))
 if(cards[id])track.selectedIndex=id
 change();track.onchange=()=>{change();history.replaceState(null,'','?track='+track.value+'#tracks')}
}
if($('#chart')){
 const rows=[["dot_2_compressor","2","compressor","0.66921","172.634","150.0166","0.651089","177.622029","152.23465"],["dot_2_tree","2","tree","0.77814","228.76","192.0158","0.861901","272.592156","243.001874"],["dot_3_compressor","3","compressor","0.7359","275.31","232.2698","0.785649","270.898763","244.205754"],["dot_3_tree","3","tree","0.96109","416.822","387.6599","0.963938","403.594355","363.239885"],["dot_4_compressor","4","compressor","0.86164","370.006","354.8219","0.86419","374.114218","334.381566"],["dot_4_serial","4","serial","1.05847","572.432","557.9522","1.091385","585.250577","541.276219"],["dot_4_tree","4","tree","1.08807","574.294","557.9378","1.080476","576.294289","535.589783"],["dot_5_compressor","5","compressor","1.03736","493.962","457.0945","0.926065","474.664392","434.625147"],["dot_5_serial","5","serial","1.29004","838.698","769.199","1.15968","743.818242","725.405961"],["dot_5_tree","5","tree","1.28852","838.698","767.8763","1.163782","739.941534","717.716593"],["dot_6_compressor","6","compressor","0.94791","574.294","526.1148","1.026339","585.962433","545.598385"],["dot_6_serial","6","serial","1.268","923.286","915.4501","1.274877","955.77663","938.660619"],["dot_6_tree","6","tree","1.28784","923.286","915.4881","1.267205","942.850466","924.439558"],["dot_7_compressor","7","compressor","1.08675","679.63","640.7683","1.068474","696.039931","651.424228"],["dot_7_serial","7","serial","1.32501","1130.234","1137.2","1.365632","1147.119505","1147.119189"],["dot_7_tree","7","tree","1.32242","1130.234","1137.736","1.362454","1132.39728","1129.968015"],["dot_8_compressor","8","compressor","1.11663","798.798","741.6414","1.138611","803.28793","767.754165"],["dot_8_serial","8","serial","1.38179","1297.548","1320.899","1.456097","1366.963633","1390.151889"],["dot_8_tree","8","tree","1.38221","1297.548","1321.297","1.455799","1352.907058","1373.226304"]]
 function render(){
 const i=$('#metric').selectedIndex, data=rows.filter(r=>r[1]==$('#lanes').value).sort((a,b)=>a[3+i]-b[3+i])
 $('#bars').innerHTML=data.map((r,j)=>'<div class="value"><strong>'+({compressor:'Bit compressor',tree:'Adder tree',serial:'Serial sum'})[r[2]]+'</strong><span>'+r[3+i]+'</span></div><small>'+t('Predicted','পূর্বাভাস')+' '+Number(r[6+i]).toFixed(i?2:5)+'</small><div class="bar '+(j?'':'best')+'"><i style="width:'+100*r[3+i]/data[data.length-1][3+i]+'%"></i></div>').join('')
 }
 $('#metric').onchange=$('#lanes').onchange=render;render()
}
if($('#gap')){
 function check(){
 const n=+$('#gap').value;$('#gapText').style.width=n*19+'px';$('#gapText').textContent=n
 $('#drc').textContent=n>=4?t('DRC pass · spacing ≥ 4','DRC সঠিক · ফাঁক ≥ ৪'):t('DRC fail · increase gap by ','DRC ত্রুটি · ফাঁক বাড়ান ')+(4-n)
 $('#lvs').textContent=$('#net').value==='IN'?t('LVS match · both gates use IN','LVS সঠিক · দুই গেটেই IN'):t('LVS mismatch · expected IN, found ','LVS অমিল · IN এর বদলে ')+$('#net').value
 }
 $('#gap').oninput=$('#net').onchange=check;check()
 $('#q1').onclick=()=>$('#answer').textContent=t('5 exceeds the minimum of 4. Check the gate connection.','৫ ঘর ন্যূনতম ৪ ঘরের চেয়ে বেশি। গেটের সংযোগ দেখুন।')
 $('#q2').onclick=()=>$('#answer').textContent=t('Correct. OUT differs from IN, even though spacing passes.','সঠিক। ফাঁক ঠিক থাকলেও OUT ও IN আলাদা।')
}
if($('#contact'))$('#contact').onsubmit=async e=>{
 e.preventDefault();const f=e.target,d=new FormData(f),body=['person','email','org','message'].map(k=>d.get(k)).join('\n'),out=f.querySelector('output')
 if(e.submitter?.value==='copy'){try{await navigator.clipboard.writeText(body);out.textContent=t('Copied','কপি হয়েছে')}catch{out.textContent=body}return}
 location.href='mailto:md.oyon@stud.uni-due.de?subject='+encodeURIComponent('Bengal Semi · '+d.get('topic'))+'&body='+encodeURIComponent(body)
 out.textContent=t('Send the draft in your email app. If it did not open, use Copy.','ইমেইল অ্যাপ থেকে পাঠান। না খুললে কপি করুন।')
}

const nav=$('#nav'),all=s=>[...document.querySelectorAll(s)]
function closeDrops(except){
 for(const el of all('.navset button'))if(el!==except){
  el.setAttribute('aria-expanded','false')
  document.getElementById(el.getAttribute('aria-controls')).hidden=true
 }
}
for(const button of all('.navset button')){
 button.onclick=()=>{
  closeDrops(button)
  const panel=document.getElementById(button.getAttribute('aria-controls'))
  button.setAttribute('aria-expanded',panel.hidden)
  panel.hidden=!panel.hidden
 }
}
document.addEventListener('click',e=>{
 if(!e.target.closest('.navset button'))closeDrops()
 if(!e.target.closest('header')||e.target.closest('nav a')){
  nav.classList.remove('open')
  $('#menu').setAttribute('aria-expanded','false')
 }
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrops()})
document.addEventListener('focusin',e=>{if(!nav.contains(e.target))closeDrops()})
$('#theme').title=t('Change color theme','থিম পরিবর্তন')
if($('.hero')){
 const slides=all('.slide')
 let pos=0
 function step(by){
  slides[pos].hidden=true
  pos=(pos+by+slides.length)%slides.length
  slides[pos].hidden=false
  $('.progress b').textContent='0'+(pos+1)
  $('.progress i').style.transform='translateX('+(100*pos)+'%)'
 }
 all('.arrows button').forEach((el,i)=>el.onclick=()=>step(i?1:-1))
 let swipe
 $('.hero').addEventListener('touchstart',e=>{swipe=e.touches[0]},{passive:true})
 $('.hero').addEventListener('touchend',e=>{
  if(!swipe)return
  const dx=e.changedTouches[0].clientX-swipe.clientX,dy=e.changedTouches[0].clientY-swipe.clientY
  if(Math.abs(dx)>60&&Math.abs(dy)<50)step(dx>0?-1:1)
  swipe=null
 },{passive:true})
}
function download(file,str){
 const a=document.createElement('a')
 a.download=file;a.href=URL.createObjectURL(new Blob([str],{type:'text/plain;charset=utf-8'}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
if($('#designer')){
 for(const el of all('.suggest button'))el.onclick=()=>{$('#prompt').value=el.textContent;$('#prompt').focus()}
 $('#designer').onsubmit=e=>{
  e.preventDefault()
  const msg=$('#prompt').value.trim()
  if(!msg)return $('#prompt').focus()
  const q=msg.replace(/[০-৯]/g,c=>'০১২৩৪৫৬৭৮৯'.indexOf(c)).replace(/বিট/g,'bit')
  const target=[['mixer',/mixed.signal|mixer|মিক্সার/i],['adc',/\badc\b|এডিসি/i],['dac',/\bdac\b|ডিএসি/i],['pll',/\bpll\b|পিএলএল/i],['rf',/\brf\b|আরএফ/i],['cmos',/cmos|সিমস/i],['soc',/\bsoc\b|delta[ -]?8|এসওসি/i],['logic',/gds(ii)?|physical design|place and route|\bdft\b|\basic\b/i]].find(([,pattern])=>pattern.test(q))
  if(target){
   const brief=target[0]==='logic'?q.replace(/(with |to |for )?(gds(ii)?|physical design|place and route|\bdft\b|\basic\b)/ig,'').trim():q
   location.href='flow/?mode='+target[0]+'#request='+encodeURIComponent(brief)
  }else location.href='rtl/#request='+encodeURIComponent(msg)
 }
 const hz=$('#hz'),nf=$('#nf'),out=$('#ohm'),send=$('#netlist')
 const query=new URLSearchParams(location.search)
 if(query.has('hz'))hz.value=query.get('hz')
 if(query.has('nf'))nf.value=query.get('nf')
 function calculate(){
  const f=hz.valueAsNumber,c=nf.valueAsNumber*1e-9
  send.disabled=!hz.validity.valid||!nf.validity.valid
  if(send.disabled){
   out.textContent=t('Check the input ranges.','ইনপুটের সীমা দেখুন।')
   $('#response').replaceChildren();return
  }
  const r=1/(2*Math.PI*f*c),fmt=x=>Number(x.toPrecision(5))
  out.textContent='R = 1 / (2π·f·C) ≈ '+fmt(r)+' Ω'
  const gain=x=>-10*Math.log10(1+10**(2*x)),pos=x=>64+(x+2)*99
  let d=''
  for(let i=0;i<=200;i++){
   const x=i/50-2
   d+=(i?'L':'M')+pos(x)+' '+(25-gain(x)*5)
  }
  $('#response').innerHTML='<svg viewBox="0 0 510 290" role="img" aria-label="Gain in decibels versus log frequency. Minus 3.01 dB at '+fmt(f)+' Hz"><g fill="currentColor" font-size="13">'+[0,10,20,30,40].map(n=>'<path stroke="currentColor" opacity=".22" d="M64 '+(25+n*5)+'h396"/><text x="54" text-anchor="end" y="'+(30+n*5)+'">'+(-n)+'</text>').join('')+'<text x="10" y="15">dB</text>'+[-2,0,2].map(x=>'<text text-anchor="middle" x="'+pos(x)+'" y="252">'+fmt(f*10**x)+'</text>').join('')+'<text x="262" text-anchor="middle" y="282">Hz (log)</text><path d="M262 25V225" stroke="currentColor" stroke-dasharray="4 5"/><path stroke="#db911c" stroke-width="3" fill="none" d="'+d+'"/><circle fill="currentColor" cx="262" cy="40.05" r="5"/><text x="278" y="25">−3.01 dB</text></g></svg>'
  send.onclick=()=>download('rc_lowpass.cir',['* Bengal Semi RC low-pass','V1 in 0 DC 0 AC 1','R1 in out '+r.toExponential(10),'C1 out 0 '+c.toExponential(10),'.ac dec 60 '+(f/100)+' '+(f*100),'.print ac vdb(out) vp(out)','.end',''].join('\n'))
 }
 hz.oninput=nf.oninput=calculate;calculate()
}
if($('#projectForm')){
 const form=$('#projectForm'),pick=$('#labpick'),list=$('#entries'),status=$('#saved')
 const key='bs-portfolio-v1'
 let selected='',entries=[],notebook={}
 const fields=['name','goal','method','result','url'],el=n=>form.elements.namedItem(n)
 function read(){return Object.fromEntries(fields.map(n=>[n,el(n).value.trim()]))}
 function open(entry={}){
  form.reset();selected=entry.id||''
  for(const name of fields)el(name).value=String(entry[name]||'')
  status.textContent=''
 }
 try{
  entries=JSON.parse(BS.store.getItem(key))||[]
  notebook=JSON.parse(BS.store.getItem('bs-silicon-v1'))||{}
 }catch{status.textContent=t('Storage unavailable. Download your report.','সংরক্ষণ সম্ভব নয়। রিপোর্ট ডাউনলোড করুন।')}
 if(!Array.isArray(entries))entries=[]
 for(let i=1;i<=16;i++)if(notebook[i]?.edited)pick.add(new Option('Silicon Lab '+i+' · '+new Date(notebook[i].edited).toLocaleDateString(),i))
 if(pick.length===1){pick[0].textContent=t('No experiments saved yet','এখনও পরীক্ষা সংরক্ষণ করা হয়নি');pick.disabled=true}
 pick.onchange=()=>{
  const id=pick.value,row=notebook[id]
  if(!row)return
  open({name:'Silicon Lab '+id,method:t('Silicon Lab input vectors','Silicon Lab ইনপুট')+'\n'+JSON.stringify(row.rows),result:row.notes,url:new URL('lab/#'+id,location.href).href})
  pick.value=id;el('goal').focus()
 }
 function persist(next){
  try{BS.store.setItem(key,JSON.stringify(next));entries=next;render();return true}
  catch{status.textContent=t('Unable to save. Download a copy now.','সেভ হয়নি। কপি ডাউনলোড করুন।');return false}
 }
 function render(){
  list.replaceChildren()
  if(!entries.length){
   const note=document.createElement('p');note.textContent=t('Your first saved report will appear here.','সেভ করা রিপোর্ট এখানে পাবেন।');list.append(note)
  }
  for(const item of entries){
   const row=document.createElement('div'),load=document.createElement('button'),remove=document.createElement('button')
   load.textContent=item.name;load.onclick=()=>{open(item);el('name').focus()}
   remove.textContent=t('Delete','মুছুন')
   remove.onclick=()=>{if(confirm(t('Delete this report?','রিপোর্ট মুছবেন?'))&&persist(entries.filter(a=>a.id!==item.id))&&selected===item.id)open()}
   row.append(load,remove);list.append(row)
  }
 }
 $('#fresh').onclick=()=>{open();el('name').focus()}
 form.onsubmit=e=>{
  e.preventDefault()
  const data=read(),id=selected||String(Date.now())
  if(!data.name||!data.goal){status.textContent=t('Enter a title and a design goal.','নাম ও লক্ষ্য লিখুন।');return}
  if(persist([{...data,id},...entries.filter(a=>a.id!==id)])){
   selected=id;status.textContent=BS.owner?t('Project saved. Check sync in Dashboard.','সেভ হয়েছে। ড্যাশবোর্ডে সিঙ্ক দেখুন।'):t('Project saved in this browser.','ব্রাউজারে সেভ হয়েছে।')
  }
 }
 function report(){
  return fields.map(n=>[el(n).parentNode.firstChild.textContent,el(n).value.trim()]).filter(p=>p[1])
 }
 $('#document').onclick=()=>{
  if(form.reportValidity())download('bengal-semi-project.md',report().map(([h,v],i)=>i?'## '+h+'\n\n'+v:'# '+v).join('\n\n')+'\n')
 }
 $('#print').onclick=()=>{
  if(!form.reportValidity())return
  const paper=$('#paper');paper.replaceChildren()
  for(const [i,[heading,body]] of report().entries()){
   const h=document.createElement(i?'h3':'h1');h.textContent=i?heading:body;paper.append(h)
   if(i){const p=document.createElement('p');p.textContent=body;paper.append(p)}
  }
  document.body.classList.add('printing');window.print()
 }
 window.addEventListener('afterprint',()=>document.body.classList.remove('printing'))
 render()
 const projectId=new URLSearchParams(location.search).get('project')
 if(projectId)open(entries.find(v=>v.id===projectId))
 if(location.hash==='#draft')try{
  const draft=sessionStorage.getItem('bs-design-draft')
  if(draft){open(JSON.parse(draft));document.querySelector('#editor').scrollIntoView()}
 }catch{}
}
})()
;(()=>{
 if(!window.IntersectionObserver||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const io=new IntersectionObserver(entries=>{
  let count=0
  for(const entry of entries){
   if(!entry.isIntersecting)continue
   const target=entry.target
   io.unobserve(target)
   if(target.getBoundingClientRect().top<80||target.contains(document.activeElement))continue
   target.style.setProperty('--lag',Math.min(count++*.064,.255)+'s')
   target.classList.add('in-view')
   target.addEventListener('animationend',()=>target.classList.remove('in-view'),{once:true})
  }
 },{rootMargin:'0px 0px -3% 0px'})
 document.querySelectorAll('.directory a,.story>*,.listing>a,.deck>h2,.grid>article,.band .split>div,.dv-timing,.dv-grid>div,.dv-intro,.update-line').forEach(item=>io.observe(item))
})()
