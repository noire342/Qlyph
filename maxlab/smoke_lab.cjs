// Valida i percorsi codec esatti usati dalla lab HTML (crypto-free: sha puro + compressBest non compresso + zip pako).
const {loadStack}=require('./load.cjs');const sim=require('./sim.cjs');
const extra=`;compressBest=async function(raw){return {data:raw,mode:0,isGzip:false,nestedCount:0};};
;zip=async function(b,fmt){if(fmt==='deflate-raw')return new Uint8Array(pako.deflateRaw(b));if(fmt==='deflate')return new Uint8Array(pako.deflate(b));return new Uint8Array(pako.gzip(b));};`;
const U=loadStack(extra);
const enc=new TextEncoder();
const eq=(a,b)=>{if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true;};
const toLuma=(rgba,W,H)=>{const Y=new Float32Array(W*H);for(let i=0;i<W*H;i++)Y[i]=0.299*rgba[i*4]+0.587*rgba[i*4+1]+0.114*rgba[i*4+2];return Y;};
const extent=(rgba,W,H)=>{const c=new Array(W).fill(0),r=new Array(H).fill(0);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(0.299*rgba[i]+0.587*rgba[i+1]+0.114*rgba[i+2]>30){c[x]++;r[y]++;}}let x0=0,x1=W-1,y0=0,y1=H-1;while(x0<W&&c[x0]<H*0.25)x0++;while(x1>0&&c[x1]<H*0.25)x1--;while(y0<H&&r[y0]<W*0.25)y0++;while(y1>0&&r[y1]<W*0.25)y1--;return{w:x1-x0+1,h:y1-y0+1};};
let pass=0,fail=0;const ok=(n,c)=>{console.log((c?'✓':'✗')+' '+n);c?pass++:fail++;};
(async()=>{
 // MASTER
 const raw=enc.encode('https://shop.example.it/carrello?sessione=ab12cd34ef56&promo=ESTATE26&lang=it');
 const pkg=await U.pack(raw,'lab.bin');
 const l=U.chooseOpticalConfig(pkg.stream.length,null,'c8',1);
 const g=U.buildOpticalGrid(pkg,l);const scale=6;const R=sim.renderBoard(U,g.grid,g.w,g.h,scale);
 let rgba=sim.addNoise(sim.gaussianBlur(R.rgba,R.W,R.H,0.8),R.W,R.H,10,7);
 const maps=U.getBoardTileMaps(l.gridIdx);const col=new U.Collector();let n=0;
 for(let ty=0;ty<l.rows;ty++)for(let tx=0;tx<l.cols;tx++){const q=sim.tileQuad(U,tx,ty,scale);const d=U.decodeTileFromQuad(rgba,R.W,R.H,q,l.colorMode,l.ldpcRate,maps[ty*l.cols+tx],true);if(d){n++;col.add(d);}}
 const rec=await col.recover();
 ok('MASTER encode→degrade→decode→recover byte-esatto',!!rec&&eq(rec.file,raw));
 const radar=U.radarMotionBlur(toLuma(rgba,R.W,R.H),R.W,R.H,{maxLen:20});
 ok('radarMotionBlur ritorna {angle,conf}',typeof radar.angle==='number'&&typeof radar.conf==='number');
 // cylinder
 const Rcyl=150*scale;const warped=sim.cylinderWarp(R.rgba,R.W,R.H,Rcyl,R.W/2);const ex=extent(warped,R.W,R.H);
 const fit=U.fitCylinderFromAspect(ex.w,ex.h,g.w*scale,g.h*scale,R.W/2,R.H/2);
 ok('fitCylinderFromAspect R≈150 mod ('+(fit.R/scale).toFixed(0)+')',Math.abs(fit.R/scale-150)<25);
 const unw=U.cylinderUnwarp(warped,R.W,R.H,fit);let nu=0;for(let ty=0;ty<l.rows;ty++)for(let tx=0;tx<l.cols;tx++){const q=sim.tileQuad(U,tx,ty,scale);if(U.decodeTileFromQuad(unw,R.W,R.H,q,l.colorMode,l.ldpcRate,maps[ty*l.cols+tx],true))nu++;}
 ok('cylinderUnwarp recupera tile ('+nu+'/'+l.count+')',nu>0);
 // SUPERPOSITION
 const rb=enc.encode('https://github.com/noire342/beyond-code'),rf=enc.encode('{"layer":"fine","dettaglio":"modulo aggiuntivo","v":2}');
 const pb=await U.pack(rb,'b'),pf=await U.pack(rf,'f');
 let gi=null;for(let i=0;i<U.MACRO_GRIDS.length;i++)if(U.MACRO_GRIDS[i][0]>=3&&U.MACRO_GRIDS[i][1]>=2){gi=i;break;}
 const ls=U.chooseOpticalConfig(pb.stream.length,gi,'c4',1);const sc=7;
 const gs=U.buildOpticalGrid(pb,ls);const sup=U.superposeEncode(gs.grid,gs.w,gs.h,ls,pf,sc);
 const ms=U.getBoardTileMaps(ls.gridIdx);const cb=new U.Collector(),cf=new U.Collector();
 for(let ty=0;ty<ls.rows;ty++)for(let tx=0;tx<ls.cols;tx++){const q=sim.tileQuad(U,tx,ty,sc),tm=ms[ty*ls.cols+tx];const bt=U.decodeTileFromQuad(sup.rgba,sup.W,sup.H,q,ls.colorMode,ls.ldpcRate,tm,true);if(bt){cb.add(bt);const s=U.sampleTileRgb(sup.rgba,sup.W,sup.H,q,0,0,true);if(s){const p=U.unmixTile(s,ls.colorMode);const st=U.measurePilotStats(p,ls.colorMode,s.N,s.PAD,tm);const ft=U.extractFineTile(p,bt,tm,s.N,s.PAD,st);if(ft)cf.add(ft);}}}
 const vb=await cb.recover(),vf=await cf.recover();
 ok('SUPERPOSITION base+fine byte-esatti (2 payload/cm²)',!!vb&&eq(vb.file,rb)&&!!vf&&eq(vf.file,rf));
 // FOUNTAIN
 const fr=new Uint8Array(30000);for(let i=0;i<30000;i++)fr[i]=(i*53+7)&255;
 const fp=await U.pack(fr,'s');const fl=U.chooseOpticalConfig(fp.stream.length,null,'c8',1);
 const sym=U.tileSymSize(fl.colorMode,fl.ldpcRate);const k=Math.ceil(fp.stream.length/sym);
 const fc=new U.FountainCollector(sym);let got=0,done=false;
 for(let f=k;f<k*4&&!done;f++){const s=U.fountainSymbol(fp.stream,k,f,sym);fc.add(f,s,k,fp.shortId);got++;if(fc.ready(2)){try{const st=fc.recoverStream();if(eq(st.subarray(0,fp.stream.length),fp.stream))done=true;}catch(e){}}}
 ok('FOUNTAIN rateless recovery (k='+k+', frame='+got+')',done);
 const fg=U.buildFountainGrid(fp.stream,k,fp.shortId,fl,k+7);
 ok('buildFountainGrid {grid,w,h}',!!fg.grid&&fg.w>0);
 const fR=sim.renderBoard(U,fg.grid,fg.w,fg.h,5);const fN=sim.addNoise(fR.rgba,fR.W,fR.H,8,3);const vern=U.readVernier(toLuma(fN,fR.W,fR.H),fR.W,fR.H,fg.w,fg.h);
 ok('readVernier='+vern+' atteso='+U.vernierOffset(k+7),vern===U.vernierOffset(k+7));
 // RANS + NANO
 const e=U.ransMicroEncode(raw);const d=U.ransMicroDecode(e);
 ok('rANS roundtrip ('+e.length+' B)',eq(d,raw));
 const m=U.ransModel();ok('ransModel stats (D='+m.D+',ASYM='+m.ASYM+',ctx='+m.freq.length+')',m.D>0&&m.ASYM>0&&m.freq.length>0);
 const qp=await U.packQuickText('https://shop.example.it/carrello?sessione=ab12cd34ef56&promo=ESTATE26&lang=it');
 const nl=U.chooseNanoLayout(qp,'auto','auto');const ng=U.buildNanoGrid(nl);
 ok('NANO layout tier '+nl.tierIdx+' grid '+ng.w+'×'+ng.h,!!nl&&ng.w>0);
 // LATTICE
 const sg=U.C8_SIGNS[5];const llr=U.c8Demap([sg[0],sg[1],sg[2]],0.01);
 ok('c8Demap LLR corretti',llr.every((v,i)=>((v<0?1:0)===((5>>i)&1))));
 const[a,b]=U.d4PairEncode(13);const sa=U.C8_SIGNS[a],sb=U.C8_SIGNS[b];const l6=U.d4PairDemap([sa[0],sa[1],sa[2]],[sb[0],sb[1],sb[2]],0.01);
 ok('d4PairDemap 5 bit corretti',l6.every((v,i)=>((v<0?1:0)===((13>>i)&1))));
 console.log('\n'+pass+' PASS / '+fail+' FAIL');process.exit(fail?1:0);
})().catch(e=>{console.error('SMOKE ERROR',e);process.exit(1);});
