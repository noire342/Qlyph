/* Qlyph Lab — Laboratorio Ottico interattivo (Cupertino Glassmorphism). Vanilla JS, zero dipendenze.
   Tutto il codec gira senza crypto.subtle/CompressionStream (sha puro + pako). */
(function(){
"use strict";
const U=window.ULTRA;
const $=(s,r)=>(r||document).querySelector(s);
const $$=(s,r)=>Array.from((r||document).querySelectorAll(s));
const enc=new TextEncoder(), dec=new TextDecoder();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fmtB=n=>n<1024?n+' B':(n/1024).toFixed(1)+' KiB';

/* ---------- palette (Apple Cupertino Dark + CMYK/RGB di Qlyph) ---------- */
const PAL=U.RGB8; // 10 colori [r,g,b]
const CSS={gold:'#FFD60A',cyan:'#00DAF8',mag:'#EA10CC',ind:'#0A84FF',green:'#30D158',red:'#FF453A',amber:'#FF9F0A',pearl:'#F5F5F7',muted:'#98A2B3'};

/* ---------- simulazione fotocamera (JS puro) ---------- */
function render(grid,w,h,scale){
 const W=w*scale,H=h*scale,rgba=new Uint8ClampedArray(W*H*4);
 for(let gy=0;gy<h;gy++)for(let gx=0;gx<w;gx++){
  const c=PAL[grid[gy*w+gx]&15]||PAL[9];
  for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++){
   const o=((gy*scale+dy)*W+(gx*scale+dx))*4;rgba[o]=c[0];rgba[o+1]=c[1];rgba[o+2]=c[2];rgba[o+3]=255;
  }
 }
 return {rgba,W,H};
}
function bil(rgba,W,H,x,y){const ix=Math.floor(x),iy=Math.floor(y);if(ix<0||iy<0||ix>=W-1||iy>=H-1)return null;const fx=x-ix,fy=y-iy,i=(iy*W+ix)*4;const o=[0,0,0];for(let c=0;c<3;c++)o[c]=(rgba[i+c]*(1-fx)+rgba[i+4+c]*fx)*(1-fy)+(rgba[i+W*4+c]*(1-fx)+rgba[i+W*4+4+c]*fx)*fy;return o;}
function motionBlur(rgba,W,H,len,angle){
 if(len<0.5)return rgba;const out=new Uint8ClampedArray(W*H*4),cs=Math.cos(angle),sn=Math.sin(angle),steps=Math.max(2,Math.ceil(len*2));
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let r=0,g=0,b=0,n=0;for(let k=0;k<=steps;k++){const t=(k/steps-0.5)*len;const o=bil(rgba,W,H,x+t*cs,y+t*sn);if(o){r+=o[0];g+=o[1];b+=o[2];n++;}}const di=(y*W+x)*4;if(n){out[di]=r/n;out[di+1]=g/n;out[di+2]=b/n;}out[di+3]=255;}
 return out;
}
function gauss(rgba,W,H,sigma){
 if(sigma<0.3)return rgba;const rad=Math.ceil(sigma*3),k=[];let s=0;
 for(let i=-rad;i<=rad;i++){const v=Math.exp(-i*i/(2*sigma*sigma));k.push(v);s+=v;}for(let i=0;i<k.length;i++)k[i]/=s;
 const tmp=new Float32Array(W*H*3),out=new Uint8ClampedArray(W*H*4);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let r=0,g=0,b=0;for(let i=-rad;i<=rad;i++){const xx=clamp(x+i,0,W-1),o=(y*W+xx)*4,w=k[i+rad];r+=rgba[o]*w;g+=rgba[o+1]*w;b+=rgba[o+2]*w;}const di=(y*W+x)*3;tmp[di]=r;tmp[di+1]=g;tmp[di+2]=b;}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let r=0,g=0,b=0;for(let i=-rad;i<=rad;i++){const yy=clamp(y+i,0,H-1),o=(yy*W+x)*3,w=k[i+rad];r+=tmp[o]*w;g+=tmp[o+1]*w;b+=tmp[o+2]*w;}const di=(y*W+x)*4;out[di]=r;out[di+1]=g;out[di+2]=b;out[di+3]=255;}
 return out;
}
function noise(rgba,W,H,sigma,seed){
 if(sigma<0.5)return rgba;let s=(seed||1)>>>0;const rnd=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return((s>>>0)/4294967296-0.5)*2;};
 const g=()=>(rnd()+rnd()+rnd()+rnd())*0.7071*sigma;const out=new Uint8ClampedArray(rgba.length);
 for(let i=0;i<W*H;i++){const o=i*4;out[o]=rgba[o]+g();out[o+1]=rgba[o+1]+g();out[o+2]=rgba[o+2]+g();out[o+3]=255;}return out;
}
function downscale(rgba,W,H,f){
 if(f<=1)return{rgba,W,H};const nW=Math.max(1,Math.round(W/f)),nH=Math.max(1,Math.round(H/f)),out=new Uint8ClampedArray(nW*nH*4);
 for(let y=0;y<nH;y++)for(let x=0;x<nW;x++){let r=0,g=0,b=0,n=0;for(let dy=0;dy<f;dy++)for(let dx=0;dx<f;dx++){const o=bil(rgba,W,H,x*f+dx+0.5,y*f+dy+0.5);if(o){r+=o[0];g+=o[1];b+=o[2];n++;}}const di=(y*nW+x)*4;if(n){out[di]=r/n;out[di+1]=g/n;out[di+2]=b/n;}out[di+3]=255;}
 return{rgba:out,W:nW,H:nH};
}
function cylWarp(rgba,W,H,R){
 if(!R)return rgba;const cx=W/2,out=new Uint8ClampedArray(W*H*4);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=(x-cx)/R;const sx=Math.abs(u)<0.999?cx+R*Math.asin(u):x;const o=bil(rgba,W,H,sx,y);const di=(y*W+x)*4;if(o){out[di]=o[0];out[di+1]=o[1];out[di+2]=o[2];}out[di+3]=255;}
 return out;
}
function occlude(rgba,W,H,pct){
 if(pct<=0)return rgba;const out=rgba.slice();const cw=Math.round(W*pct/100);
 for(let y=0;y<H;y++)for(let x=W-cw;x<W;x++){const o=(y*W+x)*4;out[o]=10;out[o+1]=14;out[o+2]=24;out[o+3]=255;}return out;
}
function tileQuad(tx,ty,scale){const P=U.TILE_PITCH,B=U.BOARD_BORDER,x0=(B+tx*P)*scale,y0=(B+ty*P)*scale,s=P*scale;return[{x:x0,y:y0},{x:x0+s,y:y0},{x:x0+s,y:y0+s},{x:x0,y:y0+s}];}
function toLuma(rgba,W,H){const Y=new Float32Array(W*H);for(let i=0;i<W*H;i++)Y[i]=0.299*rgba[i*4]+0.587*rgba[i*4+1]+0.114*rgba[i*4+2];return Y;}
function extent(rgba,W,H){const colc=new Array(W).fill(0),rowc=new Array(H).fill(0);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(0.299*rgba[i]+0.587*rgba[i+1]+0.114*rgba[i+2]>30){colc[x]++;rowc[y]++;}}let x0=0,x1=W-1,y0=0,y1=H-1;while(x0<W&&colc[x0]<H*0.25)x0++;while(x1>0&&colc[x1]<H*0.25)x1--;while(y0<H&&rowc[y0]<W*0.25)y0++;while(y1>0&&rowc[y1]<W*0.25)y1--;return{w:x1-x0+1,h:y1-y0+1};}

/* ---------- PNG puro (pako deflate, niente CompressionStream) ---------- */
const CRC_T=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(b){let c=0xffffffff;for(let i=0;i<b.length;i++)c=CRC_T[(c^b[i])&255]^(c>>>8);return(c^0xffffffff)>>>0;}
function chunk(type,data){const len=data.length,out=new Uint8Array(12+len);const dv=new DataView(out.buffer);dv.setUint32(0,len);for(let i=0;i<4;i++)out[4+i]=type.charCodeAt(i);out.set(data,8);const cb=new Uint8Array(4+len);cb.set(out.subarray(4,8));cb.set(data,4);dv.setUint32(8+len,crc32(cb));return out;}
function labPng(rgba,W,H){
 const ihdr=new Uint8Array(13),d=new DataView(ihdr.buffer);d.setUint32(0,W);d.setUint32(4,H);ihdr[8]=8;ihdr[9]=6;
 const raw=new Uint8Array((W*4+1)*H);for(let y=0;y<H;y++){raw[y*(W*4+1)]=0;raw.set(rgba.subarray(y*W*4,(y+1)*W*4),y*(W*4+1)+1);}
 const idat=pako.deflate(raw);const sig=new Uint8Array([137,80,78,71,13,10,26,10]);
 const parts=[sig,chunk('IHDR',ihdr),chunk('IDAT',idat),chunk('IEND',new Uint8Array(0))];
 let n=0;parts.forEach(p=>n+=p.length);const out=new Uint8Array(n);let o=0;parts.forEach(p=>{out.set(p,o);o+=p.length;});
 return new Blob([out],{type:'image/png'});
}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);}

/* ---------- audio (eventi visibili, mute in alto) ---------- */
const Sound=(()=>{
 let ctx=null,on=true;
 const ac=()=>{if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}if(ctx&&ctx.state==='suspended')ctx.resume();return ctx;};
 function tone(f,dur,type,gain,delay){if(!on)return;const c=ac();if(!c)return;const t=c.currentTime+(delay||0);const o=c.createOscillator(),g=c.createGain();o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain||0.05,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+dur+0.02);}
 return{
  toggle(){on=!on;if(on)ac();return on;},get on(){return on;},
  click(){tone(520,0.05,'triangle',0.03);},
  lock(){tone(660,0.12,'sine',0.05);tone(990,0.16,'sine',0.045,0.09);},
  fail(){tone(150,0.18,'sawtooth',0.035);},
  tick(){tone(1200,0.03,'square',0.018);},
  done(){tone(523,0.1,'sine',0.05);tone(659,0.1,'sine',0.05,0.08);tone(784,0.2,'sine',0.05,0.16);}
 };
})();

/* ---------- stato ---------- */
const PRESETS={
 'URL repository':'https://github.com/noire342/beyond-code',
 'URL lungo':'https://www.example.com/prodotti/scheda-tecnica?id=8001234567',
 'URL query':'https://shop.example.com/product/item-987?ref=home&utm_source=qr&id=42',
 'JSON robot':'{"t":"robot","id":"AGV-7","zone":"B4"}',
 'JSON lungo':'{"t":"robot","id":"AGV-12","zone":"B4","status":"online","value":12.5,"ts":1741000}',
 'GS1 Digital Link':'https://id.gs1.org/01/08001234567890/10/ABC1',
 'UUID':'urn:uuid:6f9619ff-8b86-d011-b42d-00c04fc964ff',
 'Wi-Fi':'WIFI:T:WPA;S:ReteLab;P:password123;;',
 'Testo IT':'Il codice ottico Qlyph conserva un file nei pixel di un PNG illustrato.'
};
const S={text:PRESETS['URL query'],format:'macro',colorMode:2,rateIdx:1,scale:6,blur:0.8,motionLen:0,motionAng:30,noise:10,cylR:0,down:1,occl:0,radar:false,v5:false,d6:false,seed:7,gridIdx:null};
let masterBusy=false, masterResult=null, lastRGBA=null, lastGeom=null;

/* ---------- costruzione + decodifica master ---------- */
async function buildMaster(){
 if(masterBusy)return;masterBusy=true;setBusy(true);
 try{
  const raw=enc.encode(S.text||' ');
  const pkg=await U.pack(raw,'laboratorio.bin');
  const cmName=S.colorMode===0?'c2':S.colorMode===1?'c4':'c8';
  const l=U.chooseOpticalConfig(pkg.stream.length,S.gridIdx,cmName,S.rateIdx);
  const useV5=S.v5;
  const g=useV5?U.buildOpticalGridV5(pkg,l):U.buildOpticalGrid(pkg,l);
  let scale=S.scale;const maxPx=950000;if(g.w*g.h*scale*scale>maxPx)scale=Math.max(3,Math.floor(Math.sqrt(maxPx/(g.w*g.h))));
  const base=render(g.grid,g.w,g.h,scale);let W=base.W,H=base.H,rgba=base.rgba;
  // pipeline degradazioni (R cilindro espresso in moduli -> pixel)
  if(S.cylR)rgba=cylWarp(rgba,W,H,S.cylR*scale);
  if(S.motionLen)rgba=motionBlur(rgba,W,H,S.motionLen*scale/6,S.motionAng*Math.PI/180);
  if(S.blur)rgba=gauss(rgba,W,H,S.blur*scale/6);
  if(S.down>1){const d=downscale(rgba,W,H,S.down);rgba=d.rgba;W=d.W;H=d.H;}
  if(S.noise)rgba=noise(rgba,W,H,S.noise,S.seed);
  if(S.occl)rgba=occlude(rgba,W,H,S.occl);
  lastRGBA={rgba,W,H};lastGeom={g,l,scale,useV5,pkg};
  const flatW=g.w*scale,flatH=g.h*scale;
  // radar: stima vettore mosso + curvatura dalla spirale
  let radar=null,cyl=null;
  try{radar=U.radarMotionBlur(toLuma(rgba,W,H),W,H,{maxLen:20});}catch(e){}
  if(S.cylR){try{const ex=extent(rgba,W,H);cyl=U.fitCylinderFromAspect(ex.w,ex.h,flatW,flatH,W/2,H/2);cyl.Rmod=cyl.R/scale;}catch(e){}}
  // correzione mirata (se radar attivo): srotola cilindro + deconvoluzione mosso
  let decImg=rgba;
  if(S.radar){
   try{if(cyl&&isFinite(cyl.R))decImg=U.cylinderUnwarp(decImg,W,H,cyl);}catch(e){}
   try{if(S.motionLen>0&&radar&&radar.conf>0.15)decImg=U.deconvolveRgb(decImg,W,H,Math.max(1.2,radar.len),radar.angle,0.025);}catch(e){}
  }
  drawMaster(rgba,W,H,g,l,scale);
  // decodifica
  const maps=useV5?U.getBoardTileMapsV5(l.gridIdx):U.getBoardTileMaps(l.gridIdx);
  const decFn=useV5?U.decodeTileV5:U.decodeTileFromQuad;
  const col=new U.Collector();let ok=0;const tileOk=[];
  const dscale=scale/S.down;
  for(let ty=0;ty<l.rows;ty++)for(let tx=0;tx<l.cols;tx++){
   const q=tileQuad(tx,ty,dscale);const tm=maps[ty*l.cols+tx];
   let d=null;try{d=decFn(decImg,W,H,q,l.colorMode,l.ldpcRate,tm,true);}catch(e){}
   if(d){ok++;col.add(d);tileOk.push(true);}else tileOk.push(false);
  }
  let recovered=false,bytesOk=false;
  if(col.k>0&&col.have>=col.k){try{const rec=await col.recover();recovered=true;bytesOk=Buffer_eq(rec.file,raw);}catch(e){}}
  masterResult={ok,total:l.count,recovered,bytesOk,radar,cyl,l,g,tileOk,pkg};
  drawHUD(tileOk,l,scale,dscale,radar);
  updateMasterReadout();
  if(recovered&&bytesOk)Sound.lock();else if(ok===0)Sound.fail();
 }catch(e){console.error(e);setReadout('masterStatus','Errore: '+e.message,'bad');}
 masterBusy=false;setBusy(false);
}
function Buffer_eq(a,b){if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true;}

/* ---------- disegno canvas master + HUD ---------- */
const mCan=$('#masterCanvas'),mCtx=mCan.getContext('2d');
const off=document.createElement('canvas'),offCtx=off.getContext('2d');
let dispScale=1,dispOX=0,dispOY=0;
function drawMaster(rgba,W,H,g,l,scale){
 const wrap=$('#canvasWrap');const cw=wrap.clientWidth||720;const ch=Math.min(560,Math.max(300,cw*0.62));
 const dpr=Math.min(2,window.devicePixelRatio||1);
 mCan.width=cw*dpr;mCan.height=ch*dpr;mCan.style.width=cw+'px';mCan.style.height=ch+'px';
 mCtx.setTransform(dpr,0,0,dpr,0,0);mCtx.clearRect(0,0,cw,ch);
 off.width=W;off.height=H;offCtx.putImageData(new ImageData(rgba,W,H),0,0);
 dispScale=Math.min((cw-24)/W,(ch-24)/H);const dw=W*dispScale,dh=H*dispScale;dispOX=(cw-dw)/2;dispOY=(ch-dh)/2;
 mCtx.imageSmoothingEnabled=false;
 mCtx.save();mCtx.shadowColor='rgba(0,218,248,0.18)';mCtx.shadowBlur=28;mCtx.fillStyle='#060911';mCtx.fillRect(dispOX,dispOY,dw,dh);mCtx.restore();
 mCtx.drawImage(off,dispOX,dispOY,dw,dh);
}
function drawHUD(tileOk,l,scale,dscale,radar){
 if(!tileOk)return;const dpr=Math.min(2,window.devicePixelRatio||1);mCtx.setTransform(dpr,0,0,dpr,0,0);
 const P=U.TILE_PITCH,B=U.BOARD_BORDER;
 for(let ty=0;ty<l.rows;ty++)for(let tx=0;tx<l.cols;tx++){
  const x=dispOX+(B+tx*P)*dscale*dispScale,y=dispOY+(B+ty*P)*dscale*dispScale,s=P*dscale*dispScale;
  const ok=tileOk[ty*l.cols+tx];
  mCtx.strokeStyle=ok?'rgba(48,209,88,0.9)':'rgba(255,69,58,0.9)';mCtx.lineWidth=2;mCtx.strokeRect(x+1,y+1,s-2,s-2);
  mCtx.fillStyle=ok?'rgba(48,209,88,0.10)':'rgba(255,69,58,0.12)';mCtx.fillRect(x+1,y+1,s-2,s-2);
 }
 if(radar&&radar.conf>0.1&&S.motionLen>0){
  const cx=dispOX+(lastRGBA.W*dispScale)/2, cy=dispOY+(lastRGBA.H*dispScale)/2;
  const ang=radar.angle,len=40+(radar.len||0)*4;
  mCtx.save();mCtx.translate(cx,cy);mCtx.rotate(ang);
  mCtx.strokeStyle=CSS.gold;mCtx.lineWidth=3;mCtx.beginPath();mCtx.moveTo(-len,0);mCtx.lineTo(len,0);mCtx.stroke();
  mCtx.fillStyle=CSS.gold;mCtx.beginPath();mCtx.moveTo(len,0);mCtx.lineTo(len-10,-6);mCtx.lineTo(len-10,6);mCtx.closePath();mCtx.fill();
  mCtx.restore();
  mCtx.fillStyle=CSS.gold;mCtx.font='600 12px ui-monospace,monospace';mCtx.fillText('mosso '+Math.round(radar.angle*180/Math.PI)+'°',cx+8,cy-8);
 }
}
function setBusy(b){$('#busyDot').classList.toggle('on',b);}
function setReadout(id,txt,cls){const el=$('#'+id);if(el){el.textContent=txt;el.className='ro-val '+(cls||'');}}
function updateMasterReadout(){
 const r=masterResult;if(!r)return;
 setReadout('roBytes',fmtB(r.pkg.stream.length)+' · '+r.pkg.k+' tile');
 setReadout('roTier',r.l.cols+'×'+r.l.rows+' '+['B&W','C4','C8'][r.l.colorMode]+' · LDPC '+['1/2','2/3','3/4','5/6'][r.l.ldpcRate]);
 setReadout('roTiles',r.ok+'/'+r.total,r.ok===r.total?'good':r.ok>0?'warn':'bad');
 setReadout('roPayload',r.bytesOk?'✓ byte-esatto':r.recovered?'recuperato (CRC?)':'non recuperato',r.bytesOk?'good':r.recovered?'warn':'bad');
 if(r.radar&&S.motionLen>0)setReadout('roRadar',Math.round(r.radar.angle*180/Math.PI)+'° · conf '+r.radar.conf.toFixed(2),'warn');
 else setReadout('roRadar','—');
 if(r.cyl)setReadout('roCyl','R≈'+Math.round(r.cyl.Rmod)+' mod (vero '+S.cylR+')','good');else setReadout('roCyl','—');
 $('#masterStatus').textContent=r.bytesOk?'DECODIFICA RIUSCITA · payload byte-esatto':(r.ok+'/'+r.total+' tile · payload non completo');
 $('#masterStatus').className='status-line '+(r.bytesOk?'good':r.ok>0?'warn':'bad');
}

/* ---------- #3 rANS ---------- */
function runRans(){
 const text=$('#ransInput').value||' ';
 const raw=enc.encode(text);
 const prefixSize=(()=>{let best=raw.length+1;const P=['https://','http://','www.','WIFI:','urn:uuid:','https://id.gs1.org/','{"'];for(const p of P)if(text.startsWith(p))best=Math.min(best,2+enc.encode(text.slice(p.length)).length);return best;})();
 let defl=raw.length;try{defl=pako.deflateRaw(raw).length;}catch(e){}
 let rans=raw.length,rt=false;
 try{const e=U.ransMicroEncode(raw);rans=e.length;const d=U.ransMicroDecode(e);rt=Buffer_eq(d,raw);}catch(e){}
 const max=Math.max(raw.length,prefixSize,defl,rans,1);
 const bars=[['Raw',raw.length,CSS.muted],['Prefissi',prefixSize,CSS.ind],['Deflate',defl,CSS.amber],['rANS',rans,CSS.gold]];
 const html=bars.map(([n,v,c])=>`<div class="bar-row"><span class="bar-lbl">${n}</span><div class="bar-track"><div class="bar-fill" style="width:${(v/max*100).toFixed(1)}%;background:${c}"></div></div><span class="bar-val" style="color:${c}">${v} B</span></div>`).join('');
 $('#ransBars').innerHTML=html;
 $('#ransBits').textContent=(rans*8/Math.max(1,text.length)).toFixed(2)+' bit/carattere';
 $('#ransRound').textContent=rt?'✓ roundtrip lossless':'✗ roundtrip';$('#ransRound').className='chip '+(rt?'good':'bad');
 (async()=>{
  try{
   const pkg=await U.packQuickText(text);
   const l=U.chooseNanoLayout(pkg,'auto','auto');
   const tierName=t=>['NANO-1 17×17','NANO-2 21×21','NANO-3 29×29','NANO-4 37×37'][t]||('NANO-'+(t+1));
   $('#ransTier').textContent=l?tierName(l.tierIdx)+' '+['B&W','C4','C8'][l.colorMode]:'—';
   $('#ransTierBytes').textContent=pkg.body.length+' B ottici';
   if(l){const g=U.buildNanoGrid(l);const r=render(g.grid,g.w,g.h,Math.max(6,Math.floor(220/Math.max(g.w,g.h))));
    const c=$('#nanoCanvas');c.width=r.W;c.height=r.H;c.style.width=Math.min(220,r.W)+'px';c.getContext('2d').putImageData(new ImageData(r.rgba,r.W,r.H),0,0);}
  }catch(e){$('#ransTier').textContent='—';}
 })();
 const m=U.ransModel();$('#ransModel').textContent=m.D+' frasi dizionario · '+m.ASYM+' simboli · '+m.freq.length+' contesti · tabelle ricostruite identiche ai due lati, 0 byte trasmessi';
}

/* ---------- #2 Superposition ---------- */
let superBusy=false;
function pickGrid(minCols,minRows){const G=U.MACRO_GRIDS;for(let i=0;i<G.length;i++){if(G[i][0]>=minCols&&G[i][1]>=minRows)return i;}return null;}
async function runSuper(){
 if(superBusy)return;superBusy=true;
 try{
  const baseTxt=$('#superBase').value||'BASE';const fineTxt=$('#superFine').value||'FINE';
  const rawBase=enc.encode(baseTxt),rawFine=enc.encode(fineTxt);
  const pb=await U.pack(rawBase,'base.bin');
  const pf=await U.pack(rawFine,'fine.bin');
  const gi=pickGrid(3,2);
  const l=U.chooseOpticalConfig(pb.stream.length,gi,'c4',1);
  const scale=7;
  const {grid,w,h}=U.buildOpticalGrid(pb,l);
  const sup=U.superposeEncode(grid,w,h,l,pf,scale);
  let W=sup.W,H=sup.H,rgba=sup.rgba;
  const dist=+$('#superDist').value;
  const blur=dist/100*2.6, nz=dist/100*18, ds=dist>62?2:1;
  if(blur)rgba=gauss(rgba,W,H,blur);if(nz)rgba=noise(rgba,W,H,nz,11);
  if(ds>1){const d=downscale(rgba,W,H,ds);rgba=d.rgba;W=d.W;H=d.H;}
  const c=$('#superCanvas');const cw=$('#superWrap').clientWidth||520;const sc=Math.min((cw-20)/W,340/H);
  c.width=W;c.height=H;c.style.width=(W*sc)+'px';c.style.height=(H*sc)+'px';c.getContext('2d').putImageData(new ImageData(rgba,W,H),0,0);
  const maps=U.getBoardTileMaps(l.gridIdx);const dscale=scale/ds;let bOk=0,fOk=0;
  const cb=new U.Collector(),cf=new U.Collector();
  for(let ty=0;ty<l.rows;ty++)for(let tx=0;tx<l.cols;tx++){
   const q=tileQuad(tx,ty,dscale),tm=maps[ty*l.cols+tx];
   const bt=U.decodeTileFromQuad(rgba,W,H,q,l.colorMode,l.ldpcRate,tm,true);
   if(bt){if(cb.add(bt))bOk++;
    const s=U.sampleTileRgb(rgba,W,H,q,0,0,true);
    if(s){const p=U.unmixTile(s,l.colorMode);const st=U.measurePilotStats(p,l.colorMode,s.N,s.PAD,tm);const ft=U.extractFineTile(p,bt,tm,s.N,s.PAD,st);if(ft&&cf.add(ft))fOk++;}
   }
  }
  const verify=async(col,raw)=>{try{if(col.k&&col.have>=col.k){const rec=await col.recover();return Buffer_eq(rec.file,raw);}}catch(e){}return false;};
  const bRec=await verify(cb,rawBase),fRec=await verify(cf,rawFine);
  $('#superBaseRo').textContent=bRec?'✓ BASE leggibile':'✗ base persa';$('#superBaseRo').className='chip '+(bRec?'good':'bad');
  $('#superFineRo').textContent=fRec?'✓ FINE leggibile':'✗ fine perso';$('#superFineRo').className='chip '+(fRec?'good':'bad');
  $('#superTiles').textContent='base '+bOk+'/'+l.count+' · fine '+fOk+'/'+l.count;
  const dens=(0.55*(bRec?1:0)+0.55*(fRec?1:0)).toFixed(2);
  $('#superDens').textContent=dens+' b/modulo';
  $('#superNote').textContent=dist<35?'VICINO: entrambi gli strati sopravvivono → 2 payload nello stesso cm².':dist<70?'MEDIO: il base regge, il fine inizia a degradare.':'LONTANO/sfocato: solo il base robusto sopravvive (broadcast).';
 }catch(e){console.error(e);}
 superBusy=false;
}

/* ---------- #1 Radar ---------- */
function runRadarViz(){
 const r=masterResult&&masterResult.radar;
 const c=$('#radarCanvas'),ctx=c.getContext('2d');const sz=240;c.width=sz;c.height=sz;
 ctx.clearRect(0,0,sz,sz);const cx=sz/2,cy=sz/2;
 for(let i=1;i<=4;i++){ctx.strokeStyle='rgba(152,162,179,'+(0.12+i*0.03)+')';ctx.beginPath();ctx.arc(cx,cy,i*26,0,7);ctx.stroke();}
 ctx.strokeStyle='rgba(152,162,179,0.22)';ctx.beginPath();ctx.moveTo(cx-104,cy);ctx.lineTo(cx+104,cy);ctx.moveTo(cx,cy-104);ctx.lineTo(cx,cy+104);ctx.stroke();
 const t=performance.now()/1000;const sweep=(t*0.8)%(Math.PI*2);
 ctx.save();ctx.translate(cx,cy);ctx.rotate(sweep);const g=ctx.createLinearGradient(0,0,104,0);g.addColorStop(0,'rgba(0,218,248,0.38)');g.addColorStop(1,'rgba(0,218,248,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,104,-0.5,0);ctx.closePath();ctx.fill();ctx.restore();
 if(r&&S.motionLen>0){ctx.save();ctx.translate(cx,cy);ctx.rotate(r.angle);ctx.strokeStyle=CSS.gold;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-90,0);ctx.lineTo(90,0);ctx.stroke();ctx.fillStyle=CSS.gold;ctx.beginPath();ctx.moveTo(90,0);ctx.lineTo(78,-7);ctx.lineTo(78,7);ctx.closePath();ctx.fill();ctx.restore();
  $('#radarRead').textContent='Direzione stimata '+Math.round(r.angle*180/Math.PI)+'° · confidenza '+r.conf.toFixed(2)+' · anisotropia '+(r.aniso||0).toFixed(2);
 }else{$('#radarRead').textContent='Muovi il cursore "Mosso" nel banco per vedere il vettore stimato dalla spirale.';}
}

/* ---------- #4 Reticolo D6 ---------- */
function rngMaker(s){let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
function berCurves(){
 const r=rngMaker(2024);const gaussN=()=>{let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);};
 const N=9000,pts=[];
 for(let db=2;db<=8;db++){
  const ebn0=Math.pow(10,db/10);
  const s8=Math.sqrt(1/(2*ebn0));let e8=0,t8=0;
  for(let t=0;t<N;t++){const c=Math.floor(r()*8);const sg=U.C8_SIGNS[c];const o=[sg[0]+gaussN()*s8,sg[1]+gaussN()*s8,sg[2]+gaussN()*s8];const llr=U.c8Demap(o,s8*s8);for(let b=0;b<3;b++){if((llr[b]<0?1:0)!==((c>>b)&1))e8++;t8++;}}
  const s6=Math.sqrt(1.2/(2*ebn0));let e6=0,t6=0;
  for(let t=0;t<N;t++){const b5=Math.floor(r()*32);const[a,b]=U.d4PairEncode(b5);const sa=U.C8_SIGNS[a],sb=U.C8_SIGNS[b];const oa=[sa[0]+gaussN()*s6,sa[1]+gaussN()*s6,sa[2]+gaussN()*s6],ob=[sb[0]+gaussN()*s6,sb[1]+gaussN()*s6,sb[2]+gaussN()*s6];const llr=U.d4PairDemap(oa,ob,s6*s6);for(let bit=0;bit<5;bit++){if((llr[bit]<0?1:0)!==((b5>>bit)&1))e6++;t6++;}}
  pts.push({db,b8:e8/t8,b6:e6/t6});
 }
 return pts;
}
let BER=null;
function drawBer(){
 if(!BER)BER=berCurves();
 const c=$('#berCanvas'),ctx=c.getContext('2d');const W=c.width=560,H=c.height=300;
 ctx.clearRect(0,0,W,H);const L=52,R=16,T=18,B=40;const pw=W-L-R,ph=H-T-B;
 const ymin=-5,ymax=0;
 const X=db=>L+(db-2)/6*pw, Y=v=>T+(clamp(Math.log10(Math.max(v,1e-5)),ymin,ymax)-ymax)/(ymin-ymax)*ph;
 ctx.font='11px ui-monospace,monospace';ctx.fillStyle=CSS.muted;ctx.strokeStyle='rgba(152,162,179,0.16)';
 for(let v=0;v>=-5;v--){const y=Y(Math.pow(10,v));ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(W-R,y);ctx.stroke();ctx.fillText('1e'+v,8,y+4);}
 for(let db=2;db<=8;db++){ctx.fillText(db+'dB',X(db)-12,H-12);}
 ctx.fillText('Eb/N0',W/2-16,H-2);
 const curve=(key,col)=>{ctx.strokeStyle=col;ctx.lineWidth=2.5;ctx.beginPath();BER.forEach((p,i)=>{const x=X(p.db),y=Y(p[key]);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();
  ctx.fillStyle=col;BER.forEach(p=>{ctx.beginPath();ctx.arc(X(p.db),Y(p[key]),3,0,7);ctx.fill();});};
 curve('b8',CSS.cyan);curve('b6',CSS.gold);
 const db=+$('#ebn0').value;const x=X(db);ctx.strokeStyle='rgba(234,16,204,0.7)';ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(x,T);ctx.lineTo(x,H-B);ctx.stroke();ctx.setLineDash([]);
 ctx.fillStyle=CSS.cyan;ctx.fillRect(L+8,T+6,14,4);ctx.fillStyle=CSS.pearl;ctx.fillText('C8 semplice (3 b/m)',L+28,T+12);
 ctx.fillStyle=CSS.gold;ctx.fillRect(L+8,T+24,14,4);ctx.fillStyle=CSS.pearl;ctx.fillText('D6 checkerboard (2.5 b/m)',L+28,T+30);
 const p=BER.reduce((a,b)=>Math.abs(b.db-db)<Math.abs(a.db-db)?b:a);
 $('#berGain').textContent='A '+db+' dB: C8 '+(p.b8*100).toFixed(2)+'% · D6 '+(p.b6*100).toFixed(2)+'% errori';
}

/* ---------- #5 Fountain ---------- */
const F={playing:false,fps:12,loss:0.2,k:64,symSize:476,recv:0,frames:0,done:false,collector:null,stream:null,l:null,shortId:0,timer:null,frameIdx:0};
async function fountainInit(){
 const raw=new Uint8Array(30000);for(let i=0;i<raw.length;i++)raw[i]=(i*53+7)&255;
 const pkg=await U.pack(raw,'stream.bin');
 F.stream=pkg.stream;F.shortId=pkg.shortId;
 F.l=U.chooseOpticalConfig(pkg.stream.length,null,'c8',1);
 F.symSize=U.tileSymSize(F.l.colorMode,F.l.ldpcRate);
 F.k=Math.ceil(pkg.stream.length/F.symSize);
 F.collector=new U.FountainCollector(F.symSize);F.recv=0;F.frames=0;F.done=false;F.frameIdx=0;
 $('#fK').textContent=F.k;$('#fSym').textContent=F.symSize;
}
function fountainStep(){
 if(F.done||!F.stream)return;
 F.frameIdx++;F.frames++;
 const lost=Math.random()<F.loss;
 if(!lost){
  const sym=U.fountainSymbol(F.stream,F.k,F.frameIdx,F.symSize);
  const before=F.collector.have;
  F.collector.add(F.frameIdx,sym,F.k,F.shortId);
  if(F.collector.have>before){F.recv=F.collector.have;Sound.tick();}
  if(F.collector.ready(2)&&!F.done){
   try{const st=F.collector.recoverStream();
    if(Buffer_eq(st.subarray(0,F.stream.length),F.stream)){F.done=true;Sound.done();$('#fLog').innerHTML+='<div class="log-ok">✓ STREAM RICOSTRUITO dopo '+F.recv+' frame buoni (k='+F.k+', overhead +'+(F.recv-F.k)+') · partito da frame non-sistematici</div>';stopFountain();}
   }catch(e){}
  }
 }
 drawVernier(U.vernierOffset(F.frameIdx));
 drawFountainFrame(F.frameIdx);
 $('#fRecv').textContent=F.recv;$('#fFrames').textContent=F.frames;
 const pct=Math.min(100,F.recv/F.k*100);$('#fBar').style.width=pct+'%';$('#fPct').textContent=Math.round(pct)+'%';
 if(!F.done&&F.frames%5===0){$('#fLog').innerHTML+='<div class="log-line">frame '+F.frameIdx+' · '+(lost?'perso ✗':'buono ✓')+' · simboli '+F.recv+'/'+F.k+'</div>';const log=$('#fLog');log.scrollTop=log.scrollHeight;}
}
function drawVernier(idx){
 const c=$('#vernierCanvas'),ctx=c.getContext('2d');const sz=120;c.width=sz;c.height=sz;const cx=sz/2,cy=sz/2;
 ctx.clearRect(0,0,sz,sz);ctx.strokeStyle='rgba(152,162,179,0.25)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,46,0,7);ctx.stroke();
 for(let i=0;i<U.VERNIER_STEPS;i++){const a=i/U.VERNIER_STEPS*Math.PI*2-Math.PI/2;ctx.strokeStyle=i===idx?CSS.gold:'rgba(152,162,179,0.22)';ctx.lineWidth=i===idx?3:1;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*40,cy+Math.sin(a)*40);ctx.lineTo(cx+Math.cos(a)*46,cy+Math.sin(a)*46);ctx.stroke();}
 const a=idx/U.VERNIER_STEPS*Math.PI*2-Math.PI/2;ctx.fillStyle=CSS.gold;ctx.beginPath();ctx.arc(cx+Math.cos(a)*43,cy+Math.sin(a)*43,5,0,7);ctx.fill();
 ctx.fillStyle=CSS.pearl;ctx.font='700 18px ui-monospace,monospace';ctx.textAlign='center';ctx.fillText(idx,cx,cy+6);ctx.textAlign='left';
}
let ffGrid=null;
function drawFountainFrame(idx){
 try{
  if(!F.stream)return;
  if(!ffGrid||ffGrid.idx!==idx){ffGrid={idx,g:U.buildFountainGrid(F.stream,F.k,F.shortId,F.l,idx)};}
  const g=ffGrid.g;const r=render(g.grid,g.w,g.h,3);const c=$('#fountainCanvas');c.width=r.W;c.height=r.H;c.style.width='150px';c.style.height='auto';c.getContext('2d').putImageData(new ImageData(r.rgba,r.W,r.H),0,0);
 }catch(e){}
}
function startFountain(){if(F.playing||F.done)return;F.playing=true;$('#fPlay').textContent='⏸ Pausa';F.timer=setInterval(fountainStep,1000/F.fps);}
function stopFountain(){F.playing=false;$('#fPlay').textContent='▶ Avvia';if(F.timer){clearInterval(F.timer);F.timer=null;}}
async function resetFountain(){stopFountain();await fountainInit();ffGrid=null;$('#fLog').innerHTML='<div class="log-line">Stream pronto · k='+F.k+' simboli sorgente · symSize '+F.symSize+' B · premi Avvia (parti da qualunque frame)</div>';$('#fBar').style.width='0%';$('#fPct').textContent='0%';$('#fRecv').textContent='0';$('#fFrames').textContent='0';drawVernier(0);}

/* ---------- dashboard spider ---------- */
function drawSpider(){
 const c=$('#spiderCanvas'),ctx=c.getContext('2d');const sz=300;c.width=sz;c.height=sz;const cx=sz/2,cy=sz/2,R=110;
 const axes=[['rANS',0.95],['Superpos.',0.9],['Fountain',0.95],['Radar 3D',0.8],['Reticolo',0.6],['Zero-Sw.',0.5]];
 ctx.clearRect(0,0,sz,sz);
 for(let ring=1;ring<=4;ring++){ctx.strokeStyle='rgba(152,162,179,0.16)';ctx.beginPath();for(let i=0;i<=6;i++){const a=i/6*Math.PI*2-Math.PI/2;const x=cx+Math.cos(a)*R*ring/4,y=cy+Math.sin(a)*R*ring/4;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();}
 ctx.font='11px ui-monospace,monospace';
 axes.forEach((ax,i)=>{const a=i/6*Math.PI*2-Math.PI/2;ctx.strokeStyle='rgba(152,162,179,0.22)';ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(a)*R,cy+Math.sin(a)*R);ctx.stroke();ctx.fillStyle=CSS.pearl;const lx=cx+Math.cos(a)*(R+22),ly=cy+Math.sin(a)*(R+22);ctx.textAlign='center';ctx.fillText(ax[0],lx,ly+4);});
 ctx.textAlign='left';
 ctx.beginPath();axes.forEach((ax,i)=>{const a=i/6*Math.PI*2-Math.PI/2;const x=cx+Math.cos(a)*R*ax[1],y=cy+Math.sin(a)*R*ax[1];i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();
 const g=ctx.createLinearGradient(cx-R,cy-R,cx+R,cy+R);g.addColorStop(0,'rgba(255,214,10,0.4)');g.addColorStop(0.5,'rgba(234,16,204,0.35)');g.addColorStop(1,'rgba(0,218,248,0.4)');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=CSS.gold;ctx.lineWidth=2;ctx.stroke();
 axes.forEach((ax,i)=>{const a=i/6*Math.PI*2-Math.PI/2;ctx.fillStyle=CSS.gold;ctx.beginPath();ctx.arc(cx+Math.cos(a)*R*ax[1],cy+Math.sin(a)*R*ax[1],4,0,7);ctx.fill();});
}

/* ---------- diagrammi tile v4/v5 ---------- */
function fillTileDiagrams(){
 const P=U.TILE_PITCH;
 const draw=(el,map)=>{if(!el||!map)return;const c=document.createElement('canvas');c.width=P;c.height=P;c.style.width='138px';c.style.height='138px';c.style.imageRendering='pixelated';c.style.borderRadius='8px';const ctx=c.getContext('2d');const im=ctx.createImageData(P,P);
  for(let i=0;i<P*P;i++){const k=map.kind[i];let col;if(k===0)col=[245,245,247];else if(k===1)col=[110,120,141];else if(k===2)col=[10,132,255];else col=[255,214,10];const o=i*4;im.data[o]=col[0];im.data[o+1]=col[1];im.data[o+2]=col[2];im.data[o+3]=255;}
  ctx.putImageData(im,0,0);el.innerHTML='';el.appendChild(c);};
 try{draw($('#v4mods'),U.getBoardTileMaps(0)[0]);}catch(e){}
 try{draw($('#v5mods'),U.getBoardTileMapsV5(0)[0]);}catch(e){}
}

/* ---------- binding controlli ---------- */
function bindRange(id,key,after){const el=$('#'+id);const out=$('#'+id+'Val');const f=()=>{S[key]=+el.value;if(out)out.textContent=el.value+(el.dataset.unit||'');if(after)after();scheduleMaster();};el.addEventListener('input',f);f();}
let masterTimer=null;
function scheduleMaster(){if(S.format!=='macro')return;clearTimeout(masterTimer);masterTimer=setTimeout(buildMaster,180);}
function bindSelect(id,key,after){const el=$('#'+id);el.addEventListener('change',()=>{S[key]=isNaN(+el.value)?el.value:+el.value;if(after)after();scheduleMaster();});}
function bindToggle(id,key,after){const el=$('#'+id);el.addEventListener('change',()=>{S[key]=el.checked;if(after)after();scheduleMaster();});}

function initControls(){
 const ta=$('#payloadInput');ta.value=S.text;
 ta.addEventListener('input',()=>{S.text=ta.value;scheduleMaster();runRans();});
 $$('.preset-chip').forEach(ch=>ch.addEventListener('click',()=>{S.text=PRESETS[ch.dataset.p];ta.value=S.text;$$('.preset-chip').forEach(c=>c.classList.remove('active'));ch.classList.add('active');Sound.click();scheduleMaster();runRans();}));
 bindSelect('fmtSelect','format',()=>{const macro=S.format==='macro';$('#canvasWrap').style.display=macro?'':'none';$('#nanoNote').style.display=macro?'none':'';if(!macro)renderNanoMaster();});
 bindSelect('colorSelect','colorMode');
 bindSelect('rateSelect','rateIdx');
 bindRange('scaleRange','scale');
 bindRange('blurRange','blur');
 bindRange('motionLenRange','motionLen',runRadarViz);
 bindRange('motionAngRange','motionAng',runRadarViz);
 bindRange('noiseRange','noise');
 bindRange('cylRange','cylR');
 bindRange('downRange','down');
 bindRange('occlRange','occl');
 bindToggle('radarToggle','radar');
 bindToggle('v5Toggle','v5');
 bindToggle('d6Toggle','d6',()=>{$('#d6Badge').style.display=S.d6?'':'none';});
 $('#btnRegen').addEventListener('click',()=>{S.seed=(S.seed*16807+11)%2147483647;Sound.click();buildMaster();});
 $('#btnRandom').addEventListener('click',()=>{
  S.motionLen=Math.round(Math.random()*12);S.motionAng=Math.round(Math.random()*180);S.blur=+(Math.random()*2.5).toFixed(1);S.noise=Math.round(Math.random()*35);S.cylR=Math.random()<0.4?Math.round(110+Math.random()*200):0;S.down=Math.random()<0.3?2:1;
  syncControls();Sound.click();buildMaster();runRadarViz();
 });
 $('#btnReset').addEventListener('click',()=>{Object.assign(S,{blur:0.8,motionLen:0,motionAng:30,noise:10,cylR:0,down:1,occl:0,scale:6,v5:false,d6:false,radar:false});syncControls();Sound.click();buildMaster();runRadarViz();});
 $('#btnDecode').addEventListener('click',()=>{Sound.click();buildMaster();});
 $('#btnExport').addEventListener('click',()=>{if(lastRGBA){download(labPng(lastRGBA.rgba,lastRGBA.W,lastRGBA.H),'qlyph-lab.png');Sound.lock();}});
 $('#btnExport2').addEventListener('click',()=>{if(lastRGBA){download(labPng(lastRGBA.rgba,lastRGBA.W,lastRGBA.H),'qlyph-lab.png');Sound.lock();}});
 $('#soundBtn').addEventListener('click',()=>{const on=Sound.toggle();$('#soundBtn').classList.toggle('muted',!on);$('#soundBtn').setAttribute('aria-pressed',on);$('#soundLbl').textContent=on?'Audio on':'Muto';if(on)Sound.click();});
 $('#ransInput').value=S.text;$('#ransInput').addEventListener('input',runRans);
 $$('.rans-preset').forEach(ch=>ch.addEventListener('click',()=>{$('#ransInput').value=PRESETS[ch.dataset.p];runRans();Sound.click();}));
 $('#superBase').value='https://github.com/noire342/beyond-code';
 $('#superFine').value='{"layer":"fine","dettaglio":"modulo aggiuntivo ad alta densita","v":2}';
 $('#superDist').addEventListener('input',()=>{$('#superDistVal').textContent=$('#superDist').value;runSuper();});
 $('#superRun').addEventListener('click',()=>{Sound.click();runSuper();});
 $('#ebn0').addEventListener('input',()=>{$('#ebn0Val').textContent=$('#ebn0').value;drawBer();});
 $('#fPlay').addEventListener('click',()=>{Sound.click();F.playing?stopFountain():startFountain();});
 $('#fReset').addEventListener('click',()=>{Sound.click();resetFountain();});
 $('#fFps').addEventListener('input',()=>{F.fps=+$('#fFps').value;$('#fFpsVal').textContent=F.fps;if(F.playing){stopFountain();startFountain();}});
 $('#fLoss').addEventListener('input',()=>{F.loss=+$('#fLoss').value/100;$('#fLossVal').textContent=$('#fLoss').value+'%';});
}
function syncControls(){
 $('#scaleRange').value=S.scale;$('#scaleRangeVal').textContent=S.scale;
 $('#blurRange').value=S.blur;$('#blurRangeVal').textContent=S.blur;
 $('#motionLenRange').value=S.motionLen;$('#motionLenRangeVal').textContent=S.motionLen;
 $('#motionAngRange').value=S.motionAng;$('#motionAngRangeVal').textContent=S.motionAng;
 $('#noiseRange').value=S.noise;$('#noiseRangeVal').textContent=S.noise;
 $('#cylRange').value=S.cylR;$('#cylRangeVal').textContent=S.cylR;
 $('#downRange').value=S.down;$('#downRangeVal').textContent=S.down;
 $('#occlRange').value=S.occl;$('#occlRangeVal').textContent=S.occl;
 $('#v5Toggle').checked=S.v5;$('#d6Toggle').checked=S.d6;$('#radarToggle').checked=S.radar;
}
async function renderNanoMaster(){
 try{const pkg=await U.packQuickText(S.text||' ');const l=U.chooseNanoLayout(pkg,'auto','auto');
  if(!l){$('#nanoNote').textContent='Payload troppo grande per NANO: usa MACRO.';return;}
  const g=U.buildNanoGrid(l);const r=render(g.grid,g.w,g.h,Math.max(6,Math.floor(360/Math.max(g.w,g.h))));
  const c=$('#masterCanvas');const wrap=$('#canvasWrap');const cw=wrap.clientWidth||720;
  c.width=r.W;c.height=r.H;c.style.width=Math.min(cw-24,r.W)+'px';c.style.height='auto';c.getContext('2d').putImageData(new ImageData(r.rgba,r.W,r.H),0,0);
  lastRGBA={rgba:r.rgba,W:r.W,H:r.H};
  $('#nanoNote').textContent='NANO '+['17×17','21×21','29×29','37×37'][l.tierIdx]+' '+['B&W','C4','C8'][l.colorMode]+' · '+pkg.body.length+' B · anteprima (decodifica live in MACRO)';
  setReadout('roBytes',pkg.body.length+' B quick');setReadout('roTier','NANO-'+(l.tierIdx+1));setReadout('roTiles','1/1');setReadout('roPayload','—');
 }catch(e){}
}

/* ---------- nav, scroll-spy, reveal ---------- */
function initNav(){
 const links=$$('.nav-link');const secs=links.map(l=>$(l.getAttribute('href')));
 links.forEach(l=>l.addEventListener('click',e=>{e.preventDefault();const t=$(l.getAttribute('href'));const y=t.getBoundingClientRect().top+window.scrollY-76;window.scrollTo({top:y,behavior:'smooth'});Sound.click();}));
 const spy=()=>{let cur=0;secs.forEach((s,i)=>{if(s&&s.getBoundingClientRect().top<140)cur=i;});links.forEach((l,i)=>l.classList.toggle('active',i===cur));};
 window.addEventListener('scroll',spy,{passive:true});spy();
 if(typeof IntersectionObserver==='undefined'){$$('.reveal').forEach(el=>el.classList.add('in'));return;}
 const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target);}}),{threshold:0.12});
 $$('.reveal').forEach(el=>io.observe(el));
}

/* ---------- resize ---------- */
let rzTimer=null;
window.addEventListener('resize',()=>{clearTimeout(rzTimer);rzTimer=setTimeout(()=>{if(S.format==='macro'&&lastGeom){const{g,l,scale}=lastGeom;drawMaster(lastRGBA.rgba,lastRGBA.W,lastRGBA.H,g,l,scale);if(masterResult)drawHUD(masterResult.tileOk,l,scale,scale/S.down,masterResult.radar);}drawBer();drawSpider();},200);});

/* ---------- boot ---------- */
async function boot(){
 initControls();initNav();
 await resetFountain();
 drawSpider();drawBer();fillTileDiagrams();
 runRans();
 await buildMaster();
 runSuper();
 (function loop(){runRadarViz();requestAnimationFrame(loop);})();
 $('#bootScreen').classList.add('hide');
 setTimeout(()=>$('#bootScreen').remove(),700);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
