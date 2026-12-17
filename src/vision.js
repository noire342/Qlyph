// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph (FRAME + Chevron) unified computer vision & semi-blind Wiener MMSE photo-of-photo decoder.
// Zero QR bullseyes! Detects continuous obsidian Frame + Corner Chevrons via Convex Hull +
// blur-invariant sub-pixel valley centerline fitting + 5-gon exact 3D projective torn-corner recovery.
// Supports STRIP (29x13, 49x13), NANO (19x19..39x39), MACRO (72x72..620x620) & High-Contrast Dual.

// Last scan context (board geometry + failed tiles) reused by the burst super-resolution pass.
let QLYPH_LAST_SCAN=null;
function qlyphLastScan(){return QLYPH_LAST_SCAN;}
// Budget for the heavy Quantum-Ising/BICM fallbacks so they cannot explode runtime
// across the multiple scan passes (native / contrast-stretch / sharpen).
let QLYPH_HEAVY_BUDGET=0;
let QLYPH_TURBO_BUDGET=0;
let QLYPH_EXTREME_MODE=false; // last-resort heavy decoders; off during normal passes (no clean regression)
let QLYPH_SPIRAL_MODE=false; // lightweight board decode during spiral fallback (no heavy retry)

function buildIntegral(Y,W,H){
 const sW=W+1, S=new Float64Array(sW*(H+1));
 for(let y=0;y<H;y++){
  let rowSum=0, yOff=y*W, pPrev=y*sW, pCur=(y+1)*sW;
  for(let x=0;x<W;x++){
   rowSum+=Y[yOff+x];
   S[pCur+x+1]=S[pPrev+x+1]+rowSum;
  }
 }
 return S;
}
function binarizeIntegral(Y,S,W,H,rad,bias=7){
 const sW=W+1, bin=new Uint8Array(W*H);
 for(let y=0;y<H;y++){
  const y0=Math.max(0,y-rad), y1=Math.min(H,y+rad+1);
  const r0=y0*sW, r1=y1*sW, dy=y1-y0, yOff=y*W;
  for(let x=0;x<W;x++){
   const x0=Math.max(0,x-rad), x1=Math.min(W,x+rad+1);
   const mean=(S[r1+x1]-S[r0+x1]-S[r1+x0]+S[r0+x0])/((x1-x0)*dy);
   bin[yOff+x]=Y[yOff+x]<mean-bias?1:0;
  }
 }
 return bin;
}
function sharpenPlane(Y,W,H,gain=1.8){
 const out=new Uint8Array(W*H);
 for(let y=0;y<H;y++){
  const ym=Math.max(0,y-1)*W, yc=y*W, yp=Math.min(H-1,y+1)*W;
  for(let x=0;x<W;x++){
   const xm=Math.max(0,x-1), xp=Math.min(W-1,x+1);
   const blur=(Y[ym+x]+Y[yp+x]+Y[yc+xm]+Y[yc+xp])*0.25;
   const v=Y[yc+x]+gain*(Y[yc+x]-blur);
   out[yc+x]=v<0?0:v>255?255:v|0;
  }
 }
 return out;
}
// Solve projective homography mapping unit square [0,1]^2 -> quad [p0,p1,p2,p3].
function quadHomography([p,q,r,s]){
 const dx1=q.x-r.x, dx2=s.x-r.x, dx3=p.x-q.x+r.x-s.x;
 const dy1=q.y-r.y, dy2=s.y-r.y, dy3=p.y-q.y+r.y-s.y;
 const den=dx1*dy2-dx2*dy1;
 if(Math.abs(den)<1e-6)return null;
 const g=(dx3*dy2-dx2*dy3)/den, h=(dx1*dy3-dx3*dy1)/den;
 const A=q.x*(g+1)-p.x, D=q.y*(g+1)-p.y, E=s.y*(h+1)-p.y, F=s.x*(h+1)-p.x;
 return (u,v)=>{const w=1+u*g+v*h;return {x:(A*u+F*v+p.x)/w,y:(D*u+E*v+p.y)/w};};
}
// Solve general linear system Ax = b (in-place Gauss-Jordan with partial pivoting).
function solveLinear(A,b,n){
 for(let i=0;i<n;i++){
  let piv=i, maxV=Math.abs(A[i][i]);
  for(let r=i+1;r<n;r++){const v=Math.abs(A[r][i]);if(v>maxV){maxV=v;piv=r;}}
  if(maxV<1e-11)return null;
  if(piv!==i){[A[i],A[piv]]=[A[piv],A[i]];[b[i],b[piv]]=[b[piv],b[i]];}
  const diag=A[i][i];
  for(let j=i;j<n;j++)A[i][j]/=diag;
  b[i]/=diag;
  for(let r=0;r<n;r++){
   if(r===i)continue;
   const f=A[r][i];if(!f)continue;
   for(let j=i;j<n;j++)A[r][j]-=f*A[i][j];
   b[r]-=f*b[i];
  }
 }
 return b;
}
function fitHomography(pairs,W,H){
 if(pairs.length<4)return null;
 const sc=Math.max(W,H), ox=W*0.5, oy=H*0.5;
 const A=Array.from({length:8},()=>new Float64Array(8)), rhs=new Float64Array(8);
 for(const p of pairs){
  const u=p.u, v=p.v, x=(p.x-ox)/sc, y=(p.y-oy)/sc, wt=p.w||1;
  const r1=[u,v,1,0,0,0,-u*x,-v*x], r2=[0,0,0,u,v,1,-u*y,-v*y];
  for(let i=0;i<8;i++){
   rhs[i]+=wt*(r1[i]*x+r2[i]*y);
   for(let j=i;j<8;j++)A[i][j]+=wt*(r1[i]*r1[j]+r2[i]*r2[j]);
  }
 }
 for(let i=0;i<8;i++)for(let j=0;j<i;j++)A[i][j]=A[j][i];
 const h=solveLinear(A,rhs,8);
 if(!h)return null;
 return (u,v)=>{
  const d=h[6]*u+h[7]*v+1;
  return {x:ox+sc*(h[0]*u+h[1]*v+h[2])/d,y:oy+sc*(h[3]*u+h[4]*v+h[5])/d};
 };
}
function sampleLum(Y,W,H,x,y){
 if(x<0||y<0||x>=W-1||y>=H-1)return 128;
 const ix=x|0, iy=y|0, fx=x-ix, fy=y-iy, i=iy*W+ix;
 return (Y[i]*(1-fx)+Y[i+1]*fx)*(1-fy)+(Y[i+W]*(1-fx)+Y[i+W+1]*fx)*fy;
}
function sampleRgb(rgba,W,H,x,y,out,off){
 if(x<0)x=0;else if(x>=W-1.001)x=W-1.001;
 if(y<0)y=0;else if(y>=H-1.001)y=H-1.001;
 const ix=x|0, iy=y|0, fx=x-ix, fy=y-iy;
 const i0=(iy*W+ix)*4, i1=i0+4, i2=i0+W*4, i3=i2+4;
 const w00=(1-fx)*(1-fy), w10=fx*(1-fy), w01=(1-fx)*fy, w11=fx*fy;
 out[off]=rgba[i0]*w00+rgba[i1]*w10+rgba[i2]*w01+rgba[i3]*w11;
 out[off+1]=rgba[i0+1]*w00+rgba[i1+1]*w10+rgba[i2+1]*w01+rgba[i3+1]*w11;
 out[off+2]=rgba[i0+2]*w00+rgba[i1+2]*w10+rgba[i2+2]*w01+rgba[i3+2]*w11;
}
function orderConvexQuad(pts,minAspect=0.08){
 const cx=pts.reduce((s,p)=>s+p.x,0)/4, cy=pts.reduce((s,p)=>s+p.y,0)/4;
 const ord=pts.slice().sort((a,b)=>Math.atan2(a.y-cy,a.x-cx)-Math.atan2(b.y-cy,b.x-cx));
 let minD=Infinity, maxD=0, area=0;
 for(let i=0;i<4;i++){
  const a=ord[i], b=ord[(i+1)&3], c=ord[(i+2)&3];
  const d1=Math.hypot(b.x-a.x,b.y-a.y), d2=Math.hypot(c.x-b.x,c.y-b.y);
  if((b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)<0.20*d1*d2)return null;
  minD=Math.min(minD,d1);maxD=Math.max(maxD,d1);
  area+=(a.x*b.y-a.y*b.x)*0.5;
 }
 if(minD<22||minD/maxD<minAspect||area<500)return null;
 return {ord,avgD:(minD+maxD)*0.5,area};
}

// =========================================================================
// Qlyph FRAME + Chevron Detector (Convex Hull + Blur-Invariant Valley Lines)
// =========================================================================
function convexHull(pts){
 if(pts.length<=3)return pts.slice();
 const s=pts.slice().sort((a,b)=>(a.x-b.x)||(a.y-b.y));
 const cross=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x);
 const lo=[], hi=[];
 for(let i=0;i<s.length;i++){
  const p=s[i];
  while(lo.length>=2&&cross(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();
  lo.push(p);
 }
 for(let i=s.length-1;i>=0;i--){
  const p=s[i];
  while(hi.length>=2&&cross(hi[hi.length-2],hi[hi.length-1],p)<=0)hi.pop();
  hi.push(p);
 }
 lo.pop(); hi.pop();
 return lo.concat(hi);
}
function polyArea(p){
 let a=0;
 for(let i=0;i<p.length;i++){const c=p[i], n=p[(i+1)%p.length]; a+=c.x*n.y-n.x*c.y;}
 return Math.abs(a)*0.5;
}
function simplifyHullToK(hull,k){
 if(hull.length<=k)return hull.slice();
 const p=hull.slice();
 while(p.length>k){
  let bestI=0, minA=Infinity;
  const n=p.length;
  for(let i=0;i<n;i++){
   const prev=p[(i+n-1)%n], cur=p[i], next=p[(i+1)%n];
   const a=Math.abs((cur.x-prev.x)*(next.y-prev.y)-(cur.y-prev.y)*(next.x-prev.x));
   if(a<minA){minA=a;bestI=i;}
  }
  p.splice(bestI,1);
 }
 return p;
}
function fitLineIRLS(pts){
 if(pts.length<3)return null;
 let cur=pts;
 for(let pass=0;pass<2;pass++){
  const n=cur.length; if(n<3)return null;
  let mx=0, my=0;
  for(let i=0;i<n;i++){mx+=cur[i].x;my+=cur[i].y;}
  mx/=n; my/=n;
  let sxx=0, sxy=0, syy=0;
  for(let i=0;i<n;i++){const dx=cur[i].x-mx, dy=cur[i].y-my; sxx+=dx*dx; sxy+=dx*dy; syy+=dy*dy;}
  const ang=0.5*Math.atan2(2*sxy,sxx-syy);
  // Line direction = (cos, sin) -> unit normal = (-sin, cos)
  const nx=-Math.sin(ang), ny=Math.cos(ang), c=-(nx*mx+ny*my);
  if(pass===1)return {nx,ny,c,n};
  const errs=cur.map(p=>Math.abs(nx*p.x+ny*p.y+c));
  const sorted=errs.slice().sort((a,b)=>a-b);
  const cut=Math.max(1.4,sorted[sorted.length>>1]*2.4);
  const kept=cur.filter((_,i)=>errs[i]<=cut);
  if(kept.length>=3)cur=kept;
 }
 return null;
}
function intersectLines(L1,L2){
 const det=L1.nx*L2.ny-L2.nx*L1.ny;
 if(Math.abs(det)<0.12)return null;
 return {x:(L1.ny*L2.c-L2.ny*L1.c)/det,y:(L2.nx*L1.c-L1.nx*L2.c)/det};
}
// Refine one straight Frame edge by locating the blur-invariant dark-valley centerline between
// the outer white quiet zone and inner white isolation moat along t in [0.24..0.76] (clear of corner chevrons!).
function refineEdgeLine(Y,W,H,pA,pB,cx,cy,minSide=0){
 const vx=pB.x-pA.x, vy=pB.y-pA.y, L=Math.hypot(vx,vy);
 if(L<16)return null;
 const span=minSide>0?minSide:L;
 let nx=-vy/L, ny=vx/L, tx=vx/L, ty=vy/L;
 const tang=Math.min(1.6,Math.max(0.5,span*0.02));
 const midX=(pA.x+pB.x)*0.5, midY=(pA.y+pB.y)*0.5;
 if(nx*(midX-cx)+ny*(midY-cy)<0){nx=-nx;ny=-ny;} // ensure (nx,ny) points OUTWARD
 // Bound normal search tightly to minSide so slim Strips (47x11) NEVER jump past the white moat into interior data!
 const maxS=Math.max(10,Math.min(120,span*0.24));
 const steps=Math.round(maxS*2), M=steps*2+1, prof=new Float32Array(M), sm=new Float32Array(M);
 const peakSpan=Math.max(8,Math.min(steps-2,Math.round(maxS*1.65)));
 const pts=[], thicks=[];
 const NSAMP=23;
 for(let s=0;s<NSAMP;s++){
  const t=0.24+0.52*(s/(NSAMP-1));
  const bx=pA.x+vx*t, by=pA.y+vy*t;
  if(bx<2||by<2||bx>=W-3||by>=H-3)continue;
  for(let k=0;k<M;k++){
   const d=(k-steps)*0.5, px=bx+nx*d, py=by+ny*d;
   // 3-tap tangential smoothing along the Frame rail: cuts Gaussian noise with zero orthogonal edge blur!
   prof[k]=(sampleLum(Y,W,H,px-tx*tang,py-ty*tang)+sampleLum(Y,W,H,px,py)+sampleLum(Y,W,H,px+tx*tang,py+ty*tang))/3;
  }
  sm[0]=prof[0]; sm[M-1]=prof[M-1];
  for(let k=1;k<M-1;k++)sm[k]=0.25*prof[k-1]+0.5*prof[k]+0.25*prof[k+1];
  // Find the dark valley with MAXIMUM prominence (min(vOut, vIn) - vMin) so a pitch-dark tabletop outside
  // faded/aged sepia paper (where vOut=tabletop -> prominence 0!) NEVER hijacks the Frame rail!
  const limOut=Math.floor(steps*0.64), limIn=Math.max(6,Math.min(Math.floor(steps*0.36),Math.round(span*0.09)));
  let bestProm=9, iMin=-1, vMin=0, iOut=0, vOut=0, iIn=0, vIn=0;
  for(let k=steps-limIn;k<=steps+limOut;k++){
   const vk=sm[k];
   if(k>0&&sm[k-1]<vk)continue;
   if(k<M-1&&sm[k+1]<=vk)continue;
   let vo=vk, io=k;
   for(let j=k+1;j<=Math.min(M-1,k+peakSpan);j++){
    if(sm[j]>vo){vo=sm[j];io=j;}
    else if(vo-vk>12&&sm[j]<vo-9)break;
   }
   let vi=vk, ii=k;
   for(let j=k-1;j>=Math.max(0,k-peakSpan);j--){
    if(sm[j]>vi){vi=sm[j];ii=j;}
    else if(vi-vk>12&&sm[j]<vi-9)break;
   }
   const prom=Math.min(vo,vi)-vk;
   if(prom>bestProm){bestProm=prom;iMin=k;vMin=prof[k];iOut=io;vOut=vo;iIn=ii;vIn=vi;}
  }
  if(iMin<0)continue;
  const thrOut=(vOut+vMin)*0.5, thrIn=(vIn+vMin)*0.5;
  let dOut=(iOut-steps)*0.5;
  for(let k=iMin+1;k<=iOut;k++){
   if(prof[k]>=thrOut){
    const f=(thrOut-prof[k-1])/Math.max(1e-4,prof[k]-prof[k-1]);
    dOut=(k-1+f-steps)*0.5; break;
   }
  }
  let dIn=(iIn-steps)*0.5;
  for(let k=iMin-1;k>=iIn;k--){
   if(prof[k]>=thrIn){
    const f=(thrIn-prof[k+1])/Math.max(1e-4,prof[k]-prof[k+1]);
    dIn=(k+1-f-steps)*0.5; break;
   }
  }
  const th=dOut-dIn;
  if(th<1.0||th>span*0.24)continue;
  const dC=(dOut+dIn)*0.5;
  pts.push({x:bx+nx*dC,y:by+ny*dC});
  thicks.push(th);
 }
 if(pts.length<5)return null;
 const line=fitLineIRLS(pts);
 if(!line)return null;
 thicks.sort((a,b)=>a-b);
 return {line,thick:thicks[thicks.length>>1],valid:pts.length};
}
function refineFrameQuad(Y,W,H,edgeSegs,missingFlag=0){
 let cx=0, cy=0, minL=Infinity;
 for(let i=0;i<4;i++){
  cx+=edgeSegs[i][0].x+edgeSegs[i][1].x;cy+=edgeSegs[i][0].y+edgeSegs[i][1].y;
  const el=Math.hypot(edgeSegs[i][1].x-edgeSegs[i][0].x,edgeSegs[i][1].y-edgeSegs[i][0].y);
  if(el<minL)minL=el;
 }
 cx/=8; cy/=8;
 const lines=[], thicks=[];
 for(let i=0;i<4;i++){
  const r=refineEdgeLine(Y,W,H,edgeSegs[i][0],edgeSegs[i][1],cx,cy,minL);
  if(!r)return null;
  lines.push(r.line); thicks.push(r.thick);
 }
 const corners=[];
 for(let i=0;i<4;i++){
  const p=intersectLines(lines[i],lines[(i+1)&3]);
  if(!p||p.x<-W*0.35||p.y<-H*0.35||p.x>W*1.35||p.y>H*1.35)return null;
  corners.push(p);
 }
 const cv=orderConvexQuad(corners,0.08);
 if(!cv)return null;
 thicks.sort((a,b)=>a-b);
 return {ord:cv.ord,area:cv.area,thickness:(thicks[1]+thicks[2])*0.5,missing:missingFlag};
}
function extractCompHullsFromSmallBin(sbin,bw,bh,ds,scratch=null){
 const sz=bw*bh;
 const vis=scratch?scratch.vis:new Uint8Array(sz);
 if(scratch)vis.fill(0);
 const stack=scratch?scratch.stack:new Int32Array(sz);
 const minX=scratch?scratch.minX:new Int32Array(bh);
 const maxX=scratch?scratch.maxX:new Int32Array(bh);
 const comps=[];
 const bw1=bw-1, bh1=bh-1;
 for(let y=1;y<bh1;y++){
  const off=y*bw;
  for(let x=1;x<bw1;x++){
   const idx=off+x;
   if(!sbin[idx]||vis[idx])continue;
   let sp=0, cnt=0, x0=x, x1=x, y0=y, y1=y, touchesBorder=false;
   vis[idx]=1; stack[sp++]=idx;
   const touchedRows=[];
   while(sp>0){
    const cur=stack[--sp], cy=(cur/bw)|0, cx=cur-cy*bw;
    cnt++;
    if(cx<=1||cy<=1||cx>=bw-2||cy>=bh-2)touchesBorder=true;
    if(cx<x0)x0=cx;if(cx>x1)x1=cx;if(cy<y0)y0=cy;if(cy>y1)y1=cy;
    if(minX[cy]===0){minX[cy]=cx+1;maxX[cy]=cx+1;touchedRows.push(cy);}
    else{if(cx+1<minX[cy])minX[cy]=cx+1;if(cx+1>maxX[cy])maxX[cy]=cx+1;}
    // Unrolled 8-connected flood-fill (fast in V8 JIT AND preserves thin rotated/diagonal frame rails).
    if(cx>0){const ni=cur-1;if(sbin[ni]&&!vis[ni]){vis[ni]=1;stack[sp++]=ni;}}
    if(cx<bw1){const ni=cur+1;if(sbin[ni]&&!vis[ni]){vis[ni]=1;stack[sp++]=ni;}}
    if(cy>0){
     const up=cur-bw;
     if(sbin[up]&&!vis[up]){vis[up]=1;stack[sp++]=up;}
     if(cx>0&&sbin[up-1]&&!vis[up-1]){vis[up-1]=1;stack[sp++]=up-1;}
     if(cx<bw1&&sbin[up+1]&&!vis[up+1]){vis[up+1]=1;stack[sp++]=up+1;}
    }
    if(cy<bh1){
     const dn=cur+bw;
     if(sbin[dn]&&!vis[dn]){vis[dn]=1;stack[sp++]=dn;}
     if(cx>0&&sbin[dn-1]&&!vis[dn-1]){vis[dn-1]=1;stack[sp++]=dn-1;}
     if(cx<bw1&&sbin[dn+1]&&!vis[dn+1]){vis[dn+1]=1;stack[sp++]=dn+1;}
    }
   }
   const boxW=x1-x0+1, boxH=y1-y0+1;
   // Skip giant background-spanning blobs touching the image border (keeps dark tabletops from polluting Frame hull!).
   const skipBg=touchesBorder&&(boxW>bw*0.92&&boxH>bh*0.92);
   if(!skipBg&&cnt>=24&&boxW>=12&&boxH>=7&&boxW*boxH>=180){
    const bpts=[];
    for(let r=0;r<touchedRows.length;r++){
     const ry=touchedRows[r], lx=minX[ry]-1, rx=maxX[ry]-1;
     bpts.push({x:lx*ds+ds*0.5,y:ry*ds+ds*0.5});
     if(rx!==lx)bpts.push({x:rx*ds+ds*0.5,y:ry*ds+ds*0.5});
    }
    comps.push({boxArea:boxW*boxH,cnt,x0:x0*ds,y0:y0*ds,x1:x1*ds,y1:y1*ds,bpts});
   }
   for(let r=0;r<touchedRows.length;r++){const ry=touchedRows[r];minX[ry]=0;maxX[ry]=0;}
  }
 }
 comps.sort((a,b)=>b.boxArea-a.boxArea);
 return comps.slice(0,12);
}
function refineCompHulls(comps,Y,W,H){
 const quads=[];
 for(let ci=0;ci<comps.length;ci++){
  const hull=convexHull(comps[ci].bpts);
  if(hull.length<4)continue;
  const hArea=polyArea(hull);
  if(hArea<600)continue;
  // 1. Intact 4-corner quadrilateral hypothesis
  const p4=simplifyHullToK(hull,4);
  const a4=p4.length===4?polyArea(p4):0;
  if(p4.length===4&&a4>=hArea*0.62){
   const segs4=[[p4[0],p4[1]],[p4[1],p4[2]],[p4[2],p4[3]],[p4[3],p4[0]]];
   const ref=refineFrameQuad(Y,W,H,segs4,0);
   if(ref)quads.push(ref);
  }
  // 2. Torn / cropped-corner 5-gon hypothesis: drop the short tear edge and intersect the 4 real Frame edges!
  if(hull.length>=5){
   const p5=simplifyHullToK(hull,5);
   if(p5.length===5){
    const lens=p5.map((a,i)=>{const b=p5[(i+1)%5];return Math.hypot(b.x-a.x,b.y-a.y);});
    const maxL=Math.max(...lens);
    const order=[0,1,2,3,4].sort((a,b)=>lens[a]-lens[b]);
    for(let k=0;k<3;k++){
     const drop=order[k];
     if(lens[drop]>maxL*0.86)break;
     const segs=[];
     for(let j=1;j<=4;j++){
      const idx=(drop+j)%5;
      segs.push([p5[idx],p5[(idx+1)%5]]);
     }
     const ref=refineFrameQuad(Y,W,H,segs,1);
     if(ref)quads.push(ref);
    }
   }
  }
 }
 return quads;
}
function extractFrameQuadsFromBin(bin,W,H,Y,invert=false){
 const ds=Math.max(1,Math.floor(Math.max(W,H)/960));
 const bw=Math.floor(W/ds), bh=Math.floor(H/ds), half=ds>>1;
 const sbin=new Uint8Array(bw*bh);
 if(ds===1){
  if(!invert)sbin.set(bin);
  else for(let i=0;i<bin.length;i++)sbin[i]=bin[i]?0:1;
 }else{
  for(let y=0;y<bh;y++){
   const rowOff=(y*ds+half)*W, dOff=y*bw;
   for(let x=0;x<bw;x++){const v=bin[rowOff+x*ds+half];sbin[dOff+x]=invert?(v?0:1):v;}
  }
 }
 return refineCompHulls(extractCompHullsFromSmallBin(sbin,bw,bh,ds),Y,W,H);
}
function mergeFrameQuads(list){
 const out=[];
 for(const q of list){
  let dup=false;
  for(const o of out){
   const tol=Math.max(4,Math.min(12,Math.sqrt(o.area)*0.008));
   // Two quads are duplicates ONLY if ALL 4 corners match within 0.8% / <=12px (never merge outer Frame with inner Moat/Data quads!).
   let allClose=true;
   for(let i=0;i<4;i++){
    let bestD=Infinity;
    for(let j=0;j<4;j++){const d=Math.hypot(q.ord[i].x-o.ord[j].x,q.ord[i].y-o.ord[j].y);if(d<bestD)bestD=d;}
    if(bestD>tol){allClose=false;break;}
   }
   if(allClose){dup=true;break;}
  }
  if(!dup)out.push(q);
 }
 out.sort((a,b)=>b.area-a.area);
 return out;
}
function detectFrameQuads(Y,S,W,H){
 // Subsample ONCE to <=960px for integral binarization + unrolled 8-connected CCL (up to 9x faster than full-res binarize),
 // while keeping full-resolution (Y,W,H) for exact sub-pixel valley centerline fitting!
 const ds=Math.max(1,Math.floor(Math.max(W,H)/960));
 const bw=Math.floor(W/ds), bh=Math.floor(H/ds), half=ds>>1;
 let Ys, Ss;
 if(ds===1){
  Ys=Y; Ss=S||buildIntegral(Y,W,H);
 }else{
  Ys=new Uint8Array(bw*bh);
  for(let y=0;y<bh;y++){
   const rowOff=(y*ds+half)*W, dOff=y*bw;
   for(let x=0;x<bw;x++)Ys[dOff+x]=Y[rowOff+x*ds+half];
  }
  Ss=buildIntegral(Ys,bw,bh);
 }
 const r0=Math.max(5,Math.round(Math.min(bw,bh)/11));
 const r1=Math.max(4,Math.round(Math.min(bw,bh)/24));
 const r2=Math.max(3,Math.round(Math.min(bw,bh)/58));
 const b0=binarizeIntegral(Ys,Ss,bw,bh,r0,6);
 const b1=binarizeIntegral(Ys,Ss,bw,bh,r1,5);
 const b2=binarizeIntegral(Ys,Ss,bw,bh,r2,3);
 const b1i=new Uint8Array(b1.length);
 for(let i=0;i<b1.length;i++)b1i[i]=b1[i]?0:1;
 // Otsu bright-card mask: cleanly isolates faded/aged/torn paper cards lying on dark tabletops (like S11)!
 const hist=new Uint32Array(256);
 let sum=0, tot=0;
 for(let i=0;i<Ys.length;i+=2){hist[Ys[i]]++;sum+=Ys[i];tot++;}
 let sumB=0, wB=0, bestVar=-1, otsuT=100;
 for(let t=0;t<256;t++){
  wB+=hist[t]; if(!wB)continue;
  const wF=tot-wB; if(!wF)break;
  sumB+=t*hist[t];
  const mB=sumB/wB, mF=(sum-sumB)/wF;
  const v=wB*wF*(mB-mF)*(mB-mF);
  if(v>bestVar){bestVar=v;otsuT=t;}
 }
 const bCard=new Uint8Array(Ys.length);
 for(let i=0;i<Ys.length;i++)bCard[i]=Ys[i]>otsuT?1:0;
 // Reuse single CCL scratch buffer across all 5 binary planes; deduplicate dark-frame bboxes across (b0,b1,b2)
 // while preserving inverted bright-moat (b1i) and Otsu bright-card (bCard) hulls for torn/dark-tabletop captures!
 const scratch={vis:new Uint8Array(bw*bh),stack:new Int32Array(bw*bh),minX:new Int32Array(bh),maxX:new Int32Array(bh)};
 const darkComps=extractCompHullsFromSmallBin(b0,bw,bh,ds,scratch)
  .concat(extractCompHullsFromSmallBin(b1,bw,bh,ds,scratch),extractCompHullsFromSmallBin(b2,bw,bh,ds,scratch));
 darkComps.sort((a,b)=>b.boxArea-a.boxArea);
 const uniqDark=[];
 for(let i=0;i<darkComps.length;i++){
  const c=darkComps[i], cw=c.x1-c.x0, ch=c.y1-c.y0;
  const tol=Math.max(4*ds,Math.min(18*ds,Math.min(cw,ch)*0.03));
  let dup=false;
  for(let j=0;j<uniqDark.length;j++){
   const o=uniqDark[j];
   if(Math.abs(c.x0-o.x0)<=tol&&Math.abs(c.y0-o.y0)<=tol&&Math.abs(c.x1-o.x1)<=tol&&Math.abs(c.y1-o.y1)<=tol){dup=true;break;}
  }
  if(!dup){uniqDark.push(c);if(uniqDark.length>=16)break;}
 }
 const lightComps=extractCompHullsFromSmallBin(b1i,bw,bh,ds,scratch)
  .concat(extractCompHullsFromSmallBin(bCard,bw,bh,ds,scratch));
 lightComps.sort((a,b)=>b.boxArea-a.boxArea);
 return mergeFrameQuads(refineCompHulls(uniqDark.concat(lightComps.slice(0,14)),Y,W,H));
}

// =========================================================================
// Qlyph v4 MACRO Format (Golay 24,12) & Fibonacci Golden-Ratio Anchor Mesh (BORDER=6, FC=1.5)
// =========================================================================
function readFormatOnQuad(Y,W,H,quadObj,candGridIdx){
 const [cols,rows]=MACRO_GRIDS[candGridIdx];
 const gw=cols*TILE_PITCH+QLYPH_BORDER*2, gh=rows*TILE_PITCH+QLYPH_BORDER*2;
 const FC=1.85, Dw=gw-2*FC, Dh=gh-2*FC;
 const fStep=Math.min(2.0,(Math.min(gw,gh)-16.0)/24), fSpan=24*fStep;
 const fStartX=(gw-fSpan)*0.5, fStartY=(gh-fSpan)*0.5;
 const sideXor=[golayEncode(0),golayEncode(1),golayEncode(2),golayEncode(3)];
 let best=null;
 const quad=quadObj.ord;
 for(let orient=0;orient<8;orient++){
  const q=quad.slice();
  if(orient&4)[q[1],q[3]]=[q[3],q[1]];
  const rot=orient&3;
  const ord=[q[rot],q[(rot+1)&3],q[(rot+2)&3],q[(rot+3)&3]];
  // Skip orientations whose measured aspect ratio disagrees wildly with cols/rows!
  if(cols!==rows){
   const eW=0.5*(Math.hypot(ord[1].x-ord[0].x,ord[1].y-ord[0].y)+Math.hypot(ord[2].x-ord[3].x,ord[2].y-ord[3].y));
   const eH=0.5*(Math.hypot(ord[3].x-ord[0].x,ord[3].y-ord[0].y)+Math.hypot(ord[2].x-ord[1].x,ord[2].y-ord[1].y));
   const asp=eW/Math.max(1,eH), tAsp=Dw/Dh;
   if(Math.max(asp/tAsp,tAsp/asp)>2.4)continue;
  }
  const proj=quadHomography(ord);
  if(!proj)continue;
  const comb=new Float32Array(24);
  let validSides=0;
  for(let s=0;s<4;s++){
   const raw=new Float32Array(24), ref=new Float32Array(24);
   let inBounds=0;
   for(let i=0;i<24;i++){
    const ax=fStartX+(i+0.5)*fStep, ay=fStartY+(i+0.5)*fStep;
    let vSum=0, cnt=0, wSum=0, wCnt=0;
    for(const dt of [-0.35,0,0.35]){
     let mx, my;
     if(s===0){mx=ax;my=5.1+dt;}
     else if(s===1){mx=gw-5.1-dt;my=ay;}
     else if(s===2){mx=gw-ax;my=gh-5.1-dt;}
     else{mx=5.1+dt;my=gh-ay;}
     const pt=proj((mx-FC)/Dw,(my-FC)/Dh);
     if(pt.x>=1&&pt.y>=1&&pt.x<W-2&&pt.y<H-2){vSum+=sampleLum(Y,W,H,pt.x,pt.y);cnt++;}
    }
    let wx, wy;
    if(s===0){wx=ax;wy=3.5;}
    else if(s===1){wx=gw-3.5;wy=ay;}
    else if(s===2){wx=gw-ax;wy=gh-3.5;}
    else{wx=3.5;wy=gh-ay;}
    const wpt=proj((wx-FC)/Dw,(wy-FC)/Dh);
    if(wpt.x>=1&&wpt.y>=1&&wpt.x<W-2&&wpt.y<H-2){wSum+=sampleLum(Y,W,H,wpt.x,wpt.y);wCnt++;}
    if(cnt){raw[i]=vSum/cnt;ref[i]=wCnt?wSum/wCnt:200;inBounds++;}else{raw[i]=NaN;ref[i]=200;}
   }
   if(inBounds<14)continue;
   const norm=new Float32Array(24);
   let mn=1e9, mx=-1e9;
   for(let i=0;i<24;i++){
    if(Number.isNaN(raw[i]))continue;
    const nv=raw[i]/Math.max(45,ref[i]);
    norm[i]=nv; if(nv<mn)mn=nv; if(nv>mx)mx=nv;
   }
   if(mx-mn<0.15)continue;
   const mid=(mn+mx)*0.5, span=mx-mn, sx=sideXor[s];
   for(let i=0;i<24;i++){
    if(Number.isNaN(raw[i]))continue;
    const llr=Math.max(-6,Math.min(6,(norm[i]-mid)/(span*0.25)));
    const flip=(sx>>>(23-i))&1;
    comb[i]+=flip?-llr:llr;
   }
   validSides++;
  }
  if(!validSides)continue;
  const decG=golayDecodeSoft(comb);
  const parsed=parseFormat12(decG.val);
  if(!parsed||parsed.gridIdx!==candGridIdx||parsed.sideId!==0)continue;
  if(decG.ratio<0.48)continue;
  const score=(decG.score/validSides)*decG.ratio*(1+0.12*validSides);
  if(!best||score>best.score){
   best={...parsed,quad:ord,proj,gw,gh,Dw,Dh,FC,score,ratio:decG.ratio,margin:decG.margin/validSides,validSides,missing:quadObj.missing};
  }
 }
 return best;
}
// Snap one invisible 2x2 Photogrammetric Checkerboard Saddle Crossing (■□/□■) at (mx, my) in grid space!
function snapAnchor(Y,W,H,proj,mx,my,Dw,Dh,searchRad=0.85){
 const FC=1.85;
 const u0=(mx-FC)/Dw, v0=(my-FC)/Dh;
 const center=proj(u0,v0);
 if(center.x<3||center.y<3||center.x>=W-3||center.y>=H-3)return null;
 const pU=proj((mx+1-FC)/Dw,v0), pV=proj(u0,(my+1-FC)/Dh);
 const jxx=pU.x-center.x, jxy=pU.y-center.y, jyx=pV.x-center.x, jyy=pV.y-center.y;
 const evalScore=(ou,ov)=>{
  const q=(du,dv)=>sampleLum(Y,W,H,center.x+(du+ou)*jxx+(dv+ov)*jyx,center.y+(du+ou)*jxy+(dv+ov)*jyy);
  const tl=q(-0.5,-0.5), tr=q(0.5,-0.5), bl=q(-0.5,0.5), br=q(0.5,0.5);
  return Math.min(tr-tl,tr-br,bl-tl,bl-br);
 };
 let bestU=0, bestV=0, bestS=-1e9;
 for(let dv=-searchRad;dv<=searchRad+0.01;dv+=0.28)for(let du=-searchRad;du<=searchRad+0.01;du+=0.28){
  const s=evalScore(du,dv);
  if(s>bestS){bestS=s;bestU=du;bestV=dv;}
 }
 if(bestS<14)return null;
 let fu=bestU, fv=bestV, fS=bestS;
 for(let dv=-0.25;dv<=0.251;dv+=0.07)for(let du=-0.25;du<=0.251;du+=0.07){
  const s=evalScore(bestU+du,bestV+dv);
  if(s>fS){fS=s;fu=bestU+du;fv=bestV+dv;}
 }
 return {x:center.x+fu*jxx+fv*jyx,y:center.y+fu*jxy+fv*jyy,score:fS};
}
// Golden-Spiral Super-Bullseye: scores D4 orientation & sub-pixel locks the Golden Eye + Golden-Section dividers!
function measureGoldenSpiralScore(Y,W,H,proj,hit){
 const {cols,rows,Dw,Dh}=hit, b=QLYPH_BORDER, dw=cols*TILE_PITCH, dh=rows*TILE_PITCH, FC=1.85;
 if(cols<2)return 0.5;
 const x1=Math.round(dw*0.618034), y1=Math.round(dh*0.618034);
 const x2=Math.round(dw*0.854102), y2=Math.round(dh*0.381966);
 const pairs=[];
 for(let k=1;k<=7;k++){
  const yy=Math.round((dh*k)/8);
  pairs.push([x1,yy,x1-1,yy]);
 }
 for(let k=1;k<=5;k++){
  const xx=Math.round(x1+((dw-x1)*k)/6);
  pairs.push([xx,y1,xx,y1-1]);
 }
 const ex=x1+(x2-x1)*0.62, ey=y2+(y1-y2)*0.42;
 for(let k=4;k<=11;k++){
  const th=k*0.68, r=1.35*Math.pow(PHI,th/(Math.PI*0.5));
  if(r>Math.min(dw,dh)*0.55)break;
  const cx=ex-r*Math.cos(th+0.5), cy=ey-r*Math.sin(th+0.5);
  const tx=Math.sin(th+0.5), ty=-Math.cos(th+0.5), nx=-ty, ny=tx;
  pairs.push([cx,cy,cx-nx*1.1,cy-ny*1.1]);
 }
 let good=0, tot=0;
 for(const [wx,wy,kx,ky] of pairs){
  const pW=proj((b+wx+0.5-FC)/Dw,(b+wy+0.5-FC)/Dh), pK=proj((b+kx+0.5-FC)/Dw,(b+ky+0.5-FC)/Dh);
  if(pW.x<1||pW.y<1||pW.x>=W-2||pW.y>=H-2||pK.x<1||pK.y<1||pK.x>=W-2||pK.y>=H-2)continue;
  tot++;
  if(sampleLum(Y,W,H,pW.x,pW.y)-sampleLum(Y,W,H,pK.x,pK.y)>=16)good++;
 }
 return tot?good/tot:0;
}
function snapGoldenSpiralGuides(Y,W,H,proj,board,snapped){
 const {cols,rows,Dw,Dh}=board, b=QLYPH_BORDER, dw=cols*TILE_PITCH, dh=rows*TILE_PITCH, FC=1.85;
 if(cols<2)return;
 const x1=Math.round(dw*0.618034), y1=Math.round(dh*0.618034);
 const snap1D=(gx,gy,dirX,dirY)=>{
  const p0=proj((b+gx+0.5-FC)/Dw,(b+gy+0.5-FC)/Dh);
  if(p0.x<3||p0.y<3||p0.x>=W-3||p0.y>=H-3)return;
  let bestS=-1e9, bestD=0, mn=255, mx=0;
  for(let d=-0.9;d<=0.91;d+=0.22){
   const pw=proj((b+gx+dirX*d+0.5-FC)/Dw,(b+gy+dirY*d+0.5-FC)/Dh);
   const pk=proj((b+gx+dirX*(d-0.95)+0.5-FC)/Dw,(b+gy+dirY*(d-0.95)+0.5-FC)/Dh);
   if(pw.x<2||pk.x<2||pw.y<2||pk.y<2||pw.x>=W-2||pk.x>=W-2||pw.y>=H-2||pk.y>=H-2)continue;
   const vw=sampleLum(Y,W,H,pw.x,pw.y), vk=sampleLum(Y,W,H,pk.x,pk.y);
   if(vw>mx)mx=vw; if(vk<mn)mn=vk;
   const s=vw-vk; if(s>bestS){bestS=s;bestD=d;}
  }
  if(bestS>=28&&mx-mn>=28){
   const mx1=b+gx+dirX*bestD+0.5, my1=b+gy+dirY*bestD+0.5;
   const pt=proj((mx1-FC)/Dw,(my1-FC)/Dh);
   snapped.push({u:(b+gx+0.5-FC)/Dw,v:(b+gy+0.5-FC)/Dh,x:pt.x,y:pt.y,w:1.3});
  }
 };
 for(let k=1;k<=6;k++)snap1D(x1,(dh*k)/7,1,0);
 for(let k=1;k<=5;k++)snap1D(x1+((dw-x1)*k)/6,y1,0,1);
}
function findMacroBoards(Y,W,H,frameQuads){
 const anchorCheck=(hit)=>{
  const {gw,gh,Dw,Dh,cols,rows}=hit, b=QLYPH_BORDER;
  const pts=[[b,b],[gw-b,b],[gw-b,gh-b],[b,gh-b]];
  if(cols>=2){
   const mx1=Math.floor(cols/2), my1=Math.max(1,Math.floor(rows/2));
   pts.push([b+mx1*TILE_PITCH,b],[b+mx1*TILE_PITCH,gh-b]);
   if(rows>=2)pts.push([b,b+my1*TILE_PITCH],[gw-b,b+my1*TILE_PITCH],[b+mx1*TILE_PITCH,b+my1*TILE_PITCH]);
  }
  let ok=0;
  for(const [mx,my] of pts){const a=snapAnchor(Y,W,H,hit.proj,mx,my,Dw,Dh);if(a&&a.score>=10)ok++;}
  return ok/pts.length;
 };
 const out=[];
 for(let qi=0;qi<Math.min(frameQuads.length,32);qi++){
  const q=frameQuads[qi];
  const eW=0.5*(Math.hypot(q.ord[1].x-q.ord[0].x,q.ord[1].y-q.ord[0].y)+Math.hypot(q.ord[2].x-q.ord[3].x,q.ord[2].y-q.ord[3].y));
  const eH=0.5*(Math.hypot(q.ord[3].x-q.ord[0].x,q.ord[3].y-q.ord[0].y)+Math.hypot(q.ord[2].x-q.ord[1].x,q.ord[2].y-q.ord[1].y));
  const qAsp=Math.max(eW,eH)/Math.max(1,Math.min(eW,eH));
  if(qAsp>3.2)continue;
  // Estimate gridIdx by frame thickness (1.7 mod) + area!
  const estAreaMods=q.thickness>0?q.area/((q.thickness/1.7)*(q.thickness/1.7)):0;
  const gOrder=Array.from({length:MACRO_GRIDS.length},(_,i)=>i).sort((a,b)=>{
   const [ca,ra]=MACRO_GRIDS[a], [cb,rb]=MACRO_GRIDS[b];
   const aa=(ca*TILE_PITCH+QLYPH_BORDER*2)*(ra*TILE_PITCH+QLYPH_BORDER*2);
   const ab=(cb*TILE_PITCH+QLYPH_BORDER*2)*(rb*TILE_PITCH+QLYPH_BORDER*2);
   if(estAreaMods>900)return Math.abs(Math.log(aa/estAreaMods))-Math.abs(Math.log(ab/estAreaMods));
   return a-b;
  });
  let best=null;
  for(const gi of gOrder){
   const hit=readFormatOnQuad(Y,W,H,q,gi);
   if(!hit)continue;
   if(gi===0&&hit.ratio<0.60)continue;
   const ancFrac=anchorCheck(hit);
   const spScore=measureGoldenSpiralScore(Y,W,H,hit.proj,hit);
   if(q.spiral){ if(ancFrac<0.04&&spScore<0.22)continue; }
   else if(ancFrac<0.18&&!(ancFrac>=0.08&&spScore>=0.48))continue;
   const totalScore=hit.score*(0.3+1.3*ancFrac+0.4*spScore)+(q.spiral?0.5:0);
   if(!best||totalScore>best.totalScore)best={...hit,ancFrac,totalScore};
   if(best.ancFrac>=0.80&&best.ratio>0.72)break;
  }
  if(best){
   out.push(best);
   // Authoritative high-confidence Golay + anchor lock on a prominent frame: stop scanning tiny background clutter!
   if(best.ancFrac>=0.78&&best.ratio>=0.72&&q.area>=frameQuads[0].area*0.18)break;
  }
 }
 out.sort((a,b)=>b.totalScore-a.totalScore);
 return out;
}
function buildAnchorMesh(Y,W,H,board){
 const {cols,rows,gw,gh,Dw,Dh,quad}=board, FC=1.85;
 let proj=board.proj;
 const fCoords=[[FC,FC],[gw-FC,FC],[gw-FC,gh-FC],[FC,gh-FC]];
 const snapGrid=Array.from({length:rows+1},()=>new Array(cols+1).fill(null));
 for(let pass=0;pass<2;pass++){
  const snapped=[];
  for(let i=0;i<4;i++)snapped.push({u:(fCoords[i][0]-FC)/Dw,v:(fCoords[i][1]-FC)/Dh,x:quad[i].x,y:quad[i].y,w:6});
  for(let ty=0;ty<=rows;ty++)for(let tx=0;tx<=cols;tx++){
   const mx=QLYPH_BORDER+tx*TILE_PITCH, my=QLYPH_BORDER+ty*TILE_PITCH;
   const hit=snapAnchor(Y,W,H,proj,mx,my,Dw,Dh,0.85);
   if(hit){
    snapGrid[ty][tx]=hit;
    snapped.push({u:(mx-FC)/Dw,v:(my-FC)/Dh,x:hit.x,y:hit.y,w:1});
   }
  }
  snapGoldenSpiralGuides(Y,W,H,proj,board,snapped);
  if(snapped.length>=6){
   const h1=fitHomography(snapped,W,H);
   if(h1){
    const errs=snapped.map(p=>{const q=h1(p.u,p.v);return Math.hypot(q.x-p.x,q.y-p.y);});
    const sorted=errs.slice().sort((a,b)=>a-b);
    const med=sorted[sorted.length>>1];
    const thresh=Math.max(2.2,med*2.4);
    const inliers=snapped.filter((_,i)=>errs[i]<=thresh);
    const h2=inliers.length>=5?fitHomography(inliers,W,H):h1;
    if(h2)proj=h2;
   }
  }
 }
 const nodes=Array.from({length:rows+1},()=>new Array(cols+1));
 let matched=0;
 for(let ty=0;ty<=rows;ty++)for(let tx=0;tx<=cols;tx++){
  const mx=QLYPH_BORDER+tx*TILE_PITCH, my=QLYPH_BORDER+ty*TILE_PITCH;
  const pred=proj((mx-FC)/Dw,(my-FC)/Dh);
  let hit=snapGrid[ty][tx];
  const stepPt=proj((mx+1-FC)/Dw,(my-FC)/Dh);
  const modPx=Math.hypot(stepPt.x-pred.x,stepPt.y-pred.y);
  if(!hit||Math.hypot(hit.x-pred.x,hit.y-pred.y)>Math.max(2.2,modPx*1.15)){
   hit=snapAnchor(Y,W,H,proj,mx,my,Dw,Dh);
  }
  if(hit&&Math.hypot(hit.x-pred.x,hit.y-pred.y)<=Math.max(2.0,modPx*1.1)){
   nodes[ty][tx]={x:hit.x,y:hit.y};matched++;
  }else{
   nodes[ty][tx]=pred;
  }
 }
 return {nodes,proj,matched};
}
// Sample a 50x50 RGB patch covering local tile coords u,v in [-2 .. 47].
function sampleTileRgb(rgba,W,H,tileQuad,subShiftU=0,subShiftV=0,multiSample=true){
 const proj=quadHomography(tileQuad);
 if(!proj)return null;
 const P=TILE_PITCH, PAD=2, N=P+2*PAD;
 const buf=new Float32Array(N*N*3);
 const pxPerMod=Math.min(
  Math.hypot(tileQuad[1].x-tileQuad[0].x,tileQuad[1].y-tileQuad[0].y),
  Math.hypot(tileQuad[3].x-tileQuad[0].x,tileQuad[3].y-tileQuad[0].y)
 )/P;
 const useAvg=multiSample&&pxPerMod>=2.8;
 const d=useAvg?0.22:0;
 const tmp=new Float32Array(3);
 for(let y=0;y<N;y++){
  const mv=y-PAD+0.5+subShiftV;
  for(let x=0;x<N;x++){
   const mu=x-PAD+0.5+subShiftU;
   const off=(y*N+x)*3;
   if(!useAvg){
    const pt=proj(mu/P,mv/P);
    sampleRgb(rgba,W,H,pt.x,pt.y,buf,off);
   }else{
    let r=0,g=0,b=0;
    const pts=[[0,0],[-d,0],[d,0],[0,-d],[0,d]];
    for(let k=0;k<5;k++){
     const pt=proj((mu+pts[k][0])/P,(mv+pts[k][1])/P);
     sampleRgb(rgba,W,H,pt.x,pt.y,tmp,0);
     const wt=k===0?2:1;
     r+=tmp[0]*wt;g+=tmp[1]*wt;b+=tmp[2]*wt;
    }
    buf[off]=r/6;buf[off+1]=g/6;buf[off+2]=b/6;
   }
  }
 }
 const swatches=new Float32Array(8*3);
 for(let s=0;s<8;s++){
  const [u0,v0]=TILE_SWATCHES[s];
  let r=0,g=0,b=0;
  for(const dv of [-0.25,0.25])for(const du of [-0.25,0.25]){
   const pt=proj((u0+1.0+du+subShiftU)/P,(v0+1.0+dv+subShiftV)/P);
   sampleRgb(rgba,W,H,pt.x,pt.y,tmp,0);
   r+=tmp[0];g+=tmp[1];b+=tmp[2];
  }
  swatches[s*3]=r*0.25;swatches[s*3+1]=g*0.25;swatches[s*3+2]=b*0.25;
 }
 return {buf,swatches,N,PAD,pxPerMod};
}
function unmixTile(sampled,colorMode){
 if(typeof V5_HOOK!=='undefined'&&V5_HOOK)return unmixTileV5(sampled,colorMode,V5_HOOK);
 const {buf,swatches,N,PAD}=sampled;
 const M=N*N;
 const uR=new Float32Array(M), uG=new Float32Array(M), uB=new Float32Array(M);
 if(colorMode===0){
  let lo=0, hi=0, ln=0, hn=0;
  for(let s=0;s<8;s++){
   const y=0.299*swatches[s*3]+0.587*swatches[s*3+1]+0.114*swatches[s*3+2];
   if(swatchColor(TILE_SWATCHES[s][2],0)===0){lo+=y;ln++;}else{hi+=y;hn++;}
  }
  lo/=Math.max(1,ln); hi/=Math.max(1,hn);
  const mid=(lo+hi)*0.5, half=Math.max(12,(hi-lo)*0.5);
  for(let i=0;i<M;i++){
   const y=0.299*buf[i*3]+0.587*buf[i*3+1]+0.114*buf[i*3+2];
   const v=(mid-y)/half;
   uR[i]=uG[i]=uB[i]=v;
  }
  return {uR,uG,uB};
 }
 const A=Array.from({length:4},()=>new Float64Array(4));
 const bR=new Float64Array(4), bG=new Float64Array(4), bB=new Float64Array(4);
 for(let s=0;s<8;s++){
  const ci=TILE_SWATCHES[s][2];
  const f=[swatches[s*3]/255,swatches[s*3+1]/255,swatches[s*3+2]/255,1];
  const tR=((ci>>2)&1)?-1:1, tG=((ci>>1)&1)?-1:1, tB=(ci&1)?-1:1;
  for(let i=0;i<4;i++){
   bR[i]+=f[i]*tR;bG[i]+=f[i]*tG;bB[i]+=f[i]*tB;
   for(let j=0;j<4;j++)A[i][j]+=f[i]*f[j];
  }
 }
 for(let i=0;i<3;i++)A[i][i]+=1e-4;
 A[3][3]+=1e-6;
 const cloneA=()=>A.map(r=>r.slice());
 const wR=solveLinear(cloneA(),bR,4);
 const wG=solveLinear(cloneA(),bG,4);
 const wB=solveLinear(cloneA(),bB,4);
 if(!wR||!wG||!wB){
  for(let i=0;i<M;i++){uR[i]=1-buf[i*3]/127.5;uG[i]=1-buf[i*3+1]/127.5;uB[i]=1-buf[i*3+2]/127.5;}
  return {uR,uG,uB};
 }
 for(let i=0;i<M;i++){
  const r=buf[i*3]/255, g=buf[i*3+1]/255, b=buf[i*3+2]/255;
  uR[i]=wR[0]*r+wR[1]*g+wR[2]*b+wR[3];
  uG[i]=wG[0]*r+wG[1]*g+wG[2]*b+wG[3];
  uB[i]=wB[0]*r+wB[1]*g+wB[2]*b+wB[3];
 }
 return {uR,uG,uB};
}
function measurePilotStats(planes,colorMode,N,PAD,tmap){
 const {uR,uG,uB}=planes, {pilotU,pilotV,pilotSeed}=tmap;
 // Huber-weighted robust noise estimator: localized scratches/stains on spiral pilots are automatically downweighted!
 let eR=0, eG=0, eB=0, wSum=0, corr=0;
 for(let i=0;i<TILE_PILOTS;i++){
  const k=(pilotV[i]+PAD)*N+(pilotU[i]+PAD);
  const c=pilotColor(pilotSeed[i],colorMode);
  const tR=((c>>2)&1)?-1:1, tG=((c>>1)&1)?-1:1, tB=(c&1)?-1:1;
  const dR=uR[k]-tR, dG=uG[k]-tG, dB=uB[k]-tB;
  const e2=dR*dR+dG*dG+dB*dB;
  const wt=e2>1.5?1/(1+(e2-1.5)*2.0):1.0;
  eR+=wt*dR*dR;eG+=wt*dG*dG;eB+=wt*dB*dB;wSum+=wt;
  corr+=uR[k]*tR+uG[k]*tG+uB[k]*tB;
 }
 const denom=Math.max(16,wSum);
 const clampV=v=>Math.max(0.06,Math.min(4.0,v/denom));
 return {vR:clampV(eR),vG:clampV(eG),vB:clampV(eB),corr:corr/(TILE_PILOTS*3)};
}
function logAdd(a,b){return a>b?a+Math.log1p(Math.exp(b-a)):b+Math.log1p(Math.exp(a-b))}
function demapTileLlrs(planes,stats,colorMode,N,PAD,tmap){
 const llrs=_demapTileLlrsCore(planes,stats,colorMode,N,PAD,tmap);
 // Gate repetition-ext fusion to clean channels: outermost ext modules are blur-vulnerable,
 // so under heavy ISI we skip them (v5 falls back to v4-equivalent -> never regresses).
 if(typeof V5_HOOK!=='undefined'&&V5_HOOK&&tmap===V5_HOOK&&(stats.vR+stats.vG+stats.vB)/3<0.15){
  const nCw=colorMode+1,scl=2/Math.max(0.06,(stats.vR+stats.vG+stats.vB)/3);
  for(let j=0;j<LDPC_EXT;j++){const m=LDPC_N+j,k=(tmap.dataV[m]+PAD)*N+(tmap.dataU[m]+PAD);
   const v=colorMode===1?(planes.uG[k]+planes.uB[k])*0.5:(planes.uR[k]+planes.uG[k]+planes.uB[k])/3;
   llrs[j%nCw][EXT_POS[j]]+=v*scl;}
 }
 return llrs;
}
function _demapTileLlrsCore(planes,stats,colorMode,N,PAD,tmap){
 const {uR,uG,uB}=planes, {dataU,dataV}=tmap;
 const sR=2/stats.vR, sG=2/stats.vG, sB=2/stats.vB;
 const nCw=colorMode+1;
 const llrs=Array.from({length:nCw},()=>new Float32Array(LDPC_N));
 if(colorMode===0){
  const out=llrs[0];
  for(let m=0;m<LDPC_N;m++)out[m]=uG[(dataV[m]+PAD)*N+(dataU[m]+PAD)]*sG;
  return llrs;
 }
 if(colorMode===1){
  const l0=llrs[0], l1=llrs[1];
  for(let m=0;m<LDPC_N;m++){
   const k=(dataV[m]+PAD)*N+(dataU[m]+PAD);
   const r=uR[k]*sR*0.5, g=uG[k]*sG*0.5, b=uB[k]*sB*0.5;
   // CMYK Regular Tetrahedron [0(000 K), 5(101 M), 6(110 Y), 3(011 C)] (+3 dB min Euclidean distance!)
   const s00=r+g+b, s01=-r+g-b, s10=-r-g+b, s11=r-g-b;
   const b0=logAdd(s00,s01)-logAdd(s10,s11);
   const b1=logAdd(s00,s10)-logAdd(s01,s11);
   if(m&1){l1[m]=b0;l0[m]=b1;}else{l0[m]=b0;l1[m]=b1;}
  }
  return llrs;
 }
 const [l0,l1,l2]=llrs;
 for(let m=0;m<LDPC_N;m++){
  const k=(dataV[m]+PAD)*N+(dataU[m]+PAD);
  const r=uR[k]*sR, g=uG[k]*sG, b=uB[k]*sB, r0=m%3;
  if(r0===0){l0[m]=r;l1[m]=g;l2[m]=b;}
  else if(r0===1){l1[m]=r;l2[m]=g;l0[m]=b;}
  else{l2[m]=r;l0[m]=g;l1[m]=b;}
 }
 return llrs;
}
function wienerEqualize(planes,colorMode,N,PAD,tmap,extended=false){
 const {uR,uG,uB}=planes;
 const known=tmap.getKnown(colorMode);
 const spOffs=extended
  ?[[0,0],[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1],[-2,0],[2,0],[0,-2],[0,2]]
  :[[0,0],[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
 const nSp=spOffs.length, cross=colorMode>0?2:0, F=nSp+cross+3;
 const feat=new Float64Array(F);
 const fitChannel=(primary,o1,o2,targetKey)=>{
  const A=Array.from({length:F},()=>new Float64Array(F)), rhs=new Float64Array(F);
  for(let p=0;p<known.length;p++){
   const m=known[p], cx=m.u+PAD, cy=m.v+PAD, ck=cy*N+cx;
   for(let j=0;j<nSp;j++){
    const sx=cx+spOffs[j][0], sy=cy+spOffs[j][1];
    feat[j]=(sx>=0&&sy>=0&&sx<N&&sy<N)?primary[sy*N+sx]:0;
   }
   if(cross){feat[nSp]=o1[ck];feat[nSp+1]=o2[ck];}
   feat[F-3]=(m.u-22.5)/23; feat[F-2]=(m.v-22.5)/23; feat[F-1]=1;
   const tgt=m[targetKey];
   for(let i=0;i<F;i++){rhs[i]+=feat[i]*tgt;for(let j=i;j<F;j++)A[i][j]+=feat[i]*feat[j];}
  }
  const lam=extended?3.2:1.6;
  for(let i=0;i<F;i++){A[i][i]+=i>=F-3?0.2:lam;for(let j=0;j<i;j++)A[i][j]=A[j][i];}
  const w=solveLinear(A,rhs,F);
  if(!w)return primary;
  const out=new Float32Array(N*N);
  for(let v=0;v<TILE_PITCH;v++){
   const cy=v+PAD, gv=(v-22.5)/23;
   for(let u=0;u<TILE_PITCH;u++){
    const cx=u+PAD, ck=cy*N+cx;
    let acc=w[F-1]+w[F-3]*((u-22.5)/23)+w[F-2]*gv;
    for(let j=0;j<nSp;j++)acc+=w[j]*primary[(cy+spOffs[j][1])*N+(cx+spOffs[j][0])];
    if(cross)acc+=w[nSp]*o1[ck]+w[nSp+1]*o2[ck];
    out[ck]=acc;
   }
  }
  return out;
 };
 if(colorMode===0){const eq=fitChannel(uG,uR,uB,'tG');return {uR:eq,uG:eq,uB:eq};}
 return {uR:fitChannel(uR,uG,uB,'tR'),uG:fitChannel(uG,uR,uB,'tG'),uB:fitChannel(uB,uR,uG,'tB')};
}
function turboEqualizeDecode(obsPlanes,initPlanes,colorMode,ldpcRate,N,PAD,tmap){
 const nCw=colorMode+1, known=tmap.getKnown(colorMode), {dataU,dataV}=tmap;
 const nbOffs=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1],[-2,0],[2,0],[0,-2],[0,2]];
 const nNb=nbOffs.length;
 let curPlanes=initPlanes;
 for(let turbo=0;turbo<2;turbo++){
  const st=measurePilotStats(curPlanes,colorMode,N,PAD,tmap);
  const llrs=demapTileLlrs(curPlanes,st,colorMode,N,PAD,tmap);
  const cwBytes=LDPC_INFO_BYTES[ldpcRate];
  const buf=new B(nCw*cwBytes), softPosts=[];
  let allOk=true, iters=0;
  for(let w=0;w<nCw;w++){
   const d=ldpcDecode(llrs[w],ldpcRate,26,true);
   softPosts.push(d.post);
   if(d.bytes){buf.set(d.bytes,w*cwBytes);iters+=d.iters;}
   else allOk=false;
  }
  if(allOk){
   const dv=view(buf);
   if(dv.getUint32(6)===qlyphTileCrc(buf,colorMode,ldpcRate)){
    const shortId=dv.getUint16(0), slot=dv.getUint16(2), k=dv.getUint16(4);
    const symSize=tileSymSize(colorMode,ldpcRate);
    if(k>=1&&k<=1024&&slot<4*k+32&&Math.floor(slot/stripes(k))-groupLen(k,slot%stripes(k))<192){
     return {optical:true,shortId,id:shortId.toString(16).padStart(4,'0'),k,slot,symSize,colorMode,ldpcRate,part:buf.slice(TILE_HDR),err:iters,deblur:true,turbo:true};
    }
   }
  }
  // Early-abort Turbo ISI if iteration 0 soft posteriors collapsed near zero (pure unreadable blur/noise):
  let meanAbs=0;
  for(let w=0;w<nCw;w++){const sp=softPosts[w];for(let i=0;i<LDPC_N;i+=4)meanAbs+=Math.abs(sp[i]);}
  meanAbs/=nCw*(LDPC_N>>2);
  if(meanAbs<1.05)return null;
  const xR=new Float32Array(N*N), xG=new Float32Array(N*N), xB=new Float32Array(N*N);
  for(let m=0;m<LDPC_N;m++){
   const k=(dataV[m]+PAD)*N+(dataU[m]+PAD);
   if(colorMode===0){const e=Math.tanh(softPosts[0][m]*0.45);xR[k]=xG[k]=xB[k]=e;}
   else if(colorMode===1){
    const p0=softPosts[m&1][m], p1=softPosts[(m+1)&1][m];
    const eG=Math.tanh(p0*0.45), eB=Math.tanh(p1*0.45);
    // Exact closed-form expected (tR,tG,tB) for CMYK Regular Tetrahedron [0(000 K),5(101 M),6(110 Y),3(011 C)]: tR = tG * tB!
    xR[k]=eG*eB; xG[k]=eG; xB[k]=eB;
   }else{
    const r0=m%3;
    xR[k]=Math.tanh(softPosts[r0][m]*0.45);
    xG[k]=Math.tanh(softPosts[(r0+1)%3][m]*0.45);
    xB[k]=Math.tanh(softPosts[(r0+2)%3][m]*0.45);
   }
  }
  for(let p=0;p<known.length;p++){const km=known[p], k=(km.v+PAD)*N+(km.u+PAD);xR[k]=km.tR;xG[k]=km.tG;xB[k]=km.tB;}
  const cancelChannel=(obs,xHat)=>{
   const F=nNb+2, A=Array.from({length:F},()=>new Float64Array(F)), rhs=new Float64Array(F), f=new Float64Array(F);
   for(let v=0;v<TILE_PITCH;v++){
    const cy=v+PAD;
    for(let u=0;u<TILE_PITCH;u++){
     const cx=u+PAD, ck=cy*N+cx;
     f[0]=xHat[ck];
     for(let j=0;j<nNb;j++)f[1+j]=xHat[(cy+nbOffs[j][1])*N+(cx+nbOffs[j][0])];
     f[F-1]=1;
     const y=obs[ck];
     for(let i=0;i<F;i++){rhs[i]+=f[i]*y;for(let j=i;j<F;j++)A[i][j]+=f[i]*f[j];}
    }
   }
   for(let i=0;i<F;i++){A[i][i]+=1.0;for(let j=0;j<i;j++)A[i][j]=A[j][i];}
   const h=solveLinear(A,rhs,F);
   if(!h||h[0]<0.12)return obs;
   const clean=new Float32Array(N*N), invH0=1/h[0];
   for(let v=0;v<TILE_PITCH;v++){
    const cy=v+PAD;
    for(let u=0;u<TILE_PITCH;u++){
     const cx=u+PAD, ck=cy*N+cx;
     let isi=h[F-1];
     for(let j=0;j<nNb;j++)isi+=h[1+j]*xHat[(cy+nbOffs[j][1])*N+(cx+nbOffs[j][0])];
     clean[ck]=(obs[ck]-isi)*invH0;
    }
   }
   return clean;
  };
  if(colorMode===0){const eq=cancelChannel(obsPlanes.uG,xG);curPlanes={uR:eq,uG:eq,uB:eq};}
  else curPlanes={uR:cancelChannel(obsPlanes.uR,xR),uG:cancelChannel(obsPlanes.uG,xG),uB:cancelChannel(obsPlanes.uB,xB)};
 }
 const stF=measurePilotStats(curPlanes,colorMode,N,PAD,tmap);
 const finalRes=unpackOpticalTile(demapTileLlrs(curPlanes,stF,colorMode,N,PAD,tmap),colorMode,ldpcRate,36);
 if(finalRes){finalRes.deblur=true;finalRes.turbo=true;}
 return finalRes;
}
function decodeTileFromQuad(rgba,W,H,tileQuad,colorMode,ldpcRate,tmap,allowHeavy=true,meta=null){
 const s1=(meta&&meta.s1)||sampleTileRgb(rgba,W,H,tileQuad,0,0,true);
 if(!s1)return null;
 const p1=(meta&&meta.p1)||unmixTile(s1,colorMode);
 const st1=(meta&&meta.st1)||measurePilotStats(p1,colorMode,s1.N,s1.PAD,tmap);
 if(meta){meta.s1=s1;meta.p1=p1;meta.st1=st1;}
 if(!allowHeavy){
  // Skip wasted 28-iter LDPC on completely dead/blank tiles (e.g. cropped corner or solid glare)
  if(st1.corr<0.025)return null;
  return unpackOpticalTile(demapTileLlrs(p1,st1,colorMode,s1.N,s1.PAD,tmap),colorMode,ldpcRate,28);
 }
 if(!meta){
  const resFast=unpackOpticalTile(demapTileLlrs(p1,st1,colorMode,s1.N,s1.PAD,tmap),colorMode,ldpcRate,28);
  if(resFast)return resFast;
 }
 // Dead/blank patch check (cropped black corner / clipped white glare): flat luminance & ~0 pilot correlation -> instant cutoff!
 if(st1.corr<0.025){
  let mn=1e9,mx=-1e9;const ug=p1.uG;
  for(let i=0;i<ug.length;i+=7){const v=ug[i];if(v<mn)mn=v;if(v>mx)mx=v;}
  if(mx-mn<0.35){if(meta)meta.postCorr=0;return null;}
 }
 const s2=s1.pxPerMod>=2.8?sampleTileRgb(rgba,W,H,tileQuad,0,0,false):s1;
 const p2=s2===s1?p1:unmixTile(s2,colorMode);
 const eq3=wienerEqualize(p2,colorMode,s2.N,s2.PAD,tmap,false);
 const st3=measurePilotStats(eq3,colorMode,s2.N,s2.PAD,tmap);
 if(meta)meta.postCorr=st3.corr;
 let res=unpackOpticalTile(demapTileLlrs(eq3,st3,colorMode,s2.N,s2.PAD,tmap),colorMode,ldpcRate,34,true);
 if(res){res.deblur=true;return res;}
 // Shannon pilot-correlation cutoff: if post-Wiener correlation on the 136 known Fibonacci pilots
 // is still <0.14 (effective SNR < -8 dB -> unreadable extreme blur), skip heavy Turbo-ISI unless
 // a quick 4-cardinal sub-pixel shift recovers pilot lock!
 const allowTurbo=!meta||meta.allowTurbo!==false;
 const shiftList=st3.corr<0.14
  ?[[-0.28,0],[0.28,0],[0,-0.28],[0,0.28]]
  :[[-0.28,0],[0.28,0],[0,-0.28],[0,0.28],[-0.25,-0.25],[0.25,0.25],[-0.25,0.25],[0.25,-0.25]];
 if(st3.corr>=0.14&&allowTurbo&&QLYPH_TURBO_BUDGET>0){
  QLYPH_TURBO_BUDGET--;
  const eq5=wienerEqualize(p2,colorMode,s2.N,s2.PAD,tmap,true);
  res=turboEqualizeDecode(p2,eq5,colorMode,ldpcRate,s2.N,s2.PAD,tmap);
  if(meta)meta.usedTurbo=true;
  if(res)return res;
 }
 let bestShift=[0,0], bestCorr=st1.corr, bestSamp=s2, bestUnm=p2;
 for(const [du,dv] of shiftList){
  const ss=sampleTileRgb(rgba,W,H,tileQuad,du,dv,false);
  if(!ss)continue;
  const uu=unmixTile(ss,colorMode);
  const st=measurePilotStats(uu,colorMode,ss.N,ss.PAD,tmap);
  if(st.corr>bestCorr){bestCorr=st.corr;bestShift=[du,dv];bestSamp=ss;bestUnm=uu;}
 }
 // Only run expensive post-shift Wiener + Turbo when the shift genuinely improves pilot correlation!
 if((bestShift[0]||bestShift[1])&&bestCorr>st1.corr+0.03&&(st3.corr>=0.14||bestCorr>=0.18)){
  const eqS3=wienerEqualize(bestUnm,colorMode,bestSamp.N,bestSamp.PAD,tmap,false);
  const stS3=measurePilotStats(eqS3,colorMode,bestSamp.N,bestSamp.PAD,tmap);
  if(meta&&stS3.corr>meta.postCorr)meta.postCorr=stS3.corr;
  res=unpackOpticalTile(demapTileLlrs(eqS3,stS3,colorMode,bestSamp.N,bestSamp.PAD,tmap),colorMode,ldpcRate,36,true);
  if(res){res.deblur=true;return res;}
  if(stS3.corr>=0.14&&allowTurbo&&QLYPH_TURBO_BUDGET>0){
   QLYPH_TURBO_BUDGET--;
   const eqS5=wienerEqualize(bestUnm,colorMode,bestSamp.N,bestSamp.PAD,tmap,true);
   res=turboEqualizeDecode(bestUnm,eqS5,colorMode,ldpcRate,bestSamp.N,bestSamp.PAD,tmap);
   if(meta)meta.usedTurbo=true;
   if(res)return res;
  }
 }
 // ---- Qlyph-MAX fallbacks: physical print model, BICM-ID, Quantum-Ising/Potts + Simulated Bifurcation ----
 // Gate on measured degradation so clean tiles keep the fast baseline path (no runtime regression).
 const baseUnm=bestUnm||p2, baseSamp=bestSamp||s2;
 const degraded=st1.vR>0.20||st1.vG>0.20||st1.vB>0.20;
 if(QLYPH_EXTREME_MODE&&degraded&&QLYPH_HEAVY_BUDGET>0&&typeof unmixTilePhysical==='function'){
  const ph=unmixTilePhysical(baseSamp,colorMode,tmap);
  if(ph){
   const stPh=measurePilotStats(ph,colorMode,baseSamp.N,baseSamp.PAD,tmap);
   res=unpackOpticalTile(demapTileLlrs(ph,stPh,colorMode,baseSamp.N,baseSamp.PAD,tmap),colorMode,ldpcRate,32);
   if(res){res.physical=true;return res;}
   const eqPh=wienerEqualize(ph,colorMode,baseSamp.N,baseSamp.PAD,tmap,true);
   res=unpackOpticalTile(demapTileLlrs(eqPh,measurePilotStats(eqPh,colorMode,baseSamp.N,baseSamp.PAD,tmap),colorMode,baseSamp.N,baseSamp.PAD,tmap),colorMode,ldpcRate,34,true);
   if(res){res.physical=true;res.deblur=true;return res;}
   if(QLYPH_HEAVY_BUDGET>0&&typeof isingDecodeTile==='function'){QLYPH_HEAVY_BUDGET--;res=isingDecodeTile(ph,colorMode,ldpcRate,baseSamp.N,baseSamp.PAD,tmap);if(res){res.physical=true;return res;}}
  }
 }
 if(QLYPH_EXTREME_MODE&&degraded&&QLYPH_HEAVY_BUDGET>0&&typeof bicmIdDecode==='function'){
  QLYPH_HEAVY_BUDGET--;
  res=bicmIdDecode(baseUnm,colorMode,ldpcRate,baseSamp.N,baseSamp.PAD,tmap);
  if(res)return res;
 }
 if(QLYPH_EXTREME_MODE&&degraded&&QLYPH_HEAVY_BUDGET>0&&typeof isingDecodeTile==='function'){
  QLYPH_HEAVY_BUDGET--;
  res=isingDecodeTile(baseUnm,colorMode,ldpcRate,baseSamp.N,baseSamp.PAD,tmap,{sbSteps:60});
  if(res)return res;
 }
 // Equalizzatore Tensor-Network MPS riga-per-riga (chi=q^2): ultimo fallback heavy gated (never worse).
 if(QLYPH_EXTREME_MODE&&degraded&&QLYPH_HEAVY_BUDGET>0&&typeof tnEqualizeTile==='function'&&TNET_CFG.enabled){
  QLYPH_HEAVY_BUDGET--;
  res=tnEqualizeTile(baseUnm,colorMode,ldpcRate,baseSamp.N,baseSamp.PAD,tmap);
  if(res)return res;
 }
 return null;
}
async function scanPixels(img,collector,progress=()=>{},opts={}){
 if(typeof wasmCoreInit==='function'&&typeof QLYPH_WASM_CFG!=='undefined'&&QLYPH_WASM_CFG.enabled&&!QLYPH_WASM_CFG.ready)await wasmCoreInit();
 if(!opts._radarPass){
  QLYPH_HEAVY_BUDGET=5; // bound heavy Ising/BICM fallbacks per scan
  QLYPH_TURBO_BUDGET=24; // bound heavy Turbo-ISI retries across all passes so unreadable blur fails crisply!
  if(typeof QLYPH_OSD_CFG!=='undefined'){QLYPH_OSD_CFG.budget=24;QLYPH_OSD_CFG.rescues=0;} // bound deterministic BP-OSD fallbacks per scan
 }
 const W=img.width, H=img.height, rgba=img.data;
 const Y0=new Uint8Array(W*H);
 for(let i=0,j=0;i<Y0.length;i++,j+=4)Y0[i]=(77*rgba[j]+150*rgba[j+1]+29*rgba[j+2])>>8;
 const isComplete=()=>collector.k&&collector.have===collector.k;
 let res={anchors:0,quads:0,found:0,deblurred:0,board:0}, totalMarks=0;
 const triedBoards=[];

 const runOnPlane=async(Y,allowSpiral=false)=>{
  const tryDecodeBoard=async(brd)=>{
   if(!brd)return {anchors:0,quads:0,found:0,deblurred:0,board:0};
   const {gridIdx,cols,rows,colorMode,ldpcRate}=brd;
   const {nodes,matched}=buildAnchorMesh(Y,W,H,brd);
   // Deduplicate across Pass 1/2/3: sampleTileRgb reads rgba (not Y), so if this exact board quad was already
   // decoded and anchor count did not improve meaningfully, skip redundant heavy re-decoding!
   for(const tb of triedBoards){
    const ancSlack=Math.max(3,Math.floor((cols+1)*(rows+1)*0.08));
    if(tb.gridIdx===gridIdx&&tb.colorMode===colorMode&&tb.ldpcRate===ldpcRate&&matched<=tb.matched+ancSlack){
     let maxD=0;
     for(let i=0;i<4;i++){const d=Math.hypot(brd.quad[i].x-tb.quad[i].x,brd.quad[i].y-tb.quad[i].y);if(d>maxD)maxD=d;}
     if(maxD<18)return {anchors:matched,quads:cols*rows,found:0,deblurred:0,board:cols,cols,rows,colorMode,ldpcRate};
    }
   }
   triedBoards.push({gridIdx,colorMode,ldpcRate,matched,quad:brd.quad});
   const maps=getBoardTileMaps(gridIdx);
   const total=cols*rows;
   let found=0, deblurred=0;
   let sameBoard=!!(QLYPH_LAST_SCAN&&QLYPH_LAST_SCAN.shortId!=null&&collector.id&&collector.optical&&collector.shortId===QLYPH_LAST_SCAN.shortId&&QLYPH_LAST_SCAN.cols===cols&&QLYPH_LAST_SCAN.rows===rows&&QLYPH_LAST_SCAN.colorMode===colorMode&&QLYPH_LAST_SCAN.ldpcRate===ldpcRate);
   const failed=[];
   for(let ty=0;ty<rows;ty++){
    for(let tx=0;tx<cols;tx++){
     if(sameBoard&&collector.seen){
      const sl=tileSlotAt(tx,ty,cols,rows);
      if(sl<collector.seen.length&&collector.seen[sl])continue;
     }
     const q=[nodes[ty][tx],nodes[ty][tx+1],nodes[ty+1][tx+1],nodes[ty+1][tx]];
     const tmap=maps[ty*cols+tx];
     const meta={};
     const tile=decodeTileFromQuad(rgba,W,H,q,colorMode,ldpcRate,tmap,false,meta);
     if(tile){
      if(collector.add(tile)){found++;if(collector.shortId===tile.shortId)sameBoard=true;}
     }else failed.push({q,tmap,meta,corr:meta.st1?meta.st1.corr:-1});
    }
    progress((ty+1)/(rows*2));
    await delay();
    if(isComplete())break;
   }
   if(!isComplete()&&failed.length&&!QLYPH_SPIRAL_MODE){
    // Priority-queue failed tiles by descending pilot correlation so recoverable shadowed tiles
    // finish BEFORE dead/cropped/glare tiles (enabling instant early stop once have == k!).
    failed.sort((a,b)=>b.corr-a.corr);
    let consecFail=0, consecHopeless=0, turboLeft=Math.min(32,failed.length);
    for(let i=0;i<failed.length;i++){
     // Single-shot mathematical impossibility cutoff: even if every remaining tile passed, have < k!
     if(opts.singleShot&&collector.k>0&&collector.have+(failed.length-i)<collector.k)break;
     const f=failed[i];
     f.meta.allowTurbo=turboLeft>0;
     f.meta.usedTurbo=false;
     const tile=decodeTileFromQuad(rgba,W,H,f.q,colorMode,ldpcRate,f.tmap,true,f.meta);
     if(f.meta.usedTurbo)turboLeft--;
     if(tile){
      if(collector.add(tile))found++;
      if(tile.deblur)deblurred++;
      consecFail=0;consecHopeless=0;
     }else{
      consecFail++;
      if((f.meta.postCorr??0)<0.22)consecHopeless++;
      // Because failed[] is sorted by highest pilot SNR first:
      // - if top-6 cleanest tiles fail with post-Wiener corr <0.22 and 0 tiles found, abort unreadable board!
      // - if 14 consecutive decreasing-SNR tiles fail heavy decode, lower-SNR tiles cannot recover either!
      if((consecHopeless>=6&&found===0)||consecFail>=14)break;
     }
     if(i%4===3){progress(0.5+0.5*(i+1)/failed.length);await delay();}
     if(isComplete())break;
    }
   }
   QLYPH_LAST_SCAN={board:brd,nodes,maps,failed,rgba,W,H,colorMode,ldpcRate,cols,rows,shortId:collector.shortId};
   return {anchors:matched,quads:total,found,deblurred,board:cols,cols,rows,colorMode,ldpcRate};
  };
  const qList=detectFrameQuads(Y,null,W,H);
  totalMarks+=qList.length;
  for(const brd of findMacroBoards(Y,W,H,qList)){
   const r0=await tryDecodeBoard(brd);
   if(r0.found>res.found)res=r0;
   if(isComplete())return true;
  }
  if(!res.found&&!res.board&&typeof scanNanoFromQuads==='function'){
   const nanoRes=await scanNanoFromQuads(rgba,Y,W,H,qList,collector);
   if(nanoRes){
    collector.setNano(nanoRes);
    res={anchors:0,quads:1,found:1,deblurred:nanoRes.deblur?1:0,board:1,nano:true,grid:nanoRes.grid,colorMode:nanoRes.colorMode,polarList:nanoRes.polarList||1,fusedShots:nanoRes.fusedShots||0};
    return true;
   }
  }
  // Log-Polar Radar fallback: lock the Golden Spiral even with the perimeter frame burnt/cropped.
  // Spiral fallback only helps on SHARP frameless captures (cropped/burnt frame), not on blur.
  let sharp=0;
  if(allowSpiral&&!isComplete()&&res.anchors===0){
   let g=0,n=0;
   for(let y=2;y<H-2;y+=3)for(let x=2;x<W-2;x+=3){const i=y*W+x;g+=Math.abs(Y[i]-Y[i+1])+Math.abs(Y[i]-Y[i+W]);n++;}
   sharp=n?g/n:0;
  }
  if(allowSpiral&&!isComplete()&&res.anchors===0&&sharp>11&&typeof spiralFallbackQuads==='function'){
   QLYPH_SPIRAL_MODE=true;
   const fb=spiralFallbackQuads(Y,W,H,{maxGrids:4,nRot:24});
   totalMarks+=fb.macro.length;
   if(fb.macro.length){
    for(const brd of findMacroBoards(Y,W,H,fb.macro)){
     const r0=await tryDecodeBoard(brd);
     if(r0.found>res.found)res={...r0,spiralLock:true};
     if(isComplete()){QLYPH_SPIRAL_MODE=false;return true;}
    }
   }
   QLYPH_SPIRAL_MODE=false;
  }
  return isComplete();
 };

 // Pass 1: native untouched luminance (cleanest on normal photos & dark-background extreme-tilt captures like S2!).
 await runOnPlane(Y0,true);
 // Note: decodeTileFromQuad reads `rgba`, not `Y`. If Pass 1 ALREADY locked the board's anchor mesh strongly (>=60%),
 // Pass 2 (contrast-stretched Y) and Pass 3 (sharpened Y) would only re-sample the identical rgba tiles.
 const strongLock=res.board>0&&res.anchors>=Math.max(4,Math.floor((res.cols+1)*(res.rows+1)*0.6));
 // Pass 2: percentile contrast stretch fallback ONLY if incomplete and not already strongly locked!
 if(!isComplete()&&!strongLock&&!opts._fastProbe){
  const hist=new Uint32Array(256);
  for(let i=0;i<Y0.length;i+=5)hist[Y0[i]]++;
  let lo=0, hi=255, want=Y0.length/250, acc=0;
  while(lo<160&&(acc+=hist[lo])<want)lo++;
  acc=0; while(hi>95&&(acc+=hist[hi])<want)hi--;
  if(hi-lo>=28&&(lo>22||hi<232)){
   const Ys=new Uint8Array(Y0.length), lut=new Uint8Array(256), invSpan=245/(hi-lo);
   for(let v=0;v<256;v++)lut[v]=Math.max(0,Math.min(255,Math.round((v-lo)*invSpan+5)));
   for(let i=0;i<Y0.length;i++)Ys[i]=lut[Y0[i]];
   await runOnPlane(Ys);
  }
 }
 // Pass 3: sharpened fallback for extreme 5px+ blur (when frame/anchors were not already cleanly locked)!
 if(!isComplete()&&!strongLock&&!opts._fastProbe){
  await runOnPlane(sharpenPlane(Y0,W,H,1.8));
 }
 // Pass 4 (last resort): Quantum-Ising / BICM-ID / physical decoders on the best board's failed tiles only.
 if(opts.extreme&&!isComplete()&&QLYPH_LAST_SCAN&&QLYPH_LAST_SCAN.failed&&QLYPH_LAST_SCAN.failed.length){
  QLYPH_EXTREME_MODE=true; QLYPH_HEAVY_BUDGET=8;
  const LS=QLYPH_LAST_SCAN;
  for(let i=0;i<LS.failed.length&&QLYPH_HEAVY_BUDGET>0;i++){
   const f=LS.failed[i];
   const tile=decodeTileFromQuad(LS.rgba,LS.W,LS.H,f.q,LS.colorMode,LS.ldpcRate,f.tmap,true);
   if(tile&&collector.add(tile))res.found++;
   if(isComplete())break;
  }
  QLYPH_EXTREME_MODE=false;
 }
 // Pass 5 (last resort): Spiral Radar 3D cylinder unwarp & directional motion-blur deconvolution.
 if(!isComplete()&&!opts._radarPass&&typeof scanPixelsRadar==='function'){
  const rad=await scanPixelsRadar(img,collector,progress,{...opts,_radarPass:true});
  if(rad&&rad.found>res.found)res={...res,...rad};
 }
 progress(1);
 return {marks:totalMarks,...res};
}
async function scanFile(file,collector,progress=()=>{},opts={}){
 requireOk(file.size<150*1024*1024,'Immagine troppo grande per questo browser.');
 if(await nativeRead(file,collector,progress))return {found:1,native:true};
 const img=await createImageBitmap(file);
 try{
  const c=document.createElement('canvas');
  const s=Math.min(1,Math.sqrt(18000000/(img.width*img.height)),6000/Math.max(img.width,img.height));
  c.width=Math.floor(img.width*s);c.height=Math.floor(img.height*s);
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);
  ctx.drawImage(img,0,0,c.width,c.height);
  return await scanPixels(ctx.getImageData(0,0,c.width,c.height),collector,progress,opts);
 }finally{img.close();}
}