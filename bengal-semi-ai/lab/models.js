'use strict';
// Each row describes inputs, outputs, and a directed input sequence.
// Negative widths denote signed ports. Each clocked trace starts after reset.
const specs=[
 ['a:-8 b:-8 sub','y:-8 clip',[[126,1,0],[127,1,0],[-128,1,1]]],
 ['req:4','valid idx:2 grant:4',[[0],[7],[11]]],
 ['we wa:2 ra:2 d:8','q:8',[[1,0,0,42],[0,0,1,8],[0,0,0,0]]],
 ['clear inc','q:8 full',[[0,1],[0,1],[1,1]]],
 ['vi ro d:8','ri vo q:8',[[1,0,7],[1,0,9],[1,1,9]]],
 ['push pop d:8','q:8 full empty',[[1,0,1],[1,0,2],[1,0,3],[1,0,4],[1,1,5]]],
 ['async_en','sync_en',[[1],[1],[0],[0]]],
 ['valid hit','alarm',[[1,1],[0,0],[1,1]]],
 ['valid d:-8','q:-8',[[1,-3],[1,2],[0,8]]],
 ['psel penable pwrite paddr:2 pwdata:8','pready prdata:8 limit:8',[[1,0,1,0,9],[1,1,1,0,9],[1,1,0,1,0]]],
 ['sample:-8 limit:-8','hit',[[-1,-1],[0,-1],[-128,127]]],
 ['req:4 mask:4','pending:4 any_hit',[[13,6],[1,2],[15,15]]],
 ['a:-8 b:-8','q:-8',[[100,50],[-100,-50],[9,2]]],
 ['a:-8 b:-8','q:-8',[[100,50],[0,0],[1,2]]],
 ['valid d:-8 bias:-8 limit:-8','alarm',Array(3).fill([1,50,0,19])],
 ['async_en wr cfgdata:8 req:4 d0:-8 d1:-8 d2:-8 d3:-8 bias:-8','grant:4 alarm count:8',[[1,1,19,0,0,0,0,0,0],[1,0,0,0,0,0,0,0,0],...Array(4).fill([1,0,0,10,0,1,0,50,0])]]
];
function ports(str){return str.split(' ').map(item=>{
 const [name,w='1']=item.split(':'),bits=Math.abs(+w),signed=+w<0,max=2**(bits-Number(signed))-1;
 return {name,min:signed?-max-1:0,max,decl:(signed?'signed ':'')+(bits>1?'['+(bits-1)+':0] ':'')+name}
})}
function model(id){
 const [ins,outs,demo]=specs[id-1],inputs=ports(ins),outputs=ports(outs),clock=![1,2,11,12].includes(id);
 const sat=x=>Math.min(127,Math.max(-128,x)),grant=x=>x?1<<Math.floor(Math.log2(x)):0;
 function trace(rows){
 let q=0,vo=0,prev=0,meta=0,sync=0,last=0,alarm=0,limit=32,delayed=0,hit=0;
 const mem=[0,0,0,0],fifo=[];
 function core(valid,d,bias,lim){
 alarm=delayed&hit&last;
 if(delayed)last=hit;
 if(valid){let v=sat(d+bias);hit=+(Math.floor((v+prev)/2)>lim);prev=v}
 delayed=valid;return alarm
 }
 return rows.map(([a,b,c,d,e,f,g,h,j])=>{
 switch(id){
 case 1:{let n=a+(c?-b:b);return [sat(n),+(n!==sat(n))]}
 case 2:return [+!!a,a?Math.floor(Math.log2(a)):0,grant(a)];
 case 3:if(a)mem[b]=d;return [mem[c]];
 case 4:q=a?0:Math.min(255,q+b);return [q,+(q===255)];
 case 5:if(!vo||b){vo=a;if(a)q=c}return [+(!vo||b),vo,vo?q:null];
 case 6:{let len=fifo.length;if(b&&len)fifo.shift();if(a&&len<4)fifo.push(c);return [fifo[0]??null,+(fifo.length===4),+!fifo.length]}
 case 7:sync=meta;meta=a;return [sync];
 case 8:alarm=a&b&last;if(a)last=b;return [alarm];
 case 9:if(a){q=Math.floor((b+prev)/2);prev=b}return [q];
 case 10:if(a&&b&&c&&!d)limit=e;return [1,d?0:limit,limit];
 case 11:return [+(a>b)];
 case 12:return [a&b,+!!(a&b)];
 case 13:return [sat(a+b)];
 case 14:q=prev;prev=sat(a+b);return [q];
 case 15:return [core(a,b,c,d)];
 case 16:{
 const win=sync?grant(d):0;
 q=Math.min(255,q+alarm);core(+!!win,win?[e,f,g,h][Math.log2(win)]:0,j,limit);
 if(b)limit=c>127?c-256:c;
 sync=meta;meta=a;return [win,alarm,q]
 }
 }
 })
 }
 function starter(mod){
 return 'module '+mod+'(\n  '+[...(clock?['input clk','input rst']:[]),...inputs.map(p=>'input '+p.decl),...outputs.map(p=>'output '+p.decl)].join(',\n  ')+'\n);\n  // TODO\n\nendmodule\n'
 }
 function bench(mod,rows){
 const values=trace(rows);
 const lines=['\x60timescale 1ns/1ps','module tb;',...inputs.map(p=>'reg '+p.decl+';'),...outputs.map(p=>'wire '+p.decl+';')];
 if(clock)lines.push('reg clk=0, rst=1;');
 lines.push(mod+' dut(.*);','initial begin');
 if(clock)lines.push('  #5 clk=1; #5 clk=0; rst=0;');
 rows.forEach((row,i)=>{
  lines.push('  '+inputs.map((p,k)=>p.name+'='+row[k]+';').join(' '),'  #4;');
  function check(k){let v=values[i][k],n=outputs[k].name;if(v!==null)lines.push('  if ('+n+' !== '+v+') $fatal(1,"row '+(i+1)+' '+n+' expected '+v+' got %d", '+n+');')}
  if(id===16)check(0);
  if(clock)lines.push('  clk=1; #5; clk=0; #1;');
  outputs.forEach((p,k)=>{if(id!==16||k)check(k)})
 });
 return lines.concat('  $display("PASS '+rows.length+' vectors");','  $finish;','end','endmodule').join('\n')
 }
 return {inputs,outputs,clock,demo,trace,starter,bench}
}
