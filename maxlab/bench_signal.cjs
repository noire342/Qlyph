// Costas (anti-moiré) + CAZAC/Zadoff-Chu (posizione sub-pixel + PSF) + Riesz monogenico (fase vs luce).
const {loadStack}=require('./load.cjs');const U=loadStack();
function rng(s){let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
const r=rng(99);function gauss(){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
console.log('=== 1) COSTAS Welch p=47 (pattern pilot anti-moiré) ===');
const ci=U.COSTAS_INFO;
console.log(`g=${ci.g} radice primitiva mod ${ci.p}: ${ci.primitive}; size ${ci.size} (=TILE_PITCH ${ci.tilePitch})`);
console.log(`spostamenti distinti ${ci.verify.distinct}/${ci.verify.total} (dup ${ci.verify.duplicates}) → isCostas=${ci.verify.isCostas}`);
console.log(`sidelobe autocorr aperiodica = ${ci.sidelobe} (≤1 = thumbtack ideale, nessuna ambiguità di posizione)`);

console.log('\n=== 2) CAZAC / Zadoff–Chu 2D (N=64) ===');
const N=64,pilot=U.cazacPilot2d(N,1,3);
const ac=U.cazacAutocorr(pilot);
console.log(`autocorr periodica: picco ${ac.peak.toFixed(3)}, sidelobe ${ac.side.toExponential(2)} → Dirac (ratio ${ac.ratio.toExponential(2)})`);
function shiftCyclic(p,sx,sy){const re=new Float64Array(N*N),im=new Float64Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=((y+sy)%N)*N+((x+sx)%N),j=y*N+x;re[j]=p.re[i];im[j]=p.im[i];}return {re,im,N};}
function addNoise(p,s){const re=p.re.slice(),im=p.im.slice();for(let i=0;i<N*N;i++){re[i]+=gauss()*s;im[i]+=gauss()*s;}return {re,im,N};}
console.log('posizione nota → stimata (shift ciclico + rumore σ):');
for(const [sx,sy,noise] of [[7,11,0],[7,11,0.3],[13,5,0.5],[20,30,0.8]]){
 const recv=addNoise(shiftCyclic(pilot,sx,sy),noise);const e=U.cazacEstimateShift(pilot,recv);
 console.log(`  vero(${sx},${sy}) σ${noise} → stim(${e.x.toFixed(2)},${e.y.toFixed(2)}) err=${Math.hypot(e.x-sx,e.y-sy).toFixed(3)} px`);
}
// PSF: sfocatura gaussiana allarga il picco → σ stimata dal momento secondo.
function blurP(p,sig){const re=new Float64Array(N*N),im=new Float64Array(N*N);const rad=Math.ceil(sig*3),k=[];let ks=0;for(let d=-rad;d<=rad;d++){const w=Math.exp(-d*d/(2*sig*sig));k.push(w);ks+=w;}for(let i=0;i<k.length;i++)k[i]/=ks;
 const tmpR=new Float64Array(N*N),tmpI=new Float64Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let ar=0,ai=0;for(let d=-rad;d<=rad;d++){const i=y*N+((x+d+N)%N);ar+=p.re[i]*k[d+rad];ai+=p.im[i]*k[d+rad];}tmpR[y*N+x]=ar;tmpI[y*N+x]=ai;}
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let ar=0,ai=0;for(let d=-rad;d<=rad;d++){const i=((y+d+N)%N)*N+x;ar+=tmpR[i]*k[d+rad];ai+=tmpI[i]*k[d+rad];}re[y*N+x]=ar;im[y*N+x]=ai;}
 return {re,im,N};}
console.log('larghezza PSF (σ sfocatura vera → σ stimata dal picco):');
for(const sig of [0,0.8,1.5,2.5]){const est=U.cazacPsfSigma(sig===0?pilot:blurP(pilot,sig));console.log(`  σvera ${sig.toFixed(1)} → σstima ${est.toFixed(2)}`);}

console.log('\n=== 3) RIESZ monogenico: fase invariante all\'illuminazione ===');
const W=64,H=64,f=new Float64Array(W*H),shade=new Float64Array(W*H);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 f[y*W+x]=Math.sin(2*Math.PI*x/9)+0.6*Math.sin(2*Math.PI*y/13)+0.4*((x*y)%7)/7; // texture strutturata
 shade[y*W+x]=0.4+1.2*(x+y)/(W+H); // ombreggiatura diagonale moltiplicativa [0.4..1.6]
}
const inv=U.rieszIlluminationInvariance(f,W,H,shade);
console.log(`shift medio di FASE sotto ombra: ${inv.meanPhaseShift.toFixed(4)} rad (invariante)`);
console.log(`shift medio di AMPIEZZA: ${inv.meanAmpShift.toFixed(3)} (rel ${(inv.relAmpShift*100).toFixed(1)}% — scala con la luce)`);
console.log(`→ la fase monogenica è ~${(inv.relAmpShift/Math.max(1e-6,inv.meanPhaseShift)).toFixed(0)}× più stabile dell'ampiezza ai gradienti di luce.`);
console.log('   feature strutturali dei tile robuste a illuminazione non uniforme → calibrazione più stabile.');
