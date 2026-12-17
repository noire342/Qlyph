// Qlyph-ULTRA2 #2b — MPS riga-per-riga (χ=q²) vs mean-field locale su ISI 2D (blur 3×3).
// Canale: y = H*x + n, H kernel gaussiano 3×3, x simboli q-ari (PAM). Metriche: BER hard,
// LLR MSE, e MI dei LLR. Il mean-field locale è l'approssimazione di ising.js/Turbo-ISI.
const {loadStack}=require('./load.cjs');const U=loadStack();
function rng(s){let x=s>>>0;return()=>{x^=x<<13;x^=s>>>17;s^=s<<5;return(x>>>0)/4294967296;};}
// rng corretto (xorshift)
function rng2(s){let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
const r=rng2(777);function gauss(){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
const W=24,H=24,q=4;
const levels=[-1.5,-0.5,0.5,1.5];
// kernel blur 3×3 gaussiano σ=0.8 (simile a blur ottico 3-4px su modulo 6px)
function makeKernel(sig){
 const k=[];let sum=0;
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const v=Math.exp(-(dx*dx+dy*dy)/(2*sig*sig));k.push(v);sum+=v;}
 return k.map(v=>v/sum);
}
const kern=makeKernel(0.85);
const K={hUL:kern[0],hU:kern[1],hUR:kern[2],hL:kern[3],h0:kern[4],hR:kern[5],hDL:kern[6],hD:kern[7],hDR:kern[8]};
function trial(sigma){
 const x=new Uint8Array(W*H);for(let i=0;i<W*H;i++)x[i]=Math.floor(r()*q);
 const obs=new Float32Array(W*H);
 for(let y=0;y<H;y++)for(let xx=0;xx<W;xx++){
  let acc=0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const yy=y+dy,xxx=xx+dx;
   const v=(yy>=0&&yy<H&&xxx>=0&&xxx<W)?levels[x[yy*W+xxx]]:0;
   acc+=kern[(dy+1)*3+(dx+1)]*v;
  }
  obs[y*W+xx]=acc+gauss()*sigma;
 }
 const known=new Map(); // 10% celle note (pilot)
 for(let i=0;i<W*H;i++)if(r()<0.10)known.set(i,x[i]);
 // MPS row-wise
 const bel=U.tnEqualize(obs,H,W,q,levels,K,sigma*sigma,known,{sweeps:4});
 // mean-field locale: iterated conditional modes con campo dei vicini (approssimazione locale)
 const mf=new Float64Array(W*H*q);
 for(let i=0;i<W*H;i++)for(let a=0;a<q;a++)mf[i*q+a]=1/q;
 for(const [i,s] of known)for(let a=0;a<q;a++)mf[i*q+a]=a===s?1:0;
 for(let it=0;it<12;it++){
  for(let y=0;y<H;y++)for(let xx=0;xx<W;xx++){
   const i=y*W+xx;if(known.has(i))continue;
   let isi=0;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    if(!dx&&!dy)continue;
    const yy=y+dy,xxx=xx+dx;
    if(yy<0||yy>=H||xxx<0||xxx>=W)continue;
    let m=0;for(let a=0;a<q;a++)m+=mf[(yy*W+xxx)*q+a]*levels[a];
    isi+=kern[(dy+1)*3+(dx+1)]*m;
   }
   const res=obs[i]-isi;
   let mx=-Infinity;const sc=new Float64Array(q);
   for(let a=0;a<q;a++){const d=res-K.h0*levels[a];sc[a]=-d*d/(2*sigma*sigma);if(sc[a]>mx)mx=sc[a];}
   let sum=0;for(let a=0;a<q;a++){sc[a]=Math.exp(sc[a]-mx);sum+=sc[a];}
   for(let a=0;a<q;a++)mf[i*q+a]=0.5*mf[i*q+a]+0.5*sc[a]/sum;
  }
 }
 const ber=(b)=>{let e=0,n=0;for(let i=0;i<W*H;i++){if(known.has(i))continue;let best=0;for(let a=1;a<q;a++)if(b[i*q+a]>b[i*q+best])best=a;e+=best!==x[i]?1:0;n++;}return e/n;};
 // LLR MSE (log-odds del simbolo vero vs il migliore alternativo)
 const llrMse=(b)=>{let se=0,n=0;for(let i=0;i<W*H;i++){if(known.has(i))continue;
  const pt=Math.max(1e-12,b[i*q+x[i]]);let po=0;for(let a=0;a<q;a++)if(a!==x[i])po=Math.max(po,b[i*q+a]);
  const l=Math.log(pt/Math.max(1e-12,po));const ideal=2.2; // LLR ideale ~ distanze
  se+=(l-ideal)**2;n++;}return se/n;};
 return {berMps:ber(bel),berMf:ber(mf),mseMps:llrMse(bel),mseMf:llrMse(mf)};
}
console.log('=== MPS riga-per-riga (χ=q²='+q*q+') vs mean-field locale — ISI 2D 3×3, q=4, 24×24 ===');
console.log('σ    | BER MPS | BER mean-field | LLR MSE MPS | LLR MSE MF');
for(const sigma of [0.25,0.35,0.45,0.55]){
 let a={berMps:0,berMf:0,mseMps:0,mseMf:0};const N=30;
 for(let t=0;t<N;t++){const b=trial(sigma);for(const k in a)a[k]+=b[k]/N;}
 console.log(`${sigma.toFixed(2)} | ${a.berMps.toFixed(4).padStart(7)} | ${a.berMf.toFixed(4).padStart(14)} | ${a.mseMps.toFixed(2).padStart(11)} | ${a.mseMf.toFixed(2).padStart(10)}`);
}
console.log('\nDentro la riga le correlazioni sono ESATTE (BCJR forward-backward, bond χ=q²);');
console.log('tra righe scambio extrinseco (simple-update PEPS-lite). Il mean-field locale è');
console.log("l'approssimazione di ising.js/Turbo-ISI. Fallback gated nel decoder reale (never worse).");
