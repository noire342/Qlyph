// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Array di Costas (Welch) su p=47: pattern di pilot 46×46 a prova di moiré/aliasing.
// Un array di Costas è una permutazione tale che tutti i vettori spostamento (Δx,Δy) tra coppie
// di punti sono DISTINTI → autocorrelazione 2D periodica con sidelobe ≤ 1 (thumbtack ideale).
// Applicato ai pilot dei tile: nessuna ambiguità di posizione sotto aliasing/moiré di stampa.
// Coincidenza strutturale: p−1 = 46 = TILE_PITCH del nostro reticolo → il pattern calza esatto.
const COSTAS_P=47, COSTAS_G=5;
function powMod(b,e,m){let r=1;b%=m;while(e>0){if(e&1)r=r*b%m;b=b*b%m;e>>=1;}return r;}
function isPrimitiveRoot(g,p){ // ord(g)=p-1 ⇔ g^((p-1)/q)≠1 per ogni fattore primo q di p-1
 const n=p-1;let x=n;const fs=[];for(let q=2;q*q<=x;q++){if(x%q===0){fs.push(q);while(x%q===0)x/=q;}}if(x>1)fs.push(x);
 for(const q of fs)if(powMod(g,n/q,p)===1)return false;return powMod(g,n,p)===1;
}
function welchCostas(p=COSTAS_P,g=COSTAS_G){ // A[x]=(g^x mod p)−1, x=0..p-2 → permutazione di 0..p-2
 const n=p-1,a=new Uint8Array(n);let v=1;
 for(let x=0;x<n;x++){a[x]=v-1;v=v*g%p;}
 return a;
}
function costasVerify(a){ // tutti gli spostamenti distinti? sidelobe massimo?
 const n=a.length,seen=new Set();let dup=0,total=0;
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const key=(j-i)*2*n+(a[j]-a[i]+n);total++;if(seen.has(key))dup++;else seen.add(key);}
 return {n,distinct:seen.size,total,duplicates:dup,isCostas:dup===0};
}
// Autocorrelazione 2D APERIODICA della matrice di permutazione (funzione di ambiguità thumbtack).
// Sidelobe = massimo fuori picco (0,0). Per un array di Costas è ≤ 1 → nessuna ambiguità di posizione.
function costasAutocorrSidelobe(a){
 const n=a.length;let maxSide=0;
 for(let dx=-(n-1);dx<n;dx++)for(let dy=-(n-1);dy<n;dy++){
  if(dx===0&&dy===0)continue;
  let c=0;for(let x=0;x<n;x++){const x2=x+dx;if(x2<0||x2>=n)continue;if(a[x2]-a[x]===dy)c++;}
  if(c>maxSide)maxSide=c;
 }
 return maxSide; // picco principale = n (dx=dy=0)
}
// Griglia pilot 46×46 (1 sui punti Costas) — pattern a bassa coerenza per la stima di canale/posizione.
function costasGrid(a=welchCostas()){const n=a.length,g=[];for(let y=0;y<n;y++){const row=new Uint8Array(n);for(let x=0;x<n;x++)row[x]=a[x]===y?1:0;g.push(row);}return g;}
const COSTAS_ARRAY=welchCostas();
const COSTAS_INFO={p:COSTAS_P,g:COSTAS_G,primitive:isPrimitiveRoot(COSTAS_G,COSTAS_P),size:COSTAS_ARRAY.length,tilePitch:TILE_PITCH,verify:costasVerify(COSTAS_ARRAY),sidelobe:costasAutocorrSidelobe(COSTAS_ARRAY)};
