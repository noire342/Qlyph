// BP-OSD vs BP min-sum: error floor deterministico (rate 5/6 e 3/4, N=1944).
const {loadStack}=require('./load.cjs');const U=loadStack();
function rng(s){let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
const r=rng(4242);function gauss(){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
const eq=(a,b)=>a&&b&&a.length===b.length&&a.every((v,i)=>v===b[i]);
const TRIALS=400;
function run(rateIdx,sigma,order){
 const nB=U.LDPC_INFO_BYTES[rateIdx];let bpFail=0,osdFail=0,rescued=0,osdMs=0;
 for(let t=0;t<TRIALS;t++){
  const info=new Uint8Array(nB);for(let i=0;i<nB;i++)info[i]=Math.floor(r()*256);
  const cw=U.ldpcEncode(info,rateIdx);
  const llr=new Float32Array(U.LDPC_N);const s2=sigma*sigma;
  for(let i=0;i<U.LDPC_N;i++){const y=(cw[i]?-1:1)+gauss()*sigma;llr[i]=2*y/s2;}
  const bp=U.ldpcDecode(llr,rateIdx,32);
  const bpOk=eq(bp&&bp.bytes,info);
  if(!bpOk){bpFail++;
   const t0=performance.now();const osd=U.ldpcDecodeOSD(llr,rateIdx,32,order);osdMs+=performance.now()-t0;
   if(eq(osd&&osd.bytes,info))rescued++;else osdFail++;
  }
 }
 return {bpFail,osdFail,rescued,osdMs:osdMs/Math.max(1,bpFail)};
}
const SWEEP={3:[0.46,0.48,0.50,0.52,0.54],2:[0.52,0.55,0.58,0.60,0.62]};
for(const rateIdx of [3,2]){
 console.log('\n=== LDPC rate '+['1/2','2/3','3/4','5/6'][rateIdx]+' (N=1944, '+TRIALS+' blocchi/punto, OSD ordine-2) ===');
 console.log('σ rumore | BP falliti | BP-OSD falliti | OSD recuperati | ms/OSD');
 for(const sigma of SWEEP[rateIdx]){
  const a=run(rateIdx,sigma,2);
  console.log(`${sigma.toFixed(2).padStart(7)}  | ${String(a.bpFail).padStart(10)} | ${String(a.osdFail).padStart(14)} | ${String(a.rescued).padStart(14)} | ${a.osdMs.toFixed(1).padStart(6)}`);
 }
}
console.log('\nOSD = eliminazione gaussiana F2 sulle colonne più affidabili + flip ordine-1 dei bit incerti.');
console.log('Deterministico, niente Ising/termico. Recupera i trapping set dove il BP min-sum si incastra.');
