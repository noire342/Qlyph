// Qlyph-ULTRA2 #6a — core WASM/SIMD (C99) vs JS puro sui kernel caldi.
// Headline: eliminazione gaussiana F2 (il collo di bottiglia O(N³) di OSD).
const {loadStack}=require('./load.cjs');const U=loadStack();
function rng2(s){let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
const r=rng2(1234);
const now=()=>performance.now();
(async()=>{
 const ex=await U.wasmCoreInit();
 console.log('WASM ready:',!!ex,'enabled:',U.QLYPH_WASM_CFG.enabled);
 if(!ex){console.log('WebAssembly non disponibile: solo fallback JS.');return;}
 // ---- 1. gf2_rref (OSD systematic core): M=324 × N=1944 bit, NW=61 word ----
 const M=324,N=1944,NW=(N+31)>>5;
 function randMat(){const A=new Uint32Array(M*NW);for(let i=0;i<M*NW;i++)A[i]=Math.floor(r()*4294967296);
  // garantisce rango pieno sulle prime M colonne (pivot diagonale)
  for(let j=0;j<M;j++)A[j*NW+(j>>5)]|=1<<(j&31);return A;}
 // correttezza: WASM vs JS devono dare lo stesso RREF
 {
  const A0=randMat();const Aw=A0.slice(),Aj=A0.slice();
  const pw=new Int32Array(N),pj=new Int32Array(N);
  const rw=U.wasmGf2Rref(Aw,M,NW,N,pw);
  // forza fallback JS
  const saved=U.QLYPH_WASM_CFG.instance;U.QLYPH_WASM_CFG.instance=null;
  const rj=U.wasmGf2Rref(Aj,M,NW,N,pj);
  U.QLYPH_WASM_CFG.instance=saved;
  let same=rw===rj;for(let i=0;i<M*NW&&same;i++)if(Aw[i]!==Aj[i])same=false;
  console.log(`\n[1] gf2_rref ${M}×${N} (OSD core): rango WASM=${rw} JS=${rj}, RREF identico=${same}`);
  const T=12;let tw=0,tj=0;
  for(let t=0;t<T;t++){const A=randMat();let t0=now();U.wasmGf2Rref(A,M,NW,N,null);tw+=now()-t0;}
  U.QLYPH_WASM_CFG.instance=null;
  for(let t=0;t<T;t++){const A=randMat();let t0=now();U.wasmGf2Rref(A,M,NW,N,null);tj+=now()-t0;}
  U.QLYPH_WASM_CFG.instance=ex;
  console.log(`    WASM ${(tw/T).toFixed(2)} ms  vs  JS ${(tj/T).toFixed(2)} ms  →  ${(tj/tw).toFixed(1)}×`);
 }
 // ---- 2. WHT (holo/NB): n=2048 e 4096 ----
 console.log('\n[2] Walsh-Hadamard normalizzato:');
 for(const n of [2048,4096]){
  const a=new Float64Array(n);for(let i=0;i<n;i++)a[i]=r()*2-1;
  const T=200;let tw=0,tj=0;
  for(let t=0;t<T;t++){const b=a.slice();let t0=now();U.wasmWht(b,n);tw+=now()-t0;}
  U.QLYPH_WASM_CFG.instance=null;
  for(let t=0;t<T;t++){const b=a.slice();let t0=now();U.wasmWht(b,n);tj+=now()-t0;}
  U.QLYPH_WASM_CFG.instance=ex;
  // correttezza
  const bw=a.slice(),bj=a.slice();U.wasmWht(bw,n);U.QLYPH_WASM_CFG.instance=null;U.wasmWht(bj,n);U.QLYPH_WASM_CFG.instance=ex;
  let err=0;for(let i=0;i<n;i++)err=Math.max(err,Math.abs(bw[i]-bj[i]));
  console.log(`    n=${n}: WASM ${(tw/T*1000).toFixed(1)} µs vs JS ${(tj/T*1000).toFixed(1)} µs → ${(tj/tw).toFixed(1)}× (err ${err.toExponential(1)})`);
 }
 // ---- 3. GF(256) multiply (fountain/Cauchy) ----
 {
  const K=200000;const as=new Uint8Array(K),bs=new Uint8Array(K);
  for(let i=0;i<K;i++){as[i]=Math.floor(r()*256);bs[i]=Math.floor(r()*256);}
  let tw=0,tj=0,acc=0;
  let t0=now();for(let i=0;i<K;i++)acc^=U.wasmGf256Mul(as[i],bs[i]);tw=now()-t0;
  U.QLYPH_WASM_CFG.instance=null;
  t0=now();for(let i=0;i<K;i++)acc^=U.wasmGf256Mul(as[i],bs[i]);tj=now()-t0;
  U.QLYPH_WASM_CFG.instance=ex;
  console.log(`\n[3] gf256_mul ×${K}: WASM ${tw.toFixed(1)} ms vs JS ${tj.toFixed(1)} ms → ${(tj/tw).toFixed(1)}×`);
 }
 // ---- 4. min-sum check node (BP-LDPC), grado 12-21 ----
 {
  const d=18,K=20000;const inp=new Float32Array(d),out=new Float32Array(d);
  for(let i=0;i<d;i++)inp[i]=(r()*2-1)*8;
  let tw=0,tj=0;
  let t0=now();for(let i=0;i<K;i++)U.wasmMinsumCheck(inp,out,d,0.78);tw=now()-t0;
  U.QLYPH_WASM_CFG.instance=null;
  t0=now();for(let i=0;i<K;i++)U.wasmMinsumCheck(inp,out,d,0.78);tj=now()-t0;
  U.QLYPH_WASM_CFG.instance=ex;
  console.log(`[4] minsum_check d=${d} ×${K}: WASM ${tw.toFixed(1)} ms vs JS ${tj.toFixed(1)} ms → ${(tj/tw).toFixed(1)}×`);
 }
 console.log('\nIl kernel gf2_rref è il cuore O(N³) di OSD: SIMD v128 XOR sulle righe.');
 console.log('Integrazione: osdSystematic può chiamare wasmGf2Rref quando QLYPH_WASM_CFG.ready.');
 console.log('Fallback JS puro sempre disponibile (never worse). LAB: nessun cambio al wire format.');
})();
