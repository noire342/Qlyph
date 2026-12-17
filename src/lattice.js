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
// ===================== E8 via Construction A dal codice [8,4,4] (RM(1,3)) =====================
// Il reticolo E8 (Viazovska 2022: sphere packing ottimale in R8, eterotico E8×E8) si costruisce
// come Construction A del codice esteso di Hamming [8,4,4]. Su 8 coordinate BPSK (±1) i 16
// codeword hanno d_H,min=4 → d²_Euclid,min = 4·(2)² = 16 vs cubo pieno d²=4 → +6 dB su d²min.
// Rate 4/8 = 1/2 → perdita 3 dB → guadagno NETTO ~+3 dB a pari Eb/N0. ML su soli 16 codeword.
const E8_GEN=[0xFF,0x0F,0x33,0x55]; // righe generatrici RM(1,3): ones, 00001111, 00110011, 01010101
const E8_CW=(()=>{const cw=new Uint8Array(16);for(let x=0;x<16;x++){let p=0;for(let i=0;i<4;i++)if((x>>i)&1)p^=E8_GEN[i];cw[x]=p;}return cw;})();
const E8_SIGNS=Array.from({length:16},(_,x)=>Array.from({length:8},(_,i)=>((E8_CW[x]>>i)&1)?-1:1));
function e8Encode(b4){const cw=E8_CW[b4&15];return Array.from({length:8},(_,i)=>((cw>>i)&1)?-1:1);}
function e8Demap(y8,noiseVar){
 const inv=1/Math.max(1e-4,noiseVar),scores=new Float64Array(16);
 for(let x=0;x<16;x++){const s=E8_SIGNS[x];let d=0;for(let i=0;i<8;i++)d+=y8[i]*s[i];scores[x]=d*inv;}
 const la=(a,b)=>a>b?a+Math.log1p(Math.exp(b-a)):b+Math.log1p(Math.exp(a-b));
 const llr=new Float64Array(4);
 for(let bit=0;bit<4;bit++){let l0=-1e9,l1=-1e9;for(let x=0;x<16;x++){if((x>>bit)&1)l1=la(l1,scores[x]);else l0=la(l0,scores[x]);}llr[bit]=l0-l1;}
 return llr;
}
// ===================== Leech Λ24 via Construction A dal Golay(24,12) già in core =====================
// Λ24 (bosonico D=26→24 trasverse, 196560 vicini) = Construction A del Golay binario esteso.
// 24 coordinate BPSK, 4096 codeword, d_H,min=8 → d²_min=8·4=32 vs cubo 4 → +9 dB d²min;
// rate 12/24=1/2 → -3 dB → netto ~+6 dB a pari Eb/N0. ML = golayDecodeSoft (4096, <0.1 ms).
// NB onesto: questo è il codebook Construction-A (guadagno di codifica), non il decoder ML
// completo del reticolo Leech (196560 vicini) che richiederebbe algoritmi dedicated.
function leechEncode(b12){const cw=golayEncode(b12&4095);return Array.from({length:24},(_,i)=>((cw>>>i)&1)?-1:1);}
function leechDemapHard(y24,noiseVar){
 const llr=new Float64Array(24),inv=2/Math.max(1e-4,noiseVar);
 // golayDecodeSoft usa ordine bit invertito (llr[i] ↔ cw[23-i]): allinea di conseguenza.
 for(let i=0;i<24;i++)llr[i]=y24[23-i]*inv; // positivo => bit0 (sign +1)
 const r=golayDecodeSoft(llr);
 return Array.from({length:12},(_,i)=>((r.val>>>i)&1));
}
