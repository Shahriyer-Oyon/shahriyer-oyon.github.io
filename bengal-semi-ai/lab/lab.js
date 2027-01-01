'use strict';
const $=q=>document.querySelector(q),lang=$('#lang'),pick=$('#pick'),url=new URL(location.href);
const tr=(a,b,c)=>[a,b,c][lang.selectedIndex],pad=x=>String(x).padStart(2,'0');
let pref,storeOK=true,book={},key='bs-silicon-v1';
try{pref=BS.store.getItem('bs-language');book=JSON.parse(BS.store.getItem(key))||{}}catch{storeOK=false}
lang.value=[url.searchParams.get('lang'),pref,document.referrer.includes('-bn.html')?'bn':'en'].find(x=>['bn','de','en'].includes(x));
const download=(file,body)=>{
 const link=document.createElement('a');link.download=file;link.href=URL.createObjectURL(new Blob([body],{type:'text/plain'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
};
function notice(){
 if(BS.owner&&storeOK){
  const messages={
   synced:tr('Saved to your account.','অ্যাকাউন্টে সেভ হয়েছে।','Im Konto gespeichert.'),
   pending:tr('Waiting to sync…','সিঙ্কের অপেক্ষায়…','Ausstehend…'),
   syncing:tr('Syncing…','সিঙ্ক হচ্ছে…','Synchronisierung…')
  }
  $('#notice').textContent=messages[BS.state]||tr('Unsynced. Keep this tab open and visit Dashboard.','সিঙ্ক হয়নি। একই ট্যাবে ড্যাশবোর্ড দেখুন।','Nicht synchronisiert. Dashboard in diesem Tab öffnen.')
  return
 }
 $('#notice').textContent=storeOK?tr('Saved in this browser only. Export before clearing site data or using another device.','শুধু এই ব্রাউজারে সংরক্ষিত। ডেটা মুছলে বা ডিভাইস বদলালে কাজ হারাতে পারো। আগে ডাউনলোড করো।','Nur in diesem Browser gespeichert. Vor Gerätewechsel oder Löschen der Daten exportieren.'):tr('Storage unavailable. Download your work before leaving.','সংরক্ষণ করা যাচ্ছে না। বের হওয়ার আগে কাজ ডাউনলোড করো।','Speichern nicht möglich. Vor dem Verlassen herunterladen.')
}
function save(id){try{const current=JSON.parse(BS.store.getItem(key))||{};current[id]=book[id];book=current;BS.store.setItem(key,JSON.stringify(book));storeOK=true}catch{storeOK=false}notice()}
document.addEventListener('bs-sync',()=>{if($('#notice'))notice()})
function render(){
 const l=lang.selectedIndex,t=ui[l],bn=l===1,part=location.hash.slice(1),portfolio=part==='portfolio',id=Number(part)>=1&&Number(part)<=16&&Number.isInteger(+part)?+part:1;
 const path='../manual.html?lang='+lang.value,port=tr('My notebook','আমার খাতা','Mein Laborbuch'),title=k=>data[k-1][l+1][0];
 $('.account-nav').href=bn?'../dashboard-bn.html':'../dashboard.html';document.documentElement.lang=lang.value;document.title='Silicon Lab · '+(portfolio?port:title(id))+' | Bengal Semi';
 $('#home').href=bn?'../index-bn.html':'../index.html';$('#back').href=bn?'../academy-bn.html':'../academy.html';$('#back').textContent='← Bengal Semi Academy';
 $('#label').textContent='SILICON LAB   /   16';
 const items=data.map((d,k)=>[k+1,title(k+1)]);items.unshift(['portfolio',port]);
 $('nav').innerHTML=items.map(([k,name])=>`<a href="#${k}" ${k===(portfolio?part:id)?'aria-current="page"':''}><b>${k==='portfolio'?'▤':pad(k)}</b>${name}</a>`).join('');
 pick.innerHTML=items.map(([k,name])=>`<option value="${k}">${k==='portfolio'?'':pad(k)+' · '}${name}</option>`).join('');pick.value=portfolio?part:id;
 const nav=$('nav');nav.scrollTop=$('[aria-current]').offsetTop-nav.clientHeight/2;
 const bar=`<div class="bar"><a href="${path}#${id}">← ${t[0]}</a><a href="#portfolio">${port} →</a></div>`;
 if(portfolio){
 const ids=Object.keys(book).map(Number).filter(x=>x>=1&&x<=16&&Number.isInteger(x)&&book[x].edited);
 const count=ids.filter(i=>book[i].done).length;
 $('main').innerHTML=`<div class="hero"><div class="tag">SILICON LAB</div><h1>${port}</h1><p>${count} / 16 · ${tr('Marked complete','নিজে সম্পন্ন হিসেবে চিহ্নিত','Als abgeschlossen markiert')}</p></div><div class="body"><small id="notice"></small>
 <h2>${tr('Saved experiments','সংরক্ষিত পরীক্ষা','Gespeicherte Versuche')}</h2>
 ${ids.map(k=>`<a class="entry" href="#${k}">${book[k].done?'✓ ':''}${pad(k)} · ${title(k)}<small>${new Date(book[k].edited).toLocaleDateString(lang.value)} →</small></a>`).join('')||'<p>'+tr('Change a test input or write a note to start.','শুরু করতে ইনপুট বদলাও বা নোট লেখো।','Ändere einen Eingang oder schreibe eine Notiz.')+'</p>'}
 <footer><a class="launch" href="../portfolio${bn?'-bn':''}.html#editor">${tr('Create report','রিপোর্ট তৈরি করুন','Bericht erstellen')}</a><a class="launch" href="#1">${t[9]} 01 →</a>${ids.length?'<button id="export">'+tr('Export notebook','খাতা ডাউনলোড','Laborbuch exportieren')+'</button>':''}</footer></div>`;
 notice();if(ids.length)$('#export').onclick=()=>download('silicon-notebook.json',JSON.stringify(ids.map(k=>({lab:k,module:data[k-1][0][0],...book[k],expected:model(k).trace(book[k].rows)})),null,2));return
 }
 const m=model(id);if(book[id]&&(!BS.validLab(book[id])||book[id].rows.some(r=>r.length!==m.inputs.length)))delete book[id];const mod=data[id-1][0][0],d=book[id]||{rows:m.demo.map(r=>[...r]),code:m.starter(mod),notes:'',done:false},[name,goal,a,b,why]=data[id-1][l+1];
 const text=tr('Reference model','রেফারেন্স মডেল','Referenzmodell');
 $('main').innerHTML=`<div class="hero"><div class="tag">SILICON LAB &nbsp; / &nbsp; ${pad(id)} &nbsp; · &nbsp; ${mod}</div><h1>${name}</h1><p>${goal}</p></div>
 <div class="body">${bar}<h2>${text}</h2><p>${tr('Edit decimal inputs to update the expected outputs. This model does not execute your Verilog.','দশমিক ইনপুট বদলে প্রত্যাশিত ফল দেখো। এই মডেল তোমার Verilog কোড চালায় না।','Ändere die Dezimalwerte für die Sollwerte. Das Modell führt deinen Verilog-Code nicht aus.')}</p>
 <small>${m.clock?tr('After reset · One rising edge per row.','রিসেটের পর প্রতি সারিতে একটি ঊর্ধ্বমুখী এজ।','Nach Reset · Eine steigende Flanke pro Zeile.')+(id===16?tr(' Read grant before the edge.',' এজের আগে grant দেখো।',' grant vor der Flanke lesen.'):''):''} ${[5,6].includes(id)?tr('— means unused.','— মানে অব্যবহৃত।','— bedeutet ungenutzt.'):''}</small>
 <div class="scroll"><table><thead><tr><th>#</th>${m.inputs.map(p=>'<th>'+p.name+'</th>').join('')}${m.outputs.map(p=>'<th class="out">'+p.name+'</th>').join('')}</tr></thead><tbody></tbody></table></div>
 <div id="error" role="status"></div><div class="bar"><button id="add">+ ${tr('Row','সারি','Zeile')}</button><button id="del">− ${tr('Row','সারি','Zeile')}</button><button id="demo">${tr('Reset inputs','ইনপুট রিসেট','Eingaben zurücksetzen')}</button></div>
 <div class="case"><small>${tr('Practice question','অনুশীলনের প্রশ্ন','Übungsfrage')}</small><p>${tr('Explain the output for this case.','এই ক্ষেত্রে আউটপুটের কারণ ব্যাখ্যা করো।','Erkläre die Ausgabe für diesen Fall.')}</p><code>${data[id-1][0][1]}</code><details><summary>${t[6]}</summary><code>${data[id-1][0][2]}</code>${why}</details></div>
 <h2>Verilog · ${mod}</h2><ol><li>${a}</li><li>${b}</li></ol><textarea id="code" aria-label="Verilog" spellcheck="false"></textarea>
 <div class="bar"><button id="v">↓ design.v</button><button id="tb">↓ tb.sv</button></div>
 <p>${tr('Run both files locally with Icarus Verilog. The generated testbench checks the rows above. Include any additional modules you use.','Icarus Verilog দিয়ে দুই ফাইল নিজের কম্পিউটারে চালাও। টেস্টবেঞ্চ উপরের সারিগুলো যাচাই করে। অন্য মডিউল ব্যবহার করলে সেগুলোও যোগ করো।','Teste beide Dateien lokal mit Icarus Verilog. Die Testbench prüft die Zeilen oben. Ergänze bei Bedarf weitere Module.')}</p>
 <code class="cmd">iverilog -g2012 -s tb -o sim design.v tb.sv<br>vvp sim</code>
 <label for="notes"><b>${t[7]}</b></label><p>${t[8]}</p><textarea id="notes" maxlength="16000"></textarea>
 <label><input id="done" type="checkbox"> ${tr('Mark complete','সম্পন্ন হিসেবে চিহ্নিত করো','Als abgeschlossen markieren')}</label><p><small id="notice" role="status"></small></p>
 <footer><a href="#portfolio">${port}</a><a class="launch" href="#${id===16?'portfolio':id+1}">${id===16?port:t[10]+' · '+pad(id+1)} →</a></footer></div>`;
 function commit(){book[id]=d;d.edited=Date.now();save(id)}
 for(const k of ['notes','code','done']){const el=$('#'+k),prop=k==='done'?'checked':'value';el[prop]=d[k];el.oninput=()=>{d[k]=el[prop];commit()}}
 function update(){
 const bad=$('tbody input:invalid');$('#tb').disabled=!!bad;
 $('#error').textContent=bad?bad.getAttribute('aria-label')+' ∈ ['+bad.min+', '+bad.max+']':'';
 const result=m.trace(d.rows);
 document.querySelectorAll('tbody tr').forEach((row,i)=>row.querySelectorAll('td.out').forEach((cell,j)=>cell.textContent=bad?'?':result[i][j]??'—'))
 }
 function table(){
 $('tbody').innerHTML=d.rows.map((r,i)=>`<tr><th>${i+1}</th>${m.inputs.map(({name,min,max},k)=>`<td><input aria-label="${name} [${i+1}]" type="number" min="${min}" max="${max}" value="${Number(r[k])}" required></td>`).join('')}${m.outputs.map(()=>'<td class="out"></td>').join('')}</tr>`).join('');
 $('#del').disabled=d.rows.length===1;$('#add').disabled=d.rows.length>=512;update()
 }
 $('tbody').oninput=e=>{let el=e.target;if(el.validity.valid){let cell=el.parentElement;d.rows[cell.parentElement.sectionRowIndex][cell.cellIndex-1]=el.valueAsNumber;commit()}update()};
 $('#add').onclick=()=>{d.rows.push([...d.rows.at(-1)]);table();commit();$('.scroll').scrollTop=1e6};
 $('#del').onclick=()=>{d.rows.pop();table();commit()};
 $('#demo').onclick=()=>{d.rows=m.demo.map(r=>[...r]);table();commit()};
 $('#v').onclick=()=>download('design.v',d.code);$('#tb').onclick=()=>download('tb.sv',m.bench(mod,d.rows));
 table();notice()
}
window.addEventListener('storage',e=>{if(!BS.owner&&e.key===key&&e.newValue){book=JSON.parse(e.newValue);if(location.hash==='#portfolio')render()}});
lang.onchange=()=>{try{BS.store.setItem('bs-language',lang.value)}catch{}let u=new URL(location.href);u.searchParams.set('lang',lang.value);history.replaceState(null,'',u);render()};
pick.onchange=()=>location.hash=pick.value;onhashchange=()=>{render();scrollTo(0,0)};render();
