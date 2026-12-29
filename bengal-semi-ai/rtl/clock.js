// Cycle-accurate models and synthesizable templates for clocked blocks.
'use strict';
const Clocked=(()=>{
 function compile(s){
  const text=s.text.trim().toLowerCase().replace(/[০-৯]/g,c=>'০১২৩৪৫৬৭৮৯'.indexOf(c)).replace(/বিট/g,'bit').replace(/কাউন্টার/g,'counter').replace(/রেজিস্টার/g,'register').replace(/^(please )?(make|build|design|generate|create)( me)? (an? )?/,'').replace(/[.!]$/,'').replace(/^(একটা|ekta) /,'').replace(/ (বানাও|দাও|chai|banao)$/,'').trim();
  let hit=text.match(/^(?:(\d+)[ -]?bit\s+)?(counter|up counter|register|register file|fifo)$/),match=text.match(/^(?:fsm|sequence detector|detect)\s+([01]{2,12})$/);
  if(!hit&&!match)return null;
  let kind=match?'detector':hit[2].replace('up ','').replace(' ','_'),w=match?1:+(hit[1]??8);
  if(w<1||w>16)throw Error('Use 1 to 16 bits.');
  let inputs=[['rst',1]],outputs,method,body,reference,init,step,observe,title=w+'-bit '+kind.replace('_',' '),stateBits;
  const mask=2**w-1,width='['+(w-1)+':0] ',arr=()=>[0,0,0,0];
  if(kind==='counter'||kind==='register'){
   const cnt=kind==='counter';
   inputs.push(['en',1]);if(!cnt)inputs.push(['din',w]);
   outputs=[['q',w]];stateBits=w;
   method='Synchronous reset · Enable holds when low';
   body='  always @(posedge clk) begin\n    if (rst) q <= 0;\n    else if (en) q <= '+(cnt?"q + 1'b1":"din")+';\n  end';
   init=()=>0;step=(x,[r,en,v])=>r?0:!en?x:cnt?(x+1)&mask:v;
   let q=0;reference=([r,e,v])=>[q=r?0:e?cnt?(q+1)%2**w:v:q];observe=x=>[x]
  }else if(kind==='register_file'){
   inputs.push(['we',1],['addr',2],['din',w]);outputs=[['q',w]];stateBits=5*w;
   method='4 words · Single port · Read before write';
   body='  reg '+width+'mem[0:3];\n  integer i;\n  always @(posedge clk) begin\n    if (rst) begin\n      for (i=0;i<4;i=i+1) mem[i] <= 0;\n      q <= 0;\n    end else begin\n      q <= mem[addr];\n      if (we) mem[addr] <= din;\n    end\n  end';
   init=()=>({m:arr(),q:0});step=(x,[r,e,i,v])=>r?init():{m:x.m.map((a,j)=>e&&i===j?v:a),q:x.m[i]};observe=x=>[x.q];
   let mem={};reference=([r,e,i,v])=>{if(r){mem={};return [0]}let old=mem[i]??0;if(e)mem[i]=v;return [old]}
  }else if(kind==='fifo'){
   title=w+'-bit FIFO';stateBits=5*w+7;
   inputs.push(['push',1],['pop',1],['din',w]);outputs=[['q',w],['full',1],['empty',1]];
   method='4 words · Full blocks push, empty blocks pop · Q holds last pop';
   body='  reg '+width+'mem[0:3];\n'+
"  reg [1:0] rd, wr;\n  reg [2:0] used;\n  assign full = used == 4;\n  assign empty = used == 0;\n  wire take = pop && !empty;\n  wire put = push && !full;\n  always @(posedge clk) begin\n    if (rst) begin\n      rd<=0; wr<=0; used<=0; q<=0;\n    end else begin\n      if (put) begin mem[wr]<=din; wr<=wr+1'b1; end\n      if (take) begin q<=mem[rd]; rd<=rd+1'b1; end\n      if (put && !take) used<=used+1'b1;\n      if (take && !put) used<=used-1'b1;\n    end\n  end";
   init=()=>({m:arr(),r:0,w:0,n:0,q:0});
   step=(x,[r,p,t,v])=>{if(r)return init();let y={...x,m:x.m.slice()};if(p&&x.n!==4){y.m[x.w]=v;y.w=(x.w+1)%4;y.n++}if(t&&x.n){y.q=x.m[x.r];y.r=(x.r+1)%4;y.n--}return y};observe=x=>[x.q,+(x.n===4),+!x.n];
   let list=[],last=0;reference=([r,p,t,v])=>{if(r){list=[];last=0}else{let space=list.length<4;if(t&&list.length)last=list.shift();if(space&&p)list.push(v)}return [last,+(list.length===4),+!list.length]}
  }else{
   const pattern=match[1],n=pattern.length,bits=Math.ceil(Math.log2(n));
   inputs.push(['din',1]);outputs=[['hit',1]];title='Detect '+pattern;method='Overlapping bit pattern · Registered hit';stateBits=bits+1;
   let transitions=Array.from({length:n},(_,i)=>[0,1].map(b=>{
    let x=pattern.slice(0,i)+b,k=Math.min(n-1,x.length);
    while(k&&!x.endsWith(pattern.slice(0,k)))k--;
    return [k,+(x===pattern)]
   }));
   init=()=>[0,0];step=([st],[r,b])=>r?init():transitions[st][b];observe=x=>[x[1]];
   let history='';reference=([r,b])=>{history=r?'':(history+b).slice(-n);return [+(history===pattern)]};
   body='  reg ['+(bits-1)+':0] st;\n  always @(posedge clk) begin\n    if (rst) begin st<=0; hit<=0; end\n    else case (st)\n'+transitions.map(([[z,zf],[o,of]],i)=>'      '+i+': begin st<=din ? '+o+' : '+z+'; hit<=din ? '+of+' : '+zf+'; end').join('\n')+'\n      default: begin st<=0; hit<=0; end\n    endcase\n  end'
  }
  let tests=[],state=init();
  function cycle(xs){
   state=step(state,xs);const ys=observe(state);
   if(ys.join()!==reference(xs).join())throw Error('Cycle model discrepancy');
   tests.push({xs,ys,source:'Edge '+(tests.length+1)})
  }
  const reset=()=>cycle(inputs.map((p,i)=>+(i===0)));
  reset();
  if(match)for(let bit of match[1].repeat(3))cycle([0,+bit]);
  if(kind==='counter')for(let i=0;i<Math.min(260,2**w+2);i++)cycle([0,1]);
  if(kind==='fifo')for(let i=0;i<12;i++)cycle([0,+(i<6),+(i>=6),i&mask]);
  let seed=77;
  for(let i=0;i<128;i++){if(i===63)reset();cycle(inputs.map(([n,w],j)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return j?seed>>>(32-w):0}))}
  const name='bengal_'+kind+'_'+(match?match[1]:w),ports=[...inputs,...outputs],range=w=>w>1?'['+(w-1)+':0] ':'';
  let rtl='module '+name+' (\n  input wire clk,\n'+ports.map(([key,b],i)=>'  '+(i<inputs.length?'input wire ':key==='full'||key==='empty'?'output wire ':'output reg ')+range(b)+key).join(',\n')+'\n);\n'+body+'\nendmodule\n';
  let tb='\x60timescale 1ns/1ps\nmodule tb;\n  reg clk;\n'+ports.map(([key,b],i)=>'  '+(i<inputs.length?'reg ':'wire ')+range(b)+key+';').join('\n')+'\n  '+name+' dut(clk, '+ports.map(p=>p[0]).join(', ')+');\n  initial begin\n    clk=0;\n';
  let pack=ps=>'{'+ps.map(p=>p[0]).join(',')+'}',literal=(ps,vs)=>'{'+vs.map((v,i)=>ps[i][1]+"'d"+v).join(',')+'}';
  tests.forEach(({xs,ys},i)=>{tb+='    '+pack(inputs)+'='+literal(inputs,xs)+'; #4; clk=1; #1;\n    if ('+pack(outputs)+' !== '+literal(outputs,ys)+') $fatal(1,"FAIL edge '+(i+1)+'"); #5; clk=0;\n'});
  tb+='    $display("PASS '+tests.length+' vectors");\n    $finish;\n  end\nendmodule\n';
  let live=init(),ticks=0;
  return {sequential:true,type:kind,inputs,outputs,tests,name,spec:s,title,method,stateBits,rtl,tb,init,step,observe,tick(xs){live=step(live,xs);ticks++},restart(){live=init();ticks=0},run(){return {ys:observe(live),ticks}},get ticks(){return ticks}}
 }
 return {compile}
})();
if(typeof module!=='undefined')module.exports=Clocked;

