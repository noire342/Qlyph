// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// QC-LDPC (N=1944, Z=81, nb=24, girth>=6, dual-diagonal) & Extended Binary Golay(24,12).
// LLR sign convention: positive => bit 0, negative => bit 1.
const LDPC_Z=81, LDPC_NB=24, LDPC_N=1944;
const LDPC_KB=[12,16,18,20];
const LDPC_INFO_BYTES=LDPC_KB.map(k=>(k*LDPC_Z)>>3); // [121, 162, 182, 202]
const LDPC_BASES=[
 // Rate 1/2 (kb=12, mb=12)
 [[50,38,50,27,-1,-1,75,-1,-1,62,-1,-1],[4,30,-1,54,61,-1,-1,14,-1,-1,-1,64],[59,74,66,-1,56,-1,-1,73,46,-1,-1,-1],[33,11,7,36,-1,58,-1,-1,-1,-1,-1,3],[11,53,12,59,-1,-1,-1,6,5,-1,-1,-1],[69,51,16,68,-1,47,-1,-1,11,-1,-1,-1],[-1,-1,50,15,4,56,-1,-1,-1,-1,61,-1],[66,47,2,19,45,-1,-1,-1,-1,-1,6,-1],[77,51,40,35,-1,-1,51,-1,-1,-1,-1,59],[45,34,15,45,-1,-1,8,-1,-1,59,-1,-1],[1,4,28,78,-1,-1,44,-1,-1,-1,59,-1],[18,61,55,37,-1,14,-1,-1,-1,80,-1,-1]],
 // Rate 2/3 (kb=16, mb=8)
 [[68,13,40,70,10,-1,50,69,-1,-1,10,-1,-1,6,-1,-1],[57,32,61,80,75,68,-1,51,-1,-1,52,-1,-1,61,-1,-1],[61,46,30,39,16,45,-1,-1,-1,51,-1,47,-1,-1,41,-1],[70,11,51,24,76,-1,27,-1,49,25,-1,-1,-1,44,-1,9],[38,26,79,60,-1,78,-1,-1,56,-1,-1,64,24,-1,-1,31],[46,13,11,12,28,73,-1,43,-1,55,-1,-1,-1,-1,49,-1],[3,40,47,70,49,-1,69,-1,48,-1,-1,49,37,-1,-1,50],[80,39,8,29,12,-1,58,50,-1,-1,48,-1,13,-1,25,-1]],
 // Rate 3/4 (kb=18, mb=6)
 [[29,33,40,61,6,2,-1,73,67,35,-1,8,79,-1,76,-1,-1,-1],[44,66,8,11,48,50,12,68,-1,-1,32,19,22,-1,-1,23,-1,26],[64,59,50,40,38,15,59,-1,43,1,7,-1,-1,32,-1,-1,62,13],[5,14,44,79,54,78,-1,-1,35,71,11,-1,-1,27,46,-1,32,-1],[57,18,31,61,52,31,71,63,-1,37,-1,-1,43,-1,29,60,11,-1],[70,45,73,30,48,57,57,19,17,-1,-1,69,-1,52,-1,8,-1,44]],
 // Rate 5/6 (kb=20, mb=4)
 [[36,70,66,13,27,61,68,37,5,44,6,21,41,10,52,-1,35,-1,48,38],[77,3,45,46,35,58,24,69,15,12,24,27,39,76,35,6,-1,20,73,-1],[41,38,14,26,52,79,47,60,78,55,23,68,-1,79,-1,60,54,68,-1,14],[76,80,33,40,58,30,30,29,31,49,14,49,79,-1,69,4,30,52,35,74]]
];
const ldpcGraphs=LDPC_BASES.map((info,rateIdx)=>{
 const kb=LDPC_KB[rateIdx], mb=LDPC_NB-kb, rmid=mb>>1, M=mb*LDPC_Z;
 const rowPtr=new Int32Array(M+1), edges=[];
 for(let br=0;br<mb;br++){
  const base=info[br], cols=[];
  for(let bc=0;bc<kb;bc++)if(base[bc]>=0)cols.push([bc,base[bc]]);
  if(br===0||br===mb-1)cols.push([kb,1]);
  if(br===rmid)cols.push([kb,0]);
  if(br>0)cols.push([kb+br,0]);
  if(br<mb-1)cols.push([kb+br+1,0]);
  for(let z=0;z<LDPC_Z;z++){
   const row=br*LDPC_Z+z;
   rowPtr[row]=edges.length;
   for(let k=0;k<cols.length;k++){
    const bc=cols[k][0], sh=cols[k][1];
    edges.push(bc*LDPC_Z+((z+sh)%LDPC_Z));
   }
  }
 }
 rowPtr[M]=edges.length;
 return {kb,mb,rmid,M,info,rowPtr,varIdx:new Uint16Array(edges)};
});
// Deterministic bit permutation spreading adjacent coded bits across spatial positions.
const ldpcPerm=new Uint16Array(LDPC_N), ldpcInvPerm=new Uint16Array(LDPC_N);
{
 const stride=733; // gcd(733, 1944) == 1
 for(let i=0;i<LDPC_N;i++){const p=(i*stride+137)%LDPC_N;ldpcPerm[i]=p;ldpcInvPerm[p]=i;}
}
// Deterministic bit whitening mask (1944 bits) to ensure zero-mean white spectrum on every tile.
const ldpcWhite=new Uint8Array(LDPC_N);
{
 let s=0x6b2f91d3;
 for(let i=0;i<LDPC_N;i++){s^=s<<13;s^=s>>>17;s^=s<<5;ldpcWhite[i]=s&1;}
}
function ldpcEncode(infoBytes,rateIdx){
 const g=ldpcGraphs[rateIdx], {kb,mb,rmid,info}=g, Z=LDPC_Z;
 const bits=new Uint8Array(LDPC_N);
 const nInfo=kb*Z;
 for(let i=0;i<nInfo;i++){
  const byteIdx=i>>3;
  bits[i]=byteIdx<infoBytes.length?(infoBytes[byteIdx]>>(i&7))&1:0;
 }
 const lam=new Uint8Array(mb*Z);
 for(let br=0;br<mb;br++){
  const row=info[br], loff=br*Z;
  for(let bc=0;bc<kb;bc++){
   const sh=row[bc]; if(sh<0)continue;
   const coff=bc*Z;
   for(let z=0;z<Z;z++)lam[loff+z]^=bits[coff+((z+sh)%Z)];
  }
 }
 const p0Off=kb*Z;
 for(let z=0;z<Z;z++){
  let acc=0;
  for(let br=0;br<mb;br++)acc^=lam[br*Z+z];
  bits[p0Off+z]=acc;
 }
 // p1 = lam[0] ^ P^1(p0)
 const p1Off=(kb+1)*Z;
 for(let z=0;z<Z;z++)bits[p1Off+z]=lam[z]^bits[p0Off+((z+1)%Z)];
 // p_{r+1} = p_r ^ lam[r] (^ p0 if r === rmid)
 for(let br=1;br<mb-1;br++){
  const prevOff=(kb+br)*Z, nextOff=(kb+br+1)*Z, loff=br*Z;
  if(br===rmid){
   for(let z=0;z<Z;z++)bits[nextOff+z]=bits[prevOff+z]^lam[loff+z]^bits[p0Off+z];
  }else{
   for(let z=0;z<Z;z++)bits[nextOff+z]=bits[prevOff+z]^lam[loff+z];
  }
 }
 // Interleave & whiten into channel order.
 const out=new Uint8Array(LDPC_N);
 for(let i=0;i<LDPC_N;i++)out[ldpcPerm[i]]=bits[i]^ldpcWhite[i];
 return out;
}
function ldpcSyndromeOk(g,hard){
 const {M,rowPtr,varIdx}=g;
 for(let c=0;c<M;c++){
  let p=0;
  for(let e=rowPtr[c],end=rowPtr[c+1];e<end;e++)p^=hard[varIdx[e]];
  if(p)return false;
 }
 return true;
}
function ldpcSyndromeWeight(g,hard){
 const {M,rowPtr,varIdx}=g;
 let w=0;
 for(let c=0;c<M;c++){
  let p=0;
  for(let e=rowPtr[c],end=rowPtr[c+1];e<end;e++)p^=hard[varIdx[e]];
  w+=p;
 }
 return w;
}
// Reusable scratch buffers eliminate per-block GC allocation (~24 MB saved on 616x616 C8!).
const _ldpcPost=new Float32Array(LDPC_N);
const _ldpcHard=new Uint8Array(LDPC_N);
const _ldpcQBuf=new Float32Array(32);
const _ldpcMsg=new Float32Array(Math.max(...ldpcGraphs.map(g=>g.varIdx.length)));
function ldpcDecode(channelLlrs,rateIdx,maxIter=32,returnSoft=false){
 const g=ldpcGraphs[rateIdx], {M,rowPtr,varIdx}=g;
 const post=_ldpcPost, hard=_ldpcHard, msg=_ldpcMsg, qBuf=_ldpcQBuf;
 for(let i=0;i<LDPC_N;i++){
  let v=channelLlrs[ldpcPerm[i]];
  if(ldpcWhite[i])v=-v;
  if(v>24)v=24;else if(v<-24)v=-24;
  post[i]=v; hard[i]=v<0?1:0;
 }
 const extract=()=>{
  const nBytes=LDPC_INFO_BYTES[rateIdx], out=new Uint8Array(nBytes);
  for(let i=0;i<nBytes*8;i++)if(hard[i])out[i>>3]|=1<<(i&7);
  return out;
 };
 const toChPost=()=>{const chPost=new Float32Array(LDPC_N);for(let i=0;i<LDPC_N;i++)chPost[ldpcPerm[i]]=ldpcWhite[i]?-post[i]:post[i];return chPost;};
 if(ldpcSyndromeOk(g,hard))return {bytes:extract(),iters:0,post:returnSoft?toChPost():post};
 msg.fill(0,0,varIdx.length);
 const alpha=0.78;
 let syn8=0;
 for(let it=1;it<=maxIter;it++){
  for(let c=0;c<M;c++){
   const s=rowPtr[c], end=rowPtr[c+1], deg=end-s;
   let sgn=1, min1=1e9, min2=1e9, idx1=0;
   for(let k=0;k<deg;k++){
    const e=s+k, v=varIdx[e], q=post[v]-msg[e];
    qBuf[k]=q;
    let a=q;
    if(q<0){sgn=-sgn;a=-q;}
    if(a<min1){min2=min1;min1=a;idx1=k;}
    else if(a<min2)min2=a;
   }
   const m1=alpha*min1, m2=alpha*min2;
   for(let k=0;k<deg;k++){
    const e=s+k, q=qBuf[k];
    const esgn=q<0?-sgn:sgn;
    const r=esgn*(k===idx1?m2:m1);
    msg[e]=r;
    post[varIdx[e]]=q+r;
   }
  }
  for(let i=0;i<LDPC_N;i++)hard[i]=post[i]<0?1:0;
  if(ldpcSyndromeOk(g,hard))return {bytes:extract(),iters:it,post:returnSoft?toChPost():post};
  // Stagnation early-cutoff on hopeless pure-noise blocks (only when soft posterior is not requested):
  // if >42% of checks are still violated at iter 12 with <10% drop since iter 8, BP cannot converge.
  if(!returnSoft&&maxIter>=20){
   if(it===8)syn8=ldpcSyndromeWeight(g,hard);
   else if(it===12&&syn8>M*0.42){
    const syn12=ldpcSyndromeWeight(g,hard);
    if(syn12>M*0.42&&syn12>=syn8*0.90)return null;
   }
  }
 }
 if(!returnSoft)return null;
 // Return soft posteriors mapped back into channel order for Turbo ISI & BICM-ID!
 return {bytes:null,iters:maxIter,post:toChPost()};
}
// Extended Binary Golay(24,12), d_min = 8. Exact Maximum-Likelihood soft decoder.
const GOLAY_B=Uint16Array.from([0xffe,0xdc5,0xb8b,0x717,0xe2d,0xc5b,0x8b7,0x16f,0x2dd,0x5b9,0xb71,0x6e3]);
const GOLAY_CW=new Uint32Array(4096);
for(let x=0;x<4096;x++){
 let p=0;
 for(let i=0;i<12;i++)if((x>>>i)&1)p^=GOLAY_B[i];
 GOLAY_CW[x]=(x<<12)|p;
}
function golayEncode(val12){return GOLAY_CW[val12&4095]}
const _golayLut=new Float32Array(6*16);
function golayDecodeSoft(llrs24){
 // Fast exact-ML shortcut: if hard decision is already a valid Golay(24,12) codeword,
 // its correlation equals sum_i |L_i|, the strict mathematical upper bound over all 4096 codewords!
 let hWord=0, maxPossible=0, minAbs=1e9;
 for(let i=0;i<24;i++){
  const v=llrs24[i], a=v<0?-v:v;
  maxPossible+=a;
  if(a<minAbs)minAbs=a;
  if(v<0)hWord|=(1<<(23-i));
 }
 const hVal=(hWord>>>12)&4095;
 if(GOLAY_CW[hVal]===hWord){
  return {val:hVal,score:maxPossible,margin:minAbs*16,ratio:maxPossible>0?1:0};
 }
 // Exact ML via 4-bit LUTs (6 lookups/cw -> <0.05ms, zero allocation).
 const lut=_golayLut;
 for(let g=0;g<6;g++){
  const o=g*4, l0=llrs24[o], l1=llrs24[o+1], l2=llrs24[o+2], l3=llrs24[o+3];
  for(let m=0;m<16;m++){
   lut[g*16+m]=((m&8)?-l0:l0)+((m&4)?-l1:l1)+((m&2)?-l2:l2)+((m&1)?-l3:l3);
  }
 }
 let bestVal=0, bestScore=-1e9, secondScore=-1e9;
 for(let x=0;x<4096;x++){
  const cw=GOLAY_CW[x];
  const sc=lut[(cw>>>20)&15]+lut[16+((cw>>>16)&15)]+lut[32+((cw>>>12)&15)]+lut[48+((cw>>>8)&15)]+lut[64+((cw>>>4)&15)]+lut[80+(cw&15)];
  if(sc>bestScore){secondScore=bestScore;bestScore=sc;bestVal=x;}
  else if(sc>secondScore)secondScore=sc;
 }
 return {val:bestVal,score:bestScore,margin:bestScore-secondScore,ratio:maxPossible>0?bestScore/maxPossible:0};
}
