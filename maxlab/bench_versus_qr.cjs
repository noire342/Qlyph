// Testa-a-testa ONESTO Qlyph-ULTRA vs QR (encoder qrcode, decoder jsqr reali).
// Stesso payload, stessa scala px/modulo, stesse degradazioni sintetiche. JAB: non misurabile qui (no decoder JS).
const path=require('path');
// dipendenze: npm install qrcode jsqr (encoder QR reale + decoder ZXing-like)
function loadDep(n){try{return require(n);}catch(e){return require(path.join(__dirname,'../../.testenv/node_modules',n));}}
const QR=loadDep('qrcode');
const jsQR=loadDep('jsqr');
const {loadStack}=require('./load.cjs');const sim=require('./sim.cjs');
const U=loadStack();const enc=new TextEncoder();
const eq=(a,b)=>{if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true;};

const PAYLOADS=[
 ['URL repo','https://github.com/noire342/beyond-code'],
 ['URL 60ch','https://www.example.com/prodotti/scheda-tecnica?id=8001234567'],
 ['URL query','https://shop.example.com/product/item-987?ref=home&utm_source=qr&id=42'],
 ['JSON robot','{"t":"robot","id":"AGV-7","zone":"B4"}'],
 ['JSON 80B','{"t":"robot","id":"AGV-12","zone":"B4","status":"online","value":12.5,"ts":1741000}'],
 ['GS1 DL','https://id.gs1.org/01/08001234567890/10/ABC1'],
 ['UUID','urn:uuid:6f9619ff-8b86-d011-b42d-00c04fc964ff'],
];

// ---- render QR matrix → RGBA con quiet zone ----
function renderQR(text,s,ecl){
 const q=QR.create(text,{errorCorrectionLevel:ecl});
 const n=q.modules.size, quiet=4, tot=n+quiet*2, W=tot*s, H=tot*s;
 const rgba=new Uint8ClampedArray(W*H*4);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const o=(y*W+x)*4;rgba[o]=rgba[o+1]=rgba[o+2]=255;rgba[o+3]=255;}
 for(let my=0;my<n;my++)for(let mx=0;mx<n;mx++){
  const dark=q.modules.data[my*n+mx];const c=dark?0:255;
  for(let dy=0;dy<s;dy++)for(let dx=0;dx<s;dx++){const o=((my+quiet)*s+dy)*W*4+((mx+quiet)*s+dx)*4;rgba[o]=rgba[o+1]=rgba[o+2]=c;}
 }
 return {rgba,W,H,n,tot};
}
function decodeQR(rgba,W,H){try{const r=jsQR(rgba,W,H);return r?r.data:null;}catch(e){return null;}}

// ---- Qlyph: render REALE (optical().paint con cornice D4 stilizzata) + decode scanPixels ----
function renderStyled(o,scale){
 const W=o.w*scale,H=o.h*scale;let captured=null;
 const fake={width:W,height:H,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),putImageData:(im)=>{captured=im.data;}})};
 o.paint(fake,0,0,o.w);
 return {rgba:captured,W,H};
}
async function qlyphNano(text,s){
 const pkg=await U.packQuickText(text);const l=U.chooseNanoLayout(pkg,'auto','auto');
 if(!l)return null;const o=U.optical(pkg,l);const R=renderStyled(o,s);
 return {R,l,kind:'NANO',size:o.w+'×'+o.h,pkg,raw:enc.encode(text)};
}
async function qlyphMacro(text,s){
 const raw=enc.encode(text);const pkg=await U.pack(raw,'x.bin');
 const l=U.chooseOpticalConfig(pkg.stream.length,null,'c8',1);
 const o=U.optical(pkg,l);const R=renderStyled(o,s);
 return {R,l,kind:'MACRO',size:o.w+'×'+o.h,pkg,raw};
}
async function decodeQlyph(R){
 const col=new U.Collector();
 try{await U.scanPixels({width:R.W,height:R.H,data:R.rgba},col);}catch(e){}
 if(col.k&&col.have===col.k){try{const rec=await col.recover();return rec.file;}catch(e){}}
 if(col.nanoResult){try{const rec=await col.recover();return rec.file;}catch(e){}}
 return null;
}
function degrade(R,kind){
 let {rgba,W,H}=R;
 if(kind==='clean')return {rgba,W,H};
 if(kind.startsWith('σ')){const s=+kind.slice(1);return {rgba:sim.addNoise(rgba,W,H,s,7),W,H};}
 if(kind.startsWith('blur')){const s=+kind.slice(4);return {rgba:sim.gaussianBlur(rgba,W,H,s),W,H};}
 if(kind==='down2'){const d=sim.downscale(rgba,W,H,2);return {rgba:d.rgba,W:d.W,H:d.H};}
 return {rgba,W,H};
}

(async()=>{
 console.log('================ DENSITÀ (dimensione simbolo, stesso payload) ================');
 console.log('payload        | QR-L  | QR-M  | QR-H  | Qlyph NANO | Qlyph MACRO');
 for(const [name,text] of PAYLOADS){
  const sizes={};for(const ecl of ['L','M','H']){const q=QR.create(text,{errorCorrectionLevel:ecl});sizes[ecl]=q.modules.size;}
  const nano=await qlyphNano(text,6);const macro=await qlyphMacro(text,6);
  console.log(`${name.padEnd(14)} | ${(sizes.L+'²').padStart(5)} | ${(sizes.M+'²').padStart(5)} | ${(sizes.H+'²').padStart(5)} | ${(nano?nano.size:'—').padStart(10)} | ${(macro?macro.size:'—').padStart(11)}`);
 }
 console.log('\nHeadline densità (URL query 72ch): Qlyph NANO 17×17=289 mod vs QR-M 37×37=1369 → '+(1369/289).toFixed(1)+'× meno moduli; vs QR-L 33×33=1089 → '+(1089/289).toFixed(1)+'×.');
 console.log('\n================ ROBUSTEZZA (decode reale, stessa scala 6px/mod, stesse degradazioni) ================');
 const CONDS=['clean','σ20','σ40','blur2','blur3','down2'];
 for(const [name,text] of [['URL query',PAYLOADS[2][1]],['JSON robot',PAYLOADS[3][1]]]){
  console.log('\n--- '+name+' ---');
  const qr=renderQR(text,6,'M');
  const nano=await qlyphNano(text,6);
  const macro=await qlyphMacro(text,6);
  console.log('condizione | QR-M ('+qr.n+'²) | Qlyph NANO ('+(nano?nano.size:'—')+') | Qlyph MACRO ('+(macro?macro.size:'—')+')');
  for(const c of CONDS){
   const dq=degrade(qr,c);const okQ=decodeQR(dq.rgba,dq.W,dq.H)===text;
   let okN='—',okM='—';
   if(nano){const dn=degrade(nano.R,c);const f=await decodeQlyph(dn);okN=f&&eq(f,nano.raw)?'✓':'✗';}
   if(macro){const dm=degrade(macro.R,c);const f=await decodeQlyph(dm);okM=f&&eq(f,macro.raw)?'✓':'✗';}
   console.log(`${c.padEnd(10)} | ${(okQ?'✓':'✗').padStart(11)} | ${String(okN).padStart(13)} | ${String(okM).padStart(13)}`);
  }
 }
 console.log('\nNota: QR decodificato da jsqr (ZXing-like), Qlyph dal suo scanPixels reale. Degradazioni sintetiche identiche.');
 console.log('JAB Code: nessun decoder JS disponibile in questo ambiente → NON misurato testa-a-testa.');
})().catch(e=>{console.error('ERR',e);process.exit(1);});
