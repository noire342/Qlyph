// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph-ULTRA2 #6a — loader del core WASM/SIMD (C99). WASM embedded base64 → nessun fetch,
// funziona anche nella preview sandboxed. Fallback JS puro se WebAssembly non disponibile.
// Kernel: gf2_rref (OSD), wht (holo/NB), gf256 (fountain), minsum_check (BP-LDPC).
// Scratch heap base safely above static .bss (1024..1791) and C __stack_pointer (67328).
const WASM_HEAP_BASE=73728;
const QLYPH_WASM_CFG={enabled:true,ready:false,instance:null,heapBase:WASM_HEAP_BASE};
let _wasmInitPromise=null;
const _WASM_B64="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";
function _b64ToBytes(b64){
 if(typeof Buffer!=='undefined')return new Uint8Array(Buffer.from(b64,'base64'));
 const bin=atob(b64),out=new Uint8Array(bin.length);
 for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);
 return out;
}
function wasmEnsureHeap(mem,bytesNeeded){
 const need=WASM_HEAP_BASE+bytesNeeded+64;
 if(mem.buffer.byteLength<need)mem.grow(Math.ceil((need-mem.buffer.byteLength)/65536));
 return WASM_HEAP_BASE;
}
function wasmCoreInit(){
 if(QLYPH_WASM_CFG.ready)return Promise.resolve(QLYPH_WASM_CFG.instance);
 if(!QLYPH_WASM_CFG.enabled||typeof WebAssembly==='undefined'){QLYPH_WASM_CFG.enabled=false;return Promise.resolve(null);}
 if(_wasmInitPromise)return _wasmInitPromise;
 _wasmInitPromise=(async()=>{
  try{
   const bytes=_b64ToBytes(_WASM_B64);
   const {instance}=await WebAssembly.instantiate(bytes,{});
   const ex=instance.exports;
   if(ex.gf256_init)ex.gf256_init();
   QLYPH_WASM_CFG.instance=ex;QLYPH_WASM_CFG.ready=true;
   return ex;
  }catch(e){QLYPH_WASM_CFG.enabled=false;return null;}
 })();
 return _wasmInitPromise;
}
// Eager background instantiation on module load so synchronous callers find ready WASM.
wasmCoreInit();
// ---- wrapper con fallback JS ----
// RREF F2: A (Uint32Array M*NW), ritorna rango. pivotCol opzionale (Int32Array N).
function wasmGf2Rref(A,M,NW,N,pivotCol){
 const ex=QLYPH_WASM_CFG.instance;
 if(ex&&ex.gf2_rref){
  const mem=ex.memory;
  const aBytes=M*NW*4,pBytes=N*4;
  const base=wasmEnsureHeap(mem,aBytes+pBytes);
  const pPtr=base+aBytes;
  new Uint32Array(mem.buffer,base,M*NW).set(A);
  if(pivotCol)new Int32Array(mem.buffer,pPtr,N).fill(-1);
  const rank=ex.gf2_rref(base,M,NW,N,pivotCol?pPtr:0);
  A.set(new Uint32Array(mem.buffer,base,M*NW));
  if(pivotCol)pivotCol.set(new Int32Array(mem.buffer,pPtr,N));
  return rank;
 }
 // fallback JS (identical RREF algorithm & early termination semantics)
 let rank=0;
 if(pivotCol)pivotCol.fill(-1);
 for(let col=0;col<N&&rank<M;col++){
  const w=col>>5,mask=1<<(col&31);let piv=-1;
  for(let r=rank;r<M;r++)if(A[r*NW+w]&mask){piv=r;break;}
  if(piv<0){if(pivotCol)pivotCol[col]=-1;continue;}
  if(piv!==rank)for(let k=0;k<NW;k++){const t=A[rank*NW+k];A[rank*NW+k]=A[piv*NW+k];A[piv*NW+k]=t;}
  for(let r=0;r<M;r++){if(r===rank)continue;if(A[r*NW+w]&mask)for(let k=0;k<NW;k++)A[r*NW+k]^=A[rank*NW+k];}
  if(pivotCol)pivotCol[col]=rank;rank++;
 }
 return rank;
}
function wasmWht(a,n){
 const ex=QLYPH_WASM_CFG.instance;
 if(ex&&ex.wht_f64){
  const mem=ex.memory,base=wasmEnsureHeap(mem,n*8);
  new Float64Array(mem.buffer,base,n).set(a);
  ex.wht_f64(base,n);
  a.set(new Float64Array(mem.buffer,base,n));
  return a;
 }
 for(let len=1;len<n;len<<=1)for(let i=0;i<n;i+=len<<1)for(let j=0;j<len;j++){const u=a[i+j],v=a[i+j+len];a[i+j]=u+v;a[i+j+len]=u-v;}
 const inv=1/Math.sqrt(n);for(let i=0;i<n;i++)a[i]*=inv;
 return a;
}
function wasmGf256Mul(a,b){
 const ex=QLYPH_WASM_CFG.instance;
 if(ex&&ex.gf256_mul)return ex.gf256_mul(a,b);
 if(a===0||b===0)return 0;
 let x=a,y=b,r=0;
 while(y){if(y&1)r^=x;x<<=1;if(x&0x100)x^=0x11D;y>>=1;}
 return r;
}
function wasmMinsumCheck(inp,out,d,alpha){
 const ex=QLYPH_WASM_CFG.instance;
 if(ex&&ex.minsum_check){
  const mem=ex.memory,base=wasmEnsureHeap(mem,d*8);
  new Float32Array(mem.buffer,base,d).set(inp);
  ex.minsum_check(base,base+d*4,d,alpha);
  out.set(new Float32Array(mem.buffer,base+d*4,d));
  return out;
 }
 let min1=1e30,min2=1e30,sign=1,imin=0;
 for(let i=0;i<d;i++){const v=inp[i];if(v<0)sign=-sign;const a=Math.abs(v);if(a<min1){min2=min1;min1=a;imin=i;}else if(a<min2)min2=a;}
 for(let i=0;i<d;i++){const v=inp[i];const s=(v<0)?-sign:sign;const m=(i===imin)?min2:min1;out[i]=alpha*s*m;}
 return out;
}
if(typeof globalThis!=='undefined'){globalThis.wasmCoreInit=wasmCoreInit;globalThis.wasmEnsureHeap=wasmEnsureHeap;globalThis.wasmGf2Rref=wasmGf2Rref;globalThis.wasmWht=wasmWht;globalThis.wasmGf256Mul=wasmGf256Mul;globalThis.wasmMinsumCheck=wasmMinsumCheck;globalThis.QLYPH_WASM_CFG=QLYPH_WASM_CFG;}
