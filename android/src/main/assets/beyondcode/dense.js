// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Static Dense PNG (RGB8 / RGB16) & High-Contrast Dual carrier.
// No external artwork required: uses a crisp architectural BeCode geometric pattern
// (or the BC03 optical raster directly in Dual mode).
const headerCount=n=>Math.max(3,Math.ceil(n/233));
const DENSE_MAGIC=0x42435304;
function balancedSlot(id,n,headers){
 let before=Math.ceil(id*headers/n),after=Math.ceil((id+1)*headers/n);
 return after>before?-1:id-after
}
function denseBlock(p,slot,count){
 let a=new B(325),v=view(a);
 if(slot<0){
  for(let i=0;i<320;i+=32){
   v.setUint32(i,DENSE_MAGIC);a.set(p.id,i+4);v.setUint32(i+20,p.body.length);
   v.setUint32(i+24,count);v.setUint32(i+28,crc(a,i,i+28))
  }
 }else if(slot<p.k)a.set(p.body.subarray(slot*SIZE,(slot+1)*SIZE));
 else a.set(denseParitySymbol(p,slot));
 v.setUint32(320,crc(a,0,320,~slot));return a
}
function goldenMix(n){n=Math.imul(n+1,0x9e3779b9);return (n^(n>>>16))>>>0}
function pixelMask(c,hash){return Math.imul(c+1,0x79b9)^hash}
// BCS5: a 13 x 5 RGB16 tile stores 325 octets (40 bits/pixel).
function write40(buf,at,rgb,data,pos,hash,last){
 const a=data[pos],b=data[pos+1],c=data[pos+2],d=data[pos+3],e=data[pos+4];
 const key=pixelMask(last,hash>>>16);
 const u=((a|b<<8)^key)&8191,v=((b>>5|c<<3|d<<11)^(hash>>>3)^key)&8191,w=((d>>2|e<<6)^hash^key)&8191;
 const r=(rgb>>16)*257-u,g=((rgb>>8)&255)*257-v,t=(rgb&255)*257-w;
 let x=Math.max(0,Math.min(7,(r+4096)>>13)),y=Math.max(0,Math.min(7,(g+4096)>>13)),z=Math.max(0,Math.min(7,(t+4096)>>13));
 if((x^y^z^(e>>7)^(key>>13))&1){
  const dr=r-x*8192,dg=g-y*8192,db=t-z*8192;
  const sr=x===0||x<7&&dr>=0?1:-1,sg=y===0||y<7&&dg>=0?1:-1,sb=z===0||z<7&&db>=0?1:-1;
  const er=4096-dr*sr,eg=4096-dg*sg,eb=4096-db*sb;
  if(eg*1.5<er&&eg*1.5<eb*.75)y+=sg;else if(er<eb*.75)x+=sr;else z+=sb
 }
 buf[at]=(x<<5)|(u>>8);buf[at+1]=u;buf[at+2]=(y<<5)|(v>>8);buf[at+3]=v;buf[at+4]=(z<<5)|(w>>8);buf[at+5]=w;
 return x<<6|y<<3|z
}
function read40(raw,at,data,pos,hash,last){
 const r=raw[at]<<8|raw[at+1],g=raw[at+2]<<8|raw[at+3],b=raw[at+4]<<8|raw[at+5];
 const key=pixelMask(last,hash>>>16);
 const u=(r^key)&8191,v=(g^(hash>>>3)^key)&8191,w=(b^hash^key)&8191;
 data[pos]=u;data[pos+1]=u>>8|v<<5;data[pos+2]=v>>3;data[pos+3]=v>>11|w<<2;
 data[pos+4]=w>>6|(((r^g^b^key)>>13)&1)<<7;
 return (r>>13)<<6|(g>>13)<<3|b>>13
}
// 100% Orthogonal Pixel-Aligned Chiral D4 Qlyph FRAME + O(1) Analytical Fibonacci Golden Spiral Dense Carrier!
// Preserves 100% of 12 b/px (RGB8) & 40 b/px (RGB16) capacity up to 500 MiB while keeping Qlyph's iconic Golden Spiral visible!
const _DENSE_B=2*Math.log(PHI)/Math.PI; // logarithmic Golden Spiral growth rate b ≈ 0.306349
const _DENSE_INV2PI=1/(2*Math.PI);
function proceduralTarget(x,y,w,h){
 const s=Math.min(w,h), a=Math.min(x,w-1-x), b=Math.min(y,h-1-y);
 const quiet=Math.max(4,Math.round(s*.012)), rail=quiet+Math.max(3,Math.round(s*.014));
 const moat=rail+Math.max(3,Math.round(s*.012)), arm=Math.max(16,Math.round(s*.085));
 const wing=Math.max(2,Math.round(s*.006));
 const isR=x>=w*0.5, isB=y>=h*0.5;
 if(!isR&&!isB&&a>=quiet-wing&&b>=quiet-wing&&((a<quiet&&b<arm*1.3)||(b<quiet&&a<arm*1.3)))return 0xffd010;
 if(isR&&isB&&a>=quiet-wing&&b>=quiet-wing&&a<rail-1&&b<rail-1)return 0xffd010;
 if(isR&&!isB&&a>=quiet-wing&&b>=quiet-wing&&((a<rail&&b<arm*0.85)||(b<rail&&a<arm*0.85)))return 0x080c16;
 if(a<quiet||b<quiet)return 0xf8fafc;
 if(a<rail||b<rail)return 0x080c16;
 if(a<moat||b<moat)return 0xf8fafc;
 // Normalized inner coordinates u, v in [0..1]
 const iw=Math.max(1,w-2*moat), ih=Math.max(1,h-2*moat);
 const u=(x-moat)/iw, v=(y-moat)/ih, asp=iw/ih;
 // 1. Golden-Section φ Rectangles (x1=0.618, y1=0.618, x2=0.854, y2=0.382)
 const x1=0.618034, y1=0.618034, x2=0.854102, y2=0.381966, lw=Math.max(0.0028,1.5/s);
 const onDiv=(Math.abs(u-x1)<lw)||(u>x1&&Math.abs(v-y1)<lw)||(v<y1&&Math.abs(u-x2)<lw)||(u>x1&&u<x2&&Math.abs(v-y2)<lw);
 // 2. O(1) Analytical Logarithmic Fibonacci Golden Spiral radiating from the Golden Eye (ex, ey)!
 const ex=x1+(x2-x1)*0.62, ey=y2+(y1-y2)*0.42;
 const dx=(u-ex)*asp, dy=v-ey, r=Math.hypot(dx,dy);
 if(r>0.006){
  const th=Math.atan2(dy,dx);
  const turn=(Math.log(r/0.014)/_DENSE_B-th)*_DENSE_INV2PI;
  const dist=Math.abs(turn-Math.round(turn))*6.283185*r*0.293;
  const sw=Math.max(0.006,3.2/s);
  if(dist<sw)return 0xffd010;        // Gleaming Solar Gold core of the Fibonacci Spiral!
  if(dist<sw*1.75)return 0x00d8ff;   // Electric Cyan photonic aura!
 }else{
  return 0xffd010;                   // Solar Gold Golden Eye focal point!
 }
 if(onDiv)return 0x00b8e6;           // Crisp Electric Cyan Golden-Section φ dividers!
 // Deep Obsidian-Indigo quantum micro-grain carrier (shows real dense pixel granularity!)
 const h0=goldenMix((x*374761393)^(y*668265263));
 const glow=Math.max(0,1-r*1.15);
 const cr=Math.min(255,10+((h0>>>24)&28)+Math.round(glow*26));
 const cg=Math.min(255,16+((h0>>>16)&30)+Math.round(glow*32));
 const cb=Math.min(255,34+((h0>>>8)&58)+Math.round(glow*72));
 return (cr<<16)|(cg<<8)|cb;
}
function staticImage(p,l,carrier=null){
 if(!l.dense)return optical(p,l);
 const {w,h,cols,rows,dx,dy,count,depth}=l, wide=depth===16, step=wide?6:3, pitch=1+w*step;
 let mapX=null, mapY=null, src=null;
 if(carrier&&carrier.rgb){
  const AW=carrier.w, AH=carrier.h||carrier.w; src=carrier.rgb;
  // Whole-pixel optical alignment for rectangular Golden-Ratio Dual boards!
  const map=(x,n,A)=>l.dual&&n>=A&&n-A<48?Math.max(0,Math.min(A-1,x-Math.floor((n-A)/2))):Math.floor((x+.5)*A/n);
  mapX=Uint16Array.from({length:w},(_,x)=>map(x,w,AW)*4);
  mapY=Uint32Array.from({length:h},(_,y)=>map(y,h,AH)*AW*4);
 }
 function target(x,y){
  if(src){let j=mapY[y]+mapX[x];return (src[j]<<16)|(src[j+1]<<8)|src[j+2]}
  return proceduralTarget(x,y,w,h);
 }
 const copies=headerCount(count);
 function encodeTile(id,buf,offset,line){
  const data=denseBlock(p,balancedSlot(id,count,copies),count);
  let hash=goldenMix(id), pos=0, baseX=(id%cols)*dx, baseY=Math.floor(id/cols)*dy, previous=0;
  for(let j=0;j<dy;j++){
   let at=offset+j*line;
   for(let i=0;i<dx;i++){
    const rgb=target(baseX+i,baseY+j);
    if(wide){
     hash=(Math.imul(hash,1664525)+1013904223)|0;
     previous=write40(buf,at,rgb,data,pos,hash,previous);
     at+=6;pos+=5;continue;
    }
    for(let b=16;b>=0;b-=8){
     const n=pos>>1, pair=(data[n]>>((pos&1)*4))&15;
     pos++;
     hash=(Math.imul(hash,1664525)+1013904223)|0;
     const residue=(pair^pixelMask(previous,hash>>>16))&15;
     const want=(rgb>>>b)&255;
     const hi=Math.max(0,Math.min(15,(want-residue+8)>>4));
     buf[at++]=(hi<<4)+residue;
     previous=hi;
    }
   }
  }
 }
 function paint(canvas,left=0,top=0,span=w){
  const W=canvas.width, H=canvas.height, ctx=canvas.getContext('2d'), im=ctx.createImageData(W,H), pix=im.data;
  const scale=span/W, exact=scale<1.6&&W*H<4300000;
  const line=dx*step, cache=new Map();
  for(let j=0;j<H;j++){
   const y=Math.max(0,Math.min(h-1,Math.floor(top+(j+.5)*scale))), ry=Math.floor(y/dy);
   if(exact&&j>0&&ry!==Math.floor((top+(j-.5)*scale)/dy))cache.clear();
   for(let x=0,o=j*W*4;x<W;x++,o+=4){
    const X=Math.max(0,Math.min(w-1,Math.floor(left+(x+.5)*scale)));
    if(exact){
     const i=ry*cols+Math.floor(X/dx);
     let tile=cache.get(i);
     if(!tile){tile=new B(line*dy);encodeTile(i,tile,0,line);cache.set(i,tile)}
     const k=(y%dy)*line+(X%dx)*step;
     pix[o]=tile[k];pix[o+1]=tile[k+step/3];pix[o+2]=tile[k+step*2/3];
    }else{
     const rgb=target(X,y);pix[o]=rgb>>>16;pix[o+1]=(rgb>>>8)&255;pix[o+2]=rgb&255;
    }
    pix[o+3]=255;
   }
  }
  ctx.putImageData(im,0,0);
 }
 async function png(progress=()=>{}){
  const parts=[new B([137,80,78,71,13,10,26,10]),chunk('IHDR',join(bytes(w),bytes(h),new B([depth,2,0,0,0])))];
  let s1=1, s2=0, last=0, batch=[], pending=0;
  const raw=new B(pitch*dy);
  for(let r=0;r<rows;r++){
   for(let x=0;x<cols;x++)encodeTile(r*cols+x,raw,1+x*dx*step,pitch);
   const body=new B(raw.length+Math.ceil(raw.length/65535)*5+(r===0?2:0)+(r===rows-1?4:0));
   let at=0;
   if(!r){body[0]=120;body[1]=wide?218:156;at=2}
   for(let i=0;i<raw.length;){
    const len=Math.min(65535,raw.length-i);
    body[at++]=Number(r===rows-1&&i+len===raw.length);
    body[at++]=len;body[at++]=len>>8;body[at++]=~len;body[at++]=~len>>8;
    body.set(raw.subarray(i,i+len),at);at+=len;i+=len;
   }
   for(let i=0;i<raw.length;){
    const stop=Math.min(raw.length,i+5552);for(;i<stop;i++){s1+=raw[i];s2+=s1}
    s1%=65521;s2%=65521;
   }
   if(r===rows-1)body.set(bytes(s2*65536+s1),at);
   const part=chunk('IDAT',body);batch.push(part);pending+=part.length;
   if(pending>=4194304||r===rows-1){
    const block=new Blob(batch);await block.slice(-1).arrayBuffer();parts.push(block);batch=[];pending=0;
   }
   if(r===rows-1||r%12===0||performance.now()-last>46){progress((r+1)/rows);await delay();last=performance.now()}
  }
  parts.push(chunk('IEND',new B()));return new Blob(parts,{type:'image/png'});
 }
 return {...l,paint,png};
}
function isDenseHeader(a){
 if(a.length<48)return false;
 const v=view(a);
 return v.getUint32(0)===0x89504e47&&v.getUint32(12)===0x49484452&&a[25]===2&&(a[24]===8||a[24]===16)&&a[28]===0&&v.getUint32(37)===0x49444154&&a[41]===120&&(a[42]===156||a[42]===218)&&a[43]===0;
}
async function denseRead(file,start,c,progress){
 const v=view(start), w=v.getUint32(16), h=v.getUint32(20), wide=start[24]===16;
 const dx=wide?13:18, dy=wide?5:12, step=wide?6:3;
 const pitch=1+w*step, cols=w/dx, rows=h/dy, rawSize=pitch*dy, strip=rawSize+Math.ceil(rawSize/65535)*5+12;
 if(!Number.isInteger(cols)||!Number.isInteger(rows)||!cols||!rows||w>16300||h>16300||v.getUint32(33)!==strip-10)return false;
 const count=cols*rows, copies=headerCount(count);
 let record=null, waiting=[], valid=0, invalid=0;
 function takeBlock(id,data){
  const slot=balancedSlot(id,count,copies), dv=view(data);
  if(slot<0){
   if(record)return;
   for(let j=0;j<320;j+=32){
    if(dv.getUint32(j)!==DENSE_MAGIC||dv.getUint32(j+24)!==count||dv.getUint32(j+28)!==crc(data,j,j+28))continue;
    const size=dv.getUint32(j+20), k=Math.ceil(size/SIZE);
    const smallCanvas=!wide&&cols===11&&rows===17;
    if(size<40||size>cap+1063||k>count-copies||(!smallCanvas&&count-copies>4*k+16))continue;
    record={size,k,id:hex(data.subarray(j+4,j+20)),err:0,symSize:SIZE,optical:false};
    for(const b of waiting)c.add({...record,...b});
    valid+=waiting.length;waiting=[];return;
   }
   invalid++;return;
  }
  if(dv.getUint32(320)!==crc(data,0,320,~slot)){invalid++;return}
  const part=data.slice(0,320);
  if(record){c.add({...record,slot,part});valid++}
  else if(waiting.length<4096)waiting.push({slot,part});
 }
 let pos=33, last=0;
 const raw=new B(rawSize), data=new B(325);
 for(let r=0;r<rows;r++){
  const len=strip+(r===0?2:0)+(r===rows-1?4:0);
  if(pos+len>file.size)break;
  const packed=new B(await file.slice(pos,pos+len).arrayBuffer());pos+=len;
  for(let i=0,j=r===0?10:8;i<rawSize;){
   const n=Math.min(rawSize-i,65535);j+=5;raw.set(packed.subarray(j,j+n),i);j+=n;i+=n;
  }
  for(let x=0;x<cols;x++){
   const id=r*cols+x;
   let hash=goldenMix(id), previous=0, bit=0;
   data.fill(0);
   for(let j=0;j<dy;j++){
    let at=j*pitch+1+x*dx*step;
    if(wide){
     for(let pixel=0;pixel<dx;pixel++){
      hash=(Math.imul(hash,1664525)+1013904223)|0;
      previous=read40(raw,at,data,bit,hash,previous);bit+=5;at+=6;
     }
     continue;
    }
    for(let b=0;b<dx*3;b++){
     const value=raw[at++];
     hash=(Math.imul(hash,1664525)+1013904223)|0;
     const residue=(value^pixelMask(previous,hash>>>16))&15;
     previous=value>>4;
     data[bit>>1]|=residue<<((bit&1)*4);
     bit++;
    }
   }
   takeBlock(id,data);
  }
  if(performance.now()-last>40){progress((r+1)/rows);last=performance.now();await delay()}
 }
 c.rejected=(c.rejected||0)+invalid;
 progress(1);
 requireOk(valid,'PNG alterato o non riconosciuto. Usa il file originale senza conversioni.');
 c.digital=true;return true;
}
