// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph-R — redesign della modulazione/pilot/calibrazione, MISURATO nel canale ottico reale
// (render RGB della palette + rumore/blur/moiré/ombra), non BPSK idealizzato. Opzionale: la catena
// di produzione resta intatta. Tre esperimenti testa-a-testa:
//   A) Leech(24,12) Construction-A vs C8 cubo pieno — BER a pari Eb/N0 nel canale ottico.
//   B) Pilot Costas (Welch p=47) vs fillotassi aurea — errore di stima del canale sotto moiré.
//   C) Calibrazione di fase monogenica Riesz vs intensità grezza — BER sotto ombra diagonale.
const RD_AMP=92.5, RD_MID=127.5; // ampiezza cube-corner in unità RGB (0..255)
function rdRng(s){let x=s>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
function rdGauss(r){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
// render di una riga di moduli (colori RGB) a scala s → RGBA
function rdRender(colors,s){const n=colors.length,W=n*s,H=s,rgba=new Uint8ClampedArray(W*H*4);
 for(let i=0;i<n;i++){const c=colors[i];for(let dy=0;dy<s;dy++)for(let dx=0;dx<s;dx++){const o=(dy*W+i*s+dx)*4;rgba[o]=c[0];rgba[o+1]=c[1];rgba[o+2]=c[2];rgba[o+3]=255;}}
 return {rgba,W,H};}
function rdNoise(rgba,W,H,sigma,r){const out=new Uint8ClampedArray(rgba.length);for(let i=0;i<W*H;i++){const o=i*4;out[o]=rgba[o]+rdGauss(r)*sigma;out[o+1]=rgba[o+1]+rdGauss(r)*sigma;out[o+2]=rgba[o+2]+rdGauss(r)*sigma;out[o+3]=255;}return out;}
function rdBlur(rgba,W,H,sig){if(sig<0.3)return rgba;const rad=Math.ceil(sig*3),k=[];let ks=0;for(let i=-rad;i<=rad;i++){const v=Math.exp(-i*i/(2*sig*sig));k.push(v);ks+=v;}for(let i=0;i<k.length;i++)k[i]/=ks;
 const tmp=new Float32Array(W*H*3),out=new Uint8ClampedArray(W*H*4);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let r=0,g=0,b=0;for(let i=-rad;i<=rad;i++){const xx=Math.min(W-1,Math.max(0,x+i)),o=(y*W+xx)*4,w=k[i+rad];r+=rgba[o]*w;g+=rgba[o+1]*w;b+=rgba[o+2]*w;}const d=(y*W+x)*3;tmp[d]=r;tmp[d+1]=g;tmp[d+2]=b;}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let r=0,g=0,b=0;for(let i=-rad;i<=rad;i++){const yy=Math.min(H-1,Math.max(0,y+i)),o=(yy*W+x)*3,w=k[i+rad];r+=tmp[o]*w;g+=tmp[o+1]*w;b+=tmp[o+2]*w;}const d=(y*W+x)*4;out[d]=r;out[d+1]=g;out[d+2]=b;out[d+3]=255;}
 return out;}
function rdSample(rgba,W,H,n,s){const out=[];for(let i=0;i<n;i++){const cx=i*s+(s>>1),cy=(s>>1),o=(cy*W+cx)*4;out.push([(rgba[o]-RD_MID)/RD_AMP,(rgba[o+1]-RD_MID)/RD_AMP,(rgba[o+2]-RD_MID)/RD_AMP]);}return out;}
function rdSignColor(sg){return [RD_MID+sg[0]*RD_AMP,RD_MID+sg[1]*RD_AMP,RD_MID+sg[2]*RD_AMP];}
function rdC8Color(c){const s=C8_SIGNS[c];return rdSignColor(s);}

// ===== A) Leech vs C8 nel canale ottico, a pari Eb/N0 =====
// C8: 3 bit/modulo, Eb=A². Leech: 12 bit/8 moduli, Eb=2A² → a pari Eb/N0 σ_L=√2·σ_C.
function rdLeechVsC8(db,N=600,blur=0){
 const r=rdRng(2026),lin=Math.pow(10,db/10),s=6;
 const sigC=RD_AMP/Math.sqrt(2*lin),sigL=RD_AMP/Math.sqrt(lin);
 let eC=0,tC=0,eL=0,tL=0;
 for(let n=0;n<N;n++){
  // C8: 8 moduli × 3 bit = 24 bit
  const bitsC=[];const colC=[];for(let m=0;m<8;m++){const c=Math.floor(r()*8);colC.push(rdC8Color(c));for(let b=0;b<3;b++)bitsC.push((c>>b)&1);}
  let R=rdRender(colC,s);let rgba=rdBlur(rdNoise(R.rgba,R.W,R.H,sigC,r),R.W,R.H,blur);
  const uC=rdSample(rgba,R.W,R.H,8,s),nvC=(sigC/RD_AMP)**2;
  for(let m=0;m<8;m++){const llr=c8Demap(uC[m],nvC);for(let b=0;b<3;b++){if((llr[b]<0?1:0)!==bitsC[m*3+b])eC++;tC++;}}
  // Leech: 12 bit → 24 segni → 8 moduli
  const b12=Math.floor(r()*4096),sg=leechEncode(b12),colL=[];for(let m=0;m<8;m++)colL.push(rdSignColor([sg[m*3],sg[m*3+1],sg[m*3+2]]));
  R=rdRender(colL,s);rgba=rdBlur(rdNoise(R.rgba,R.W,R.H,sigL,r),R.W,R.H,blur);
  const uL=rdSample(rgba,R.W,R.H,8,s),y24=[];for(let m=0;m<8;m++)for(let c=0;c<3;c++)y24.push(uL[m][c]);
  const dec=leechDemapHard(y24,(sigL/RD_AMP)**2);
  for(let b=0;b<12;b++){if(dec[b]!==((b12>>b)&1))eL++;tL++;}
 }
 return {db,c8:eC/tC,leech:eL/tL};
}

// ===== B) Pilot Costas vs fillotassi sotto moiré =====
// moiré: guadagno periodico moltiplicativo g(x,y)=1+m·sin(2πx/T)·sin(2πy/T). Stima gain globale per
// canale dai piloti (least squares); errore = |gain stimato − gain medio vero|. Costas = bassa coerenza.
function rdPilotPositions(mode,P=46,count=136){
 const pos=[],mid=(P-1)*0.5,phi=2*Math.PI/(PHI*PHI);
 if(mode==='costas'){
  const a=welchCostas(47,5); // 46 punti Costas
  // mappa i 46 punti Costas in una griglia 46×46 e replica con offset per raggiungere 136 piloti
  const base=[];for(let x=0;x<a.length;x++)base.push([x,a[x]]);
  for(let rep=0;pos.length<count;rep++){for(const [x,y] of base){if(pos.length>=count)break;const u=(x+rep*7)%P,v=(y+rep*11)%P;pos.push([u,v]);}}
 }else{
  for(let k=0;pos.length<count&&k<2000;k++){const rr=Math.sqrt((k+0.5)/count)*(P*0.56);const u=Math.round(mid+rr*Math.cos(k*phi)),v=Math.round(mid+rr*Math.sin(k*phi));if(u<1||u>P-2||v<1||v>P-2)continue;pos.push([u,v]);}
 }
 return pos.slice(0,count);
}
function rdCostasVsPhyllo(moire,N=40,T=7){
 const P=46,r=rdRng(77),res={costas:0,phyllo:0};
 for(const mode of ['costas','phyllo']){
  const pos=rdPilotPositions(mode,P);let errSum=0;
  for(let t=0;t<N;t++){
   const phase=r()*2*Math.PI; // fase moiré casuale
   // gain vero medio sul tile (campionamento fine)
   let gTrue=0,gn=0;for(let y=0;y<P;y+=2)for(let x=0;x<P;x+=2){gTrue+=1+moire*Math.sin(2*Math.PI*x/T+phase)*Math.sin(2*Math.PI*y/T+phase);gn++;}
   gTrue/=gn;
   // piloti: colore vero +1 (canale), osservato = gain(x,y) + rumore
   let sum=0;for(const [u,v] of pos){const g=1+moire*Math.sin(2*Math.PI*u/T+phase)*Math.sin(2*Math.PI*v/T+phase);sum+=g+rdGauss(r)*0.03;}
   const gEst=sum/pos.length;
   errSum+=Math.abs(gEst-gTrue);
  }
  res[mode]=errSum/N;
 }
 return {moire,costas:res.costas,phyllo:res.phyllo,improvement:res.phyllo/Math.max(1e-9,res.costas)};
}

// ===== C) Calibrazione d'illuminazione sotto ombra diagonale: 3 metodi a confronto =====
// ombra f(x,y)=1+a·(x+y)/(W+H). Tre stimatori del campo d'illuminazione f, poi si divide per f:
//   raw   = un solo gain globale (nessuna correzione spaziale);
//   box   = inviluppo box-blur della luminanza (scambia la texture del payload per ombra → biased);
//   pilot = flat-field dai PILOTI NOTI (luma attesa/osservata) interpolato IDW → immune alla texture.
// Onestà: questo NON è la trasformata di Riesz (quella è misurata a parte, rdRieszInvariance).
function rdCalibCompare(shade,N=200,blur=0.5){
 const P=16,s=5,r=rdRng(555);let eRaw=0,eBox=0,ePil=0,tot=0;
 // piloti noti: sottoinsieme sparso di moduli con colore vero noto
 const isPil=[];for(let gy=0;gy<P;gy++)for(let gx=0;gx<P;gx++)isPil.push(((gx*3+gy*5)%7)===0);
 for(let n=0;n<N;n++){
  const cols=[],bits=[];for(let m=0;m<P*P;m++){const c=Math.floor(r()*8);cols.push(rdC8Color(c));for(let b=0;b<3;b++)bits.push((c>>b)&1);}
  const W=P*s,H=P*s;let rgba=new Uint8ClampedArray(W*H*4);
  for(let gy=0;gy<P;gy++)for(let gx=0;gx<P;gx++){const c=cols[gy*P+gx];for(let dy=0;dy<s;dy++)for(let dx=0;dx<s;dx++){const o=((gy*s+dy)*W+gx*s+dx)*4;rgba[o]=c[0];rgba[o+1]=c[1];rgba[o+2]=c[2];rgba[o+3]=255;}}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const f=1-0.25*shade*(x+y)/(W+H);const o=(y*W+x)*4;rgba[o]*=f;rgba[o+1]*=f;rgba[o+2]*=f;}
  rgba=rdBlur(rdNoise(rgba,W,H,30,r),W,H,blur);
  const Y=new Float64Array(W*H);for(let i=0;i<W*H;i++)Y[i]=0.299*rgba[i*4]+0.587*rgba[i*4+1]+0.114*rgba[i*4+2];
  let mean=0;for(let i=0;i<W*H;i++)mean+=Y[i];mean/=(W*H);const gRaw=mean/RD_MID;
  const illum=rdBlurLuma(Y,W,H,W/4);let em=0;for(let i=0;i<W*H;i++)em+=illum[i];em/=(W*H);
  // piloti noti: modello yo = ye·f(x,y), f piano c0+c1·x+c2·y. LS pesato w=ye² (piloti chiari affidabili).
  const A=[[0,0,0],[0,0,0],[0,0,0]],b=[0,0,0];
  for(let gy=0;gy<P;gy++)for(let gx=0;gx<P;gx++){const m=gy*P+gx;if(!isPil[m])continue;const cx=gx*s+(s>>1),cy=gy*s+(s>>1);const yo=Y[cy*W+cx];const c=cols[m];const ye=0.299*c[0]+0.587*c[1]+0.114*c[2];if(ye<25||yo>248)continue;const w=ye,row=[1,cx/W,cy/H],ratio=yo/ye;
   for(let i=0;i<3;i++){b[i]+=w*ratio*row[i];for(let j=0;j<3;j++)A[i][j]+=w*row[i]*row[j];}}
  // solve 3×3 (Gauss-Jordan)
  const M=[A[0].concat(b[0]),A[1].concat(b[1]),A[2].concat(b[2])];
  for(let i=0;i<3;i++){let piv=i;for(let k=i+1;k<3;k++)if(Math.abs(M[k][i])>Math.abs(M[piv][i]))piv=k;[M[i],M[piv]]=[M[piv],M[i]];const d=M[i][i]||1e-9;for(let j=i;j<4;j++)M[i][j]/=d;for(let k=0;k<3;k++)if(k!==i){const f=M[k][i];for(let j=i;j<4;j++)M[k][j]-=f*M[i][j];}}
  const c0=M[0][3],c1=M[1][3],c2=M[2][3];
  const fPil=(cx,cy)=>Math.max(0.3,Math.min(3,c0+c1*cx/W+c2*cy/H));
  const nv=(30/RD_AMP)**2;
  for(let gy=0;gy<P;gy++)for(let gx=0;gx<P;gx++){const m=gy*P+gx;if(isPil[m])continue;const cx=gx*s+(s>>1),cy=gy*s+(s>>1),o=(cy*W+cx)*4;
   const samp=(g)=>[((rgba[o]/g)-RD_MID)/RD_AMP,((rgba[o+1]/g)-RD_MID)/RD_AMP,((rgba[o+2]/g)-RD_MID)/RD_AMP];
   const lr=c8Demap(samp(gRaw),nv),lb=c8Demap(samp(gRaw*(illum[cy*W+cx]/em)),nv),lp=c8Demap(samp(fPil(cx,cy)),nv);
   for(let b=0;b<3;b++){const t=bits[m*3+b];if((lr[b]<0?1:0)!==t)eRaw++;if((lb[b]<0?1:0)!==t)eBox++;if((lp[b]<0?1:0)!==t)ePil++;tot++;}
  }
 }
 return {shade,raw:eRaw/tot,box:eBox/tot,pilot:ePil/tot};
}
// blur gaussiano su luminanza Float32 (per inviluppo illuminazione)
function rdBlurLuma(Y,W,H,sig){const rad=Math.ceil(sig*2),k=[];let ks=0;for(let i=-rad;i<=rad;i++){const v=Math.exp(-i*i/(2*sig*sig));k.push(v);ks+=v;}for(let i=0;i<k.length;i++)k[i]/=ks;
 const tmp=new Float64Array(W*H),out=new Float64Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let a=0;for(let i=-rad;i<=rad;i++){const xx=Math.min(W-1,Math.max(0,x+i));a+=Y[y*W+xx]*k[i+rad];}tmp[y*W+x]=a;}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let a=0;for(let i=-rad;i<=rad;i++){const yy=Math.min(H-1,Math.max(0,y+i));a+=tmp[yy*W+x]*k[i+rad];}out[y*W+x]=a;}
 return out;}

// ===== Helper di ricerca (LAB-ONLY, non agganciati alla produzione) =====
// rdLocalCalib (box-blur d'illuminazione) e rdCostasFillCandidates sono strumenti di banco, NON
// default di produzione: il box-blur scambia la texture del payload per ombra e il fill Costas tiled
// perde la proprietà oltre 46 punti, senza guadagno E2E misurato. Principio "mai peggiore": la
// produzione usa la fillotassi consolidata + unmix affine globale + C4 numerico + BP-OSD.
const QLYPH_R_PROD={riesz:false,costas:false};
function rdBoxBlur(Y,N,rad){ // blur separabile a somma corrente O(N²)
 const tmp=new Float32Array(N*N),out=new Float32Array(N*N),win=2*rad+1;
 for(let y=0;y<N;y++){let acc=0;const row=y*N;for(let x=-rad;x<=rad;x++)acc+=Y[row+Math.min(N-1,Math.max(0,x))];
  for(let x=0;x<N;x++){tmp[row+x]=acc/win;const add=Math.min(N-1,x+rad+1),sub=Math.max(0,x-rad);acc+=Y[row+add]-Y[row+sub];}}
 for(let x=0;x<N;x++){let acc=0;for(let y=-rad;y<=rad;y++)acc+=tmp[Math.min(N-1,Math.max(0,y))*N+x];
  for(let y=0;y<N;y++){out[y*N+x]=acc/win;const add=Math.min(N-1,y+rad+1),sub=Math.max(0,y-rad);acc+=tmp[add*N+x]-tmp[sub*N+x];}}
 return out;
}
function rdLocalCalib(planes,sampled){
 if(!QLYPH_R_PROD.riesz||!sampled||!sampled.buf)return planes;
 const N=sampled.N,buf=sampled.buf,M=N*N;
 const Y=new Float32Array(M);let mean=0;
 for(let i=0;i<M;i++){const y=0.299*buf[i*3]+0.587*buf[i*3+1]+0.114*buf[i*3+2];Y[i]=y;mean+=y;}
 mean/=M;if(mean<8)return planes;
 const rad=Math.max(3,Math.round(N/4));const env=rdBoxBlur(Y,N,rad);
 let em=0,emn=1e9,emx=0;for(let i=0;i<M;i++){em+=env[i];if(env[i]<emn)emn=env[i];if(env[i]>emx)emx=env[i];}
 em/=M;
 // gate: variazione dell'INVILUPPO (illuminazione), non dei dati. Uniforme → nessuno tocco.
 if((emx-emn)/Math.max(1,em)<0.30)return planes;
 const {uR,uG,uB}=planes;
 for(let i=0;i<M;i++){let g=em/Math.max(1,env[i]);g=Math.max(0.62,Math.min(1.6,g));uR[i]*=g;uG[i]*=g;uB[i]*=g;}
 planes.applied=true;
 return planes;
}
// Fill pilot Costas a bassa coerenza (sostituisce la fillotassi aurea nella parte 3c).
function rdCostasFillCandidates(P,count){
 const a=welchCostas(47,5),out=[];
 for(let rep=0;out.length<count*3&&rep<8;rep++)for(let i=0;i<a.length;i++){
  const u=2+((a[i]+rep*5)%(P-4)),v=2+((i+rep*7)%(P-4));out.push([u,v]);
 }
 return out;
}
