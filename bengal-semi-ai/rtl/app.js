'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const paths={
 book:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 settings:'M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11M8 4h4v4H8zM13 10h4v4h-4zM6 16h4v4H6z',
 reset:'M4 4v6h6M4 10a8.3 8.3 0 1 1 1.5 7',
 cube:'M12 2 3 7v10l9 5 9-5V7L12 2zm0 20V12l9-5m-9 5L3 7',
 speed:'M3 18a10 10 0 1 1 18 0H3zm9-4 5-6m-5 5a1 1 0 1 0 0 2 1 1 0 0 0 0-2',
 spark:'M10 3Q9 11 2 12q7 1 8 9 1-8 8-9-7-1-8-9zm9-1v6m-3-3h6m-3 11v5m-2.5-2.5h5',
 network:'M3 3h6v6H3zM15 15h6v6h-6zM9 6h9v9M3 15h6v6H3zM6 9v6',
 code:'m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',
 file:'M5 2h10l4 4v16H5zM14 2v6h5m-10 4h6m-6 4h6',
 check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3.5 3.5L17 9',
 minus:'M5 12h14',plus:'M5 12h14M12 5v14',fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 chip:'M5 5h14v14H5zM9 9h6v6H9zM8 2v3m8-3v3m-8 14v3m8-3v3M2 8h3m-3 8h3m14-8h3m-3 8h3',
 x:'M5 5l14 14m0-14L5 19',layers:'m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 pulse:'M1 12h5l4-9 4 18 4-9h5'
};
const icon=k=>'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
$$('[data-icon]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon)));
const escapeText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const blocks=[...Projects.menu,'8-bit counter','8-bit FIFO','8-bit register','8-bit register file','Detect 1011','1-bit full adder','8-bit adder, max depth 8','Half adder','8-bit adder','8-bit subtractor','4-bit multiplier','8-bit ALU','16-bit priority encoder','4-bit 2:1 multiplexer','8-bit even parity','1-bit majority voter','8-bit comparator','XOR gate','AND gate','OR gate','NOT gate'];
$('#library').innerHTML=blocks.map(t=>'<button>'+t+'</button>').join('');
const options=(n,unit='')=>Array.from({length:n},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+unit+'</option>').join('');
$('#width').innerHTML=options(16,' bit');$('#inN').innerHTML=options(6);$('#outN').innerHTML=options(4);
const initTable=['00','10','10','01','10','01','01','11'];
let mode,goal,rows,design,files,xs,tab,detail,zoom,offset,shape;
function dirty(v=true){
 let clocked=false;
 if(mode==='prompt')try{clocked=!!(Projects.parse($('#request').value)||Clocked.compile({text:$('#request').value}))}catch{}
 $$('.goals button').forEach(e=>e.disabled=clocked);
 $('.opt label').textContent=clocked?'Fixed clocked architecture':'Optimization goal';
 $('#state').textContent=v?'Edited · regenerate to update':'Design generated';
 $('#state').classList.toggle('dirty',v);$('#export').disabled=v;
 $('#save-rtl').disabled=v;$('#toFlow').disabled=v;$('#toPortfolio').disabled=v;$('.right').classList.toggle('outdated',v);$('.right').inert=v;$('#notes').hidden=true;$('#trace').hidden=true;
 $('#feedback').textContent='';$('#error').hidden=true;$('#viewer').classList.toggle('old',v);
 if(design)$('#title').textContent=design.title+(v?' · Previous':'')
}
function highlight(attr,value){
 $$('[data-'+attr+']').forEach(e=>{let on=e.dataset[attr]===value;e.classList.toggle('on',on);e.setAttribute('aria-pressed',String(on))})
}
function setMode(m){
 mode=m;highlight('mode',m);for(const k of ['prompt','table','pairs'])$('#'+k).hidden=k!==m;dirty()
}
function setGoal(g){goal=g;highlight('goal',g);dirty()}
function showTable(){
 const n=+$('#inN').value,m=+$('#outN').value;
 let head=[...'ABCDEF'.slice(0,n),...Array.from({length:m},(_,i)=>'Y'+i)];
 $('#truth').innerHTML='<table><thead><tr>'+head.map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr>'+[...i.toString(2).padStart(n,'0')].map(v=>'<td>'+v+'</td>').join('')+[...r].map((v,j)=>'<td><button class="'+(+v?'on':'')+'" aria-label="Row '+i+' output '+j+'" aria-pressed="'+!!+v+'" data-cell="'+i+','+j+'">'+v+'</button></td>').join('')+'</tr>').join('')+'</tbody></table>';
}
$('#truth').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const [i,j]=b.dataset.cell.split(',').map(Number),vs=[...rows[i]];vs[j]=1-vs[j];rows[i]=vs.join('');b.textContent=vs[j];b.classList.toggle('on',!!vs[j]);b.setAttribute('aria-pressed',!!vs[j]);dirty()
};
for(let id of ['inN','outN'])$('#'+id).onchange=()=>{
 rows=Array.from({length:2**$('#inN').value},(_,i)=>(rows[i]||'').padEnd(+$('#outN').value,'0').slice(0,+$('#outN').value));showTable();dirty()
};
$$('[data-mode]').forEach(b=>b.onclick=()=>{if(mode!==b.dataset.mode)setMode(b.dataset.mode)});
$$('[data-goal]').forEach(b=>b.onclick=()=>{if(goal!==b.dataset.goal)setGoal(b.dataset.goal)});
$$('.examples button').forEach(b=>b.onclick=()=>{$('#help').close();setMode('prompt');$('#request').value=b.textContent==='Priority encoder'?'16-bit priority encoder':b.textContent;dirty();$('#request').focus()});
$('#guide').onclick=$('#supported').onclick=()=>$('#help').showModal();$('#close').onclick=()=>$('#help').close();
for(let s of ['#request','#pairtext','#width'])$(s).oninput=()=>dirty();
function spec(){
 return {mode,goal,...(mode==='prompt'?{text:$('#request').value}:mode==='pairs'?{data:$('#pairtext').value,w:+$('#width').value}:{n:+$('#inN').value,m:+$('#outN').value,rows:rows.slice()})}
}
function switchTab(t){
 tab=t;highlight('tab',t);$('#schematic').hidden=t!=='schematic';$('#viewer').hidden=t==='schematic';
 if(t==='schematic')return;
 const view=$('#contents'),bar=$('#filebar');view.scrollTop=0;view.scrollLeft=0;
 if(t==='tests'){
  const d=design,labels=[...d.inputs,...d.outputs].map(p=>p[0].toUpperCase());
  bar.innerHTML='<span>'+d.tests.length+' checks · '+(d.exhaustive?'All combinations':'Sampled inputs')+' · Gate model</span><button class="link">Save CSV</button>';if(d.sequential)bar.firstElementChild.textContent=d.tests.length+' behavioral model checks';bar.lastElementChild.onclick=()=>save('vectors.csv',files['vectors.csv']);
  let start=0;
  const paginate=()=>{
   view.scrollTop=0;
   view.innerHTML='<div><table><thead><tr>'+[...labels,'Source','Test'].map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+d.tests.slice(start,start+200).map(r=>'<tr>'+[...r.xs,...r.ys,r.source,'PASS'].map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  };
  if(d.tests.length>200){
   const pages=document.createElement('span');pages.className='pages';
   pages.innerHTML='<button aria-label="Previous results">←</button><span></span><button aria-label="Next results">→</button>';bar.append(pages);
   const change=add=>{start+=add;pages.children[1].textContent=(start+1)+'–'+Math.min(start+200,d.tests.length);pages.children[0].disabled=!start;pages.children[2].disabled=start+200>=d.tests.length;paginate()};
   pages.children[0].onclick=()=>change(-200);pages.children[2].onclick=()=>change(200);change(0)
  }else paginate();return
 }
 let k=t==='verilog'?'design.v':'tb.sv';
 bar.innerHTML='<span>'+k+'</span><div class="push"></div><button class="link">Copy</button><button class="link">Download</button>';
 bar.lastElementChild.onclick=()=>save(k,files[k]);bar.querySelector('button').onclick=async e=>{
  let b=e.target;try{await navigator.clipboard.writeText(files[k]);b.textContent='Copied'}catch{let r=document.createRange();r.selectNodeContents($('pre'));getSelection().removeAllRanges();getSelection().addRange(r);b.textContent='Select & copy'}setTimeout(()=>b.textContent='Copy',2000)
 };
 view.innerHTML='<div><pre>'+escapeText(files[k]).replace(/\b(module|wire|input|output|reg|initial|begin|assign|end|if|endmodule)\b/g,'<em>$1</em>').replace(/\/\/[^\n]*/g,'<span>$&</span>')+'</pre></div>'
}
$$('[data-tab]').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));$('#passed').onclick=()=>switchTab('tests');
function signals(){
 const d=design;
 $('#signals').innerHTML='<div><span class="signalTitle">Inputs</span>'+d.inputs.map(([n,w],i)=>'<label>'+n.toUpperCase()+(w===1?'<button class="bit" aria-label="Toggle '+n+'"></button>':'<input type="number" min="0" max="'+(2**w-1)+'" step="1" value="'+xs[i]+'">')+'</label>').join('')+'</div><div><span class="signalTitle">Outputs</span>'+d.outputs.map(([n])=>'<label>'+n.toUpperCase()+'<output></output></label>').join('')+'</div>';
 $$('#signals button,#signals input').forEach((el,i)=>{
  if(el.tagName==='BUTTON')el.onclick=()=>{xs[i]^=1;refresh()};
  else{el.oninput=()=>{if(el.value!==''&&el.validity.valid){xs[i]=+el.value;refresh()}};el.onchange=()=>{el.value=xs[i]};el.title='0 to '+el.max}
 });refresh()
}
function refresh(){
 shape=design.sequential?clockShape(design,xs):drawCircuit(design,xs,detail);
 if(design.sequential)$('#edge').textContent='Rising edges · '+design.ticks;
 $$('#signals output').forEach((el,i)=>{el.textContent=shape.ys[i];el.classList.toggle('off',!shape.ys[i])});
 $$('#signals button,#signals input').forEach((el,i)=>{if(el.tagName==='BUTTON'){el.textContent=xs[i];el.classList.toggle('on',!!xs[i]);el.setAttribute('aria-pressed',!!xs[i])}});
 $('#diagram').innerHTML='<svg role="img" aria-label="Circuit schematic" xmlns="http://www.w3.org/2000/svg">'+shape.body+'</svg>';viewport()
}
function viewport(){
 const {W,H}=shape,w=W/zoom,h=H/zoom;
 offset[0]=Math.max(0,Math.min(W-w,offset[0]));offset[1]=Math.max(0,Math.min(H-h,offset[1]));
 $('#diagram svg').setAttribute('viewBox',[...offset,w,h].join(' '));$('#scale').textContent=Math.round(zoom*100)+'%';
 $('#diagram').classList.toggle('pan',zoom>1);$('#minus').disabled=zoom===1;$('#plus').disabled=zoom>=128
}
function magnify(z){z=Math.max(1,Math.min(128,z));offset=offset.map((v,i)=>v+(i?shape.H:shape.W)*.5*(1/zoom-1/z));zoom=z;viewport()}
$('#minus').onclick=()=>magnify(zoom/1.5);$('#plus').onclick=()=>magnify(zoom*1.5);$('#fit').onclick=()=>magnify(1);
let drag=null;
$('#diagram').onpointerdown=e=>{if(zoom===1)return;drag=[e.clientX,e.clientY,...offset];$('#diagram').setPointerCapture(e.pointerId)};
$('#diagram').onpointermove=e=>{if(!drag)return;let r=$('#diagram').getBoundingClientRect(),s=Math.max(shape.W/r.width,shape.H/r.height)/zoom;offset=[drag[2]+(drag[0]-e.clientX)*s,drag[3]+(drag[1]-e.clientY)*s];viewport()};
$('#diagram').onpointerup=$('#diagram').onpointercancel=()=>drag=null;
$('#level').onclick=()=>{detail=!detail;$('#level').textContent=detail?'Block view':'Gate view';zoom=1;offset=[0,0];refresh();if(detail&&shape.W>1600){zoom=Math.min(128,Math.max(shape.W/1400,shape.H/700));viewport()}};
function generate(scroll=true){
 let d;
 try{
  if(mode==='prompt'){
   const target=Projects.destination($('#request').value);
   if(target){location.assign(target);return}
  }
  d=Bengal.compile(spec())
 }catch(e){dirty();$('#error').textContent=e.message;$('#error').hidden=false;
 if(mode==='prompt'&&e.message.startsWith('Unrecognized')){
  const suggestion=suggestBlock($('#request').value);
  if(suggestion){const b=document.createElement('button');b.className='link';b.textContent='Review suggestion · '+suggestion;
   b.onclick=()=>{$('#request').value=suggestion;dirty();$('#request').focus()};
   $('#error').append(document.createElement('br'),'Closest supported block only. Extra requirements will be discarded. ',b)}
 }
 return}
 design=d;files=Bengal.files(d);$('#clockbar').hidden=!d.sequential;dirty(false);
 xs=d.rows?d.rows[1].slice(0,2):d.inputs.map(([n,w],i)=>Math.min(2**w-1,[5,3,0][i]));
 if(d.type==='full'&&d.w===1)xs=[1,0,1];
 if(d.sequential)xs=d.inputs.map(([n])=>+(['en','push','we','din','start','a','b','valid','duty'].includes(n)));
 if(d.config)xs=d.tests[1].xs.slice();
 if(d.type==='sensor')xs[2]=d.config.threshold;
 detail=false;zoom=1;offset=[0,0];$('#level').hidden=d.sequential||!(d.gates.length>9||d.pins.flat().length>5||d.outs.flat().length>4);$('#level').textContent='Gate view';
 $('#passed').innerHTML=icon('check')+(d.sequential?d.tests.length+' cycles':d.rows?d.rows.length+'/'+d.rows.length+' examples':d.tests.length+'/'+d.tests.length+' passed');
 $('#metrics').innerHTML=(d.sequential?[['cube','State bits',d.stateBits],['layers','Clock','Rising'],['pulse','Test cycles',d.tests.length]]:[['cube','Logic gates',d.gates.length],['layers','Logic depth',d.depth],['pulse','Test vectors',d.tests.length]]).map(([k,label,v])=>'<div><i data-icon="'+k+'">'+icon(k)+'</i><div><small>'+label+'</small><b>'+v+'</b></div></div>').join('');
 const notes=$('#notes');let lines=[];
 if(d.type==='pairs'){
  lines.push('<b>Inferred formula &nbsp; <code>'+escapeText(d.method)+'</code></b> · '+d.rows.length+' examples · '+d.matched+' matching expressions out of '+d.searched+' searched.');
  lines.push('Only the given rows specify intent. Additional vectors compare the gates with this formula. Other rules may fit.');
  if(d.probe){let p=d.probe;lines.push('For A = '+p.a+' and B = '+p.b+' this formula gives '+p.y+', while <code>'+escapeText(p.alt)+'</code> gives '+p.other+'.<button id="probe" class="link">Add this input</button>')}
 }else if(d.choices)lines.push('<b>'+d.method+'</b> selected from '+d.choices.length+' circuits. All '+d.tests.length+' rows matched.');
 else if(d.other||d.type==='alu'){
  const alt=d.other;
  lines.push('<b>'+d.method+'</b> · '+d.gates.length+' gates, '+d.depth+' levels.'+(alt?' The other architecture uses '+alt.gates+' gates and '+alt.depth+' levels.'+(alt.feasible?'':' It exceeds your limit.'):''))
 }
 if(d.limits&&Object.keys(d.limits).length)lines.push('Limits met · '+Object.entries(d.limits).map(([k,v])=>'max '+k+' '+v).join(' · '));
 if(d.type==='logger')lines.push('<b>Signal path</b> · SAMPLE → threshold detector → one-cycle capture → FIFO → Q. Pulse POP to read the oldest buffered event.');
 if(d.sequential)lines.push('<b>'+d.method+'</b> · Set inputs, then press Clock +1. Assert RST for one rising edge to clear the state. Browser checks compare two behavioral models. Use the exported testbench to verify RTL.');
 else if(!d.exhaustive)lines.push('Tests cover boundary cases and a deterministic sample. Gate counts and depth are pre-synthesis measures.');
 notes.hidden=!lines.length;notes.innerHTML=lines.map(s=>'<p>'+s+'</p>').join('');
 if($('#probe'))$('#probe').onclick=()=>{setMode('pairs');$('#width').value=d.w;$('#pairtext').value=d.spec.data.trim()+'\n'+d.probe.a+' '+d.probe.b+' ';$('#pairtext').focus();$('#pairtext').scrollTop=$('#pairtext').scrollHeight};
 switchTab('schematic');signals();timing();if(scroll&&innerWidth<=900)$('.right').scrollIntoView({behavior:'smooth',block:'start'})
}
$('#tick').onclick=()=>{design.tick(xs);refresh()};
$('#restart').onclick=()=>{design.restart();refresh()};
function reset(){
 $('#request').value='Design a 1-bit full adder with carry in and carry out.';
 $('#pairtext').value='0  0  0\n1  2  3\n3  5  8\n15  9  24\n255  1  0\n8  18  26';$('#width').value=8;
 $('#inN').value=3;$('#outN').value=2;rows=initTable.slice();showTable();setMode('prompt');setGoal('size');generate(false)
}
$('#reset').onclick=reset;$('#generate').onclick=()=>generate();
function save(name,data){
 const url=URL.createObjectURL(new Blob([data],{type:name.endsWith('zip')?'application/zip':'text/plain'}));
 const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)
}

// Store-only ZIP with CRC-32. No remote dependencies.
function archive(files){
 const enc=new TextEncoder(),blocks=[],central=[];
 function pack(...args){const result=[];for(let [n,size] of args)for(let i=0;i<size;i++)result.push(n>>>(8*i)&255);return Uint8Array.from(result)}
 let size=0,dir=0;
 for(const [name,text] of Object.entries(files)){
  let n=enc.encode(name),data=enc.encode(text),crc=-1;
  for(let b of data){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  const base=[[20,2],[2048,2],[0,2],[0,2],[33,2],[~crc,4],[data.length,4],[data.length,4],[n.length,2],[0,2]];
  let h=pack([0x04034b50,4],...base),c=pack([0x02014b50,4],[20,2],...base,[0,10],[size,4]);
  blocks.push(h,n,data);central.push(c,n);size+=h.length+n.length+data.length;dir+=c.length+n.length
 }
 const k=central.length/2;return new Blob([...blocks,...central,pack([0x06054b50,4],[0,4],[k,2],[k,2],[dir,4],[size,4],[0,2])])
}
$('#export').onclick=()=>save(design.name+'.zip',archive(files));
// Compare model samples at the same edges used by the self-checking bench.
function timing(){
 const d=design, slider=$('#frame');
 $('#trace').hidden=!d.sequential;
 if(!d.sequential)return;
 const pins=[...d.inputs,...d.outputs], count=d.tests.length;
 slider.max=count;slider.value=2;
 function graph(){
  const target=Number(slider.value)-1,steps=innerWidth<600?5:12,first=Math.max(0,Math.min(count-steps,target-4));
  const rows=d.tests.slice(first,first+steps).map(t=>[...t.xs,...t.ys]);
  const dx=76,h=pins.length*38+46,w=100+dx*rows.length;
  let svg='<rect x="'+(99+dx*(target-first))+'" y="0" height="'+h+'" width="'+dx+'" fill="#ffbe5438"/>';
  $('#position').textContent=(target+1)+' / '+count;
  rows.forEach((v,i)=>{
   const x=100+dx*i;
   svg+='<path d="M'+x+' 0V'+h+'" stroke="#dee6f2"/><text x="'+(x+dx/2)+'" y="20" text-anchor="middle">'+(first+i+1)+'</text>';
  });
  pins.forEach(([pin,bits],k)=>{
   const y=49+38*k,col=k<d.inputs.length?'#2456b8':'#067764';
   svg+='<text x="0" y="'+(y+5)+'" fill="'+col+'">'+pin.toUpperCase()+'</text>';
   let line='';
   rows.forEach((v,i)=>{
    const x=100+dx*i;
    if(bits===1)line+=(i?'V':'M100 ')+(y+(v[k]?-10:10))+'h'+dx;
    else{
     const val=String(v[k]).length>8?'0x'+v[k].toString(16):v[k];
     svg+='<rect x="'+(x+2)+'" y="'+(y-12)+'" rx="4" width="'+(dx-4)+'" height="24" stroke="'+col+'" fill="none"/><text x="'+(x+dx/2)+'" y="'+(y+4)+'" text-anchor="middle" font-size="'+(String(val).length>8?10:13)+'">'+val+'</text>'
    }
   });
   if(line)svg+='<path d="'+line+'" stroke="'+col+'" stroke-width="2.4" fill="none"/>';
  });
  $('#wave').innerHTML='<svg viewBox="0 0 '+w+' '+h+'" width="100%" role="img" aria-label="Behavioral signal trace. Numeric results are in Tests." font-size="14" font-family="monospace" fill="#192d48">'+svg+'</svg>';
 }
 slider.oninput=graph;graph();
 $('#replay').onclick=()=>{
  d.restart();
  for(let i=0;i<Number(slider.value);i++)d.tick(d.tests[i].xs);
  xs=d.tests[Number(slider.value)-1].xs.slice();
  switchTab('schematic');signals();$('#schematic').scrollIntoView({block:'center'});
 }
}
$('#toFlow').onclick=()=>{
 if(!design)return;
 try{sessionStorage.setItem('bs-flow',JSON.stringify(spec()));location.assign('../flow/?mode=logic#import=1')}
 catch{if(mode==='prompt')location.assign('../flow/?mode=logic#request='+encodeURIComponent($('#request').value));else $('#feedback').textContent='Allow session storage to transfer your design.'}
};
$('#toPortfolio').onclick=()=>{
 const d=design;
 const draft={
  name:d.title,goal:d.spec.text||d.title,
  method:'Bengal Semi AI Lab · '+d.method+'\nInputs: '+d.inputs.map(([n,w])=>n+'['+w+']').join(', ')+'\nOutputs: '+d.outputs.map(([n,w])=>n+'['+w+']').join(', '),
  result:d.tests.length+' browser model comparisons passed. RTL simulation pending independent verification.\nSample vectors:\n'+files['vectors.csv'].split('\n').slice(0,6).join('\n'),
  url:new URL('.',location.href).href
 };
 try{
  sessionStorage.setItem('bs-design-draft',JSON.stringify(draft));
  location.href='../portfolio.html#draft'
 }catch{$('#feedback').textContent='Browser storage unavailable. Export the ZIP instead.'}
};
$('#request').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();generate()}});
reset();
const requestFromLink=new URLSearchParams(location.hash.slice(1)).get('request')||new URLSearchParams(location.search).get('prompt');
if(requestFromLink){
 $('#request').value=requestFromLink;
 dirty();
 if(requestFromLink.length<=400)generate(false);
 else{$('#error').textContent='Use at most 400 characters.';$('#error').hidden=false}
}

$('#save-rtl').onclick=()=>{
 if(!design||$('#export').disabled)return
 try{
  BS.saveDesign({source:'RTL Studio',name:design.title,code:files['design.v'],filename:'design.v',bench:files['tb.sv'],vectors:files['vectors.csv'],result:$('#metrics').innerText+'\n'+$('#passed').innerText+' · Browser reference tests'})
  $('#feedback').textContent='Saved to Dashboard.'
 }catch{$('#feedback').textContent='Could not save this design. Export a ZIP instead.'}
}
