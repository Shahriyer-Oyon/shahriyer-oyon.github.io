// Optional WebAssembly runtime, fetched only on explicit simulation.
import createNgspice from 'https://cdn.jsdelivr.net/npm/@o.z/ngspice-wasm@0.0.0/ngspice.js';
self.onmessage=async({data})=>{
 const lines=[],print=line=>lines.push(line);
 let status;
 try{
  const m=await createNgspice({noInitialRun:true,print,printErr:print});
  m.FS.writeFile('/model.cir',data);
  // ngspice queries memory availability even in the Emscripten virtual FS.
  m.FS.writeFile('/proc/meminfo','MemTotal:         262144 kB\nMemFree:          131072 kB\nMemAvailable:     131072 kB\n');
  const ptr=m.stackAlloc(16);
  ['ngspice','-b','/model.cir'].forEach((a,i)=>m.setValue(ptr+i*4,m.stringToUTF8OnStack(a),'i32'));
  m.setValue(ptr+12,0,'i32');status=m._main(3,ptr)
 }catch(e){status=e.status}
 const log=lines.join('\n');
 self.postMessage(status===0&&/No. of Data Rows\s*:\s*[1-9]/.test(log)?log:null)
}
