// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Pilot CAZAC 2D (Zadoff–Chu): ampiezza costante, autocorrelazione periodica = Dirac ideale.
// Uso: stima di posizione sub-pixel dei tile (picco di cross-correlazione netto anche sotto rumore)
// e larghezza della PSF di sfocatura (allargamento del picco). FFT via srFft2d (dim pow2).
function zadoffChu(N,q){ // x[n]=exp(-jπ q n(n+1)/N) N dispari; exp(-jπ q n²/N) N pari. |x|=1, CAZAC.
 const re=new Float64Array(N),im=new Float64Array(N),odd=N&1;
 for(let n=0;n<N;n++){const ph=-Math.PI*q*(odd?n*(n+1):n*n)/N;re[n]=Math.cos(ph);im[n]=Math.sin(ph);}
 return {re,im};
}
function cazacPilot2d(N=64,qx=1,qy=3){ // separabile: P[y][x]=zc_x[x]·zc_y[y] → autocorr 2D = Dirac
 const zx=zadoffChu(N,qx),zy=zadoffChu(N,qy),re=new Float64Array(N*N),im=new Float64Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;re[i]=zx.re[x]*zy.re[y]-zx.im[x]*zy.im[y];im[i]=zx.re[x]*zy.im[y]+zx.im[x]*zy.re[y];}
 return {re,im,N};
}
function cazacFft(re,im,N,inv){srFft2d(re,im,N,N,inv);}
// Autocorrelazione periodica 2D via FFT: |IFT(|F|²)|. Ritorna picco e sidelobe massimo (norm).
function cazacAutocorr(p){
 const N=p.N,re=p.re.slice(),im=p.im.slice();cazacFft(re,im,N,false);
 for(let i=0;i<N*N;i++){const m=re[i]*re[i]+im[i]*im[i];re[i]=m;im[i]=0;}
 cazacFft(re,im,N,true);
 let peak=0,side=0;for(let i=0;i<N*N;i++){const v=Math.abs(re[i])/(N*N);if(i===0)peak=v;else if(v>side)side=v;}
 return {peak,side,ratio:side/Math.max(1e-9,peak)};
}
// Cross-correlazione recv vs ref via FFT → picco (posizione intera) + interpolazione parabolica sub-pixel.
function cazacEstimateShift(ref,recv){
 const N=ref.N,rr=ref.re.slice(),ri=ref.im.slice(),vr=recv.re.slice(),vi=recv.im.slice();
 cazacFft(rr,ri,N,false);cazacFft(vr,vi,N,false);
 const cr=new Float64Array(N*N),ci=new Float64Array(N*N);
 for(let i=0;i<N*N;i++){cr[i]=rr[i]*vr[i]+ri[i]*vi[i];ci[i]=ri[i]*vr[i]-rr[i]*vi[i];} // conj(ref)·recv
 cazacFft(cr,ci,N,true);
 let bi=0,bv=-1;for(let i=0;i<N*N;i++){const m=cr[i]*cr[i]+ci[i]*ci[i];if(m>bv){bv=m;bi=i;}}
 const px=bi%N,py=(bi/N)|0;
 const at=(x,y)=>{x=(x+N)%N;y=(y+N)%N;const i=y*N+x;return Math.sqrt(cr[i]*cr[i]+ci[i]*ci[i]);};
 const par=(c,m,p)=>{const d=c-2*m+p;return Math.abs(d)<1e-9?0:0.5*(c-p)/d;};
 const sx=par(at(px-1,py),at(px,py),at(px+1,py)),sy=par(at(px,py-1),at(px,py),at(px,py+1));
 let dx=px+sx,dy=py+sy;if(dx>N/2)dx-=N;if(dy>N/2)dy-=N;
 return {x:dx,y:dy,peak:Math.sqrt(bv)/(N*N),px,py};
}
// Larghezza PSF: momento secondo del picco di autocorrelazione (allargato dalla sfocatura) → σ stimata.
function cazacPsfSigma(p){
 const N=p.N,re=p.re.slice(),im=p.im.slice();cazacFft(re,im,N,false);
 for(let i=0;i<N*N;i++){const m=re[i]*re[i]+im[i]*im[i];re[i]=m;im[i]=0;}
 cazacFft(re,im,N,true);
 let s=0,sx2=0,sy2=0;const at=(x,y)=>Math.abs(re[((y+N)%N)*N+((x+N)%N)]);
 for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){const v=at(x,y);s+=v;sx2+=v*x*x;sy2+=v*y*y;}
 return Math.sqrt((sx2+sy2)/(2*Math.max(1e-9,s)));
}
