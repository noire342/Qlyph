// Qlyph-ULTRA2 #1 — Voronoi shaping E8/Λ24 modulo-lattice: guadagno misurato a RATE INVARIATA.
// Confronto onesto: cubo L-PAM (baseline implementabile) e cubo continuo (riferimento teorico).
// G(cubo)=1/12, G(E8)=0.071682 (+0.654 dB), G(Λ24)=0.065771 (+1.029 dB); 1.53 dB è il limite
// sfera ∞-dim, non raggiungibile in dim finita. d_min=1 per tutti (griglia intera).
const {loadStack}=require('./load.cjs');const U=loadStack();
function rng(s){let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
const r=rng(2026);function gauss(){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
const NB=4000; // blocchi Monte Carlo
function randBits(n){const b=new Uint8Array(n);for(let i=0;i<n;i++)b[i]=r()<0.5?1:0;return b;}
// ---------- energia media (NSM) ----------
console.log('=== Energia media per dimensione (Monte Carlo '+NB+' blocchi) ===');
console.log('reticolo | rate b/dim | E/dim misurata | G misurata | G teoria | gain vs cubo continuo');
for(const j of [1,2,3]){
 let E=0;const rho=1+j;
 for(let t=0;t<NB;t++){const x=U.shapeE8(randBits(8*(1+j)),j);for(let i=0;i<8;i++)E+=x[i]*x[i];}
 E/=NB*8;
 const vol2d=Math.pow(2,2*(1+j)); // det(2^{j+1}E8)^{2/8}
 const G=E/vol2d,ref=Math.pow(2,2*rho)/12;
 console.log(`E8       | ${rho.toFixed(1).padStart(9)} | ${E.toFixed(4).padStart(14)} | ${G.toFixed(5).padStart(10)} | 0.07168  | ${(10*Math.log10(ref/E)).toFixed(2)} dB`);
}
for(const j of [0,1,2]){
 let E=0;const rho=1.5+j;
 for(let t=0;t<NB;t++){const x=U.shapeLeech(randBits(36+24*j),j);for(let i=0;i<24;i++)E+=x[i]*x[i];}
 E/=NB*24;
 const vol2d=Math.pow(2,3+2*j);
 const G=E/vol2d,ref=Math.pow(2,2*rho)/12;
 console.log(`Λ24      | ${rho.toFixed(1).padStart(9)} | ${E.toFixed(4).padStart(14)} | ${G.toFixed(5).padStart(10)} | 0.06577  | ${(10*Math.log10(ref/E)).toFixed(2)} dB`);
}
// ---------- BER a pari Eb/N0 (il guadagno di shaping è a pari energia per BIT) ----------
// σ per schema = sqrt(E_avg / (2·ρ·10^(EbN0/10))). d_min=1 per tutti.
// NB onesto: il decoder modulo ha propagazione d'errore ai bordi di Voronoi (un attraversamento
// cambia l'etichetta di coset): a SNR molto basso il BER shaped può superare il PAM. Il regime
// operativo è BER<1e-2 (con FEC esterno), dove il guadagno di shaping si manifesta pienamente.
function sigmaFor(Eavg,rho,ebn0dB){return Math.sqrt(Eavg/(2*rho*Math.pow(10,ebn0dB/10)));}
function berE8(j,ebn0dB,Eshaped){
 const rho=1+j,L=1<<rho,off=(L-1)/2;
 const sigS=sigmaFor(Eshaped,rho,ebn0dB),sigB=sigmaFor((L*L-1)/12,rho,ebn0dB);
 let errS=0,errB=0,nb=0;
 for(let t=0;t<6000;t++){
  const bits=randBits(8*rho);
  const x=U.shapeE8(bits,j);
  const y=Array.from(x,v=>v+gauss()*sigS);
  const back=U.unshapeE8(y,j);
  for(let i=0;i<bits.length;i++){errS+=back[i]!==bits[i]?1:0;nb++;}
  const ub=randBits(8*rho);
  for(let d=0;d<8;d++){
   let u=0;for(let b=0;b<rho;b++)u|=ub[d*rho+b]<<b;
   const tx=u-off,rx=tx+gauss()*sigB;
   let ur=Math.round(rx+off);ur=Math.max(0,Math.min(L-1,ur));
   for(let b=0;b<rho;b++)errB+=((ur>>b)&1)!==((u>>b)&1)?1:0;
  }
 }
 return {shaped:errS/nb,base:errB/nb};
}
function berLeech(j,ebn0dB,Eshaped){
 const rho=1.5+j,lo=Math.floor(rho),hi=Math.ceil(rho),Llo=1<<lo,Lhi=1<<hi;
 const Ebase=((Llo*Llo-1)/12+(Lhi*Lhi-1)/12)/2;
 const sigS=sigmaFor(Eshaped,rho,ebn0dB),sigB=sigmaFor(Ebase,rho,ebn0dB);
 let errS=0,errB=0,nb=0;
 for(let t=0;t<2500;t++){
  const bits=randBits(36+24*j);
  const x=U.shapeLeech(bits,j);
  const y=Array.from(x,v=>v+gauss()*sigS);
  const back=U.unshapeLeech(y,j);
  for(let i=0;i<bits.length;i++){errS+=back[i]!==bits[i]?1:0;nb++;}
  const ub=randBits(36+24*j);
  let pos=0;
  for(let d=0;d<24;d++){
   const useHi=d%2===1,L=useHi?Lhi:Llo,bpd=useHi?hi:lo,off=(L-1)/2;
   let u=0;for(let b=0;b<bpd;b++)u|=ub[pos+b]<<b;pos+=bpd;
   const tx=u-off,rx=tx+gauss()*sigB;
   let ur=Math.round(rx+off);ur=Math.max(0,Math.min(L-1,ur));
   for(let b=0;b<bpd;b++)errB+=((ur>>b)&1)!==((u>>b)&1)?1:0;
  }
 }
 return {shaped:errS/nb,base:errB/nb};
}
// energie misurate (ricalcolo veloce)
function measE8(j){let E=0;for(let t=0;t<2000;t++){const x=U.shapeE8(randBits(8*(1+j)),j);for(let i=0;i<8;i++)E+=x[i]*x[i];}return E/(2000*8);}
function measL(j){let E=0;for(let t=0;t<2000;t++){const x=U.shapeLeech(randBits(36+24*j),j);for(let i=0;i<24;i++)E+=x[i]*x[i];}return E/(2000*24);}
console.log('\n=== BER a pari Eb/N0, d_min=1 (AWGN, regime operativo BER<1e-2) ===');
for(const j of [2,3]){
 const E=measE8(j),rho=1+j;
 console.log(`\nE8 rate ${rho} b/dim vs ${1<<rho}-PAM (E: ${E.toFixed(3)} vs ${((1<<(2*rho))-1)/12}):`);
 console.log('Eb/N0 dB | BER shaped | BER PAM');
 for(const db of [8,10,11,12,13,14]){
  const a=berE8(j,db,E);
  console.log(`${String(db).padStart(8)} | ${a.shaped.toExponential(2).padStart(10)} | ${a.base.toExponential(2).padStart(9)}`);
 }
}
for(const j of [1,2]){
 const E=measL(j),rho=1.5+j;
 console.log(`\nΛ24 rate ${rho} b/dim vs mix PAM (E: ${E.toFixed(3)}):`);
 console.log('Eb/N0 dB | BER shaped | BER mixPAM');
 for(const db of [8,9,10,11,12,13]){
  const a=berLeech(j,db,E);
  console.log(`${String(db).padStart(8)} | ${a.shaped.toExponential(2).padStart(10)} | ${a.base.toExponential(2).padStart(9)}`);
 }
}
// ---------- certificato di correttezza: roundtrip senza rumore ----------
let ok=0,tot=0;
for(let t=0;t<500;t++){
 const j=t%3,bits=randBits(8*(1+j));
 const back=U.unshapeE8(U.shapeE8(bits,j),j);
 tot++;ok+=bits.every((b,i)=>b===back[i])?1:0;
}
for(let t=0;t<500;t++){
 const j=t%3,bits=randBits(36+24*j);
 const back=U.unshapeLeech(U.shapeLeech(bits,j),j);
 tot++;ok+=bits.every((b,i)=>b===back[i])?1:0;
}
console.log(`\nRoundtrip senza rumore: ${ok}/${tot} (rate loss = 0: bit out = bit in per costruzione HNF)`);
console.log('Canale: multilivello quasi-continuo (OLED→camera). NON applicabile a stampa B&W 2 livelli.');
