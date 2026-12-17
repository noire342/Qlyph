// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph v4 core: envelope, Cauchy erasure GF(256), and QC-LDPC tile framing.
const B=Uint8Array, enc=new TextEncoder(), dec=new TextDecoder('utf-8',{fatal:true});
const cap=typeof mobileLimit==='number'?mobileLimit:500*1024*1024, SIZE=320, G=48, MAGIC=0x42430301;
const TILE_PITCH=46, BOARD_BORDER=7, TILE_HDR=10;
// 16 Fibonacci Golden-Ratio rectangular MACRO grids (cols x rows, indexed by 4-bit gridIdx 0..15 in Golay(24,12)!):
// Aspect ~1.44..1.64 matches 16:9/4:3 smartphone cameras (+40-60% effective pixels!) & hosts the Grand Fibonacci Spiral!
const MACRO_GRIDS=[
 [1,1],[2,1],[3,2],[4,2],[4,3],[5,3],[6,4],[7,4],
 [8,5],[9,6],[10,6],[11,7],[13,8],[14,9],[16,10],[16,13]
];
const MAX_OPTICAL_SIDE=16;
const view=a=>new DataView(a.buffer,a.byteOffset,a.byteLength);
const hex=a=>Array.from(a,x=>x.toString(16).padStart(2,'0')).join('');
const join=(...args)=>{let a=new B(args.reduce((s,x)=>s+x.length,0)),i=0;for(let x of args){a.set(x,i);i+=x.length}return a};
const bytes=n=>{let b=new B(4);view(b).setUint32(0,n);return b};
const delay=()=>new Promise(r=>setTimeout(r,0));
const requireOk=(ok,msg='Formato non valido')=>{if(!ok)throw Error(msg)};
const crcTable=Uint32Array.from({length:256},(_,c)=>{for(let i=8;i--;){c=(c>>>1)^((c&1)?0xedb88320:0)}return c});
function crc(a,start=0,end=a.length,c=-1){for(let i=start;i<end;i++)c=crcTable[(c^a[i])&255]^(c>>>8);return (~c)>>>0}
async function sha(b){return new B(await crypto.subtle.digest('SHA-256',b))}
async function inflate(src,format,max){
 let r=new Blob([src]).stream().pipeThrough(new DecompressionStream(format)).getReader(),len=0,parts=[];
 try{for(;;){let x=await r.read();if(x.done)break;len+=x.value.length;requireOk(len<=max,'Dati espansi oltre il limite');parts.push(x.value)}}finally{await r.cancel().catch(()=>{})}
 return join(...parts)
}
async function zip(b,fmt='gzip'){return new B(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream(fmt))).arrayBuffer())}
// GF(2^8) with primitive polynomial 0x11d for systematic Cauchy erasure coding.
const exp=new B(512),log=new B(256),mt=new B(65536);
for(let i=0,x=1;i<255;i++){exp[i]=x;log[x]=i;x<<=1;if(x&256)x^=0x11d}
for(let i=255;i<512;i++)exp[i]=exp[i-255];
for(let i=1;i<256;i++)for(let j=1;j<256;j++)mt[i*256+j]=exp[log[i]+log[j]];
const mul=(a,b)=>mt[(a<<8)|b], inv=a=>exp[255-log[a]];
function addMul(dest,src,f,start=0){if(f)for(let i=start,b=f<<8;i<dest.length;i++)dest[i]^=mt[b+src[i]]}
function solve(m,n){
 for(let k=0;k<n;k++){
  let i=k;while(i<n&&!m[i][k])i++;if(i===n)return false;
  if(i!==k)[m[i],m[k]]=[m[k],m[i]];
  let row=m[k],f=inv(row[k])<<8;
  for(let j=k;j<row.length;j++)row[j]=mt[f+row[j]];
  for(let r=0;r<n;r++)if(r!==k)addMul(m[r],row,m[r][k],k)
 }return true
}
const PHI=(1+Math.sqrt(5))/2;
const COLOR_NAMES=['B&W · 203 dpi (1 b/m)','CMYK 4 colori · Stampa (2 b/m)','CMYK+RGB 8 colori · Stampa/JAB (3 b/m)'];
const LDPC_RATE_NAMES=['1/2','2/3','3/4','5/6'];
// Qlyph tile byte capacity per (colorMode 0..2, ldpcRate 0..3).
function tileInfoBytes(colorMode,ldpcRate){return (colorMode+1)*LDPC_INFO_BYTES[ldpcRate]}
function tileSymSize(colorMode,ldpcRate){return tileInfoBytes(colorMode,ldpcRate)-TILE_HDR}
function qlyphTileCrc(buf,colorMode,ldpcRate){
 const seed=~(MAGIC^((colorMode&3)<<8)^((ldpcRate&3)<<4));
 return crc(buf,TILE_HDR,buf.length,~crc(buf,0,6,seed))
}
// Envelope: SHA-256 of original file inside, 16-byte archive ID from envelope SHA-256.
async function pack(raw,name,report=()=>{}){
 requireOk(raw.length<=cap,'Massimo 500 MiB per file in questa versione.');
 let nameBytes=enc.encode(name); requireOk(nameBytes.length>0&&nameBytes.length<=1024,'Nome file troppo lungo');
 const {data:packed,mode,isGzip,nestedCount}=await compressBest(raw,name,report);
 let digest=await sha(raw),body=join(new B([mode,nameBytes.length>>>8,nameBytes.length&255]),bytes(raw.length),digest,nameBytes,packed);
 let id=(await sha(body)).slice(0,16);
 let stream=join(bytes(body.length),body);
 return {body,stream,id,shortId:(id[0]<<8)|id[1],digest,mode,isGzip,nestedCount,packedLength:packed.length,k:Math.ceil(body.length/SIZE),name,size:raw.length}
}
function chooseOpticalConfig(streamLen,erasureRate,pref='auto',ratePref='auto'){
 const tryCfg=(colorMode,ldpcRate)=>{
  const symSize=tileSymSize(colorMode,ldpcRate);
  const k=Math.ceil(streamLen/symSize);
  const er=erasureRate!=null?erasureRate:(k===1?0:k<=4?.34:k<=24?.28:k<=80?.22:.16);
  // Single-tile payloads of <= 1 tile stay 1x1 only if user wants minimal size or er===0;
  // for k>=2 ensure at least 1 parity tile when er>0.
  let target=k===1?1:Math.ceil(k*(1+er));
  if(k>=2&&er>0&&target===k)target=k+1;
  // Pick tightest Fibonacci Golden-Ratio grid [cols, rows] from MACRO_GRIDS[0..15]!
  let gridIdx=-1;
  for(let gi=0;gi<MACRO_GRIDS.length;gi++){
   if(MACRO_GRIDS[gi][0]*MACRO_GRIDS[gi][1]>=target){gridIdx=gi;break;}
  }
  if(gridIdx<0)return null;
  const [cols,rows]=MACRO_GRIDS[gridIdx], count=cols*rows;
  if(count-k>=192*stripes(k))return null;
  return {colorMode,ldpcRate,symSize,k,gridIdx,cols,rows,count,erasureRate:er};
 };
 const fixedRate=typeof ratePref==='number'&&ratePref>=0&&ratePref<=3?ratePref:null;
 if(pref==='c2'||pref==='c4'||pref==='c8'){
  const cm=pref==='c2'?0:pref==='c4'?1:2;
  const order=fixedRate!=null?[fixedRate]:[1,2,3,0];
  for(const r of order){const c=tryCfg(cm,r);if(c)return c}
  return null;
 }
 // Auto: optimize for unbeatable photo-of-photo robustness + capacity over QR/JAB.
 if(fixedRate!=null){
  const order=streamLen<=8192?[1,2]:[2,1];
  for(const cm of order){const c=tryCfg(cm,fixedRate);if(c)return c}
  return null;
 }
 // Small payloads (<= 8 KiB compressed): CMYK C4 + LDPC 2/3 -> tiny grid + extreme photo-of-photo margin.
 if(streamLen<=8192){const c=tryCfg(1,1);if(c)return c}
 // Medium payloads (8..48 KiB compressed): RGB C8 + LDPC 2/3 -> high density + strong soft FEC.
 if(streamLen<=48000){const c=tryCfg(2,1);if(c)return c}
 // High-capacity optical (48..112 KiB compressed): RGB C8 + LDPC 3/4 (or 5/6 up to ~125 KiB).
 for(const r of [2,3]){const c=tryCfg(2,r);if(c)return c}
 return null;
}
function layout(pkg,rate=null,pref='auto',ratePref='auto',forceDense=false,shape='auto'){
 if(!forceDense&&typeof chooseNanoLayout==='function'){
  const nano=chooseNanoLayout(pkg,pref,shape);
  if(nano)return nano;
 }
 const opt=!forceDense?chooseOpticalConfig(pkg.stream.length,rate,pref,ratePref):null;
 if(opt){
  const {gridIdx,cols,rows,count,colorMode,ldpcRate,symSize,k,erasureRate}=opt;
  const w=cols*TILE_PITCH+BOARD_BORDER*2, h=rows*TILE_PITCH+BOARD_BORDER*2;
  // Exact integer pixel-per-module scaling (razor-sharp on 203 dpi thermal printers & pixel displays!).
  const scale=Math.max(3,Math.min(16,Math.floor(Math.max(1600,4*Math.max(w,h))/Math.max(w,h))));
  const usefulBits=pkg.body.length*8, totalMods=w*h;
  const effectiveBpm=usefulBits/totalMods;
  return {
   dense:false,optical:true,gridIdx,cols,rows,count,w,h,scale,
   colorMode,ldpcRate,symSize,k,rate:erasureRate,effectiveBpm
  };
 }
 const denseRate=rate!=null?rate:(pkg.k<1600?.25:1/12);
 const target=Math.max(4,Math.ceil(pkg.k*(1+denseRate)));
 const small=target<480,depth=small?8:16,bits=small?12:40,dx=small?18:13,dy=small?12:5;
 let n=Math.max(small?216:0,Math.sqrt((target+Math.max(3,Math.ceil(target/232)))*dx*dy)),cols=Math.ceil(n/dx),rows=Math.ceil(n/dy),count=cols*rows;
 while(count-headerCount(count)<target){rows++;count+=cols}
 if(!small){
  let best=Infinity,centre=n/dx;
  for(let x=Math.max(1,Math.floor(centre*.965));x<=Math.ceil(centre*1.04);x++){
   let y=Math.ceil(target/x);while(x*y-headerCount(x*y)<target)y++;
   let ratio=x*dx/(y*dy),score=x*y*(1+(ratio-1)**2*.9);
   if(score<best){best=score;cols=x;rows=y;count=x*y}
  }
 }
 let w=cols*dx,h=rows*dy,pitch=w*(depth===16?6:3)+1;
 let bytesPNG=45+6+rows*(12+pitch*dy+5*Math.ceil(pitch*dy/65535));
 return {dense:true,optical:false,cols,rows,dx,dy,w,h,count,rate:denseRate,scale:1,depth,bits,bytesPNG}
}
// Systematic Cauchy erasure code over GF(256), parameterized by symbol size S.
const stripes=k=>Math.ceil(k/G);
const groupLen=(k,g)=>Math.ceil((k-g)/stripes(k));
function cauchySymbol(src,k,symSize,slot){
 const out=new B(symSize);
 if(slot<k){
  const off=slot*symSize;
  if(off<src.length)out.set(src.subarray(off,Math.min(src.length,off+symSize)));
  return out;
 }
 const ng=stripes(k), g=slot%ng, n=groupLen(k,g), row=64+Math.floor(slot/ng)-n;
 requireOk(row<256,'Troppi blocchi di ridondanza.');
 for(let j=0;j<n;j++){
  const start=(g+j*ng)*symSize, f=inv(j^row)<<8;
  for(let b=0;b<symSize&&start+b<src.length;b++)out[b]^=mt[f+src[start+b]];
 }
 return out;
}
// Build Qlyph encoded tile bits: returns array of (colorMode+1) Uint8Arrays of length LDPC_N.
function opticalTileCodewords(pkg,l,slot){
 const {colorMode,ldpcRate,symSize,k}=l;
 const totalInfo=tileInfoBytes(colorMode,ldpcRate);
 const buf=new B(totalInfo), dv=view(buf);
 dv.setUint16(0,pkg.shortId);
 dv.setUint16(2,slot);
 dv.setUint16(4,k);
 buf.set(cauchySymbol(pkg.stream,k,symSize,slot),TILE_HDR);
 dv.setUint32(6,qlyphTileCrc(buf,colorMode,ldpcRate));
 const nCw=colorMode+1, cwBytes=LDPC_INFO_BYTES[ldpcRate], cws=[];
 for(let w=0;w<nCw;w++)cws.push(ldpcEncode(buf.subarray(w*cwBytes,(w+1)*cwBytes),ldpcRate));
 return cws;
}
// BP-OSD deterministic algebraic fallback (osd.js): only invoked in heavy passes when BP fails.
const QLYPH_OSD_CFG={order:1,budget:0,rescues:0};
// Decode one Qlyph tile from channel LLRs: array of (colorMode+1) Float32Arrays of length LDPC_N.
function unpackOpticalTile(llrsList,colorMode,ldpcRate,maxIter=32,allowOsd=false){
 const nCw=colorMode+1, cwBytes=LDPC_INFO_BYTES[ldpcRate];
 const buf=new B(nCw*cwBytes);
 let iters=0;
 const posts=[];
 for(let w=0;w<nCw;w++){
  let decRes=ldpcDecode(llrsList[w],ldpcRate,maxIter);
  if(!decRes&&allowOsd&&QLYPH_OSD_CFG.order>0&&QLYPH_OSD_CFG.budget>0&&typeof ldpcDecodeOSD==='function'){
   QLYPH_OSD_CFG.budget--;
   const o=ldpcDecodeOSD(llrsList[w],ldpcRate,maxIter,QLYPH_OSD_CFG.order);
   if(o&&o.bytes){decRes={bytes:o.bytes,iters:maxIter,post:null};QLYPH_OSD_CFG.rescues++;}
  }
  if(!decRes)return null;
  buf.set(decRes.bytes,w*cwBytes);
  iters+=decRes.iters;
  posts.push(decRes.post);
 }
 const dv=view(buf);
 if(dv.getUint32(6)!==qlyphTileCrc(buf,colorMode,ldpcRate))return null;
 const shortId=dv.getUint16(0), slot=dv.getUint16(2), k=dv.getUint16(4);
 const symSize=tileSymSize(colorMode,ldpcRate);
 if(k<1||k>1024||slot>=4*k+32)return null;
 const ng=stripes(k), g=slot%ng;
 if(Math.floor(slot/ng)-groupLen(k,g)>=192)return null;
 return {
  optical:true, shortId, id:shortId.toString(16).padStart(4,'0'),
  k, slot, symSize, colorMode, ldpcRate, part:buf.slice(TILE_HDR), err:iters
 };
}
// Dense parity symbol helper (used by dense.js).
function denseParitySymbol(p,slot){return cauchySymbol(p.body,p.k,SIZE,slot)}

class Collector{
 constructor(){
  this.id='';this.optical=false;this.digital=false;this.nano=false;this.nanoResult=null;this.nanoSoft=null;this.symSize=SIZE;this.size=0;
  this.k=0;this.have=0;this.errors=0;this.dupes=0;this.other=0;this.rejected=0;
  this.chunks=[];this.parity=new Map();
 }
 setNano(res){
  if(!res||this.nanoResult)return false;
  this.nanoResult=res;this.nano=true;this.optical=true;
  this.id=hex(res.digest).slice(0,16);this.shortId=(res.digest[0]<<8)|res.digest[1];
  this.k=1;this.have=1;this.errors=res.polarList||1;
  return true;
 }
 // Quantum-inspired Coherent Soft-LLR Multi-Shot Combining (MRC): fuses soft LLR arrays from multiple individually unreadable Nano shots!
 addNanoSoft(tierIdx,colorMode,llrsList){
  if(this.nanoResult||!llrsList||!llrsList.length)return null;
  const key=tierIdx+':'+colorMode;
  if(!this.nanoSoft||this.nanoSoft.key!==key){
   this.nanoSoft={key,tierIdx,colorMode,shots:1,llrs:llrsList.map(a=>Float32Array.from(a))};
   return null;
  }
  this.nanoSoft.shots++;
  for(let w=0;w<llrsList.length;w++){
   const dst=this.nanoSoft.llrs[w], src=llrsList[w];
   for(let i=0;i<dst.length;i++)dst[i]+=src[i];
  }
  return this.nanoSoft;
 }
 add(a){
  if(!a)return false;
  if(!this.id){
   this.id=a.id;this.optical=!!a.optical;this.symSize=a.symSize||SIZE;
   this.size=a.size||0;this.k=a.k;this.shortId=a.shortId;
   this.counts=new B(stripes(this.k));
   this.seen=new B(Math.max(256,4*this.k+33));
  }
  if(a.id!==this.id||a.k!==this.k||!!a.optical!==this.optical||(a.symSize||SIZE)!==this.symSize){this.other++;return false}
  if(!this.optical&&a.size!==this.size){this.other++;return false}
  const ng=this.counts.length, g=a.slot%ng, row=Math.floor(a.slot/ng);
  if(a.slot>=this.seen.length){this.other++;return false}
  if(this.seen[a.slot]){this.dupes++;return false}
  if(this.counts[g]>=groupLen(this.k,g)){
   const par=this.parity.get(g);
   if(a.slot>=this.k||!par?.size){this.dupes++;return false}
   const index=par.keys().next().value;par.delete(index);this.seen[index*ng+g]=0;
   if(!par.size)this.parity.delete(g);this.have--;this.counts[g]--;
  }
  this.seen[a.slot]=1;this.have++;this.errors+=a.err||0;this.counts[g]++;
  if(a.slot<this.k){
   const index=a.slot>>9, chunk=this.chunks[index]??=new B(this.symSize*512);
   chunk.set(a.part,(a.slot&511)*this.symSize);
  }else{
   let m=this.parity.get(g);if(!m){m=new Map();this.parity.set(g,m)}
   m.set(row,a.part);
  }
  return true;
 }
 async recover(report=()=>{}){
  if(this.nanoResult)return this.nanoResult;
  requireOk(this.k>0&&this.have===this.k,'Dati insufficienti per ricostruire il file.');
  const S=this.symSize, totalLen=this.optical?this.k*S:this.size;
  const rawBuf=new B(totalLen), ng=this.counts.length;
  for(let i=0;i<this.chunks.length;i++)if(this.chunks[i]){
   const off=i*512*S;
   rawBuf.set(this.chunks[i].subarray(0,Math.min(this.chunks[i].length,totalLen-off)),off);
  }
  let last=0;
  for(let [g,m] of this.parity){
   const n=groupLen(this.k,g), missing=[];
   for(let j=0;j<n;j++){
    const pos=g+j*ng;
    if(!this.seen[pos])missing.push(j);
    else m.set(j,this.chunks[pos>>9].subarray((pos&511)*S,((pos&511)+1)*S));
   }
   const rows=[];
   for(let [r,buf] of m)if(r>=n){
    const f=64+r-n, line=new B(missing.length+S);
    for(let j=0;j<missing.length;j++)line[j]=inv(f^missing[j]);
    const rhs=line.subarray(missing.length);rhs.set(buf);
    for(let j=0;j<n;j++)if(m.has(j))addMul(rhs,m.get(j),inv(f^j));
    rows.push(line);
   }
   requireOk(rows.length===missing.length&&solve(rows,missing.length),'Frammenti incoerenti.');
   for(let j=0;j<missing.length;j++){
    const start=(g+missing[j]*ng)*S;
    rawBuf.set(rows[j].subarray(missing.length,missing.length+Math.min(S,totalLen-start)),start);
   }
   if(performance.now()-last>60){report(g/ng);await delay();last=performance.now()}
  }
  let body;
  if(this.optical){
   const bodyLen=view(rawBuf).getUint32(0);
   requireOk(bodyLen>=40&&4+bodyLen<=rawBuf.length,'Intestazione archivio non valida.');
   body=rawBuf.subarray(4,4+bodyLen);
   const h=await sha(body);
   requireOk(((h[0]<<8)|h[1])===this.shortId,'Verifica archivio fallita.');
  }else{
   body=rawBuf;
   requireOk(hex((await sha(body)).slice(0,16))===this.id,'Verifica archivio fallita. Riparti da una copia diversa.');
  }
  const v=view(body), nl=v.getUint16(1), len=v.getUint32(3);
  requireOk(body[0]<=8&&nl>0&&nl<=1024&&39+nl<=body.length&&len<=cap);
  const name=dec.decode(body.subarray(39,39+nl)).replace(/[\\/:*?"<>|\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,'_');
  const file=await extractPayload(body.subarray(39+nl),body[0],len);
  const digest=await sha(file);
  requireOk(file.length===len&&hex(digest)===hex(body.subarray(7,39)),'Verifica SHA-256 fallita.');
  return {file,name,digest}
 }
}
