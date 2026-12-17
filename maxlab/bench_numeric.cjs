// Testa-a-testa NUMERICO: QR numeric mode (qrcode) vs Qlyph NANO (packer Shannon base-10).
const path=require('path');
function loadDep(n){try{return require(n);}catch(e){return require(path.join(__dirname,'../../.testenv/node_modules',n));}}
const QR=loadDep('qrcode');const jsQR=loadDep('jsqr');
const {loadStack}=require('./load.cjs');const sim=require('./sim.cjs');const U=loadStack();
const eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
function digits(n,seed){let s=seed>>>0;let out='';for(let i=0;i<n;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;out+=(s>>>24)%10;}return out;}
function ean13check(d12){let s=0;for(let i=0;i<12;i++)s+=(+d12[i])*(i%2?3:1);return (10-(s%10))%10;}
function renderStyled(o,scale){const W=o.w*scale,H=o.h*scale;let cap=null;const fake={width:W,height:H,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),putImageData:(im)=>{cap=im.data;}})};o.paint(fake,0,0,o.w);return{rgba:cap,W,H};}
function renderQR(text,s,ecl){const q=QR.create(text,{errorCorrectionLevel:ecl});const n=q.modules.size,quiet=4,tot=n+quiet*2,W=tot*s,H=tot*s;const rgba=new Uint8ClampedArray(W*H*4);for(let i=0;i<W*H;i++){const o=i*4;rgba[o]=rgba[o+1]=rgba[o+2]=255;rgba[o+3]=255;}for(let my=0;my<n;my++)for(let mx=0;mx<n;mx++){const c=q.modules.data[my*n+mx]?0:255;for(let dy=0;dy<s;dy++)for(let dx=0;dx<s;dx++){const o=((my+quiet)*s+dy)*W*4+((mx+quiet)*s+dx)*4;rgba[o]=rgba[o+1]=rgba[o+2]=c;}}return{rgba,W,H,n};}
async function qlyph(text,s){const pkg=await U.packQuickText(text);const l=U.chooseNanoLayout(pkg,'auto','auto');if(!l)return null;const o=U.optical(pkg,l);return{l,o,R:renderStyled(o,s),body:pkg.body.length};}

(async()=>{
 console.log('============ DENSITÀ NUMERICA (QR numeric mode vs Qlyph NANO Shannon base-10) ============');
 console.log('cifre | QR-L | QR-M | Qlyph NANO (colore) | byte Qlyph | bit/cifra Qlyph | bit/cifra QR');
 const cases=[6,13,20,30,40,55,70,100];
 for(const n of cases){
  const d=digits(n,12345+n);
  const qL=QR.create(d,{errorCorrectionLevel:'L'}),qM=QR.create(d,{errorCorrectionLevel:'M'});
  const q=await qlyph(d,6);
  const bpc=(q.body*8/n).toFixed(3);
  // QR numeric bits: 10*floor(n/3)+ (n%3==1?4:n%3==2?7:0)
  const qrBits=10*Math.floor(n/3)+(n%3===1?4:n%3===2?7:0);
  console.log(`${String(n).padStart(5)} | ${(qL.modules.size+'²').padStart(4)} | ${(qM.modules.size+'²').padStart(4)} | ${(q.l.w+'×'+q.l.h+' '+['B&W','C4','C8'][q.l.colorMode]).padStart(19)} | ${String(q.body).padStart(10)} | ${bpc.padStart(15)} | ${(qrBits/n).toFixed(3).padStart(12)}`);
 }
 // EAN-13 reale
 const ean12='800123456789';const ean=ean12+ean13check(ean12);
 console.log('\nEAN-13 reale '+ean+':');
 const qe=await qlyph(ean,6);const qre=QR.create(ean,{errorCorrectionLevel:'M'});
 console.log('  Qlyph NANO '+qe.l.w+'×'+qe.l.h+' '+['B&W','C4','C8'][qe.l.colorMode]+' · '+qe.body+' B · '+(qe.body*8/13).toFixed(2)+' bit/cifra');
 console.log('  QR-M '+qre.modules.size+'² (numeric)');
 // robustezza EAN-13
 console.log('\n============ ROBUSTEZZA EAN-13 (6px/mod, decode reale) ============');
 const qr=renderQR(ean,6,'M');const ql=await qlyph(ean,6);
 const conds=[['clean',r=>r],['σ30',r=>({rgba:sim.addNoise(r.rgba,r.W,r.H,30,7),W:r.W,H:r.H})],['blur2',r=>({rgba:sim.gaussianBlur(r.rgba,r.W,r.H,2),W:r.W,H:r.H})],['blur3',r=>({rgba:sim.gaussianBlur(r.rgba,r.W,r.H,3),W:r.W,H:r.H})],['down2',r=>{const d=sim.downscale(r.rgba,r.W,r.H,2);return{rgba:d.rgba,W:d.W,H:d.H};}]];
 console.log('condizione | QR-M | Qlyph NANO');
 for(const [name,fn] of conds){
  const dq=fn(qr);let okQ=false;try{const r=jsQR(dq.rgba,dq.W,dq.H);okQ=r&&r.data===ean;}catch(e){}
  const dl=fn(ql.R);const col=new U.Collector();try{await U.scanPixels({width:dl.W,height:dl.H,data:dl.rgba},col);}catch(e){}
  let okL=false;if(col.k&&col.have===col.k){try{const rec=await col.recover();okL=eq(rec.file,Buffer.from(ean));}catch(e){}}
  console.log(`${name.padEnd(10)} | ${(okQ?'✓':'✗').padStart(4)} | ${(okL?'✓':'✗').padStart(10)}`);
 }
})().catch(e=>{console.error('ERR',e);process.exit(1);});
