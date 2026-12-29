// Reader for the specific GDSII record subset emitted by the bundled FreePDK45 flow.
// Database units are 0.5 nm. Ignore text and properties. Reject unknown transforms.
function geometry(bytes,top) {
 const b=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),cells=new Map(),layers=new Map(),dec=new TextDecoder();
 let cell,o;
 for(let i=0;i<bytes.length;){
  const n=b.getUint16(i),type=b.getUint8(i+2),p=i+4,end=i+n;
  if(n<4||end>bytes.length)throw Error('Incomplete GDS');
  const str=()=>dec.decode(bytes.subarray(p,end)).replace(/\0/g,'');
  switch(type){
   case 6: cells.set(str(),cell=[]);break;
   case 8:case 9:case 10:case 12:o={type,flip:1,cap:0,start:0,end:0};break;
   case 11:case 28:throw Error('Unsupported transform');
   case 13:o.l=b.getUint16(p);break;
   case 15:o.w=Math.abs(b.getInt32(p));break;
   case 16:o.xy=[];for(let j=p;j<end;j+=4)o.xy.push(b.getInt32(j));break;
   case 17:if(o.type!==12)cell.push(o);break;
   case 18:o.name=str();break;
   case 26:if(b.getUint16(p)&32768)o.flip=-1;break;
   case 33:o.cap=b.getUint16(p);break;
   case 48:o.start=b.getInt32(p);break;
   case 49:o.end=b.getInt32(p);break;
  }i=end;
 }
 function flatten(name,x,y,flip){
  for(const s of cells.get(name)){
   const a=s.xy,l=s.l;
   if(s.type===10){flatten(s.name,x+a[0],y+flip*a[1],s.flip*flip);continue}
   if(![1,9,10].includes(l)&&(l<11||l>29))continue;
   if(!layers.has(l))layers.set(l,{polys:new Path2D(),wires:new Map()});
   let {polys,wires}=layers.get(l),path=polys;
   if(s.type===9){
    const key=s.w+'-'+s.cap;
    if(!wires.has(key))wires.set(key,{path:new Path2D(),width:s.w,cap:s.cap===2?'square':'butt'});
    path=wires.get(key).path
   }
   for(let j=0;j<a.length;j+=2){
    let u=a[j],v=a[j+1];
    if(s.cap===4&&(j===0||j===a.length-2)){
     let k=j===0?j+2:j-2,e=j===0?s.start:s.end;
     u+=Math.sign(u-a[k])*e;v+=Math.sign(v-a[k+1])*e
    }
    if(!j)path.moveTo(x+u,y+flip*v);else path.lineTo(x+u,y+flip*v)
   }
   if(s.type===8)path.closePath()
  }
 }
 flatten(top,0,0,1);return [...layers.entries()].sort((a,b)=>a[0]-b[0])
}
function viewer(canvas){
 let ctx=canvas.getContext('2d'),layers=[],side=1,zoom=1,x=0,y=0,drag;
 const palette={1:'#265979',9:'#aa87f7',10:'#fafad3',11:'#4f92ff',13:'#3ce7dc',15:'#ffbe5e',17:'#aa8aff',19:'#ffad58',21:'#45dfcf',23:'#ff9089'};
 function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight,r=window.devicePixelRatio||1;
  canvas.width=w*r;canvas.height=h*r;
  const scale=Math.min(w-32,h-38)*zoom/side;
  ctx.setTransform(scale*r,0,0,-scale*r,(w/2+x)*r,(h/2+y)*r);ctx.translate(-side/2,-side/2);
  ctx.strokeStyle='#6886a7';ctx.lineWidth=1/scale;ctx.strokeRect(0,0,side,side);
  for(const [l,obj] of layers){
   if(!document.getElementById(l<=10?'base':l<17?'low':'high').checked)continue;
   ctx.fillStyle=ctx.strokeStyle=palette[l]||'#fff5e0';ctx.globalAlpha=[17,23].includes(l)?.54:.9;
   ctx.fill(obj.polys);
   for(const g of obj.wires.values()){ctx.lineWidth=g.width;ctx.lineCap=g.cap;ctx.lineJoin='miter';ctx.stroke(g.path)}
  }
  document.getElementById('zoom').textContent=Math.round(zoom*100)+'%';
 }
 function reset(){zoom=1;x=y=0;draw()}
 function scaleBy(f){let k=Math.max(1,Math.min(16,zoom*f));x*=k/zoom;y*=k/zoom;zoom=k;if(k===1)reset();else draw()}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX-x,e.clientY-y]};
 canvas.onpointermove=e=>{if(drag){x=e.clientX-drag[0];y=e.clientY-drag[1];draw()}};
 canvas.onlostpointercapture=()=>drag=null;
 canvas.ondblclick=reset;
 new ResizeObserver(draw).observe(canvas);
 for(let id of ['low','high','base'])document.getElementById(id).onchange=draw;
 document.getElementById('plus').onclick=()=>scaleBy(1.5);
 document.getElementById('minus').onclick=()=>scaleBy(1/1.5);
 document.getElementById('fit').onclick=reset;
 return (gds,d)=>{layers=gds?geometry(gds,'bengal_'+d.id):[];side=d.side*2000;reset()}
}
