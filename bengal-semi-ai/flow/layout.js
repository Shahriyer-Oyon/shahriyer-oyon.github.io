// Bengal Semi | Single-row SKY130 HD mapper. All coordinates in nm.
// Pin access points within LI1 rectangles in the corresponding HD LEFs.
const Layout=(()=>{
const cells={
 AND:['and2',2300,[310,1200],[1150,1200],[2040,1200]],
 OR:['or2',2300,[1140,1100],[315,1100],[2010,1200]],
 XOR:['xor2',3220,[1170,1175],[540,1180],[2970,1780]],
 NOT:['inv',1380,[420,1200],[940,1180]],
 BUF:['buf',1380,[320,1180],[1140,1800]],
 CONST:['conb',1380,[345,1200],[1035,1200]]
};
function route(d){
 const refs=[],nets=new Map(),ports=[],wires=[],vias=[];
 let width=0,extra=d.nodes.length;
 function net(id){if(!nets.has(id))nets.set(id,{id,pins:[],len:0});return nets.get(id)}
 function place(op,ids){
  const [name,w,...points]=cells[op],x=width;
  refs.push({x,w,name,ids,op});width+=w;
  ids.forEach((id,i)=>{if(id!=null)net(id).pins.push([x+points[i][0],points[i][1]])});
 }
 const used=new Set([...d.gates.flatMap(id=>d.nodes[id].args),...d.outs.flat()]);
 if(used.has(0)||used.has(1))place('CONST',[used.has(1)?1:null,used.has(0)?0:null]);
 // Depth-first cone order keeps neighboring carry stages close.
 const done=new Set();
 function visit(id){
  const n=d.nodes[id]; if(!n.args.length||done.has(id))return;
  done.add(id);n.args.forEach(visit);place(n.op,[...n.args,id])
 }
 function portName([name,w],j){return name+(w>1?'['+j+']':'')}
 d.outs.forEach((bits,i)=>bits.forEach((id,j)=>{
  visit(id);const out=extra++; place('BUF',[id,out]);net(out).right=portName(d.outputs[i],j)
 }));
 d.pins.forEach((bits,i)=>bits.forEach((id,j)=>{net(id).left=portName(d.inputs[i],j)}));
 let tracks=[],length=0;
 for(const n of nets.values()){
  const xs=n.pins.map(p=>p[0]); n.l=n.left?-1000:Math.min(...xs);
  n.r=n.right?width+1000:xs.length?Math.max(...xs):-500;
 }
 for(const n of [...nets.values()].sort((a,b)=>a.l-b.l||a.r-b.r)){
  let i=tracks.findIndex(end=>end+750<=n.l);if(i<0)i=tracks.length;tracks[i]=n.r;
  const y=3900+i*800,id=n.id;
  n.y=y;n.len=n.r-n.l;
  wires.push([70,n.l-200,y-200,n.r+200,y+200,id]);
  if(n.left||n.right)ports.push([n.left?n.l:n.r,y,n.left||n.right,id]);
  for(const [x,py] of n.pins){
   wires.push([68,x-160,py-160,x+160,py+160,id],[69,x-180,py-180,x+180,y+180,id]);
   vias.push([67,x,py,85,id],[68,x,py,75,id],[69,x,y,100,id]);n.len+=y-py
  }
  length+=n.len;
 }
 return {refs,nets,width,height:3900+tracks.length*800,ports,vias,wires,length,tracks:tracks.length}
}
// Extract conductor islands using overlap, connect adjacent layers only through vias,
// then compare the resulting pin partitions to the logical net partitions.
function inspect(p){
 const parent=p.wires.map((_,i)=>i),issues=[];
 const root=i=>i===parent[i]?i:(parent[i]=root(parent[i]));
 const join=(i,j)=>parent[root(i)]=root(j);
 const groups={68:[],69:[],70:[]};
 p.wires.forEach(([l,x,y,r,t],i)=>{
  groups[l].push(i);
  if(Math.min(r-x,t-y)<(l===70?300:140))issues.push('narrow M'+(l-67)+' #'+i)
 });
 for(const [l,ids] of Object.entries(groups)){
  const s=+l===70?300:140;
  ids.sort((a,b)=>p.wires[a][1]-p.wires[b][1]);
  ids.forEach((i,k)=>{
   const [,x,y,r,t,n]=p.wires[i];
   for(let j=k+1;j<ids.length;j++){
    const [,u,v,w,h,m]=p.wires[ids[j]];
    if(u>=r+s)break;
    if(v<=t&&y<=h&&u<=r)join(i,ids[j]);
    if(n!==m&&v<t+s&&y<h+s)issues.push('spacing n'+n+' / n'+m)
   }
  })
 }
 function at(l,x,y,rad=0){return groups[l].filter(i=>{
  let [,a,b,r,t]=p.wires[i];return a<=x-rad&&b<=y-rad&&r>=x+rad&&t>=y+rad
 })}
 const contacts=new Map();
 for(const [l,x,y,h,n] of p.vias){
  let a=at(l+1,x,y,h+40),b=l===67?[]:at(l,x,y,h+40);
  if(!a.length||(l!==67&&!b.length))issues.push('via enclosure n'+n);
  if(l===67)contacts.set(x+','+y,a);
  for(const i of a)for(const j of b)join(i,j)
 }
 const owner=new Map(),connected=new Map();
 function terminal(n,ids){
  if(!ids?.length){issues.push('missing connection n'+n);return}
  for(const i of ids){
   const r=root(i);
   if(owner.has(r)&&owner.get(r)!==n)issues.push('short n'+n+' / n'+owner.get(r));
   if(connected.has(n)&&connected.get(n)!==r)issues.push('open n'+n);
   owner.set(r,n);connected.set(n,r)
  }
 }
 for(const n of p.nets.values())for(const xy of n.pins)terminal(n.id,contacts.get(xy.join()));
 for(const [x,y,,n] of p.ports)terminal(n,at(70,x,y));
 parent.forEach((_,i)=>{if(!owner.has(root(i)))issues.push('floating metal #'+i)});
 return [...new Set(issues)]
}
function timing(p,tables){
 // Conservative arc envelope at fixed 0.122474 ns input slew, with interpolated load.
 let arrivals=new Map(),clamped=0;
 for(const ref of p.refs){
  if(ref.op==='CONST')continue;
  const id=ref.ids.at(-1),n=p.nets.get(id);
  const load=(n.pins.length-1)*0.004+(n.right?0.02:0)+n.len*0.0000002;
  const arcs=tables[ref.name];if(load>arcs[0].index_2.at(-1))clamped++;
  const delay=Math.max(...arcs.map(a=>{
   const xs=a.index_2,ys=a.values[3];let j=1;while(j<xs.length-1&&xs[j]<load)j++;
   return ys[j-1]+(ys[j]-ys[j-1])*Math.max(0,Math.min(1,(load-xs[j-1])/(xs[j]-xs[j-1])))
  }));
  arrivals.set(id,delay+Math.max(...ref.ids.slice(0,-1).map(i=>arrivals.get(i)||0)))
 }
 return {ns:Math.max(...arrivals.values()),clamped}
}
function gds(p,library){
 const out=[];
 function rec(t,f,bytes=[]){
  let n=bytes.length+4;out.push(n>>8,n&255,t,f,...bytes)
 }
 const int=(k,...arr)=>rec(k,2,arr.flatMap(i=>[i>>8&255,i&255]));
 const xy=(...arr)=>rec(16,3,arr.flatMap(i=>[i>>>24,i>>>16&255,i>>>8&255,i&255]));
 function str(k,s){let a=Array.from(new TextEncoder().encode(s));if(a.length%2)a.push(0);rec(k,6,a)}
 function rect(l,d,x,y,r,t){
  rec(8,0);int(13,l);int(14,d);xy(x,y,r,y,r,t,x,t,x,y);rec(17,0)
 }
 function label(l,x,y,s){rec(12,0);int(13,l);int(22,5);xy(x,y);str(25,s);rec(17,0)}
 const dt=[2026,1,1,0,0,0];
 int(5,...dt,...dt);str(6,'bengal_core');
 for(const {x,name} of p.refs){rec(10,0);str(18,'sky130_fd_sc_hd__'+name+'_1');xy(x,0);rec(17,0)}
 for(const [l,x,y,r,t] of p.wires)rect(l,20,x,y,r,t);
 for(const [l,x,y,h] of p.vias)rect(l,44,x-h,y-h,x+h,y+h);
 for(const [x,y,s] of p.ports){rect(70,16,x-180,y-180,x+180,y+180);label(70,x,y,s)}
 for(const [y,s] of [[0,'VGND'],[2720,'VPWR']]){rect(68,16,0,y-180,400,y+180);label(68,200,y,s)}
 rec(7,0);rec(4,0);
 // Include only used leaf structures, so the file has a single top.
 const keep=new Set(p.refs.map(r=>'sky130_fd_sc_hd__'+r.name+'_1')),parts=[];
 let a=0;
 for(let j=0;j<library.length;){
  const len=library[j]*256+library[j+1],type=library[j+2];
  if(len<4||j+len>library.length)throw Error('Invalid SKY130 library');
  if(type===5){if(!a)parts.push(library.slice(0,j));a=j}
  if(type===6&&keep.delete(new TextDecoder().decode(library.slice(j+4,j+len)).replace(/\0/g,''))){
   let e=j+len;while(e<library.length&&library[e+2]!==7){const s=library[e]*256+library[e+1];if(!s)throw Error('Bad cell');e+=s}
   parts.push(library.slice(a,e+4))
  }
  j+=len
 }
 if(keep.size)throw Error('Missing cell geometry');
 parts.push(Uint8Array.from(out));let b=new Uint8Array(parts.reduce((s,x)=>s+x.length,0)),offset=0;
 for(let block of parts){b.set(block,offset);offset+=block.length}return b
}
return {route,inspect,gds,timing}
})();
if(typeof module!=='undefined')module.exports=Layout;
