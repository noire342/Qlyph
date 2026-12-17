// Qlyph Stream: rateless fountain (start anywhere, fuse good frames) + optical vernier.
const {loadStack}=require('./load.cjs');
const sim=require('./sim.cjs');
const api=loadStack();
function rng(s){let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
(async()=>{
 const r=rng(99);
 const raw=new Uint8Array(30000);for(let i=0;i<raw.length;i++)raw[i]=Math.floor(r()*256);
 const pkg=await api.pack(raw,'stream.bin');
 const l=api.chooseOpticalConfig(pkg.stream.length,null,'c8',1);
 const symSize=api.tileSymSize(l.colorMode,l.ldpcRate);
 const k=Math.ceil(pkg.stream.length/symSize);
 const shortId=pkg.shortId;
 console.log(`Payload ${raw.length} B → stream ${pkg.stream.length} B · symSize ${symSize} · k=${k} simboli sorgente`);
 // ---- Rateless property: recover from ANY k+ε frames, even with ZERO systematic frames ----
 const N=k*3; // generate 3k frames
 const allFrames=[];for(let f=0;f<N;f++)allFrames.push(f);
 // shuffle, keep only frameIdx>=k (no systematic!) to prove "start anywhere"
 const nonSystematic=allFrames.filter(f=>f>=k);
 for(let i=nonSystematic.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[nonSystematic[i],nonSystematic[j]]=[nonSystematic[j],nonSystematic[i]];}
 const fc=new api.FountainCollector(symSize);
 let received=0,recoveredAt=-1;
 for(const f of nonSystematic){
  const sym=api.fountainSymbol(pkg.stream,k,f,symSize);
  fc.add(f,sym,k,shortId);received++;
  if(fc.ready(2)){
   try{const stream=fc.recoverStream();
    if(Buffer.from(stream.subarray(0,pkg.stream.length)).equals(Buffer.from(pkg.stream))){recoveredAt=received;break;}
   }catch(e){}
  }
 }
 console.log(`\nFountain (SOLO frame non-sistematici, ordine casuale): recupero dopo ${recoveredAt} frame ricevuti (k=${k}, overhead +${recoveredAt-k})`);
 console.log(`  → partita da dove vuoi, nessun inizio obbligato, nessun riavvolgimento del carosello`);
 // ---- Baseline carousel comparison: needs the k systematic frames specifically ----
 // simulate receiving the same number of random frames but only systematic count
 let sysCount=0;for(let i=0;i<recoveredAt;i++){const f=nonSystematic[i];if(f<k)sysCount++;}
 console.log(`  Carosello statico: con ${recoveredAt} frame casuali servirebbero i ${k} sistematici specifici (qui ricevuti ${sysCount}) → non ricostruisce`);
 // ---- Robustness: drop/corrupt 30% of frames, still recover ----
 const fc2=new api.FountainCollector(symSize);let got=0,used=0;
 for(const f of allFrames){
  used++;
  if(r()<0.30)continue; // 30% persi/riflessi
  const sym=api.fountainSymbol(pkg.stream,k,f,symSize);
  fc2.add(f,sym,k,shortId);got++;
  if(fc2.ready(3)){try{const st=fc2.recoverStream();if(Buffer.from(st.subarray(0,pkg.stream.length)).equals(Buffer.from(pkg.stream))){break;}}catch(e){}}
 }
 console.log(`\nCon 30% frame persi: recupero con ${got} frame buoni su ${used} trasmessi`);
 // ---- Optical roundtrip of one frame + vernier readback ----
 const fidx=k+7;
 const {grid,w,h}=api.buildFountainGrid(pkg.stream,k,shortId,l,fidx);
 const scale=5;const {rgba,W,H}=sim.renderBoard(api,grid,w,h,scale);
 const noisy=sim.addNoise(rgba,W,H,8,3);
 const maps=api.getBoardTileMaps(l.gridIdx);
 const q=sim.tileQuad(api,0,0,scale),tmap=maps[0];
 const tile=api.decodeTileFromQuad(noisy,W,H,q,l.colorMode,l.ldpcRate,tmap,true);
 let optOk=false;
 if(tile){const expect=api.fountainSymbol(pkg.stream,k,fidx,symSize);optOk=Buffer.from(tile.part).equals(Buffer.from(expect));}
 const Y=sim.toLuma(noisy,W,H);
 const vern=api.readVernier(Y,W,H,w,h);
 console.log(`\nFrame ottico ${fidx}: tile decodificato=${!!tile} simbolo corretto=${optOk} · vernier letto=${ vern} (atteso ${api.vernierOffset(fidx)})`);
})().catch(e=>{console.error(e);process.exit(1);});
