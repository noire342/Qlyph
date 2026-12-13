// Two independent archives, one RGB raster. Reuse the v1 optical symbols and
// v1 dense strips so a reader never has to reconstruct one to decode the other.
const isPartialName=name=>/^Nyanime-PARZIALE-[0-9a-f]{64}\.nyabk$/i.test(name);
function dualLayout(p,rate,board){
 if(p.k<=100||board.dense)return null;
 const target=Math.ceil(p.k*(1+rate));
 // For large archives preserve the streaming RGB16 layout. There are already
 // several pixels per optical module and a second full-size canvas is wasteful.
 if(target>=24000)return {...layout(p,rate),dual:true};
 // RGB8 leaves the visible optical contrast within 15/255 per channel.
 // Prefer whole pixels per module, respecting the existing decoder's limit
 // on redundancy. Align both axes to whole 18x12 records.
 const min=Math.sqrt((target+headerCount(target)+1)*216);
 const ideal=Math.max(board.w*2,Math.ceil(min/board.w)*board.w);
 const desired=ideal>min*1.26&&min>=2*board.w?min:ideal;
 const align=x=>Math.ceil(x/36)*36;
 for(const side of [align(desired),align(min),align(board.w)]){
  if(side<board.w)continue;
  const cols=side/18,rows=side/12,count=cols*rows,n=count-headerCount(count);
  if(n<target||n>4*p.k+16)continue;
  const pitch=1+side*3;
  const bytesPNG=51+rows*(12+pitch*12+5*Math.ceil(pitch*12/65535));
  return {dual:true,dense:true,depth:8,bits:12,dx:18,dy:12,w:side,h:side,cols,rows,count,scale:1,rate,bytesPNG}
 }
 return null
}
async function photoCopy(p,raw,budget=8192){
 if(p.k<=100||p.size>photoInputLimit||!(/\.nyabk$/i.test(p.name))||isPartialName(p.name))return null;
 requireOk(raw.length===p.size&&hex(await sha(raw))===hex(p.digest),'Backup diverso dal PNG.');
 // The name binds the reduced archive to the full SHA-256. This is a
 // provenance label, not a signature. The optical file has its own digest.
 const name='Nyanime-PARZIALE-'+hex(p.digest)+'.nyabk';
 for(let limit=Math.min(30000,budget);limit>=512;limit=Math.floor(limit*.66)){
  const reduced=await nyaEssentials(raw,limit);
  if(!reduced)return null;
  const packed=await pack(reduced.file,name);
  // On large boards one fewer row and column can buy enough contrast
  // per module to survive defocus. Keep at least 25% optical parity.
  const board=layout(packed,packed.k>24?.25:.5);
  if(dualLayout(p,.25,board))return {...reduced,pkg:packed,board};
  limit=Math.min(limit,reduced.file.length)
 }
 return null
}
function dualImage(p,rate,art,copy){
 if(copy)requireOk(copy.pkg.name==='Nyanime-PARZIALE-'+hex(p.digest)+'.nyabk','Copia di un altro backup.');
 const l=copy&&dualLayout(p,rate,copy.board);
 if(!l)return staticImage(p,layout(p,rate),art);
 const board=copy.board;
 // Rasterize the photographed layer first. Cap its working surface even
 // for the largest digital archive. Dense encoding itself streams by strip.
 const side=Math.max(1,Math.min(4,Math.floor(Math.min(l.w,l.h)/board.w)))*board.w;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=side;
 optical(copy.pkg,board,art).paint(canvas);
 const rgb=canvas.getContext('2d').getImageData(0,0,side,side).data;
 canvas.width=canvas.height=1;
 return {...staticImage(p,l,{w:side,rgb}),copy}
}
// Deterministic synthetic library with incompressible filler in an unknown
// protobuf field. No executable, real history or user settings are included.
function dualExample(){
 const field=(k,v)=>join(vint(8*k+2),vint(v.length),v);
 const num=(k,n)=>join(vint(8*k),vint(n));
 let seed=249;
 const noise=B.from({length:760000},()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>24));
 const words=['Luce','Sole','Luna','Nuvole','Vento','Ombre','Fuoco','Mare'];
 const parts=[num(500,0),field(990,noise)];
 for(let i=0;i<128;i++){
  const id=hex(noise.subarray(10*i,10*i+9)),url='/demo/'+id;
  const progress=join(field(1,enc.encode(url+'/1')),field(2,enc.encode('Demo 1')),num(6,i+1));
  const title=words[i%8]+' · '+words[(i>>3)%8]+' '+(i+1);
  parts.push(field(i%3?501:1,join(num(1,2),field(2,enc.encode(url)),field(3,enc.encode(title)),field(16,progress))))
 }
 return pako.gzip(join(...parts),{level:6})
}
