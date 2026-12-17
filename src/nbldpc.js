// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph-ULTRA2 #3 — Non-Binary QC-LDPC nativo su GF(8) (C8) e GF(4) (C4), FFT-BP.
// Oggi C8 spezza 1 modulo a 8 livelli in 3 bit per 3 codici binari separati: quando i vertici
// ruotano/sfocano INSIEME e il ricevitore non conosce la rotazione, la proiezione bit-simbolo
// perde mutua informazione (GMI mismatched). Qui 1 modulo fisico = 1 simbolo algebrico:
// demapper congiunto a q ipotesi + BP su GF(2^p) con convoluzione XOR via Walsh–Hadamard a q punti
// (q=8: 3 stadi × 4 farfalle = 24 somme). La struttura QC eredita la base matrix girth≥6 del
// QC-LDPC binario (LDPC_BASES, Z=81→Z_simboli), con coefficienti GF non nulli e dual-diagonal:
// encoding O(N), stessa distanza di disegno del codice binario → confronto equo alla pari.
// LAB-ONLY: cambia il wire format (nuovo modo modem), non toccare i Qlyph già stampati.
// La bufala da evitare: "zeri di Riemann nella tabella colori" — nessun guadagno SNR. Il legame
// vero con Riemann/RMT è nei pilot (gue.js): repulsione di livello GUE per campionamento anti-alias.

// ---------- campi finiti GF(2^p), p=2 (GF4) e p=3 (GF8) ----------
function _gfTables(p){
 const q=1<<p,prim=p===3?0b1011:0b111; // x^3+x+1, x^2+x+1
 const exp=new Uint8Array(q*2),log=new Uint8Array(q);
 let x=1;
 for(let i=0;i<q-1;i++){exp[i]=x;log[x]=i;x<<=1;if(x&q)x^=prim;}
 for(let i=q-1;i<2*q;i++)exp[i]=exp[i-(q-1)];
 const mul=new Uint8Array(q*q),inv=new Uint8Array(q);
 for(let a=1;a<q;a++){inv[a]=exp[(q-1-log[a])%(q-1)];for(let b=1;b<q;b++)mul[a*q+b]=exp[log[a]+log[b]];}
 return {q,p,exp,log,mul,inv};
}
const GF8=_gfTables(3),GF4=_gfTables(2);
const GF8_MUL=GF8.mul,GF8_INV=GF8.inv;

// WHT a q punti non normalizzata (in-place). inv: divide per q.
function whtQ(v,q,inv=false){
 for(let len=1;len<q;len<<=1){
  for(let i=0;i<q;i+=len<<1){
   for(let j=0;j<len;j++){
    const a=v[i+j],b=v[i+j+len];
    v[i+j]=a+b;v[i+j+len]=a-b;
   }
  }
 }
 if(inv)for(let i=0;i<q;i++)v[i]/=q;
 return v;
}

// ---------- NB-QC-LDPC: base matrix binaria girth≥6 + coefficienti GF(2^p) ----------
// rate 1/2: kb=12, mb=12, nb=24 (LDPC_BASES[0]); Z = k/12 simboli per blocco circulante.
// N = 24·Z simboli = 24·Z moduli (1 simbolo/modulo), k = 12·Z simboli info.
const _nbCache=new Map();
function nbGetCode(q,k,seed=1){
 const key=q+':'+k+':'+seed;
 let c=_nbCache.get(key);if(c)return c;
 if(k%12!==0)throw Error('NB-QC: k deve essere multiplo di 12 (kb=12)');
 const gf=q===8?GF8:GF4,Z=k/12,kb=12,mb=12,nb=24,N=nb*Z,M=mb*Z,rmid=mb>>1;
 const base=LDPC_BASES[0];
 let s=(seed*2654435761)>>>0||1;
 const rnd=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return s>>>0;};
 // coefficienti GF non nulli per ogni entry della base (deterministici)
 const coef={};
 for(let br=0;br<mb;br++)for(let bc=0;bc<kb;bc++)if(base[br][bc]>=0)coef[br+':'+bc]=1+rnd()%(q-1);
 // edge list per check: {v, h} — info edges con shift circulante + coeff, parità dual-diagonal
 const rowPtr=new Int32Array(M+1),edges=[];
 for(let br=0;br<mb;br++){
  const cols=[];
  for(let bc=0;bc<kb;bc++)if(base[br][bc]>=0)cols.push([bc,base[br][bc],coef[br+':'+bc]]);
  if(br===0||br===mb-1)cols.push([kb,1,1]);
  if(br===rmid)cols.push([kb,0,1]);
  if(br>0)cols.push([kb+br,0,1]);
  if(br<mb-1)cols.push([kb+br+1,0,1]);
  for(let z=0;z<Z;z++){
   const row=br*Z+z;
   rowPtr[row]=edges.length;
   for(const [bc,sh,h] of cols)edges.push({v:bc*Z+((z+sh)%Z),h});
  }
 }
 rowPtr[M]=edges.length;
 const varPtr=new Int32Array(N+1),cnt=new Int32Array(N);
 for(const e of edges)cnt[e.v]++;
 for(let i=0;i<N;i++)varPtr[i+1]=varPtr[i]+cnt[i];
 const varEdges=new Int32Array(edges.length),fill=varPtr.slice(0,N);
 for(let e=0;e<edges.length;e++)varEdges[fill[edges[e].v]++]=e;
 c={q,k,N,M,Z,kb,mb,rmid,gf,base,coef,rowPtr,edges,varPtr,varEdges};
 _nbCache.set(key,c);
 return c;
}
function nbEncode(info,q,k,seed=1){
 const c=nbGetCode(q,k,seed),{gf,Z,kb,mb,rmid,base,coef}=c;
 const sym=new Uint8Array(2*k);
 sym.set(info.subarray(0,k));
 const lam=new Uint8Array(mb*Z);
 for(let br=0;br<mb;br++)for(let bc=0;bc<kb;bc++){
  const sh=base[br][bc];if(sh<0)continue;
  const h=coef[br+':'+bc];
  for(let z=0;z<Z;z++)lam[br*Z+z]^=gf.mul[h*q+sym[bc*Z+((z+sh)%Z)]];
 }
 const p0=kb*Z;
 for(let z=0;z<Z;z++){
  let acc=0;for(let br=0;br<mb;br++)acc^=lam[br*Z+z];
  sym[p0+z]=acc;
 }
 const p1=(kb+1)*Z;
 for(let z=0;z<Z;z++)sym[p1+z]=lam[z]^sym[p0+((z+1)%Z)];
 for(let br=1;br<mb-1;br++){
  const prev=(kb+br)*Z,next=(kb+br+1)*Z,lo=br*Z;
  if(br===rmid)for(let z=0;z<Z;z++)sym[next+z]=sym[prev+z]^lam[lo+z]^sym[p0+z];
  else for(let z=0;z<Z;z++)sym[next+z]=sym[prev+z]^lam[lo+z];
 }
 return sym;
}
function nbSyndromeOk(c,sym){
 const {M,rowPtr,edges,gf,q}=c;
 for(let r=0;r<M;r++){
  let acc=0;
  for(let e=rowPtr[r];e<rowPtr[r+1];e++)acc^=gf.mul[edges[e].h*q+sym[edges[e].v]];
  if(acc)return false;
 }
 return true;
}

// ---------- demapper congiunti (1 modulo = 1 simbolo) ----------
// C8: cubo RGB ±1; C4: tetraedro regolare [0(K),5(M),6(Y),3(C)]. p(c) ∝ exp(−||y−s_c||²/2σ²).
const NB_C8_SIGNS=(typeof C8_SIGNS!=='undefined')?C8_SIGNS:Array.from({length:8},(_,c)=>[((c>>2)&1)?-1:1,((c>>1)&1)?-1:1,(c&1)?-1:1]);
const NB_C4_IDX=[0,5,6,3];
const NB_C4_SIGNS=NB_C4_IDX.map(c=>[((c>>2)&1)?-1:1,((c>>1)&1)?-1:1,(c&1)?-1:1]);
// y: triple osservate; M: matrice 3x3 di canale stimata (row-major) o null (identità); noiseVar.
function nbDemapC8(y,noiseVar,M=null,out=null){
 const q=8,p=out||new Float64Array(q),inv=1/Math.max(1e-6,2*noiseVar);
 let mx=-Infinity;
 for(let c=0;c<q;c++){
  const s=NB_C8_SIGNS[c];
  let tx=s[0],ty=s[1],tz=s[2];
  if(M){tx=M[0]*s[0]+M[1]*s[1]+M[2]*s[2];ty=M[3]*s[0]+M[4]*s[1]+M[5]*s[2];tz=M[6]*s[0]+M[7]*s[1]+M[8]*s[2];}
  const d=(y[0]-tx)**2+(y[1]-ty)**2+(y[2]-tz)**2;
  p[c]=-d*inv;if(p[c]>mx)mx=p[c];
 }
 let sum=0;for(let c=0;c<q;c++){p[c]=Math.exp(p[c]-mx);sum+=p[c];}
 for(let c=0;c<q;c++)p[c]/=sum;
 return p;
}
function nbDemapC4(y,noiseVar,M=null,out=null){
 const q=4,p=out||new Float64Array(q),inv=1/Math.max(1e-6,2*noiseVar);
 let mx=-Infinity;
 for(let c=0;c<q;c++){
  const s=NB_C4_SIGNS[c];
  let tx=s[0],ty=s[1],tz=s[2];
  if(M){tx=M[0]*s[0]+M[1]*s[1]+M[2]*s[2];ty=M[3]*s[0]+M[4]*s[1]+M[5]*s[2];tz=M[6]*s[0]+M[7]*s[1]+M[8]*s[2];}
  const d=(y[0]-tx)**2+(y[1]-ty)**2+(y[2]-tz)**2;
  p[c]=-d*inv;if(p[c]>mx)mx=p[c];
 }
 let sum=0;for(let c=0;c<q;c++){p[c]=Math.exp(p[c]-mx);sum+=p[c];}
 for(let c=0;c<q;c++)p[c]/=sum;
 return p;
}

// ---------- FFT-BP su GF(2^p): check = convoluzione XOR via WHT, var = prodotto puntuale ----------
// chProbs: Float64Array(N*q) distribuzione di canale per simbolo. Ritorna {symbols,iters,post} o null.
function nbDecode(chProbs,q,k,maxIter=60,seed=1,damping=0.0){
 const c=nbGetCode(q,k,seed),{gf,M,N,rowPtr,edges,varPtr,varEdges}=c;
 const mul=gf.mul,inv=gf.inv,E=edges.length;
 const msg=new Float64Array(E*q); // var->check
 const cmg=new Float64Array(E*q); // check->var
 const post=new Float64Array(N*q);
 const hard=new Uint8Array(N);
 const tmp=new Float64Array(q),acc=new Float64Array(q),w=new Float64Array(q);
 for(let v=0;v<N;v++){
  for(let f=varPtr[v];f<varPtr[v+1];f++){
   const e=varEdges[f];
   for(let a=0;a<q;a++)msg[e*q+a]=chProbs[v*q+a];
  }
 }
 const syndromeOk=()=>{
  for(let v=0;v<N;v++){
   let best=0;for(let a=1;a<q;a++)if(post[v*q+a]>post[v*q+best])best=a;
   hard[v]=best;
  }
  return nbSyndromeOk(c,hard);
 };
 for(let it=1;it<=maxIter;it++){
  // ---- check nodes: per ogni edge j, convoluzione XOR delle distribuzioni h_e·x_e (e≠j) ----
  for(let r=0;r<M;r++){
   const s=rowPtr[r],d=rowPtr[r+1]-s;
   // WHT delle distribuzioni permutate: q_e[y] = msg_e[inv(h_e)·y]
   const W=new Float64Array(d*q);
   for(let j=0;j<d;j++){
    const e=s+j,h=edges[e].h,ih=inv[h];
    for(let y=0;y<q;y++)tmp[y]=msg[e*q+mul[ih*q+y]];
    whtQ(tmp,q);
    for(let y=0;y<q;y++)W[j*q+y]=tmp[y];
   }
   for(let j=0;j<d;j++){
    acc.fill(1);
    for(let l=0;l<d;l++){
     if(l===j)continue;
     for(let y=0;y<q;y++)acc[y]*=W[l*q+y];
    }
    whtQ(acc,q,true); // IWHT → distribuzione della somma XOR
    let sum=0;
    const e=s+j,h=edges[e].h;
    for(let x=0;x<q;x++){w[x]=Math.max(0,acc[mul[h*q+x]]);sum+=w[x];}
    const sc=1/Math.max(1e-30,sum);
    for(let x=0;x<q;x++)cmg[e*q+x]=w[x]*sc;
   }
  }
  // ---- var nodes: extrinsic = canale × Π altri incoming ----
  for(let v=0;v<N;v++){
   const fs=varPtr[v],fe=varPtr[v+1],dv=fe-fs;
   for(let j=fs;j<fe;j++){
    const e=varEdges[j];
    for(let a=0;a<q;a++)tmp[a]=chProbs[v*q+a];
    for(let l=fs;l<fe;l++){
     if(l===j)continue;
     const f=varEdges[l];
     for(let a=0;a<q;a++)tmp[a]*=cmg[f*q+a];
    }
    let sum=0;for(let a=0;a<q;a++){if(tmp[a]<1e-30)tmp[a]=1e-30;sum+=tmp[a];}
    const sc=1/sum;
    if(damping>0)for(let a=0;a<q;a++)msg[e*q+a]=(1-damping)*tmp[a]*sc+damping*msg[e*q+a];
    else for(let a=0;a<q;a++)msg[e*q+a]=tmp[a]*sc;
   }
   for(let a=0;a<q;a++)tmp[a]=chProbs[v*q+a];
   for(let l=fs;l<fe;l++){const f=varEdges[l];for(let a=0;a<q;a++)tmp[a]*=cmg[f*q+a];}
   let sum=0;for(let a=0;a<q;a++)sum+=tmp[a];
   const sc=1/Math.max(1e-30,sum);
   for(let a=0;a<q;a++)post[v*q+a]=tmp[a]*sc;
  }
  if(syndromeOk())return {symbols:hard.slice(0,k),iters:it,post};
 }
 return null;
}
