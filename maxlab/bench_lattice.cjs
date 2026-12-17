// D4/D6 lattice set-partition coding gain vs plain C8 (equal Eb/N0, ML demap).
const {loadStack}=require('./load.cjs');
const api=loadStack();
function rng(s){let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
const r=rng(2024);
function gauss(){let u=0,v=0;while(u===0)u=r();while(v===0)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
const TRIALS=120000;
function berC8(ebn0db){
 const ebn0=Math.pow(10,ebn0db/10),sigma=Math.sqrt(1/(2*ebn0)); // Eb=1 (3 bits, energy 3)
 let err=0,tot=0;
 for(let t=0;t<TRIALS;t++){
  const bits=[r()<0.5?1:0,r()<0.5?1:0,r()<0.5?1:0];
  const c=(bits[0]<<2)|(bits[1]<<1)|bits[2];
  const s=api.C8_SIGNS?api.C8_SIGNS[c]:[((c>>2)&1)?-1:1,((c>>1)&1)?-1:1,(c&1)?-1:1];
  const obs=[s[0]+gauss()*sigma,s[1]+gauss()*sigma,s[2]+gauss()*sigma];
  const llr=api.c8Demap(obs,sigma*sigma);
  for(let b=0;b<3;b++){const dec=llr[b]<0?1:0;if(dec!==((c>>b)&1))err++;tot++;}
 }
 return err/tot;
}
function berD6(ebn0db){
 const ebn0=Math.pow(10,ebn0db/10),sigma=Math.sqrt(1.2/(2*ebn0)); // Eb=6/5=1.2 (5 bits, energy 6)
 let err=0,tot=0;
 for(let t=0;t<TRIALS;t++){
  const b5=Math.floor(r()*32);
  const [a,b]=api.d4PairEncode(b5);
  const sa=api.C8_SIGNS[a],sb=api.C8_SIGNS[b];
  const oa=[sa[0]+gauss()*sigma,sa[1]+gauss()*sigma,sa[2]+gauss()*sigma];
  const ob=[sb[0]+gauss()*sigma,sb[1]+gauss()*sigma,sb[2]+gauss()*sigma];
  const llr=api.d4PairDemap(oa,ob,sigma*sigma);
  for(let bit=0;bit<5;bit++){const dec=llr[bit]<0?1:0;if(dec!==((b5>>bit)&1))err++;tot++;}
 }
 return err/tot;
}
console.log('Guadagno di codifica reticolare D6 (checkerboard) vs C8 semplice — BER a pari Eb/N0');
console.log('Eb/N0 dB | BER C8 (3 b/m) | BER D6 (2.5 b/m, +3dB d_min)');
for(const db of [2,3,4,5,6,7,8]){
 const b8=berC8(db),b6=berD6(db);
 console.log(`${String(db).padStart(7)}  | ${b8.toExponential(2).padStart(14)} | ${b6.toExponential(2).padStart(14)}`);
}
console.log('\nAtteso teoria: +3 dB d_min - 0.79 dB perdita di rate (5/6) ≈ +2.2 dB netti a pari Eb/N0.');
