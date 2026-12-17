// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Two independent archives, one high-contrast RGB raster (no paintings!).
// The visible 4 MSBs (RGB8) or 3 MSBs (RGB16) carry a crisp Qlyph optical code;
// the low bits carry the complete lossless digital archive up to 500 MiB.
const isPartialName=name=>/^Nyanime-PARZIALE-[0-9a-f]{64}\.nyabk$/i.test(name);
function dualLayout(p,rate,board){
 const base=layout(p,rate,'auto');
 if(!base.dense||board.dense)return null;
 const denseRate=rate!=null?rate:(p.k<1600?.25:1/12);
 const target=Math.ceil(p.k*(1+denseRate));
 if(target>=24000)return {...base,dual:true};
 // Match the Fibonacci Golden-Ratio aspect (board.w : board.h) cleanly on 18x12 RGB8 dense tiles!
 const asp=board.w/board.h;
 const minArea=(target+headerCount(target)+1)*216;
 const minW=Math.max(board.w,Math.sqrt(minArea*asp));
 const idealW=Math.max(board.w*2,Math.ceil(minW/board.w)*board.w);
 const desiredW=idealW>minW*1.26&&minW>=2*board.w?minW:idealW;
 const alignW=x=>Math.ceil(x/18)*18, alignH=y=>Math.ceil(y/12)*12;
 for(const w0 of [desiredW,minW,board.w]){
  const w=alignW(Math.max(board.w,w0));
  const h=alignH(Math.max(board.h,Math.round(w/asp)));
  const cols=w/18, rows=h/12, count=cols*rows, n=count-headerCount(count);
  if(n<target||n>4*p.k+32)continue;
  const pitch=1+w*3;
  const bytesPNG=51+rows*(12+pitch*12+5*Math.ceil(pitch*12/65535));
  return {dual:true,dense:true,depth:8,bits:12,dx:18,dy:12,w,h,cols,rows,count,scale:1,rate:denseRate,bytesPNG};
 }
 return null;
}
async function photoCopy(p,raw,budget=16384,pref='auto'){
 if(!layout(p,null,'auto').dense||p.size>photoInputLimit||!(/\.nyabk$/i.test(p.name))||isPartialName(p.name))return null;
 requireOk(raw.length===p.size&&hex(await sha(raw))===hex(p.digest),'Backup diverso dal PNG.');
 const name='Nyanime-PARZIALE-'+hex(p.digest)+'.nyabk';
 for(let limit=Math.min(65536,budget);limit>=512;limit=Math.floor(limit*.66)){
  const reduced=await nyaEssentials(raw,limit);
  if(!reduced)return null;
  const packed=await pack(reduced.file,name);
  const board=layout(packed,null,pref);
  if(!board.dense&&dualLayout(p,.25,board))return {...reduced,pkg:packed,board};
  limit=Math.min(limit,reduced.file.length);
 }
 return null;
}
function dualImage(p,rate,copy,pref='auto',shape='auto',ratePref='auto'){
 if(copy)requireOk(copy.pkg.name==='Nyanime-PARZIALE-'+hex(p.digest)+'.nyabk','Copia di un altro backup.');
 const l=copy&&dualLayout(p,rate,copy.board);
 if(!l)return staticImage(p,layout(p,rate,pref,ratePref,false,shape));
 const board=copy.board;
 const sc=Math.max(1,Math.min(4,Math.floor(Math.min(l.w/board.w,l.h/board.h))));
 const cw=board.w*sc, ch=board.h*sc;
 const canvas=document.createElement('canvas');canvas.width=cw;canvas.height=ch;
 optical(copy.pkg,board).paint(canvas);
 const rgb=canvas.getContext('2d').getImageData(0,0,cw,ch).data;
 canvas.width=canvas.height=1;
 return {...staticImage(p,l,{w:cw,h:ch,rgb}),copy};
}
// Deterministic synthetic library with incompressible filler in an unknown protobuf field.
function dualExample(){
 const field=(k,v)=>join(vint(8*k+2),vint(v.length),v);
 const num=(k,n)=>join(vint(8*k),vint(n));
 let seed=249;
 const noise=B.from({length:760000},()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>24));
 const words=['Luce','Sole','Luna','Nuvole','Vento','Ombre','Fuoco','Mare'];
 const parts=[num(500,0),field(990,noise)];
 for(let i=0;i<128;i++){
  const id=hex(noise.subarray(10*i,10*i+9)), url='/demo/'+id;
  const progress=join(field(1,enc.encode(url+'/1')),field(2,enc.encode('Demo 1')),num(6,i+1));
  const title=words[i%8]+' · '+words[(i>>3)%8]+' '+(i+1);
  parts.push(field(i%3?501:1,join(num(1,2),field(2,enc.encode(url)),field(3,enc.encode(title)),field(16,progress))));
 }
 return pako.gzip(join(...parts),{level:6});
}
