// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph-ULTRA2 #3b — Pilot con repulsione di livello (Random Matrix Theory, Montgomery–Odlyzko).
// La bufala da evitare: "zeri di Riemann nella tabella colori" (nessun guadagno SNR). Il legame
// VERO: gli zeri non banali di ζ(s) seguono la statistica spettrale GUE — repulsione quadratica tra
// livelli vicini + iperuniformità a lungo raggio (S(k)→0 per k→0, zero picchi di Fourier). È il
// campionamento anti-moiré/anti-aliasing più pulito su griglie finite per stimare la risposta 2D
// del canale ottico. Due costruzioni reali:
//  (a) gueSpectrum: β-Hermite tridiagonale di Dumitriu–Edelman (GUE esatto, O(n²)) → autovalori
//      via Jacobi; la statistica di spacing è Wigner surmise β=2 (repulsione quadratica).
//  (b) logGas2d: gas di Coulomb 2D (ensemble di Ginibre = "GUE complesso") via Metropolis
//      deterministico: E = −2Σln|zi−zj| + nΣ|zi|² → punto processo iperuniforme isotropo in 2D.
// LAB benchmark: confronto con phyllotaxis (produzione) e Poisson su min-distance, S(k), MSE stima.

function _gueRng(seed){
 let s=(seed*2654435761)>>>0||1;
 const u=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return ((s>>>0)+0.5)/4294967296;};
 const n=()=>{let a=0,b=0;while(!a)a=u();while(!b)b=u();return Math.sqrt(-2*Math.log(a))*Math.cos(2*Math.PI*b);};
 return {u,n};
}
// Jacobi autovalori per matrice simmetrica densa (n piccolo). Ritorna autovalori ordinati.
function _jacobiEig(A,n){
 const a=A.map(r=>Float64Array.from(r));
 for(let sweep=0;sweep<60;sweep++){
  let off=0;
  for(let p=0;p<n;p++)for(let q=p+1;q<n;q++)off+=a[p][q]*a[p][q];
  if(off<1e-20)break;
  for(let p=0;p<n;p++)for(let q=p+1;q<n;q++){
   if(Math.abs(a[p][q])<1e-14)continue;
   const theta=(a[q][q]-a[p][p])/(2*a[p][q]);
   const t=Math.sign(theta||1)/(Math.abs(theta)+Math.sqrt(theta*theta+1));
   const c=1/Math.sqrt(t*t+1),s=t*c;
   for(let k=0;k<n;k++){
    const akp=a[k][p],akq=a[k][q];
    a[k][p]=c*akp-s*akq;a[k][q]=s*akp+c*akq;
   }
   for(let k=0;k<n;k++){
    const apk=a[p][k],aqq=a[q][k];
    a[p][k]=c*apk-s*aqq;a[q][k]=s*apk+c*aqq;
   }
  }
 }
 const ev=[];for(let i=0;i<n;i++)ev.push(a[i][i]);
 return ev.sort((x,y)=>x-y);
}
// Spettro GUE n×n via Dumitriu–Edelman β=2: diag N(0,1), off-diag sqrt(Gamma(n−1−i,1)).
// Normalizzato in [0,1] sul bordo del semicerchio ±2√n.
function gueSpectrum(n,seed=1){
 const {u,n:norm}=_gueRng(seed);
 const gamma=(k)=>{ // Marsaglia–Tsang, k≥1 (per k<1 usa boost)
  if(k<1){const g=gamma(k+1);return g*Math.pow(u(),1/k);}
  const d=k-1/3,c=1/Math.sqrt(9*d);
  for(;;){
   let x,v;do{x=norm();v=1+c*x;}while(v<=0);
   v=v*v*v;const uu=u();
   if(uu<1-0.0331*x*x*x*x)return d*v;
   if(Math.log(uu)<0.5*x*x+d*(1-v+Math.log(v)))return d*v;
  }
 };
 const A=Array.from({length:n},()=>new Float64Array(n));
 for(let i=0;i<n;i++){
  A[i][i]=norm();
  if(i<n-1){const b=Math.sqrt(gamma(n-1-i));A[i][i+1]=b;A[i+1][i]=b;}
 }
 const ev=_jacobiEig(A,n),R=2*Math.sqrt(n);
 return ev.map(v=>Math.min(1,Math.max(0,(v+R)/(2*R))));
}
// Gas di Coulomb 2D (Ginibre): Metropolis su disco unitario, deterministico.
// Ritorna n punti {x,y} in [−1,1]² (dentro il disco), iperuniformi e con repulsione log.
function logGas2d(n,seed=1,sweeps=220){
 const {u,n:norm}=_gueRng(seed);
 const pts=[];
 while(pts.length<n){const x=2*u()-1,y=2*u()-1;if(x*x+y*y<=1)pts.push({x,y});}
 const delta=0.12;
 const dE=(i,nx,ny)=>{
  const p=pts[i];let e=n*(nx*nx+ny*ny-p.x*p.x-p.y*p.y);
  for(let j=0;j<n;j++){
   if(j===i)continue;
   const q=pts[j];
   const d2n=(nx-q.x)**2+(ny-q.y)**2,d2o=(p.x-q.x)**2+(p.y-q.y)**2;
   e-=Math.log(Math.max(1e-12,d2n)/Math.max(1e-12,d2o)); // β=2: −Σ_{j} ln(d²new/d²old)
  }
  return e;
 };
 for(let sw=0;sw<sweeps;sw++){
  for(let i=0;i<n;i++){
   const p=pts[i];
   const nx=p.x+delta*norm(),ny=p.y+delta*norm();
   if(nx*nx+ny*ny>1)continue;
   const e=dE(i,nx,ny);
   if(e<=0||u()<Math.exp(-e)){p.x=nx;p.y=ny;}
  }
 }
 return pts;
}
// Fattore di struttura S(k) = (1/n)|Σ exp(i k·r)|², mediato su direzioni. k in unità 1/R.
function structureFactor(pts,kVals,nDir=24){
 const n=pts.length,out=[];
 for(const k of kVals){
  let acc=0;
  for(let d=0;d<nDir;d++){
   const th=d*Math.PI/nDir; // direzioni su mezzo cerchio (S è pari)
   const kx=k*Math.cos(th),ky=k*Math.sin(th);
   let re=0,im=0;
   for(const p of pts){const a=kx*p.x+ky*p.y;re+=Math.cos(a);im+=Math.sin(a);}
   acc+=(re*re+im*im)/n;
  }
  out.push(acc/nDir);
 }
 return out;
}
// Pilot positions per tile W×H: log-gas mappato sul rettangolo (ellisse inscritta → stretch),
// con rejection a distanza minima 2 moduli e bordo 2. Deterministico.
function guePilotPositions(count,W,H,seed=1,mode='loggas'){
 let pts;
 if(mode==='gue1d'){
  const sx=gueSpectrum(count,seed),sy=gueSpectrum(count,seed*3+11);
  pts=sx.map((x,i)=>({x:2*x-1,y:2*sy[i]-1}));
 }else if(mode==='poisson'){
  let st=(seed*2654435761)>>>0||1;const rnd=()=>{st^=st<<13;st^=st>>>17;st^=st<<5;return(st>>>0)/4294967296;};
  pts=[];for(let i=0;i<count;i++)pts.push({x:2*rnd()-1,y:2*rnd()-1});
 }else{
  pts=logGas2d(count,seed);
 }
 const out=[],minD2=4;
 for(const p of pts){
  const u=Math.round((p.x*0.5+0.5)*(W-5))+2,v=Math.round((p.y*0.5+0.5)*(H-5))+2;
  if(u<2||v<2||u>=W-2||v>=H-2)continue;
  let ok=true;
  for(const q of out){if((q.u-u)**2+(q.v-v)**2<minD2){ok=false;break;}}
  if(ok)out.push({u,v});
 }
 return out;
}
// Phyllotaxis (produzione): golden angle, low-discrepancy deterministico.
function phylloPilotPositions(count,W,H){
 const out=[],ga=Math.PI*(3-Math.sqrt(5));
 const R=Math.min(W,H)*0.5-2,cx=W*0.5,cy=H*0.5;
 for(let i=0;i<count;i++){
  const r=R*Math.sqrt((i+0.5)/count),th=i*ga;
  out.push({u:Math.round(cx+r*Math.cos(th)),v:Math.round(cy+r*Math.sin(th))});
 }
 return out.filter(p=>p.u>=2&&p.v>=2&&p.u<W-2&&p.v<H-2);
}
