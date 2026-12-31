/* Bengal Semi — Delta-8 package study. The die traces use the routed DEF
   preview. The substrate, contacts and carrier are illustrative geometry. */
(()=>{
'use strict'
const host=document.querySelector('.slide.wafer, .pg-ai .intro')
if(!host||!window.IntersectionObserver)return
const bn=document.documentElement.lang==='bn',mini=host.classList.contains('intro')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{alpha:false})
if(!g)return
canvas.className='silicon-stage';canvas.setAttribute('aria-hidden','true')
const area=document.createElement('div')
area.className='film-controls'
const control=(key,icon)=>{
 const b=document.createElement('button');b.type='button';b.className=key
 b.innerHTML='<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">'+icon+'</svg><span></span>'
 area.append(b);return b
}
const layerKey=control('layers-key','<path d="M1 6l9-4 9 4-9 4zM1 10l9 4 9-4M1 14l9 4 9-4"/>'),
 playKey=control('play-key','<path d="M7 4v12m6-12v12" stroke-width="3"/>')
const tau=Math.PI*2,sin=Math.sin,cos=Math.cos,clamp=x=>Math.min(1,Math.max(0,x))
let seed=4129
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function texture(size,units,draw){
 const c=document.createElement('canvas');c.width=c.height=size
 const p=c.getContext('2d');p.translate(size/2,size/2);p.scale(size/units,size/units)
 draw(p);return c
}
function gradient(p,x,y,w,h,colors){
 const a=p.createLinearGradient(x,y,w,h);colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a
}
function box(p,x,y,w,h,color){p.fillStyle=color;p.fillRect(x,y,w,h)}
function round(p,x,y,w,h,r,fill,border,line=1){
 p.beginPath();p.roundRect(x,y,w,h,r)
 if(fill){p.fillStyle=fill;p.fill()}
 if(border){p.strokeStyle=border;p.lineWidth=line;p.stroke()}
}
function spot(p,x,y,r,color){
 const v=p.createRadialGradient(x,y,0,x,y,r);v.addColorStop(0,color);v.addColorStop(1,'transparent');box(p,x-r,y-r,2*r,2*r,v)
}
const silver=['#35516c','#97b2c8','#f4faff','#778798','#dce9ef','#466181']
const gold=['#895527','#f8ca7b','#f4e3b2','#bd7e3e','#784826','#e5ad5d']
const traces=[]
const board=texture(2304,2350,p=>{
 box(p,-1175,-1175,2350,2350,'#061224')
 spot(p,290,-380,960,'#204474')
 spot(p,-50,415,540,'#173555')
 for(let i=0;i<5200;i++){
  const x=Math.floor(rnd()*168-84)*14,y=Math.floor(rnd()*168-84)*14
  if(rnd()<.22){
   p.beginPath();p.arc(x,y,3.8,0,tau);p.strokeStyle='#49637c66';p.lineWidth=1.5;p.stroke();p.fillStyle='#020b17';p.fill()
  }else box(p,x,y,10,5,'#213d5c44')
 }
 for(let side=0;side<4;side++){
  p.save();p.rotate(side*tau/4)
  for(let i=-26;i<=26;i++){
   const x=i*8.6,y=243+Math.abs(i)*2.7+Math.sin(i*.22)*9,
     shift=i*10.2,stop=555+Math.floor(rnd()*12)*43
   const pts=[[x,215],[x,y],[x+shift,y+Math.abs(shift)],[x+shift,stop]]
   const path=new Path2D();for(const a of pts)path.lineTo(...a)
   function wire(w,c){p.strokeStyle=c;p.lineWidth=w;p.stroke(path)}
   wire(6,'#010a13');wire(4.5,'#36516b');wire(2.7,i%7===0?'#97633a':'#173a5d')
   const copper=i%7===0||rnd()<.08
   p.beginPath();p.arc(x+shift,stop,5.3,0,tau);p.fillStyle=copper?'#dc9c55':'#5a809f';p.fill()
   p.beginPath();p.arc(x+shift,stop,2.4,0,tau);p.fillStyle='#031127';p.fill()
   if(rnd()<.52)traces.push({path,side,copper,offset:rnd()*880,speed:82+rnd()*46})
  }
  for(let i=0;i<78;i++){
   const x=sin(i*4.6)*(295+rnd()*394),y=340+rnd()*422,w=i%5?8:20
   round(p,x-4,y-8,w+8,28,2,'#03091399')
   box(p,x,y-4,w,20,gradient(p,x,y,x+w,y+13,silver))
   box(p,x,y,w,12,i%3?'#1a283a':'#583f2c')
  }
  p.restore()
 }
 for(let i=0;i<24000;i++)box(p,rnd()*1920-960,rnd()*1920-960,1.4,1.4,'#a4d5fb13')
})
const substrate=texture(916,448,p=>{
 box(p,-224,-224,448,448,gradient(p,-196,-200,192,185,['#173e58','#08182a','#214755','#102338','#121e30']))
 for(let j=0;j<4;j++){
  p.rotate(tau/4)
  for(let i=-24;i<=24;i++){
   const x=i*8.5
   box(p,x-1,151,1.2,65,'#527c8b')
   box(p,x+2,166,1.2,43,'#a98950')
   box(p,x-2.7,208,5.6,10,gradient(p,x,208,x+3,218,gold))
   box(p,x-1.6,196,3,4,'#bb924f')
   if(i%3===0)box(p,x-5,183,9,4,'#ced4c6')
  }
 }
})
let die
function drawDie(map){
 die=texture(900,248,p=>{
  box(p,-124,-124,248,248,'#05142b')
  // Quads are the physical rectangles in the routed design.
  if(map){
   const data=new DataView(map),ink=['#6787a4','#ffa94b','#a3dfc5','#6a99d8','#99e1c4','#d4ab69','#f1cb85']
   for(let i=0;i+9<=data.byteLength;i+=9){
    const l=data.getUint8(i),v=j=>data.getUint16(i+j,true)*.01
    box(p,v(1)-124,124-v(7),Math.max(.35,v(5)-v(1)),Math.max(.35,v(7)-v(3)),ink[l])
   }
  }
  for(let i=0;i<4;i++){p.rotate(tau/4)
   for(let j=-17;j<=17;j++)box(p,j*6.4-1.6,114,3.2,6,'#e5c181')
  }
  round(p,-123,-123,246,246,2,null,'#f8e1ae',1.8)
 })
}
drawDie()
fetch('flow/delta8.bin?rev=b').then(r=>r.ok?r.arrayBuffer():null).then(m=>{if(m){drawDie(m);render()}}).catch(()=>{})
const cap=texture(920,338,p=>{
 const metal=gradient(p,-180,-203,164,166,['#193047','#435466','#273848','#132031','#233548','#0c1929'])
 box(p,-169,-169,338,338,metal)
 for(let i=0;i<18000;i++)box(p,338*rnd()-169,338*rnd()-169,1+rnd()*8,.27,rnd()>.5?'#b4d3e321':'#02091429')
 round(p,-161,-161,322,322,9,null,'#9dacb969',.8)
 p.fillStyle='#d9e3e9';p.textAlign='center'
 p.font='700 27px InterBS,Arial';p.fillText('BENGAL SEMI',0,-2)
 p.font='16px monospace';p.fillStyle='#c2d0db';p.fillText('D E L T A   /   8',0,30)
 p.fillStyle='#e6ac59';p.beginPath();p.moveTo(-143,-127);p.lineTo(-143,-143);p.lineTo(-127,-143);p.fill()
 for(let i=0;i<13;i++)for(let j=0;j<13;j++)if(rnd()>.4)box(p,-138+i*1.95,114+j*1.95,1.65,1.65,'#bac9d0')
 p.textAlign='right';p.font='10px monospace';p.fillStyle='#adbcc8';p.fillText('BS   /   D8   REV B',137,135)
})
const brand=document.querySelector('header .logo img')
function stamp(){
 if(!brand.naturalWidth)return
 const p=cap.getContext('2d')
 p.save();p.globalCompositeOperation='screen';p.filter='contrast(1.25) saturate(.8)';p.drawImage(brand,-36,-109,72,65);p.restore()
 if(visible)render()
}
let time=0,last=0,frame=0,visible=false,playing=!reduce.matches&&!navigator.connection?.saveData,
 open=null,amount=0,px=0,py=0,mx=0,my=0,shown=false
const metalRim=['#6c7d91','#f1f8fa','#566875','#bdcad2','#5a6876','#c9dded']
function render(){
 const w=canvas.width,h=canvas.height
 if(!w||!h)return
 const compact=host.clientWidth<=750, f=amount,
 turn=-.5+.179*sin(time*.27)+px*.085,
 pitch=.68+.09*sin(.32*time+.65)-f*.16+py*.055,
 a=cos(turn),b=sin(turn),z=Math.sqrt(1-pitch*pitch),
 s=(compact?Math.min(h/576,w/648):Math.min(h/(mini?548:627),w/(host.clientWidth<980?1320:1175)))*(1+.051*cos(time*.57)-.095*f),
 cx=w*(compact?.52:mini?.763:host.clientWidth<980?.78:.747)-px*10*s,cy=h*(compact?.566:mini?.548:.525)+s*(f*42+py*7)
 const project=(x,y,k)=>[cx+s*(x*a-y*b),cy+s*((x*b+y*a)*pitch-k*z)]
 const plane=k=>g.setTransform(s*a,s*pitch*b,-s*b,s*pitch*a,cx,cy-s*k*z)
 const identity=()=>g.setTransform(1,0,0,1,0,0)
 identity();box(g,0,0,w,h,'#040f20')
 plane(0);g.drawImage(board,-1175,-1175,2350,2350)
 g.globalCompositeOperation='lighter'
 for(let i=0;i<4;i++){
  plane(0);g.rotate(i*tau/4);g.setLineDash([58,850])
  for(const t of traces){
   if(t.side!==i)continue
   g.lineDashOffset=-((t.offset+time*t.speed)%908)
   g.lineWidth=8;g.strokeStyle=t.copper?'#8f561629':'#167eff28';g.stroke(t.path)
   g.lineWidth=2;g.strokeStyle=t.copper?'#e08a42bf':'#368fe6aa';g.stroke(t.path)
  }
 }
 g.setLineDash([]);g.globalCompositeOperation='source-over';plane(0)
 for(let j=0;j<16;j++)round(g,-260-j*3,-235-j*3,500+j*6,508+j*6,22+j*2,'#00051021')
 function prism(x,y,sx,sy,base,height,fill,edge,side){
  const k=base+height
  const p1=project(x,y,base),p2=project(x,y+sy,base),p3=project(x+sx,y+sy,base)
  identity()
  for(const [u,v,dark] of [[p1,p2,1],[p2,p3,0]]){
   g.beginPath();g.moveTo(...u);g.lineTo(...v);g.lineTo(v[0],v[1]-height*z*s-.55);g.lineTo(u[0],u[1]-height*z*s-.55);g.closePath()
   g.fillStyle=side;g.fill()
   if(dark){g.fillStyle='#00122380';g.fill()}
  }
  plane(k);box(g,x,y,sx,sy,fill)
  if(edge){g.strokeStyle=edge;g.lineWidth=.85;g.strokeRect(x,y,sx,sy)}
 }
 function slab(d,base,h,fill,edge,side,tex){
  prism(-d/2,-d/2,d,d,base,h,fill,edge,side)
  if(tex)g.drawImage(tex,-d/2,-d/2,d,d)
 }
 function band(z,colors,off=0){plane(z);return gradient(g,-180+off,-85,180+off,85,colors)}
 const rails=band(0,silver)
 // Banks of ceramic passives around the footprint.
 for(let j=0;j<4;j++)for(let i=-5;i<=5;i++){
  if((i+j)%4===1)continue
  const x=j<2?i*48:(j===2?287:-287),y=j>=2?i*48:(j===0?288:-288)
  const sx=j<2?26:14,sy=j<2?14:26
  plane(0);round(g,x-4,y+1,sx+6,sy+7,2,'#000615a8')
  prism(x,y,sx,sy,0,9,rails,null,'#45526a')
  plane(9);box(g,x+(j<2?5:0),y+(j<2?0:5),j<2?16:sx,j<2?sy:16,(j+i)%2?'#172434':'#654f3e')
 }
 slab(473,0,7,'#182c41','#587893','#060a13')
 slab(458,7,5,band(12,gold),'#7a5930','#ab7346')
 slab(452,12,10,'#0c1826','#869db2','#08101f',substrate)
 const rise=46*f
 // Solder contacts stay with the carrier as the package opens.
 for(let j=0;j<4;j++){
  plane(23);g.rotate(j*tau/4)
  for(let i=-19;i<=19;i++){
   const x=i*9.5
   box(g,x-2.6,179,5.2,11,'#17283d')
   box(g,x-2.6,176,5.2,10,gradient(g,x,176,x,186,gold))
  }
 }
 slab(370,23+rise,10,'#131e2c','#a9b5b9','#394454')
 slab(358,33+rise,4,band(37+rise,gold),'#f2cd88','#7f532a')
 slab(352,37+rise,5,'#0a1a2e','#5c6e7c','#2b3240')
 if(f>.015){
  plane(42+rise)
  round(g,-146,-146,292,292,6,'#0e2230','#607786',1)
  for(let i=0;i<4;i++){
   g.rotate(tau/4)
   for(let j=-17;j<=17;j++){
    const x=j*7.4
    box(g,x-1,87,1.2,70,'#487187')
    box(g,x+1,116,1,44,'#987449')
    box(g,x-2,149,4.2,8,gradient(g,x,149,x+4,157,gold))
   }
  }
  for(let j=0;j<8;j++)round(g,-129-j*2,-126-j*2,256+j*4,256+j*4,6+j,'#01061429')
 }
 const dz=42+rise+66*f
 slab(254,dz,9,'#0a1b29','#c4b269','#28485d')
 slab(248,dz+9,3,'#173a54','#9baab0','#a0b7bc',die)
 for(let j=0;j<4;j++){
  plane(dz+12);g.rotate(j*tau/4)
  for(let i=-17;i<=17;i++){
   const x=i*6.4;box(g,x-1.2,115,2.4,4,'#ffe9b5')
  }
 }
 function sheen(d,k,x){
  plane(k);g.globalCompositeOperation='screen'
  box(g,-d/2,-d/2,d,d,gradient(g,x-118,-60,x+118,60,['#276ed211','#fff0','#77d2ff20','#a6f1ff45','#ffce871c','#fff0','#8074a709']))
  g.globalCompositeOperation='source-over'
 }
 sheen(247,dz+12,200*sin(time*.72))
 // Lid follows its own axis. At full extension leave the die clearly visible.
 const lift=clamp(f*1.35),lid=56+rise+188*lift
 g.save();g.globalAlpha=1-clamp((f-.28)*1.6)
 if(g.globalAlpha>.005){
  slab(344,lid,16,band(lid+16,metalRim),'#e1e9ee','#47596b')
  slab(341,lid+16,4,'#1b2d42','#a2b3be','#acc2d1',cap)
  sheen(338,lid+20,248*sin(time*.55-.8))
 }
 g.restore()
 identity();g.globalCompositeOperation='screen'
 spot(g,cx+s*205,cy-s*193,s*310,'#4e9bec41')
 spot(g,cx-s*217,cy+s*67,s*154,'#f9953920')
 g.globalCompositeOperation='source-over'
}

function labels(){
 playKey.setAttribute('aria-label',playing?(bn?'অ্যানিমেশন থামান':'Pause animation'):(bn?'অ্যানিমেশন চালান':'Play animation'))
 playKey.querySelector('path').setAttribute('d',playing?'M7 4v12m6-12v12':'M6 4l9 6-9 6Z')
 const expanded=open??(amount>=.5)
 layerKey.querySelector('span').textContent=expanded?(bn?'জোড়া দিন':'Assemble'):(bn?'স্তর দেখুন':'View layers')
 layerKey.setAttribute('aria-pressed',String(expanded))
}
function tick(now){
 frame=0;if(!visible||document.hidden)return
 if(now-last<32){queue();return}
 const dt=Math.min(.08,(now-last)/1000);last=now
 if(playing)time+=dt
 const target=open===null?(playing?clamp((.02-cos(time*.51))*3.2-1.6):amount):+open
 const delta=target-amount,wasOpen=amount>=.5
 amount+=delta*(1-Math.exp(-dt*4.8))
 if(open===null&&wasOpen!==(amount>=.5))labels()
 px+=(mx-px)*.065;py+=(my-py)*.065
 render()
 if(playing||Math.abs(delta)>.001)queue()
}
function queue(){if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(tick)}
function clear(){cancelAnimationFrame(frame);frame=0;last=0}
function resize(){
 if(!canvas.clientWidth)return
 const dpr=Math.min(1.7,devicePixelRatio||1,1970/canvas.clientWidth)
 canvas.width=Math.round(canvas.clientWidth*dpr);canvas.height=Math.round(canvas.clientHeight*dpr)
 render()
}
playKey.onclick=()=>{
 playing=!playing
 if(playing){open=null;queue()}else clear()
 labels()
}
layerKey.onclick=()=>{
 open=open===null?amount<.5:!open
 if(reduce.matches){amount=+open;render()}else queue()
 labels()
}
host.addEventListener('pointermove',ev=>{
 if(ev.pointerType!=='mouse'||!playing||reduce.matches)return
 const r=host.getBoundingClientRect();mx=(ev.clientX-r.left)/r.width-.5;my=(ev.clientY-r.top)/r.height-.5
})
host.addEventListener('pointerleave',()=>{mx=my=0})
document.addEventListener('visibilitychange',()=>document.hidden?clear():queue())
reduce.addEventListener('change',()=>{if(reduce.matches){playing=false;clear();labels()}})
if(brand?.complete)stamp()
else brand?.addEventListener('load',stamp,{once:true})
host.append(canvas,area)
labels();resize();host.classList.add('has-film')
new ResizeObserver(resize).observe(host)
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;visible?queue():clear()}).observe(host)
})()
