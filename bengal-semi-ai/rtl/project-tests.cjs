// Run with node project-tests.cjs. Add --rtl to run Icarus Verilog on each export.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const Bengal = require('./engine.js');
const Projects = require('./projects.js');
const prompt = text => Bengal.compile({mode:'prompt',text,goal:'size'});
const rtl = process.argv.includes('--rtl');
const dir = fs.mkdtempSync(path.join(os.tmpdir(),'bengal-validation-'));
const cases = [...Projects.menu.filter(s=>!Projects.destination(s)), '16-bit FIFO depth 8',
 '16-bit MAC','8-bit RAM depth 32','8-bit adder','8-bit ALU','8-bit counter','Detect 1011'];
let vectors=0;
try {
 for (const text of cases) {
  const d=prompt(text);
  vectors+=d.tests.length;
  const files=Bengal.files(d);
  assert.equal(JSON.parse(files['spec.json']).module,d.name);
  assert.ok(files['design.v'].includes('module '+d.name+' '));
  assert.equal(files['vectors.csv'].trim().split('\n').length,d.tests.length+1);
  for(const vector of d.tests){
   if(d.sequential)d.tick(vector.xs);
   assert.deepEqual(d.run(vector.xs).ys,vector.ys);
  }
  if(d.sequential){d.restart();assert.equal(d.ticks,0)}
  if(rtl){
   for(const name of ['design.v','tb.sv'])fs.writeFileSync(path.join(dir,name),files[name]);
   execFileSync('iverilog',['-g2012','-s','tb','-o','sim','design.v','tb.sv'],{cwd:dir});
   const result=execFileSync('vvp',['sim'],{cwd:dir,encoding:'utf8'});
   assert.ok(result.includes('PASS '+d.tests.length+' vectors'),d.name);
  }
 }
 for(const s of ['17-bit RAM','FIFO depth 3','4-bit sensor threshold 16','12-bit UART','UART TX 50 MHz 1 baud','8-bit FIFO with parity','16-bit scan chain depth 256']){
  assert.throws(()=>prompt(s));
 }
 const expected=prompt(cases[0]).rtl;
 for(const s of ['একটা ১২ বিট সেন্সর চিপ ৮ ওয়ার্ডের ফিফো সহ থ্রেশহোল্ড ২০০০ বানাও','ekta 12 bit sensor chip 8-word FIFO soho threshold 2000 banai daw']){
  assert.equal(prompt(s).rtl,expected);
 }
 assert.equal(Projects.destination('RC low pass 1 kHz 10 nF'),'../ai.html?hz=1000&nf=10#analog');
 assert.equal(Projects.destination('4-lane INT4 dot product max delay 1 ns'),'../platform/?lanes=4&delay=1');
 console.log(cases.length,'designs,',vectors,'vectors checked',rtl?'with Icarus':'with browser models');
} finally {fs.rmSync(dir,{recursive:true,force:true})}

