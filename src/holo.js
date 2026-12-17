// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph-ULTRA2 #4 — Frammento "Olografico": spreading ortogonale WHT + chirp su Qlyph Stream.
// Come un ologramma fisico: ogni sotto-regione rettangolare contiene una proiezione dell'INTERO
// messaggio (trasformata ortogonale densa = RIP-like alla compressive sensing). Più area fotografi,
// più la risoluzione di TUTTI i bit cresce uniformemente — degradazione graziosa invece del
// tutto-o-niente per tile. Trasformata: T = P·(H_2D/√M)·D con D chirp ±1 (Fresnel reale: segno di
// cos(πi²/M), o randomized-Hadamard xorshift) e P permutazione deterministica. T ortogonale →
// despread esatto a cattura completa; a cattura parziale f: û = u + interferenza (1−f)/f + rumore/f.
// LIMITE ONESTO: richiede modulazione multilivello fine (OLED→camera, quasi-continuo). Su carta
// stampata binaria/CMYK i simboli sono già al limite di quantizzazione: NON applicabile.
// LAB-ONLY: nuovo modo modem per Qlyph Stream, nessun cambio ai formati stampati esistenti.

// WHT 2D su matrice rows×cols (potenze di 2), normalizzata 1/√(rows·cols) → ortogonale.
function WHT2D(a,rows,cols,inverse=false){
 const wht=(v,n,off,stride)=>{
  for(let len=1;len<n;len<<=1){
   for(let i=0;i<n;i+=len<<1){
    for(let j=0;j<len;j++){
     const x=off+(i+j)*stride,y=off+(i+j+len)*stride;
     const u=a[x],v=a[y];a[x]=u+v;a[y]=u-v;
    }
   }
  }
 };
 for(let r=0;r<rows;r++)wht(a,cols,r*cols,1);
 for(let c=0;c<cols;c++)wht(a,rows,c,cols);
 const s=1/Math.sqrt(rows*cols);
 for(let i=0;i<a.length;i++)a[i]*=s;
 return a; // H/√M è involutoria: stessa funzione per inverse
}
// permutazione deterministica (golden stride + bit-reversal mix)
function holoPerm(M,seed=7){
 const p=new Int32Array(M);
 for(let i=0;i<M;i++)p[i]=i;
 let s=(seed*2654435761)>>>0||1;
 const rnd=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return s>>>0;};
 for(let i=M-1;i>0;i--){const j=rnd()%(i+1);const t=p[i];p[i]=p[j];p[j]=t;}
 return p;
}
function _holoChirp(M,mode,seed){
 const d=new Float64Array(M);
 if(mode==='fresnel'){
  for(let i=0;i<M;i++)d[i]=Math.cos(Math.PI*i*i/M)>=0?1:-1; // chirp quadratico reale (Fresnel)
 }else{
  let s=(seed*2246822519)>>>0||1;
  for(let i=0;i<M;i++){s^=s<<13;s^=s>>>17;s^=s<<5;d[i]=(s&1)?1:-1;}
 }
 return d;
}
// spread: u (Float64Array M) → v = P·H·D·u (ortogonale). M = rows·cols potenze di 2.
function holoSpread(u,rows,cols,opts={}){
 const M=rows*cols,mode=opts.mode||'fresnel',seed=opts.seed||7;
 const d=_holoChirp(M,mode,seed),p=holoPerm(M,seed);
 const a=new Float64Array(M);
 for(let i=0;i<M;i++)a[i]=u[i]*d[i];
 WHT2D(a,rows,cols);
 const v=new Float64Array(M);
 for(let i=0;i<M;i++)v[p[i]]=a[i];
 return v;
}
// despread completo (inversa esatta): u = D·H·P⁻¹·v
function holoDespread(v,rows,cols,opts={}){
 const M=rows*cols,mode=opts.mode||'fresnel',seed=opts.seed||7;
 const d=_holoChirp(M,mode,seed),p=holoPerm(M,seed);
 const a=new Float64Array(M);
 for(let i=0;i<M;i++)a[i]=v[p[i]]; // P⁻¹ esatto: spread fa v[p[i]]=a[i]
 WHT2D(a,rows,cols);
 const u=new Float64Array(M);
 for(let i=0;i<M;i++)u[i]=a[i]*d[i];
 return u;
}
// Cattura parziale: vals (Float64Array M, valori osservati), mask (Uint8Array M, 1=osservato).
// matched-filter despread scalato M/|S| → stima di TUTTI gli simboli + varianza efficace.
// Ritorna {u, effVar}: effVar = rumore canale/f + interferenza (1−f)/f·E[u²] (RIP-like).
function holoPartialLlrs(vals,mask,rows,cols,noiseVar,opts={}){
 const M=rows*cols;
 let nS=0,eU=0;
 for(let i=0;i<M;i++)if(mask[i]){nS++;eU+=vals[i]*vals[i];}
 const f=Math.max(1e-9,nS/M);
 const v=new Float64Array(M);
 for(let i=0;i<M;i++)v[i]=mask[i]?vals[i]:0;
 const u=holoDespread(v,rows,cols,opts);
 const scale=1/f;
 for(let i=0;i<M;i++)u[i]*=scale;
 // energia simbolo stimata dai valori osservati (E[u²] ≈ E[v²] per ortogonalità)
 const eu2=nS?eU/nS:1;
 const effVar=noiseVar/f+(1-f)/f*eu2;
 return {u,effVar,f};
}
