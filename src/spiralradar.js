// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph-ULTRA #1 — Spiral Radar 360°: one-shot motion-blur vector + 3D cylinder unwarp.
// The continuous Golden Spiral sweeps every edge orientation 0..360°, so the directional
// sharpness profile directly reveals the motion-blur direction & length (no blind shift search),
// and the deviation of the photographed spiral from r = r0·φ^(2θ/π) yields the cylinder curvature
// for free. Both cost 0 extra modules: they read the pilots/spiral already present.
//
//   radarMotionBlur(Y,W,H)        -> {angle,len,aniso,conf}  (blur vector in pixels)
//   motionDeconvolve(plane,W,H,len,angle,nsr) -> Float32Array (targeted Wiener deconvolution)
//   deconvolveRgb(rgba,W,H,len,angle,nsr)     -> Uint8ClampedArray
//   spiralCurvatureFit(pts,geom)  -> {R,axis,cx,cy,resid}    (cylinder from spiral deviation)
//   cylinderUnwarp(rgba,W,H,fit)  -> unwrapped RGBA
//   radarEnhanceBoard(rgba,W,H,board,nodes) -> {rgba,blur,curve} (integrated helper)

// ---- 2D FFT (row/col radix-2), padded to power of two ----
function srFft2d(re,im,nW,nH,inverse){
 const tr=new Float64Array(nW),ti=new Float64Array(nW);
 for(let y=0;y<nH;y++){for(let x=0;x<nW;x++){tr[x]=re[y*nW+x];ti[x]=im[y*nW+x];}fftRadix2(tr,ti,nW,inverse);for(let x=0;x<nW;x++){re[y*nW+x]=tr[x];im[y*nW+x]=ti[x];}}
 const cr=new Float64Array(nH),ci=new Float64Array(nH);
 for(let x=0;x<nW;x++){for(let y=0;y<nH;y++){cr[y]=re[y*nW+x];ci[y]=im[y*nW+x];}fftRadix2(cr,ci,nH,inverse);for(let y=0;y<nH;y++){re[y*nW+x]=cr[y];im[y*nW+x]=ci[y];}}
}

// ---- Motion-blur vector from directional gradient anisotropy (the 360° radar) ----
// Motion blur attenuates gradients ALONG the blur direction -> structure-tensor minor
// eigenvector = blur direction. Length from the 20-80% ramp width of edges whose normal
// is parallel to the blur (a step becomes a ramp of length L under a box motion PSF).
function radarMotionBlur(Y,W,H,opts={}){
 // Downsample large frames to <=640px for fast embedded-grade structure tensor (~5ms vs 80ms)
 const maxDim=opts.maxDim||640;
 let yBuf=Y, w=W, h=H, scaleDs=1;
 if(Math.max(W,H)>maxDim){
  scaleDs=Math.max(2,Math.floor(Math.max(W,H)/maxDim));
  w=Math.floor(W/scaleDs);h=Math.floor(H/scaleDs);
  yBuf=new Float32Array(w*h);
  const half=scaleDs>>1;
  for(let yy=0;yy<h;yy++){const sy=(yy*scaleDs+half)*W, dy=yy*w;for(let xx=0;xx<w;xx++)yBuf[dy+xx]=Y[sy+xx*scaleDs+half];}
 }
 const n=w*h;
 const gx=new Float32Array(n),gy=new Float32Array(n),gm=new Float32Array(n);
 let Jxx=0,Jyy=0,Jxy=0,gmax=0;
 const rose=new Float32Array(36);
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const i=y*w+x;
  const sx=(yBuf[i-w+1]+2*yBuf[i+1]+yBuf[i+w+1])-(yBuf[i-w-1]+2*yBuf[i-1]+yBuf[i+w-1]);
  const sy=(yBuf[i+w-1]+2*yBuf[i+w]+yBuf[i+w+1])-(yBuf[i-w-1]+2*yBuf[i-w]+yBuf[i-w+1]);
  gx[i]=sx;gy[i]=sy;const m=Math.hypot(sx,sy);gm[i]=m;if(m>gmax)gmax=m;
 }
 const thr=Math.max(8,gmax*(opts.edgeFrac||0.18));
 let cnt=0;
 for(let i=0;i<n;i++)if(gm[i]>thr){
  Jxx+=gx[i]*gx[i];Jyy+=gy[i]*gy[i];Jxy+=gx[i]*gy[i];cnt++;
  let ang=Math.atan2(gy[i],gx[i]);if(ang<0)ang+=Math.PI*2;
  const b=Math.min(35,Math.floor(ang/(Math.PI*2)*36));
  rose[b]+=gm[i];
 }
 if(cnt<32)return {angle:0,len:0,aniso:0,conf:0,rose};
 let rMax=1e-6;for(let b=0;b<36;b++)if(rose[b]>rMax)rMax=rose[b];
 for(let b=0;b<36;b++)rose[b]/=rMax;
 Jxx/=cnt;Jyy/=cnt;Jxy/=cnt;
 const tr=(Jxx+Jyy)*0.5, det=Math.sqrt(((Jxx-Jyy)*0.5)**2+Jxy*Jxy);
 const lmax=tr+det,lmin=Math.max(1e-6,tr-det);
 // major eigenvector (dominant gradient) angle:
 const majAng=0.5*Math.atan2(2*Jxy,Jxx-Jyy);
 const blurAng=majAng+Math.PI/2; // minor eigenvector = blur direction
 const aniso=1-lmin/Math.max(1e-6,lmax); // 0 isotropic .. 1 fully blurred along one axis
 // normalize angle to [0,π)
 let angle=((blurAng%Math.PI)+Math.PI)%Math.PI;
 // ---- length via differential edge ramp width (cancels nominal line width) ----
 const samp=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y);if(ix<0||iy<0||ix>=w-1||iy>=h-1)return null;const fx=x-ix,fy=y-iy,i=iy*w+ix;return (yBuf[i]*(1-fx)+yBuf[i+1]*fx)*(1-fy)+(yBuf[i+w]*(1-fx)+yBuf[i+w+1]*fx)*fy;};
 const reach=Math.max(5,Math.ceil((opts.maxLen||14)/scaleDs));
 const stride=Math.max(1,Math.floor(Math.sqrt(n/12000)));
 const rampWidth=(x,y,cs,sn)=>{
  const prof=[];
  for(let t=-reach;t<=reach;t++){const v=samp(x+t*cs,y+t*sn);if(v===null)return null;prof.push(v);}
  let lo=Infinity,hi=-Infinity;for(const v of prof){if(v<lo)lo=v;if(v>hi)hi=v;}
  const span=hi-lo;if(span<20)return null;
  const t20=lo+span*0.2,t80=lo+span*0.8;
  let p20=null,p80=null;const rising=prof[prof.length-1]>=prof[0];
  if(rising){for(let k=0;k<prof.length;k++){if(p20===null&&prof[k]>=t20)p20=k;if(p80===null&&prof[k]>=t80){p80=k;break;}}}
  else{for(let k=0;k<prof.length;k++){if(p20===null&&prof[k]<=t20)p20=k;if(p80===null&&prof[k]<=t80){p80=k;break;}}}
  if(p20===null||p80===null||p80<=p20)return null;
  return (p80-p20)*scaleDs;
 };
 const angDiff=(a,b)=>{let d=Math.abs(((a-b)%Math.PI+Math.PI)%Math.PI);return d>Math.PI/2?Math.PI-d:d;};
 const wPar=[],wPerp=[];
 const cs=Math.cos(angle),sn=Math.sin(angle),cp=Math.cos(angle+Math.PI/2),sp=Math.sin(angle+Math.PI/2);
 for(let y=2;y<h-2;y+=stride)for(let x=2;x<w-2;x+=stride){
  const i=y*w+x;if(gm[i]<thr)continue;
  const gdir=Math.atan2(gy[i],gx[i]);
  const dPar=angDiff(gdir,angle);       // normal ∥ blur
  const dPerp=angDiff(gdir,angle+Math.PI/2); // normal ⊥ blur
  if(dPar<0.50){const wv=rampWidth(x,y,cs,sn);if(wv!==null)wPar.push(wv);}
  else if(dPerp<0.50){const wv=rampWidth(x,y,cp,sp);if(wv!==null)wPerp.push(wv);}
 }
 const med=a=>{a.sort((x,y)=>x-y);return a[a.length>>1];};
 let len=0;
 if(wPar.length>=3&&wPerp.length>=3){
  len=Math.max(0,(med(wPar)-med(wPerp))/0.6);
 }else if(wPar.length>=3){
  len=Math.max(0,med(wPar)/0.6-1);
 }
 const conf=Math.min(1,aniso*2.2)*Math.min(1,(wPar.length+wPerp.length)/60);
 return {angle,len,aniso,conf,samples:wPar.length+wPerp.length,rose};
}

// ---- Targeted Wiener deconvolution with the estimated linear-motion PSF ----
function motionPsf(len,angle,nW,nH){
 // line kernel of length `len` px at `angle`, centered in an nW×nH grid (wrap-safe via fftshift)
 const psf=new Float64Array(nW*nH);
 const L=Math.max(1,len);const cs=Math.cos(angle),sn=Math.sin(angle);
 const steps=Math.max(2,Math.ceil(L*2));let sum=0;
 const cx=nW>>1,cy=nH>>1;
 for(let k=0;k<=steps;k++){
  const t=(k/steps-0.5)*L;
  const x=Math.round(cx+t*cs),y=Math.round(cy+t*sn);
  if(x>=0&&y>=0&&x<nW&&y<nH){psf[y*nW+x]+=1;sum++;}
 }
 if(sum>0)for(let i=0;i<psf.length;i++)psf[i]/=sum;
 return psf;
}
function motionDeconvolve(plane,W,H,len,angle,nsr=0.02){
 if(len<0.8)return Float32Array.from(plane);
 const nW=nextPow2(W),nH=nextPow2(H),size=nW*nH;
 const gr=new Float64Array(size),gi=new Float64Array(size);
 let mean=0;for(let i=0;i<W*H;i++)mean+=plane[i];mean/=(W*H);
 // edge-replicate padding (avoids periodic-wrap ringing that corrupts tile sampling)
 for(let y=0;y<nH;y++){const sy=Math.min(H-1,y);for(let x=0;x<nW;x++){const sx=Math.min(W-1,x);gr[y*nW+x]=plane[sy*W+sx]-mean;}}
 const psf=motionPsf(len,angle,nW,nH);
 const pr=new Float64Array(size),pi=new Float64Array(size);
 for(let i=0;i<size;i++)pr[i]=psf[i];
 srFft2d(gr,gi,nW,nH,false);srFft2d(pr,pi,nW,nH,false);
 const or=new Float64Array(size),oi=new Float64Array(size);
 for(let i=0;i<size;i++){
  const hr=pr[i],hi=pi[i],h2=hr*hr+hi*hi;
  const denom=h2+nsr;
  // Wiener: conj(H)/( |H|^2 + NSR ) * G
  const wr=hr/denom,wi=-hi/denom;
  or[i]=wr*gr[i]-wi*gi[i];oi[i]=wr*gi[i]+wi*gr[i];
 }
 srFft2d(or,oi,nW,nH,true);
 const out=new Float32Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)out[y*W+x]=or[y*nW+x]+mean;
 return out;
}
function deconvolveRgb(rgba,W,H,len,angle,nsr=0.01){
 if(len<0.8)return rgba;
 const n=W*H;const ch=[new Float32Array(n),new Float32Array(n),new Float32Array(n)];
 for(let i=0;i<n;i++){ch[0][i]=rgba[i*4];ch[1][i]=rgba[i*4+1];ch[2][i]=rgba[i*4+2];}
 const d=[motionDeconvolve(ch[0],W,H,len,angle,nsr),motionDeconvolve(ch[1],W,H,len,angle,nsr),motionDeconvolve(ch[2],W,H,len,angle,nsr)];
 const out=new Uint8ClampedArray(n*4);
 for(let i=0;i<n;i++){out[i*4]=d[0][i];out[i*4+1]=d[1][i];out[i*4+2]=d[2][i];out[i*4+3]=255;}
 return out;
}

// ---- Cylinder curvature from spiral deviation ----
// pts: observed spiral ridge points [{x,y}] in rectified board px. geom: {eyeX,eyeY,r0,slope}
// Ideal flat spiral: ln r = ln r0 + slope*θ. On a cylinder (axis angle `axis`, radius R px,
// centre cx,cy) the horizontal coordinate is compressed: x_img = cx + R·sin((x_flat-cx)/R).
// We fit R (and refine centre) by minimising radial log-law residual after unwarping.
function spiralCurvatureFit(pts,geom,opts={}){
 const {eyeX,eyeY,r0}=geom;const slope=2*Math.log(PHI)/Math.PI;
 if(pts.length<24)return {R:Infinity,axis:0,cx:eyeX,cy:eyeY,resid:0,flat:true};
 const residFor=(R,cx,cy)=>{
  let s=0,n=0;
  for(const p of pts){
   // unwarp x: surface coord = cx + R*asin((x-cx)/R)
   const u=(p.x-cx)/R;
   if(Math.abs(u)>=0.98)return 1e9;
   const xf=cx+R*Math.asin(u);
   const dx=xf-eyeX,dy=p.y-eyeY;
   const r=Math.hypot(dx,dy);if(r<1.5)continue;
   const alpha=Math.atan2(dy,dx);
   // raster spiral: cx=eyeX-r·cos(th+0.5) -> point angle alpha=th+0.5+π, r=r0·e^(slope·th)
   const th=alpha-0.5-Math.PI;
   const predLn=Math.log(r0)+slope*th;
   let d=Math.log(r)-predLn;
   const turn=2*Math.PI*slope;
   d-=turn*Math.round(d/turn);
   s+=d*d;n++;
  }
  return n?s/n:1e9;
 };
 const flatRes=residFor(1e9,eyeX,eyeY);
 let best={R:1e9,cx:eyeX,cy:eyeY,resid:flatRes};
 const base=Math.max(geom.dw||200,geom.dh||200);
 for(const Rfac of [0.55,0.7,0.9,1.2,1.6,2.2,3.2,5]){
  const R=base*Rfac;
  for(const dcx of [-0.06,0,0.06]){
   const cx=eyeX+dcx*base;
   const r=residFor(R,cx,eyeY);
   if(r<best.resid)best={R,cx,cy:eyeY,resid:r};
  }
 }
 // refine R around best
 if(best.R<1e8){
  for(let it=0;it<3;it++){
   const step=best.R*0.12;
   for(const R of [best.R-step,best.R,best.R+step]){
    if(R<base*0.3)continue;
    const r=residFor(R,best.cx,best.cy);
    if(r<best.resid)best={R,cx:best.cx,cy:best.cy,resid:r};
   }
  }
 }
 const improved=(flatRes-best.resid)/Math.max(1e-9,flatRes);
 return {R:best.R,axis:0,cx:best.cx,cy:best.cy,resid:best.resid,flatRes,improved,flat:improved<0.12};
}
// Robust curvature fit from board aspect compression (vertical cylinder compresses width only):
//   (obsW/obsH)/(flatW/flatH) = sin(k)/k,  k = flatW/(2R)  -> solve by bisection.
function fitCylinderFromAspect(obsW,obsH,flatW,flatH,cx,cy){
 const ratio=(obsW/obsH)/(flatW/flatH);
 if(ratio>=0.995||ratio<=0.05)return {R:Infinity,cx,cy,flat:true,ratio};
 let lo=1e-4,hi=Math.PI/2-1e-4; // sinc(k)=sin(k)/k decreasing on (0,π/2)
 for(let it=0;it<60;it++){const mid=(lo+hi)/2;const s=Math.sin(mid)/mid;if(s>ratio)lo=mid;else hi=mid;}
 const k=(lo+hi)/2;const R=flatW/(2*k);
 return {R,cx,cy,flat:false,ratio,k};
}
// Unwarp a cylindrical capture back to a flat board (inverse of x_img=cx+R sin((x_flat-cx)/R)).
function cylinderUnwarp(rgba,W,H,fit){
 if(!fit||fit.flat||!isFinite(fit.R)||fit.R>1e8)return rgba;
 const {R,cx,cy}=fit;const out=new Uint8ClampedArray(W*H*4);
 const samp=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y);if(ix<0||iy<0||ix>=W-1||iy>=H-1)return null;const fx=x-ix,fy=y-iy,i=(iy*W+ix)*4;const o=[0,0,0];for(let c=0;c<3;c++)o[c]=(rgba[i+c]*(1-fx)+rgba[i+4+c]*fx)*(1-fy)+(rgba[i+W*4+c]*(1-fx)+rgba[i+W*4+4+c]*fx)*fy;return o;};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  // flat coord xf -> image x = cx + R sin((xf-cx)/R); we iterate over flat output grid
  const u=(x-cx)/R;
  let sx;
  if(Math.abs(u)<0.999)sx=cx+R*Math.sin(u);else sx=x;
  const o=samp(sx,y);const di=(y*W+x)*4;
  if(o){out[di]=o[0];out[di+1]=o[1];out[di+2]=o[2];}else{out[di]=rgba[di];out[di+1]=rgba[di+1];out[di+2]=rgba[di+2];}
  out[di+3]=255;
 }
 return out;
}

// Extract spiral ridge points from a rectified board luma near the ideal spiral path.
function srSpiralPoints(Y,W,H,geom,scale){
 const {eyeX,eyeY,r0}=geom;const slope=2*Math.log(PHI)/Math.PI;
 const pts=[];const maxR=Math.hypot(W,H)*0.5;
 const off=Math.max(3,Math.round((scale||Math.min(W,H)/40)*0.75));
 for(let th=0;th<6*Math.PI;th+=0.04){
  const r=r0*Math.exp(slope*th);if(r>maxR)break;
  for(const sgn of [1,-1]){
   const x=eyeX+sgn*r*Math.cos(th+0.5),y=eyeY+sgn*r*Math.sin(th+0.5);
   const ix=Math.round(x),iy=Math.round(y);
   if(ix<off||iy<off||ix>=W-off||iy>=H-off)continue;
   const c=Y[iy*W+ix];
   const nb=(Y[iy*W+ix-off]+Y[iy*W+ix+off]+Y[(iy-off)*W+ix]+Y[(iy+off)*W+ix])*0.25;
   if(c-nb>8)pts.push({x,y});
  }
 }
 return pts;
}

// Pipeline wrapper: run the normal scan first; only if incomplete, apply the radar
// (motion deconv + cylinder unwarp) and re-scan. Zero regression on clean reads.
async function scanPixelsRadar(img,collector,progress=()=>{},opts={}){
 const res=opts._radarPass?{found:0}:await scanPixels(img,collector,progress,{...opts,_radarPass:true});
 if(collector.k&&collector.have===collector.k)return res;
 const W=img.width,H=img.height,rgba=img.data,n=W*H;
 const Y=new Float32Array(n);for(let i=0;i<n;i++)Y[i]=0.299*rgba[i*4]+0.587*rgba[i*4+1]+0.114*rgba[i*4+2];
 const blur=radarMotionBlur(Y,W,H,{maxLen:Math.max(8,Math.min(W,H)/24)});
 let work=rgba,changed=false,curve=null;
 const LS=typeof QLYPH_LAST_SCAN!=='undefined'?QLYPH_LAST_SCAN:null;
 if(LS&&LS.board&&LS.nodes){
  try{
   const nd=LS.nodes,rows=nd.length-1,cols=nd[0].length-1;
   const obsW=Math.hypot(nd[0][cols].x-nd[0][0].x,nd[0][cols].y-nd[0][0].y);
   const obsH=Math.hypot(nd[rows][0].x-nd[0][0].x,nd[rows][0].y-nd[0][0].y);
   const cx=(nd[0][0].x+nd[0][cols].x+nd[rows][0].x+nd[rows][cols].x)/4;
   const cy=(nd[0][0].y+nd[0][cols].y+nd[rows][0].y+nd[rows][cols].y)/4;
   // Inner anchor mesh spans cols*TILE_PITCH x rows*TILE_PITCH (excludes outer 2*BOARD_BORDER frame).
   const fit=fitCylinderFromAspect(obsW,obsH,cols*TILE_PITCH,rows*TILE_PITCH,cx,cy);
   if(!fit.flat&&fit.ratio<0.97){work=cylinderUnwarp(work,W,H,fit);curve=fit;changed=true;}
  }catch(e){}
 }else if(typeof detectFrameQuads==='function'){
  // Severe cylinder curvature where flat board decode found 0 boards: estimate dark frame box and try unwarp!
  try{
   const Yu8=new Uint8Array(n);for(let i=0;i<n;i++)Yu8[i]=Math.max(0,Math.min(255,Math.round(Y[i])));
   const qList=detectFrameQuads(Yu8,buildIntegral(Yu8,W,H),W,H);
   if(qList.length){
    const q=qList[0].ord;
    const obsW=0.5*(Math.hypot(q[1].x-q[0].x,q[1].y-q[0].y)+Math.hypot(q[2].x-q[3].x,q[2].y-q[3].y));
    const obsH=0.5*(Math.hypot(q[3].x-q[0].x,q[3].y-q[0].y)+Math.hypot(q[2].x-q[1].x,q[2].y-q[1].y));
    const cx=(q[0].x+q[1].x+q[2].x+q[3].x)*0.25, cy=(q[0].y+q[1].y+q[2].y+q[3].y)*0.25;
    const giList=opts.gridIdx!=null?[opts.gridIdx]:MACRO_GRIDS.map((_,i)=>i);
    // Rank speculative cylinder grids by closest plausible compression ratio (~0.70..0.95) and test at most 2!
    const cands=[];
    for(const gi of giList){
     const g=lpMacroGeom(gi), fit=fitCylinderFromAspect(obsW,obsH,g.gw-2*1.85,g.gh-2*1.85,cx,cy);
     if(!fit.flat&&fit.ratio>0.60&&fit.ratio<0.96)cands.push({gi,fit,dist:Math.abs(fit.ratio-0.84)});
    }
    cands.sort((a,b)=>a.dist-b.dist);
    const maxTry=opts.gridIdx!=null?1:2;
    for(let ci=0;ci<Math.min(maxTry,cands.length);ci++){
     const {fit}=cands[ci];
     const cand=cylinderUnwarp(work,W,H,fit);
     const resT=await scanPixels({width:W,height:H,data:cand},collector,progress,{...opts,_radarPass:true,_fastProbe:true});
     if(collector.k&&collector.have===collector.k)return {...resT,radar:true,blur,curve:fit};
     if(resT.board){work=cand;curve=fit;changed=true;break;}
    }
   }
  }catch(e){}
 }
 // Apply motion deconvolution only when image is flat AND within embedded FFT budget (<=4M padded px,
 // avoiding 800 MB 4096x4096 2D FFT stalls on 3200px captures where tile-local Wiener already deconvolves!)
 const fftSize=nextPow2(W)*nextPow2(H);
 if((!curve||curve.flat)&&fftSize<=4194304&&blur.conf>0.22&&blur.aniso>0.30&&blur.len>=1.6){
  work=deconvolveRgb(work,W,H,blur.len,blur.angle,0.03);changed=true;
 }
 if(!changed)return res;
 const res2=await scanPixels({width:W,height:H,data:work},collector,progress,{...opts,_radarPass:true,_fastProbe:true});
 return {...res2,radar:true,blur,curve};
}

// Integrated board enhancement: estimate blur vector + cylinder, return corrected RGBA.
function radarEnhanceBoard(rgba,W,H,geom,opts={}){
 const n=W*H;const Y=new Float32Array(n);
 for(let i=0;i<n;i++)Y[i]=0.299*rgba[i*4]+0.587*rgba[i*4+1]+0.114*rgba[i*4+2];
 const blur=radarMotionBlur(Y,W,H,opts);
 let work=rgba,curve=null;
 if(blur.conf>0.12&&blur.len>=0.9&&blur.len<(opts.maxLen||16)){
  work=deconvolveRgb(rgba,W,H,blur.len,blur.angle,opts.nsr||0.012);
 }
 if(opts.curvature&&geom){
  const Yw=new Float32Array(n);for(let i=0;i<n;i++)Yw[i]=0.299*work[i*4]+0.587*work[i*4+1]+0.114*work[i*4+2];
  const pts=srSpiralPoints(Yw,W,H,geom);
  const fit=spiralCurvatureFit(pts,geom);
  if(!fit.flat&&fit.improved>0.15){work=cylinderUnwarp(work,W,H,fit);curve=fit;}
 }
 return {rgba:work,blur,curve};
}
