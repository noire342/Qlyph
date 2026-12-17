// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph-ULTRA #4b — D4/D6 lattice set-partitioning (construction A checkerboard) for C8.
// Honest physics: with a FIXED constellation you cannot move points (no shaping gain), but you CAN
// restrict to a sublattice with larger minimum distance. The 8 RGB cube corners (d_min^2=4) paired
// over 2 modules form the 6-cube (64 pts, d^2=4); the even-parity checkerboard sublattice D6 keeps 32
// points with d_min^2=8 (+3.0 dB) at rate 5/6. Net coding gain ~ +2.2 dB at equal Eb/N0 vs plain C8,
// before the outer LDPC. This is the D4/E8-family gain the modem world calls "lattice coding".
//
// C8 sign vector for colour c: bit2->R, bit1->G, bit0->B ; sign = bit?-1:+1.
const C8_SIGNS=Array.from({length:8},(_,c)=>[((c>>2)&1)?-1:1,((c>>1)&1)?-1:1,(c&1)?-1:1]);
const C8_PARITY=Array.from({length:8},(_,c)=>(((c>>2)&1)+((c>>1)&1)+(c&1))&1);
// 32 even-parity pairs (popcount(cA) and popcount(cB) same parity) -> D6 checkerboard.
const D6_PAIRS=(()=>{const out=[];for(let a=0;a<8;a++)for(let b=0;b<8;b++)if(C8_PARITY[a]===C8_PARITY[b])out.push([a,b]);return out;})();
// 5 bits -> 2 C8 colours (a D6 lattice point).
function d4PairEncode(b5){const p=D6_PAIRS[b5&31];return [p[0],p[1]];}
// Soft ML demap of a D6 pair -> 5 bit LLRs (positive => bit 0). obsA/obsB are unmixed ±1 triples.
function d4PairDemap(uA,uB,noiseVar){
 const inv=1/Math.max(1e-4,noiseVar);
 const scores=new Float64Array(32);
 for(let i=0;i<32;i++){
  const [a,b]=D6_PAIRS[i],sa=C8_SIGNS[a],sb=C8_SIGNS[b];
  scores[i]=(uA[0]*sa[0]+uA[1]*sa[1]+uA[2]*sa[2]+uB[0]*sb[0]+uB[1]*sb[1]+uB[2]*sb[2])*inv;
 }
 const la=(a,b)=>a>b?a+Math.log1p(Math.exp(b-a)):b+Math.log1p(Math.exp(a-b));
 const llr=new Float64Array(5);
 for(let bit=0;bit<5;bit++){
  let l0=-1e9,l1=-1e9;
  for(let i=0;i<32;i++){if((i>>bit)&1)l1=la(l1,scores[i]);else l0=la(l0,scores[i]);}
  llr[bit]=l0-l1;
 }
 return llr;
}
// Plain C8 ML demap (3 bit LLRs) for comparison.
function c8Demap(u,noiseVar){
 const inv=1/Math.max(1e-4,noiseVar),scores=new Float64Array(8);
 for(let c=0;c<8;c++){const s=C8_SIGNS[c];scores[c]=(u[0]*s[0]+u[1]*s[1]+u[2]*s[2])*inv;}
 const la=(a,b)=>a>b?a+Math.log1p(Math.exp(b-a)):b+Math.log1p(Math.exp(a-b));
 const llr=new Float64Array(3);
 for(let bit=0;bit<3;bit++){let l0=-1e9,l1=-1e9;for(let c=0;c<8;c++){if((c>>bit)&1)l1=la(l1,scores[c]);else l0=la(l0,scores[c]);}llr[bit]=l0-l1;}
 return llr;
}
// Optimized C8 bit->axis loading: assign the highest-degree LDPC bits to the lowest-noise axis.
function latticeMapC8(bits3,axisVar){
 // order axes best (lowest variance) first; place bits in that order
 const order=[0,1,2].sort((a,b)=>axisVar[a]-axisVar[b]);
 let c=0;for(let i=0;i<3;i++)c|=bits3[i]<<order[i];
 return c;
}
