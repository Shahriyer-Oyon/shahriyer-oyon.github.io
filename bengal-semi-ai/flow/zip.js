function archive(files){
 const enc=new TextEncoder(),blocks=[],central=[];
 function pack(...args){const result=[];for(let [n,size] of args)for(let i=0;i<size;i++)result.push(n>>>(8*i)&255);return Uint8Array.from(result)}
 let size=0,dir=0;
 for(const [name,text] of Object.entries(files)){
  let n=enc.encode(name),data=typeof text==='string'?enc.encode(text):text,crc=-1;
  for(let b of data){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  const base=[[20,2],[2048,2],[0,2],[0,2],[33,2],[~crc,4],[data.length,4],[data.length,4],[n.length,2],[0,2]];
  let h=pack([0x04034b50,4],...base),c=pack([0x02014b50,4],[20,2],...base,[0,10],[size,4]);
  blocks.push(h,n,data);central.push(c,n);size+=h.length+n.length+data.length;dir+=c.length+n.length
 }
 const k=central.length/2;return new Blob([...blocks,...central,pack([0x06054b50,4],[0,4],[k,2],[k,2],[dir,4],[size,4],[0,2])])
}
