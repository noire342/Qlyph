// E8 (Construction A [8,4,4]) e Leech (Construction A Golay(24,12)) vs BPSK — BER a pari Eb/N0.
const {loadStack}=require('./load.cjs');const U=loadStack();
function rng(s){let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
const r=rng(777);function gauss(){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
const N=12000;
function berBPSK(db){const s=Math.sqrt(1/(2*Math.pow(10,db/10)));let e=0,t=0;for(let i=0;i<N*8;i++){const b=r()<0.5?1:0;const y=(b?-1:1)+gauss()*s;if((y<0?1:0)!==b)e++;t++;}return e/t;}
function berE8(db){const s=Math.sqrt(1/Math.pow(10,db/10));let e=0,t=0;for(let n=0;n<N;n++){const b4=Math.floor(r()*16);const sg=U.e8Encode(b4);const y=sg.map(v=>v+gauss()*s);const llr=U.e8Demap(y,s*s);for(let bit=0;bit<4;bit++){if((llr[bit]<0?1:0)!==((b4>>bit)&1))e++;t++;}}return e/t;}
function berLeech(db){const s=Math.sqrt(1/Math.pow(10,db/10));let e=0,t=0;for(let n=0;n<N;n++){const b12=Math.floor(r()*4096);const sg=U.leechEncode(b12);const y=sg.map(v=>v+gauss()*s);const dec=U.leechDemapHard(y,s*s);for(let bit=0;bit<12;bit++){if(dec[bit]!==((b12>>bit)&1))e++;t++;}}return e/t;}
console.log('E8 / Leech Construction-A vs BPSK — BER a pari Eb/N0 (rate 1/2 per entrambi)');
console.log('Eb/N0 dB | BPSK (1 b/dim) | E8 [8,4,4] (0.5 b/dim) | Leech Golay (0.5 b/dim)');
for(const db of [2,3,4,5,6,7]){
 console.log(`${String(db).padStart(7)}  | ${berBPSK(db).toExponential(2).padStart(14)} | ${berE8(db).toExponential(2).padStart(20)} | ${berLeech(db).toExponential(2).padStart(21)}`);
}
console.log('\nTeoria: E8 d²min 16 (+6 dB) − 3 dB rate = +3 dB netti; Leech/Golay d²min 32 (+9 dB) − 3 dB = +6 dB netti.');
console.log('Onestà: guadagno di CODIFICA (codebook Construction-A), non shaping; decoder Leech ML completo (196560 vicini) non implementato.');
