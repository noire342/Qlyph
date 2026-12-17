// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// BP-OSD: Belief Propagation + Ordered Statistics Decoding (QLDPC-style, IBM/Google surface code).
// Quando il BP min-sum si incastra su un trapping set (error floor), OSD ordina le colonne di H per
// affidabilità |LLR posteriore|, porta le M colonne più affidabili a forma sistematica [I|P] con
// eliminazione gaussiana in F2, e cerca deterministicamente il codeword vicino flipando i bit meno
// affidabili (ordine 0/1/2). Niente simulazioni termiche casuali (Ising): risoluzione algebrica.
const OSD_NW=(LDPC_N+31)>>5;
function osdBit(buf,i){return (buf[i>>5]>>>(i&31))&1;}
function osdSet(buf,i){buf[i>>5]|=(1<<(i&31));}
function osdXor(a,b){for(let w=0;w<OSD_NW;w++)a[w]^=b[w];}
// Eliminazione gaussiana in F2 sulle M colonne più affidabili → [I | P]. Ritorna {rows,MR,LR,Pcol}.
function osdSystematic(g,internal){
 const N=LDPC_N,M=g.M,{rowPtr,varIdx}=g;
 const order=Array.from({length:N},(_,i)=>i).sort((a,b)=>Math.abs(internal[b])-Math.abs(internal[a]));
 const rows=[];for(let c=0;c<M;c++){const r=new Uint32Array(OSD_NW);for(let e=rowPtr[c];e<rowPtr[c+1];e++)osdSet(r,varIdx[e]);rows.push(r);}
 // Selezione incrementale della base: scorri le colonne per affidabilità, accetta solo se
 // indipendente dalle precedenti (pivot residuo). Le dipendenti finiscono in LR. Gauss-Jordan.
 const MR=[],inMR=new Uint8Array(N);let ptr=0;
 for(let j=0;j<M;j++){
  let found=-1;
  while(ptr<N){
   const col=order[ptr];let piv=-1;for(let r=j;r<M;r++)if(osdBit(rows[r],col)){piv=r;break;}
   if(piv<0){ptr++;continue;} // colonna dipendente → LR
   if(piv!==j){const t=rows[j];rows[j]=rows[piv];rows[piv]=t;}
   for(let r=0;r<M;r++)if(r!==j&&osdBit(rows[r],col))osdXor(rows[r],rows[j]);
   found=col;inMR[col]=1;MR.push(col);ptr++;break;
  }
  if(found<0)return null; // rango complessivo difettoso
 }
 const LR=[];for(let i=0;i<N;i++)if(!inMR[order[i]])LR.push(order[i]);
 const nLR=LR.length,Pcol=[];
 for(let k=0;k<nLR;k++){const pc=new Uint32Array(OSD_NW);const col=LR[k];for(let j=0;j<M;j++)if(osdBit(rows[j],col))osdSet(pc,j);Pcol.push(pc);}
 return {rows,MR,LR,Pcol,order};
}
function osdMetric(internal,c){let m=0;for(let i=0;i<LDPC_N;i++)m+=internal[i]*(c[i]?-1:1);return m;}
function osdExtract(c,rateIdx){const nBytes=LDPC_INFO_BYTES[rateIdx],out=new Uint8Array(nBytes);for(let i=0;i<nBytes*8;i++)if(c[i])out[i>>3]|=1<<(i&7);return out;}
// OSD completo su LLR interni (post-BP). maxOrder 0/1/2 (ordine 2 limitato ai 40 bit più inaffidabili).
function osdDecodeInternal(g,internal,rateIdx,maxOrder=1){
 const sys=osdSystematic(g,internal);if(!sys)return null;
 const {MR,LR,Pcol}=sys,N=LDPC_N,nLR=LR.length;
 const cLR=new Uint8Array(nLR);for(let k=0;k<nLR;k++)cLR[k]=internal[LR[k]]<0?1:0;
 const cMR=new Uint8Array(MR.length);
 const rebuild=()=>{cMR.fill(0);for(let k=0;k<nLR;k++)if(cLR[k]){const pc=Pcol[k];for(let j=0;j<MR.length;j++)if(osdBit(pc,j))cMR[j]^=1;}};
 const buildC=()=>{const c=new Uint8Array(N);for(let j=0;j<MR.length;j++)c[MR[j]]=cMR[j];for(let k=0;k<nLR;k++)c[LR[k]]=cLR[k];return c;};
 rebuild();let bestC=buildC(),bestM=osdMetric(internal,bestC);
 if(maxOrder>=1){
  for(let k=0;k<nLR;k++){
   cLR[k]^=1;const pc=Pcol[k];for(let j=0;j<MR.length;j++)if(osdBit(pc,j))cMR[j]^=1;
   const c=buildC(),m=osdMetric(internal,c);if(m>bestM){bestM=m;bestC=c;}
   cLR[k]^=1;for(let j=0;j<MR.length;j++)if(osdBit(pc,j))cMR[j]^=1; // ripristina
  }
 }
 if(maxOrder>=2){
  const lim=Math.min(nLR,24); // i 24 bit LR meno affidabili (coda dell'ordine)
  for(let a=nLR-lim;a<nLR;a++)for(let b=a+1;b<nLR;b++){
   const pa=Pcol[a],pb=Pcol[b];
   for(let j=0;j<MR.length;j++)if(osdBit(pa,j)^osdBit(pb,j))cMR[j]^=1;
   cLR[a]^=1;cLR[b]^=1;
   const c=buildC(),m=osdMetric(internal,c);if(m>bestM){bestM=m;bestC=c;}
   cLR[a]^=1;cLR[b]^=1;
   for(let j=0;j<MR.length;j++)if(osdBit(pa,j)^osdBit(pb,j))cMR[j]^=1; // ripristina
  }
 }
 if(!ldpcSyndromeOk(g,bestC))return null;
 return {bytes:osdExtract(bestC,rateIdx),metric:bestM};
}
// Decoder combinato: BP min-sum, poi OSD sul posteriore se BP fallisce (error floor deterministico).
function ldpcDecodeOSD(channelLlrs,rateIdx,maxIter=32,maxOrder=1){
 const bp=ldpcDecode(channelLlrs,rateIdx,maxIter,true);
 if(bp&&bp.bytes)return {bytes:bp.bytes,method:'BP',iters:bp.iters};
 const g=ldpcGraphs[rateIdx];
 // posteriore BP in ordine interno (H agisce su ordine interno perm+white).
 const post=bp&&bp.post?bp.post:null;
 const internal=new Float32Array(LDPC_N);
 for(let i=0;i<LDPC_N;i++){
  let v=post?post[ldpcPerm[i]]:channelLlrs[ldpcPerm[i]];
  if(ldpcWhite[i])v=-v;
  if(v>24)v=24;else if(v<-24)v=-24;
  internal[i]=v;
 }
 const osd=osdDecodeInternal(g,internal,rateIdx,maxOrder);
 if(osd)return {bytes:osd.bytes,method:'OSD'+maxOrder,iters:bp?bp.iters:maxIter};
 return null;
}
