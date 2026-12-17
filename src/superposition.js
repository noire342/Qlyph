// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph-ULTRA #2 — Superposition Coding (Cover broadcast / hierarchical modulation).
// TWO payloads in the SAME cm²: a robust BASE layer on the CMYK/RGB constellation vertices
// (readable far/blurred/dim) plus a FINE layer modulated at small amplitude around each vertex
// (readable close/sharp). The decoder resolves the base first, subtracts it, and decodes the fine
// residual — exactly the 5G/DVB-T2 layered-modulation trick, at zero extra module cost.
//
// Fine constellation = small regular tetrahedron (odd parity) in the unmixed ±1 chroma space,
// 2 fine bits per data module. Base C4 (2 b/m) + fine (2 b/m) = 4 b/m close-range; base C8 (3) +
// fine (2) = 5 b/m. The fine layer is invisible to legacy decoders (detected opportunistically by
// its own CRC) and never flips a base decision (amplitude << base decision margin).

const FINE_T=[[-1,-1,-1],[1,1,-1],[1,-1,1],[-1,1,1]]; // odd-parity tetrahedron (unit)
const FINE_DELTA_RGB=22;   // RGB amplitude of fine offset (base margin ~200 -> never flips)
const FINE_EPS=0.16;       // nominal amplitude in unmixed ±1 space (adaptive at decode)

// Fine tile codewords: reuse the C4 (2-codeword) LDPC framing for the fine payload.
function fineTileCodewords(pkgFine,l,slot){
 const k=Math.max(1,Math.min(l.count,Math.ceil(pkgFine.stream.length/tileSymSize(1,l.ldpcRate))));
 return opticalTileCodewords(pkgFine,{...l,colorMode:1,k},slot);
}

// Build a superposed truecolor RGBA board from a base module grid + fine payload.
// baseGrid: w*h color indices (from buildOpticalGrid). Returns {rgba,W,H,scale}.
function superposeEncode(baseGrid,w,h,l,pkgFine,scale){
 scale=scale||l.scale||4;
 const W=w*scale,H=h*scale,rgba=new Uint8ClampedArray(W*H*4);
 const P=TILE_PITCH,B=BOARD_BORDER,cols=l.cols,rows=l.rows;
 const maps=getBoardTileMaps(l.gridIdx);
 const fmts=typeof boardFormatWords==='function'?boardFormatWords(l.gridIdx,l.colorMode,l.ldpcRate):null;
 const useStyled=typeof sampleBoardStyled==='function';
 // per-tile fine codewords keyed by slot
 const fineBySlot=new Map();
 const fineSymAt=(tx,ty,m)=>{
  const slot=tileSlotAt(tx,ty,cols,rows);
  let cws=fineBySlot.get(slot);
  if(!cws){cws=fineTileCodewords(pkgFine,l,slot);fineBySlot.set(slot,cws);}
  return (cws[0][m]<<1)|cws[1][m];
 };
 for(let sy=0;sy<H;sy++){
  const fy=(sy+0.5)/scale, gy=Math.floor(fy), ty=Math.floor((gy-B)/P), inY=ty>=0&&ty<rows&&gy>=B;
  for(let sx=0;sx<W;sx++){
   const fx=(sx+0.5)/scale, gx=Math.floor(fx);
   const ci=useStyled?sampleBoardStyled(baseGrid,w,h,l.gridIdx,l.colorMode,l.ldpcRate,fx,fy,fmts):(baseGrid[gy*w+gx]&15);
   let rgb=RGB8[ci];
   const tx=Math.floor((gx-B)/P);
   if(inY&&tx>=0&&tx<cols&&gx>=B){
    const u=(gx-B)-tx*P,v=(gy-B)-ty*P;
    const tmap=maps[ty*cols+tx],k=v*P+u;
    if(tmap.kind[k]===3){
     const m=tmap.val[k],fs=fineSymAt(tx,ty,m),T=FINE_T[fs];
     rgb=[rgb[0]-FINE_DELTA_RGB*T[0],rgb[1]-FINE_DELTA_RGB*T[1],rgb[2]-FINE_DELTA_RGB*T[2]];
    }
   }
   const o=(sy*W+sx)*4;
   rgba[o]=rgb[0];rgba[o+1]=rgb[1];rgba[o+2]=rgb[2];rgba[o+3]=255;
  }
 }
 return {rgba,W,H,scale};
}

// Extract the fine tile from unmixed planes given a decoded BASE tile object.
// planes:{uR,uG,uB}; baseTile:{shortId,slot,k,part,colorMode,ldpcRate}; returns fine tile or null.
function extractFineTile(planes,baseTile,tmap,N,PAD,stats){
 const colorMode=baseTile.colorMode,ldpcRate=baseTile.ldpcRate;
 if(colorMode<1)return null;
 const {uR,uG,uB}=planes,{dataU,dataV}=tmap;
 const cwBytes=LDPC_INFO_BYTES[ldpcRate],nCw=colorMode+1;
 // reconstruct full base info bytes (header + part) then base codewords
 const baseInfo=new Uint8Array(nCw*cwBytes),dv=view(baseInfo);
 dv.setUint16(0,baseTile.shortId);dv.setUint16(2,baseTile.slot);dv.setUint16(4,baseTile.k);
 baseInfo.set(baseTile.part,TILE_HDR);dv.setUint32(6,qlyphTileCrc(baseInfo,colorMode,ldpcRate));
 const cws=[];for(let w=0;w<nCw;w++)cws.push(ldpcEncode(baseInfo.subarray(w*cwBytes,(w+1)*cwBytes),ldpcRate));
 const baseSign=new Float32Array(LDPC_N*3),baseCol=new Uint8Array(LDPC_N);
 for(let m=0;m<LDPC_N;m++){
  const c=encodeModuleColor(cws,m,colorMode);baseCol[m]=c;
  baseSign[m*3]=((c>>2)&1)?-1:1;baseSign[m*3+1]=((c>>1)&1)?-1:1;baseSign[m*3+2]=(c&1)?-1:1;
 }
 // residual vs ideal base vertex
 const res=new Float32Array(LDPC_N*3);
 for(let m=0;m<LDPC_N;m++){
  const k=(dataV[m]+PAD)*N+(dataU[m]+PAD);
  res[m*3]=uR[k]-baseSign[m*3];res[m*3+1]=uG[k]-baseSign[m*3+1];res[m*3+2]=uB[k]-baseSign[m*3+2];
 }
 // Per-base-color centering: the unmixed base deviates from ±1 by a color-dependent bias
 // (affine/ISI error) that masks the fine signal. Fine is zero-mean per color, so subtracting
 // the per-color mean residual calibrates out the bias and reveals the fine constellation.
 const sums=Array.from({length:8},()=>[0,0,0,0]);
 for(let m=0;m<LDPC_N;m++){const c=baseCol[m]&7;sums[c][0]+=res[m*3];sums[c][1]+=res[m*3+1];sums[c][2]+=res[m*3+2];sums[c][3]++;}
 const means=sums.map(s=>s[3]?[s[0]/s[3],s[1]/s[3],s[2]/s[3]]:[0,0,0]);
 let mags=[];
 for(let m=0;m<LDPC_N;m++){const mu=means[baseCol[m]&7];res[m*3]-=mu[0];res[m*3+1]-=mu[1];res[m*3+2]-=mu[2];mags.push(Math.hypot(res[m*3],res[m*3+1],res[m*3+2]));}
 mags.sort((a,b)=>a-b);const eps=Math.max(0.04,mags[mags.length>>1]/Math.sqrt(3));
 const noise=stats?Math.max(0.02,(stats.vR+stats.vG+stats.vB)/3):0.05;
 const scale=2/(noise+eps*eps*0.5);
 const llr0=new Float32Array(LDPC_N),llr1=new Float32Array(LDPC_N);
 const la=(a,b)=>a>b?a+Math.log1p(Math.exp(b-a)):b+Math.log1p(Math.exp(a-b));
 for(let m=0;m<LDPC_N;m++){
  const rr=res[m*3],gg=res[m*3+1],bb=res[m*3+2];
  // scores dot(res, T_k); T0=(-,-,-) T1=(+,+,-) T2=(+,-,+) T3=(-,+,+)
  const s0=(-rr-gg-bb)*scale,s1=(rr+gg-bb)*scale,s2=(rr-gg+bb)*scale,s3=(-rr+gg+bb)*scale;
  // bits: b0 = MSB (T0/T1 vs T2/T3), b1 = LSB
  const b0=la(s0,s1)-la(s2,s3), b1=la(s0,s2)-la(s1,s3);
  llr0[m]=b0;llr1[m]=b1;
 }
 return unpackOpticalTile([llr0,llr1],1,ldpcRate,32);
}

// Truecolor PNG writer (RGB8) for superposed boards (indexed PNG can't hold fine offsets).
async function srTruecolorPng(rgba,W,H){
 const pitch=1+W*3,raw=new Uint8Array(H*pitch);
 for(let y=0;y<H;y++){const o=y*pitch;raw[o]=0;for(let x=0;x<W;x++){const s=(y*W+x)*4;raw[o+1+x*3]=rgba[s];raw[o+2+x*3]=rgba[s+1];raw[o+3+x*3]=rgba[s+2];}}
 const idat=await zip(raw,'deflate');
 return new Blob([
  new Uint8Array([137,80,78,71,13,10,26,10]),
  chunk('IHDR',join(bytes(W),bytes(H),new Uint8Array([8,2,0,0,0]))),
  chunk('IDAT',idat),chunk('IEND',new Uint8Array())
 ],{type:'image/png'});
}
// Encoder entry point: base payload + fine payload in one superposed truecolor symbol.
function opticalSuperposed(pkgBase,l,pkgFine){
 const {grid,w,h}=buildOpticalGrid(pkgBase,l);
 const scale=l.scale||4;
 const {rgba,W,H}=superposeEncode(grid,w,h,l,pkgFine,scale);
 function paint(canvas){const ctx=canvas.getContext('2d'),im=ctx.createImageData(W,H);im.data.set(rgba);ctx.putImageData(im,0,0);}
 async function png(){return srTruecolorPng(rgba,W,H);}
 return {...l,w,h,scale,W,H,rgba,paint,png,superposed:true,fineId:pkgFine.shortId};
}
// Integrated dual-layer scan: normal base scan, then opportunistic fine extraction per base tile.
async function scanPixelsSuperposed(img,baseCollector,fineCollector,progress=()=>{},opts={}){
 const res=await scanPixels(img,baseCollector,progress,opts);
 const LS=typeof QLYPH_LAST_SCAN!=='undefined'?QLYPH_LAST_SCAN:null;
 if(!LS||!LS.board||!fineCollector)return res;
 const {nodes,maps,rgba,W,H,colorMode,ldpcRate,cols,rows}=LS;
 if(colorMode<1)return res;
 let fineFound=0, bestShift=null;
 const findShift=(q,tmap)=>{
  const cands=[[0,0],[-0.5,-0.5],[0.5,0.5],[-0.5,0.5],[0.5,-0.5],[-0.5,0],[0.5,0],[0,-0.5],[0,0.5],[-0.25,0],[0.25,0],[0,-0.25],[0,0.25]];
  let best=[0,0], bestC=-1e9;
  for(const [du,dv] of cands){
   const s=sampleTileRgb(rgba,W,H,q,du,dv,true);if(!s)continue;
   const p=unmixTile(s,colorMode);
   const st=measurePilotStats(p,colorMode,s.N,s.PAD,tmap);
   if(st.corr>bestC){bestC=st.corr;best=[du,dv];}
   if(du===0&&dv===0&&st.corr>=0.90)return best;
  }
  return best;
 };
 for(let ty=0;ty<rows;ty++)for(let tx=0;tx<cols;tx++){
  const q=[nodes[ty][tx],nodes[ty][tx+1],nodes[ty+1][tx+1],nodes[ty+1][tx]];
  const tmap=maps[ty*cols+tx];
  const bt=decodeTileFromQuad(rgba,W,H,q,colorMode,ldpcRate,tmap,true);
  if(!bt)continue;
  if(!bestShift)bestShift=findShift(q,tmap);
  const s=sampleTileRgb(rgba,W,H,q,bestShift[0],bestShift[1],true);if(!s)continue;
  const p=unmixTile(s,colorMode);
  const st=measurePilotStats(p,colorMode,s.N,s.PAD,tmap);
  const ft=extractFineTile(p,bt,tmap,s.N,s.PAD,st);
  if(ft&&fineCollector.add(ft))fineFound++;
 }
 return {...res,fineFound,superposed:true};
}
