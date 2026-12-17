// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph-ULTRA2 #6a — core C99/SIMD (wasm32) per i kernel caldi del decoder.
// Kernel: eliminazione gaussiana F2 (OSD O(N³)), Walsh-Hadamard (holo/NB), GF(256), popcount.
// Compilare: clang --target=wasm32 -msimd128 -O3 -nostdlib -Wl,--no-entry -Wl,--export-dynamic
#include <stdint.h>
#include <stddef.h>
#include <wasm_simd128.h>

// ---- popcount / bit ops ----
__attribute__((export_name("popcount32")))
uint32_t popcount32(uint32_t x){
 x=x-((x>>1)&0x55555555u);
 x=(x&0x33333333u)+((x>>2)&0x33333333u);
 x=(x+(x>>4))&0x0F0F0F0Fu;
 return (x*0x01010101u)>>24;
}
__attribute__((export_name("gf2_get")))
uint32_t gf2_get(const uint32_t* A,int i){return (A[i>>5]>>(i&31))&1u;}

// ---- XOR di righe: a ^= b su NW word (SIMD v128) ----
static inline void row_xor(uint32_t* a,const uint32_t* b,int NW){
 int w=0;
 for(;w+4<=NW;w+=4){
  v128_t va=wasm_v128_load(a+w),vb=wasm_v128_load(b+w);
  wasm_v128_store(a+w,wasm_v128_xor(va,vb));
 }
 for(;w<NW;w++)a[w]^=b[w];
}

// ---- Eliminazione gaussiana F2 → RREF sulle prime M colonne (core OSD systematic) ----
// A: M righe × NW word (N bit). pivotCol[j] = colonna pivot per la riga j (o -1).
// Ritorna il rango. In-place. Usa XOR v128 per le righe.
__attribute__((export_name("gf2_rref")))
int gf2_rref(uint32_t* A,int M,int NW,int N,int* pivotCol){
 int rank=0;
 for(int col=0;col<N&&rank<M;col++){
  int w=col>>5,bit=col&31;uint32_t mask=1u<<bit;
  int piv=-1;
  for(int r=rank;r<M;r++)if(A[r*NW+w]&mask){piv=r;break;}
  if(piv<0){if(pivotCol)pivotCol[col]=-1;continue;}
  if(piv!=rank){
   for(int k=0;k<NW;k++){uint32_t t=A[rank*NW+k];A[rank*NW+k]=A[piv*NW+k];A[piv*NW+k]=t;}
  }
  uint32_t* pr=A+rank*NW;
  for(int r=0;r<M;r++){
   if(r==rank)continue;
   if(A[r*NW+w]&mask)row_xor(A+r*NW,pr,NW);
  }
  if(pivotCol)pivotCol[col]=rank;
  rank++;
 }
 return rank;
}

// ---- Walsh-Hadamard normalizzato 1/sqrt(n) (holo spreading, NB WHT-BP) ----
__attribute__((export_name("wht_f64")))
void wht_f64(double* a,int n){
 for(int len=1;len<n;len<<=1){
  for(int i=0;i<n;i+=len<<1){
   for(int j=0;j<len;j++){
    double u=a[i+j],v=a[i+j+len];
    a[i+j]=u+v;a[i+j+len]=u-v;
   }
  }
 }
 // normalizzazione (sqrt via Newton, niente libm)
 double s=(double)n,x=1.0;
 for(int it=0;it<20;it++)x=0.5*(x+s/x); // x=sqrt(n)
 double inv=1.0/x;
 for(int i=0;i<n;i++)a[i]*=inv;
}

// ---- GF(256) con polinomio 0x11D (fountain/rANS/Cauchy) ----
static uint8_t gf_exp[512];static uint8_t gf_log[256];
__attribute__((export_name("gf256_init")))
void gf256_init(void){
 uint32_t x=1;
 for(int i=0;i<255;i++){gf_exp[i]=(uint8_t)x;gf_log[x]=i;x<<=1;if(x&0x100)x^=0x11D;}
 for(int i=255;i<512;i++)gf_exp[i]=gf_exp[i-255];
 gf_log[0]=0;
}
__attribute__((export_name("gf256_mul")))
uint32_t gf256_mul(uint32_t a,uint32_t b){
 if(a==0||b==0)return 0;
 return gf_exp[gf_log[a]+gf_log[b]];
}
// prodotto di Cauchy 1/(x_i ^ y_j) in GF(256) — simboli fountain
__attribute__((export_name("gf256_inv")))
uint32_t gf256_inv(uint32_t a){
 if(a==0)return 0;
 return gf_exp[255-gf_log[a]];
}

// ---- min-sum normalizzato: un passo di check-node (BP-LDPC kernel) ----
// out[i] = alpha * (prod segni) * min(|in|) escludendo i, su grado d.
__attribute__((export_name("minsum_check")))
void minsum_check(const float* in,float* out,int d,float alpha){
 float min1=1e30f,min2=1e30f;int sign=1,imin=0;
 for(int i=0;i<d;i++){
  float v=in[i];if(v<0)sign=-sign;
  float a=v<0?-v:v;
  if(a<min1){min2=min1;min1=a;imin=i;}else if(a<min2)min2=a;
 }
 for(int i=0;i<d;i++){
  float v=in[i];int s=(v<0)?-sign:sign; // segno totale meno il proprio
  float m=(i==imin)?min2:min1;
  out[i]=alpha*s*m;
 }
}
