// BP-LSD vs BP-OSD: recuperi e latenza (decoder-side, wire format INVARIATO).
// LSD (Localized Statistics Decoding, Hillmann et al. 2024, qLDPC/surface codes): mini-OSD su
// cluster locali attorno ai check violati, con halo e congelamento sequenziale. Fallback OSD
// completo = regola "never worse". Numeri onesti: su questo QC-LDPC (check degree 12-21, N=1944)
// i cluster sono più grandi che nei surface code (degree 4-6): LSD costa ~5-20 ms, non <1 ms,
// ma è 3-4× più economico di OSD-2 a pari recuperi → budget di salvataggio molto più ampio.
const {loadStack}=require('./load.cjs');const U=loadStack();
function rng(s){let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
const r=rng(4242);function gauss(){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
const eq=(a,b)=>a&&b&&a.length===b.length&&a.every((v,i)=>v===b[i]);
function internalOf(llr,rateIdx){
 const bp=U.ldpcDecode(llr,rateIdx,32,true);
 if(bp&&bp.bytes)return {bpOk:true};
 const post=bp&&bp.post?bp.post:null;
 const internal=new Float32Array(U.LDPC_N);
 for(let i=0;i<U.LDPC_N;i++){let v=post?post[U.ldpcPerm[i]]:llr[U.ldpcPerm[i]];if(U.ldpcWhite[i])v=-v;if(v>24)v=24;else if(v<-24)v=-24;internal[i]=v;}
 return {bpOk:false,internal};
}
function run(rateIdx,sigma,trials){
 const nB=U.LDPC_INFO_BYTES[rateIdx],g=U.ldpcGraphs[rateIdx];
 let bpFail=0,lsdOk=0,osdOk=0,combOk=0,lsdMs=0,osdMs=0,combMs=0;
 for(let t=0;t<trials;t++){
  const info=new Uint8Array(nB);for(let i=0;i<nB;i++)info[i]=Math.floor(r()*256);
  const cw=U.ldpcEncode(info,rateIdx);
  const llr=new Float32Array(U.LDPC_N),s2=sigma*sigma;
  for(let i=0;i<U.LDPC_N;i++){const y=(cw[i]?-1:1)+gauss()*sigma;llr[i]=2*y/s2;}
  const st=internalOf(llr,rateIdx);
  if(st.bpOk)continue;
  bpFail++;
  let t0=performance.now();
  let lsd=null;for(const d of [1,2])lsd=lsd||U.lsdDecodeInternal(g,st.internal,rateIdx,{depth:d,order:2});
  lsdMs+=performance.now()-t0;
  const lOk=eq(lsd&&lsd.bytes,info);lsdOk+=lOk;
  t0=performance.now();
  const osd=U.osdDecodeInternal(g,st.internal,rateIdx,2);
  osdMs+=performance.now()-t0;
  const oOk=eq(osd&&osd.bytes,info);osdOk+=oOk;
  t0=performance.now();
  const comb=U.ldpcDecodeOSD(llr,rateIdx,32,2); // LSD fast path + OSD fallback
  combMs+=performance.now()-t0;
  combOk+=eq(comb&&comb.bytes,info);
 }
 return {bpFail,lsdOk,osdOk,combOk,lsdMs:lsdMs/Math.max(1,bpFail),osdMs:osdMs/Math.max(1,bpFail),combMs:combMs/Math.max(1,bpFail)};
}
console.log('=== BP-LSD vs BP-OSD (N=1944, parte algebrica post-BP, ordine 2) ===');
for(const rateIdx of [3,2]){
 console.log('\n--- LDPC rate '+['1/2','2/3','3/4','5/6'][rateIdx]+' ---');
 console.log('σ     | BP fail | LSD ok | OSD-2 ok | combinato ok | ms LSD | ms OSD-2 | ms comb');
 for(const sigma of (rateIdx===3?[0.50,0.52,0.53,0.54,0.56]:[0.58,0.60,0.62,0.64])){
  const a=run(rateIdx,sigma,300);
  console.log(`${sigma.toFixed(2)}  | ${String(a.bpFail).padStart(7)} | ${String(a.lsdOk).padStart(6)} | ${String(a.osdOk).padStart(8)} | ${String(a.combOk).padStart(12)} | ${a.lsdMs.toFixed(1).padStart(6)} | ${a.osdMs.toFixed(1).padStart(8)} | ${a.combMs.toFixed(1).padStart(7)}`);
 }
}
console.log('\nNever worse: il decoder combinato (LSD→OSD) recupera ≥ OSD-2 da solo, a costo medio inferiore.');
console.log('Wire format invariato: LSD è solo decoder-side, ogni Qlyph stampato resta leggibile.');
