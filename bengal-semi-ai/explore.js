'use strict';
const $=id=>document.getElementById(id),draw=viewer($('canvas')),arch={compressor:'Bit compressor',tree:'Adder tree',serial:'Serial sum'},units=['ns','µm²','µW'],labels=['Delay','Cell area','Power'];
const fmt=(v,i)=>v.toFixed([5,3,2][i]);
let lanes=4,selected,best,activeData,revision=0,limits,dirty=false;
for(let n=2;n<=8;n++){
 const b=document.createElement('button');b.type='button';b.textContent=n;b.onclick=()=>{lanes=n;setLanes();inputs();search()};$('lanes').append(b)
}
function setLanes(){for(const b of $('lanes').children)b.setAttribute('aria-pressed',+b.textContent===lanes)}
function over(r){return r.v.map((v,i)=>Math.max(0,v/limits[i]-1)).reduce((a,b)=>a+b,0)}
function reason(d){return d.v.map((v,i)=>v>limits[i]?labels[i]+' exceeds target by '+Number((v-limits[i]).toPrecision(4))+' '+units[i]:'').filter(Boolean).join('. ')}
function search(){
 if(!$('constraints').reportValidity()){invalidate();return}
 dirty=false;limits=['delay','area','power'].map(id=>Number($(id).value)||Infinity);
 const key=Number($('goal').value),rows=catalog.rows.filter(r=>r.n===lanes).sort((a,b)=>over(a)-over(b)||a.v[key]-b.v[key]);
 best=rows[0];$('results').replaceChildren();
 for(const r of rows){
  const tr=document.createElement('tr');tr.id=r.id;
  tr.innerHTML='<td><button>'+arch[r.a]+'</button></td>'+r.v.map((v,i)=>'<td><b>'+fmt(v,i)+'</b><small>Pred. '+fmt(r.p[i],i)+'</small></td>').join('')+'<td><span class="'+(over(r)?'miss':'good')+'">'+(over(r)?'Over limit':r===best?'Best fit':'Fits')+'</span></td>';
  tr.querySelector('button').onclick=()=>{show(r);if(innerWidth<761)document.querySelector('.viewer').scrollIntoView({behavior:'smooth'})};
  $('results').append(tr)
 }
 show(best)
}
function invalidate(){
 dirty=true;$('summary').className='idle';$('summary').textContent='Apply your new limits to update the results.';enable(false);
 document.querySelectorAll('td span').forEach(t=>{t.textContent='Pending';t.className='idle'})
}
$('constraints').oninput=invalidate;
$('constraints').onsubmit=e=>{e.preventDefault();search()};
$('reset').onclick=()=>{$('constraints').reset();lanes=4;setLanes();inputs();search()};
function enable(on){$('gds').disabled=$('bundle').disabled=!on||dirty}
async function show(d){
 if(dirty){search();return}
 const seq=++revision;selected=d;activeData=null;enable(false);
 for(const tr of $('results').children){tr.classList.toggle('selected',tr.id===d.id);tr.querySelector('button').setAttribute('aria-pressed',tr.id===d.id)}
 const missed=over(d)>0;
 $('summary').className=missed?'miss':'good';
 $('summary').innerHTML='<b>'+(missed?(over(best)?'No layout fits all limits':'Over budget'):d===best?'Best fit':'Within limits')+' · '+arch[d.a]+'</b>'+(missed?reason(d)+'.':Number((limits[0]-d.v[0]).toPrecision(5))+' ns timing margin. All '+d.n+' lanes operate in parallel.');
 $('stamp').textContent=d.n+' lanes / '+arch[d.a];$('dim').textContent=d.side+' × '+d.side+' µm';
 $('metrics').innerHTML=d.v.map((v,i)=>'<div><small>'+['Post-route delay','Mapped area','Est. power'][i]+'</small><strong>'+fmt(v,i)+' <span>'+units[i]+'</span></strong></div>').join('');
 $('loading').textContent='Reading GDS…';$('loading').hidden=false;draw(null,d);
 try{
  const res=await fetch('data/'+d.id+'.bin');
  if(!res.ok)throw Error('Missing layout');
  const buf=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),n=new DataView(buf).getUint32(0);
  const bytes=new Uint8Array(buf,4,n),files=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4+n)));
  if(seq!==revision)return;
  if(JSON.parse(files['metrics.json']).module!=='bengal_'+d.id)throw Error('Layout mismatch');
  draw(bytes,d);activeData={bytes,files};$('loading').hidden=true;enable(true)
 }catch(e){if(seq===revision){$('loading').textContent='Layout unavailable. Reload in a recent browser.';console.error(e)}}
}
$('gds').onclick=()=>save('bengal_'+selected.id+'.gds',activeData.bytes);
$('bundle').onclick=()=>save('bengal_'+selected.id+'.zip',archive({...activeData.files,'layout.gds':activeData.bytes,'selection.json':JSON.stringify({limits,units,objective:labels[+$('goal').value],meetsLimits:!over(selected),selected},null,2),'README.txt':'Research block with signed INT4 lanes packed from bit 0. No saturation or clock. Test with iverilog -g2012 -o tb design.v tb.sv and then vvp tb. test.log covers RTL then generic synthesis. ABC cec compares generic logic to routed logic. See connectivity.json for metal continuity. Post-route static timing at 1.10 V and 25 C, 50 ps slew, 5 fF load. Power uses activity 0.1 and duty 0.5 at 1 ns. Timing limit changes filter a fixed catalog. Null limits are unrestricted. FreePDK45 research deck only. No transistor LVS or manufacturing signoff. Library developed by Nangate. See NOTICE.txt.'}));
function dialog(title,html){$('modalTitle').textContent=title;$('body').innerHTML=html;$('modal').showModal()}
$('close').onclick=()=>$('modal').close();
$('model').onclick=()=>dialog('Prediction quality','<p>A log-linear ridge model uses lane count and architecture to estimate delay, mapped area and power. Each validation fold leaves out one complete lane count. These 19 layouts share a single technology and flow.</p><p><b>Mean absolute error across seven folds</b></p>'+labels.map((l,i)=>'<p>'+l+' · '+fmt(catalog.mae[i],i)+' '+units[i]+' · '+catalog.mape[i].toFixed(2)+'% MAPE</p>').join('')+'<p>Predictions are held-out estimates. Selection uses the physical results. The model has no calibration for other processes or silicon. A missed budget returns the lowest sum of relative overruns.</p><p><a href="validation.csv" download>Download fold results ↓</a></p>');
$('evidence').onclick=()=>dialog('Verification details','<p><b>'+selected.n+' lanes · '+arch[selected.a]+'</b></p><p>RTL and generic synthesis passed '+(4121+256*selected.n)+' signed vectors each. ABC reported equivalent generic and routed logic.</p><p>FreePDK45 rule deck · 0 violations. Metal continuity · '+selected.nets+' signal nets, '+selected.endpoints+' endpoints, 0 opens or shorts at the probes. Device-level LVS remains outstanding.</p><p>OpenROAD with extracted parasitics at 1.10 V and 25 °C. Input slew 50 ps, load 5 fF. Vectorless power uses activity 0.1, duty 0.5 and a fixed 1 ns reference. The delay limit filters existing layouts. It does not set a physical clock.</p><p>The design ZIP includes checks, RTL, test vectors and GDSII.</p>');
function inputs(){
 $('vectors').innerHTML=['Activations','Weights'].map((l,k)=>'<div>'+l+'</div><div class="values">'+Array.from({length:lanes},(_,i)=>'<input aria-label="'+l+' lane '+i+'" type="number" min="-8" max="7" step="1" value="'+[[3,-2,7,-8],[-1,4,2,-3]][k][i%4]+'">').join('')+'</div>').join('');
 $('range').textContent='Range −'+56*lanes+' to '+64*lanes+' · '+(8+Math.ceil(Math.log2(lanes)))+' bits';compute()
}
function compute(){const v=[...$('vectors').querySelectorAll('input')].map(e=>e.valueAsNumber);$('answer').textContent=v.every(a=>Number.isInteger(a)&&a>=-8&&a<=7)?v.slice(0,lanes).reduce((s,x,i)=>s+x*v[i+lanes],0):'Use −8 to 7'}
$('vectors').oninput=compute;
$('random').onclick=()=>{for(const e of $('vectors').querySelectorAll('input'))e.value=Math.floor(Math.random()*16)-8;compute()};
const options=new URLSearchParams(location.search);
if(/^[2-8]$/.test(options.get('lanes')))lanes=Number(options.get('lanes'));
if(Number(options.get('delay'))>=.001&&Number(options.get('delay'))<=1e6)$('delay').value=Number(options.get('delay'));
setLanes();inputs();search();
function save(name,data){
 const url=URL.createObjectURL(new Blob([data],{type:name.endsWith('zip')?'application/zip':'application/octet-stream'}));
 const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)
}

// Store-only ZIP with CRC-32. No remote dependencies.
function archive(files){
 const enc=new TextEncoder(),blocks=[],central=[];
 function pack(...args){const result=[];for(let [n,size] of args)for(let i=0;i<size;i++)result.push(n>>>(8*i)&255);return Uint8Array.from(result)}
 let size=0,dir=0;
 for(const [name,text] of Object.entries(files)){
  let n=enc.encode(name),data=text instanceof Uint8Array?text:enc.encode(text),crc=-1;
  for(let b of data){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  const base=[[20,2],[2048,2],[0,2],[0,2],[33,2],[~crc,4],[data.length,4],[data.length,4],[n.length,2],[0,2]];
  let h=pack([0x04034b50,4],...base),c=pack([0x02014b50,4],[20,2],...base,[0,10],[size,4]);
  blocks.push(h,n,data);central.push(c,n);size+=h.length+n.length+data.length;dir+=c.length+n.length
 }
 const k=central.length/2;return new Blob([...blocks,...central,pack([0x06054b50,4],[0,4],[k,2],[k,2],[dir,4],[size,4],[0,2])])
}
