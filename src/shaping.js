// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph-ULTRA2 #1 — Voronoi Constellation Shaping su E8 e Leech Λ24 (modulo-lattice, Forney).
// I reticoli eccezionali non come codice a rate 1/2 (lattice.js, guadagno di codifica) ma come
// SHAPING a rate INVARIATA: i simboli vengono ridotti modulo il reticolo dentro la cella di Voronoi,
// che a parità di volume ha momento secondo normalizzato G minore del cubo:
//   G(cubo)=1/12=0.08333 · G(E8)=0.071682 → +0.654 dB · G(Λ24)=0.065771 → +1.029 dB
// (il limite ultimo 1.53 dB = sfera ∞-dimensionale, congettura Conway–Sloane dimostrata da Viazovska
// in dim 8/24 per l'impaccamento; qui si raccoglie la parte di shaping, NON tutto 1.53 dB).
// Equivalentemente a shell mapping multi-livello (Forney–Wei), ma con costo O(d) invece di tabelle
// enumerative: x = u − Q_Λ(u), ricevitore û = y − Q_Λ(y), u = riduzione HNF canonica del coset.
// Encoder e decoder usano LO STESSO quantizzatore deterministico → correttezza esatta a rumore 0.
// Canale: quasi-continuo multilivello (Qlyph Stream OLED→camera, 4-6 livelli/canale). Su stampa
// termica B&W a 2 livelli non c'è nulla da modellare: onestamente NON applicabile.
//
// E8 = D8 ∪ (D8+(½)^8), quantizzatore ML esatto di Conway–Sloane in O(8).
// Λ24 nella forma intera SPLAG: a∈Z^24 con (i) a_i≡m mod 2, (ii) {i: a_i≡m+2 mod 4}∈Golay,
// (iii) Σa≡4m mod 8; scaled by √8 è il Leech unimodulare (min norm² 4 → 32 in scala intera).

// ---------- quantizzatore D8 (vettori interi a somma pari) ----------
function _d8Quant(y,off,out){
 let sum=0,worst=0,worstErr=-1;
 for(let i=0;i<8;i++){
  const v=y[i]-off,z=Math.round(v);
  out[i]=z;sum+=z;
  const e=Math.abs(v-z);
  if(e>worstErr){worstErr=e;worst=i;}
 }
 if(((sum%2)+2)%2){ // somma dispari: ribalta la coordinata col rounding più costoso da invertire
  const v=y[worst]-off;
  out[worst]+= (v-out[worst]>=0)?1:-1;
 }
 if(off)for(let i=0;i<8;i++)out[i]+=off;
 return out;
}
const _e8A=new Float64Array(8),_e8B=new Float64Array(8),_e8T=new Float64Array(8);
// Quantizzatore ML esatto di E8: minimo tra D8 e D8+½. out: Float64Array(8). Ritorna dist².
function e8Quantize(y,out){
 _d8Quant(y,0,_e8A);
 _d8Quant(y,0.5,_e8B);
 let dA=0,dB=0;
 for(let i=0;i<8;i++){const a=y[i]-_e8A[i],b=y[i]-_e8B[i];dA+=a*a;dB+=b*b;}
 const src=dA<=dB?_e8A:_e8B,d=Math.min(dA,dB);
 if(out)for(let i=0;i<8;i++)out[i]=src[i];
 else for(let i=0;i<8;i++)_e8T[i]=src[i];
 return d;
}
function e8QuantizeOut(y){e8Quantize(y,_e8T);return _e8T;}

// ---------- quantizzatore Leech intero (bounded-distance, deterministico) ----------
// Per m∈{0,1}: arrotonda alla parità m, decodifica Golay sul COSET del pattern mod-4 (S_z Δ c∈Golay),
// applica flip ±2 verso y, corregge la somma mod 8 con un singolo ±4 sulla coordinata più economica.
// Non è ML esatto (il decoder ML completo di Λ24 è Vardy–Be'ery ~3500 op); è deterministico e
// sufficiente per il modulo-shaping (entrambi i lati usano lo stesso Q). NSM misurata nel bench.
const _lchZ=new Float64Array(24),_lchR=new Float64Array(24),_lchA=new Float64Array(24),
      _lchBest=new Float64Array(24),_lchLLR=new Float64Array(24);
function leechQuantizeInt(y,out){
 let bestD=Infinity;
 for(let m=0;m<2;m++){
  let sum=0;
  for(let i=0;i<24;i++){
   const z=2*Math.round((y[i]-m)/2)+m;
   _lchZ[i]=z;_lchR[i]=y[i]-z;
  }
  // w_i = costo del flip ±2 (4−4|r|), segno negativo se i è già nel pattern mod-4 S_z:
  // minimizzare Σ_{i∈c} w_i su c∈Golay porta S_zΔc nel Golay (codice lineare).
  for(let i=0;i<24;i++){
   const sz=(((_lchZ[i]-m)/2)&1)===1; // z_i ≡ m+2 mod 4 ?
   const cost=4-4*Math.abs(_lchR[i]);
   // golayDecodeSoft: llr[k] ↔ bit (23-k) del codeword (vedi leechDemapHard)
   _lchLLR[23-i]=sz?-cost:cost;
  }
  const g=golayDecodeSoft(_lchLLR),cw=GOLAY_CW[g.val];
  for(let i=0;i<24;i++){
   const sz=(((_lchZ[i]-m)/2)&1);
   const f=sz^((cw>>>i)&1);
   const dir=_lchR[i]>=0?1:-1;
   _lchA[i]=_lchZ[i]+2*dir*f;
   sum+=_lchA[i];
  }
  // (iii) Σa ≡ 4m mod 8: i pesi Golay sono ≡0 mod 4 → residuo ∈{0,4}; aggiusta con un ±4.
  const rem=((sum-4*m)%8+8)%8;
  if(rem){
   let bi=0,bAbs=-1;
   for(let i=0;i<24;i++){const e=Math.abs(y[i]-_lchA[i]);if(e>bAbs){bAbs=e;bi=i;}}
   _lchA[bi]+= (y[bi]-_lchA[bi]>=0)?4:-4;
  }
  let d=0;for(let i=0;i<24;i++){const e=y[i]-_lchA[i];d+=e*e;}
  if(d<bestD){bestD=d;for(let i=0;i<24;i++)_lchBest[i]=_lchA[i];}
 }
 if(out)for(let i=0;i<24;i++)out[i]=_lchBest[i];
 return bestD;
}
function leechQuantizeOut(y){leechQuantizeInt(y,_lchBest);return _lchBest;}
// Test di appartenenza a Λ' (condizioni SPLAG): usato nei bench per certificare il quantizzatore.
function leechMember(a){
 const m=((a[0]%2)+2)%2;let sum=0,sMask=0;
 for(let i=0;i<24;i++){
  if((((a[i]%2)+2)%2)!==m)return false;
  sum+=a[i];
  if((((a[i]-m)%4)+4)%4===2)sMask|=(1<<i);
 }
 if(((sum-4*m)%8+8)%8)return false;
 // Golay autoduale: c∈G24 ⟺ c·g=0 per ogni riga generatrice
 for(let i=0;i<12;i++){
  const row=GOLAY_CW[1<<i];let p=0,x=sMask&row;
  while(x){p^=1;x&=x-1;}
  if(p)return false;
 }
 return true;
}

// ---------- HNF intera (triangolare inferiore) per etichettatura canonica dei coset ----------
function _xgcd(a,b){
 let old_r=a,r=b,old_s=1,s=0;
 while(r!==0){const q=Math.floor(old_r/r);[old_r,r]=[r,old_r-q*r];[old_s,s]=[s,old_s-q*s];}
 if(old_r<0){old_r=-old_r;old_s=-old_s;}
 return [old_r,old_s,(old_r-old_s*a)/b];
}
// gens: righe generatrici (array di n interi). Ritorna H[n][n] triangolare inferiore, H[i][i]>0.
function hnfLower(gens,n){
 let pool=gens.map(r=>Array.from(r));
 const H=new Array(n);
 for(let col=n-1;col>=0;col--){
  for(;;){
   const nz=[];for(let r=0;r<pool.length;r++)if(pool[r][col]!==0)nz.push(r);
   if(nz.length<=1)break;
   const a=pool[nz[0]],b=pool[nz[1]];
   const [g,p,q]=_xgcd(a[col],b[col]);
   const na=new Array(n).fill(0),nb=new Array(n).fill(0);
   const ka=a[col]/g,kb=b[col]/g;
   for(let j=0;j<=col;j++){na[j]=p*a[j]+q*b[j];nb[j]=kb*a[j]-ka*b[j];}
   pool[nz[0]]=na;pool[nz[1]]=nb;
  }
  let piv=-1;for(let r=0;r<pool.length;r++)if(pool[r][col]!==0){piv=r;break;}
  if(piv<0)return null; // rango difettoso
  let h=pool[piv];
  if(h[col]<0)h=h.map(v=>-v);
  H[col]=h;
  pool.splice(piv,1);
  for(const r of pool){
   if(r[col]===0)continue;
   const q=Math.floor(r[col]/h[col]);
   for(let j=0;j<=col;j++)r[j]-=q*h[j];
  }
 }
 return H;
}
// Riduzione canonica: v (interi) → unico rappresentante nel box Π[0,H[i][i]) del coset v+Λ.
function hnfReduce(v,H,n,out){
 const x=out||new Float64Array(n);
 for(let i=0;i<n;i++)x[i]=v[i];
 for(let i=n-1;i>=0;i--){
  const d=H[i][i],q=Math.floor(x[i]/d);
  if(q)for(let j=0;j<=i;j++)x[j]-=q*H[i][j];
 }
 return x;
}

// ---------- generatori e HNF dei reticoli in scala intera ----------
// 2E8 ⊂ Z8 (det 2^8): D8 doppiata + glue (1^8).
function e8Generators(){
 const g=[];
 for(let i=0;i<7;i++){const r=new Array(8).fill(0);r[i]=2;r[i+1]=-2;g.push(r);}
 const r6=new Array(8).fill(0);r6[6]=2;r6[7]=2;g.push(r6);
 g.push(new Array(8).fill(1));
 return g;
}
// Λ' ⊂ Z24 (det 2^36): (1^24), 8e0, 4e0+4ei, 2·(righe generatrici Golay).
function leechGenerators(){
 const g=[(()=>{const r=new Array(24).fill(1);r[0]=-3;return r;})()]; // glue m=1: Σ=20≡4 mod 8 ✓
 const e0=new Array(24).fill(0);e0[0]=8;g.push(e0);
 for(let i=1;i<24;i++){const r=new Array(24).fill(0);r[0]=4;r[i]=4;g.push(r);}
 for(let i=0;i<12;i++){
  const cw=GOLAY_CW[1<<i],r=new Array(24).fill(0);
  for(let j=0;j<24;j++)if((cw>>>j)&1)r[j]=2;
  g.push(r);
 }
 return g;
}
const SHAPE_E8_HNF=hnfLower(e8Generators(),8);
const SHAPE_LEECH_HNF=hnfLower(leechGenerators(),24);
function _hnfDiag(H,n){const d=new Array(n);for(let i=0;i<n;i++)d[i]=H[i][i];return d;}
const E8_DIAG=_hnfDiag(SHAPE_E8_HNF,8),LEECH_DIAG=_hnfDiag(SHAPE_LEECH_HNF,24);
// rate base: E8 8 bit/8 dim (1 b/dim), Λ24 36 bit/24 dim (1.5 b/dim); +j → +1 b/dim.
const E8_BITS=8,LEECH_BITS=36;
// HNF scalate cache (Λ_s = 2^j·Λ_base ⊂ Z^d, diag = 2^j·d_i).
const _hnfCache=new Map();
function _hnfScaled(H,j){
 const key=H===SHAPE_E8_HNF?'e'+j:'l'+j;
 let Hj=_hnfCache.get(key);
 if(!Hj){const s=1<<j;Hj=H.map(r=>r.map(v=>v*s));_hnfCache.set(key,Hj);}
 return Hj;
}

// Mixed-radix esatto (BigInt): N ∈ [0, Π radix) ↔ coordinate nel box HNF. I diag HNF non sono
// necessariamente potenze di 2 → decomposizione generale, nessun bit perso, nessun rate loss.
function _bitsToBox(bits,bitOff,diag,scale,n){
 let N=0n;
 const total=_boxBits(diag,scale,n);
 for(let b=total-1;b>=0;b--)N=(N<<1n)|BigInt(bits[bitOff+b]&1);
 const u=new Float64Array(n);
 for(let i=0;i<n;i++){
  const r=BigInt(diag[i]*scale);
  u[i]=Number(N%r);N/=r;
 }
 return u;
}
function _boxToBits(u,diag,scale,n,out,bitOff){
 let N=0n,mul=1n;
 for(let i=0;i<n;i++){
  const r=BigInt(diag[i]*scale);
  N+=BigInt(Math.round(u[i]))*mul;mul*=r;
 }
 const total=_boxBits(diag,scale,n);
 for(let b=0;b<total;b++){out[bitOff+b]=Number(N&1n);N>>=1n;}
 return out;
}
function _boxBits(diag,scale,n){
 let t=0;for(let i=0;i<n;i++)t+=Math.log2(diag[i]*scale);
 return Math.round(t);
}

// ---------- shaping E8: rate ρ=1+j bit/dim, d_min=1 (griglia intera) ----------
// bits: Uint8Array di 0/1, lunghezza 8*(1+j). Ritorna Float64Array(8) nella cella di Voronoi di 2^{j+1}E8.
function shapeE8(bits,j=1){
 const scale=1<<j,n=8;
 const u=_bitsToBox(bits,0,E8_DIAG,scale,n);
 const q=new Float64Array(8),ys=new Float64Array(8),x=new Float64Array(8);
 const s=2*scale; // reticolo 2^{j+1}E8
 for(let i=0;i<8;i++)ys[i]=u[i]/s;
 e8Quantize(ys,q);
 for(let i=0;i<8;i++)x[i]=u[i]-s*q[i];
 return x;
}
// Decodifica modulo-E8: y osservato → bit (round + riduzione HNF canonica).
function unshapeE8(y,j=1,out){
 const scale=1<<j,n=8,s=2*scale;
 const q=new Float64Array(8),ys=new Float64Array(8),u=new Float64Array(8);
 for(let i=0;i<8;i++)ys[i]=y[i]/s;
 e8Quantize(ys,q);
 for(let i=0;i<8;i++)u[i]=Math.round(y[i]-s*q[i]);
 hnfReduce(u,_hnfScaled(SHAPE_E8_HNF,j),n,u);
 const bits=out||new Uint8Array(8*(1+j));
 return _boxToBits(u,E8_DIAG,scale,n,bits,0);
}
// ---------- shaping Λ24: rate ρ=1.5+j bit/dim ----------
function shapeLeech(bits,j=0){
 const scale=1<<j,n=24;
 const u=_bitsToBox(bits,0,LEECH_DIAG,scale,n);
 const q=new Float64Array(24),ys=new Float64Array(24),x=new Float64Array(24);
 for(let i=0;i<24;i++)ys[i]=u[i]/scale;
 leechQuantizeInt(ys,q);
 for(let i=0;i<24;i++)x[i]=u[i]-scale*q[i];
 return x;
}
function unshapeLeech(y,j=0,out){
 const scale=1<<j,n=24;
 const q=new Float64Array(24),ys=new Float64Array(24),u=new Float64Array(24);
 for(let i=0;i<24;i++)ys[i]=y[i]/scale;
 leechQuantizeInt(ys,q);
 for(let i=0;i<24;i++)u[i]=Math.round(y[i]-scale*q[i]);
 hnfReduce(u,_hnfScaled(SHAPE_LEECH_HNF,j),n,u);
 const bits=out||new Uint8Array(36+24*j);
 return _boxToBits(u,LEECH_DIAG,scale,n,bits,0);
}
