// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph-ULTRA2 #5 — Copy Detection Pattern (CDP) / Paper-PUF: anti-clonazione fisica 1:1.
// Qlyph-AUTH (0xE2 ECDSA) impedisce di FALSIFICARE un codice, ma non la fotocopia 1:1 di un
// adesivo autentico incollato su un falso. Il CDP chiude il gap con la fisica, non con un server:
// un pattern binario a massima entropia alla Nyquist della stampante; l'emittente scansiona la
// micro-texture stampata e firma H_phys dentro il payload 0xE2. La catena stampa→scan è un canale
// passa-basso: chi fotocopia perde l'entropia ad alta frequenza alla doppia conversione ADC→DAC
// (data processing inequality: I(copia; originale) < I(scan; originale)). Il verificatore offline
// rilegge la firma ECDSA e confronta la micro-texture: zero server richiesti.
// LIMITE ONESTO: la sicurezza dipende dalla catena reale stampante/scanner (dpi, dot gain, halftone).
// Il bench simula la catena e misura la separazione originale-vs-copia (d', EER): è una dimostrazione
// del principio, non una certificazione contro un falsario con attrezzatura da stampa offset.

const CDP_CFG={n:64,printSigma:0.55,scanSigma:0.45,printNoise:6,scanNoise:5,tau:0.55};

// Pattern binario iid Bernoulli(½): massima entropia a frequenza di Nyquist (ottimo per CDP).
function cdpPattern(seed,n=CDP_CFG.n){
 const out=new Uint8Array(n*n);
 let s=(seed*2654435761)>>>0||1;
 for(let i=0;i<n*n;i++){s^=s<<13;s^=s>>>17;s^=s<<5;out[i]=(s>>>16)&1;}
 return out;
}
// blur gaussiano separabile su griglia gray Float32Array(n*n)
function _cdpBlur(g,n,sigma){
 if(sigma<0.05)return g;
 const rad=Math.ceil(sigma*3),k=[];let ks=0;
 for(let i=-rad;i<=rad;i++){const v=Math.exp(-i*i/(2*sigma*sigma));k.push(v);ks+=v;}
 for(let i=0;i<k.length;i++)k[i]/=ks;
 const t=new Float32Array(n*n),o=new Float32Array(n*n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let acc=0;for(let i=-rad;i<=rad;i++){const xx=Math.min(n-1,Math.max(0,x+i));acc+=g[y*n+xx]*k[i+rad];}
  t[y*n+x]=acc;
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let acc=0;for(let i=-rad;i<=rad;i++){const yy=Math.min(n-1,Math.max(0,y+i));acc+=t[yy*n+x]*k[i+rad];}
  o[y*n+x]=acc;
 }
 return o;
}
function _cdpNoise(g,n,sigma,seed){
 let s=(seed*1013904223)>>>0||1;
 const rnd=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return ((s>>>0)/4294967296-0.5)*2;};
 const o=new Float32Array(n*n);
 for(let i=0;i<n*n;i++)o[i]=g[i]+(rnd()+rnd()+rnd())*0.7071*sigma;
 return o;
}
// Catena stampa→scan (originale) e stampa→scan→stampa→scan (copia 1:1).
// pattern → [print: dot-gain blur + rumore] → [scan: blur + rumore] → gray osservato.
function cdpPrintScanSim(pattern,n,seed=1,copy=false){
 let g=Float32Array.from(pattern,i=>i?255:0);
 g=_cdpBlur(g,n,CDP_CFG.printSigma);
 g=_cdpNoise(g,n,CDP_CFG.printNoise,seed*7+1);
 g=_cdpBlur(g,n,CDP_CFG.scanSigma);
 g=_cdpNoise(g,n,CDP_CFG.scanNoise,seed*13+2);
 if(copy){
  // il falsario ristampa lo scan (ADC→DAC: quantizza + ri-dot-gain) e riscansiona
  g=Float32Array.from(g,v=>Math.round(Math.min(255,Math.max(0,v))));
  g=_cdpBlur(g,n,CDP_CFG.printSigma);
  g=_cdpNoise(g,n,CDP_CFG.printNoise,seed*17+3);
  g=_cdpBlur(g,n,CDP_CFG.scanSigma);
  g=_cdpNoise(g,n,CDP_CFG.scanNoise,seed*19+4);
 }
 return g;
}
// Feature robuste: correlazione high-pass col pattern di riferimento + rapporto energia HF +
// fingerprint binario (segno del band-pass a blocchi 2×2) per il confronto enrolled.
function cdpFeatures(gray,n,seed){
 const ref=cdpPattern(seed,n);
 // high-pass: gray − blur(gray) (rimuove illuminazione/DC, tiene la micro-texture)
 const lp=_cdpBlur(gray,n,1.2);
 const hp=new Float32Array(n*n);
 let m=0;for(let i=0;i<n*n;i++){hp[i]=gray[i]-lp[i];m+=hp[i];}
 m/=n*n;
 let num=0,d1=0,d2=0,hfE=0,totE=0;
 for(let i=0;i<n*n;i++){
  const r=ref[i]?1:-1,h=hp[i]-m;
  num+=h*r;d1+=h*h;d2+=1;
  hfE+=h*h;
  const t=gray[i]-m;totE+=t*t;
 }
 const corr=num/Math.sqrt(d1*d2*n*n); // correlazione normalizzata ∈ [-1,1]
 // fingerprint: segno del band-pass mediato su blocchi 2×2 (robusto a rumore, sensibile a HF)
 const nb=n>>1,fp=new Uint8Array(nb*nb);
 for(let by=0;by<nb;by++)for(let bx=0;bx<nb;bx++){
  let acc=0;
  for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)acc+=hp[(by*2+dy)*n+(bx*2+dx)];
  fp[by*nb+bx]=acc>0?1:0;
 }
 return {corr,hfRatio:hfE/Math.max(1e-9,totE),fp};
}
// Enrollment: features dello scan dell'originale → record da firmare dentro 0xE2.
function cdpEnroll(scanGray,n,seed){
 const f=cdpFeatures(scanGray,n,seed);
 return {fp:f.fp,corr0:f.corr,hf0:f.hfRatio,n,seed};
}
// Verifica offline: score ∈ [0,1] dalla similarità del fingerprint + sanità del rapporto HF.
function cdpVerify(scanGray,n,seed,enrolled){
 const f=cdpFeatures(scanGray,n,seed);
 const nb=n>>1;let agree=0;
 for(let i=0;i<nb*nb;i++)agree+=f.fp[i]===enrolled.fp[i]?1:0;
 const sim=agree/(nb*nb); // ~1 originale, ~0.5 copia (HF persa → fingerprint casuale)
 const hfOk=f.hfRatio>0.35*enrolled.hf0; // la copia perde banda alta
 const score=0.8*sim+0.2*(hfOk?1:Math.max(0,f.hfRatio/Math.max(1e-9,enrolled.hf0)));
 return {score,sim,hfRatio:f.hfRatio,corr:f.corr,authentic:score>=CDP_CFG.tau};
}
