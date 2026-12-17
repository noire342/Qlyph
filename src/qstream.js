// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph-ULTRA #5 — Qlyph Stream: rateless Fountain (GF(256) random-linear) + optical Vernier.
// Screen->camera transfer: every frame is a fresh rateless combination of the source symbols, so a
// receiver can start at ANY frame, fuse only the good tiles, ignore reflections/dropouts, and finish
// after k+ε frames — no carousel restart, no Wi-Fi/Bluetooth/cable. A gold vernier marker rotating
// along the frame lets the camera cheaply tell new frames from roll-shutter duplicates before any
// LDPC decode (coarse sync), while the tile header carries the exact frame index (fine sync).

// Deterministic per-frame GF(256) coefficient vector (regenerated identically at the receiver).
function fountainCoeffs(frameIdx,k){
 const c=new Uint8Array(k);
 if(frameIdx<k){c[frameIdx]=1;return c;} // systematic prefix
 let s=(Math.imul(frameIdx+1,2654435761))>>>0;
 const rnd=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return s>>>0;};
 let any=false;
 for(let i=0;i<k;i++){const r=rnd();if(r&1){c[i]=1+((r>>>1)%255);any=true;}}
 if(!any)c[frameIdx%k]=1;
 return c;
}
// One rateless symbol = GF(256) linear combination of the k source symbols.
function fountainSymbol(stream,k,frameIdx,symSize){
 const c=fountainCoeffs(frameIdx,k),out=new Uint8Array(symSize);
 for(let i=0;i<k;i++){const f=c[i];if(!f)continue;const off=i*symSize,b=f<<8;
  for(let j=0;j<symSize;j++){const v=stream[off+j];if(v)out[j]^=mt[b+v];}}
 return out;
}
// Frame tile codewords: header(shortId, frameIdx, k) + fountain symbol + CRC, then LDPC.
function fountainTileCodewords(stream,k,shortId,l,frameIdx){
 const {colorMode,ldpcRate}=l,symSize=tileSymSize(colorMode,ldpcRate);
 const totalInfo=tileInfoBytes(colorMode,ldpcRate),buf=new Uint8Array(totalInfo),dv=view(buf);
 dv.setUint16(0,shortId);dv.setUint16(2,frameIdx&0xffff);dv.setUint16(4,k);
 buf.set(fountainSymbol(stream,k,frameIdx,symSize),TILE_HDR);
 dv.setUint32(6,qlyphTileCrc(buf,colorMode,ldpcRate));
 const nCw=colorMode+1,cwBytes=LDPC_INFO_BYTES[ldpcRate],cws=[];
 for(let w=0;w<nCw;w++)cws.push(ldpcEncode(buf.subarray(w*cwBytes,(w+1)*cwBytes),ldpcRate));
 return cws;
}
// Rateless collector: gather any k+ε distinct good frames (any order), solve GF(256).
class FountainCollector{
 constructor(symSize){this.symSize=symSize;this.syms=new Map();this.k=0;this.shortId=-1;this.have=0;this.dupes=0;}
 add(frameIdx,bytes,k,shortId){
  if(this.k===0){this.k=k;this.shortId=shortId;}
  if(k!==this.k||shortId!==this.shortId)return false;
  if(this.syms.has(frameIdx)){this.dupes++;return false;}
  this.syms.set(frameIdx,bytes);this.have++;return true;
 }
 ready(extra=2){return this.k>0&&this.have>=this.k+extra;}
 recoverStream(){
  const k=this.k,S=this.symSize;
  if(this.have<k)throw Error('Fountain: frame insufficienti');
  const rows=[];
  for(const [idx,bytes] of this.syms){const c=fountainCoeffs(idx,k);const row=new Uint8Array(k+S);row.set(c,0);row.set(bytes.subarray(0,S),k);rows.push(row);}
  for(let col=0;col<k;col++){
   let pr=-1;for(let r=col;r<rows.length;r++)if(rows[r][col]){pr=r;break;}
   if(pr<0)throw Error('Fountain: rango insufficiente (raccogli più frame)');
   if(pr!==col){const t=rows[col];rows[col]=rows[pr];rows[pr]=t;}
   const f=inv(rows[col][col])<<8;
   for(let j=col;j<k+S;j++)rows[col][j]=mt[f+rows[col][j]];
   for(let r=0;r<rows.length;r++)if(r!==col&&rows[r][col])addMul(rows[r],rows[col],rows[r][col],col);
  }
  const stream=new Uint8Array(k*S);
  for(let i=0;i<k;i++)stream.set(rows[i].subarray(k,k+S),i*S);
  return stream;
 }
}
// ---- Optical Vernier: coarse frame sync from a rotating gold border marker ----
const VERNIER_STEPS=64;
function vernierOffset(frameIdx){return ((frameIdx%VERNIER_STEPS)+VERNIER_STEPS)%VERNIER_STEPS;}
// Border marker position (fraction along the top edge) for a frame; drawn in Solar Gold.
function vernierMarkXY(frameIdx,w,h){
 const t=vernierOffset(frameIdx)/VERNIER_STEPS;
 return {x:Math.round(2+t*(w-5)),y:1};
}
// Read the vernier coarse index from a rectified board luma (gold = bright on obsidian rail).
function readVernier(Y,W,H,w,h){
 // scan the top rail row band for the brightest gold pip position
 let best=-1,bx=0;
 for(let x=2;x<w-2;x++){
  let s=0;for(let dy=0;dy<2;dy++){const px=Math.min(W-1,x),py=Math.min(H-1,1+dy);s+=Y[py*W+px];}
  if(s>best){best=s;bx=x;}
 }
 const t=(bx-2)/Math.max(1,w-5);
 return Math.round(t*VERNIER_STEPS)%VERNIER_STEPS;
}

// Render one fountain frame as a full MACRO board grid (reuses the v4 tile geometry).
function buildFountainGrid(stream,k,shortId,l,frameIdx){
 const {gridIdx,cols,rows,colorMode}=l,B0=BOARD_BORDER,P=TILE_PITCH,w=cols*P+B0*2,h=rows*P+B0*2;
 const grid=new Uint8Array(w*h).fill(9);
 const set=(x,y,c)=>{if(x>=0&&x<w&&y>=0&&y<h)grid[y*w+x]=c;};
 for(let x=1;x<w-1;x++){set(x,1,0);set(x,2,0);set(x,h-3,0);set(x,h-2,0);}
 for(let y=1;y<h-1;y++){set(1,y,0);set(2,y,0);set(w-3,y,0);set(w-2,y,0);}
 for(let ty=0;ty<=rows;ty++)for(let tx=0;tx<=cols;tx++){const vx=B0+tx*P,vy=B0+ty*P;set(vx-1,vy-1,0);set(vx,vy-1,7);set(vx-1,vy,7);set(vx,vy,0);}
 const maps=getBoardTileMaps(gridIdx);
 // every tile of the frame carries the SAME fountain symbol (frameIdx) for spatial redundancy
 const cws=fountainTileCodewords(stream,k,shortId,l,frameIdx);
 for(let ty=0;ty<rows;ty++)for(let tx=0;tx<cols;tx++){
  const tmap=maps[ty*cols+tx],{kind,val,pilotSeed}=tmap,ox=B0+tx*P,oy=B0+ty*P;
  for(let v=0;v<P;v++){const rowOff=(oy+v)*w+ox,tv=v*P;
   for(let u=0;u<P;u++){const kk=tv+u,kd=kind[kk],vl=val[kk];
    if(kd===0)grid[rowOff+u]=vl;
    else if(kd===1)grid[rowOff+u]=swatchColor(vl,colorMode);
    else if(kd===2)grid[rowOff+u]=pilotColor(pilotSeed[vl],colorMode);
    else grid[rowOff+u]=encodeModuleColor(cws,vl,colorMode);
   }
  }
 }
 // vernier gold pip on the top rail
 const mk=vernierMarkXY(frameIdx,w,h);set(mk.x,mk.y,6);set(mk.x+1,mk.y,6);
 return {grid,w,h};
}
