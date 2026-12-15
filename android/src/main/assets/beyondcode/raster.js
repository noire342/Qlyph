// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph v4 (BC03) A2 Hexagonal Honeycomb Lattice (+15.47% Thue 2D packing density, 100% Voronoi fill, ZERO white gaps!)
// + Razor-Thin Chiral D4 Octagonal Frame (BORDER=6) + Invisible 2x2 Photogrammetric Saddle Crossings.
const BC03_BORDER=BOARD_BORDER;
const TILE_PILOTS=136;
// Studio Photonic Palette (RGB cube vertices tuned for >92% linear gamut volume & zero garish JAB-Code clash):
// 0=Obsidian, 1=Royal Cobalt, 2=Quantum Emerald, 3=Arctic Cyan, 4=Laser Crimson, 5=Plasma Orchid, 6=Solar Gold, 7=Ceramic Pearl;
// 8=Frame Obsidian, 9=Pure White quiet/moat.
const RGB8=[
 [10,14,24],[24,62,248],[0,224,96],[0,228,248],
 [246,30,56],[236,20,212],[250,218,16],[248,250,254],
 [10,14,24],[255,255,255]
];
// C4 CMYK even-parity RGB tetrahedron: R ^ G ^ B == 0 -> K(000), C(011), M(101), Y(110).
const C4_COLORS=[0,3,5,6];
const C2_COLORS=[0,7];
// Swatch coordinates inside a 46x46 tile: [u0, v0, rgbIndex] for 8 2x2 swatches.
const TILE_SWATCHES=[
 [4,0,0],[0,4,7],[40,0,1],[44,4,6],
 [0,40,2],[4,44,5],[44,40,3],[40,44,4]
];
// Precompute deterministic 46x46 tile map:
// kind: 0 = anchor, 1 = swatch, 2 = pilot, 3 = data (exactly 1944 entries).
const TILE_KIND=new Uint8Array(TILE_PITCH*TILE_PITCH);
const TILE_VAL=new Int16Array(TILE_PITCH*TILE_PITCH).fill(-1);
const TILE_DATA_U=new Uint8Array(LDPC_N);
const TILE_DATA_V=new Uint8Array(LDPC_N);
const TILE_PILOT_U=new Uint8Array(TILE_PILOTS);
const TILE_PILOT_V=new Uint8Array(TILE_PILOTS);
const TILE_PILOT_SEED=new Uint8Array(TILE_PILOTS);
{
 const P=TILE_PITCH;
 TILE_KIND.fill(3);
 // 1. Four 1x1 corner pixels forming sleek invisible 2x2 Photogrammetric Checkerboard Saddle Crossings (■□/□■) at every tile vertex!
 //    Uses only 4 modules per tile (down from 36 = -89% anchor overhead, ZERO bullseyes or crystals!).
 const setAnchor=(u,v,dark)=>{TILE_KIND[v*P+u]=0;TILE_VAL[v*P+u]=dark?0:7;};
 setAnchor(0,0,true);
 setAnchor(P-1,0,false);
 setAnchor(0,P-1,false);
 setAnchor(P-1,P-1,true);
 // 2. Eight 2x2 calibration swatches.
 for(let s=0;s<8;s++){
  const [u0,v0,ci]=TILE_SWATCHES[s];
  for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){
   const k=(v0+dy)*P+(u0+dx);
   TILE_KIND[k]=1;TILE_VAL[k]=ci;
  }
 }
 // 3. Golden-Angle Fibonacci Phyllotaxis Pilot Lattice (136 isotropic blue-noise pilots inside [2..43]^2).
 const pilots=[], phiAngle=2*Math.PI/(PHI*PHI), mid=(P-1)*0.5;
 for(let k=0;pilots.length<TILE_PILOTS&&k<900;k++){
  const r=Math.sqrt((k+0.5)/TILE_PILOTS)*(P*0.56);
  const u=Math.round(mid+r*Math.cos(k*phiAngle));
  const v=Math.round(mid+r*Math.sin(k*phiAngle));
  if(u<2||u>P-3||v<2||v>P-3)continue;
  if(TILE_KIND[v*P+u]!==3)continue;
  let close=false;
  for(let j=0;j<pilots.length;j++){
   const du=pilots[j][0]-u, dv=pilots[j][1]-v;
   if(du*du+dv*dv<5){close=true;break;}
  }
  if(close)continue;
  TILE_KIND[v*P+u]=2;
  pilots.push([u,v]);
 }
 let ps0=0x9e3779b9;
 while(pilots.length<TILE_PILOTS){
  ps0=(Math.imul(ps0,1664525)+1013904223)>>>0;
  const u=2+((ps0>>>16)%(P-4)), v=2+((ps0>>>8)%(P-4));
  if(TILE_KIND[v*P+u]===3){TILE_KIND[v*P+u]=2;pilots.push([u,v]);}
 }
 let ps=0x51f2c3a7;
 for(let i=0;i<TILE_PILOTS;i++){
  const [u,v]=pilots[i];
  TILE_KIND[v*P+u]=2;
  ps=(Math.imul(ps,1664525)+1013904223)>>>0;
  TILE_PILOT_U[i]=u;TILE_PILOT_V[i]=v;TILE_PILOT_SEED[i]=(ps>>>24)&7;
  TILE_VAL[v*P+u]=i;
 }
 // 4. Remaining 1944 positions are data modules.
 let di=0;
 for(let v=0;v<P;v++)for(let u=0;u<P;u++){
  if(TILE_KIND[v*P+u]===3){
   TILE_VAL[v*P+u]=di;
   TILE_DATA_U[di]=u;TILE_DATA_V[di]=v;
   di++;
  }
 }
 requireOk(di===LDPC_N,'Mappa tile non valida');
}
function pilotColor(seedVal,colorMode){
 if(colorMode===0)return C2_COLORS[seedVal&1];
 if(colorMode===1)return C4_COLORS[seedVal&3];
 return seedVal&7;
}
function swatchColor(rgbIdx,colorMode){
 if(colorMode===0)return (rgbIdx===0||rgbIdx===1||rgbIdx===2||rgbIdx===4)?0:7;
 return rgbIdx;
}
function formatCodeword(side,colorMode,ldpcRate,sideId){
 // 12 bits: [version=2 (2b)][side-1 (4b)][colorMode (2b)][ldpcRate (2b)][sideId (2b)]
 const v12=((2&3)<<10)|(((side-1)&15)<<6)|((colorMode&3)<<4)|((ldpcRate&3)<<2)|(sideId&3);
 return golayEncode(v12);
}
function parseFormat12(v12){
 const ver=(v12>>>10)&3;
 if(ver!==2)return null;
 const side=((v12>>>6)&15)+1;
 const colorMode=(v12>>>4)&3;
 const ldpcRate=(v12>>>2)&3;
 const sideId=v12&3;
 if(colorMode>2||side<1||side>MAX_OPTICAL_SIDE)return null;
 return {side,colorMode,ldpcRate,sideId};
}
function tileSlotAt(tx,ty,cols){
 return ty*cols+((tx+Math.floor(ty*cols/PHI))%cols);
}
function encodeModuleColor(cws,modIdx,colorMode){
 if(colorMode===0)return cws[0][modIdx]?7:0;
 if(colorMode===1){
  // Cyclic channel rotation balances both codewords evenly across CMYK bits.
  const b0=cws[modIdx&1][modIdx], b1=cws[(modIdx+1)&1][modIdx];
  return C4_COLORS[(b0<<1)|b1];
 }
 // C8: cyclic rotation across (R, G, B) so Green's superior SNR lifts all 3 codewords equally.
 const r0=modIdx%3;
 const bR=cws[r0][modIdx], bG=cws[(r0+1)%3][modIdx], bB=cws[(r0+2)%3][modIdx];
 return (bR<<2)|(bG<<1)|bB;
}
// Build the complete Qlyph v4 A2 Hex-Lattice data grid (U x V Uint8Array of palette indices 0..7) + 4 Golay format words.
function buildOpticalGrid(pkg,l){
 const {cols,rows,colorMode,ldpcRate}=l;
 const P=TILE_PITCH, U=cols*P, V=rows*P;
 const hexGrid=new Uint8Array(U*V);
 for(let ty=0;ty<rows;ty++)for(let tx=0;tx<cols;tx++){
  const slot=tileSlotAt(tx,ty,cols);
  const cws=opticalTileCodewords(pkg,l,slot);
  const ox=tx*P, oy=ty*P;
  for(let v=0;v<P;v++){
   const rowOff=(oy+v)*U+ox, tv=v*P;
   for(let u=0;u<P;u++){
    const k=tv+u, kind=TILE_KIND[k], val=TILE_VAL[k];
    if(kind===0)hexGrid[rowOff+u]=val;
    else if(kind===1)hexGrid[rowOff+u]=swatchColor(val,colorMode);
    else if(kind===2)hexGrid[rowOff+u]=pilotColor(TILE_PILOT_SEED[val],colorMode);
    else hexGrid[rowOff+u]=encodeModuleColor(cws,val,colorMode);
   }
  }
 }
 const fmts=[
  formatCodeword(cols,colorMode,ldpcRate,0),
  formatCodeword(cols,colorMode,ldpcRate,1),
  formatCodeword(cols,colorMode,ldpcRate,2),
  formatCodeword(cols,colorMode,ldpcRate,3)
 ];
 const {pw,ph}=macroGeom(cols,rows);
 return {hexGrid,U,V,pw,ph,fmts};
}
// Shared 100.00% Voronoi Hexagonal Honeycomb lookup (Thue A2 lattice — ZERO white corner gaps!).
function hexFieldSample(fx,fy,ox,oy,U,V,hexGrid){
 const lx=fx-ox-0.5, ly=fy-oy-0.5;
 const v0=Math.floor(ly/HEX_Y);
 let bestU=-1, bestV=-1, bestD2=1e9;
 for(let dv=0;dv<=1;dv++){
  const v=v0+dv;
  if(v<0||v>=V)continue;
  const shift=(v&1)*0.5;
  const u0=Math.floor(lx-shift);
  for(let du=0;du<=1;du++){
   const u=u0+du;
   if(u<0||u>=U)continue;
   const dx=lx-(u+shift), dy=ly-v*HEX_Y;
   const d2=dx*dx+dy*dy;
   if(d2<bestD2){bestD2=d2;bestU=u;bestV=v;}
  }
 }
 // Unit-pitch Voronoi hexagon circumradius^2 = 1/3 = 0.33333 -> 0.34 guarantees 100% solid interior fill + crisp hex silhouette!
 if(bestU<0||bestD2>0.34)return 9;
 return hexGrid[bestV*U+bestU];
}
function chunk(kind,a){let body=join(enc.encode(kind),a);return join(bytes(a.length),body,bytes(crc(body)))}
function optical(p,l){
 if(l.nano&&typeof nanoOptical==='function')return nanoOptical(p,l);
 const {hexGrid,U,V,pw,ph,fmts}=buildOpticalGrid(p,l);
 const {cols,rows,colorMode}=l, B0=BC03_BORDER, P=TILE_PITCH, PY=P*HEX_Y;
 const scale=l.scale||4;
 const pal=new B(16*3);
 for(let i=0;i<RGB8.length;i++)pal.set(RGB8[i],i*3);
 pal.set([66,67,3],14*3);
 pal.set([scale,l.cols,(l.colorMode<<4)|l.ldpcRate],15*3);
 // Razor-Thin Chiral D4 Octagonal Qlyph FRAME (BORDER=6, FC=1.5, rail [0.7..2.3]) + 100% Voronoi A2 Hex-Lattice!
 const armBase=Math.min(8.5,Math.min(pw,ph)*0.125);
 const fStep=Math.min(2.0,(Math.min(pw,ph)-14.0)/24);
 const fSpan=24*fStep, fStartX=(pw-fSpan)*0.5, fStartY=(ph-fSpan)*0.5;
 function sampleStyled(fx,fy){
  if(fx<0||fy<0||fx>=pw||fy>=ph)return 9;
  const dx=Math.min(fx,pw-fx), dy=Math.min(fy,ph-fy);
  // 1. Chiral D4 Octagonal Frame + Asymmetric Outer Chevrons (breaks all 8 D4 symmetries even in B&W!).
  if(dx<2.4||dy<2.4){
   const isR=fx>=pw*0.5, isB=fy>=ph*0.5;
   // BR corner: subtle Qlyph Cyan orientation jewel tucked inside the outer chamfer bevel (keeps inner moat 100% unbroken!).
   if(isR&&isB&&dx+dy>=1.15&&dx+dy<1.68&&dx>=0.45&&dy>=0.45)return colorMode>0?3:0;
   // Outer 45-deg octagonal microchip chamfer
   if(dx+dy<1.68)return 9;
   // Chiral corner outer wings: TL=1.25x heavy, TR=0.85x medium, BR=0.55x short, BL=clean chamfer (0x)!
   if(!isR&&!isB){
    if(dx>=0.32&&dy>=0.32&&((dx<=2.3&&dy<=armBase*1.25)||(dy<=2.3&&dx<=armBase*1.25)))return 0;
   }else if(isR&&!isB){
    if(dx>=0.42&&dy>=0.42&&((dx<=2.3&&dy<=armBase*0.85)||(dy<=2.3&&dx<=armBase*0.85)))return 0;
   }else if(isR&&isB){
    if(dx>=0.48&&dy>=0.48&&((dx<=2.3&&dy<=armBase*0.55)||(dy<=2.3&&dx<=armBase*0.55)))return 0;
   }
   // Continuous uniform Frame rail [0.7..2.3] (exact blur-invariant centerline FC=1.5!)
   if(dx>=0.7&&dy>=0.7&&(dx<=2.3||dy<=2.3))return 0;
   return 9;
  }
  // 2. Crisp inner white isolation moat [2.3..3.4]
  if(dx<3.4||dy<3.4)return 9;
  // 3. Four redundant 24-bit Golay(24,12) format strips in [3.4..5.0] (centered at 4.2, clockwise T->R->B->L!)
  if(dx<5.0||dy<5.0){
   if(fy>=3.4&&fy<5.0&&fx>=fStartX&&fx<fStartX+fSpan){
    const i=Math.floor((fx-fStartX)/fStep);
    return ((fmts[0]>>>(23-i))&1)?0:9;
   }
   if(pw-fx>=3.4&&pw-fx<5.0&&fy>=fStartY&&fy<fStartY+fSpan){
    const i=Math.floor((fy-fStartY)/fStep);
    return ((fmts[1]>>>(23-i))&1)?0:9;
   }
   if(ph-fy>=3.4&&ph-fy<5.0&&fx>=fStartX&&fx<fStartX+fSpan){
    const i=Math.floor((pw-fx-fStartX)/fStep);
    return ((fmts[2]>>>(23-i))&1)?0:9;
   }
   if(fx>=3.4&&fx<5.0&&fy>=fStartY&&fy<fStartY+fSpan){
    const i=Math.floor((ph-fy-fStartY)/fStep);
    return ((fmts[3]>>>(23-i))&1)?0:9;
   }
   return 9;
  }
  // 4. Invisible 2x2 Photogrammetric Saddle Crossings (■□/□■) at every tile vertex (zero overlap with data/swatches!).
  const tx=Math.max(0,Math.min(cols,Math.round((fx-B0)/P)));
  const ty=Math.max(0,Math.min(rows,Math.round((fy-B0)/PY)));
  const vx=B0+tx*P, vy=B0+ty*PY;
  if(Math.abs(fx-vx)<0.80&&Math.abs(fy-vy)<0.74){
   return ((fx<vx)===(fy<vy))?0:7;
  }
  // 5. 100.00% Full Voronoi Hexagonal Honeycomb Data Field (ZERO white gaps!).
  if(dx<5.4||dy<5.4)return 9;
  return hexFieldSample(fx,fy,B0,B0,U,V,hexGrid);
 }
 function paint(canvas,left=0,top=0,span=pw){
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
  const sw=Math.round(pw*scale), sh=Math.round(ph*scale), pitch=1+Math.ceil(sw/2);
  let sy=0, lastYield=0;
  const stream=new ReadableStream({async pull(controller){
   if(sy>=sh){controller.close();return}
   const end=Math.min(sh,sy+Math.max(1,Math.floor(256000/pitch)));
   const out=new B((end-sy)*pitch);
   let off=0;
   for(;sy<end;sy++){
    const fy=(sy+0.5)*ph/sh;
    const lineOff=off;
    out[lineOff]=0;
    for(let sx=0;sx<sw;sx++){
     const c=sampleStyled((sx+0.5)*pw/sw,fy)&15;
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
 return {...l,w:pw,h:ph,scale,hexGrid,paint,png};
}
// Direct lossless PNG reader for Qlyph v4 Hex-Lattice indexed PNGs (and Dense RGB8/RGB16 PNGs).
async function nativeRead(file,collector,progress=()=>{}){
 const start=new B(await file.slice(0,256).arrayBuffer());
 if(isDenseHeader(start))return denseRead(file,start,collector,progress);
 if(typeof nativeReadNano==='function'){
  const nanoRes=await nativeReadNano(file,start);
  if(nanoRes){collector.setNano(nanoRes);progress(1);return true;}
 }
 if(start.length<95||view(start).getUint32(0)!==0x89504e47||start[24]!==4||start[25]!==3||start[28]!==0)return false;
 // PLTE starts at byte 33: 4 len + 4 'PLTE' + 48 bytes palette.
 if(view(start).getUint32(33)!==48||view(start).getUint32(37)!==0x504c5445)return false;
 const pOff=41;
 if(start[pOff+42]!==66||start[pOff+43]!==67||start[pOff+44]!==3)return false;
 const scale=start[pOff+45], cols=start[pOff+46], meta=start[pOff+47];
 const colorMode=(meta>>>4)&3, ldpcRate=meta&3;
 const W=view(start).getUint32(16), H=view(start).getUint32(20);
 const {pw,ph}=macroGeom(cols,cols);
 if(!scale||scale>32||!cols||cols>MAX_OPTICAL_SIDE||colorMode>2||W!==Math.round(pw*scale)||H!==Math.round(ph*scale))return false;
 // Precompute exact integer pixel rows for every hex row v in [0 .. V-1].
 const U=cols*TILE_PITCH, V=cols*TILE_PITCH;
 const rowMap=new Int32Array(H).fill(-1);
 for(let v=0;v<V;v++){
  const py=Math.max(0,Math.min(H-1,Math.floor((BC03_BORDER+v*HEX_Y+0.5)*H/ph)));
  rowMap[py]=v;
 }
 // Stream IDAT bytes & inflate.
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
 const pitch=1+Math.ceil(W/2), line=new B(pitch), hexGrid=new B(U*V);
 let y=0, p=0;
 try{
  for(;;){
   const {value,done}=await reader.read();if(done)break;
   for(let j=0;j<value.length;){
    const n=Math.min(pitch-p,value.length-j);line.set(value.subarray(j,j+n),p);p+=n;j+=n;
    if(p!==pitch)continue;p=0;
    requireOk(y<H);if(line[0]!==0)return false;
    const v=rowMap[y];
    if(v>=0){
     const off=v*U, shift=(v&1)*0.5;
     for(let u=0;u<U;u++){
      const sx=Math.max(0,Math.min(W-1,Math.floor((BC03_BORDER+u+shift+0.5)*W/pw)));
      const b=line[1+(sx>>1)];
      hexGrid[off+u]=(sx&1)?(b&15):(b>>>4);
     }
    }
    y++;
   }
  }
 }finally{await reader.cancel().catch(()=>{})}
 // Decode every tile directly from exact hex palette indices.
 const nCw=colorMode+1, llrs=Array.from({length:nCw},()=>new Float32Array(LDPC_N));
 let found=0;
 for(let ty=0;ty<cols;ty++){
  for(let tx=0;tx<cols;tx++){
   const ox=tx*TILE_PITCH, oy=ty*TILE_PITCH;
   for(let m=0;m<LDPC_N;m++){
    const c=hexGrid[(oy+TILE_DATA_V[m])*U+ox+TILE_DATA_U[m]];
    const bR=(c>>2)&1, bG=(c>>1)&1, bB=c&1;
    if(colorMode===0){
     llrs[0][m]=bG?-10:10;
    }else if(colorMode===1){
     llrs[m&1][m]=bR?-10:10;
     llrs[(m+1)&1][m]=bG?-10:10;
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
  progress((ty+1)/cols);
  if(collector.k&&collector.have===collector.k)return true;
 }
 return found>0;
}
