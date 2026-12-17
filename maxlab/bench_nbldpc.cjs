// Qlyph-ULTRA2 #3 — NB-QC-LDPC GF(4) nativo vs BICM binario su C4 (tetraedro regolare).
// Matched: 1944 moduli C4, 1944 bit info, rate 1/2. NB: 1 modulo = 1 simbolo GF(4), demapper
// congiunto a 4 ipotesi + FFT-BP (WHT a 4 punti). Binario: 2 LDPC(1944,972) indipendenti.
// Stessa base matrix QC girth≥6 (LDPC_BASES[0], Z=81) → confronto equo a pari codice.
// ONESTÀ GEOMETRICA: il cubo C8 è una costellazione PRODOTTO (3 BPSK indipendenti): la metrica
// congiunta fattorizza esattamente → NB su C8 non guadagna nulla al demapper (controllo sotto).
// Il tetraedro C4 NON è prodotto: le 4 ipotesi sono correlate → il demap congiunto cattura MI
// che la proiezione bit perde. È qui che NB-LDPC GF(4) guadagna (~0.5-1.0 dB, come nota bicm.js).
const {loadStack}=require('./load.cjs');const U=loadStack();
function rng(s){let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
const r=rng(31337);function gauss(){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
const NMOD=1944,KINFO=972; // per codice binario; NB: k=972 simboli GF4 = 1944 bit
const C4=[0,5,6,3];
const SIG4=C4.map(c=>[((c>>2)&1)?-1:1,((c>>1)&1)?-1:1,(c&1)?-1:1]);
const SIG8=U.C8_SIGNS;
function rotMatrix(theta){
 const a=1/Math.sqrt(3),c=Math.cos(theta),s=Math.sin(theta),C=1-c;
 return [c+a*a*C, a*a*C-a*s, a*a*C+a*s,
         a*a*C+a*s, c+a*a*C, a*a*C-a*s,
         a*a*C-a*s, a*a*C+a*s, c+a*a*C];
}
const applyM=(M,v)=>[M[0]*v[0]+M[1]*v[1]+M[2]*v[2],M[3]*v[0]+M[4]*v[1]+M[5]*v[2],M[6]*v[0]+M[7]*v[1]+M[8]*v[2]];
const logAdd=(a,b)=>a>b?a+Math.log1p(Math.exp(b-a)):b+Math.log1p(Math.exp(a-b));
// demap BICM C4: posterior congiunta a 4 ipotesi → LLR per bit (proiezione)
function demapC4Bits(y,s2){
 const l=SIG4.map(s=>(y[0]*s[0]+y[1]*s[1]+y[2]*s[2])/s2);
 return [logAdd(l[0],l[1])-logAdd(l[2],l[3]),logAdd(l[0],l[2])-logAdd(l[1],l[3])];
}
function channelC4(sigma,theta,blur){
 const M=theta?rotMatrix(theta):null;
 const info0=new Uint8Array(KINFO),info1=new Uint8Array(KINFO);
 for(let i=0;i<KINFO;i++){info0[i]=r()<0.5?1:0;info1[i]=r()<0.5?1:0;}
 const cw0=U.ldpcEncode(info0,0),cw1=U.ldpcEncode(info1,0);
 const infoS=new Uint8Array(KINFO);for(let i=0;i<KINFO;i++)infoS[i]=Math.floor(r()*4);
 const cwS=U.nbEncode(infoS,4,KINFO);
 const mkStream=(getSym)=>{
  const tx=[];
  for(let m=0;m<NMOD;m++){const x=SIG4[getSym(m)];tx.push(M?applyM(M,x):x.slice());}
  const out=[];
  for(let m=0;m<NMOD;m++){
   let v=tx[m].slice();
   if(blur){
    const nb=[];for(const d of [-1,1]){const j=m+d;if(j>=0&&j<NMOD)nb.push(tx[j]);}
    for(let c=0;c<3;c++)v[c]=v[c]*(1-blur)+blur*(nb.reduce((a,p)=>a+p[c],0)/Math.max(1,nb.length));
   }
   out.push([v[0]+gauss()*sigma,v[1]+gauss()*sigma,v[2]+gauss()*sigma]);
  }
  return out;
 };
 const yB=mkStream(m=>((cw0[m]<<1)|cw1[m])<4?((cw0[m]<<1)|cw1[m]):0); // (b0,b1) → indice 0..3
 const yS=mkStream(m=>cwS[m]);
 const s2=sigma*sigma;
 const llr0=new Float32Array(U.LDPC_N),llr1=new Float32Array(U.LDPC_N);
 for(let m=0;m<NMOD;m++){
  const [L0,L1]=demapC4Bits(yB[m],s2);
  llr0[m]=L0;llr1[m]=L1;
 }
 const d0=U.ldpcDecode(llr0,0,40),d1=U.ldpcDecode(llr1,0,40);
 const okB=d0&&d1&&d0.bytes&&d1.bytes&&d0.bytes.every((v,i)=>v===info0[i])&&d1.bytes.every((v,i)=>v===info1[i]);
 const probs=new Float64Array(NMOD*4);
 for(let m=0;m<NMOD;m++){
  const p=U.nbDemapC4(yS[m],s2);
  for(let a=0;a<4;a++)probs[m*4+a]=p[a];
 }
 const dS=U.nbDecode(probs,4,KINFO,60);
 const okS=dS&&dS.symbols&&dS.symbols.every((v,i)=>v===infoS[i]);
 return {okB,okS};
}
function sweep(label,theta,blur,sigmas,trials){
 console.log(`\n--- ${label} ---`);
 console.log('σ    | FER BICM (2 codici) | FER NB GF(4)');
 for(const sigma of sigmas){
  let fB=0,fS=0;
  for(let t=0;t<trials;t++){const a=channelC4(sigma,theta,blur);fB+=a.okB?0:1;fS+=a.okS?0:1;}
  console.log(`${sigma.toFixed(2)} | ${(fB/trials).toFixed(3).padStart(19)} | ${(fS/trials).toFixed(3).padStart(12)}`);
 }
}
console.log('=== NB-QC-LDPC GF(4) vs BICM — 1944 moduli C4, 1944 bit info, rate 1/2, stessa base QC ===');
sweep('(a) AWGN allineato (tetraedro non-prodotto: gap atteso anche qui)',0,0,[0.98,1.04,1.10,1.16],80);
sweep('(b) rotazione 25° ignota al ricevitore',25*Math.PI/180,0,[0.72,0.78,0.84,0.90],80);
sweep('(c) blur ottico α=0.30 (ISI tra moduli)',0,0.30,[0.62,0.68,0.74,0.80],80);
// ---------- GMI: la perdita di proiezione misurata ----------
function gmiGapC4(theta,blur,sigma,trials=20000){
 const M=theta?rotMatrix(theta):null;
 const s2=sigma*sigma;let rNB=0,rB=0;
 for(let t=0;t<trials;t++){
  const s=Math.floor(r()*4),x=SIG4[s];
  let v=M?applyM(M,x):x.slice();
  if(blur){const sn=Math.floor(r()*4),xn=M?applyM(M,SIG4[sn]):SIG4[sn];for(let c=0;c<3;c++)v[c]=v[c]*(1-blur)+blur*xn[c];}
  const y=[v[0]+gauss()*sigma,v[1]+gauss()*sigma,v[2]+gauss()*sigma];
  const l=SIG4.map(tc=>(y[0]*tc[0]+y[1]*tc[1]+y[2]*tc[2])/s2);
  let mx=Math.max(...l);const p=l.map(v=>Math.exp(v-mx));const sum=p.reduce((a,b)=>a+b,0);
  for(let i=0;i<4;i++)p[i]/=sum;
  rNB+=Math.log2(4*p[s]);
  const b0=(s>>1)&1,b1=s&1;
  rB+=Math.log2(2*(b0===0?p[0]+p[1]:p[2]+p[3]));
  rB+=Math.log2(2*(b1===0?p[0]+p[2]:p[1]+p[3]));
 }
 return {nb:rNB/trials,bicm:rB/trials,gap:(rNB-rB)/trials};
}
console.log('\n=== GMI C4 (bit/modulo): demap congiunto NB vs proiezione BICM (rx ignaro) ===');
console.log('canale                   | NB joint | BICM bit | gap');
for(const [label,th,bl,sg] of [['AWGN allineato σ=0.8',0,0,0.8],['rotazione 25° σ=0.8',25*Math.PI/180,0,0.8],['blur α=0.30 σ=0.7',0,0.30,0.7]]){
 const g=gmiGapC4(th,bl,sg);
 console.log(`${label.padEnd(24)} | ${g.nb.toFixed(3).padStart(8)} | ${g.bicm.toFixed(3).padStart(8)} | ${g.gap.toFixed(3)}`);
}
// controllo C8: cubo prodotto → gap 0 (onestà)
function gmiGapC8(theta,sigma,trials=20000){
 const M=theta?rotMatrix(theta):null;const s2=sigma*sigma;let rNB=0,rB=0;
 for(let t=0;t<trials;t++){
  const s=Math.floor(r()*8),x=SIG8[s];
  const v=M?applyM(M,x):x.slice();
  const y=[v[0]+gauss()*sigma,v[1]+gauss()*sigma,v[2]+gauss()*sigma];
  const l=SIG8.map(tc=>(y[0]*tc[0]+y[1]*tc[1]+y[2]*tc[2])/s2);
  const mx=Math.max(...l);const p=l.map(v=>Math.exp(v-mx));const sum=p.reduce((a,b)=>a+b,0);
  for(let i=0;i<8;i++)p[i]/=sum;
  rNB+=Math.log2(8*p[s]);
  for(let b=0;b<3;b++){const bit=(s>>b)&1;let pb=0;for(let c=0;c<8;c++)if(((c>>b)&1)===bit)pb+=p[c];rB+=Math.log2(2*pb);}
 }
 return {nb:rNB/trials,bicm:rB/trials,gap:(rNB-rB)/trials};
}
const g8=gmiGapC8(25*Math.PI/180,0.6);
console.log(`\nControllo C8 (cubo prodotto), rot 25°: NB ${g8.nb.toFixed(3)} vs BICM ${g8.bicm.toFixed(3)} → gap ${g8.gap.toFixed(3)} (NB su C8 NON guadagna al demapper: onestà)`);
console.log('Il guadagno NB esiste dove la costellazione non è un prodotto: C4 tetraedro (e shaping).');
