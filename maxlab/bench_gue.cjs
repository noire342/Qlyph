// Qlyph-ULTRA2 #3b — piazzamento piloti: log-gas (GUE β=2) vs filotassi vs Poisson.
// Metriche: distanza minima normalizzata, S(k) a piccoli k (iperuniformità), MSE di stima
// del canale (campo liscio + moiré periodico) interpolato dai piloti (RBF gaussiana).
const {loadStack}=require('./load.cjs');const U=loadStack();
function rng2(s){let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
const r=rng2(31337);
const W=46,H=46,n=136;
function minDist(pts){let m=Infinity;for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){const d=Math.hypot(pts[i].x-pts[j].x,pts[i].y-pts[j].y);if(d<m)m=d;}return m/Math.sqrt(W*H/n);}
function field(x,y,moiré){
 // illuminazione liscia + componente moiré quasi-Nyquist
 return 0.6*Math.sin(2*Math.PI*(0.7*x/W+0.4*y/H))+0.3*Math.cos(2*Math.PI*(1.3*x/W-0.9*y/H))
  +(moiré?0.35*Math.sin(2*Math.PI*(11.3*x/W+7.7*y/H)):0);
}
function estMSE(pts,moiré){
 // RBF gaussiana, banda = 1.6× spaziatura media
 const bw=1.6*Math.sqrt(W*H/n);
 const samp=pts.map(p=>field(p.x,p.y,moiré));
 let se=0,cnt=0;
 for(let y=2;y<H-2;y+=2)for(let x=2;x<W-2;x+=2){
  let num=0,den=0;
  for(let i=0;i<pts.length;i++){const d2=(x-pts[i].x)**2+(y-pts[i].y)**2;const w=Math.exp(-d2/(2*bw*bw));num+=w*samp[i];den+=w;}
  const est=den>1e-9?num/den:0;
  se+=(est-field(x,y,moiré))**2;cnt++;
 }
 return se/cnt;
}
console.log('=== Piazzamento piloti anti-moiré: log-gas GUE(β=2) vs filotassi vs Poisson ===');
console.log('design      | d_min norm | S(0.5) | S(1.5) | max S(k) k∈[2,5.5] | MSE liscio | MSE moiré');
for(const mode of ['phyllo','loggas','poisson']){
 let dm=0,sf=[0,0],pk=0,m0=0,m1=0;const T=12;
 for(let t=0;t<T;t++){
  const raw=mode==='phyllo'?U.phylloPilotPositions(n,W,H):U.guePilotPositions(n,W,H,100+t,mode);
  const pts=raw.map((p,i)=>({x:p.u+0.3*Math.sin(i*12.9898),y:p.v+0.3*Math.cos(i*78.233)})); // jitter sub-pixel: evita l'aliasing di k≈2π con la griglia intera
  dm+=minDist(pts)/T;
  const sk=U.structureFactor(pts,[0.5,1.5]);sf[0]+=sk[0]/T;sf[1]+=sk[1]/T;
  const ks=[];for(let k=2;k<=5.5;k+=0.1)ks.push(k);
  pk+=Math.max(...U.structureFactor(pts,ks))/T;
  m0+=estMSE(pts,false)/T;
  m1+=estMSE(pts,true)/T;
 }
 console.log(`${mode.padEnd(11)} | ${dm.toFixed(3).padStart(10)} | ${sf[0].toFixed(3).padStart(6)} | ${sf[1].toFixed(3).padStart(6)} | ${pk.toFixed(3).padStart(16)} | ${m0.toFixed(4).padStart(10)} | ${m1.toFixed(4).padStart(9)}`);
}
console.log('\nmax S(k)≈1 → nessuno picco di Bragg = nessun aliasing periodico (anti-moiré).');
console.log('Repulsione quadratica dei livelli (β=2) + iperuniformità a lunga distanza →');
console.log('campionaggio 2D senza aliasing periodico. NON sono gli zeri di Riemann nelle');
console.log('tabelle colori (quella affermazione è falsa): è statistica spettrale GUE.');
