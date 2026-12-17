// Qlyph-ULTRA2 #4 — frammento olografico: qualsiasi rettangolo parziale porta l'intero messaggio.
// WHT 2D + permutazione + chirp Fresnel (ortogonale) su 2048 simboli BPSK, codice esterno LDPC(1944,972).
// Cattura = banda rettangolare casuale di frazione f. Confronto: nessuna diffusione (LLR=0 fuori).
const {loadStack}=require('./load.cjs');const U=loadStack();
function rng2(s){let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
const r=rng2(4242);function gauss(){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
const M=2048,W=64,H=32,N=1944,rate=0,k=972;
function rectCapture(f){
 // banda rettangolare: righe [r0,r0+rh) × colonne [c0,c0+cw) con rh*cw ≈ f*M
 const rh=Math.max(4,Math.round(H*Math.sqrt(f))),cw=Math.max(4,Math.round(W*Math.sqrt(f)));
 const r0=Math.floor(r()*(H-rh+1)),c0=Math.floor(r()*(W-cw+1));
 const mask=new Uint8Array(M);let n=0;
 for(let y=r0;y<r0+rh;y++)for(let x=c0;x<c0+cw;x++){mask[y*W+x]=1;n++;}
 return {mask,f:n/M};
}
function trial(sigma,f,spread){
 const nB=Math.ceil(k/8);
 const info=new Uint8Array(nB);for(let i=0;i<nB;i++)info[i]=Math.floor(r()*256);
 info[nB-1]&=(1<<(k-8*(nB-1)))-1; // 972 bit: ultimi 4 bit del byte 121
 const cw=U.ldpcEncode(info,rate);
 const u=new Float64Array(M);for(let i=0;i<N;i++)u[i]=cw[i]?-1:1; // BPSK, padding 0
 const obs=new Float64Array(M);
 const tx=spread?U.holoSpread(u,H,W):u;
 for(let i=0;i<M;i++)obs[i]=tx[i]+gauss()*sigma;
 const {mask,f:fr}=rectCapture(f);
 let llr;
 if(spread){
  const o=U.holoPartialLlrs(obs,mask,H,W,sigma*sigma);
  llr=new Float64Array(N);for(let i=0;i<N;i++)llr[i]=2*o.u[i]/o.effVar;
 }else{
  llr=new Float64Array(N);
  for(let i=0;i<N;i++)llr[i]=mask[i]?2*obs[i]/(sigma*sigma):0;
 }
 const dec=U.ldpcDecode(llr,rate,40);
 if(!dec||!dec.bytes)return 0;
 const nCmp=Math.min(dec.bytes.length,nB);
 for(let i=0;i<nCmp;i++)if(dec.bytes[i]!==info[i])return 0;
 return 1;
}
console.log('=== Frammento olografico (WHT+perm+chirp) vs nessuna diffusione — LDPC(1944,972), M=2048 ===');
console.log('f catturata | σ=0.5: successo HOLO | successo PIANO | σ=0.8: HOLO | PIANO');
for(const f of [0.35,0.5,0.65,0.8]){
 const Nt=40;let h5=0,p5=0,h8=0,p8=0;
 for(let t=0;t<Nt;t++){h5+=trial(0.5,f,true);p5+=trial(0.5,f,false);h8+=trial(0.8,f,true);p8+=trial(0.8,f,false);}
 console.log(`${(f*100).toFixed(0).padStart(10)}% | ${(h5/Nt).toFixed(2).padStart(20)} | ${(p5/Nt).toFixed(2).padStart(14)} | ${(h8/Nt).toFixed(2).padStart(11)} | ${(p8/Nt).toFixed(2).padStart(5)}`);
}
console.log('\nSINR_eff ≈ f/(1−f): f=0.5→0 dB, f=0.7→3.7 dB. Serve f≥0.6−0.7 e modulazione fine');
console.log('(schermo→camera / Stream OLED). Su stampa binaria il frammento non funziona: onestà.');
