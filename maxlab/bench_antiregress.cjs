// Anti-regressione: redesign di produzione (Riesz fallback + Costas fill) ON vs OFF.
// Verifica: pulito e degradazioni standard INVARIATI; ombra/moiré MIGLIORATI; densità invariata.
const {loadStack}=require('./load.cjs');const sim=require('./sim.cjs');const U=loadStack();
const enc=new TextEncoder();
function renderStyled(o,scale){const W=o.w*scale,H=o.h*scale;let cap=null;const fake={width:W,height:H,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),putImageData:im=>{cap=im.data;}})};o.paint(fake,0,0,o.w);return {rgba:cap,W,H};}
async function macro(text,s){const raw=enc.encode(text);const pkg=await U.pack(raw,'x.bin');const l=U.chooseOpticalConfig(pkg.stream.length,null,'c8',1);const o=U.optical(pkg,l);return {R:renderStyled(o,s),l,raw,size:o.w+'×'+o.h};}
function shade(R,a){const {rgba,W,H}=R;const out=new Uint8ClampedArray(rgba.length);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const f=1+a*(x+y)/(W+H),o=(y*W+x)*4;out[o]=rgba[o]*f;out[o+1]=rgba[o+1]*f;out[o+2]=rgba[o+2]*f;out[o+3]=255;}return {rgba:out,W,H};}
function moire(R,m,T=6){const {rgba,W,H}=R;const out=new Uint8ClampedArray(rgba.length);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const f=1+m*Math.sin(2*Math.PI*x/T)*Math.sin(2*Math.PI*y/T),o=(y*W+x)*4;out[o]=rgba[o]*f;out[o+1]=rgba[o+1]*f;out[o+2]=rgba[o+2]*f;out[o+3]=255;}return {rgba:out,W,H};}
function degrade(R,kind){
 if(kind==='clean')return R;
 if(kind[0]==='σ')return {rgba:sim.addNoise(R.rgba,R.W,R.H,+kind.slice(1),7),W:R.W,H:R.H};
 if(kind.startsWith('blur'))return {rgba:sim.gaussianBlur(R.rgba,R.W,R.H,+kind.slice(4)),W:R.W,H:R.H};
 if(kind==='down2'){const d=sim.downscale(R.rgba,R.W,R.H,2);return {rgba:d.rgba,W:d.W,H:d.H};}
 if(kind.startsWith('shade'))return shade(R,+kind.slice(5));
 if(kind.startsWith('moire'))return moire(R,+kind.slice(5));
 if(kind.includes('+')){const [a,b]=kind.split('+');const sa=+a.replace('shade',''),sb=+b.replace('σ','');const s=shade(R,sa);return {rgba:sim.addNoise(s.rgba,s.W,s.H,sb,7),W:s.W,H:s.H};}
 return R;
}
async function decode(R,on){
 U.QLYPH_R_PROD.riesz=on;U.QLYPH_R_PROD.costas=on;
 const col=new U.Collector();try{await U.scanPixels({width:R.W,height:R.H,data:R.rgba},col);}catch(e){}
 let ok=false;if((col.k&&col.have===col.k)||col.nanoResult){try{const r=await col.recover();ok=r.file&&r.file.length>0;}catch(e){}}
 return {have:col.have||0,k:col.k||0,ok};
}
(async()=>{
 const text=('https://shop.example.com/product/item-987?ref=home&utm_source=qr&id=42&data='+('Lorem-ipsum-dolor-sit-amet-consectetur-'.repeat(12))).slice(0,520);
 const {R,raw,size}=await macro(text,5);
 console.log('MACRO C8 rate 5/6, payload '+raw.length+' B, simbolo '+size+' (densità invariata dal redesign)');
 console.log('QLYPH_R_PROD: Riesz fallback + Costas fill. ON=produzione, OFF=legacy.');
 console.log('\ncondizione   | legacy OFF | produzione ON | esito');
 let regress=0,gain=0;
 for(const kind of ['clean','σ40','blur2.5','down2','shade2.0','shade3.0','shade2.0+σ20','shade2.5+σ25','moire0.5+σ20']){
  const D=degrade(R,kind);
  const off=await decode(D,false);
  const on=await decode(D,true);
  let verdict='=';
  if(on.ok&&!off.ok){verdict='✓ MIGLIORA';gain++;}
  else if(!on.ok&&off.ok){verdict='✗ REGRESSO';regress++;}
  else if(on.ok&&off.ok)verdict='✓ entrambi';
  else verdict='✗ entrambi';
  console.log(`${kind.padEnd(12)} | ${(off.ok?'✓':'✗')+' '+off.have+'/'+off.k} | ${(on.ok?'✓':'✗')+' '+on.have+'/'+on.k} | ${verdict}`);
 }
 console.log('\nRegressioni: '+regress+' · Miglioramenti: '+gain);
 console.log(regress===0?'✓ NESSUNA REGRESSIONE — il redesign di produzione è sicuro.':'✗ ATTENZIONE: regressioni rilevate.');
 // densità invariata
 U.QLYPH_R_PROD.costas=false;const a=await macro(text,5);U.QLYPH_R_PROD.costas=true;const b=await macro(text,5);
 console.log('Densità simbolo legacy '+a.size+' vs produzione '+b.size+' → '+(a.size===b.size?'INVARIATA ✓':'DIVERSA ✗'));
})();
