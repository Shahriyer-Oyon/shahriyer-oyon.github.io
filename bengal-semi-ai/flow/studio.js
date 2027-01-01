'use strict';
const $=s=>document.querySelector(s),text=(s,t)=>$(s).textContent=t;
const canvas=$('#graph'),ctx=canvas.getContext('2d'),cache=new Map();
const get=async(path,binary=false)=>{
 if(!cache.has(path)){
  const r=await fetch(path);if(!r.ok)throw Error('Could not load '+path+'. Please retry.');
  cache.set(path,binary?new Uint8Array(await r.arrayBuffer()):await r.text())
 }
 return cache.get(path)
};
const palette=['#405468','#d9a95d','#89c2c1','#41a3f6','#56dec2','#f8c46e','#d78ad8','#f6fcff'];
let mode,custom,project,version=0,scene,zoom=1,dx=0,dy=0,drag,activeWorker;
function el(tag,str){let n=document.createElement(tag);n.textContent=str;return n}
function pairs(id,rows){
 $(id).replaceChildren(...rows.map(([name,value])=>{
  let div=el('div','');div.className='item';div.append(el('span',name),el('b',value));return div
 }))
}
function stats(rows){
 $('#numbers').replaceChildren(...rows.map(([name,value])=>{
  let div=el('div',name);div.prepend(el('strong',value));return div
 }))
}
function keys(names,colors){
 $('#keys').replaceChildren(...names.map((name,i)=>{
  let span=el('span',name),dot=el('i','');dot.style.background=colors[i];span.prepend(dot);return span
 }))
}
function draw(){
 if(!scene)return;
 const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(devicePixelRatio||1,2);
 canvas.width=w*r;canvas.height=h*r;ctx.scale(r,r);
 ctx.lineWidth=1;ctx.strokeStyle='#11233a';ctx.beginPath();
 for(let i=0;i<w;i+=28){ctx.moveTo(i,0);ctx.lineTo(i,h)}
 for(let i=0;i<h;i+=28){ctx.moveTo(0,i);ctx.lineTo(w,i)}
 ctx.stroke();
 if(scene.rows){
  const {rows,units}=scene,x0=rows[0][0],x1=rows.at(-1)[0],ys=rows.flatMap(row=>[row[1],row[2]]);
  let lo=Math.min(...ys),hi=Math.max(...ys);if(hi-lo<1e-8){lo--;hi++}
  const X=x=>62+(w-85)*(x-x0)/(x1-x0),Y=y=>h-49-(h-78)*(y-lo)/(hi-lo);
  ctx.font='11px monospace';ctx.textAlign='right';ctx.strokeStyle='#29405a';ctx.fillStyle='#bad0e4';
  for(let i=0;i<=4;i++){
   let v=lo+i*(hi-lo)/4,y=Y(v);ctx.fillText(+v.toPrecision(3),55,y+4);
   ctx.beginPath();ctx.moveTo(62,y);ctx.lineTo(w-23,y);ctx.stroke()
  }
  ctx.textAlign='center';for(let i=0;i<=4;i++){let v=x0+i*(x1-x0)/4;ctx.fillText(+v.toPrecision(3),X(v),h-30)}
  ctx.fillText(units[0],w/2,h-9);
  for(const s of [1,2]){
   ctx.beginPath();ctx.lineWidth=s===1?2.5:1.75;ctx.strokeStyle=s===1?'#5ce2ca':'#ffbf59';
   ctx.setLineDash(s===2?[6,5]:[]);rows.forEach(row=>ctx.lineTo(X(row[0]),Y(row[s])));ctx.stroke()
  }
  return
 }
 const {width,height,boxes}=scene,scale=Math.min((w-32)/width,(h-28)/height)*zoom;
 ctx.translate(w/2+dx,h/2+dy);ctx.scale(scale,-scale);ctx.translate(-width/2,-height/2);
 ctx.strokeStyle='#55748c';ctx.lineWidth=1/scale;ctx.strokeRect(0,0,width,height);
 for(const [color,x,y,a,b] of boxes){
  ctx.fillStyle=palette[color];ctx.fillRect(x,y,Math.max(a-x,0.65/scale),Math.max(b-y,0.65/scale));
  if(color<2){ctx.strokeStyle='#071425';ctx.strokeRect(x,y,a-x,b-y)}
 }
}
function reset(){zoom=1;dx=dy=0;draw()}
$('#fit').onclick=reset;
for(const [id,m] of [['#in',1.45],['#out',1/1.45]])$(id).onclick=()=>{const z=Math.max(1,Math.min(50,zoom*m));dx*=z/zoom;dy*=z/zoom;zoom=z;draw()};
canvas.onpointerdown=e=>{if(!scene||scene.rows)return;canvas.setPointerCapture(e.pointerId);drag=[e.clientX-dx,e.clientY-dy]};
canvas.onpointermove=e=>{if(!drag)return;dx=e.clientX-drag[0];dy=e.clientY-drag[1];draw()};
canvas.onlostpointercapture=()=>drag=null;
new ResizeObserver(draw).observe(canvas);
function dirty(){
 version++;project=null;activeWorker?.terminate();activeWorker=null;
 for(const id of ['#results','#explain','#review'])$(id).classList.add('dim');
 $('#reviewBox').hidden=true;$('#exports').hidden=true;$('#error').hidden=true;
 $('#generate').disabled=false
}
function error(msg){text('#error',msg);$('#error').hidden=false}
function field(name,value,min,max,step='any'){
 return `<label>${name}<input required type="number" value="${value}" min="${min}" max="${max}" step="${step}"></label>`
}
function select(key,request='',initial){
 if(!['soc','logic',...Object.keys(Signals.fields)].includes(key))key='soc';
 mode=key;custom=initial;
 for(const btn of document.querySelectorAll('#tabs button'))btn.setAttribute('aria-pressed',String(btn.dataset.mode===key));
 let content='',clock=field('Target period · ns',20,0.1,100000);
 if(key==='soc'){
  content='<h3>Delta-8</h3><p>Inspect a routed 8-bit processor with instruction ROM, scratch RAM, GPIO, sensor interrupt and PWM. Set a new target for a separate implementation run.</p>'+clock;
 }else if(key==='logic'){
  content='<h3>Digital ASIC</h3><label class="full">Circuit<input id="circuit" maxlength="400" required></label><div id="examples">'+['4-bit adder','4-bit ALU','8-bit multiplier','8-bit FIFO depth 8'].map(n=>'<button type="button">'+n+'</button>').join('')+'</div><label>Logic goal<select id="goal"><option value="size">Fewer gates</option><option value="depth">Lower depth</option></select></label>'+clock
 }else{
  const [title,...fields]=Signals.fields[key],bits=Number(request.match(/(\d+)[ -]*bit/i)?.[1]);
  const q=request.toLowerCase(),pick=pattern=>{const m=q.match(pattern);return m?Number(m[1]):undefined};
  const mhz=q=>{const m=q.match(/(\d+(?:\.\d+)?)\s*([gmk]?)hz/);return m?Number(m[1])*({g:1000,m:1,k:.001,'':1e-6}[m[2]]):undefined};
  let params={
   'Resolution · bits':bits||undefined,'Reference · V':pick(/(?:vref|reference)\s*=?\s*([\d.]+)/),
   'Sample · V':pick(/(?:vin|input|sample)\s*=?\s*([\d.]+)/),
   'Input code':pick(/code\s*=?\s*(\d+)/)??(bits?Math.min(153,2**bits-1):undefined),
   'Supply · V':pick(/([\d.]+)\s*v\b/),'Divider N':pick(/\b(?:n|divider)\s*=?\s*(\d+)/),
   'Inductor · nH':pick(/([\d.]+)\s*nh\b/),'Capacitor · pF':pick(/([\d.]+)\s*pf\b/),
   'Load · Ω':pick(/([\d.]+)\s*(ohm|Ω)/),'Reference · MHz':mhz(q),
   'RF · MHz':mhz(q.split(/\blo\b/)[0]),'LO · MHz':mhz(q.split(/\blo\b/)[1]||''),
   'Sample rate · MS/s':pick(/([\d.]+)\s*ms\/s/)
  };
  content='<h3>'+title+'</h3>'+fields.map(([n,v,...rest])=>field(n,params[n]??v,...rest)).join('')+(key==='adc'?clock:'')
 }
 $('#options').innerHTML=content;
 if(request&&key!=='logic')$('#options').append(el('p',key==='soc'?'This opens the fixed Delta-8 reference.':'Only the values shown here are applied. Review defaults before export.'));
 if(key==='logic'){
  $('#circuit').value=initial?.text||(initial?'Imported truth table or examples':request||'4-bit adder');
  $('#goal').value=initial?.goal==='depth'?'depth':'size';
  $('#circuit').oninput=()=>custom=null;
  for(const btn of document.querySelectorAll('#examples button'))btn.onclick=()=>{custom=null;$('#circuit').value=btn.textContent;generate()}
 }
 text('#generate',key==='soc'?'Prepare new run':key==='logic'?'Build design':'Run model');
 dirty();
 if($('#setup').checkValidity())generate();else error('Enter a value within the supported range. Resolution is 2–12 bits.')
}
function instructions(physical){
 $('#reviewBox').hidden=!physical;text('#reviewTitle',physical?'Run the full toolchain locally':'Reproduce the model');
 let items=physical?[
 ['01   Prepare','Unzip the project in a LibreLane 3.1.1 environment with Icarus Verilog. Check the clock, die area and I/O assumptions in config.json.'],
 ['02   Implement','Run python3 implement.py. It simulates the RTL, then requests SKY130A placement, clock tree, routing, timing repair, extraction, DRC and LVS. Up to three densities are tried at a fixed clock.'],
 ['03   Review','Load review-*.json here. Check corner reports and constraints independently. Final release also requires approved decks, pad and ESD design, power integrity, packaging and foundry review.']
 ]:[
 ['01   Set inputs','Change a parameter and run the model again. The plot is calculated in your browser.'],
 ['02   Inspect','Download the sweep CSV and assumptions. '+(mode==='pll'?'Run python3 loop.py for the sampled response.':'Run the SPICE deck with ngspice -b '+mode+'.cir or launch the WebAssembly simulator above.')],
 ['03   Validate','Replace ideal devices with qualified models. Check operating conditions, noise, process corners and the extracted layout before relying on the circuit.']
 ];
 $('#instructions').replaceChildren(...items.map(([a,b])=>{let p=el('p',b);p.prepend(el('b',a));return p}));
 text('#summary','No external run loaded.');$('#report').value='';$('#matrix').replaceChildren()
}
async function generate(){
 dirty();const token=version,key=mode;
 const values=Array.from(document.querySelectorAll('#setup input[type=number]'),n=>n.valueAsNumber);
 const digital=key==='logic'||key==='soc',physical=digital||key==='adc';
 let files={},title,part,name,note,kind,metrics,details,view,labels,colors=palette,top,scan=false,hint,checks;
 $('#generate').disabled=true;
 try{
  if(key==='soc'){
   const [rtl,tb,map]=await Promise.all([get('soc.v'),get('soc_tb.sv'),get('delta8.bin?rev=b',true)]);
   files={'design.v':rtl,'tb.sv':tb};top='delta8';
   const data=new DataView(map.buffer);let boxes=[];
   for(let i=0;i<data.byteLength;i+=9)boxes.push([map[i],...[1,3,5,7].map(offset=>data.getUint16(i+offset,true)*5)]);
   view={boxes,width:124000,height:124000};
   labels=['Logic','Register','LI','M1','M2','M3','M4'];
   title='Delta-8  /  Routed core · Rev B';part='SKY130 HD · 124 × 124 µm · reference';
   metrics=[['Logic + clock',357],['Signal wire','5.781 mm'],['Vias','2,069']];
   name='Inside the reference core';kind='Verilator   /   Yosys   /   OpenROAD   /   KLayout';
   note='The fixed ROM moves sensor samples through RAM to GPIO. The timer drives PWM and an interrupt flags samples at or above 128. The viewer shows the routed core without physical fillers or taps. The four timing runs share a single nominal RC extraction. The original layout has a substrate mismatch. Changing the clock target affects your new project only.';
   details=[['Verilator self-check','2,048 cycles passed'],['Yosys mapping','350 cells'],['GDS vs DEF','365 signal nets matched'],['Scan variant · pre-layout','48 flops · 464 shifts checked'],['Minimum setup · SS','+14.2588 ns'],['Minimum hold · FF 100 °C','+0.2678 ns'],['Router violations','114 → 36 → 35 → 0'],['Open DRC deck','0 violations'],['LVS · original GDS','VNB / VGND mismatch'],['Foundry release','On hold']];
   hint='Rev B includes GDSII, DEF, SPEF, netlists and test logs for a 20 ns clock. Zoom or drag to inspect the core.'
  }else if(key==='logic'){
   const d=Bengal.compile(custom?{...custom,goal:$('#goal').value}:{mode:'prompt',text:$('#circuit').value.trim(),goal:$('#goal').value});
   files=Bengal.files(d);top=d.name;name=d.title;kind='Logic implementation';part=d.name;
   details=[['Reference tests',d.tests.length+(d.exhaustive?' · exhaustive':' · sampled')]];
   if(!d.sequential&&d.gates.length<=600){
    const p=Layout.route(d),issues=Layout.inspect(p),f=DFT.atpg(d);
    const [library,arcs,license,notice]=await Promise.all([get('hd.gds',true),get('arcs.json'),get('LICENSE-sky130.txt'),get('NOTICE.txt')]);
    const time=Layout.timing(p,JSON.parse(arcs));
    top='scan_core';scan=true;Object.assign(files,DFT.wrapper(d,f));
    if(!issues.length)Object.assign(files,{'bengal_core.gds':Layout.gds(p,library),'NOTICE.txt':notice,'LICENSE-sky130.txt':license});
    files['route.json']=JSON.stringify({units:'nm',pins:p.ports,cells:p.refs,wires:p.wires,vias:p.vias,issues,estimatedDelayNs:time.ns});
    const boxes=p.refs.map(r=>[r.op==='BUF'?1:0,r.x+1200,300,r.x+r.w+1200,3020]);
    for(const [l,x,y,r,t] of p.wires)boxes.push([l-65,x+1200,y+300,r+1200,t+300]);
    for(const [,x,y,h] of p.vias)boxes.push([7,x-h+1200,y-h+300,x+h+1200,y+h+300]);
    view={boxes,width:p.width+2400,height:p.height+400};
    labels=['Logic','Buffer','M1','M2','M3','Contact'];colors=[palette[0],palette[1],...palette.slice(3,6),"#f6fcff"];
    title='Single-row layout';metrics=[['Placed cells',p.refs.length],['Routed nets',p.nets.size],['Tracks',p.tracks]];
    details.push(['Detected stuck-at faults',f.detected+' / '+f.total],['Selected scan patterns',f.patterns.length],['Routing precheck',issues.length+' issues'],['Estimated logic delay',time.ns.toFixed(3)+' ns'+(time.clamped?' · load clipped':'')],['Full DRC / LVS','Pending']);
    note='The browser maps the generated gate graph into SKY130 HD and routes signals above one cell row. The precheck tests wire geometry and pin connectivity. Delay uses typical cell tables, a fixed input slew and estimated loads. Fault tests cover single stuck-at faults on used inputs and original gate outputs. The external flow adds a registered boundary scan wrapper.';
    hint=issues.length?'GDS withheld. Inspect route.json and run the external flow.':'Includes core GDSII, RTL, testbench, scan wrapper, fault table and LibreLane scripts.'
   }else{
    title='Expected outputs';labels=['Output 1','Output 2'];colors=['#5ce2ca','#ffbf59'];
    const rows=d.tests.slice(0,256).map((t,i)=>[i,t.ys[0],t.ys[1]??0]);
    if(d.outputs.length===1)labels[1]='Zero baseline';
    view={rows,units:[d.sequential?'Cycle':'Vector']};labels[0]=d.outputs[0][0];if(d.outputs[1])labels[1]=d.outputs[1][0];
    metrics=[['Test vectors',d.tests.length],['Input buses',d.inputs.length],['Output buses',d.outputs.length]];
    if(!d.sequential){top='scan_core';scan=true;Object.assign(files,DFT.wrapper(d,{patterns:d.tests.slice(0,32),csv:'Not evaluated for this size\\n'}))}
    details.push(['Physical layout','External run required'],['Timing / DRC / LVS','Pending']);
    note='The plot shows the first '+rows.length+' expected samples. Clocked blocks and designs over 600 gates use the external implementation flow. Launch the project to simulate RTL and generate the layout.';
    hint='Includes Verilog, testbench, vectors and a local implementation script. No browser GDSII for this block.'
   }
  }else{
   const result=Signals.run(key,values);files=result.files;
   view=result;title=result.title;part='Behavioral model · '+result.rows.length+' points';
   labels=result.units.slice(1,3);colors=['#5ce2ca','#ffbf59'];metrics=result.stats;
   name=Signals.fields[key][0];kind=key==='adc'?'Converter   /   digital controller':'Analog & mixed signal';note=result.note;
   details=Signals.fields[key].slice(1).map(([k],i)=>[k,values[i]]);
   if(key==='adc')top='sar_controller';
   hint=key==='adc'?'Includes SAR controller RTL, testbench and a digital implementation project.':key==='pll'?'Includes a Python reference model and frequency sweep.':'Includes a SPICE deck and CSV. Optional simulation loads ngspice from jsDelivr and runs locally.'
  }
  if(physical){
   const config={DESIGN_NAME:top,VERILOG_FILES:scan?['dir::design.v','dir::scan.v']:['dir::design.v'],CLOCK_PORT:'clk',CLOCK_PERIOD:values.at(-1),FP_SIZING:'absolute',DIE_AREA:[0,0,400,400],FP_CORE_UTIL:30,PDN_VPITCH:50,PDN_HPITCH:50,RUN_CTS:true,RUN_DRT:true,RUN_MCSTA:true,RUN_POST_CTS_RESIZER_TIMING:true,RUN_POST_GRT_RESIZER_TIMING:true,RUN_SPEF_EXTRACTION:true,RUN_LVS:true,RUN_MAGIC_DRC:true,RUN_KLAYOUT_DRC:true,RUN_MAGIC_STREAMOUT:true,RUN_KLAYOUT_STREAMOUT:true};
   files['config.json']=JSON.stringify(config,null,2);
   await Promise.all(['implement.py','README.txt','checks.json'].map(async file=>{files[file]=await get(file)}));
   checks=JSON.parse(files['checks.json'])
  }
  if(version!==token)return;
  text('#saved-flow','');project={files,top,checks};scene=view;
  $('#tools').hidden=!!scene.rows;canvas.classList.toggle('pan',!scene.rows);
  text('#graphTitle',title);text('#part',part);text('#name',name);text('#kind',kind);text('#note',note);text('#hint',hint);
  pairs('#details',details);stats(metrics);keys(labels,colors);instructions(physical);reset();
  $('#evidence').hidden=$('#reference').hidden=key!=='soc';$('#exports').hidden=false;
  $('#spice').hidden=!files[key+'.cir'];$('#spice').disabled=false;text('#spice','Run ngspice');
  for(const id of ['#results','#explain','#review'])$(id).classList.remove('dim');
  if(checks)pairs('#matrix',Object.keys(checks).map(k=>[k,'Pending']))
 }catch(e){if(version===token)error(e.message)}
 finally{if(version===token)$('#generate').disabled=false}
}
function save(name,blob){
 const a=el('a','');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('#pack').onclick=()=>{if(project)save((project.top||mode)+'-project.zip',archive(project.files))};
$('#setup').oninput=dirty;$('#setup').onsubmit=e=>{e.preventDefault();generate()};
$('#report').onchange=async e=>{
 const file=e.target.files[0],job=project;if(!file||!job)return;
 pairs('#matrix',Object.keys(job.checks).map(k=>[k,'Pending']));
 try{
  if(file.size>20e6)throw Error('Choose a review file below 20 MB.');
  const raw=JSON.parse(await file.text());
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(job.files['design.v']+(job.files['scan.v']||'')+job.files['config.json']))),x=>x.toString(16).padStart(2,'0')).join('');
  if(project!==job)return;
  if(raw.digest!==digest||raw.design!==job.top)throw Error('Select review-*.json for this exact design and clock.');
  const rows=Object.entries(job.checks).map(([label,id])=>{
   const vals=Object.entries(raw.metrics).filter(([k])=>k===id||k.startsWith(id+'__corner:')).map(([,v])=>v);
   return [label,!vals.length?'Missing':vals.every(v=>v===0)?'Zero reported':'Review']
  });
  const clean=rows.every(r=>r[1]==='Zero reported')&&raw.exit_code===0&&['def','spef','gds'].every(ext=>Array.isArray(raw.artifacts?.[ext])&&raw.artifacts[ext].length);
  pairs('#matrix',rows);text('#summary',clean?'Imported checks report zero violations. Inspect artifacts and confirm foundry requirements separately.':'Review required. One or more checks, files or exit conditions are unresolved.')
 }catch(err){if(job===project)text('#summary',err.message)}
};
$('#spice').onclick=()=>{
 const job=project,worker=new Worker('spice.js',{type:'module'});activeWorker=worker;
 $('#spice').disabled=true;text('#spice','Simulating…');
 const timer=setTimeout(()=>finish(null),45000);
 function finish(log){
  clearTimeout(timer);worker.terminate();if(job!==project)return;
  $('#spice').disabled=false;text('#spice','Run ngspice');
  if(!log)return error('Simulation failed or the optional engine could not load. Download the project and run ngspice -b '+mode+'.cir.');
  $('#error').hidden=true;job.files['ngspice.log']=log;
  text('#hint','ngspice finished. '+(log.match(/No. of Data Rows\s*:\s*\d+/)?.[0]||'')+'. Full log added to the project.');save(mode+'-ngspice.log',new Blob([log]))
 }
 worker.onmessage=e=>finish(e.data);worker.onerror=()=>finish(null);worker.postMessage(job.files[mode+'.cir'])
};
for(const btn of document.querySelectorAll('#tabs button'))btn.onclick=()=>{history.replaceState(null,'','?mode='+btn.dataset.mode);select(btn.dataset.mode)};
const query=new URLSearchParams(location.search),hash=new URLSearchParams(location.hash.slice(1));
let imported;
if(hash.has('import'))try{imported=JSON.parse(sessionStorage.getItem('bs-flow'))}catch{}
if(hash.has('import')&&!imported){
 select('logic');dirty();error('This tab has no imported design. Reopen the design from RTL Studio or enter a new circuit.');$('#circuit').value=''
}else
select(query.get('mode')||'soc',hash.get('request')||'',imported);

$('#save-flow').onclick=()=>{
 if(!project||$('#exports').hidden)return
 const f=project.files,name=Object.keys(f).find(n=>n==='design.v'||n.endsWith('.cir')||n==='loop.py')||'config.json'
 try{
  BS.saveDesign({source:'Chip Design Studio',name:$('#name').textContent,code:f[name],filename:name,bench:f['tb.sv'],vectors:f['vectors.csv']||f['sweep.csv'],result:[$('#numbers').innerText,$('#details').innerText,$('#note').innerText,f['ngspice.log']||''].join('\n')})
  text('#saved-flow','Saved to Dashboard.')
 }catch{text('#saved-flow','Storage full or unavailable. Download this project instead.')}
}
