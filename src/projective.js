// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph-ULTRA2 #6b — Invariante proiettivo (birapporto) + unwarp senza frame dritto.
// L'omografia dai 4 angoli (quadHomography) muore se 2-3 lati sono deformati/tagliati (lattina,
// bottiglia, tessuto). Qui: (a) omografia DLT normalizzata + RANSAC/IRLS dai NODI INTERNI della
// spirale (logpolar/spiralradar già li localizzano): nessun angolo richiesto; (b) fit proiettivo 1D
// per braccio della spirale via birapporto (cross-ratio): il birapporto di 4 nodi collineari è
// INVARIANTE sotto ogni proiettività → misura la distorsione radiale del cilindro anche quando il
// bordo è gone, e raffinando R stimato da spiralCurvatureFit.
// Decoder-side ONLY: nessun cambio al wire format.

function crossRatio1d(a,b,c,d){return ((a-c)*(b-d))/((a-d)*(b-c));}
function applyH(H,x,y){
 const w=H[6]*x+H[7]*y+H[8];
 return {x:(H[0]*x+H[1]*y+H[2])/w,y:(H[3]*x+H[4]*y+H[5])/w};
}
// DLT normalizzato (Hartley): src/dst array di {x,y}, ≥4 punti. Ritorna H 3×3 row-major o null.
function homographyDLT(src,dst,weights=null){
 const n=src.length;if(n<4||dst.length!==n)return null;
 const norm=(pts)=>{
  let cx=0,cy=0;for(const p of pts){cx+=p.x;cy+=p.y;}cx/=n;cy/=n;
  let s=0;for(const p of pts)s+=Math.hypot(p.x-cx,p.y-cy);s/=n;
  const sc=Math.SQRT2/Math.max(1e-9,s);
  return {T:[sc,0,-sc*cx,0,sc,-sc*cy,0,0,1],pts:pts.map(p=>({x:(p.x-cx)*sc,y:(p.y-cy)*sc}))};
 };
 const ns=norm(src),nd=norm(dst);
 // AᵀA (9×9) con pesi Huber
 const ATA=Array.from({length:9},()=>new Float64Array(9));
 for(let i=0;i<n;i++){
  const w=weights?weights[i]:1;if(w<=0)continue;
  const {x,y}=ns.pts[i],X=nd.pts[i].x,Y=nd.pts[i].y;
  const r1=[-x,-y,-1,0,0,0,X*x,X*y,X],r2=[0,0,0,-x,-y,-1,Y*x,Y*y,Y];
  for(let a=0;a<9;a++){
   for(let b=0;b<9;b++)ATA[a][b]+=w*(r1[a]*r1[b]+r2[a]*r2[b]);
  }
 }
 // autovettore dell'autovalore minimo via Jacobi
 const ev=_projJacobi(ATA,9);
 if(!ev)return null;
 const h=ev.vec;
 // denormalizza: H = Td⁻¹ · Hn · Ts
 const inv=(T)=>[1/T[0],0,-T[2]/T[0],0,1/T[4],-T[5]/T[4],0,0,1];
 const mul=(A,B)=>{
  const C=new Array(9).fill(0);
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(let k=0;k<3;k++)C[i*3+j]+=A[i*3+k]*B[k*3+j];
  return C;
 };
 const H=mul(inv(nd.T),mul(h,ns.T));
 const s=1/Math.max(1e-12,Math.hypot(H[6],H[7],H[8]));
 return H.map(v=>v*s);
}
// Jacobi con autovettori: ritorna {val,vec} dell'autovalore più piccolo.
function _projJacobi(A,n){
 const a=A.map(r=>Float64Array.from(r)),V=Array.from({length:n},(_,i)=>{const r=new Float64Array(n);r[i]=1;return r;});
 for(let sweep=0;sweep<80;sweep++){
  let off=0;for(let p=0;p<n;p++)for(let q=p+1;q<n;q++)off+=a[p][q]*a[p][q];
  if(off<1e-22)break;
  for(let p=0;p<n;p++)for(let q=p+1;q<n;q++){
   if(Math.abs(a[p][q])<1e-15)continue;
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
   for(let k=0;k<n;k++){
    const vkp=V[k][p],vkq=V[k][q];
    V[k][p]=c*vkp-s*vkq;V[k][q]=s*vkp+c*vkq;
   }
  }
 }
 let mi=0;for(let i=1;i<n;i++)if(a[i][i]<a[mi][mi])mi=i;
 const vec=[];for(let k=0;k<n;k++)vec.push(V[k][mi]);
 return {val:a[mi][mi],vec};
}
// RANSAC + IRLS Huber su corrispondenze interne (spirale). outliers tollerate fino a ~40%.
function pilotHomography(src,dst,opts={}){
 const n=src.length;if(n<4)return null;
 const iters=opts.iters||120,gate=opts.gate||2.5;
 let s=(opts.seed||12345)>>>0||1;
 const rnd=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296;};
 let best=null,bestIn=0;
 for(let it=0;it<iters;it++){
  const idx=new Set();
  while(idx.size<4)idx.add(Math.floor(rnd()*n));
  const ii=[...idx];
  const H=homographyDLT(ii.map(i=>src[i]),ii.map(i=>dst[i]));
  if(!H)continue;
  let inl=0;const errs=[];
  for(let i=0;i<n;i++){
   const p=applyH(H,src[i].x,src[i].y);
   const e=Math.hypot(p.x-dst[i].x,p.y-dst[i].y);
   errs.push(e);if(e<gate)inl++;
  }
  if(inl>bestIn){bestIn=inl;best={H,errs};}
 }
 if(!best||bestIn<4)return null;
 // IRLS Huber su tutti gli inlier
 let w=best.errs.map(e=>e<gate?1:0);
 let H=best.H;
 for(let round=0;round<3;round++){
  const H2=homographyDLT(src,dst,w);
  if(!H2)break;
  H=H2;
  const errs=src.map((p,i)=>{const q=applyH(H,p.x,p.y);return Math.hypot(q.x-dst[i].x,q.y-dst[i].y);});
  const med=errs.slice().sort((a,b)=>a-b)[Math.floor(n/2)]||1;
  const k=1.5*Math.max(0.5,med);
  w=errs.map(e=>e<=k?1:k/e);
 }
 return {H,inliers:bestIn,n};
}
// Fit proiettivo 1D t → (a t + b)/(c t + d) da ≥4 corrispondenze (birapporto conservato).
// RANSAC su quadruple + raffino lineare. Ritorna {a,b,c,d,resid,inliers} o null.
function crossRatioFit(ts,rs,opts={}){
 const n=ts.length;if(n<4)return null;
 const fit4=(ii)=>{
  // righe [t, 1, -r t, -r] → nullspace 4×4
  const A=Array.from({length:4},()=>new Float64Array(4));
  for(const i of ii){
   const t=ts[i],r=rs[i],row=[t,1,-r*t,-r];
   for(let a=0;a<4;a++)for(let b=0;b<4;b++)A[a][b]+=row[a]*row[b];
  }
  const ev=_projJacobi(A,4);if(!ev)return null;
  const [a,b,c,d]=ev.vec;
  if(Math.abs(a*d-b*c)<1e-9)return null;
  return {a,b,c,d};
 };
 let s=(opts.seed||777)>>>0||1;
 const rnd=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296;};
 const gate=opts.gate||0.02;
 let best=null,bestIn=0;
 for(let it=0;it<(opts.iters||80);it++){
  const idx=new Set();while(idx.size<4)idx.add(Math.floor(rnd()*n));
  const m=fit4([...idx]);if(!m)continue;
  let inl=0,res=0;
  for(let i=0;i<n;i++){
   const den=m.c*ts[i]+m.d;
   if(Math.abs(den)<1e-9)continue;
   const e=Math.abs((m.a*ts[i]+m.b)/den-rs[i]);
   if(e<gate){inl++;res+=e;}
  }
  if(inl>bestIn){bestIn=inl;best=m;}
 }
 if(!best||bestIn<4)return null;
 // raffino su tutti gli inlier (SVD lineare pesato)
 const inl=[];
 for(let i=0;i<n;i++){
  const den=best.c*ts[i]+best.d;
  if(Math.abs(den)<1e-9)continue;
  if(Math.abs((best.a*ts[i]+best.b)/den-rs[i])<gate)inl.push(i);
 }
 const A=Array.from({length:4},()=>new Float64Array(4));
 for(const i of inl){
  const t=ts[i],r=rs[i],row=[t,1,-r*t,-r];
  for(let a=0;a<4;a++)for(let b=0;b<4;b++)A[a][b]+=row[a]*row[b];
 }
 const ev=_projJacobi(A,4);
 const m=ev?{a:ev.vec[0],b:ev.vec[1],c:ev.vec[2],d:ev.vec[3]}:best;
 let resid=0;for(const i of inl){const den=m.c*ts[i]+m.d;resid+=Math.abs((m.a*ts[i]+m.b)/den-rs[i]);}
 return {...m,resid:resid/inl.length,inliers:inl.length,n};
}
// Unwarp proiettivo completo: inverse-map bilineare da rgba W×H verso outW×outH.
function projectiveUnwarp(rgba,W,H,Hmat,outW,outH,opts={}){
 // H mappa modello→immagine: per pixel output, campiona immagine a H(x,y)
 const out=new Uint8ClampedArray(outW*outH*4);
 const bil=(x,y)=>{
  const ix=Math.floor(x),iy=Math.floor(y);
  if(ix<0||iy<0||ix>=W-1||iy>=H-1)return null;
  const fx=x-ix,fy=y-iy,i=(iy*W+ix)*4,o=[0,0,0];
  for(let c=0;c<3;c++)o[c]=(rgba[i+c]*(1-fx)+rgba[i+4+c]*fx)*(1-fy)+(rgba[i+W*4+c]*(1-fx)+rgba[i+W*4+4+c]*fx)*fy;
  return o;
 };
 const ss=(typeof opts!=='undefined'&&opts&&opts.ss)||2; // supersampling anti-alias
 const off=[];for(let a=0;a<ss;a++)for(let b=0;b<ss;b++)off.push([(a+0.5)/ss-0.5,(b+0.5)/ss-0.5]);
 for(let y=0;y<outH;y++)for(let x=0;x<outW;x++){
  const di=(y*outW+x)*4;let r=0,g=0,bl=0,n=0;
  for(const [dx,dy] of off){
   const p=applyH(Hmat,x+dx,y+dy);
   const o=bil(p.x,p.y);
   if(o){r+=o[0];g+=o[1];bl+=o[2];n++;}
  }
  if(n){out[di]=r/n;out[di+1]=g/n;out[di+2]=bl/n;}
  out[di+3]=255;
 }
 return out;
}
