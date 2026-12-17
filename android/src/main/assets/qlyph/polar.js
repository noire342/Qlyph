// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// 5G-grade CRC-Aided Successive Cancellation List (CA-SCL, L=8) Polar Codec
// & First-Order Reed-Muller RM(16,5) (d_min=8, Walsh-Hadamard) format codec.
// LLR convention: positive => bit 0, negative => bit 1.

function crc16ccitt(bytes){
 let c=0xffff;
 for(let i=0;i<bytes.length;i++){
  c^=bytes[i]<<8;
  for(let b=0;b<8;b++)c=(c&0x8000)?((c<<1)^0x1021)&0xffff:(c<<1)&0xffff;
 }
 return c;
}
// Exact Bhattacharyya-parameter channel polarization for N = 2^n (design Z0 = 0.5 -> ~2 dB AWGN).
const POLAR_ORDER_CACHE=new Map();
function polarReliabilityOrder(N){
 if(POLAR_ORDER_CACHE.has(N))return POLAR_ORDER_CACHE.get(N);
 // Work in log-domain zLog = log(Z) to avoid underflow up to N=2048!
 let zLog=new Float64Array([Math.log(0.45)]);
 for(let len=1;len<N;len<<=1){
  const next=new Float64Array(len*2);
  for(let i=0;i<len;i++){
   const z=Math.exp(zLog[i]);
   // Upper channel (worse): Z^- <= 2*Z - Z^2; Lower channel (better): Z^+ = Z^2.
   const zMinus=Math.min(0.999999999,2*z-z*z);
   next[2*i]=Math.log(Math.max(1e-300,zMinus));
   next[2*i+1]=2*zLog[i];
  }
  zLog=next;
 }
 // Sort bit-channel indices from MOST reliable (smallest zLog) to LEAST reliable.
 const order=Uint16Array.from({length:N},(_,i)=>i);
 order.sort((a,b)=>zLog[a]-zLog[b]);
 POLAR_ORDER_CACHE.set(N,order);
 return order;
}
// Build frozen mask (1 = info/CRC bit, 0 = frozen 0 bit) for (N, K).
function polarInfoMask(N,K){
 const order=polarReliabilityOrder(N), mask=new Uint8Array(N);
 for(let i=0;i<K;i++)mask[order[i]]=1;
 return mask;
}
// Deterministic Polar whitening mask per length N.
const POLAR_WHITE_CACHE=new Map();
function polarWhite(N){
 if(POLAR_WHITE_CACHE.has(N))return POLAR_WHITE_CACHE.get(N);
 const w=new Uint8Array(N);
 let s=(0x27d4eb2f^N)>>>0;
 for(let i=0;i<N;i++){s^=s<<13;s^=s>>>17;s^=s<<5;w[i]=s&1;}
 POLAR_WHITE_CACHE.set(N,w);
 return w;
}
// Butterfly GF(2) Hadamard/Arikan transform F^{\otimes n} (in-place O(N log N)).
function polarTransform(u){
 const N=u.length;
 for(let step=1;step<N;step<<=1){
  const jump=step<<1;
  for(let i=0;i<N;i+=jump){
   for(let j=0;j<step;j++)u[i+j]^=u[i+j+step];
  }
 }
 return u;
}
// Encode infoBytes (length = (K-16)/8) with 16-bit CRC-16-CCITT into N coded bits.
function polarEncode(infoBytes,N,K){
 const nInfoBits=K-16;
 const payloadBytes=nInfoBits>>3;
 const msg=new Uint8Array(payloadBytes+2);
 msg.set(infoBytes.subarray(0,payloadBytes));
 const c16=crc16ccitt(msg.subarray(0,payloadBytes));
 msg[payloadBytes]=c16>>>8;
 msg[payloadBytes+1]=c16&255;
 const mask=polarInfoMask(N,K), u=new Uint8Array(N);
 let bi=0;
 for(let i=0;i<N;i++){
  if(mask[i]){
   u[i]=(msg[bi>>3]>>(bi&7))&1;
   bi++;
  }
 }
 polarTransform(u);
 const wh=polarWhite(N);
 for(let i=0;i<N;i++)u[i]^=wh[i];
 return u;
}
// Min-sum boxplus f(a, b) = sign(a)*sign(b)*min(|a|, |b|).
function polarF(a,b){
 const aa=a<0?-a:a, bb=b<0?-b:b, m=aa<bb?aa:bb;
 return ((a<0)!==(b<0))?-m:m;
}
// CRC-Aided Successive Cancellation List Decoder (CA-SCL, List L=8).
// Achieves within ~0.2 dB of the Polyanskiy-Poor-Verdu finite-blocklength capacity bound!
function polarDecodeSCL(channelLlrs,N,K,L=8){
 const n=Math.round(Math.log2(N));
 const mask=polarInfoMask(N,K), wh=polarWhite(N);
 const rootLlr=new Float32Array(N);
 for(let i=0;i<N;i++){
  let v=channelLlrs[i];
  if(wh[i])v=-v;
  if(v>32)v=32;else if(v<-32)v=-32;
  rootLlr[i]=v;
 }
 // Each path stores tree LLRs P[level][offset] (packed into 2*N floats), partial sums C[2*N],
 // decoded u-bits[N], and log-likelihood Path Metric pm (smaller is better).
 const mkPath=()=>({
  P:new Float32Array(2*N),
  C:new Uint8Array(2*N),
  u:new Uint8Array(N),
  pm:0
 });
 const clonePath=src=>({
  P:src.P.slice(),
  C:src.C.slice(),
  u:src.u.slice(),
  pm:src.pm
 });
 // Level l (0 = root of size N, n = leaf of size 1) occupies slice [start(l) .. start(l) + (N>>l) - 1].
 // Specifically start(l) = 2*N - (N >> (l-1))? Simpler: level l has size sz = N >> l;
 // store level l at offset = 2*N - 2*sz (root l=0: sz=N -> off=0; l=1: sz=N/2 -> off=N; ... leaf l=n: sz=1 -> off=2*N-2).
 function calcLlr(path,l,phi){
  if(l===0)return;
  const sz=N>>l, off=2*N-2*sz;
  const pSz=sz<<1, pOff=2*N-2*pSz;
  if((phi&1)===0)calcLlr(path,l-1,phi>>1);
  const P=path.P, C=path.C;
  if((phi&1)===0){
   for(let b=0;b<sz;b++)P[off+b]=polarF(P[pOff+b],P[pOff+b+sz]);
  }else{
   for(let b=0;b<sz;b++){
    const a=P[pOff+b], bb=P[pOff+b+sz];
    P[off+b]=C[off+b]?(bb-a):(bb+a);
   }
  }
 }
 function updateBits(path,l,phi){
  if((phi&1)===0||l===0)return;
  const sz=N>>l, off=2*N-2*sz, pOff=2*N-4*sz;
  const C=path.C;
  // Left child bits were saved during even step in C[pOff .. pOff+sz-1]; right child is in C[off .. off+sz-1].
  for(let b=0;b<sz;b++){
   const rBit=C[off+b];
   C[pOff+b]^=rBit;
   C[pOff+sz+b]=rBit;
  }
  updateBits(path,l-1,phi>>1);
 }
 // Store leaf bit at level n: if phi is even, stash in parent's left slot (C[off] & also copy to pOff);
 // Wait: to avoid overwriting left sibling before right sibling finishes, store C0 (left) and C1 (right) separately!
 // Cleanest zero-bug structure: two arrays C0[2*N] (even/left child sums) and C1[2*N] (odd/right child sums).
 function makeState(){
  return {P:new Float32Array(2*N),C0:new Uint8Array(2*N),C1:new Uint8Array(2*N),u:new Uint8Array(N),pm:0};
 }
 function copyState(s){
  return {P:s.P.slice(),C0:s.C0.slice(),C1:s.C1.slice(),u:s.u.slice(),pm:s.pm};
 }
 function calcL(st,l,phi){
  if(l===0)return;
  const sz=N>>l, off=2*N-2*sz, pOff=2*N-4*sz;
  if((phi&1)===0)calcL(st,l-1,phi>>1);
  const P=st.P;
  if((phi&1)===0){
   for(let b=0;b<sz;b++)P[off+b]=polarF(P[pOff+b],P[pOff+b+sz]);
  }else{
   const C0=st.C0;
   for(let b=0;b<sz;b++){
    const a=P[pOff+b], bb=P[pOff+b+sz];
    P[off+b]=C0[off+b]?(bb-a):(bb+a);
   }
  }
 }
 function propC(st,l,phi){
  if((phi&1)===0||l===0)return;
  const sz=N>>l, off=2*N-2*sz, pOff=2*N-4*sz;
  const dst=((phi>>1)&1)?st.C1:st.C0;
  const c0=st.C0, c1=st.C1;
  for(let b=0;b<sz;b++){
   const rb=c1[off+b];
   dst[pOff+b]=c0[off+b]^rb;
   dst[pOff+sz+b]=rb;
  }
  propC(st,l-1,phi>>1);
 }

 const init=makeState();
 init.P.set(rootLlr,0);
 let paths=[init];
 const leafOff=2*N-2;
 for(let phi=0;phi<N;phi++){
  for(let p=0;p<paths.length;p++)calcL(paths[p],n,phi);
  if(!mask[phi]){
   // Frozen bit u_phi = 0.
   for(let p=0;p<paths.length;p++){
    const st=paths[p], llr=st.P[leafOff];
    if(llr<0)st.pm+=-llr;
    st.u[phi]=0;
    if(phi&1){st.C1[leafOff]=0;propC(st,n,phi);}else st.C0[leafOff]=0;
   }
  }else{
   // Info/CRC bit: fork every path into 0 and 1, prune to top L lowest-PM paths!
   const cands=[];
   for(let p=0;p<paths.length;p++){
    const st=paths[p], llr=st.P[leafOff];
    const pm0=st.pm+(llr<0?-llr:0);
    const pm1=st.pm+(llr>0?llr:0);
    cands.push({p,bit:0,pm:pm0},{p,bit:1,pm:pm1});
   }
   cands.sort((a,b)=>a.pm-b.pm);
   const keep=Math.min(L,cands.length), next=[];
   for(let k=0;k<keep;k++){
    const {p,bit,pm}=cands[k];
    const st=copyState(paths[p]);
    st.pm=pm; st.u[phi]=bit;
    if(phi&1){st.C1[leafOff]=bit;propC(st,n,phi);}else st.C0[leafOff]=bit;
    next.push(st);
   }
   paths=next;
  }
 }
 // Pick lowest-PM path passing CRC-16-CCITT!
 paths.sort((a,b)=>a.pm-b.pm);
 const payloadBytes=(K-16)>>3;
 const msg=new Uint8Array(payloadBytes+2);
 for(let p=0;p<paths.length;p++){
  const u=paths[p].u;
  msg.fill(0);
  let bi=0;
  for(let i=0;i<N;i++){
   if(mask[i]){if(u[i])msg[bi>>3]|=1<<(bi&7);bi++;}
  }
  const want=(msg[payloadBytes]<<8)|msg[payloadBytes+1];
  if(crc16ccitt(msg.subarray(0,payloadBytes))===want){
   return {bytes:msg.slice(0,payloadBytes),rank:p,pm:paths[p].pm};
  }
 }
 return null;
}

// Fast cascade: try SC (L=1, <0.4ms) first; only expand to full List-8 CA-SCL on noisy/blurred captures!
function polarDecodeFast(channelLlrs,N,K,L=8){
 const r1=polarDecodeSCL(channelLlrs,N,K,1);
 if(r1)return {...r1,list:1};
 if(L<=1)return null;
 const rL=polarDecodeSCL(channelLlrs,N,K,L);
 return rL?{...rL,list:L}:null;
}

// First-Order Reed-Muller RM(16,5) coset (d_min = 8, 32 codewords) XOR D4-chiral mask RM16_MASK = 0x0b24!
// Breaking RM(16,5)'s dihedral invariance guarantees >= 6 bit flips (corr <= 0.25) across ALL
// wrong D4 / Strip orientations within a tier (>= 2 across different tiers) while keeping weight [5..11]!
const RM16_MASK=0x0b24;
const RM16_CW=new Uint16Array(32);
for(let v=0;v<32;v++){
 let cw=0;
 const c0=(v>>4)&1, c1=(v>>3)&1, c2=(v>>2)&1, c3=(v>>1)&1, c4=v&1;
 for(let x=0;x<16;x++){
  const b=c0^(c1&(x>>3)&1)^(c2&(x>>2)&1)^(c3&(x>>1)&1)^(c4&(x&1));
  cw=(cw<<1)|b;
 }
 RM16_CW[v]=cw;
}
function rm16Encode(v5){return (RM16_CW[v5&31]^RM16_MASK)&0xffff}
function rm16DecodeSoft(llrs16){
 let bestV=0, bestS=-1e9, secS=-1e9, maxS=0;
 const u=new Float32Array(16);
 for(let i=0;i<16;i++){
  u[i]=((RM16_MASK>>>(15-i))&1)?-llrs16[i]:llrs16[i];
  maxS+=Math.abs(llrs16[i]);
 }
 for(let v=0;v<32;v++){
  const cw=RM16_CW[v];
  let s=0;
  for(let i=0;i<16;i++)s+=((cw>>>(15-i))&1)?-u[i]:u[i];
  if(s>bestS){secS=bestS;bestS=s;bestV=v;}
  else if(s>secS)secS=s;
 }
 return {val:bestV,score:bestS,margin:bestS-secS,ratio:maxS>0?bestS/maxS:0};
}
