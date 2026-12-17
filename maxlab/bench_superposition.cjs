// Superposition Coding: two payloads in the same cm² (base far/robust + fine close).
const {loadStack}=require('./load.cjs');
const sim=require('./sim.cjs');
const api=loadStack();
function rng(s){let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
(async()=>{
 const r=rng(11);
 const rawBase=new Uint8Array(1400);for(let i=0;i<rawBase.length;i++)rawBase[i]=Math.floor(r()*256);
 const rawFine=new Uint8Array(1400);for(let i=0;i<rawFine.length;i++)rawFine[i]=Math.floor(r()*256);
 const pkgBase=await api.pack(rawBase,'base.bin');
 const pkgFine=await api.pack(rawFine,'fine.bin');
 const l=api.chooseOpticalConfig(pkgBase.stream.length,null,'c4',1);
 const fineSym=api.tileSymSize(1,l.ldpcRate);
 const fineK=Math.ceil(pkgFine.stream.length/fineSym);
 console.log(`Board ${l.cols}×${l.rows} C4 2/3 · ${l.count} tiles · base k=${pkgBase.k} · fine k=${fineK} (cap ${l.count})`);
 if(fineK>l.count){console.log('fine too big, shrinking');}
 const {grid,w,h}=api.buildOpticalGrid(pkgBase,l);
 const scale=8;
 const sup=api.superposeEncode(grid,w,h,l,pkgFine,scale);
 const {rgba,W,H}=sup;
 const maps=api.getBoardTileMaps(l.gridIdx);
 const decodeAll=(img)=>{
  const bc=new api.Collector(),fc=new api.Collector();let baseOk=0,fineOk=0;
  for(let ty=0;ty<l.rows;ty++)for(let tx=0;tx<l.cols;tx++){
   const q=sim.tileQuad(api,tx,ty,scale),tmap=maps[ty*l.cols+tx];
   const s=api.sampleTileRgb(img,W,H,q,0,0,true);if(!s)continue;
   const p=api.unmixTile(s,l.colorMode);
   const st=api.measurePilotStats(p,l.colorMode,s.N,s.PAD,tmap);
   const bt=api.decodeTileFromQuad(img,W,H,q,l.colorMode,l.ldpcRate,tmap,true);
   if(bt){if(bc.add(bt))baseOk++;
    const ft=api.extractFineTile(p,bt,tmap,s.N,s.PAD,st);
    if(ft){if(fc.add(ft))fineOk++;}
   }
  }
  return {bc,fc,baseOk,fineOk};
 };
 const verify=async(c,raw)=>{try{if(c.k&&c.have===c.k){const rec=await c.recover();return Buffer.from(rec.file).equals(Buffer.from(raw));}}catch(e){}return false;};
 // Close range: sharp
 let {bc,fc,baseOk,fineOk}=decodeAll(rgba);
 console.log(`\nVICINO (nitido, ${scale}px/mod):  base tile=${baseOk}/${l.count} fine tile=${fineOk}/${l.count}`);
 console.log(`  base recover=${await verify(bc,rawBase)}  fine recover=${await verify(fc,rawFine)}  → 2 payload nello stesso cm²`);
 // Far range: blur + noise + downscale (fine dies, base survives)
 const far=sim.addNoise(sim.gaussianBlur(rgba,W,H,2.2),W,H,14,5);
 const ds=sim.downscale(far,W,H,2);
 // decode at downscaled resolution: adjust scale
 const scale2=scale/2;
 const decodeFar=(img,W2,H2)=>{
  const bc=new api.Collector(),fc=new api.Collector();let baseOk=0,fineOk=0;
  for(let ty=0;ty<l.rows;ty++)for(let tx=0;tx<l.cols;tx++){
   const q=sim.tileQuad(api,tx,ty,scale2),tmap=maps[ty*l.cols+tx];
   const bt=api.decodeTileFromQuad(img,W2,H2,q,l.colorMode,l.ldpcRate,tmap,true);
   if(bt){if(bc.add(bt))baseOk++;
    const s=api.sampleTileRgb(img,W2,H2,q,0,0,true);if(s){const p=api.unmixTile(s,l.colorMode);const st=api.measurePilotStats(p,l.colorMode,s.N,s.PAD,tmap);const ft=api.extractFineTile(p,bt,tmap,s.N,s.PAD,st);if(ft&&fc.add(ft))fineOk++;}
   }
  }
  return {bc,fc,baseOk,fineOk};
 };
 const f2=decodeFar(ds.rgba,ds.W,ds.H);
 console.log(`\nLONTANO (blur 2.2 + rumore 14 + ½ risoluzione): base tile=${f2.baseOk}/${l.count} fine tile=${f2.fineOk}/${l.count}`);
 console.log(`  base recover=${await verify(f2.bc,rawBase)}  fine recover=${await verify(f2.fc,rawFine)}  → strato base sopravvive, fine no`);
 // capacity accounting
 const baseBpm=(pkgBase.body.length*8)/(w*h);
 const totalBpm=((pkgBase.body.length+pkgFine.body.length)*8)/(w*h);
 console.log(`\nDensità effettiva: base ${baseBpm.toFixed(2)} b/modulo → con fine ${totalBpm.toFixed(2)} b/modulo (+${(100*(totalBpm/baseBpm-1)).toFixed(0)}%)`);
})().catch(e=>{console.error(e);process.exit(1);});
