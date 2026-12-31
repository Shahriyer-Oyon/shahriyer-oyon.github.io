// Bit-parallel simulation of single stuck-at faults. Each bit lane is one input vector.
const DFT=(()=>{
function atpg(d){
 const targets=[...d.pins.flat().filter(id=>d.used.has(id)),...d.gates];
 const faults=targets.flatMap(id=>[0,1].map(value=>({id,value,vector:-1})));
 const patterns=[],hits=new Set();
 const work=new Int32Array(d.nodes.length),outs=d.outs.flat();
 function simulate(id,value){
  work[0]=0;work[1]=-1;
  if(id>=0&&d.nodes[id].op==='pin')work[id]=value;
  for(const k of d.gates){
   const {op,args:[i,j]}=d.nodes[k],a=work[i],b=work[j];
   work[k]=k===id?value:op==='AND'?a&b:op==='OR'?a|b:op==='XOR'?a^b:~a
  }
  return outs.map(k=>work[k])
 }
 for(let start=0;start<d.tests.length;start+=32){
  let slice=d.tests.slice(start,start+32),mask=-1>>>(32-slice.length);
  d.pins.forEach((bits,i)=>bits.forEach((k,j)=>work[k]=slice.reduce((a,t,v)=>a|((t.xs[i]>>>j&1)<<v),0)));
  const expected=simulate(-1,0);
  for(const f of faults){
   if(f.vector>=0)continue;
   const tmp=work[f.id],actual=simulate(f.id,-f.value);work[f.id]=tmp;
   let changed=actual.reduce((v,a,i)=>v|(a^expected[i]),0)&mask;
   if(changed){
    f.vector=start+31-Math.clz32(changed&-changed);hits.add(f.vector)
   }
  }
  if(faults.every(f=>f.vector>=0))break
 }
 for(const i of hits)patterns.push(d.tests[i]);
 const detected=faults.filter(f=>f.vector>=0).length;
 return {detected,total:faults.length,patterns,csv:'node,stuck_at,first_detecting_vector_1_based\n'+faults.map(f=>[f.id,f.value,f.vector<0?'undetected':f.vector+1].join(',')).join('\n')+'\n'}
}
function wrapper(d,f){
 const count=ports=>ports.reduce((s,[,b])=>s+b,0),ni=count(d.inputs),no=count(d.outputs),n=ni+no;
 const ports=[...d.inputs,...d.outputs];
 const pack=(vs,p)=>vs.map((v,i)=>v.toString(2).padStart(p[i][1],'0')).join('');
 const names=p=>p.map(([s])=>s).join(', ');
 const pats=f.patterns.length?f.patterns:d.tests.slice(0,1);
 return {'scan.v':`// Boundary load / capture / unload. Shift MSB first. No internal scan insertion.
module scan_core(input wire clk, input wire scan_in, input wire shift, input wire capture,
                 input wire [${ni-1}:0] data_in, output wire [${no-1}:0] data_out, output wire scan_out);
  reg [${n-1}:0] chain;
${ports.map(([p,b])=>'  wire ['+(b-1)+':0] '+p+';').join('\n')}
  assign {${names(d.inputs)}} = chain[${ni-1}:0];
  ${d.name} dut(${ports.map(([s])=>'.'+s+'('+s+')').join(', ')});
  assign data_out = chain[${n-1}:${ni}];
  assign scan_out = chain[${n-1}];
  always @(posedge clk) begin
    if (shift) chain <= {chain[${n-2}:0],scan_in};
    else if (capture) chain <= {${names(d.outputs)},chain[${ni-1}:0]};
    else chain <= {${names(d.outputs)},data_in};
  end
endmodule
`,'scan_tb.sv':`\x60timescale 1ns/1ps
module scan_tb;
  reg clk=0,scan_in,shift,capture;
  reg [${ni-1}:0] data_in=0;
  wire [${no-1}:0] data_out;
  wire scan_out;
  scan_core dut(.*);
  task tick; begin #5;clk=1;#5;clk=0;end endtask
  task check_vector(input [${ni-1}:0] v,input [${no-1}:0] y);
    integer k;
    begin
      shift=1;capture=0;
      for(k=${ni-1};k>=0;k=k-1) begin scan_in=v[k];tick();end
      shift=0;capture=1;tick();
      if(data_out!==y) $fatal(1,"capture failed");
      shift=1;capture=0;
      for(k=${no-1};k>=0;k=k-1) begin
        if(scan_out!==y[k]) $fatal(1,"unload failed");
        tick();
      end
    end
  endtask
  initial begin
${pats.map(t=>"    check_vector("+ni+"'b"+pack(t.xs,d.inputs)+","+no+"'b"+pack(t.ys,d.outputs)+");").join('\n')}
    $display("PASS ${pats.length} scan patterns");
    $finish;
  end
endmodule
`,'faults.csv':f.csv,'scan_vectors.csv':[names(ports),...pats.map(t=>[...t.xs,...t.ys].join(','))].join('\n')+'\n'}
}
return {atpg,wrapper}
})();
if(typeof module!=='undefined')module.exports=DFT;
