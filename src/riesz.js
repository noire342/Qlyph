// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Trasformata di Riesz 2D + segnale monogenico (Felsberg–Sommer). La fase locale è invariante a
// ombreggiatura moltiplicativa lenta (illuminazione diagonale): l'ampiezza scala, la fase no.
// Uso: feature strutturali dei tile robuste ai gradienti di luce → calibrazione più stabile.
function rieszPow2(n){let p=1;while(p<n)p<<=1;return p;}
function riesz2d(f,W,H){ // f: Float64Array W*H → {rx,ry} (Float64Array W*H)
 const nW=rieszPow2(W),nH=rieszPow2(H),re=new Float64Array(nW*nH),im=new Float64Array(nW*nH);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)re[y*nW+x]=f[y*W+x];
 srFft2d(re,im,nW,nH,false);
 const xr=new Float64Array(nW*nH),xi=new Float64Array(nW*nH),yr=new Float64Array(nW*nH),yi=new Float64Array(nW*nH);
 for(let ky=0;ky<nH;ky++)for(let kx=0;kx<nW;kx++){
  const fx=kx<nW/2?kx:kx-nW, fy=ky<nH/2?ky:ky-nH, r=Math.hypot(fx,fy),i=ky*nW+kx;
  if(r<1e-9)continue;
  const a=re[i],b=im[i]; // moltiplica F per -j·(fx/r) e -j·(fy/r): -j(a+jb)=(b,-a)
  xr[i]=b*fx/r;xi[i]=-a*fx/r;yr[i]=b*fy/r;yi[i]=-a*fy/r;
 }
 srFft2d(xr,xi,nW,nH,true);srFft2d(yr,yi,nW,nH,true);
 const rx=new Float64Array(W*H),ry=new Float64Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){rx[y*W+x]=xr[y*nW+x];ry[y*W+x]=yr[y*nW+x];}
 return {rx,ry};
}
function monogenic(f,W,H){
 const {rx,ry}=riesz2d(f,W,H),amp=new Float64Array(W*H),phase=new Float64Array(W*H),orient=new Float64Array(W*H);
 for(let i=0;i<W*H;i++){const q=Math.hypot(rx[i],ry[i]);amp[i]=Math.hypot(f[i],q);phase[i]=Math.atan2(q,f[i]);orient[i]=Math.atan2(ry[i],rx[i]);}
 return {amp,phase,orient,rx,ry};
}
// Invarianza di fase sotto ombreggiatura moltiplicativa: confronta fase/ampiezza di f e s·f.
function rieszIlluminationInvariance(f,W,H,shade){
 const a=monogenic(f,W,H),g=new Float64Array(W*H);
 for(let i=0;i<W*H;i++)g[i]=f[i]*shade[i];
 const b=monogenic(g,W,H);
 let dPhase=0,dAmp=0,n=0,ampMean=0;
 const wrap=x=>{while(x>Math.PI)x-=2*Math.PI;while(x<-Math.PI)x+=2*Math.PI;return x;};
 for(let i=0;i<W*H;i++){if(a.amp[i]<1e-3)continue;dPhase+=Math.abs(wrap(b.phase[i]-a.phase[i]));dAmp+=Math.abs(b.amp[i]-a.amp[i]);ampMean+=a.amp[i];n++;}
 return {meanPhaseShift:dPhase/Math.max(1,n),meanAmpShift:dAmp/Math.max(1,n),relAmpShift:(dAmp/Math.max(1,n))/Math.max(1e-9,ampMean/Math.max(1,n)),pixels:n};
}
