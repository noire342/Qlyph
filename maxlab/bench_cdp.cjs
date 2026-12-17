// Qlyph-ULTRA2 #5 — CDP / paper-PUF: originale vs fotocopia 1:1.
// Modello: stampa (blur+rumore) → scansione; copia = ADC→DAC (ri-blur+ri-rumore+quantizzazione).
// H_phys dentro il payload ECDSA 0xE2 firmato; verifica offline dello scanner.
const {loadStack}=require('./load.cjs');const U=loadStack();
function rng2(s){let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
const r=rng2(99);function gauss(){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
const N=U.CDP_CFG.n,NT=200;
const origScores=[],copyScores=[];
for(let t=0;t<NT;t++){
 const seed=(r()*4294967296)>>>0;
 const P=U.cdpPattern(seed,N);
 const seed2=(seed^0x9e3779b9)>>>0; // seconda scansione indipendente (rumore diverso)
 const enrollScan=U.cdpPrintScanSim(P,N,seed,false);
 const verifyScan=U.cdpPrintScanSim(P,N,seed2,false);
 const copyScan=U.cdpPrintScanSim(P,N,seed2,true);
 const ref=U.cdpEnroll(enrollScan,N,seed);
 origScores.push(U.cdpVerify(verifyScan,N,seed,ref).score);
 copyScores.push(U.cdpVerify(copyScan,N,seed,ref).score);
}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const std=a=>{const m=mean(a);return Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/a.length);};
const mo=mean(origScores),mc=mean(copyScores),so=std(origScores),sc=std(copyScores);
const dprime=(mo-mc)/Math.sqrt(0.5*(so*so+sc*sc));
// EER
let eer=0;
for(let th=0;th<=1;th+=0.005){
 const far=copyScores.filter(s=>s>=th).length/NT;
 const frr=origScores.filter(s=>s<th).length/NT;
 if(Math.abs(far-frr)<0.01){eer=(far+frr)/2;break;}
}
console.log('=== CDP / paper-PUF — 200 originali vs 200 copie 1:1 (stampa+scansione simulate) ===');
console.log(`score originale: ${mo.toFixed(3)} ± ${so.toFixed(3)}`);
console.log(`score copia 1:1: ${mc.toFixed(3)} ± ${sc.toFixed(3)}`);
console.log(`d' = ${dprime.toFixed(2)}   EER ≈ ${(eer*100).toFixed(1)}%`);
console.log('\nLa copia perde entropia ad alta frequenza (ADC→DAC): hfRatio crolla, la firma');
console.log('micro-texture non sopravvive. H_phys nel payload 0xE2 firmato → verifica offline,');
console.log('nessun server. Limite onesto: modello simulato, va calibrato su scanner reali.');
