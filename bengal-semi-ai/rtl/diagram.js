'use strict';
function drawCircuit(d,xs,detail){
 const {vals,ys}=d.run(xs),high='#2458ed',low='#95a6c0',ink='#263b60';
 let wires='',parts='',W=820,H=320;
 function wire(p,v){wires+='<path d="'+p+'" stroke="'+(v?high:low)+'" stroke-width="2.6" fill="none" stroke-linejoin="round"/>'}
 function dot(x,y,v){parts+='<circle cx="'+x+'" cy="'+y+'" r="4.3" fill="'+(v?high:low)+'"/>'}
 function label(x,y,t,size=16,clr=ink,weight=600){return '<text x="'+x+'" y="'+(y+size*.35)+'" text-anchor="middle" fill="'+clr+'" font-size="'+size+'" font-weight="'+weight+'">'+t+'</text>'}
 function port(x,y,name,v,width=97){
  let box=Math.max(26,String(v).length*11+11);let st=v?high:'#a2b3cc';parts+='<g transform="translate('+x+' '+y+')"><rect y="-20" width="'+width+'" height="40" rx="8" fill="white" stroke="'+st+'" stroke-width="1.7"/>'+label((width-box-2)/2,0,name,16)+'<rect x="'+(width-box-7)+'" y="-13" width="'+box+'" height="26" rx="5" fill="'+(v?high:'#e8edf5')+'"/>'+label(width-box/2-7,0,v,16,v?'white':ink)+'</g>'
 }
 function gate(x,y,id){
  let n=d.nodes[id],op=n.op,v=vals[id],color=v?high:'#526b90',isOr=op.endsWith('OR');
  let path=op==='NOT'?'M0 -31 L72 0 L0 31 Z':isOr?'M-6 -30 Q11 0 -6 30 Q55 34 80 0 Q55 -34 -6 -30 Z':'M0 -30 H48 A30 30 0 0 1 48 30 H0 Z';
  parts+='<g transform="translate('+x+' '+y+')" stroke="'+color+'" stroke-width="2.4" fill="'+(v?'#e7efff':'#f1f5fb')+'"><title>n'+id+' · '+op+' = '+v+'</title><path d="'+path+'"/>'+(op==='XOR'?'<path d="M-14 -30 Q3 0 -14 30" fill="none"/>':op==='NOT'?'<circle cx="76" r="5"/>':'')+'<g stroke="none">'+label(isOr?34:32,0,op,15,color,700)+'</g></g>'
 }
 const fa=d.type==='full'&&d.w===1||d.method==='Full adder factoring';
 if(fa){
  const [a,b,c]=xs;
  wire('M120 59 H212 V78 H249',a);wire('M155 59 V187 H248',a);dot(155,59,a);
  wire('M120 133 H213 V108 H249',b);wire('M184 133 V217 H248',b);dot(184,133,b);
  wire('M120 269 H402 V91 H447',c);wire('M402 178 H447',c);dot(402,178,c);
  wire('M327 93 H362 V61 H447',vals[5]);wire('M362 93 V148 H447',vals[5]);dot(362,93,vals[5]);
  wire('M326 202 H346 V230 H585',vals[6]);wire('M525 163 H549 V200 H585',vals[7]);
  wire('M527 76 H695',ys[0]);wire('M664 215 H695',ys[1]);
  gate(248,93,5);gate(248,202,6);gate(447,76,9);gate(447,163,7);gate(584,215,8);
  [59,133,269].forEach((y,i)=>port(23,y,d.inputs[i][0].toUpperCase(),xs[i]));
  [76,215].forEach((y,i)=>port(695,y,d.outputs[i][0].toUpperCase(),ys[i],107));
 }else if(!detail&&(d.gates.length>9||d.pins.flat().length>5||d.outs.flat().length>4)){
  const show=(array,vs,left)=>array.forEach(([name,w],i)=>{
   let y=160+(i-(array.length-1)/2)*(array.length===4?66:87),v=vs[i],start=left?175:551;
   wire('M'+start+' '+y+'h94',v);dot(left?269:551,y,v);
   port(left?20:645,y,name.toUpperCase(),v,155);
   parts+=label(start+47,y-17,w+'b',15,'#596d8d')
  });
  parts='<rect x="269" y="37" width="282" height="246" rx="14" fill="#ecf2ff" stroke="'+high+'" stroke-width="2.5"/>';
  parts+=label(410,122,d.title,21,ink,700)+label(410,163,d.type==='alu'?'ADD / SUB / AND / OR / XOR':d.type==='pairs'?escapeText(d.method):d.method,d.type==='pairs'&&d.method.length>25?13:16,high)+label(410,209,d.gates.length+' gates · '+d.depth+' levels',16);
  show(d.inputs,xs,true);show(d.outputs,ys,false)
 }else{
  const columns=[d.pins.flat().concat([0,1].filter(i=>d.used.has(i)))];
  for(let id of d.gates)(columns[d.nodes[id].depth]??=[]).push(id);
  const links=d.outs.flat(),positions={};W=Math.max(570,380+190*d.depth);H=Math.max(220,Math.max(links.length,...columns.map(a=>a.length))*104+22);
  columns.forEach((ids,k)=>ids.forEach((id,j)=>{
   const n=d.nodes[id],x=k?232+(k-1)*190:16,y=(j+.5)*H/ids.length;
   positions[id]=[x+(k?80:125),y];
   if(!k)port(x,y,n.name.toUpperCase()+(n.op==='pin'&&d.inputs.find(p=>p[0]===n.name)[1]>1?'['+n.bit+']':''),vals[id],125);
   else{
    gate(x,y,id);
    n.args.forEach((arg,l)=>{
     let [a,b]=positions[arg],v=y+(n.op==='NOT'?0:l?15:-15);
     route(a,b,x,v,arg,k)
    })
   }
  }));
  function route(a,b,x,y,id,k){
   let u=a+29+(id%7)*7;
   if(k-d.nodes[id].depth>1){
    const track=8+(id%7)*4;
    wire('M'+a+' '+b+' H'+u+' V'+track+' H'+(x-22-id%5*7)+' V'+y+' H'+(x+2),vals[id])
   }else wire('M'+a+' '+b+' H'+u+' V'+y+' H'+(x+2),vals[id])
  }
  let j=0;
  d.outs.forEach((bits,i)=>bits.forEach((id,l)=>{
   let y=(j++ +.5)*H/links.length,x=W-149;
   route(...positions[id],x,y,id,d.depth+1);
   port(x,y,d.outputs[i][0].toUpperCase()+(bits.length>1?'['+l+']':''),vals[id],133)
  }))
 }
 return {W,H,body:'<g font-family="Arial, sans-serif">'+wires+parts+'</g>',ys}
}
function clockShape(d,xs){
 const {ys,ticks}=d.run(),st='#2458ed';
 let body='<g font-family="Arial,sans-serif" text-anchor="middle" fill="#204174">';
 const label=(x,y,t,sz=18)=>'<text x="'+x+'" y="'+(y+6)+'" font-size="'+sz+'" font-weight="600">'+t+'</text>';
 body+='<rect x="260" y="24" width="300" height="272" rx="14" fill="#edf3ff" stroke="'+st+'" stroke-width="2"/>';
 body+='<path d="M260 257l12 9 -12 9 M195 266H260 M162 266h9v-14h12v14h12" fill="none" stroke="'+st+'" stroke-width="3"/>';
 body+=label(119,264,'CLK')+label(410,110,d.title,21)+label(410,155,'Edge '+ticks,17)+label(410,226,'Synchronous reset',16);
 const show=(a,v,left)=>a.forEach(([n,w],i)=>{
  let y=left?50+((a.length>1?167/(a.length-1):0)*i):155+65*(i-(a.length-1)/2),x=left?17:619;
  const c=v[i]?st:'#8096b6';
  body+='<path d="M'+(left?201:560)+' '+y+'h59" stroke="'+c+'" stroke-width="3"/><rect x="'+x+'" y="'+(y-20)+'" width="184" height="40" rx="7" stroke="'+c+'" fill="#fff" stroke-width="2"/>'+label(x+92,y,n.toUpperCase()+'   '+v[i],String(v[i]).length>8?15:18);
 });
 show(d.inputs,xs,true);show(d.outputs,ys,false);
 return {body:body+'</g>',ys,W:820,H:320}
}
