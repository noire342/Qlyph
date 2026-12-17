// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// BP-OSD: Belief Propagation + Ordered Statistics Decoding (QLDPC-style, IBM/Google surface code).
// Accelerato end-to-end con WASM SIMD gf2_rref (ordine colonne per affidabilità decrescente)
// + trasposizione bitwise branchless 32x32 + Method of Four Russians 8-bit LUT (fallback JS puro identico).
const OSD_NW=(LDPC_N+31)>>5;
const _osdOrdKey=new Float64Array(LDPC_N);
const _osdOrdArr=new Int32Array(LDPC_N);
const _osdColToOrd=new Int32Array(LDPC_N);
const _osdMR=new Int32Array(LDPC_N);
const _osdLR=new Int32Array(LDPC_N);
const _osdLrOrd=new Int32Array(LDPC_N);
const _osdBlk=new Uint32Array(32);
const _osdPcolFlat=new Uint32Array(LDPC_N*OSD_NW);
const _osdLut8=new Float32Array((OSD_NW<<2)*256);
let _osdJsRows=null,_osdJsPiv=null;

function osdBit(buf,i){return (buf[i>>5]>>>(i&31))&1;}
function osdSet(buf,i){buf[i>>5]|=(1<<(i&31));}
function osdXor(a,b){for(let w=0;w<OSD_NW;w++)a[w]^=b[w];}

// Ordina gli indici [0..N-1] per |internal[i]| decrescente in C++ (Float64Array.sort) senza callback JS.
function osdSortOrder(internal){
 const N=LDPC_N;
 let maxAv=1.0;
 for(let i=0;i<N;i++){
  const av=internal[i]<0?-internal[i]:internal[i];
  if(av>maxAv)maxAv=av;
 }
 const pad=maxAv+1.0,scale=1048576.0/pad;
 for(let i=0;i<N;i++){
  const av=internal[i]<0?-internal[i]:internal[i];
  _osdOrdKey[i]=Math.round((pad-av)*scale)*2048+i;
 }
 _osdOrdKey.sort();
 for(let k=0;k<N;k++){
  const idx=_osdOrdKey[k]&2047;
  _osdOrdArr[k]=idx;
  _osdColToOrd[idx]=k;
 }
}

// Trasposizione branchless Hacker's Delight di un blocco rStart..rEnd x 32 bit della word w.
function osdTranspose32(Aview,rStart,rEnd,NW,w,T){
 const nR=rEnd-rStart;
 for(let i=0;i<nR;i++)T[i]=Aview[(rStart+i)*NW+w];
 for(let i=nR;i<32;i++)T[i]=0;
 let k,t;
 for(k=0;k<16;k++){t=((T[k]>>>16)^T[k+16])&0x0000FFFF;T[k+16]^=t;T[k]^=(t<<16);}
 for(let b=0;b<32;b+=16)for(k=b;k<b+8;k++){t=((T[k]>>>8)^T[k+8])&0x00FF00FF;T[k+8]^=t;T[k]^=(t<<8);}
 for(let b=0;b<32;b+=8)for(k=b;k<b+4;k++){t=((T[k]>>>4)^T[k+4])&0x0F0F0F0F;T[k+4]^=t;T[k]^=(t<<4);}
 for(let b=0;b<32;b+=4)for(k=b;k<b+2;k++){t=((T[k]>>>2)^T[k+2])&0x33333333;T[k+2]^=t;T[k]^=(t<<2);}
 for(k=0;k<32;k+=2){t=((T[k]>>>1)^T[k+1])&0x55555555;T[k+1]^=t;T[k]^=(t<<1);}
}

// Impacchetta H permuted in ordine di affidabilità e risolve RREF su WASM SIMD (o fallback JS).
function osdPrepareSystematic(g,internal){
 const N=LDPC_N,M=g.M,{rowPtr,varIdx}=g;
 osdSortOrder(internal);
 const ex=(typeof QLYPH_WASM_CFG!=='undefined'&&QLYPH_WASM_CFG.ready)?QLYPH_WASM_CFG.instance:null;
 let Aview,pivView,rank;
 if(ex&&ex.gf2_rref){
  const mem=ex.memory,aBytes=M*OSD_NW*4,pBytes=N*4;
  const base=(typeof wasmEnsureHeap==='function')?wasmEnsureHeap(mem,aBytes+pBytes):73728;
  const pPtr=base+aBytes;
  Aview=new Uint32Array(mem.buffer,base,M*OSD_NW);
  Aview.fill(0);
  for(let c=0;c<M;c++){
   const rOff=c*OSD_NW,e0=rowPtr[c],e1=rowPtr[c+1];
   for(let e=e0;e<e1;e++){
    const k=_osdColToOrd[varIdx[e]];
    Aview[rOff+(k>>5)]|=(1<<(k&31));
   }
  }
  pivView=new Int32Array(mem.buffer,pPtr,N);
  pivView.fill(-1);
  rank=ex.gf2_rref(base,M,OSD_NW,N,pPtr);
 }else{
  if(!_osdJsRows||_osdJsRows.length<M*OSD_NW)_osdJsRows=new Uint32Array(M*OSD_NW);
  if(!_osdJsPiv)_osdJsPiv=new Int32Array(N);
  Aview=_osdJsRows.subarray(0,M*OSD_NW);
  Aview.fill(0);
  for(let c=0;c<M;c++){
   const rOff=c*OSD_NW,e0=rowPtr[c],e1=rowPtr[c+1];
   for(let e=e0;e<e1;e++){
    const k=_osdColToOrd[varIdx[e]];
    Aview[rOff+(k>>5)]|=(1<<(k&31));
   }
  }
  pivView=_osdJsPiv;
  pivView.fill(-1);
  rank=0;
  for(let col=0;col<N&&rank<M;col++){
   const w=col>>5,mask=1<<(col&31);let piv=-1;
   for(let r=rank;r<M;r++)if(Aview[r*OSD_NW+w]&mask){piv=r;break;}
   if(piv<0)continue;
   if(piv!==rank){
    const ra=rank*OSD_NW,pb=piv*OSD_NW;
    for(let k=0;k<OSD_NW;k++){const t=Aview[ra+k];Aview[ra+k]=Aview[pb+k];Aview[pb+k]=t;}
   }
   const pr=rank*OSD_NW;
   for(let r=0;r<M;r++){
    if(r!==rank&&(Aview[r*OSD_NW+w]&mask)){
     const rr=r*OSD_NW;
     for(let k=0;k<OSD_NW;k++)Aview[rr+k]^=Aview[pr+k];
    }
   }
   pivView[col]=rank++;
  }
 }
 if(rank<M)return null;
 let nMR=0,nLR=0;
 for(let k=0;k<N;k++){
  if(pivView[k]>=0)_osdMR[nMR++]=_osdOrdArr[k];
  else{_osdLR[nLR]=_osdOrdArr[k];_osdLrOrd[nLR]=k;nLR++;}
 }
 const mw=(nMR+31)>>5;
 for(let jW=0;jW<mw;jW++){
  const rStart=jW<<5,rEnd=Math.min(M,rStart+32);
  for(let w=0;w<OSD_NW;w++){
   osdTranspose32(Aview,rStart,rEnd,OSD_NW,w,_osdBlk);
   const colBase=w<<5,lim=Math.min(32,N-colBase);
   for(let b=0;b<lim;b++)_osdPcolFlat[(colBase+b)*mw+jW]=_osdBlk[b];
  }
 }
 return {nMR,nLR,mw};
}

// Compat API usata da diagnostica/bench esterni: ritorna {rows,MR,LR,Pcol,order} da _osdPcolFlat.
function osdSystematic(g,internal){
 const prep=osdPrepareSystematic(g,internal);
 if(!prep)return null;
 const {nMR,nLR,mw}=prep;
 const MR=Array.from(_osdMR.subarray(0,nMR)),LR=Array.from(_osdLR.subarray(0,nLR));
 const order=Array.from(_osdOrdArr),Pcol=new Array(nLR);
 for(let k=0;k<nLR;k++){
  const pc=new Uint32Array(OSD_NW),po=_osdLrOrd[k]*mw;
  for(let w=0;w<mw;w++)pc[w]=_osdPcolFlat[po+w];
  Pcol[k]=pc;
 }
 return {rows:null,MR,LR,Pcol,order};
}

function osdMetric(internal,c){let m=0;for(let i=0;i<LDPC_N;i++)m+=internal[i]*(c[i]?-1:1);return m;}
function osdExtract(c,rateIdx){const nBytes=LDPC_INFO_BYTES[rateIdx],out=new Uint8Array(nBytes);for(let i=0;i<nBytes*8;i++)if(c[i])out[i>>3]|=1<<(i&7);return out;}

// OSD completo su LLR interni (post-BP): zero allocazioni nel ciclo flip, delta-metric LUT 8-bit.
function osdDecodeInternal(g,internal,rateIdx,maxOrder=1){
 const prep=osdPrepareSystematic(g,internal);if(!prep)return null;
 const {nMR,nLR,mw}=prep,N=LDPC_N;
 const cLR=new Uint8Array(nLR);
 for(let k=0;k<nLR;k++)cLR[k]=internal[_osdLR[k]]<0?1:0;
 const cMR=new Uint8Array(nMR);
 for(let k=0;k<nLR;k++)if(cLR[k]){
  const po=_osdLrOrd[k]*mw;
  for(let w=0;w<mw;w++){
   let bits=_osdPcolFlat[po+w];
   while(bits){const b=bits&-bits;cMR[(w<<5)+31-Math.clz32(b)]^=1;bits^=b;}
  }
 }
 const dMR=new Float32Array(nMR),dLR=new Float32Array(nLR);
 let m0=0;
 for(let j=0;j<nMR;j++){const v=internal[_osdMR[j]];if(cMR[j]){m0-=v;dMR[j]=2*v;}else{m0+=v;dMR[j]=-2*v;}}
 for(let k=0;k<nLR;k++){const v=internal[_osdLR[k]];if(cLR[k]){m0-=v;dLR[k]=2*v;}else{m0+=v;dLR[k]=-2*v;}}
 let bestM=m0,bestA=-1,bestB=-1;
 if(maxOrder>=1){
  const nBytesMR=mw<<2;
  for(let bi=0;bi<nBytesMR;bi++){
   const j0=bi<<3,lutOff=bi<<8;
   _osdLut8[lutOff]=0;
   const v0=j0<nMR?dMR[j0]:0,v1=j0+1<nMR?dMR[j0+1]:0;
   _osdLut8[lutOff+1]=v0;_osdLut8[lutOff+2]=v1;_osdLut8[lutOff+3]=v0+v1;
   for(let bit=2;bit<8;bit++){
    const add=j0+bit<nMR?dMR[j0+bit]:0,half=1<<bit;
    for(let m=0;m<half;m++)_osdLut8[lutOff+half+m]=_osdLut8[lutOff+m]+add;
   }
  }
  for(let k=0;k<nLR;k++){
   let dm=dLR[k];const po=_osdLrOrd[k]*mw;
   for(let w=0;w<mw;w++){
    const word=_osdPcolFlat[po+w],bOff=(w<<2)<<8;
    dm+=_osdLut8[bOff+(word&0xFF)]+_osdLut8[bOff+256+((word>>>8)&0xFF)]+_osdLut8[bOff+512+((word>>>16)&0xFF)]+_osdLut8[bOff+768+((word>>>24)&0xFF)];
   }
   if(m0+dm>bestM){bestM=m0+dm;bestA=k;bestB=-1;}
  }
 }
 if(maxOrder>=2){
  const lim=Math.min(nLR,24);
  for(let a=nLR-lim;a<nLR;a++){
   const pa=_osdLrOrd[a]*mw,dA=dLR[a];
   for(let b=a+1;b<nLR;b++){
    const pb=_osdLrOrd[b]*mw;let dm=dA+dLR[b];
    for(let w=0;w<mw;w++){
     const word=_osdPcolFlat[pa+w]^_osdPcolFlat[pb+w],bOff=(w<<2)<<8;
     dm+=_osdLut8[bOff+(word&0xFF)]+_osdLut8[bOff+256+((word>>>8)&0xFF)]+_osdLut8[bOff+512+((word>>>16)&0xFF)]+_osdLut8[bOff+768+((word>>>24)&0xFF)];
    }
    if(m0+dm>bestM){bestM=m0+dm;bestA=a;bestB=b;}
   }
  }
 }
 const applyBest=(idx)=>{
  cLR[idx]^=1;const p=_osdLrOrd[idx]*mw;
  for(let j=0;j<nMR;j++)if((_osdPcolFlat[p+(j>>5)]>>>(j&31))&1)cMR[j]^=1;
 };
 if(bestA>=0)applyBest(bestA);
 if(bestB>=0)applyBest(bestB);
 const bestC=new Uint8Array(N);
 for(let j=0;j<nMR;j++)bestC[_osdMR[j]]=cMR[j];
 for(let k=0;k<nLR;k++)bestC[_osdLR[k]]=cLR[k];
 if(!ldpcSyndromeOk(g,bestC))return null;
 return {bytes:osdExtract(bestC,rateIdx),metric:bestM};
}

// Decoder combinato: BP min-sum -> OSD WASM SIMD (~1.3 ms; LSD opzionale solo se useInOsd=true).
function ldpcDecodeOSD(channelLlrs,rateIdx,maxIter=32,maxOrder=1){
 const bp=ldpcDecode(channelLlrs,rateIdx,maxIter,true);
 if(bp&&bp.bytes)return {bytes:bp.bytes,method:'BP',iters:bp.iters};
 const g=ldpcGraphs[rateIdx];
 const post=bp&&bp.post?bp.post:null;
 const internal=new Float32Array(LDPC_N);
 for(let i=0;i<LDPC_N;i++){
  let v=post?post[ldpcPerm[i]]:channelLlrs[ldpcPerm[i]];
  if(ldpcWhite[i])v=-v;
  if(v>24)v=24;else if(v<-24)v=-24;
  internal[i]=v;
 }
 // Con WASM-OSD end-to-end (~1.3 ms) l'OSD completo batte LSD (34 ms) anche a order=2; LSD resta opt-in nel lab.
 if(typeof lsdDecodeInternal==='function'&&typeof QLYPH_LSD_CFG!=='undefined'&&QLYPH_LSD_CFG.useInOsd){
  for(const depth of [1,2,3]){
   const r=lsdDecodeInternal(g,internal,rateIdx,{depth,order:Math.max(1,maxOrder)});
   if(r)return {bytes:r.bytes,method:'LSD'+depth,iters:bp?bp.iters:maxIter,clusters:r.clusters,vars:r.vars};
  }
 }
 const osd=osdDecodeInternal(g,internal,rateIdx,maxOrder);
 if(osd)return {bytes:osd.bytes,method:'OSD'+maxOrder,iters:bp?bp.iters:maxIter};
 return null;
}
