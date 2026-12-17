// Spiral Radar: blur-vector readout + targeted deconv fallback + cylinder unwarp.
const {loadStack}=require('./load.cjs');
const sim=require('./sim.cjs');
const api=loadStack();
function rng(seed){let s=seed>>>0;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296;};}
(async()=>{
 const raw=new Uint8Array(2600);const r=rng(7);for(let i=0;i<raw.length;i++)raw[i]=Math.floor(r()*256);
 const pkg=await api.pack(raw,'radar.bin');
 const l=api.chooseOpticalConfig(pkg.stream.length,null,'c4',1);
 const {grid,w,h}=api.buildOpticalGrid(pkg,l);
 const scale=6;
 const {rgba,W,H}=sim.renderBoard(api,grid,w,h,scale);
 const maps=api.getBoardTileMaps(l.gridIdx);
 const cols=l.cols,rows=l.rows;
 const quads=[];for(let ty=0;ty<rows;ty++)for(let tx=0;tx<cols;tx++)quads.push({q:sim.tileQuad(api,tx,ty,scale),tmap:maps[ty*cols+tx]});
 const total=quads.length;
 const countTiles=(img,heavy)=>{let ok=0;for(const {q,tmap} of quads){const t=api.decodeTileFromQuad(img,W,H,q,l.colorMode,l.ldpcRate,tmap,heavy);if(t)ok++;}return ok;};
 console.log(`Board ${cols}×${rows} C4 2/3 · ${total} tiles · ${scale}px/mod · ${W}×${H}px\n`);
 console.log('=== Vettore motion-blur (radar 360° dalla spirale) ===');
 console.log('vero L,φ     | stimato L,φ    | aniso conf | errφ');
 for(const [L,ang] of [[4,0.30],[6,0.70],[8,1.20],[10,2.40],[12,0.05]]){
  const noisy=sim.addNoise(sim.motionBlur(rgba,W,H,L,ang),W,H,6,42);
  const est=api.radarMotionBlur(sim.toLuma(noisy,W,H),W,H,{maxLen:18});
  const eA=Math.min(Math.abs(((est.angle-ang)%Math.PI+Math.PI)%Math.PI),Math.PI-Math.abs(((est.angle-ang)%Math.PI+Math.PI)%Math.PI))*180/Math.PI;
  console.log(`${String(L).padStart(2)}px ${(ang*180/Math.PI).toFixed(0).padStart(3)}°   | ${est.len.toFixed(1).padStart(4)}px ${(est.angle*180/Math.PI).toFixed(0).padStart(3)}°  | ${est.aniso.toFixed(2)} ${est.conf.toFixed(2)} | ${eA.toFixed(0)}°`);
 }
 console.log('\n=== Tile decodificati su '+total+' (mosso pesante) ===');
 console.log('caso         | base-light | base-heavy | radar+heavy | rescued');
 for(const [L,ang] of [[4,0.30],[6,0.70],[8,1.20],[10,2.40],[12,0.05],[14,1.9]]){
  const noisy=sim.addNoise(sim.motionBlur(rgba,W,H,L,ang),W,H,6,42);
  const est=api.radarMotionBlur(sim.toLuma(noisy,W,H),W,H,{maxLen:20});
  const bl=countTiles(noisy,false),bh=countTiles(noisy,true);
  let rh=bh,rescued=0;
  if(est.conf>0.1&&est.len>=1){
   const fixed=api.deconvolveRgb(noisy,W,H,est.len,est.angle,0.03);
   // per-tile fallback: keep baseline result, add radar rescues
   let ok=0;
   for(const {q,tmap} of quads){
    let t=api.decodeTileFromQuad(noisy,W,H,q,l.colorMode,l.ldpcRate,tmap,true);
    if(!t){t=api.decodeTileFromQuad(fixed,W,H,q,l.colorMode,l.ldpcRate,tmap,true);if(t)rescued++;}
    if(t)ok++;
   }
   rh=ok;
  }
  console.log(`L=${String(L).padStart(2)}px φ=${(ang*180/Math.PI).toFixed(0)}°`.padEnd(13)+`| ${String(bl).padStart(10)} | ${String(bh).padStart(10)} | ${String(rh).padStart(11)} | +${rescued}`);
 }
 console.log('\n=== Curvatura cilindro: srotolamento automatico (compressione d\'aspetto) ===');
 const geom=api.lpMacroGeom(l.gridIdx);
 const flatW=W,flatH=H,cx=W/2,cy=H/2;
 const extent=(img)=>{
  const colc=new Array(W).fill(0),rowc=new Array(H).fill(0);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;const lum=0.299*img[i]+0.587*img[i+1]+0.114*img[i+2];if(lum>30){colc[x]++;rowc[y]++;}}
  let x0=0,x1=W-1,y0=0,y1=H-1;while(x0<W&&colc[x0]<H*0.25)x0++;while(x1>0&&colc[x1]<H*0.25)x1--;while(y0<H&&rowc[y0]<W*0.25)y0++;while(y1>0&&rowc[y1]<W*0.25)y1--;
  return {w:x1-x0+1,h:y1-y0+1};
 };
 console.log('R vero   | R fit    | tile base → srotolato(auto)');
 for(const Rfac of [0.6,0.8,1.0,1.4]){
  const R=geom.dw*scale*Rfac;
  const warped=sim.cylinderWarp(rgba,W,H,R,cx);
  const noisy=sim.addNoise(warped,W,H,4,9);
  const ex=extent(noisy);
  const fit=api.fitCylinderFromAspect(ex.w,ex.h,flatW,flatH,cx,cy);
  const before=countTiles(noisy,true);
  const unw=api.cylinderUnwarp(noisy,W,H,fit);
  const after=countTiles(unw,true);
  console.log(`${(R/scale).toFixed(0).padStart(4)}mod  | ${(fit.R/scale).toFixed(0).padStart(4)}mod  | ${before}/12 → ${after}/12  (obs ${ex.w}×${ex.h}, ratio=${(fit.ratio||1).toFixed(3)})`);
 }
})().catch(e=>{console.error(e);process.exit(1);});
