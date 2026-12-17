// End-to-end: BP-OSD INNestato nel decoder reale (unpackOpticalTile) su tile MACRO ottici C8 rate 5/6.
// Confronto OSD off (solo BP) vs on (BP+OSD ordine-1) a pari degradazione. Numeri onesti.
const {loadStack}=require('./load.cjs');const sim=require('./sim.cjs');const U=loadStack();
const enc=new TextEncoder();
function renderStyled(o,scale){const W=o.w*scale,H=o.h*scale;let cap=null;const fake={width:W,height:H,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),putImageData:im=>{cap=im.data;}})};o.paint(fake,0,0,o.w);return {rgba:cap,W,H};}
async function macro(text,s){const raw=enc.encode(text);const pkg=await U.pack(raw,'x.bin');const l=U.chooseOpticalConfig(pkg.stream.length,null,'c8',1);const o=U.optical(pkg,l);return {R:renderStyled(o,s),l,pkg,raw};}
function degrade(R,kind){let {rgba,W,H}=R;if(kind==='clean')return {rgba,W,H};
 if(kind[0]==='σ'){const s=+kind.slice(1);return {rgba:sim.addNoise(rgba,W,H,s,7),W,H};}
 if(kind.startsWith('blur')){const s=+kind.slice(4);return {rgba:sim.gaussianBlur(rgba,W,H,s),W,H};}
 if(kind==='down2'){const d=sim.downscale(rgba,W,H,2);return {rgba:d.rgba,W:d.W,H:d.H};}
 return {rgba,W,H};}
async function decode(R,order){
 U.QLYPH_OSD_CFG.order=order;
 const col=new U.Collector();
 try{await U.scanPixels({width:R.W,height:R.H,data:R.rgba},col);}catch(e){}
 let ok=false;
 if((col.k&&col.have===col.k)||col.nanoResult){try{const rec=await col.recover();ok=rec.file&&rec.file.length>0;}catch(e){}}
 return {have:col.have||0,k:col.k||0,rescues:U.QLYPH_OSD_CFG.rescues,ok};
}
(async()=>{
 const text=('https://shop.example.com/product/item-987?ref=home&utm_source=qr&id=42&session=abcdef0123456789&token=zzz&data='+('Lorem-ipsum-dolor-sit-amet-consectetur-'.repeat(12))).slice(0,520);
 const {R,l}=await macro(text,6);
 console.log('MACRO C8 rate 5/6, payload '+enc.encode(text).length+' B, scala 6 px/mod, k='+(await decode(R,0)).k+' tile');
 console.log('BP-OSD innestato in unpackOpticalTile (fallback su fallimento BP, budget 40/scan).');
 console.log('\ncondizione | tile BP-only | tile BP+OSD | salvataggi OSD | payload BP | payload BP+OSD');
 for(const kind of ['clean','σ45','σ60','σ75','blur2.5','blur3','blur3.5','down2','down3']){
  const D=degrade(R,kind);
  const off=await decode(D,0);
  const on=await decode(D,1);
  console.log(`${kind.padEnd(10)} | ${(off.have+'/'+off.k).padStart(12)} | ${(on.have+'/'+on.k).padStart(11)} | ${String(on.rescues).padStart(14)} | ${(off.ok?'✓':'✗').padStart(10)} | ${(on.ok?'✓':'✗').padStart(14)}`);
 }
 console.log('\nOnestà: OSD è un fallback deterministico che NON regredisce il pulito (BP riesce subito).');
 console.log('Su questo codice a soglia netta i salvataggi sono pochi; il valore è algebra certa vs Ising casuale.');
})();
