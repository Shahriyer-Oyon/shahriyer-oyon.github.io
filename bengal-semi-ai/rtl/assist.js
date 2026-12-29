// Local intent suggestions. TF-IDF nearest-centroid classifier, fitted on labeled phrases.
// Suggestions are never compiled automatically.
const suggestBlock=(()=>{
 const training={
 'adder':['add two numbers','sum of both inputs','add unsigned values','addition','দুইটা সংখ্যা যোগ করবে','যোগফল চাই','duita number jog korbe','যোগ করতে চাই'],
 'full adder':['sum carry in carry out','add with cin','full adder with carry input','ক্যারি ইন ক্যারি আউট সহ যোগ'],
 'subtractor':['subtract two numbers','difference of two values','a minus b','বিয়োগ করবে','বিয়োগফল','biyog koro'],
 'multiplier':['multiply two numbers','product of two inputs','multiplication','গুণ করতে চাই','দুইটা সংখ্যা গুণ করবে','gun korbe'],
 'comparator':['compare two numbers','greater less equal','larger input','দুইটা মান তুলনা','বড় ছোট'],
 'ALU':['arithmetic logic unit','add subtract and xor','alu','গাণিতিক এবং লজিক অপারেশন'],
 'priority encoder':['highest set bit index','find first one from msb','priority encoder','সর্বোচ্চ বিট'],
 'multiplexer':['select one of two inputs','choose between two values','multiplexer mux','দুইটা থেকে একটা বেছে নেবে'],
 'counter':['count up every clock cycle','increase by one','counter','pulse count','গুনতে চাই','গণনা করবে','প্রতি ক্লকে এক বাড়বে','proti clock e ek barbe'],
 'register':['store a value','remember one word','hold input','register','একটি মান ধরে রাখবে'],
 'register file':['register file','four addressable registers','read write register bank','চারটি রেজিস্টার'],
 'fifo':['fifo queue','buffer first in first out','queue with push and pop','আগে আসলে আগে বের হবে']
 };
 function features(s){
  const words=s.toLowerCase().replace(/[\d০-৯]/g,'').split(/[^\p{L}\p{M}]+/u).filter(w=>w.length>1&&!['the','of','my','me','an','two','bit','bits','design','make','একটা','বিট','করবে','চাই'].includes(w));
  let a=new Set();
  for(let word of words){a.add('='+word);let t=' '+word+' ';for(let i=0;i<t.length-2;i++)a.add(t.slice(i,i+3))}
  return a
 }
 const docs=Object.entries(training).map(([label,rows])=>[label,rows.map(features)]);
 let idf=new Map();
 for(let [,rows] of docs)for(let f of new Set(rows.flatMap(r=>[...r])))idf.set(f,(idf.get(f)||0)+1);
 function norm(v){let size=Math.hypot(...v.values())||1;for(let [f,n] of v)v.set(f,n/size);return v}
 function vector(set){let v=new Map;for(let f of set)v.set(f,(f.startsWith('=')?2:1)*Math.log(1+docs.length/(idf.get(f)||1)));return norm(v)}
 const model=docs.map(([k,rs])=>{let m=new Map;for(let r of rs)for(let [f,n] of vector(r))m.set(f,(m.get(f)||0)+n);return [k,norm(m)]});
 return text=>{
  const v=vector(features(text)),rank=model.map(([k,m])=>[k,[...v].reduce((t,[f,n])=>t+n*(m.get(f)||0),0)]).sort((a,b)=>b[1]-a[1]);
  const w=text.replace(/[০-৯]/g,c=>'০১২৩৪৫৬৭৮৯'.indexOf(c)).match(/(\d+)\s*-?\s*(?:bit|বিট)/i)?.[1]||8;
  if(+w<1||+w>16||rank[0][1]<0.16||rank[0][1]-rank[1][1]<0.04)return null;
  return w+'-bit '+rank[0][0]
 }
})();
if(typeof module!=='undefined')module.exports=suggestBlock;

