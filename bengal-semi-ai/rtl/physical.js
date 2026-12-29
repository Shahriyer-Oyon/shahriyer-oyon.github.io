const examples={"inferred": {"module": "bengal_pairs_8", "cell_area_um2": 48.678, "side_um": 28, "budget_ns": 1.0, "pre_ns": 0.31741, "estimated_ns": 0.31238, "estimated_uW": 35.85401, "routed_equivalent": true, "drc": 0, "slack_ns": 0.68762, "spec": {"mode": "pairs", "goal": "size", "w": 8, "data": "0 0 0\n1 2 3\n3 5 8\n15 9 24\n255 1 0\n8 18 26"}}, "truth": {"module": "bengal_table", "cell_area_um2": 7.98, "side_um": 28, "budget_ns": 1.0, "pre_ns": 0.13299, "estimated_ns": 0.1326, "estimated_uW": 5.35132, "routed_equivalent": true, "drc": 0, "slack_ns": 0.8674, "spec": {"mode": "table", "goal": "size", "n": 3, "m": 2, "rows": ["00", "10", "10", "01", "10", "01", "01", "11"]}}, "prefix": {"module": "bengal_adder_8", "cell_area_um2": 52.136, "side_um": 28, "budget_ns": 1.0, "pre_ns": 0.31668, "estimated_ns": 0.31384, "estimated_uW": 38.15442, "routed_equivalent": true, "drc": 0, "slack_ns": 0.68616, "spec": {"mode": "prompt", "goal": "size", "text": "8-bit adder, max depth 8"}}, "ripple": {"module": "bengal_adder_8", "cell_area_um2": 52.136, "side_um": 28, "budget_ns": 1.0, "pre_ns": 0.31017, "estimated_ns": 0.30934, "estimated_uW": 38.05657, "routed_equivalent": true, "drc": 0, "slack_ns": 0.69066, "spec": {"mode": "prompt", "goal": "size", "text": "8-bit adder"}}};

let current=0;
function layers(){
 for(const e of $$('#filters input')){let g=$('#chipplot #'+e.value);if(g)g.style.display=e.checked?'':'none'}
}
async function physical(){
 let rev=++current,key=$('#physicalList').value,d=examples[key];
 const url='layouts/'+key;
 $('#getGds').href=url+'.gds';$('#getGds').download='bengal_'+key+'.gds';
 $('#readout').innerHTML=[['Cell area',d.cell_area_um2+' µm²'],['Post-route delay',d.estimated_ns+' ns'],['Slack',d.slack_ns+' ns'],['Estimated power',d.estimated_uW+' µW'],['KLayout DRC',d.drc+' violations'],['RTL equivalence',d.routed_equivalent?'Pass':'Fail']].map(([n,v])=>'<div class="row"><span>'+n+'</span><strong>'+v+'</strong></div>').join('');
 const plot=$('#chipplot');plot.innerHTML='';
 try{let r=await fetch(url+'.svg');if(!r.ok)throw Error();let str=await r.text();if(rev!==current)return;let svg=new DOMParser().parseFromString(str,'image/svg+xml').documentElement;
 if(svg.localName!=='svg'||svg.querySelector(':not(g,path,rect)'))throw Error();
 plot.replaceChildren(document.importNode(svg,true));layers()
 }catch{if(rev===current)plot.textContent='Preview unavailable. Open the GDSII download in KLayout.'}
}
$('#filters').onchange=layers;$('#physicalList').onchange=physical;
$('#gallery').onclick=$('#openphysical').onclick=()=>{$('#physical').showModal();physical()};
$('#closePhy').onclick=()=>$('#physical').close();
$('#loadDesign').onclick=()=>{
 const s=examples[$('#physicalList').value].spec;
 setMode(s.mode);setGoal(s.goal);
 if(s.mode==='table'){$('#inN').value=s.n;$('#outN').value=s.m;rows=s.rows.slice();showTable()}
 else if(s.mode==='pairs'){$('#width').value=s.w;$('#pairtext').value=s.data}
 else $('#request').value=s.text;
 $('#physical').close();generate()
};

