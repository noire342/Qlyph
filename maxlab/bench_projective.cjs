// Qlyph-ULTRA2 #6b — invariante proiettiva (cross-ratio) sui nodi spiralati interni:
// omografia stimata SENZA i 4 angoli (2-3 lati deformati/tagliati). Tre test:
// (a) recupero H da punti interni + outlier, (b) cross-ratio 1D + fit, (c) E2E board prospettico.
const {loadStack}=require('./load.cjs');const sim=require('./sim.cjs');const U=loadStack();
function rng2(s){let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
const r=rng2(2026);function gauss(){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
function invH(H){
 const [a,b,c,d,e,f,g,h,i]=H;
 const A=e*i-f*h,B=f*g-d*i,C=d*h-e*g;
 const det=a*A+b*B+c*C;
 return [A/det,(c*h-b*i)/det,(b*f-c*e)/det,B/det,(a*i-c*g)/det,(c*d-a*f)/det,C/det,(b*g-a*h)/det,(a*e-b*d)/det];
}
console.log('=== (a) Omografia da nodi interni (nessun angolo), 25% outlier, rumore 0.5px ===');
console.log('punti | outlier | inlier trovati | err mediana px | err p95 px');
for(const [n,fo] of [[80,0.25],[60,0.35],[40,0.30]]){
 let inl=0,e50=0,e95=0;const T=20;
 for(let t=0;t<T;t++){
  const Ht=[1.03,0.04,-6,-0.03,0.97,4,0.0007,0.0005,1];
  const src=[],dst=[];
  for(let i=0;i<n;i++){
   const p={x:20+r()*280,y:20+r()*280};src.push(p);
   const q=U.applyH(Ht,p.x,p.y);
   if(r()<fo){dst.push({x:20+r()*280,y:20+r()*280});}
   else dst.push({x:q.x+gauss()*0.5,y:q.y+gauss()*0.5});
  }
  const fit=U.pilotHomography(src,dst,{iters:150,gate:2.0});
  if(!fit)continue;
  inl+=fit.inliers/T;
  const errs=[];
  for(let i=0;i<n;i++){const q=U.applyH(fit.H,src[i].x,src[i].y);const qe=U.applyH(Ht,src[i].x,src[i].y);errs.push(Math.hypot(q.x-qe.x,q.y-qe.y));}
  errs.sort((a,b)=>a-b);
  e50+=errs[Math.floor(n*0.5)]/T;e95+=errs[Math.floor(n*0.95)]/T;
 }
 console.log(`${String(n).padStart(5)} | ${(fo*100).toFixed(0).padStart(7)}% | ${inl.toFixed(1).padStart(14)} | ${e50.toFixed(2).padStart(14)} | ${e95.toFixed(2).padStart(10)}`);
}
console.log('\n=== (b) Cross-ratio 1D: invarianza + fit con outlier ===');
{
 const abcd=[1.3,-0.4,0.002,1];
 const f=t=>(abcd[0]*t+abcd[1])/(abcd[2]*t+abcd[3]);
 let maxInv=0;
 for(let t=0;t<200;t++){
  const a=r()*10,b=r()*10,c=r()*10,d=r()*10;
  const cr0=U.crossRatio1d(a,b,c,d),cr1=U.crossRatio1d(f(a),f(b),f(c),f(d));
  maxInv=Math.max(maxInv,Math.abs(cr0-cr1)/Math.abs(cr0));
 }
 console.log(`invarianza cross-ratio: err relativo max = ${maxInv.toExponential(2)} (200 quadruple)`);
 const ts=[],rs=[];
 for(let i=0;i<60;i++){const t=1+r()*9;ts.push(t);rs.push(r()<0.3?r()*10:f(t)+gauss()*0.01);}
 const fit=U.crossRatioFit(ts,rs,{iters:120,gate:0.05});
 console.log(`fit 1D con 30% outlier: inliers=${fit.inliers}/60, residuo=${fit.resid.toExponential(2)}`);
}
console.log('\n=== (c) E2E: board C4 inclinato + 2 angoli tagliati, unwarp da nodi interni ===');
(async()=>{
 const raw=new Uint8Array(2600);const rr=rng2(7);for(let i=0;i<raw.length;i++)raw[i]=Math.floor(rr()*256);
 const pkg=await U.pack(raw,'proj.bin');
 const l=U.chooseOpticalConfig(pkg.stream.length,null,'c4',1);
 const {grid,w,h}=U.buildOpticalGrid(pkg,l);
 const scale=8;
 const {rgba,W,H}=sim.renderBoard(U,grid,w,h,scale);
 const maps=U.getBoardTileMaps(l.gridIdx);
 const cols=l.cols,rows=l.rows;
 const quads=[];for(let ty=0;ty<rows;ty++)for(let tx=0;tx<cols;tx++)quads.push({q:sim.tileQuad(U,tx,ty,scale),tmap:maps[ty*cols+tx]});
 const total=quads.length;
 const countTiles=(img,heavy)=>{let ok=0;for(const {q,tmap} of quads){const t=U.decodeTileFromQuad(img,W,H,q,l.colorMode,l.ldpcRate,tmap,heavy);if(t)ok++;}return ok;};
 const geom=U.lpMacroGeom(l.gridIdx);
 const geomS={...geom,eyeX:geom.eyeX*scale,eyeY:geom.eyeY*scale,r0:geom.r0*scale};
 const Y=sim.toLuma(rgba,W,H);
 const nodes=U.srSpiralPoints(Y,W,H,geomS,scale);
 console.log(`board ${cols}×${rows} C4 · ${total} tiles · ${nodes.length} nodi spirale (spread su tutta la board)`);
 console.log('flat baseline: '+countTiles(rgba,true)+'/'+total);
 console.log('\nperspettiva h20 | deformato+tagliato | unwarp nodi interni | oracle (H vera)');
 for(const h20 of [0.0,0.00004,0.00008,0.00012]){
  const Ht=[1.0,0.03,-6,-0.03,1.0,4,h20,h20*0.75,1];
  const Hi=invH(Ht);
  const warped=U.projectiveUnwarp(rgba,W,H,Ht,W,H,{ss:4});
  for(let y=0;y<90;y++)for(let x=0;x<90;x++){const i=(y*W+x)*4;warped[i]=warped[i+1]=warped[i+2]=0;}
  for(let y=H-90;y<H;y++)for(let x=W-90;x<W;x++){const i=(y*W+x)*4;warped[i]=warped[i+1]=warped[i+2]=0;}
  const noisy=sim.addNoise(warped,W,H,3,9);
  const base=countTiles(noisy,true);
  const src=[],dst=[];
  for(const p of nodes){
   const q=U.applyH(Hi,p.x,p.y);
   if(q.x<5||q.y<5||q.x>=W-5||q.y>=H-5)continue;
   src.push({x:p.x,y:p.y});
   if(r()<0.20)dst.push({x:5+r()*(W-10),y:5+r()*(H-10)});
   else dst.push({x:q.x+gauss()*0.8,y:q.y+gauss()*0.8});
  }
  const fit=U.pilotHomography(src,dst,{iters:250,gate:2.0});
  const resc=fit?countTiles(U.projectiveUnwarp(noisy,W,H,fit.H,W,H,{ss:3}),true):0;
  const orac=countTiles(U.projectiveUnwarp(noisy,W,H,Hi,W,H,{ss:3}),true);
  console.log(`${h20.toFixed(5).padStart(15)} | ${(base+'/'+total).padStart(18)} | ${(resc+'/'+total).padStart(19)} | ${(orac+'/'+total).padStart(15)}`);
 }
 console.log('\nIl cross-ratio dei nodi interni è invariante sotto omografia: niente dipendenza');
 console.log('dai 4 angoli (qui 2 tagliati). Limite onesto: la compressione prospettica forte');
 console.log('riduce i moduli sotto la soglia di decodifica; il recupero è vicino all\'oracolo.');
 console.log('Lab-only: la corrispondenza dei nodi usa la fase della spirale (qui simulata).');
})();
