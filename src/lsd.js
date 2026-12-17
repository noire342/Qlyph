// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// BP-LSD — Localized Statistics Decoding (Hillmann et al. 2024, nato per qLDPC/surface codes).
// Il tallone d'Achille dell'OSD classico è l'eliminazione gaussiana sull'INTERA H (O(N^3), ~65-90 ms
// su N=1944). LSD osserva che dopo BP gli errori residui vivono in piccoli cluster connessi attorno
// ai controlli di parità violati: isola ogni cluster (BFS sul grafo di Tanner attraverso i soli
// check violati), estende con un halo di variabili di bordo, e risolve un mini-OSD indipendente
// per cluster. Decoder-side ONLY: nessun cambio al wire format — ogni Qlyph stampato resta leggibile.
// Regola "never worse": se LSD non chiude la sindrome globale, il chiamante ricade su OSD completo.
// LLR convention: positive => bit 0 (interno, ordine perm+white come osd.js).

const QLYPH_LSD_CFG={enabled:true,useInOsd:false,depth:1,order:2,maxVars:520,flipLim:40};

// Adiacenza variabile->controlli, costruita una volta per grafo (lazy).
function lsdVarAdj(g){
 if(g._lsdVar)return g._lsdVar;
 const N=LDPC_N,{M,rowPtr,varIdx}=g,E=varIdx.length;
 const cnt=new Int32Array(N);
 const edgeCheck=new Int32Array(E);
 for(let c=0;c<M;c++)for(let e=rowPtr[c];e<rowPtr[c+1];e++){cnt[varIdx[e]]++;edgeCheck[e]=c;}
 const varPtr=new Int32Array(N+1);
 for(let i=0;i<N;i++)varPtr[i+1]=varPtr[i]+cnt[i];
 const varChk=new Int32Array(E),fill=varPtr.slice(0,N);
 for(let e=0;e<E;e++){const v=varIdx[e];varChk[fill[v]++]=edgeCheck[e];}
 g._lsdVar={varPtr,varChk,edgeCheck};
 return g._lsdVar;
}

// Sindrome globale su hard decision. Ritorna il numero di check violati.
function lsdSyndrome(g,hard,out){
 const {M,rowPtr,varIdx}=g;let nViol=0;
 for(let c=0;c<M;c++){
  let p=0;for(let e=rowPtr[c];e<rowPtr[c+1];e++)p^=hard[varIdx[e]];
  if(out)out[c]=p;
  nViol+=p;
 }
 return nViol;
}

// Crescita cluster (LSD paper): BFS SOLO attraverso check VIOLATI (i soddisfatti non espandono).
// depth = numero di layer di check violati. I cluster che condividono variabili si fondono (DSU).
// Con check degree 12-21 (QC-LDPC N=1944) la crescita via tutti i check esploderebbe: qui il
// cluster resta dell'ordine del trapping set.
function lsdClusters(g,viol,depth,maxVars){
 const {M,rowPtr,varIdx}=g,{varPtr,varChk}=lsdVarAdj(g);
 const chkOwner=new Int32Array(M).fill(-1),varOwner=new Int32Array(LDPC_N).fill(-1);
 const parent=[];
 const find=(x)=>{while(parent[x]!==x){parent[x]=parent[parent[x]];x=parent[x];}return x;};
 const union=(a,b)=>{const ra=find(a),rb=find(b);if(ra!==rb)parent[rb]=ra;return ra;};
 // Cluster = intorno di ogni check violato (depth layer). NESSUNA fusione sulle variabili
 // condivise: i cluster sovrapposti si risolvono in sequenza con congelamento (fixed map),
 // evitando la percolazione in un mega-cluster quando gli errori residui sono densi.
 for(let seed=0;seed<M;seed++){
  if(!viol[seed])continue;
  const id=parent.length;parent.push(id);
  chkOwner[seed]=id;
  let frontier=[seed];
  const seen=new Set([seed]);
  for(let d=0;d<depth&&frontier.length;d++){
   const nextChk=[];
   for(const c of frontier){
    for(let e=rowPtr[c];e<rowPtr[c+1];e++){
     const v=varIdx[e];
     if(varOwner[v]<0)varOwner[v]=id;
     for(let f=varPtr[v];f<varPtr[v+1];f++){
      const c2=varChk[f];
      if(!viol[c2]||seen.has(c2))continue;
      seen.add(c2);nextChk.push(c2);
     }
    }
   }
   frontier=nextChk;
  }
 }
 // raccogli per cluster (le variabili condivise compaiono in più cluster: ok, sequenziale+freeze)
 const out=[];
 const chkByRoot=new Map();
 for(let c=0;c<M;c++)if(chkOwner[c]>=0){
  const r=find(chkOwner[c]);let b=chkByRoot.get(r);if(!b){b=[];chkByRoot.set(r,b);}b.push(c);
 }
 const varsByRoot=new Map();
 for(let v=0;v<LDPC_N;v++)if(varOwner[v]>=0){
  const r=find(varOwner[v]);let b=varsByRoot.get(r);if(!b){b=[];varsByRoot.set(r,b);}b.push(v);
 }
 for(const [r,checks] of chkByRoot){
  const vars=varsByRoot.get(r)||[];
  if(vars.length>maxVars)return null;
  out.push({checks,vars});
 }
 return out;
}

// Sistema locale ESTESO: check violati + tutti i check toccati dalle variabili core;
// variabili = core + halo (i vicini esterni dei check inclusi, liberi ma ad alta affidabilità).
// Tutte le righe hanno rhs=0 (ogni variabile di ogni check incluso è libera): il sistema è
// omogeneo e QUALSIASI soluzione soddisfa tutti i check toccati → sindrome globale 0 garantita
// se ogni check violato è coperto. La località viene dal seeding sui soli check violati.
function lsdClusterConstraints(g,cl,fixed){
 const {rowPtr,varIdx}=g,{varPtr,varChk}=lsdVarAdj(g);
 const cSet=new Set(cl.checks);
 const vSet=new Set(cl.vars);
 // chiusura: check toccati da variabili libere → variabili non congelate di quei check → ...
 // stabile in 2-3 iterazioni. Ogni check toccato da una variabile libera è vincolato: nessuna
 // perdita di sindrome globale; le variabili esterne congelate contribuiscono al rhs.
 for(let it=0;it<4;it++){
  let grew=false;
  for(const v of [...vSet]){
   for(let f=varPtr[v];f<varPtr[v+1];f++){
    const c=varChk[f];
    if(!cSet.has(c)){cSet.add(c);grew=true;}
   }
  }
  for(const c of [...cSet]){
   for(let e=rowPtr[c];e<rowPtr[c+1];e++){
    const v=varIdx[e];
    if(!fixed.has(v)&&!vSet.has(v)){vSet.add(v);grew=true;}
   }
  }
  if(!grew)break;
 }
 const free=[...vSet],fSet=vSet,rhs=[];
 for(const c of cSet){
  let r=0;
  for(let e=rowPtr[c];e<rowPtr[c+1];e++){const v=varIdx[e];if(!fSet.has(v))r^=fixed.get(v);}
  rhs.push(r);
 }
 return {checks:[...cSet],vars:free,rhs};
}

// Mini-OSD sul sistema locale (rhs=0): Gauss-Jordan F2 con ordine di affidabilità, poi flip
// ordine-1/2 sui bit LR meno affidabili con bitset Pcol (come osd.js ma O(cluster), non O(N)).
function lsdSolveCluster(g,internal,cl,order,flipLim){
 const {rowPtr,varIdx}=g;
 const vars=cl.vars,checks=cl.checks,nV=vars.length,nC=checks.length;
 if(!nV||!nC)return null;
 const vIdx=new Map();for(let k=0;k<nV;k++)vIdx.set(vars[k],k);
 const NW=(nV+31)>>5,RW=NW+1; // ultimo word bit0 = rhs
 const rows=[];
 for(let ci=0;ci<nC;ci++){
  const c=checks[ci],r=new Uint32Array(RW);
  for(let e=rowPtr[c];e<rowPtr[c+1];e++){
   const k=vIdx.get(varIdx[e]);
   if(k!==undefined)r[k>>5]^=(1<<(k&31));
  }
  if(cl.rhs&&cl.rhs[ci])r[NW]=1;
  rows.push(r);
 }
 const colOrder=Array.from({length:nV},(_,k)=>k).sort((a,b)=>Math.abs(internal[vars[b]])-Math.abs(internal[vars[a]]));
 const pivotOf=new Int32Array(nV).fill(-1);
 let rank=0;
 for(const col of colOrder){
  let piv=-1;
  for(let r=rank;r<nC;r++)if((rows[r][col>>5]>>>(col&31))&1){piv=r;break;}
  if(piv<0)continue; // colonna dipendente → LR
  if(piv!==rank){const t=rows[rank];rows[rank]=rows[piv];rows[piv]=t;}
  for(let r=0;r<nC;r++){
   if(r!==rank&&((rows[r][col>>5]>>>(col&31))&1)){
    const a=rows[r],b=rows[rank];for(let w=0;w<RW;w++)a[w]^=b[w];
   }
  }
  pivotOf[col]=rank;rank++;
  if(rank===nC)break;
 }
 // coerenza: riga nulla con rhs=1 → sistema incompatibile coi congelamenti precedenti
 for(let r=rank;r<nC;r++){
  let nz=0;for(let w=0;w<NW;w++)nz|=rows[r][w];
  if(!nz&&(rows[r][NW]&1))return null;
 }
 const MR=[],LR=[];
 for(const col of colOrder)(pivotOf[col]>=0?MR:LR).push(col);
 const nMR=MR.length,nLR=LR.length;
 // Pcol[k] = bitset delle righe MR che dipendono dal bit LR k
 const PW=(nMR+31)>>5;
 const Pcol=[];
 for(let k=0;k<nLR;k++){
  const pc=new Uint32Array(PW),col=LR[k];
  for(let j=0;j<nMR;j++)if((rows[pivotOf[MR[j]]][col>>5]>>>(col&31))&1)pc[j>>5]|=(1<<(j&31));
  Pcol.push(pc);
 }
 const x=new Uint8Array(nV);
 for(const col of LR)x[col]=internal[vars[col]]<0?1:0;
 const applyPc=(pc)=>{
  for(let w=0;w<PW;w++){
   let bits=pc[w];
   while(bits){const b=bits&-bits;const j=(w<<5)+(31-Math.clz32(b));x[MR[j]]^=1;bits^=b;}
  }
 };
 const rebuild=()=>{
  for(let j=0;j<nMR;j++)x[MR[j]]=(rows[pivotOf[MR[j]]][NW]&1);
  for(let k=0;k<nLR;k++)if(x[LR[k]])applyPc(Pcol[k]);
 };
 rebuild();
 const metricFull=()=>{let m=0;for(let k=0;k<nV;k++)m+=internal[vars[k]]*(x[k]?-1:1);return m;};
 let bestX=x.slice(),bestM=metricFull();
 if(order>=1){
  const lim=Math.min(nLR,flipLim);
  for(let a=nLR-lim;a<nLR;a++){
   const pc=Pcol[a],la=LR[a];
   x[la]^=1;applyPc(pc);
   const mm=metricFull();
   if(mm>bestM){bestM=mm;bestX=x.slice();}
   x[la]^=1;applyPc(pc); // ripristina (applyPc è involutorio)
  }
 }
 if(order>=2){
  const lim=Math.min(nLR,24);
  for(let a=nLR-lim;a<nLR;a++)for(let b=a+1;b<nLR;b++){
   const pa=Pcol[a],pb=Pcol[b];
   x[LR[a]]^=1;x[LR[b]]^=1;
   for(let w=0;w<PW;w++){
    let bits=pa[w]^pb[w];
    while(bits){const bb=bits&-bits;const j=(w<<5)+(31-Math.clz32(bb));x[MR[j]]^=1;bits^=bb;}
   }
   const mm=metricFull();
   if(mm>bestM){bestM=mm;bestX=x.slice();}
   x[LR[a]]^=1;x[LR[b]]^=1;
   for(let w=0;w<PW;w++){
    let bits=pa[w]^pb[w];
    while(bits){const bb=bits&-bits;const j=(w<<5)+(31-Math.clz32(bb));x[MR[j]]^=1;bits^=bb;}
   }
  }
 }
 return {vars,x:bestX};
}

// LSD completo sugli LLR interni post-BP. Ritorna {bytes,clusters,vars} o null (-> fallback OSD).
function lsdDecodeInternal(g,internal,rateIdx,opts={}){
 const depth=opts.depth??QLYPH_LSD_CFG.depth;
 const order=opts.order??QLYPH_LSD_CFG.order;
 const maxVars=opts.maxVars??QLYPH_LSD_CFG.maxVars;
 const flipLim=opts.flipLim??QLYPH_LSD_CFG.flipLim;
 const hard=new Uint8Array(LDPC_N);
 for(let i=0;i<LDPC_N;i++)hard[i]=internal[i]<0?1:0;
 const viol=new Uint8Array(g.M);
 if(lsdSyndrome(g,hard,viol)===0)return {bytes:osdExtract(hard,rateIdx),clusters:0,vars:0};
 const clusters=lsdClusters(g,viol,depth,maxVars);
 if(!clusters)return null;
 const work=hard.slice();
 const fixed=new Map(); // variabili già decise da cluster precedenti (halo condivisi)
 let touched=0;
 for(const cl of clusters){
  const con=lsdClusterConstraints(g,cl,fixed);
  const sol=lsdSolveCluster(g,internal,con,order,flipLim);
  if(!sol)return null;
  for(let k=0;k<sol.vars.length;k++){work[sol.vars[k]]=sol.x[k];fixed.set(sol.vars[k],sol.x[k]);}
  touched+=sol.vars.length;
 }
 if(lsdSyndrome(g,work,null)!==0)return null;
 return {bytes:osdExtract(work,rateIdx),clusters:clusters.length,vars:touched};
}

// BP min-sum -> LSD (veloce) -> OSD completo (fallback deterministico, never worse).
function ldpcDecodeLSD(channelLlrs,rateIdx,maxIter=32,maxOrder=1){
 const bp=ldpcDecode(channelLlrs,rateIdx,maxIter,true);
 if(bp&&bp.bytes)return {bytes:bp.bytes,method:'BP',iters:bp.iters};
 const g=ldpcGraphs[rateIdx];
 const post=bp&&bp.post?bp.post:null;
 const internal=new Float32Array(LDPC_N);
 for(let i=0;i<LDPC_N;i++){
  let v=post?post[ldpcPerm[i]]:channelLlrs[ldpcPerm[i]];
  if(ldpcWhite[i])v=-v;
  if(v>24)v=24;else if(v<-24)v=-24;
  internal[i]=v;
 }
 if(QLYPH_LSD_CFG.enabled){
  for(const depth of [1,2,3]){
   const r=lsdDecodeInternal(g,internal,rateIdx,{depth,order:Math.max(1,maxOrder)});
   if(r)return {bytes:r.bytes,method:'LSD'+depth,iters:bp?bp.iters:maxIter,clusters:r.clusters,vars:r.vars};
  }
 }
 const osd=osdDecodeInternal(g,internal,rateIdx,maxOrder);
 if(osd)return {bytes:osd.bytes,method:'OSD'+maxOrder,iters:bp?bp.iters:maxIter};
 return null;
}
