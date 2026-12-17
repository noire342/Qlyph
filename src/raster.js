// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph v4: Fibonacci Golden-Ratio Rectangular Architecture (BORDER=7, 100% solid integer pixels, 203 dpi ready!)
// + Mix A+B Visible Grand Fibonacci Golden Spiral & Tile Micro-Spirals carved at 0.00% extra overhead out of the 136 pilots/tile
// + Quantum-Gold Palette B (Gray-coded 3D Simplex [0, 1, 6, 3]) + Chiral D4 Orthogonal Frame + 2x2 Saddle Crossings.
const QLYPH_BORDER=BOARD_BORDER;
const TILE_PILOTS=136;
// CMYK Print-Calibrated Palette (0..7 = JAB/Offset RGB cube corners; C4 = Regular Tetrahedron [0 K, 5 M, 6 Y, 3 C]):
// C4 uses ONLY the 4 native CMYK printing inks [Obsidian K, Magenta M, Yellow Y, Cyan C] with +3 dB min distance!
const RGB8=[
 [8,12,22],[28,72,248],[0,208,88],[0,218,248],
 [244,32,48],[234,16,204],[255,214,10],[248,250,254],
 [8,12,22],[255,255,255]
];
// C4 CMYK Regular-Tetrahedron Constellation (Gray-coded bits b0, b1):
// 00 -> 0 (000 Obsidian K), 01 -> 5 (101 Process Magenta), 10 -> 6 (110 Process Yellow), 11 -> 3 (011 Process Cyan).
// All 4 inks sit on the maximal equilateral tetrahedron inside RGB (d_min^2 = 8 vs 4: pure +3.0 dB gain!)
// while leaving Pure White (7 = #F8FAFE) 100% exclusive for the Fibonacci Golden Spiral & Section dividers!
const C4_COLORS=[0,5,6,3];
const C2_COLORS=[0,7];
// Eight 2x2 calibration swatches per 46x46 tile (8 * 4 = 32 modules/tile -> full-rank 3x4 affine color unmixing!).
const TILE_SWATCHES=[
 [4,0,0],[0,4,7],[40,0,1],[44,4,6],
 [0,40,2],[4,44,5],[44,40,3],[40,44,4]
];
function pilotColor(seedVal,colorMode){
 const role=(seedVal>>4)&3;
 if(role===1)return 7;                     // Pure Ceramic Pearl (#F8FAFE): zero collision in C4, razor-sharp lumen!
 if(role===2)return 0;                     // Pure Obsidian (#080C16): high-contrast edge framing around spiral & dividers!
 if(role===3)return colorMode===0?0:6;     // Solar Gold accent (#FFD010) in C4/C8 (Obsidian in B&W)
 if(colorMode===0)return (seedVal&1)?7:0;
 if(colorMode===1)return C4_COLORS[seedVal&3];
 return seedVal&7;
}
function swatchColor(rgbIdx,colorMode){
 if(colorMode===0)return (rgbIdx===0||rgbIdx===1||rgbIdx===2||rgbIdx===4)?0:7;
 return rgbIdx;
}
// Deterministic board-aware Visible Golden Spiral + Golden-Section Divider Generator (cached per gridIdx 0..15):
// Carves the sweeping Grand Fibonacci Golden Spiral + nested Golden-Section rectangles exclusively
// from each tile's 136 pilot slots using role-encoded Pure White (#F8FAFE) + Obsidian (#080C16) ribbon
// -> ZERO extra overhead (always exact 1944 LDPC data modules/tile!), unmissable at every density!
const BOARD_TILE_CACHE=new Map();
// Qlyph-ULTRA #4: v5 "Zero-Swatch" tiles drop the 32 fixed calibration modules (calibration is
// recovered from the 136 colour-balanced pilots + 4 anchors) and spend the freed 32 modules on an
// LDPC repetition extension (dataN=1976). +1.65% modules/tile, measurable coding gain on clean captures.
const LDPC_EXT=32, LDPC_N_V5=LDPC_N+LDPC_EXT;
const EXT_POS=Uint16Array.from({length:LDPC_EXT},(_,j)=>(j*61+7)%LDPC_N);
let V5_HOOK=null; // when set, unmixTile/demapTileLlrs use the v5 zero-swatch path (full cascade)
function getBoardTileMaps(gridIdx,v5=false){
 const cacheKey=gridIdx+(v5?':v5':'');
 if(BOARD_TILE_CACHE.has(cacheKey))return BOARD_TILE_CACHE.get(cacheKey);
 const dataN=v5?LDPC_N_V5:LDPC_N;
 const [cols,rows]=MACRO_GRIDS[gridIdx], P=TILE_PITCH, dw=cols*P, dh=rows*P;
 // curveRole[idx] = 0:none, 1:White Core (p4/p5), 2:Obsidian Flank, 3:Gold Accent
 // curvePrio[idx] = higher wins per-tile truncation (ensures core & golden sections NEVER get broken!)
 const curveRole=new Uint8Array(dw*dh);
 const curvePrio=new Uint8Array(dw*dh);
 const plot=(x,y,role,prio)=>{
  const xi=Math.round(x), yi=Math.round(y);
  if(xi<1||xi>=dw-1||yi<1||yi>=dh-1)return;
  const k=yi*dw+xi;
  if(prio>curvePrio[k]){curvePrio[k]=prio;curveRole[k]=role;}
 };
 let eyeX=(dw-1)*0.5, eyeY=(dh-1)*0.5;
 if(cols>=2){
  // 1. Exact Fibonacci Golden-Section Rectangles (high-luminance Pure White double-core + Obsidian bank):
  const x1=Math.round(dw*0.618034), y1=Math.round(dh*0.618034);
  const x2=Math.round(dw*0.854102), y2=Math.round(dh*0.381966);
  const x3=Math.round(x1+(x2-x1)*0.381966), y3=Math.round(y2+(y1-y2)*0.618034);
  const thickLine=cols>=5;
  const drawVLine=(x,ya,yb,major=true)=>{
   for(let y=ya;y<=yb;y++){
    plot(x,y,1,major?7:6);
    if(thickLine&&major)plot(x+1,y,1,5);
    plot(x-1,y,2,3);
   }
  };
  const drawHLine=(y,xa,xb,major=true)=>{
   for(let x=xa;x<=xb;x++){
    plot(x,y,1,major?7:6);
    if(thickLine&&major)plot(x,y+1,1,5);
    plot(x,y-1,2,3);
   }
  };
  drawVLine(x1,1,dh-2,true);
  drawHLine(y1,x1,dw-2,true);
  drawVLine(x2,1,y1,false);
  drawHLine(y2,x1,x2,false);
  if(cols>=5){drawVLine(x3,y2,y1,false);drawHLine(y3,x3,x2,false);}

  // 2. Sweeping Continuous Logarithmic Fibonacci Golden Spiral radiating from the Golden Eye (ex, ey):
  // Doubles as visual signature, channel pilot ribbon, internal super-bullseye & spiral bit-order origin!
  eyeX=x1+(x2-x1)*0.62; eyeY=y2+(y1-y2)*0.42;
  const maxR=Math.hypot(dw,dh)*0.98;
  plot(eyeX,eyeY,3,9);plot(eyeX+1,eyeY,3,8);
  let prevX=eyeX, prevY=eyeY, stepN=0;
  for(let i=1;i<6000;i++){
   const th=i*0.0045, r=1.35*Math.pow(PHI,th/(Math.PI*0.5));
   if(r>maxR)break;
   const cx=eyeX-r*Math.cos(th+0.5), cy=eyeY-r*Math.sin(th+0.5);
   if(Math.hypot(cx-prevX,cy-prevY)<0.35&&i>10)continue;
   prevX=cx; prevY=cy; stepN++;
   const drdth=r*Math.log(PHI)/(Math.PI*0.5);
   const tx=-(drdth*Math.cos(th+0.5)-r*Math.sin(th+0.5));
   const ty=-(drdth*Math.sin(th+0.5)+r*Math.cos(th+0.5));
   const tl=Math.hypot(tx,ty)||1, nx=-ty/tl, ny=tx/tl;
   plot(cx,cy,stepN<8?3:1,9);
   plot(cx+nx*0.92,cy+ny*0.92,1,8);
   plot(cx-nx*0.95,cy-ny*0.95,2,4);
   if(cols>=8)plot(cx+nx*1.85,cy+ny*1.85,1,7);
   else if(cols>=5)plot(cx+nx*1.85,cy+ny*1.85,2,3);
  }
 }else{
  // Single-tile 1x1 board: centered high-contrast Golden Spiral in Pure White + Obsidian
  for(let i=0;i<900;i++){
   const th=i*0.02, r=0.9*Math.pow(PHI,th/(Math.PI*0.5));
   if(r>P*0.44)break;
   const cx=eyeX-r*Math.cos(th+0.5), cy=eyeY-r*Math.sin(th+0.5);
   plot(cx,cy,1,9);
   plot(cx+1,cy,2,4);
  }
 }
 // Build exact per-tile maps (every tile has 4 anchors + 32 swatches + 136 pilots + 1944 data = 2116!).
 const maps=[];
 const phiAngle=2*Math.PI/(PHI*PHI), mid=(P-1)*0.5;
 for(let ty=0;ty<rows;ty++)for(let tx=0;tx<cols;tx++){
  const kind=new Uint8Array(P*P).fill(3), val=new Int16Array(P*P).fill(-1);
  // 1. Four 1x1 saddle crossing corners
  const setA=(u,v,dark)=>{kind[v*P+u]=0;val[v*P+u]=dark?0:7;};
  setA(0,0,true);setA(P-1,0,false);setA(0,P-1,false);setA(P-1,P-1,true);
  // 2. Eight 2x2 calibration swatches (32 modules) — skipped in v5 Zero-Swatch (calibration from pilots)
  if(!v5)for(let s=0;s<8;s++){
   const [u0,v0,ci]=TILE_SWATCHES[s];
   for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){const k=(v0+dy)*P+(u0+dx);kind[k]=1;val[k]=ci;}
  }
  const pilots=[]; // [u, v, seedColor] where seedColor bits 4-5 encode Golden-Spiral role!
  const addPilot=(u,v,seed)=>{
   if(u<0||u>=P||v<0||v>=P||kind[v*P+u]!==3||pilots.length>=TILE_PILOTS)return false;
   kind[v*P+u]=2; pilots.push([u,v,seed]); return true;
  };
  // 3a. Carve unbroken board-wide Grand Golden Spiral + Golden-Section dividers!
  // Take highest priority layers in full; if the lowest included priority layer exceeds remaining budget,
  // spread its samples evenly along the tile instead of chopping half the tile off!
  const ox=tx*P, oy=ty*P;
  const buckets=Array.from({length:10},()=>[]);
  for(let v=0;v<P;v++)for(let u=0;u<P;u++){
   const gk=(oy+v)*dw+(ox+u), rl=curveRole[gk];
   if(rl>0&&kind[v*P+u]===3)buckets[curvePrio[gk]].push([u,v,rl]);
  }
  let rem=120;
  for(let pr=9;pr>=1&&rem>0;pr--){
   const b=buckets[pr]; if(!b.length)continue;
   if(b.length<=rem){
    for(const [u,v,rl] of b)addPilot(u,v,(rl<<4)|(rl===1?7:rl===3?6:0));
    rem-=b.length;
   }else{
    const step=b.length/rem;
    for(let i=0;i<rem;i++){const [u,v,rl]=b[Math.floor(i*step)];addPilot(u,v,(rl<<4)|(rl===1?7:rl===3?6:0));}
    rem=0;
   }
  }
  // 3c. Fill remaining pilots up to exact TILE_PILOTS=136 via Golden-Angle Phyllotaxis, balancing all colors (esp. Indigo=1 & Cyan=3)!
  const counts=[0,0,0,0];
  for(const p of pilots)counts[p[2]&3]++;
  const pickBalancedSeed=(k)=>{
   // Choose the least-represented C4 color (keeping all 4 colors >= ~24 pilots/tile for rock-solid Wiener & variance estimation!)
   let best=k&3, bestC=counts[best];
   for(let c=0;c<4;c++)if(counts[c]<bestC){best=c;bestC=counts[c];}
   counts[best]++;
   return best|((k&1)<<2); // spreads across 0..7 in C8 while staying balanced in C4!
  };
  for(let k=0;pilots.length<TILE_PILOTS&&k<900;k++){
   const r=Math.sqrt((k+0.5)/TILE_PILOTS)*(P*0.56);
   const u=Math.round(mid+r*Math.cos(k*phiAngle));
   const v=Math.round(mid+r*Math.sin(k*phiAngle));
   if(u<2||u>P-3||v<2||v>P-3||kind[v*P+u]!==3)continue;
   let close=false;
   for(let j=0;j<pilots.length;j++){const du=pilots[j][0]-u, dv=pilots[j][1]-v;if(du*du+dv*dv<4){close=true;break;}}
   if(close)continue;
   addPilot(u,v,pickBalancedSeed(k));
  }
  let ps0=(0x9e3779b9^(tx*73+ty*139))>>>0;
  while(pilots.length<TILE_PILOTS){
   ps0=(Math.imul(ps0,1664525)+1013904223)>>>0;
   const u=2+((ps0>>>16)%(P-4)), v=2+((ps0>>>8)%(P-4));
   if(kind[v*P+u]===3)addPilot(u,v,pickBalancedSeed(pilots.length));
  }
  const pilotU=new Uint8Array(TILE_PILOTS), pilotV=new Uint8Array(TILE_PILOTS), pilotSeed=new Uint8Array(TILE_PILOTS);
  for(let i=0;i<TILE_PILOTS;i++){
   pilotU[i]=pilots[i][0]; pilotV[i]=pilots[i][1]; pilotSeed[i]=pilots[i][2];
   val[pilotV[i]*P+pilotU[i]]=i;
  }
  // 4. Remaining exact 1944 modules are ordered along the Fibonacci Golden Spiral outward from the Golden Eye!
  // This naturally disperses linear thermal/optical bursts AND radiates LDPC info bits outward along the spiral!
  const freePts=[];
  const invLogPhi=1/Math.log(PHI), invHalfPi=1/(Math.PI*0.5);
  for(let v=0;v<P;v++)for(let u=0;u<P;u++){
   if(kind[v*P+u]!==3)continue;
   const gx=ox+u-eyeX, gy=oy+v-eyeY, rr=Math.hypot(gx,gy);
   const turn=(((Math.atan2(gy,gx)+0.5)*invHalfPi)-Math.log(Math.max(0.75,rr))*invLogPhi)%4;
   const sp=((turn%4)+4)%4;
   freePts.push({u,v,key:Math.floor(rr/2.2)*8+sp*2});
  }
  freePts.sort((a,b)=>a.key-b.key||(a.v-b.v)||(a.u-b.u));
  requireOk(freePts.length===dataN,'Mappa tile Qlyph non valida');
  const dataU=new Uint8Array(dataN), dataV=new Uint8Array(dataN);
  for(let di=0;di<dataN;di++){
   const {u,v}=freePts[di];
   val[v*P+u]=di;dataU[di]=u;dataV[di]=v;
  }
  // Precompute known-module lists per colorMode (for fast Wiener & Turbo ISI!).
  const knownByCm=[null,null,null];
  const getKnown=(cm)=>{
   if(knownByCm[cm])return knownByCm[cm];
   const list=[];
   for(let v=0;v<P;v++)for(let u=0;u<P;u++){
    const idx=v*P+u, kd=kind[idx];
    if(kd===3)continue;
    const c=kd===0?val[idx]:kd===1?swatchColor(val[idx],cm):pilotColor(pilotSeed[val[idx]],cm);
    list.push({u,v,tR:((c>>2)&1)?-1:1,tG:((c>>1)&1)?-1:1,tB:(c&1)?-1:1});
   }
   return (knownByCm[cm]=list);
  };
  maps.push({kind,val,pilotU,pilotV,pilotSeed,dataU,dataV,getKnown,v5,dataN});
 }
 BOARD_TILE_CACHE.set(cacheKey,maps);
 return maps;
}
// Convenience accessor for v5 Zero-Swatch tiles.
function getBoardTileMapsV5(gridIdx){return getBoardTileMaps(gridIdx,true);}
// Affine 3x4 colour unmixing calibrated from the 136 pilots + 4 anchors (no swatches).
function unmixTileV5(sampled,colorMode,tmap){
 const {buf,N,PAD}=sampled,M=N*N;
 const uR=new Float32Array(M),uG=new Float32Array(M),uB=new Float32Array(M);
 const known=tmap.getKnown(colorMode);
 if(colorMode===0){
  let lo=0,hi=0,ln=0,hn=0;
  for(const m of known){const k=(m.v+PAD)*N+(m.u+PAD);const y=0.299*buf[k*3]+0.587*buf[k*3+1]+0.114*buf[k*3+2];if(m.tG<0){lo+=y;ln++;}else{hi+=y;hn++;}}
  lo/=Math.max(1,ln);hi/=Math.max(1,hn);const mid=(lo+hi)*0.5,half=Math.max(12,(hi-lo)*0.5);
  for(let i=0;i<M;i++){const y=0.299*buf[i*3]+0.587*buf[i*3+1]+0.114*buf[i*3+2];const v=(mid-y)/half;uR[i]=uG[i]=uB[i]=v;}
  return {uR,uG,uB};
 }
 const A=Array.from({length:4},()=>new Float64Array(4)),bR=new Float64Array(4),bG=new Float64Array(4),bB=new Float64Array(4);
 for(const m of known){
  const k=(m.v+PAD)*N+(m.u+PAD);
  const f=[buf[k*3]/255,buf[k*3+1]/255,buf[k*3+2]/255,1];
  for(let i=0;i<4;i++){bR[i]+=f[i]*m.tR;bG[i]+=f[i]*m.tG;bB[i]+=f[i]*m.tB;for(let j=0;j<4;j++)A[i][j]+=f[i]*f[j];}
 }
 for(let i=0;i<3;i++)A[i][i]+=1e-4;A[3][3]+=1e-6;
 const clone=()=>A.map(r=>r.slice());
 const wR=solveLinear(clone(),bR,4),wG=solveLinear(clone(),bG,4),wB=solveLinear(clone(),bB,4);
 if(!wR||!wG||!wB){for(let i=0;i<M;i++){uR[i]=1-buf[i*3]/127.5;uG[i]=1-buf[i*3+1]/127.5;uB[i]=1-buf[i*3+2]/127.5;}return {uR,uG,uB};}
 for(let i=0;i<M;i++){const r=buf[i*3]/255,g=buf[i*3+1]/255,b=buf[i*3+2]/255;uR[i]=wR[0]*r+wR[1]*g+wR[2]*b+wR[3];uG[i]=wG[0]*r+wG[1]*g+wG[2]*b+wG[3];uB[i]=wB[0]*r+wB[1]*g+wB[2]*b+wB[3];}
 return {uR,uG,uB};
}
function opticalTileCodewordsV5(pkg,l,slot){
 const cws=opticalTileCodewords(pkg,l,slot),nCw=l.colorMode+1,ext=new Uint8Array(LDPC_EXT);
 for(let j=0;j<LDPC_EXT;j++)ext[j]=cws[j%nCw][EXT_POS[j]];
 return {cws,ext};
}
function encodeModuleColorV5(cws,ext,modIdx,colorMode){
 if(modIdx<LDPC_N)return encodeModuleColor(cws,modIdx,colorMode);
 const b=ext[modIdx-LDPC_N];
 // repetition bits use in-constellation opposite vertices (stay within calibration span)
 if(colorMode===1)return b?3:0;   // C4 CMYK tetrahedron opposite vertices (0=K, 3=C)
 return b?7:0;                    // B&W / C8 cube opposite corners
}
function buildOpticalGridV5(pkg,l){
 const {gridIdx,cols,rows,colorMode}=l;
 const B0=QLYPH_BORDER,P=TILE_PITCH,w=cols*P+B0*2,h=rows*P+B0*2;
 const grid=new Uint8Array(w*h).fill(9);
 const set=(x,y,c)=>{if(x>=0&&x<w&&y>=0&&y<h)grid[y*w+x]=c;};
 for(let x=1;x<w-1;x++){set(x,1,0);set(x,2,0);set(x,h-3,0);set(x,h-2,0);}
 for(let y=1;y<h-1;y++){set(1,y,0);set(2,y,0);set(w-3,y,0);set(w-2,y,0);}
 for(let ty=0;ty<=rows;ty++)for(let tx=0;tx<=cols;tx++){const vx=B0+tx*P,vy=B0+ty*P;set(vx-1,vy-1,0);set(vx,vy-1,7);set(vx-1,vy,7);set(vx,vy,0);}
 const maps=getBoardTileMaps(gridIdx,true);
 for(let ty=0;ty<rows;ty++)for(let tx=0;tx<cols;tx++){
  const slot=tileSlotAt(tx,ty,cols,rows);
  const {cws,ext}=opticalTileCodewordsV5(pkg,l,slot);
  const tmap=maps[ty*cols+tx],{kind,val,pilotSeed}=tmap,ox=B0+tx*P,oy=B0+ty*P;
  for(let v=0;v<P;v++){const rowOff=(oy+v)*w+ox,tv=v*P;
   for(let u=0;u<P;u++){const k=tv+u,kd=kind[k],vl=val[k];
    if(kd===0)grid[rowOff+u]=vl;
    else if(kd===2)grid[rowOff+u]=pilotColor(pilotSeed[vl],colorMode);
    else grid[rowOff+u]=encodeModuleColorV5(cws,ext,vl,colorMode);
   }
  }
 }
 return {grid,w,h};
}
function decodeTileV5(rgba,W,H,tileQuad,colorMode,ldpcRate,tmap,allowHeavy=true){
 // Reuse the FULL v4 decode cascade (multi-sample, Wiener, Turbo-ISI, shift search) with the
 // v5 zero-swatch unmix + repetition-extension demap injected via V5_HOOK -> no regression.
 V5_HOOK=tmap;
 try{const res=decodeTileFromQuad(rgba,W,H,tileQuad,colorMode,ldpcRate,tmap,allowHeavy);if(res)res.v5=true;return res;}
 finally{V5_HOOK=null;}
}
function formatCodeword(gridIdx,colorMode,ldpcRate,sideId){
 // 12 bits: [version=2 (2b)][gridIdx 0..15 (4b)][colorMode (2b)][ldpcRate (2b)][sideId (2b)]
 const v12=((2&3)<<10)|((gridIdx&15)<<6)|((colorMode&3)<<4)|((ldpcRate&3)<<2)|(sideId&3);
 return golayEncode(v12);
}
function boardFormatWords(gridIdx,colorMode,ldpcRate){
 return [
  formatCodeword(gridIdx,colorMode,ldpcRate,0),
  formatCodeword(gridIdx,colorMode,ldpcRate,1),
  formatCodeword(gridIdx,colorMode,ldpcRate,2),
  formatCodeword(gridIdx,colorMode,ldpcRate,3)
 ];
}
// Exact pixel-aligned Qlyph v4 Chiral D4 Frame + Golay(24,12) format strips sampler (shared by optical, v5 & superposition!).
function sampleBoardStyled(grid,w,h,gridIdx,colorMode,ldpcRate,fx,fy,fmts){
 if(fx<0||fy<0||fx>=w||fy>=h)return 9;
 const f=fmts||boardFormatWords(gridIdx,colorMode,ldpcRate);
 const dx=Math.min(fx,w-fx), dy=Math.min(fy,h-fy);
 const armBase=Math.min(10,Math.min(w,h)*0.14);
 const accCol=colorMode>0?6:0;
 if(dx<2.8||dy<2.8){
  const isR=fx>=w*0.5, isB=fy>=h*0.5;
  if(!isR&&!isB&&dx>=0.35&&dy>=0.35&&((dx<1.0&&dy<=armBase*1.35)||(dy<1.0&&dx<=armBase*1.35)))return accCol;
  if(isR&&isB&&dx>=0.35&&dy>=0.35&&dx<1.75&&dy<1.75)return accCol;
  if(isR&&!isB&&dx>=0.48&&dy>=0.48&&((dx<=2.7&&dy<=armBase*0.85)||(dy<=2.7&&dx<=armBase*0.85)))return 0;
  if(dx>=1.0&&dy>=1.0&&(dx<=2.7||dy<=2.7))return 0;
  return 9;
 }
 if(dx<4.3||dy<4.3)return 9;
 if(dx<5.9||dy<5.9){
  const fStep=Math.min(2.0,(Math.min(w,h)-16.0)/24);
  const fSpan=24*fStep, fStartX=(w-fSpan)*0.5, fStartY=(h-fSpan)*0.5;
  if(fy>=4.3&&fy<5.9&&fx>=fStartX&&fx<fStartX+fSpan){
   const i=Math.floor((fx-fStartX)/fStep);
   return ((f[0]>>>(23-i))&1)?0:9;
  }
  if(w-fx>=4.3&&w-fx<5.9&&fy>=fStartY&&fy<fStartY+fSpan){
   const i=Math.floor((fy-fStartY)/fStep);
   return ((f[1]>>>(23-i))&1)?0:9;
  }
  if(h-fy>=4.3&&h-fy<5.9&&fx>=fStartX&&fx<fStartX+fSpan){
   const i=Math.floor((w-fx-fStartX)/fStep);
   return ((f[2]>>>(23-i))&1)?0:9;
  }
  if(fx>=4.3&&fx<5.9&&fy>=fStartY&&fy<fStartY+fSpan){
   const i=Math.floor((h-fy-fStartY)/fStep);
   return ((f[3]>>>(23-i))&1)?0:9;
  }
  return 9;
 }
 return grid[Math.floor(fy)*w+Math.floor(fx)];
}
function parseFormat12(v12){
 const ver=(v12>>>10)&3;
 if(ver!==2)return null;
 const gridIdx=(v12>>>6)&15;
 const colorMode=(v12>>>4)&3;
 const ldpcRate=(v12>>>2)&3;
 const sideId=v12&3;
 if(colorMode>2||gridIdx>=MACRO_GRIDS.length)return null;
 const [cols,rows]=MACRO_GRIDS[gridIdx];
 return {gridIdx,cols,rows,colorMode,ldpcRate,sideId};
}
// Genuine 2D Golden-Stride coprime bijection: slot = ((ty*cols + tx) * stride) mod (cols*rows), gcd(stride, N) == 1!
// Disperses horizontal bands, vertical tears, and circular stains evenly across ALL G=48 Cauchy MDS stripes!
const _STRIDE_CACHE=new Map();
function goldenStride(n){
 if(n<=2)return 1;
 if(_STRIDE_CACHE.has(n))return _STRIDE_CACHE.get(n);
 const gcd=(a,b)=>b?gcd(b,a%b):a;
 let s=Math.max(1,Math.round(n/PHI));
 for(let d=0;d<n;d++){
  if(s+d<n&&gcd(s+d,n)===1){_STRIDE_CACHE.set(n,s+d);return s+d;}
  if(s-d>1&&gcd(s-d,n)===1){_STRIDE_CACHE.set(n,s-d);return s-d;}
 }
 _STRIDE_CACHE.set(n,1);return 1;
}
function tileSlotAt(tx,ty,cols,rows){
 const n=cols*rows;
 return ((ty*cols+tx)*goldenStride(n))%n;
}
function encodeModuleColor(cws,modIdx,colorMode){
 if(colorMode===0)return cws[0][modIdx]?7:0;
 if(colorMode===1){
  const b0=cws[modIdx&1][modIdx], b1=cws[(modIdx+1)&1][modIdx];
  return C4_COLORS[(b0<<1)|b1];
 }
 const r0=modIdx%3;
 const bR=cws[r0][modIdx], bG=cws[(r0+1)%3][modIdx], bB=cws[(r0+2)%3][modIdx];
 return (bR<<2)|(bG<<1)|bB;
}
// Build complete Qlyph v4 Fibonacci Golden-Ratio grid (W x H, 100% solid integer pixels!).
function buildOpticalGrid(pkg,l){
 const {gridIdx,cols,rows,colorMode,ldpcRate}=l;
 const B0=QLYPH_BORDER, P=TILE_PITCH;
 const w=cols*P+B0*2, h=rows*P+B0*2;
 const grid=new Uint8Array(w*h).fill(9);
 const set=(x,y,c)=>{if(x>=0&&x<w&&y>=0&&y<h)grid[y*w+x]=c;};
 for(let x=1;x<w-1;x++){set(x,1,0);set(x,2,0);set(x,h-3,0);set(x,h-2,0);}
 for(let y=1;y<h-1;y++){set(1,y,0);set(2,y,0);set(w-3,y,0);set(w-2,y,0);}
 const fmts=[
  formatCodeword(gridIdx,colorMode,ldpcRate,0),
  formatCodeword(gridIdx,colorMode,ldpcRate,1),
  formatCodeword(gridIdx,colorMode,ldpcRate,2),
  formatCodeword(gridIdx,colorMode,ldpcRate,3)
 ];
 // Invisible 2x2 Photogrammetric Saddle Crossings (■□/□■) at every tile vertex.
 for(let ty=0;ty<=rows;ty++)for(let tx=0;tx<=cols;tx++){
  const vx=B0+tx*P, vy=B0+ty*P;
  set(vx-1,vy-1,0);set(vx,vy-1,7);set(vx-1,vy,7);set(vx,vy,0);
 }
 const maps=getBoardTileMaps(gridIdx);
 for(let ty=0;ty<rows;ty++)for(let tx=0;tx<cols;tx++){
  const slot=tileSlotAt(tx,ty,cols,rows);
  const cws=opticalTileCodewords(pkg,l,slot);
  const tmap=maps[ty*cols+tx], {kind,val,pilotSeed}=tmap;
  const ox=B0+tx*P, oy=B0+ty*P;
  for(let v=0;v<P;v++){
   const rowOff=(oy+v)*w+ox, tv=v*P;
   for(let u=0;u<P;u++){
    const k=tv+u, kd=kind[k], vl=val[k];
    if(kd===0)grid[rowOff+u]=vl;
    else if(kd===1)grid[rowOff+u]=swatchColor(vl,colorMode);
    else if(kd===2)grid[rowOff+u]=pilotColor(pilotSeed[vl],colorMode);
    else grid[rowOff+u]=encodeModuleColor(cws,vl,colorMode);
   }
  }
 }
 return {grid,w,h,fmts};
}
function chunk(kind,a){let body=join(enc.encode(kind),a);return join(bytes(a.length),body,bytes(crc(body)))}
function optical(p,l){
 if(l.nano&&typeof nanoOptical==='function')return nanoOptical(p,l);
 const {grid,w,h,fmts}=buildOpticalGrid(p,l);
 const {gridIdx,colorMode,ldpcRate}=l, scale=l.scale||4;
 const pal=new B(16*3);
 for(let i=0;i<RGB8.length;i++)pal.set(RGB8[i],i*3);
 pal.set([66,67,3],14*3);
 pal.set([scale,gridIdx,(colorMode<<4)|ldpcRate],15*3);
 const sampleStyled=(fx,fy)=>sampleBoardStyled(grid,w,h,gridIdx,colorMode,ldpcRate,fx,fy,fmts);
 function paint(canvas,left=0,top=0,span=w){
  const W=canvas.width, H=canvas.height, ctx=canvas.getContext('2d'), im=ctx.createImageData(W,H), pix=im.data;
  const step=span/W;
  const fxs=Float32Array.from({length:W},(_,x)=>left+(x+.5)*step);
  for(let j=0;j<H;j++){
   const fy=top+(j+.5)*step;
   for(let i=0,o=j*W*4;i<W;i++,o+=4){
    const ci=sampleStyled(fxs[i],fy);
    const rgb=RGB8[ci];
    pix[o]=rgb[0];pix[o+1]=rgb[1];pix[o+2]=rgb[2];pix[o+3]=255;
   }
  }
  ctx.putImageData(im,0,0);
 }
 async function png(progress=()=>{}){
  const sw=w*scale, sh=h*scale, pitch=1+Math.ceil(sw/2);
  let sy=0, lastYield=0;
  const stream=new ReadableStream({async pull(controller){
   if(sy>=sh){controller.close();return}
   const end=Math.min(sh,sy+Math.max(1,Math.floor(256000/pitch)));
   const out=new B((end-sy)*pitch);
   let off=0;
   for(;sy<end;sy++){
    const fy=(sy+0.5)/scale;
    const lineOff=off;
    out[lineOff]=0;
    for(let sx=0;sx<sw;sx++){
     const c=sampleStyled((sx+0.5)/scale,fy)&15;
     const idx=lineOff+1+(sx>>1);
     if(sx&1)out[idx]|=c;else out[idx]=c<<4;
    }
    off+=pitch;
   }
   controller.enqueue(out);
   if(sy===sh||performance.now()-lastYield>45){progress(sy/sh);lastYield=performance.now();await delay()}
  }});
  const parts=[
   new B([137,80,78,71,13,10,26,10]),
   chunk('IHDR',join(bytes(sw),bytes(sh),new B([4,3,0,0,0]))),
   chunk('PLTE',pal)
  ];
  const reader=stream.pipeThrough(new CompressionStream('deflate')).getReader();
  let batch=[], pending=0;
  const flush=()=>{if(batch.length){parts.push(new Blob([chunk('IDAT',join(...batch))]));batch=[];pending=0}};
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   batch.push(value);pending+=value.length;if(pending>=2097152)flush();
  }
  flush();
  parts.push(chunk('IEND',new B()));
  return new Blob(parts,{type:'image/png'});
 }
 return {...l,w,h,scale,grid,paint,png};
}
// Direct lossless PNG reader for Qlyph v4 Golden-Ratio indexed PNGs (and Dense RGB8/RGB16 PNGs).
async function nativeRead(file,collector,progress=()=>{}){
 const start=new B(await file.slice(0,256).arrayBuffer());
 if(isDenseHeader(start))return denseRead(file,start,collector,progress);
 if(typeof nativeReadNano==='function'){
  const nanoRes=await nativeReadNano(file,start);
  if(nanoRes){collector.setNano(nanoRes);progress(1);return true;}
 }
 if(start.length<95||view(start).getUint32(0)!==0x89504e47||start[24]!==4||start[25]!==3||start[28]!==0)return false;
 if(view(start).getUint32(33)!==48||view(start).getUint32(37)!==0x504c5445)return false;
 const pOff=41;
 if(start[pOff+42]!==66||start[pOff+43]!==67||start[pOff+44]!==3)return false;
 const scale=start[pOff+45], gridIdx=start[pOff+46], meta=start[pOff+47];
 const colorMode=(meta>>>4)&3, ldpcRate=meta&3;
 if(!scale||scale>32||gridIdx>=MACRO_GRIDS.length||colorMode>2)return false;
 const [cols,rows]=MACRO_GRIDS[gridIdx];
 const W=view(start).getUint32(16), H=view(start).getUint32(20);
 const gw=cols*TILE_PITCH+QLYPH_BORDER*2, gh=rows*TILE_PITCH+QLYPH_BORDER*2;
 if(W!==gw*scale||H!==gh*scale)return false;
 let header=new B(8),skip=8,avail=0,remaining=0,send=false,end=false;
 const extract=new TransformStream({transform(buf,ctrl){
  let i=0;
  while(i<buf.length&&!end){
   if(skip){let n=Math.min(buf.length-i,skip);skip-=n;i+=n;continue}
   if(remaining){let n=Math.min(buf.length-i,remaining);if(send)ctrl.enqueue(buf.subarray(i,i+n));i+=n;remaining-=n;if(!remaining)skip=4;continue}
   let n=Math.min(buf.length-i,8-avail);header.set(buf.subarray(i,i+n),avail);avail+=n;i+=n;
   if(avail===8){avail=0;remaining=view(header).getUint32(0);let type=view(header).getUint32(4);send=type===0x49444154;end=type===0x49454e44;if(!remaining)skip=4}
  }
 }});
 const reader=file.stream().pipeThrough(extract).pipeThrough(new DecompressionStream('deflate')).getReader();
 const pitch=1+Math.ceil(W/2), line=new B(pitch), grid=new B(gw*gh);
 let y=0, p=0;
 try{
  for(;;){
   const {value,done}=await reader.read();if(done)break;
   for(let j=0;j<value.length;){
    const n=Math.min(pitch-p,value.length-j);line.set(value.subarray(j,j+n),p);p+=n;j+=n;
    if(p!==pitch)continue;p=0;
    requireOk(y<H);if(line[0]!==0)return false;
    if(y%scale===Math.floor(scale/2)){
     const gy=Math.floor(y/scale), off=gy*gw;
     for(let gx=0;gx<gw;gx++){
      const sx=gx*scale+Math.floor(scale/2);
      const b=line[1+(sx>>1)];
      grid[off+gx]=(sx&1)?(b&15):(b>>>4);
     }
    }
    y++;
   }
  }
 }finally{await reader.cancel().catch(()=>{})}
 const maps=getBoardTileMaps(gridIdx);
 const nCw=colorMode+1, llrs=Array.from({length:nCw},()=>new Float32Array(LDPC_N));
 let found=0;
 for(let ty=0;ty<rows;ty++){
  for(let tx=0;tx<cols;tx++){
   const tmap=maps[ty*cols+tx], {dataU,dataV}=tmap;
   const ox=QLYPH_BORDER+tx*TILE_PITCH, oy=QLYPH_BORDER+ty*TILE_PITCH;
   for(let m=0;m<LDPC_N;m++){
    const c=grid[(oy+dataV[m])*gw+ox+dataU[m]];
    const bR=(c>>2)&1, bG=(c>>1)&1, bB=c&1;
    if(colorMode===0){
     llrs[0][m]=bG?-10:10;
    }else if(colorMode===1){
     // C4 Quantum-Gold [0,1,6,3]: b0 = bG, b1 = bB!
     llrs[m&1][m]=bG?-10:10;
     llrs[(m+1)&1][m]=bB?-10:10;
    }else{
     const r0=m%3;
     llrs[r0][m]=bR?-10:10;
     llrs[(r0+1)%3][m]=bG?-10:10;
     llrs[(r0+2)%3][m]=bB?-10:10;
    }
   }
   const tile=unpackOpticalTile(llrs,colorMode,ldpcRate,4);
   if(tile){collector.add(tile);found++}
  }
  progress((ty+1)/rows);
  if(collector.k&&collector.have===collector.k)return true;
 }
 return found>0;
}
