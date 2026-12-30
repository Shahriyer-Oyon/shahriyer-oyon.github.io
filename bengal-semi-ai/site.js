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
})()
