// Stand-alone behavioral models. Numeric parameters only, SI scaling in each deck.
const Signals=(()=>{
const fields={
 adc:['SAR ADC',['Resolution · bits',8,2,12,1],['Reference · V',1.8,0.2,5],['Sample · V',1.17,0,5]],
 dac:['R–2R DAC',['Resolution · bits',8,2,12,1],['Reference · V',1.8,0.2,5],['Input code',153,0,4095,1],['R · kΩ',10,1,1000],['MSB branch error · %',0,-10,10]],
 pll:['Integer-N PLL',['Reference · MHz',10,0.1,500],['Divider N',12,1,512,1],['Free VCO · MHz',112,0.1,500000],['Phase gain',0.15,0.01,0.8],['Integral gain',0.01,0.0001,0.2]],
 rf:['RF matching',['Inductor · nH',12,0.1,10000],['Capacitor · pF',2.4,0.01,10000],['Load · Ω',50,1,1000],['Series loss · Ω',2,0.01,100]],
 mixer:['Mixer + ADC',['RF · MHz',101,0.1,5000],['LO · MHz',96,0.1,5000],['Sample rate · MS/s',32,0.01,2000],['Resolution · bits',8,2,12,1]],
 cmos:['CMOS inverter',['Supply · V',1.8,1.1,3.3],['NMOS width · µm',1,0.25,100],['PMOS width · µm',2,0.25,100],['Length · µm',0.18,0.15,2]]
};
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const num=v=>Math.abs(v)<1e-11?0:+v.toPrecision(6);
function sarRTL(n){
 const rtl=`module sar_controller(input wire clk,rst,start,ge,
   output reg busy, done, output reg [${n-1}:0] trial, code);
  reg [${n-1}:0] mask;
  wire [${n-1}:0] accepted = ge ? trial : trial & ~mask;
  always @(posedge clk) begin
    if (rst) begin
      busy<=0; done<=0; mask<=0; trial<=0; code<=0;
    end else begin
      done<=0;
      if (start && !busy) begin
        mask<=${n}'d${2**(n-1)}; trial<=${n}'d${2**(n-1)}; busy<=1;
      end else if (busy) begin
        mask<=mask>>1;
        trial<=accepted|(mask>>1);
        if (mask==1) begin code<=accepted; done<=1; busy<=0; end
      end
    end
  end
endmodule
`;
 const tb=`\x60timescale 1ns/1ps
module tb;
  reg clk=0,rst=1,start=0;
  wire busy,done;
  wire [${n-1}:0] trial,code;
  integer i;
  wire ge = i >= int'(trial);
  sar_controller dut(.*);
  task tick;begin #5;clk=1;#5;clk=0;end endtask
  initial begin
    tick();rst=0;
    for(i=0;i<${2**n};i=i+1)begin
      start=1;tick();start=0;
      repeat(${n}) tick();
      if(done!==1 || busy!==0 || code!==i[${n-1}:0]) $fatal(1,"code %d failed",i);
    end
    $display("PASS ${2**n} conversion codes");$finish;
  end
endmodule
`;
 return {'design.v':rtl,'tb.sv':tb}
}
function run(key,v){
 const [a,b,c,d,e]=v,files={},pi=Math.PI;
 let stats,title,units,note,rows=[],deck='';
 if(key==='adc'){
  const step=b/2**a;let q=0;
  for(let i=a-1;i>=0;i--){
   const trial=q+2**i,level=trial*step;
   if(c>=level)q=trial;
   rows.push([a-i,level,c,q])
  }
  title='Successive approximation';units=['Decision','Trial (V)','Input (V)','Accepted code'];
  stats=[['Output code',q],['LSB',num(1000*step)+' mV'],['Residue',num((c-q*step)*1000)+' mV']];
  note=(c>=b?'Input clipped at full scale. ':'')+'Ideal held input, unipolar reference and perfect comparator. The synthesizable controller expects ge = 1 when the input reaches the trial voltage. DAC, comparator and sample switch are external.';
  Object.assign(files,sarRTL(a))
 }else if(key==='dac'){
  if(c>=2**a)throw Error('Use an input code from 0 to '+(2**a-1)+' for this resolution.');
  const r=d*1000,h=1+e/100;
  // The lower ladder is a 2R Thevenin branch at the MSB node.
  const value=q=>((q>>(a-1))*b+(q%(2**(a-1)))*b/(2**(a-1))*h)/(1+h);
  let inl=0,dnl=0,step=b/2**a;
  rows=seq(2**a,q=>{
   const z=value(q),i=(z-q*step)/step,j=q?(z-value(q-1))/step-1:0;
   inl=Math.max(inl,Math.abs(i));dnl=Math.max(dnl,Math.abs(j));
   return [q,z,q*step,i,j]
  });
  title='Ladder transfer';units=['Code','Output (V)','Ideal (V)','INL (LSB)','DNL (LSB)'];
  stats=[['Output',num(value(c))+' V'],['Peak |INL|',num(inl)+' LSB'],['Peak |DNL|',num(dnl)+' LSB']];
  note='Unloaded R–2R ladder. INL uses the ideal reference line. One branch mismatch is modeled. The SPICE operating point uses the selected code.';
  deck='R-2R DAC, output n0\n';
  for(let i=0;i<a;i++){
   deck+=`V${i} b${i} 0 ${(c>>(a-1-i)&1)*b}\nRbit${i} b${i} n${i} ${2*r*(i?1:h)}\n`;
   if(i)deck+=`Rlink${i} n${i-1} n${i} ${r}\n`
  }
  deck+=`Rend n${a-1} 0 ${2*r}\n.op\n.print op v(n0)\n`
 }else if(key==='pll'){
  const target=a*b;let phase=0,acc=0,f=c,settled=0;
  rows=seq(500,i=>{
   const row=[i,f,target,phase];
   phase+=1-f/target;phase-=Math.floor(phase+0.5);
   acc+=phase*e;f=Math.max(0,c+target*(d*phase+acc));
   settled=Math.abs(f-target)<target*0.001&&Math.abs(phase)<0.01?settled+1:0;return row
  });
  title='Frequency acquisition';units=['Reference cycle','VCO (MHz)','Target (MHz)','Phase (cycles)'];
  stats=[['Target',num(target)+' MHz'],['Final VCO',num(f)+' MHz'],['Settled for 20 cycles',settled>=20?'Yes':'No']];
  note='Sampled PI loop with wrapped phase error. Settling requires frequency error below 0.1% and phase error below 0.01 cycles. No VCO range, phase noise, spur or jitter signoff.';
  files['loop.py']=`# Python 3, sampled PLL\nimport math\nphase=acc=0.0\nf=${c}\ntarget=${target}\nfor i in range(500):\n    print(i,f,target,phase,sep=',')\n    phase+=1-f/target\n    phase-=math.floor(phase+0.5)\n    acc+=phase*${e}\n    f=max(0,${c}+target*(${d}*phase+acc))\n`
 }else if(key==='rf'){
  const L=a*1e-9,C=b*1e-12,f0=1/(2*pi*Math.sqrt(L*C)),R=c+d;
  rows=seq(401,i=>{
   const w=2*pi*f0*2**((i-200)/100),x=w*L-1/(w*C);
   const s=Math.hypot(R-50,x)/Math.hypot(R+50,x);
   return [w/(2*pi*1e6),20*Math.log10(Math.max(s,1e-8)),20*Math.log10(2*Math.sqrt(50*c)/Math.hypot(R+50,x))]
  });
  title='50 Ω series matching network';units=['Frequency (MHz)','S11 (dB)','Power gain (dB)'];
  stats=[['Resonance',num(f0/1e6)+' MHz'],['S11 at resonance',num(rows[200][1])+' dB'],['Loaded Q',num(2*pi*f0*L/(R+50))]];
  note='Lumped series RLC with a real source and load. Display floor −160 dB. Add package and extracted interconnect before RF validation.';
  deck=`Series matching network\nVsrc src 0 AC 1\nRs src port 50\nL1 port a ${L}\nC1 a b ${C}\nRloss b out ${d}\nRl out 0 ${c}\n.ac dec 300 ${f0/4} ${4*f0}\n.print ac vm(out) vp(out)\n`
 }else if(key==='mixer'){
  const f=Math.abs(a-b),alias=Math.abs(f-c*Math.round(f/c)),max=2**d-1;
  rows=seq(192,i=>{let z=Math.cos(2*pi*f*i/c),code=Math.round((z+1)*max/2);return [i,z,code*2/max-1,code]});
  title='Downconversion and sampling';units=['Sample','Ideal IF','Quantized IF','Output code'];
  stats=[['Difference',num(f)+' MHz'],['Baseband alias',num(alias)+' MHz'],['Above Nyquist',f>c/2?'Yes':'No']];
  note='Ideal product mixer. An ideal filter rejects the sum component before normalized sampling. The SPICE deck exposes both tones at mix.';
  deck=`Product mixer\nVrf rf 0 SIN(0 1 ${a}Meg)\nVlo lo 0 SIN(0 1 ${b}Meg)\nBmix mix 0 V=2*v(rf)*v(lo)\nRload mix 0 1k\n.tran ${1e-6/(40*(a+b))} ${1e-6*50/Math.max(a,b)}\n.print tran v(mix)\n`
 }else{
  const current=(gs,ds,k)=>gs<=0?0:k*(ds>=gs?gs*gs/2:gs*ds-ds*ds/2)*(1+0.04*ds);
  rows=seq(401,i=>{
   let x=i*a/400,l=0,h=a;
   for(let j=0;j<44;j++){
    const y=(l+h)/2;
    if(current(x-0.45,y,200*b/d)>current(a-x-0.45,a-y,100*c/d))h=y;else l=y
   }
   return [x,(l+h)/2,x,current(x-0.45,(l+h)/2,200*b/d)]
  });
  title='DC transfer characteristic';units=['Input (V)','Output (V)','Unity (V)','Supply (µA)'];
  stats=[['Trip point',num(rows.find(r=>r[0]>=r[1])[0])+' V'],['Peak current',num(Math.max(...rows.map(r=>r[3])))+' µA'],['Wp / Wn',num(c/b)]];
  note='Illustrative Level 1 long-channel MOS equations with channel length modulation. Replace these educational models with your PDK before sizing silicon.';
  deck=`CMOS inverter\nVdd dd 0 ${a}\nVin in 0 0\nMn out in 0 0 n L=${d}u W=${b}u\nMp out in dd dd p L=${d}u W=${c}u\n.model n NMOS(level=1 VTO=0.45 KP=200u LAMBDA=0.04)\n.model p PMOS(level=1 VTO=-0.45 KP=100u LAMBDA=0.04)\n.dc Vin 0 ${a} ${a/400}\n.print dc v(out)\n`
 }
 if(deck)files[key+'.cir']=deck+'.end\n';
 files['sweep.csv']=[units.join(','),...rows.map(r=>r.join(','))].join('\n')+'\n';
 files['model.json']=JSON.stringify({name:fields[key][0],inputs:Object.fromEntries(fields[key].slice(1).map(([label],i)=>[label,v[i]])),stats,note},null,2);
 return {files,rows,units,title,stats,note}
}
return {fields,run}
})();
if(typeof module!=='undefined')module.exports=Signals;
