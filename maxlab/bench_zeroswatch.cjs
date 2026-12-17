// Zero-Swatch v5: +32 modules/tile freed from calibration, spent on LDPC repetition extension.
const {loadStack}=require('./load.cjs');
const sim=require('./sim.cjs');
const api=loadStack();
function rng(s){let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
(async()=>{
 const raw=new Uint8Array(2600);const r=rng(7);for(let i=0;i<raw.length;i++)raw[i]=Math.floor(r()*256);
 const pkg=await api.pack(raw,'z.bin');
 const l=api.chooseOpticalConfig(pkg.stream.length,null,'c4',1); // C4 2/3
 const scale=6;
 const v4=api.buildOpticalGrid(pkg,l), v5=api.buildOpticalGridV5(pkg,l);
 const m4=api.getBoardTileMaps(l.gridIdx), m5=api.getBoardTileMapsV5(l.gridIdx);
 console.log(`Board ${l.cols}×${l.rows} C4 2/3 · ${l.count} tiles`);
 console.log(`Moduli dati/tile: v4=${m4[0].dataU.length}  v5=${m5[0].dataU.length}  (+${m5[0].dataU.length-m4[0].dataU.length}, +${(100*(m5[0].dataU.length/m4[0].dataU.length-1)).toFixed(2)}%)`);
 console.log(`Swatch fissi: v4=32  v5=0 (calibrazione dai 136 piloti + 4 ancore)`);
 const R4=sim.renderBoard(api,v4.grid,v4.w,v4.h,scale), R5=sim.renderBoard(api,v5.grid,v5.w,v5.h,scale);
 const {W,H}=R4;
 const quads=[];for(let ty=0;ty<l.rows;ty++)for(let tx=0;tx<l.cols;tx++)quads.push({q:sim.tileQuad(api,tx,ty,scale),t4:m4[ty*l.cols+tx],t5:m5[ty*l.cols+tx]});
 const count=(img,maps,dec)=>{let ok=0;for(const q of quads){if(dec(img,W,H,q.q,l.colorMode,l.ldpcRate,maps?q.t4:q.t5,true))ok++;}return ok;};
 // clean roundtrip v5
 const c5=new api.Collector();
 for(const q of quads){const t=api.decodeTileV5(R5.rgba,W,H,q.q,l.colorMode,l.ldpcRate,q.t5,true);if(t)c5.add(t);}
 let rt=false;try{if(c5.k&&c5.have===c5.k){const rec=await c5.recover();rt=Buffer.from(rec.file).equals(Buffer.from(raw));}}catch(e){}
 console.log(`\nRoundtrip v5 pulito: ${rt?'OK':'FAIL'} (${c5.have}/${c5.k} tile)`);
 const dec4=(im,w,h,q,cm,rt,tm,ah)=>api.decodeTileFromQuad(im,w,h,q,cm,rt,tm,ah);
 const dec5=(im,w,h,q,cm,rt,tm,ah)=>api.decodeTileV5(im,w,h,q,cm,rt,tm,ah);
 console.log('\n=== Regime PULITO/alta risoluzione (stampa/screen, senza blur) — tile su '+l.count+' ===');
 console.log('sigma rumore | v4 (swatch) | v5 (zero-swatch)');
 for(const sigma of [10,20,30,40,50]){
  const n4=sim.addNoise(R4.rgba,W,H,sigma,123), n5=sim.addNoise(R5.rgba,W,H,sigma,123);
  console.log(`σ=${String(sigma).padStart(2)}        | ${String(count(n4,true,dec4)).padStart(11)} | ${String(count(n5,false,dec5)).padStart(11)}`);
 }
 console.log('\n=== Regime BLUR PESANTE (3.0px) — trade-off onesto ===');
 console.log('sigma rumore | v4 (swatch 2×2) | v5 (solo piloti)');
 const b4=sim.gaussianBlur(R4.rgba,W,H,3.0), b5=sim.gaussianBlur(R5.rgba,W,H,3.0);
 for(const sigma of [10,30,50]){
  const n4=sim.addNoise(b4,W,H,sigma,123), n5=sim.addNoise(b5,W,H,sigma,123);
  console.log(`σ=${String(sigma).padStart(2)}        | ${String(count(n4,true,dec4)).padStart(15)} | ${String(count(n5,false,dec5)).padStart(15)}`);
 }
 console.log('→ sotto blur pesante la media 2×2 degli swatch è superiore ai piloti singoli:');
 console.log('  v5 è la modalità capacità per catture pulite; v4 resta preferibile su mosso/blur forte.');
})().catch(e=>{console.error(e);process.exit(1);});
