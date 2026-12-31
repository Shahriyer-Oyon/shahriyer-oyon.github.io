// Bengal Semi AI • dependency-free combinational synthesis engine
'use strict';
const Bengal=(()=>{
const seq=n=>Array.from({length:n},(_,i)=>i), mod=(x,w)=>((x%2**w)+2**w)%2**w;
const ops={AND:(a,b)=>a&b,OR:(a,b)=>a|b,XOR:(a,b)=>a^b,NOT:a=>1-a};
function check(ok,msg){if(!ok)throw Error(msg)}
function graph(inputs,outputs){
 const nodes=[],cache=new Map();
 function put(op,args=[],name='',bit=0){
  let depth=args.length?1+Math.max(...args.map(i=>nodes[i].depth)):0;
  nodes.push({op,args,name,bit,depth});return nodes.length-1
 }
 const zero=put('const',[],'0'),one=put('const',[],'1');
 const pins=inputs.map(([name,w])=>seq(w).map(b=>put('pin',[],name,b)));
 function gate(op,a,b){
  if(op==='NOT'){
   if(a<2)return 1-a;
   if(nodes[a].op==='NOT')return nodes[a].args[0]
  }else{
   if(a>b)[a,b]=[b,a];
   if(a===b)return op==='XOR'?zero:a;
   if(a===zero)return op==='AND'?zero:b;
   if(a===one)return op==='AND'?b:op==='OR'?one:gate('NOT',b)
  }
  let key=[op,a,b].join('.');
  if(!cache.has(key))cache.set(key,put(op,b===undefined?[a]:[a,b]));
  return cache.get(key)
 }
 const and=(x,y)=>gate('AND',x,y),or=(x,y)=>gate('OR',x,y),xor=(x,y)=>gate('XOR',x,y),inv=x=>gate('NOT',x);
 function fold(f,xs,empty=0){
  if(!xs.length)return empty;
  while(xs.length>1)xs=seq(Math.ceil(xs.length/2)).map(i=>2*i+1<xs.length?f(xs[2*i],xs[2*i+1]):xs[2*i]);
  return xs[0]
 }
 function mux(s,x,y){return x===y?x:or(and(inv(s),x),and(s,y))}
 function add(a,b,cin=0,fast=false){
  let p=a.map((x,i)=>xor(x,b[i])),g=a.map((x,i)=>and(x,b[i])),c=[cin];
  if(fast&&a.length>1){
   let r=p.slice(); g[0]=or(g[0],and(p[0],cin));
   for(let k=1;k<a.length;k*=2){
    g=g.map((x,i)=>i<k?x:or(x,and(r[i],g[i-k])));
    r=r.map((x,i)=>i<k?x:and(x,r[i-k]))
   }
   c.push(...g)
  }else for(let i=0;i<a.length;i++)c.push(or(g[i],and(p[i],c[i])));
  return [p.map((x,i)=>xor(x,c[i])),[c.at(-1)]]
 }
 function finish(outs){
  const used=new Set();
  function visit(i){if(!used.has(i)){used.add(i);nodes[i].args.forEach(visit)}}
  outs.flat().forEach(visit);
  const gates=nodes.map((n,i)=>i).filter(i=>used.has(i)&&nodes[i].depth);
  const depth=Math.max(...outs.flat().map(i=>nodes[i].depth));
  function run(xs){
   let vals=[0,1];
   pins.forEach((bits,i)=>bits.forEach((id,j)=>vals[id]=(xs[i]>>>j)&1));
   for(const id of gates){const {op,args:[a,b]}=nodes[id];vals[id]=ops[op](vals[a],vals[b])}
   return {vals,ys:outs.map(bits=>bits.reduce((v,id,j)=>v+vals[id]*2**j,0))}
  }
  return {nodes,inputs,outputs,pins,outs,gates,depth,run,used}
 }
 return {pins,and,or,xor,inv,add,mux,fold,finish}
}
const names={adder:'Adder',full:'Full adder',sub:'Subtractor',mul:'Multiplier',alu:'ALU',enc:'Priority encoder',mux:'2:1 multiplexer',parity:'Parity generator',majority:'Majority voter',compare:'Comparator',half:'Half adder',and:'AND gate',xor:'XOR gate',or:'OR gate',not:'Inverter'};
function parse(raw){
 let s=raw.trim().toLowerCase().replace(/[০-৯]/g,c=>'০১২৩৪৫৬৭৮৯'.indexOf(c)).replace(/বিট/g,'bit').replace(/ফুল অ্যাডার/g,'full adder').replace(/অ্যাডার/g,'adder').replace(/যোগকারী/g,'adder').replace(/গুণক/g,'multiplier').replace(/অথবা/g,'or').replace(/[\s-]+/g,' ').replace(/[.,!]+$/,'').trim();
 let width=s.match(/\b(\d+)\s*bits?\b/);if(width)s=s.replace(width[0],' ');
 s=s.replace(/\b(?:please|make|design|generate|build|create|give|me|an?|the|unsigned|combinational|digital|circuit|logic|chip|verilog|rtl|for|ekta|ta|banai|banaye|banao|daw|dao|chai|koro|amar)\b|একটা|বানাও|দাও|চাই/g,' ').replace(/\s+/g,' ').trim();
 let types={half:/^half adder$/,full:/^(full adder( with (carry in and carry out|cin and cout|carry))?|adder with (carry in( and carry out)?|cin( and cout)?))$/,adder:/^(adder( with carry out)?|add|sum|jog)$/,sub:/^(subtractor|subtract|sub)$/,mul:/^(multiplier|multiply|product)$/,alu:/^alu( with add,? sub,? and,? or,? (and )?xor)?$/,enc:/^(msb (first )?)?priority encoder$/,mux:/^((2:1|2 to 1|2x1) )?(multiplexer|mux)$/,parity:/^(even )?parity( generator)?$/,majority:/^(majority( voter)?|voter)$/,compare:/^(comparator|compare)$/,xor:/^xor( gate)?$/,and:/^and( gate)?$/,or:/^or( gate)?$/,not:/^(not( gate)?|inverter)$/};
 let type=Object.keys(types).find(k=>types[k].test(s));
 check(type,'Unrecognized requirement. Choose a supported prompt in the guide, or switch to I/O pairs or a truth table. Extra constraints cannot be silently ignored.');
 let w=width?+width[1]:({half:1,full:1,majority:1,xor:1,and:1,or:1,not:1}[type]||8);
 check(w>=1&&w<=16,'Choose an unsigned width from 1 to 16 bits.');
 check(type!=='half'||w===1,'Half adder is 1 bit. Use “adder” for wider operands.');
 return {type,w}
}
function standard(raw,fast){
 const {type:t,w}=parse(raw),a=['a',w],b=['b',w],y=['y',w],k=Math.max(1,Math.ceil(Math.log2(w)));
 let ins=[a,b],outs=[y],fn,method='Bitwise logic',build;
 switch(t){
 case 'full':case 'half':case 'adder':
  if(t==='full')ins.push(['cin',1]);
  outs=[['sum',w],['cout',1]];fn=([a,b,c=0])=>[mod(a+b+c,w),Math.floor((a+b+c)/2**w)];
  build=({add},a,b,c=[0])=>add(a,b,c[0],fast);method=w===1?names[t]:fast?'Parallel prefix':'Ripple carry';break;
 case 'sub':
  outs=[['diff',w],['borrow',1]];fn=([a,b])=>[mod(a-b,w),+(a<b)];
  build=({add,inv},a,b)=>{let [d,[c]]=add(a,b.map(inv),1,fast);return [d,[inv(c)]]};method=fast?'Prefix subtraction':'Ripple subtraction';break;
 case 'mul':
  outs=[['product',2*w]];fn=([a,b])=>[a*b];method='Partial products';
  build=({fold,add,and},a,b)=>[fold((x,y)=>add(x,y,0,fast)[0],b.map((v,j)=>seq(2*w).map(i=>i<j||i>=j+w?0:and(a[i-j],v))))];break;
 case 'alu':
  ins.push(['op',3]);fn=([a,b,o])=>[mod([a+b,a-b,a&b,a|b,a^b][o]??0,w)];method='0 ADD · 1 SUB · 2 AND · 3 OR · 4 XOR · 5–7 zero';
  build=({add,inv,xor,and,or,mux},a,b,[p,q,r])=>{
   const sum=add(a,b.map(v=>xor(v,p)),p,fast)[0];
   return [a.map((v,i)=>mux(r,mux(q,sum[i],mux(p,and(v,b[i]),or(v,b[i]))),and(inv(or(p,q)),xor(v,b[i]))))]
  };break;
 case 'enc':
  ins=[['req',w]];outs=[['index',k],['valid',1]];fn=([a])=>[a?Math.floor(Math.log2(a)):0,+!!a];method='MSB priority';
  build=({or,and,inv,fold},a)=>{
   let hit=a.map((v,i)=>and(v,inv(fold(or,a.slice(i+1)))));
   return [seq(k).map(j=>fold(or,hit.filter((v,i)=>i>>j&1))),[fold(or,a)]]
  };break;
 case 'mux':
  ins.push(['sel',1]);fn=([a,b,s])=>[s?b:a];method='Select 0 → a, 1 → b';
  build=({mux},a,b,[s])=>[a.map((v,i)=>mux(s,v,b[i]))];break;
 case 'compare':
  outs=[['lt',1],['eq',1],['gt',1]];fn=([a,b])=>[+(a<b),+(a===b),+(a>b)];method='Unsigned comparison';
  build=({inv,add,fold,or,xor,and},a,b)=>{let ge=add(a,b.map(inv),1,fast)[1][0],eq=inv(fold(or,a.map((v,i)=>xor(v,b[i]))));return [[inv(ge)],[eq],[and(ge,inv(eq))]]};break;
 case 'parity':
  ins=[a];outs=[['parity',1]];fn=([a])=>[(a.toString(2).split('1').length-1)%2];method='Even parity bit';
  build=({fold,xor},a)=>[[fold(xor,a)]];break;
 case 'majority':
  ins.push(['c',w]);fn=([a,b,c])=>[(a&b)|(b&c)|(a&c)];
  build=({and,or},a,b,c)=>[a.map((v,i)=>or(and(v,b[i]),and(c[i],or(v,b[i]))))];break;
 case 'not': ins=[a];fn=([a])=>[mod(~a,w)];build=({inv},a)=>[a.map(inv)];break;
 default:fn=([x,y])=>[ops[t.toUpperCase()](x,y)];build=(g,a,b)=>[a.map((v,i)=>g[t](v,b[i]))]
 }
 let g=graph(ins,outs);
 return {...g.finish(build(g,...g.pins)),type:t,w,title:w+'-bit '+names[t],method,fn}
}
// Compare algebraic normal form, factored Shannon decompositions and two-level covers.
function table(spec,fast){
 const {n,m,rows}=spec;
 check(Number.isInteger(n)&&n>=1&&n<=6&&Number.isInteger(m)&&m>=1&&m<=4&&rows.length===2**n&&rows.every(r=>new RegExp('^[01]{'+m+'}$').test(r)),'Supply every binary output row, in ascending input order.');
 const ins=seq(n).map(i=>['abcdef'[i],1]),outs=seq(m).map(j=>['y'+j,1]);
 const fn=xs=>rows[parseInt(xs.join(''),2)].split('').map(Number);
 function candidate(kind,order){
  let g=graph(ins,outs),{inv,and,or,xor,mux,fold}=g,vs=g.pins.flat().reverse();
  function solve(col){
   if(col.every(v=>v===col[0]))return col[0];
   if(kind==='ANF'){
    let coef=col.slice();
    for(let i=0;i<n;i++)for(let j=0;j<coef.length;j++)if(j>>i&1)coef[j]^=coef[j^(1<<i)];
    return fold(xor,coef.flatMap((c,j)=>c?[fold(and,vs.filter((v,i)=>j>>i&1),1)]:[]))
   }
   if(kind==='SOP'){
    let minterms=seq(col.length).filter(i=>col[i]),cubes=minterms.map(i=>i.toString(2).padStart(n,'0')),primes=[];
    while(cubes.length){
     let next=new Set();
     for(const a of cubes){
      let merged=false;
      for(const b of cubes){
       let diff=seq(n).filter(i=>a[i]!==b[i]);
       if(diff.length===1){let i=diff[0];merged=true;next.add(a.slice(0,i)+'-'+a.slice(i+1))}
      }
      if(!merged)primes.push(a)
     }
     cubes=[...next]
    }
    let uncovered=minterms.map(i=>i.toString(2).padStart(n,'0')),terms=[];
    const match=(s,c)=>[...c].every((v,i)=>v==='-'||v===s[i]);
    while(uncovered.length){
     const score=c=>uncovered.filter(s=>match(s,c)).length*10+c.split('-').length;
     let c=primes.sort((a,b)=>score(b)-score(a))[0];
     terms.push(fold(and,[...c].reverse().flatMap((v,i)=>v==='-'?[]:[v==='1'?vs[i]:inv(vs[i])]),1));
     uncovered=uncovered.filter(s=>!match(s,c))
    }
    return fold(or,terms)
   }
   function shan(ids,k){
    if(ids.every(i=>col[i]===col[ids[0]]))return col[ids[0]];
    let bit=order[k],lo=shan(ids.filter(i=>!(i>>bit&1)),k+1),hi=shan(ids.filter(i=>i>>bit&1),k+1);
    if(inv(lo)===hi)return xor(vs[bit],lo);
    return mux(vs[bit],lo,hi)
   }
   return shan(seq(col.length),0)
  }
  let design=g.finish(seq(m).map(j=>[solve(rows.map(s=>+s[j]))]));
  return {...design,method:kind==='ANF'?'XOR polynomial':kind==='SOP'?'Sum of products':'Shannon expansion'}
 }
 let choices=[candidate('ANF'),candidate('SOP'),...seq(n).map(k=>candidate('MUX',seq(n).map(i=>(i+k)%n)))];
 if(n===3&&m===2&&rows.join('')==='0010100110010111'){
  let g=graph(ins,outs);choices.push({...g.finish(g.add(g.pins[0],g.pins[1],g.pins[2][0])),method:'Full adder factoring'})
 }
 choices.sort((a,b)=>fast?(a.depth-b.depth||a.gates.length-b.gates.length):(a.gates.length-b.gates.length||a.depth-b.depth));
 return {...choices[0],type:'table',title:n+' → '+m+' truth table',fn,choices:choices.map(c=>[c.method,c.gates.length,c.depth])}
}

// Bounded program synthesis. Enumerate unsigned expressions with up to two operations.
function infer(spec,fast){
 let {w,data}=spec;check(Number.isInteger(w)&&w>=1&&w<=16,'Set width to 1–16.');
 const seen=new Map(),rows=[];
 for(let line of data.trim().split('\n')){
  if(!line.trim())continue;
  const parts=line.trim().split(/[\s,→=]+/);
  check(parts.length===3&&parts.every(v=>/^\d+$/.test(v)&&+v<2**w),'Every line needs 3 unsigned decimals from 0 to '+(2**w-1)+', separated by spaces or commas.');
  const [a,b,y]=parts.map(Number),key=a+','+b;
  check(!seen.has(key)||seen.get(key)===y,'Contradictory outputs for '+key+'.');
  if(!seen.has(key))rows.push([a,b,y]);seen.set(key,y)
 }
 check(rows.length>=2&&rows.length<=256,'Use 2–256 distinct input pairs.');
 const mask=2**w-1;
 function atom(name,index){return {name,eval:(a,b)=>index===0?a:index===1?b:+name,build:g=>index<2?g.pins[index]:seq(w).map(j=>+name>>j&1)}}
 const base=[atom('a',0),atom('b',1),...[...new Set([0,1,mask,...[2,3,4,5,7,8,15].filter(x=>x<=mask)])].map(c=>atom(String(c),2))];
 const func={'+':(x,y)=>x+y,'-':(x,y)=>x-y,'^':(x,y)=>x^y,'&':(x,y)=>x&y,'|':(x,y)=>x|y};
 function combine(x,op,y){
  let f=func[op];return {name:'('+x.name+' '+op+' '+y.name+')',eval:(a,b)=>f(x.eval(a,b),y.eval(a,b))&mask,build:g=>{
   let l=x.build(g),r=y.build(g);
   if(op==='+'||op==='-')return g.add(l,op==='+'?r:r.map(g.inv),+(op==='-'),fast)[0];
   return l.map((v,i)=>g[{'&':'and','|':'or','^':'xor'}[op]](v,r[i]))
  }}
 }
 function extend(src,first){
  let list=[];
  for(const x of src){
   for(const op of Object.keys(func))for(const y of base){
    if(first&&x===base[1]&&y===base[0]&&op!=='-')continue;
    list.push(combine(x,op,y));
    if(op==='-'&&(!first||!base.slice(0,2).includes(y)))list.push(combine(y,op,x))
   }
   for(const shift of [1,-1,2,-2].filter(v=>Math.abs(v)<w)){
    list.push({name:'('+x.name+(shift>0?' << ':' >> ')+Math.abs(shift)+')',eval:(a,b)=>(shift>0?x.eval(a,b)<<shift:x.eval(a,b)>>>-shift)&mask,build:g=>{let bits=x.build(g);return seq(w).map(i=>bits[i-shift]??0)}})
   }
  }
  return list
 }
 let level=extend(base.slice(0,2),true),all=[...base,...level,...extend(level,false)];
 const matches=all.filter(e=>rows.every(([a,b,y])=>e.eval(a,b)===y));
 check(matches.length,'No match in the two-operation search. Check examples or use a truth table for arbitrary bit logic.');
 const ins=[['a',w],['b',w]],outs=[['y',w]];
 let best,expr;
 for(const e of matches){
  let g=graph(ins,outs),d=g.finish([e.build(g)]);
  const cost=d=>fast?d.depth*1e4+d.gates.length:d.gates.length*1e4+d.depth;
  if(!best||cost(d)<cost(best)||(cost(d)===cost(best)&&e.name.length<expr.name.length)){best=d;expr=e}
 }
 let probe=null,limit=Math.min(512,2**(2*w));
 for(let i=0;i<limit&&!probe;i++){
  let a=w<=4?i>>w:(i*173+1)&mask,b=w<=4?i&mask:(i*i+3*i)&mask;
  for(let e of matches){
   if(expr.eval(a,b)!==e.eval(a,b)){
    probe={a,b,y:expr.eval(a,b),other:e.eval(a,b),alt:e.name};break
   }
  }
 }
 return {...best,type:'pairs',w,title:w+'-bit inferred function',method:'y = '+expr.name,fn:([a,b])=>[expr.eval(a,b)],rows,probe,matched:matches.length,searched:all.length}
}
function verify(d){
 const widths=d.inputs.map(p=>p[1]),bits=widths.reduce((x,y)=>x+y),tests=[],seen=new Set();
 function test(xs,ys,source){
  if(seen.has(xs.join()))return;
  seen.add(xs.join());
  const actual=d.run(xs).ys;
  check(ys.length===actual.length&&ys.every((y,i)=>actual[i]===y),'Internal verification failed for '+xs.join(', '));
  tests.push({xs,ys,source})
 }
 if(d.rows)for(const [a,b,y] of d.rows)test([a,b],[y],'Given');
 const run=xs=>test(xs,d.fn(xs),d.rows?'Formula':'Spec');
 if(bits<=10){
  for(let i=0;i<2**bits;i++){let off=bits;run(widths.map(w=>{off-=w;return (i>>off)&(2**w-1)}))}
 }else{
  let state=1234567;
  function random(){state^=state<<13;state^=state>>>17;state^=state<<5;return state>>>0}
  function corners(xs){let w=widths[xs.length];if(!w)return run(xs);
   for(let v of new Set([0,1,2**w-1,2**(w-1),2**(w-1)-1]))corners([...xs,v])}
  corners([]);for(let i=0;i<256;i++)run(widths.map(w=>random()%2**w))
 }
 d.tests=tests;d.exhaustive=tests.length===2**bits;return d
}
function compile(s){
 if(s.mode!=='pairs'&&s.mode!=='table'){
  const project=(typeof module!=='undefined'?require('./projects.js'):Projects).compile(s);
  if(project)return project;
  const clock=(typeof module!=='undefined'?require('./clock.js'):Clocked).compile(s);
  if(clock)return clock
 }
 let fast=s.goal==='depth',d;
 if(s.mode==='table')d=table(s,fast);
 else if(s.mode==='pairs')d=infer(s,fast);
 else{
  // Restrict the search to feasible prompt architectures before ranking.
  let limits={},raw=s.text.replace(/[, ]+max(?:imum)? +(depth|gates) *(?:=|of)? *(\d+)\b/gi,(_,key,v)=>{
   key=key.toLowerCase();check(!(key in limits),'Specify each limit only once.');limits[key]=Number(v);return ' '
  });
  const a=standard(raw,false),b=standard(raw,true),all=[a,b];
  const valid=all.filter(x=>x.gates.length<=(limits.gates??Infinity)&&x.depth<=(limits.depth??Infinity));
  check(valid.length,'No generated architecture fits. Available (gates, depth) = '+[...new Set(all.map(x=>'('+x.gates.length+', '+x.depth+')'))].join(' or ')+'.');
  valid.sort((x,y)=>fast?x.depth-y.depth||x.gates.length-y.gates.length:x.gates.length-y.gates.length||x.depth-y.depth);
  d=valid[0];d.limits=limits;
  const alt=d===a?b:a;
  if(alt.gates.length!==d.gates.length||alt.depth!==d.depth)d.other={gates:alt.gates.length,depth:alt.depth,feasible:valid.includes(alt)}
 }
 verify(d);d.spec=s;d.name='bengal_'+d.type+(d.w?'_'+d.w:'');return d
}
function files(d){
 const {inputs,outputs,nodes,outs,name,tests}=d,ports=[...inputs,...outputs];
 const range=w=>w>1?'['+(w-1)+':0] ':'';
 const bit=(n,w,j)=>n+(w>1?'['+j+']':'');
 const ref=i=>{let n=nodes[i];return n.op==='const'?"1'b"+n.name:n.op==='pin'?bit(n.name,inputs.find(p=>p[0]===n.name)[1],n.bit):'n'+i};
 if(d.sequential){
  let base=files({...d,sequential:false,gates:[],outs:[],depth:null,tests:[]});
  base['vectors.csv']=[ports.map(p=>p[0]).join(',')+',reference',...tests.map(t=>[...t.xs,...t.ys,t.source].join(','))].join('\n')+'\n';
  base['design.v']=d.rtl;base['tb.sv']=d.tb;
  base['spec.json']=JSON.stringify({input:d.spec,module:name,sequential:true,inputs,outputs,clock:'clk rising',reset:'rst synchronous active high',parameters:d.config,state_bits:d.stateBits,method:d.method},null,2);
  base['README.txt']='Bengal Semi AI | '+d.title+'\n'+d.method+'\nRising-edge clock, active-high synchronous reset. Tests use a 10 ns cycle. Run bash run.sh in WSL for Icarus simulation before and after Yosys synthesis. The browser only compares behavioral models. No clock tree or physical implementation is assumed.\n';
  return base
 }
 let rtl=['// Bengal Semi AI | '+d.title+' | '+d.method,'module '+name+' (',ports.map(([n,w],i)=>'  '+(i<inputs.length?'input ':'output')+' wire '+range(w)+n).join(',\n'),');'];
 for(const i of d.gates){
  let {args,op}=nodes[i],rhs=op==='NOT'?'~'+ref(args[0]):args.map(ref).join({XOR:' ^ ',AND:' & ',OR:' | '}[op]);
  rtl.push('  wire n'+i+' = '+rhs+';')
 }
 outs.forEach((bits,i)=>bits.forEach((v,j)=>rtl.push('  assign '+bit(...outputs[i],j)+' = '+ref(v)+';')));
 rtl.push('endmodule','');
 let tb=['\x60timescale 1ns/1ps','module tb;',...ports.map(([n,w],i)=>'  '+(i<inputs.length?'reg ':'wire ')+range(w)+n+';'),'  '+name+' dut ('+ports.map(([n])=>'.'+n+'('+n+')').join(', ')+');','  initial begin'];
 const pack=p=>'{'+p.map(v=>v[0]).join(', ')+'}',lit=(vs,p)=>'{'+vs.map((v,i)=>p[i][1]+"'d"+v).join(', ')+'}';
 tests.forEach(({xs,ys},i)=>{tb.push('    '+pack(inputs)+' = '+lit(xs,inputs)+'; #1;', '    if ('+pack(outputs)+' !== '+lit(ys,outputs)+') $fatal(1, "FAIL vector '+(i+1)+' inputs '+xs.join(',')+', expected '+ys.join(',')+', got %b", '+pack(outputs)+');')});
 tb.push('    $display("PASS '+tests.length+' vectors");','    $finish;','  end','endmodule','');
 return {'design.v':rtl.join('\n'),'tb.sv':tb.join('\n'),'vectors.csv':[ports.map(p=>p[0]).join(',')+',reference',...tests.map(t=>[...t.xs,...t.ys,t.source].join(','))].join('\n')+'\n',
 'spec.json':JSON.stringify({input:d.spec,module:name,method:d.method,inputs,outputs,limits:d.limits,alternative:d.other,primitive_gates:d.gates.length,depth:d.depth,exhaustive:d.exhaustive,provided_examples:d.rows?.length,alternative_probe:d.probe,candidates:d.choices},null,2),
 'synth.ys':'read_verilog design.v\nsynth -top '+name+'\ncheck -assert\nstat\nwrite_verilog -noattr mapped.v\nwrite_json netlist.json\n',
 'run.sh':'#!/bin/sh\nset -eu\ncd "$(dirname "$0")"\niverilog -g2012 -s tb -o sim design.v tb.sv\nvvp sim\nyosys -l synthesis.log synth.ys\niverilog -g2012 -s tb -o sim_mapped mapped.v tb.sv\nvvp sim_mapped\n',
 'README.txt':'Bengal Semi AI | '+d.title+'\n'+d.method+'\n\nUbuntu / WSL:\nsudo apt install iverilog yosys\nbash run.sh\n\nThe script simulates RTL, synthesizes generic logic, then replays the same vectors on mapped.v. Inspect synthesis.log and netlist.json. All values are unsigned decimal. '+(d.rows?'Only Given rows are user examples. Formula rows check implementation consistency, not intent. Many functions may match. ':'')+'Counts are pre-synthesis primitives, not physical area or delay. No clock, layout, PDK or signoff is assumed.\n'}
}
return {compile,files,parse}
})();
if(typeof module!=='undefined')module.exports=Bengal;

