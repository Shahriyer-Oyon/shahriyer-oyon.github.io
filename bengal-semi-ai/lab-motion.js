/* Original silicon wafer study and interactive half-adder. */
(()=>{
'use strict'
const $=s=>document.querySelector(s),bn=document.documentElement.lang==='bn',t=(en,be)=>bn?be:en
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const btn=(container,onChange)=>{
 const button=document.createElement('button')
 button.className='motion-switch';button.type='button';container.append(button)
 let running=!reduce.matches&&!navigator.connection?.saveData
 function apply(){
  button.setAttribute('aria-label',running?t('Pause motion','থামান'):t('Play motion','চালান'))
  button.innerHTML='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="'+(running?'M3 2h3v12H3zm7 0h3v12h-3z':'M4 2v12l10-6z')+'"/></svg>'
  onChange(running)
 }
 button.onclick=()=>{running=!running;apply()}
 reduce.addEventListener('change',()=>{if(reduce.matches){running=false;apply()}})
 apply()
 return ()=>{running=false;apply()}
}
const half=$('.half')
if(half){
 let a=1,b=0,timer=0,play=false,visible=false
 const chip=(name,y,shape)=>`<g transform="translate(255 ${y})">
  <rect x="-7" y="-6" width="160" height="116" rx="14" fill="#020b1a" stroke="#1b3749" stroke-width="2"/>
  ${Array.from({length:7},(_,i)=>`<path stroke="url(#pin)" stroke-width="8" d="M-11 ${10+i*14}h170"/>`).join('')}
  <rect y="6" width="148" height="102" fill="#182632" stroke="#54718a" rx="7"/>
  <rect width="148" height="102" fill="url(#case)" stroke="#82a2b9" rx="7"/>
  <rect x="6" y="6" width="136" height="90" fill="none" stroke="#68809066" rx="4"/>
  <circle cx="15" cy="15" r="3" fill="#d9b677"/>
  <path d="${shape}" stroke="#f1fafb" stroke-width="3" fill="none" stroke-linejoin="round"/>
  <text x="74" y="86" fill="#e2ecf6" letter-spacing="3">${name}</text>
 </g>`
 const traces=['M105 88H183V117H244 M183 117V259H244','M105 293H145V173H172Q183 153 194 173H244 M145 293V315H244','M414 145H476V88H552','M414 287H507V293H552']
 const trace=(d,i)=>`<g id="wire${i}" class="signal-line"><path d="${d}" stroke="#031327" stroke-width="12"/><path d="${d}" stroke="#597386" stroke-width="5"/><path d="${d}" stroke="currentColor" stroke-width="3"/><path class="spark" d="${d}" stroke="#fff" stroke-width="4" stroke-dasharray="14 125"/></g>`
 const gate=`<svg viewBox="0 0 655 395" aria-hidden="true" class="sil-circuit"><defs>
 <linearGradient id="pin" x1="-11" x2="159" gradientUnits="userSpaceOnUse"><stop stop-color="#ffdea1"/><stop offset=".08" stop-color="#9f6941"/><stop offset=".9" stop-color="#8f653e"/><stop offset="1" stop-color="#f6df9e"/></linearGradient>
 <linearGradient x2=".8" y2="1" id="case"><stop stop-color="#506a86"/><stop offset=".42" stop-color="#253c56"/><stop offset=".93" stop-color="#122235"/></linearGradient>
 <pattern id="grid" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".95" fill="#7ea7c576"/></pattern></defs>
 <rect width="655" height="395" fill="url(#grid)"/>
 <g stroke="#44789955" stroke-width="1.4" fill="none">${Array.from({length:9},(_,i)=>`<path transform="translate(${-i*6} ${-i*6})" d="M280 83V74L236 30H55M396 83V60L442 14h206M0 224h36l30-30v-20"/><path transform="translate(${i*6} ${i*6})" d="M282 349v15l-30 30H0m394-51v10l30 30h241M655 205h-72l-28 28v13"/>`).join('')}</g>
 <g fill="none" stroke-linejoin="round" stroke-linecap="round">${traces.map(trace).join('')}</g>
 <circle class="hub" cx="183" cy="117" r="6"/><circle class="hub" cx="145" cy="293" r="6"/>
 ${chip('XOR',93,'M50 19Q68 39 50 59Q83 59 100 39Q83 19 50 19 M42 19Q60 39 42 59 M26 27H47M26 51H47M100 39H121')}
 ${chip('AND',235,'M49 19H79A20 20 0 0 1 79 59H49Z M26 27H49M26 51H49M99 39H121')}
 </svg>`
 half.innerHTML=`<div class="half-top"><span>01 &nbsp; / &nbsp; ${t('HALF ADDER','হাফ অ্যাডার')}</span><span id="sumText"></span></div>
 <div class="half-map">${gate}${['A','B',t('Sum','যোগফল'),t('Carry','ক্যারি')].map((s,i)=>`<div class="half-pad pad${i}"><strong>${s}</strong>${i<2?`<button type="button" aria-label="${t('Toggle input','ইনপুট বদলান')} ${s}"></button>`:'<output></output>'}</div>`).join('')}</div>
 <div class="explain"><div><b>${t('Select A or B to change a bit.','বিট বদলাতে A বা B চাপুন।')}</b> <span id="reason"></span></div></div>`
 const pads=Array.from(half.querySelectorAll('.half-pad'))
 function draw(){
  const v=[a,b,a^b,a&b]
  pads.forEach((pad,i)=>{
   const dot=pad.lastElementChild
   dot.textContent=v[i];pad.classList.toggle('on',!!v[i])
   if(i<2)dot.setAttribute('aria-pressed',String(!!v[i]))
   $('#wire'+i).classList.toggle('on',!!v[i])
   if(i<2)half.querySelectorAll('.hub')[i].classList.toggle('on',!!v[i])
  })
  $('#sumText').textContent=a+' + '+b+' = '+(a&b)+(a^b)+'₂'
  $('#reason').textContent=[t('Both inputs are low, so both outputs are 0.','দুটি ইনপুটই ০, তাই দুটি আউটপুটও ০।'),t('One input is high. XOR gives a sum of 1.','একটি ইনপুট ১ হলে XOR গেটের যোগফল হয় ১।'),t('Two ones make binary 10. AND sends a carry to the next bit.','দুটি ১ যোগ করলে বাইনারিতে ১০ হয়। AND পরের বিটে ক্যারি পাঠায়।')][a+b]
 }
 function run(){
  clearInterval(timer);half.classList.toggle('playing',visible&&play)
  if(visible&&play)timer=setInterval(()=>{let n=((a*2+b)+1)%4;a=n>>1;b=n%2;draw()},4200)
 }
 const stop=btn(half.querySelector('.explain'),v=>{play=v;run()})
 pads[0].lastElementChild.onclick=()=>{stop();a^=1;draw()}
 pads[1].lastElementChild.onclick=()=>{stop();b^=1;draw()}
 draw()
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;run()},{threshold:.1}).observe(half)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInterval(timer);else run()})
}
const host=$('.intro.bench,.slide.bench')
if(!host)return
const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{alpha:false})
if(!g)return
canvas.className='fab-field';canvas.setAttribute('aria-hidden','true');host.prepend(canvas)
const tau=2*Math.PI,{cos,sin}=Math
let seed=645
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function grad(c,x,y,u,v,arr){
 const f=c.createLinearGradient(x,y,u,v);arr.forEach((clr,i)=>f.addColorStop(i/(arr.length-1),clr));return f
}
const box=(c,x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)}
function disc(c,x,y,r,fill,line,w=1){
 c.beginPath();c.arc(x,y,r,0,tau)
 if(fill){c.fillStyle=fill;c.fill()}
 if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke()}
}
function light(c,x,y,r,color){
 const gr=c.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,color);gr.addColorStop(1,'#0b214000')
 box(c,x-r,y-r,2*r,2*r,gr)
}
const metallic=['#253b52','#6194b7','#fff6cd','#4d6e8d','#1b2b47','#a1b2c8','#f9f7de','#7b94b7','#234a72']
const bronze=['#59371f','#fac574','#fff0ad','#b27343','#7a4125','#ffdf96']
const wafer=document.createElement('canvas'),w=wafer.getContext('2d')
wafer.width=wafer.height=1920;w.translate(960,960);w.scale(3.125,3.125)
disc(w,0,0,300,'#07293e');w.clip()
const hues=[205,211,216,225,230,224,210,187,190,202,210,232,248,255,262]
for(let j=-13;j<=13;j++)for(let i=-13;i<=13;i++){
 const x=i*24-12,y=j*24-12,hue=hues[Math.floor((i+j+36)/5.5)]||221
 if(x*x+y*y>106000)continue
 box(w,x,y,23.7,23.7,'#849cc3');box(w,x+.45,y+.45,22.95,22.95,'hsl('+hue+',65%,'+(14+rng()*12)+'%)')
 for(let m=0;m<3;m++)for(let n=0;n<3;n++){
  const u=x+1.6+m*7.1,v=y+1.6+n*7.1
  box(w,u,v,6.65,6.65,'hsla('+(hue+rng()*22)+',51%,'+(15+rng()*18)+'%,.9)')
  for(let l=0;l<5;l++)box(w,u+.6,v+.35+l*1.14,4.9,.45,l%2?'#b8e4ed66':'#051e3f88')
  if(n!==2)box(w,u+6,v,.34,6,rng()<.23?'#e7b063aa':'#39e1e577')
 }
 box(w,x+11,y+2,.34,19,'#9ccced');box(w,x+.4,y+17,21,.29,'#fad789')
}
w.globalCompositeOperation='screen'
box(w,-310,-310,620,620,grad(w,-256,-84,247,90,['#3255b642','#0ce4ff5f','#1f7de418','#68449438','#cf826f66','#fcbd486c','#a8fcea77','#216fc532','#35329c25','#c76bab44','#2269bf41']))
w.globalCompositeOperation='source-over'
let running=false,live=false,time=0,handle=0,last=0,mx=0,target=0
function draw(){
 const W=canvas.width,H=canvas.height
 if(!W||!H)return
 const compact=host.clientWidth<=750,scale=Math.min(W/(compact?755:1500),H/575),cx=W*(compact?.51:.767),cy=H*(compact?.66:.65)
 const turn=-.53+.15*sin(time*.27)+mx*.09,tilt=.485+.038*sin(time*.41),co=cos(turn),si=sin(turn)
 function frame(z=0,flat=false){g.setTransform(scale,0,0,scale,cx,cy-z*scale);if(!flat){g.scale(1,tilt);g.rotate(turn)}}
 frame(0,true);box(g,-cx/scale,-cy/scale,W/scale,H/scale,'#040f20')
 light(g,0,-135,525,'#195493');light(g,180,-70,240,'#0c5977')
 for(let n=0;n<155;n++)box(g,(n*149)%970-510,(n*211)%535-312,1.3,1.3,'#9ad4f477')
 frame()
 for(let n=0;n<4;n++){
  g.rotate(tau/4)
  for(let k=0;k<16;k++){
   let x=k*13-92,y=360+k*6
   g.beginPath();g.moveTo(x,290);g.lineTo(x,y);g.lineTo(x+95,y+95);g.lineTo(x+95,912)
   g.strokeStyle=k%6?'#88c4ff30':'#f3aa6450';g.lineWidth=.85;g.stroke()
   disc(g,x,y,2,'#73bcda88')
  }
 }
 for(const r of [328,342,385,429])disc(g,0,0,r,null,'#8bd2fb50',.9)
 for(let i=0;i<180;i++){g.rotate(tau/180);box(g,-1,341,1.6,i%5?7:16,i%5?'#abbfe665':'#ffce87bf')}
 frame(-20)
 disc(g,0,0,305,'#020a19',null)
 for(let z=-12;z<=0;z+=2){
  frame(z);g.rotate(-turn)
  disc(g,0,0,301,grad(g,-307,0,307,0,z%4?metallic:['#17334d','#b3def4','#203456','#c7ddea','#122349']))
 }
 frame();g.drawImage(wafer,-307.2,-307.2,614.4,614.4)
 g.save();disc(g,0,0,298);g.clip();g.globalCompositeOperation='screen'
 const pos=sin(time*.61-.39)*355
 box(g,-301,-301,602,602,grad(g,pos-150,-40,pos+150,40,['#2067be00','#235bc12a','#51c0ef71','#ffebcb70','#1d99f55d','#1365bc18','#2a477700']))
 g.restore()
 disc(g,0,0,298,null,'#eefaff',1.8)
 disc(g,0,0,293,null,'#97d8fa99',1.5)
 disc(g,0,299,5,'#0d1b32','#e2f1ff',1)
 const lift=sin(time*.7)*9+cos(time*.4)*3
 const point=(x,y,z)=>[x*co-y*si,(x*si+y*co)*tilt-z]
 function base(z,r,h,clrs){
  frame(0,true)
  const corners=[[-r,-r],[-r,r],[r,r]]
  for(let n=0;n<2;n++){
   const a=corners[n],b=corners[n+1]
   g.beginPath();g.moveTo(...point(...a,z));g.lineTo(...point(...b,z));g.lineTo(...point(...b,z-h));g.lineTo(...point(...a,z-h));g.closePath()
   g.fillStyle=grad(g,-190,20,190,144,clrs);g.fill()
   if(n===0){g.fillStyle='#061d3299';g.fill()}
  }
  frame(z);box(g,-r,-r,r*2,r*2,'#092039')
  g.strokeStyle='#c7ebfe';g.lineWidth=1.6;g.strokeRect(-r,-r,r*2,r*2)
 }
 frame()
 for(let i=0;i<14;i++)box(g,-127-i*2,-120-i*2,260+i*4,260+i*4,'#010b2221')
 for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2){
  frame(0,true);const p=point(i*126,j*126,0)
  box(g,p[0],p[1]-201+lift,.9,200-lift,'#bddeff70')
 }
 for(let z=0;z<3;z++){
  const rise=40+z*(72+lift),r=128-z*6
  base(rise,r,11,z===1?bronze:metallic)
  for(let side=0;side<4;side++){
   g.rotate(tau/4)
   for(let j=-11;j<=11;j++){
    const x=j*9
    box(g,x-2.5,r-12,5,8,grad(g,x-2,r-9,x+2,r-4,bronze))
    g.beginPath();g.moveTo(x,r-14);g.lineTo(x,r-21);g.lineTo(x*.62,r-21-Math.abs(x)*.38);g.lineTo(x*.62,23)
    g.lineWidth=j%4?1:1.75;g.strokeStyle=z===1?'#e9b46b':j%5?'#517c9f':'#65d9ee';g.stroke()
   }
  }
  if(z===2){
   const shine=grad(g,-82,-70,50,62,['#254774','#55b2cd','#e8be80','#51aece','#405589'])
   box(g,-89,-89,178,178,shine)
   for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
    box(g,i*25-12,j*25-12,24,24,'#0c223d')
    for(let k=0;k<8;k++)box(g,i*25-10,j*25-10+2.7*k,20,1.25,shine)
   }
   box(g,-56,-56,112,112,'#071936');box(g,-54,-54,108,108,shine);box(g,-53,-53,106,106,'#0f2945')
   g.fillStyle='#f9d99d';g.textAlign='center';g.font='bold 33px monospace';g.fillText('RTL',0,10)
   light(g,-95+146*sin(time*.57),-45,142,'#7bd6fc77')
  }
 }
 frame(0,true)
 g.globalCompositeOperation='screen';light(g,183,84,135,'#ffd98966');light(g,-235,-60,172,'#37b6f7a8')
 g.globalCompositeOperation='source-over'
}
function tick(now){
 handle=0
 if(!live||!running||document.hidden)return
 if(now-last>32){time+=Math.min(.07,(now-last)/1000);last=now;mx+=(target-mx)*.055;draw()}
 queue()
}
function queue(){if(live&&running&&!handle)handle=requestAnimationFrame(tick)}
function size(){
 const v=Math.min(1.7,devicePixelRatio||1,2100/(canvas.clientWidth||1))
 canvas.width=Math.round(canvas.clientWidth*v);canvas.height=Math.round(canvas.clientHeight*v);draw()
}
host.classList.add('wafer-class')
btn(host,v=>{running=v;queue()})
new ResizeObserver(size).observe(canvas)
new IntersectionObserver(([e])=>{live=e.isIntersecting;queue()}).observe(host)
host.addEventListener('pointermove',e=>{target=e.clientX/host.clientWidth-.5})
document.addEventListener('visibilitychange',queue)
size()
})()
