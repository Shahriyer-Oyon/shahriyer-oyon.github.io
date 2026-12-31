// Parameterized RTL projects. All names, widths and timing values are validated before emission.
'use strict';
const Projects=(()=>{
 const menu=['12-bit sensor chip with 8-word FIFO and threshold 2000','8-bit sensor controller threshold 140','8-bit signed MAC','16-bit scan chain','8-bit FIFO depth 16','16-bit RAM depth 32','UART TX 50 MHz 115200 baud','8-bit SPI master','10-bit PWM','4-lane INT4 dot product max delay 1 ns','RC low pass 1 kHz 10 nF'];
 function clean(s){
  return s.toLowerCase().replace(/[০-৯]/g,c=>'০১২৩৪৫৬৭৮৯'.indexOf(c))
   .replace(/বিটের|বিট/g,' bit ').replace(/সেন্সর কন্ট্রোলার/g,'sensor controller').replace(/সেন্সর/g,'sensor').replace(/কন্ট্রোলার/g,'controller').replace(/সাথে|সঙ্গে|সহ|ওয়ার্ডের|ওয়ার্ডের|শব্দের|চিপ|এবং|বিটের/g,x=>x.includes('র্ডের')||x==='শব্দের'?' words ':' ').replace(/ওয়ার্ড|ওয়ার্ড/g,' words ').replace(/বিটের/g,' bit ').replace(/ফিফো/g,'fifo').replace(/র‍?্?যাম/g,'ram').replace(/স্ক্যান চেইন/g,'scan chain').replace(/থ্রেশহোল্ড/g,'threshold')
   .replace(/বানিয়ে দাও|বানাও|দাও|চাই|একটা|একটি|তৈরি করো|তৈরি করে দাও|করে দাও|আমার জন্য|গভীরতা/g,x=>x==='গভীরতা'?'depth':' ')
   .replace(/\b(please|build|design|generate|give|me|an?|the|make|create|rtl|verilog|chip|circuit|module|ekta|akta|banai|banao|banaye|daw|dao|chai|koro|amar|jonno|diye|soho|sathe|er|ta|with|of|using|for|and|at)\b/g,' ')
   .replace(/\b(?:to )?store (\d+) (?:words|samples)\b/g,'depth $1').replace(/\b(?:alarm )?threshold (?:is )?(\d+)\b/g,'threshold $1').replace(/\b(?:a )?depth of (\d+)\b/g,'depth $1').replace(/[,.!।]+$/,'').replace(/[,=:]/g,' ').replace(/(\d)\s*-\s*(bit|lane|word)/g,'$1 $2').replace(/\s+/g,' ').trim()
 }
 function requireRange(x,lo,hi,label){
  if(!Number.isInteger(x)||x<lo||x>hi)throw Error(label+' must be '+lo+'–'+hi+'.')
  return x
 }
 function destination(raw){
  const s=clean(raw)
  const dot=s.match(/^(?:(\d+)\s*lanes? )?(?:signed )?int4 dot[ -]product(?: (\d+)\s*lanes?)?(?: (?:max(?:imum)? )?delay (\d+(?:\.\d+)?)\s*ns)?$/)
  if(dot){
   if(dot[1]&&dot[2])throw Error('Use one lane count.')
   const n=requireRange(+(dot[1]||dot[2]||4),2,8,'Parallel lanes'),delay=+(dot[3]||1)
   if(!Number.isFinite(delay)||delay<0.001||delay>1e6)throw Error('Choose a delay between 0.001 and 1000000 ns.')
   return '../platform/?lanes='+n+'&delay='+delay
  }
  const rc=s.match(/^rc low[ -]?pass(?: filter)?(?: cutoff)? (\d+(?:\.\d+)?)\s*(hz|khz|mhz) (\d+(?:\.\d+)?)\s*(pf|nf|uf|µf)$/)
  if(rc){
   const f=+rc[1]*({hz:1,khz:1000,mhz:1e6})[rc[2]],c=+rc[3]*({pf:.001,nf:1,uf:1000,'µf':1000})[rc[4]]
   if(!(f>=.001&&f<=1e12&&c>=1e-6&&c<=1e6))throw Error('Check filter frequency or capacitance.')
   return '../ai.html?hz='+f+'&nf='+c+'#analog'
  }
 }
 function parse(raw){
  let s=clean(raw)
  if(!/\b(fifo|ram|sram|mac|multiply[ -]accumulate|scan|sensor|uart|spi|pwm|pulse width modulation)\b/.test(s))return null
  let width,depth,threshold,clock,baud
  const get=(re,fn)=>{s=s.replace(re,(...a)=>{fn(...a);return ' '}).replace(/\s+/g,' ').trim()}
  get(/\b(\d+)\s*bits?\b/,(_,v)=>width=+v)
  get(/\b(?:depth\s*(\d+)|(\d+)\s*words?(?: deep)?|(\d+)\s*deep)\b/,(_,v,k,z)=>depth=+(v||k||z))
  get(/\b(?:threshold|limit)\s*(\d+)\b/,(_,v)=>threshold=+v)
  get(/\b(?:clock )?(\d+(?:\.\d+)?)\s*(mhz|khz|hz)(?: clock)?\b/,(_,v,u)=>clock=+v*({mhz:1e6,khz:1e3,hz:1})[u])
  get(/\b(?:(\d+)\s*(?:baud|bps)|baud(?: rate)? (\d+))\b/,(_,a,b)=>baud=+(a||b))
  const names={
   fifo:/^(?:synchronous |sync )?fifo(?: buffer)?$/,
   ram:/^(?:synchronous |sync )?(?:single[ -]port )?(?:s?ram)$/,
   mac:/^(?:signed |unsigned )?(?:mac|multiply[ -]accumulate)(?: unit)?$/,
   scan:/^(?:dft )?scan (?:chain|register)$/,
   logger:/^(?:sensor(?: controller| monitor| processor)? fifo(?: buffer)?|sensor (?:event )?logger(?: fifo)?)$/,
   sensor:/^sensor(?: controller| monitor| processor)?$/,
   pwm:/^(?:pwm|pulse width modulation)(?: generator| controller)?$/,
   uart:/^uart(?: tx| transmitter)?(?: 8n1)?$/,
   spi:/^spi(?: master)?(?: mode 0)?$/
  }
  const kind=Object.keys(names).find(k=>names[k].test(s))
  if(!kind)throw Error('Unrecognized project option. Use a project example in Guide and change its numeric parameters.')
  const w=requireRange(width??8,kind==='uart'?8:kind==='fifo'?1:2,kind==='uart'?8:16,'Bit width')
  if(!['sensor','logger'].includes(kind)&&threshold!==undefined)throw Error('Only the sensor controller has a threshold.')
  if(kind!=='uart'&&(clock!==undefined||baud!==undefined))throw Error('Clock and baud settings apply to UART TX.')
  if(!['ram','fifo','logger'].includes(kind)&&depth!==undefined)throw Error('Use depth with RAM or FIFO.')
  if(['ram','fifo','logger'].includes(kind)){
   depth=depth??(kind==='ram'?16:4)
   if(![2,4,8,16,32,64,128,256].includes(depth))throw Error('Choose a power-of-two depth from 2 to 256.')
  }
  if(['sensor','logger'].includes(kind))threshold=requireRange(threshold??2**(w-1),0,2**w-1,'Threshold')
  if(kind==='uart'){
   clock=requireRange(clock??50000000,1,1e9,'Clock in Hz')
   baud=requireRange(baud??115200,1,1e8,'Baud')
   const ticks=requireRange(Math.round(clock/baud),2,20000,'Clocks per bit')
   if(Math.abs(clock/ticks/baud-1)>.02)throw Error('Baud error exceeds 2%. Choose another clock or baud rate.')
  }
  return {kind,w,depth,threshold,clock,baud,signed:kind==='mac'&&s.startsWith('signed ')}
 }
 const range=b=>b>1?'['+(b-1)+':0] ':''
 function compile(spec){
  const config=parse(spec.text)
  if(!config)return null
  const {kind,w,depth:n,threshold,clock,baud,signed}=config,mod=2**w,mask=mod-1,bits=Math.log2(n)
  let inputs=[['rst',1]],outputs,method,body,title,stateBits,init,step,observe,reference,directed=[]
  const wires=new Set()
  let suffix=String(w)
  const push=(...vs)=>directed.push([0,...vs])
  let dependencies=''
  if(kind==='logger'){
   const sensor=compile({mode:'prompt',text:w+'-bit sensor controller threshold '+threshold})
   const buffer=compile({mode:'prompt',text:w+'-bit FIFO depth '+n})
   suffix+='x'+n+'_t'+threshold
   title=w+'-bit event logger'
   inputs.push(['valid',1],['sample',w],['pop',1])
   outputs=[['q',w],['alarm',1],['events',8],['full',1],['empty',1]]
   outputs.forEach(([key])=>wires.add(key))
   method='Samples ≥ '+threshold+' trigger the alarm and increment the saturating count. Each hit enters the '+n+'-word FIFO on the next clock. Full buffers discard writes even on a simultaneous pop. Q holds the last popped sample.'
   stateBits=sensor.stateBits+buffer.stateBits
   body=`  wire ${range(w)}captured;
  ${sensor.name} monitor(
    .clk(clk), .rst(rst), .valid(valid), .sample(sample),
    .q(captured), .alarm(alarm), .events(events)
  );
  ${buffer.name} storage(
    .clk(clk), .rst(rst), .push(alarm), .pop(pop),
    .din(captured), .q(q), .full(full), .empty(empty)
  );`
   dependencies='\n'+sensor.rtl+'\n'+buffer.rtl
   init=()=>[sensor.init(),buffer.init()]
   step=([a,b],[r,v,s,t])=>[sensor.step(a,[r,v,s]),buffer.step(b,[r,a[1],t,a[0]])]
   observe=([a,b])=>[b.q,a[1],a[2],+(b.count===n),+!b.count]
   let queue=[],pending=null,total=0,last=0
   reference=([r,v,s,pop])=>{
    if(r){queue=[];total=0;last=0;pending=null}
    else{
     const space=queue.length<n
     if(pop&&queue.length)last=queue.shift()
     if(space&&pending!==null)queue.push(pending)
     pending=v&&s>=threshold?s:null
     if(pending!==null)total++
    }
    return [last,+(pending!==null),Math.min(255,total),+(queue.length===n),+!queue.length]
   }
   push(1,threshold,0);push(0,0,0);push(1,Math.max(0,threshold-1),1)
   for(let i=0;i<n+3;i++)push(1,mask-i%(mask-threshold+1),0)
   for(let i=0;i<n+2;i++)push(0,0,1)
  }else if(kind==='fifo'){

   suffix+='x'+n;title=w+'-bit FIFO × '+n
   inputs.push(['push',1],['pop',1],['din',w]);outputs=[['q',w],['full',1],['empty',1]];wires.add('full');wires.add('empty')
   stateBits=n*w+w+3*bits+1
   method=n+' words · Full rejects push, empty rejects pop. Q holds the last popped word.'
   body=`  reg ${range(w)}mem[0:${n-1}];
  reg ${range(bits)}rd, wr;
  reg [${bits}:0] used;
  assign full = used == ${n};
  assign empty = used == 0;
  wire put = push && !full;
  wire take = pop && !empty;
  always @(posedge clk) begin
    if (rst) begin rd<=0; wr<=0; used<=0; q<=0; end
    else begin
      if (put) begin mem[wr]<=din; wr<=wr+1'b1; end
      if (take) begin q<=mem[rd]; rd<=rd+1'b1; end
      if (put && !take) used<=used+1'b1;
      if (take && !put) used<=used-1'b1;
    end
  end`
   init=()=>({buf:[],head:0,tail:0,count:0,q:0})
   step=(x,[r,p,t,d])=>{
    if(r)return init()
    const y={...x,buf:x.buf.slice()}
    if(p&&x.count<n){y.buf[x.tail]=d;y.tail=(x.tail+1)%n;y.count++}
    if(t&&x.count){y.q=x.buf[x.head];y.head=(x.head+1)%n;y.count--}
    return y
   }
   observe=x=>[x.q,+(x.count===n),+!x.count]
   let queue=[],last=0
   reference=([r,p,t,d])=>{
    if(r){queue=[];last=0}
    else{const space=queue.length<n;if(t&&queue.length)last=queue.shift();if(space&&p)queue.push(d)}
    return [last,+(queue.length===n),+!queue.length]
   }
   for(let i=0;i<n+2;i++)push(1,0,i%mod)
   push(1,1,0)
   for(let i=0;i<n+2;i++)push(0,1,0)
  }else if(kind==='ram'){
   suffix+='x'+n;title=w+'-bit RAM × '+n
   inputs.push(['we',1],['addr',bits],['din',w]);outputs=[['q',w]]
   stateBits=w*(n+1)
   method=n+' words · Single port, synchronous read before write. Reset clears all words. Register-based memory.'
   body=`  reg ${range(w)}mem[0:${n-1}];
  integer i;
  always @(posedge clk) begin
    if (rst) begin
      q<=0;
      for (i=0;i<${n};i=i+1) mem[i]<=0;
    end else begin
      q<=mem[addr];
      if (we) mem[addr]<=din;
    end
  end`
   init=()=>({q:0,mem:Array(n).fill(0)})
   step=(x,[r,we,a,v])=>r?init():{q:x.mem[a],mem:we?x.mem.map((m,i)=>i===a?v:m):x.mem}
   observe=x=>[x.q]
   let bytes={}
   reference=([r,we,a,v])=>{if(r){bytes={};return [0]}const q=bytes[a]??0;if(we)bytes[a]=v;return [q]}
   for(let i=0;i<n;i++)push(1,i,(i+2)%mod)
   for(let i=n-1;i>=0;i--)push(0,i,0)
  }else if(kind==='mac'){
   suffix+=signed?'_s':'_u';title=w+'-bit '+(signed?'signed ':'')+'MAC'
   const aw=w*2+4,wrap=2**aw
   inputs.push(['en',1],['a',w],['b',w]);outputs=[['acc',aw]];stateBits=aw
   method=(signed?'Signed two’s complement · Inputs and ACC display unsigned bit patterns. ':'Unsigned · ')+aw+'-bit accumulator wraps on overflow. EN adds A × B.'
   body=`  wire ${signed?'signed ':''}${range(w*2)}product = ${signed?'$signed(a) * $signed(b)':'a * b'};
  always @(posedge clk) begin
    if (rst) acc<=0;
    else if (en) acc<=acc + {${signed?'{4{product['+(w*2-1)+']}}':"4'b0"},product};
  end`
   const value=x=>signed&&x>=mod/2?x-mod:x
   init=()=>0;step=(x,[r,en,a,b])=>r?0:en?(x+value(a)*value(b)+wrap)%wrap:x;observe=x=>[x]
   let acc=0n
   const cast=v=>signed?BigInt.asIntN(w,BigInt(v)):BigInt(v)
   reference=([r,en,a,b])=>{if(r)acc=0n;else if(en)acc+=cast(a)*cast(b);return [Number(BigInt.asUintN(aw,acc))]}
   push(1,mask,2);push(0,1,1);push(1,mod/2,mod/2)
   for(let i=0;i<70;i++)push(1,mask,mask)
  }else if(kind==='scan'){
   title=w+'-bit scan chain';inputs.push(['shift',1],['sin',1],['din',w]);outputs=[['q',w],['sout',1]];wires.add('sout');stateBits=w
   method='Parallel capture when SHIFT=0. When high, shift SIN into bit 0. Read SOUT before each edge.'
   body=`  assign sout = q[${w-1}];
  always @(posedge clk) begin
    if (rst) q<=0;
    else if (shift) q<={q[${w-2}:0],sin};
    else q<=din;
  end`
   init=()=>0;step=(x,[r,sh,b,d])=>r?0:sh?(x*2+b)%mod:d;observe=x=>[x,x>>>(w-1)]
   let word=''
   reference=([r,sh,b,d])=>{word=r?'0'.repeat(w):sh?word.slice(1)+b:d.toString(2).padStart(w,'0');return [parseInt(word,2),+word[0]]}
   push(0,0,0xaaaa&mask)
   for(let i=0;i<=w;i++)push(1,i%2,0)
  }else if(kind==='sensor'){
   suffix+='_t'+threshold;title=w+'-bit sensor core'
   inputs.push(['valid',1],['sample',w]);outputs=[['q',w],['alarm',1],['events',8]];stateBits=w+9
   method='Valid samples ≥ '+threshold+' assert ALARM for that cycle. Q holds the last valid sample. Event count saturates at 255.'
   body=`  wire hit = valid && (sample >= ${w}'d${threshold});
  always @(posedge clk) begin
    if (rst) begin q<=0; alarm<=0; events<=0; end
    else begin
      if (valid) q<=sample;
      alarm<=hit;
      if (hit && events != 8'hff) events<=events+1'b1;
    end
  end`
   init=()=>[0,0,0]
   step=([q,_,count],[r,v,d])=>r?init():[v?d:q,+(v&&d>=threshold),Math.min(255,count+ +(v&&d>=threshold))]
   observe=x=>x
   let history=[]
   reference=([r,v,d])=>{if(r)history=[];else if(v)history.push(d);return [history.at(-1)??0,+(!r&&v&&d>=threshold),Math.min(255,history.filter(x=>x>=threshold).length)]}
   push(1,Math.max(0,threshold-1));push(1,threshold);push(0,mask)
   for(let i=0;i<256;i++)push(1,mask)
  }else if(kind==='pwm'){
   title=w+'-bit PWM';inputs.push(['duty',w]);outputs=[['phase',w],['pwm',1]];stateBits=w+1
   method='Duty ratio = DUTY / '+mod+'. Registered PWM compares the pre-edge phase. One period lasts '+mod+' clocks.'
   body=`  always @(posedge clk) begin
    if (rst) begin phase<=0; pwm<=0; end
    else begin phase<=phase+1'b1; pwm<=phase<duty; end
  end`
   init=()=>[0,0];step=([q],[r,d])=>r?init():[(q+1)%mod,+(q<d)];observe=x=>x
   let count=0
   reference=([r,d])=>{if(r){count=0;return [0,0]}const high=+(count%mod<d);return [++count&mask,high]}
   for(let i=0;i<Math.min(128,mod+1);i++)push(Math.min(32,mod/2))
  }else if(kind==='spi'){
   title=w+'-bit SPI master'
   inputs.push(['start',1],['din',w],['miso',1])
   outputs=[['cs_n',1],['sclk',1],['mosi',1],['rx',w]];wires.add('mosi')
   const countBits=Math.ceil(Math.log2(w+1));stateBits=w*2+countBits+2
   method='Mode 0, MSB first. SCLK = CLK/2. Pulse START while idle. Sample MISO on each rising SCLK edge. RX is complete when CS_N returns high.'
   body=`  reg ${range(w)}tx;
  reg ${range(countBits)}left;
  assign mosi = tx[${w-1}];
  always @(posedge clk) begin
    if (rst) begin cs_n<=1; sclk<=0; tx<=0; rx<=0; left<=0; end
    else if (cs_n) begin
      if (start) begin cs_n<=0; tx<=din; rx<=0; left<=${w}; end
    end else if (!sclk) begin
      sclk<=1; rx<={rx[${w-2}:0],miso};
    end else begin
      sclk<=0; tx<=tx<<1; left<=left-1'b1;
      if (left==1) cs_n<=1;
    end
  end`
   init=()=>[0,0,0,0]
   step=([left,clk,tx,rx],[r,start,d,m])=>r?init():!left?(start?[w,0,d,0]:[0,0,0,rx]):clk?[left-1,0,(tx*2)%mod,rx]:[left,1,tx,(rx*2+m)%mod]
   observe=([left,clk,tx,rx])=>[+!left,clk,tx>>>(w-1),rx]
   let word='',received=0,tick=-1
   reference=([r,go,d,m])=>{
    if(r){tick=-1;received=0}
    else if(tick<0){if(go){word=d.toString(2).padStart(w,'0');tick=0;received=0}}
    else{tick++;if(tick%2)received=received*2+m;if(tick===2*w)tick=-1}
    return tick<0?[1,0,0,received]:[0,tick%2,+word[Math.floor(tick/2)],received]
   }
   push(1,0x5a5a&mask,0);for(let i=0;i<w*2;i++)push(0,0,(i>>1)%2)
  }else{
   const div=Math.round(clock/baud),cb=Math.ceil(Math.log2(div))
   title='UART TX · 8N1';suffix+='_div'+div
   inputs.push(['start',1],['din',8]);outputs=[['tx',1],['busy',1]]
   method=clock+' Hz clock · '+div+' clocks per bit · '+(clock/div).toFixed(2)+' baud actual. Pulse START for one edge. LSB first, no parity, one stop bit.'
   stateBits=cb+15
   body=`  reg ${range(cb)}ticks;
  reg [3:0] left;
  reg [8:0] frame;
  always @(posedge clk) begin
    if (rst) begin tx<=1; busy<=0; ticks<=0; left<=0; frame<=0; end
    else if (!busy) begin
      if (start) begin
        tx<=0; busy<=1; ticks<=${div-1}; left<=9; frame<={1'b1,din};
      end
    end else if (ticks!=0) ticks<=ticks-1'b1;
    else if (left==0) begin tx<=1; busy<=0; end
    else begin
      tx<=frame[0]; frame<={1'b1,frame[8:1]}; left<=left-1'b1; ticks<=${div-1};
    end
  end`
   init=()=>[1,0,0,0,0]
   step=([tx,busy,t,left,f],[r,start,v])=>r?init():!busy?(start?[0,1,div-1,9,256+v]:init()):t?[tx,1,t-1,left,f]:left?[f&1,1,div-1,left-1,256+(f>>1)]:init()
   observe=x=>x.slice(0,2)
   let frame=[],i=0
   reference=([r,start,d])=>{
    if(r){frame=[];i=0}
    else if(i>=frame.length*div&&start){frame=[0,...d.toString(2).padStart(8,'0').split('').reverse().map(Number),1];i=0}
    return i<frame.length*div?[frame[Math.floor(i++/div)],1]:[1,0]
   }
   push(1,165)
   for(let i=0;i<div*10+1;i++)push(0,0)
  }
  const tests=[]
  let x=init(),seed=5781
  function cycle(xs){
   x=step(x,xs)
   const ys=observe(x)
   if(ys.join()!==reference(xs).join()||ys.some((v,i)=>!Number.isInteger(v)||v<0||v>=2**outputs[i][1]))throw Error('Reference model discrepancy')
   tests.push({xs,ys,source:'Edge '+(tests.length+1)})
  }
  const reset=()=>cycle(inputs.map((p,i)=>+(i===0)))
  reset();directed.forEach(cycle)
  for(let i=0;i<128;i++){
   if(i===63)reset()
   cycle(inputs.map(([,b],j)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return j?seed>>>(32-b):0}))
  }
  const name='bengal_'+kind+'_'+suffix,ports=[...inputs,...outputs]
  const rtl='// Bengal Semi | '+title+'\n// '+method+'\nmodule '+name+' (\n  input wire clk,\n'+ports.map(([k,b],i)=>'  '+(i<inputs.length?'input wire ':wires.has(k)?'output wire ':'output reg ')+range(b)+k).join(',\n')+'\n);\n'+body+'\nendmodule\n'+dependencies
  const pack=a=>'{'+a.map(p=>p[0]).join(',')+'}',lit=(a,vs)=>'{'+vs.map((v,i)=>a[i][1]+"'d"+v).join(',')+'}'
  let tb='\x60timescale 1ns/1ps\nmodule tb;\n  reg clk;\n  integer cycle;\n'+ports.map(([k,b],i)=>'  '+(i<inputs.length?'reg ':'wire ')+range(b)+k+';').join('\n')+'\n  '+name+' dut(clk, '+ports.map(p=>p[0]).join(', ')+');\n  initial begin\n    clk=0; cycle=0;\n'
  // Combine consecutive identical observations so long serial frames stay compact.
  for(let i=0;i<tests.length;){
   const {xs,ys}=tests[i]
   let j=i+1
   while(j<tests.length&&tests[j].xs.join()===xs.join()&&tests[j].ys.join()===ys.join())j++
   tb+='    '+pack(inputs)+' = '+lit(inputs,xs)+';\n    repeat ('+(j-i)+') begin\n      #4; clk=1; cycle=cycle+1; #1;\n      if ('+pack(outputs)+' !== '+lit(outputs,ys)+') $fatal(1,"FAIL edge %d",cycle);\n      #5; clk=0;\n    end\n'
   i=j
  }
  tb+='    $display("PASS '+tests.length+' vectors");\n    $finish;\n  end\nendmodule\n'
  let live=init(),ticks=0
  return {name,config,inputs,outputs,method,stateBits,spec,title,sequential:true,type:kind,rtl,tb,tests,init,step,observe,tick(v){live=step(live,v);ticks++},restart(){live=init();ticks=0},run(){return {ys:observe(live),ticks}},get ticks(){return ticks}}
 }
 return {menu,compile,parse,destination}
})()
if(typeof module!=='undefined')module.exports=Projects

