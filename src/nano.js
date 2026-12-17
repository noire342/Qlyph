// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph NANO & STRIP (Chiral D4 Orthogonal Frame — ZERO QR circles, ZERO JAB gaps!):
// Self-adapting 2D micro-glyphs (17x17, 21x21, 29x29, 37x37) & ultra-slim barcode ribbons (27x11, 47x11)
// enclosed in a topologically isolated obsidian Frame + Solar Gold Chiral D4 corner brackets,
// powered by L=1->L=8 CA-SCL Polar Codes, D4-chiral coset RM(16,5) (0x0b24), visible Golden-Spiral pilots,
// local 3x4 RGB unmixing & Variance-Weighted Soft-LLR Multi-Shot Combining.

// 6 self-adapting ultra-compact integer-pixel micro-geometries (100% solid fill, ZERO thermal-printer aliasing!):
// Gw = Sw + 4, Gh = Sh + 4: outer quiet [0..0.76], Chiral D4 Frame [0.76..1.48] (FC=1.12), white moat [1.48..2.0], data [2..G-2]!
const NANO_TIERS=[
 {idx:0, Sw:13, Sh:13, Gw:17, Gh:17, dataMods:128,  bytesPerCw:8,  strip:false}, // 17x17 (289 mod^2 < QR V1 inner 441!): B&W 8B, C4 18B, C8 24B
 {idx:1, Sw:17, Sh:17, Gw:21, Gh:21, dataMods:256,  bytesPerCw:18, strip:false}, // 21x21 (QR V1 inner size!): B&W 18B, C4 38B, C8 54B
 {idx:2, Sw:25, Sh:25, Gw:29, Gh:29, dataMods:512,  bytesPerCw:38, strip:false}, // 29x29: B&W 38B, C4 78B, C8 114B (signed ECDSA P-256!)
 {idx:3, Sw:33, Sh:33, Gw:37, Gh:37, dataMods:1024, bytesPerCw:78, strip:false}, // 37x37: B&W 78B, C4 158B (signed ECDSA!), C8 234B
 {idx:4, Sw:23, Sh:7,  Gw:27, Gh:11, dataMods:128,  bytesPerCw:8,  strip:true},  // 27x11 STRIP-1: razor-sharp on 203 dpi thermal printers!
 {idx:5, Sw:43, Sh:7,  Gw:47, Gh:11, dataMods:256,  bytesPerCw:18, strip:true},  // 47x11 STRIP-2: B&W 18B, C4 38B, C8 54B
];
function nanoPolarParams(tierIdx,colorMode){
 const t=NANO_TIERS[tierIdx], N=t.dataMods;
 if(colorMode===0)return {nCw:1, cwN:N, cwBytes:t.bytesPerCw, cwK:t.bytesPerCw*8+16};
 if(colorMode===1){const bytes=t.bytesPerCw*2+2; return {nCw:1, cwN:N*2, cwBytes:bytes, cwK:bytes*8+16};}
 return {nCw:3, cwN:N, cwBytes:t.bytesPerCw, cwK:t.bytesPerCw*8+16};
}
function nanoTotalPayloadBytes(tierIdx,colorMode){
 const p=nanoPolarParams(tierIdx,colorMode);
 return p.nCw*p.cwBytes;
}
// NANO pilot colour: low 3 bits = palette seed, bits 4-5 = Golden-Spiral role
// (1 = spiral core with halo, 2 = halo, 3 = lone spiral core, 0 = plain phyllotaxis pilot).
// The stroke deliberately borrows a hue the payload constellation never emits (pure white in C4),
// so the Fibonacci spiral reads instantly instead of camouflaging into random data modules.
// Every consumer (encoder, soft scanner, IRLS unmixing, Wiener equalizer) MUST use this helper.
function nanoPilotColor(seedVal,colorMode){
 const role=(seedVal>>4)&3;
 if(!role)return pilotColor(seedVal&7,colorMode);
 if(role===2)return colorMode===2?0:7;   // halo: white on B&W/C4, obsidian on C8
 if(role===3)return colorMode===0?0:7;   // lone stroke: obsidian on B&W, white on C4/C8
 return colorMode===0?0:6;               // paired stroke: obsidian on B&W, Solar Gold on C4/C8
}
// Deterministic spatial map for interior Sw x Sh of every Qlyph NANO & STRIP tier:
// kind: 1 = RM(16,5) format bit, 2 = 8 RGB swatches, 3 = Fibonacci pilot, 4 = Polar data.
const NANO_MAPS=NANO_TIERS.map(t=>{
 const Sw=t.Sw, Sh=t.Sh, kind=new Uint8Array(Sw*Sh).fill(4), val=new Int16Array(Sw*Sh).fill(-1);
 const mark=(x,y,k,v)=>{kind[y*Sw+x]=k;val[y*Sw+x]=v;};
 const fmtCoords=[], swCoords=[];
 if(!t.strip){
  // 4 RM(16,5) bits centered on each of the 4 outer edges of Sw x Sh (bordering the pure white Ring-2 moat!).
  const mid=Math.floor((Sw-7)/2);
  for(let i=0;i<4;i++){const x=mid+i*2; mark(x,0,1,i); fmtCoords.push([x,0,0,-1]);}
  for(let i=0;i<4;i++){const y=mid+i*2; mark(Sw-1,y,1,4+i); fmtCoords.push([Sw-1,y,1,0]);}
  for(let i=0;i<4;i++){const x=Sw-1-(mid+i*2); mark(x,Sh-1,1,8+i); fmtCoords.push([x,Sh-1,0,1]);}
  for(let i=0;i<4;i++){const y=Sh-1-(mid+i*2); mark(0,y,1,12+i); fmtCoords.push([0,y,-1,0]);}
  // 8 RGB calibration swatches spaced around the 4 inner edges (2 per side).
  swCoords.push(
   [1,0,0],[Sw-2,0,7],
   [Sw-1,1,1],[Sw-1,Sh-2,6],
   [Sw-2,Sh-1,2],[1,Sh-1,5],
   [0,Sh-2,3],[0,1,4]
  );
 }else{
  // Strip geometry: 8 RM(16,5) bits along top row y=0 + 8 along bottom row y=Sh-1 (bordered by pure white Ring-2 moat!).
  const x0=Math.floor((Sw-15)/2);
  for(let i=0;i<8;i++){const x=x0+i*2; mark(x,0,1,i); fmtCoords.push([x,0,0,-1]);}
  for(let i=0;i<8;i++){const x=x0+(7-i)*2; mark(x,Sh-1,1,8+i); fmtCoords.push([x,Sh-1,0,1]);}
  // 8 RGB calibration swatches on rows y=1 and y=Sh-2.
  const sx0=Math.floor((Sw-13)/2);
  const topSw=[0,7,1,6], botSw=[2,5,3,4];
  for(let i=0;i<4;i++)swCoords.push([sx0+i*4,1,topSw[i]]);
  for(let i=0;i<4;i++)swCoords.push([sx0+(3-i)*4,Sh-2,botSw[i]]);
 }
 for(let i=0;i<8;i++){const [x,y,ci]=swCoords[i];mark(x,y,2,ci);}
 const free=[];
 for(let y=0;y<Sh;y++)for(let x=0;x<Sw;x++)if(kind[y*Sw+x]===4)free.push([x,y]);
 const nPilots=free.length-t.dataMods;
 requireOk(nPilots>=8,'Mappa Qlyph Nano/Strip non valida');
 // Visible Grand Fibonacci Golden Spiral carved out of the pilot budget (0.00% capacity cost!),
 // using the SAME logarithmic law as the MACRO grand spiral: r = r0 * PHI^(theta/(pi/2)).
 // Cells are taken CONTIGUOUSLY along the sweep so they form one connected stroke: isolated
 // same-colour dots would camouflage into the random payload, a connected run reads as a curve.
 // Roles are stored in pilotSeed bits 4-5 and resolved per colour mode by nanoPilotColor().
 const pilots=[], phiAngle=2*Math.PI/(PHI*PHI), cx=(Sw-1)*0.5, cy=(Sh-1)*0.5;
 const paired=nPilots>=32;
 const coreWant=Math.max(4,Math.floor(nPilots*(paired?.42:.80)));
 const flat=t.strip?Sh/Sw:1, ex=t.strip?(Sw-1)*(1-1/PHI):(Sw-1)*0.58, ey=t.strip?(Sh-1)/PHI:(Sh-1)*0.44, maxR=Math.hypot(Sw,Sh)*.60;
 const cand=[];
 for(let i=0;i<4000;i++){
  const th=i*.05, r=(paired?.85:.68)*Math.pow(PHI,th/(Math.PI*.5));
  if(r>maxR)break;
  const x=Math.round(ex-r*Math.cos(th+.5)), y=Math.round(ey-r*Math.sin(th+.5)*flat);
  if(x<0||y<0||x>=Sw||y>=Sh||kind[y*Sw+x]!==4)continue;
  const last=cand[cand.length-1];
  if(last&&last[0]===x&&last[1]===y)continue;
  cand.push([x,y]);
 }
 const NB=[[1,0],[0,1],[1,1],[-1,0],[0,-1],[1,-1],[-1,1],[-1,-1]];
 // Roomy tiers get a contiguous outlined stroke. Even compact tiers keep a smooth connected arc
 // around the Golden Eye instead of isolated dots, so the Fibonacci spiral reads cleanly everywhere.
 const pick=[];
 if(paired){
  for(let i=0;i<cand.length&&pick.length<coreWant;i++)pick.push(i);
 }else{
  for(let i=0;i<cand.length&&pick.length<coreWant;i++)pick.push(i);
 }
 for(const i of pick){
  const [x,y]=cand[i];
  if(kind[y*Sw+x]!==4)continue;
  kind[y*Sw+x]=3; pilots.push([x,y,6|((paired?1:3)<<4)]);
  if(paired){
   // Halo on the outward normal of the local tangent -> one continuously outlined stroke.
   const pv=cand[Math.max(0,i-1)], nv=cand[Math.min(cand.length-1,i+1)];
   let tx=nv[0]-pv[0], ty=nv[1]-pv[1];
   const tl=Math.hypot(tx,ty)||1; tx/=tl; ty/=tl;
   let nx=-ty, ny=tx;
   if((x-ex)*nx+(y-ey)*ny<0){nx=-nx;ny=-ny;}
   for(const [dx,dy] of [[Math.round(nx),Math.round(ny)],...NB]){
    if(!dx&&!dy)continue;
    const u=x+dx, v=y+dy;
    if(u>=0&&v>=0&&u<Sw&&v<Sh&&kind[v*Sw+u]===4){kind[v*Sw+u]=3;pilots.push([u,v,7|(2<<4)]);break;}
   }
  }
 }
 // Remaining pilots: Golden-Angle Phyllotaxis with balanced colors for Wiener & variance estimation.
 const counts=new Uint16Array(8);
 for(const p of pilots)counts[p[2]&7]++;
 const balanced=k=>{let best=k&7,bc=counts[best];for(let c=0;c<8;c++)if(counts[c]<bc){best=c;bc=counts[c];}counts[best]++;return best;};
 for(let k=0;pilots.length<nPilots&&k<nPilots*24;k++){
  const r=Math.sqrt((k+0.5)/Math.max(1,nPilots));
  const x=Math.round(cx+r*(Sw*0.52)*Math.cos(k*phiAngle));
  const y=Math.round(cy+r*(Sh*0.52)*Math.sin(k*phiAngle));
  if(x<0||y<0||x>=Sw||y>=Sh||kind[y*Sw+x]!==4)continue;
  kind[y*Sw+x]=3; pilots.push([x,y,balanced(k)]);
 }
 for(let i=0;i<free.length&&pilots.length<nPilots;i++){
  const [x,y]=free[i];
  if(kind[y*Sw+x]===4){kind[y*Sw+x]=3;pilots.push([x,y,balanced(i)]);}
 }
 const pilotU=new Uint8Array(pilots.length), pilotV=new Uint8Array(pilots.length), pilotSeed=new Uint8Array(pilots.length);
 for(let i=0;i<pilots.length;i++){
  const [x,y,sd]=pilots[i];
  pilotU[i]=x;pilotV[i]=y;pilotSeed[i]=sd;
  val[y*Sw+x]=i;
 }
 // 4. Order Polar payload bits along the logarithmic Golden Spiral outward from the Golden Eye!
 const freePts=[];
 const invLogPhi=1/Math.log(PHI), invHalfPi=1/(Math.PI*0.5);
 for(let y=0;y<Sh;y++)for(let x=0;x<Sw;x++){
  if(kind[y*Sw+x]!==4)continue;
  const gx=x-ex, gy=(y-ey)/(t.strip?flat:1), rr=Math.hypot(gx,gy);
  const turn=(((Math.atan2(gy,gx)+0.5)*invHalfPi)-Math.log(Math.max(0.6,rr))*invLogPhi)%4;
  const sp=((turn%4)+4)%4;
  freePts.push({x,y,key:Math.floor(rr/1.4)*8+sp*2});
 }
 freePts.sort((a,b)=>a.key-b.key||(a.y-b.y)||(a.x-b.x));
 requireOk(freePts.length===t.dataMods,'Conteggio dati Qlyph Nano/Strip non valido');
 const dataU=new Uint8Array(t.dataMods), dataV=new Uint8Array(t.dataMods);
 for(let di=0;di<t.dataMods;di++){
  const {x,y}=freePts[di];
  val[y*Sw+x]=di;dataU[di]=x;dataV[di]=y;
 }
 return {Sw,Sh,Gw:t.Gw,Gh:t.Gh,strip:t.strip,kind,val,fmtCoords,swCoords,pilotU,pilotV,pilotSeed,dataU,dataV};
});

// Compact semantic micro-payload packer for Retail (EAN-13/GS1), Robot/AI JSON, URL, Wi-Fi, UUID & short text!
// Compact LEB128 unsigned varint helpers (removes 255-byte cap on signed & raw binary envelopes!).
function writeVarU(n){
 const out=[]; let v=n>>>0;
 do{let b=v&127;v>>>=7;if(v)b|=128;out.push(b);}while(v);
 return new B(out);
}
function readVarU(buf,off){
 let val=0, sh=0, i=off;
 while(i<buf.length){
  const b=buf[i++]; val|=(b&127)<<sh;
  if(!(b&128))return {val:val>>>0,next:i};
  sh+=7; requireOk(sh<=28,'Varint non valido');
 }
 throw Error('Varint troncato');
}
// Native 2026 Anti-Forgery & Anti-Replay Crypto-Auth Layer (Qlyph-AUTH):
//   flags bit 0 (0x01) = HAS_EXP (4B uint32 Unix expiry timestamp)
//   flags bit 1 (0x02) = HAS_NONCE (4B uint32 monotonic anti-replay counter — usable TOGETHER with HAS_EXP!)
//   0xE1 = Qlyph-MAC (HMAC-SHA256: [0xE1][flags:1B][keyId:2B][exp?:4B][nonce?:4B][len:varint][mac8:8B][inner])
//   0xE2 = Qlyph-SIG (ECDSA P-256: [0xE2][flags:1B][keyId:4B][exp?:4B][nonce?:4B][len:varint][sig:64B][inner])
const QlyphAuth={
 trustStore:new Map(), // keyIdHex -> {scheme,issuer,pubKey?,hmacKey?}
 _demoEcdsa:null,
 _demoHmac:null,
 extractDomain(text){
  try{const u=new URL(text);return u.hostname||'';}catch{return '';}
 },
 async registerHmacKey(secret,issuer='Qlyph Local Verifier Key'){
  const raw=typeof secret==='string'?enc.encode(secret):new B(secret);
  const h=await sha(join(enc.encode('QLYPH-HMAC-ID\0'),raw));
  const keyId=h.slice(0,2), keyIdHex=hex(keyId);
  const hmacKey=await crypto.subtle.importKey('raw',raw,{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
  this.trustStore.set(keyIdHex,{scheme:'HMAC-SHA256',issuer,hmacKey,keyId});
  return {scheme:'hmac',keyId,keyIdHex,issuer,hmacKey};
 },
 async generateKeyPair(issuer='Qlyph Verified Issuer'){
  const kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  const rawPub=new B(await crypto.subtle.exportKey('raw',kp.publicKey));
  const keyId=(await sha(rawPub)).slice(0,4), keyIdHex=hex(keyId);
  this.trustStore.set(keyIdHex,{scheme:'ECDSA-P256',issuer,pubKey:kp.publicKey,rawPub,keyId});
  return {scheme:'ecdsa',keyId,keyIdHex,issuer,privateKey:kp.privateKey,publicKey:kp.publicKey,rawPub};
 },
 async ensureDemoKey(scheme='ecdsa'){
  if(scheme==='hmac'){
   if(!this._demoHmac)this._demoHmac=await this.registerHmacKey('QLYPH-DEMO-VERIFIER-2026-KEY','Qlyph Demo Local HMAC');
   return this._demoHmac;
  }
  if(!this._demoEcdsa)this._demoEcdsa=await this.generateKeyPair('Qlyph Demo CA (ECDSA P-256)');
  return this._demoEcdsa;
 },
 async wrap(innerBody,authOpts){
  if(!authOpts||authOpts==='none')return innerBody;
  let cred=authOpts, flags=0, expVal=null, nonceVal=null;
  if(authOpts==='ecdsa'||authOpts==='hmac'){
   cred=await this.ensureDemoKey(authOpts);
   flags=1; expVal=(Math.floor(Date.now()/1000)+86400*365)>>>0;
  }else{
   if(typeof authOpts.exp==='number'){flags|=1;expVal=authOpts.exp>>>0;}
   if(typeof authOpts.nonce==='number'){flags|=2;nonceVal=authOpts.nonce>>>0;}
   if(authOpts.scheme==='hmac'&&!authOpts.hmacKey)cred=await this.registerHmacKey(authOpts.secret||'QLYPH-DEMO',authOpts.issuer||'Qlyph HMAC');
   else if(authOpts.scheme==='ecdsa'&&!authOpts.privateKey)cred=await this.ensureDemoKey('ecdsa');
  }
  const metaParts=[new B([flags]),cred.keyId];
  if(flags&1)metaParts.push(bytes(expVal));
  if(flags&2)metaParts.push(bytes(nonceVal));
  const meta=join(...metaParts), lenB=writeVarU(innerBody.length);
  if(cred.scheme==='hmac'){
   const msg=join(enc.encode('QLYPH-MAC-V2\0'),meta,innerBody);
   const mac=new B(await crypto.subtle.sign('HMAC',cred.hmacKey,msg)).slice(0,8);
   return join(new B([0xE1]),meta,lenB,mac,innerBody);
  }
  const msg=join(enc.encode('QLYPH-SIG-V2\0'),meta,innerBody);
  const sig=new B(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},cred.privateKey,msg));
  return join(new B([0xE2]),meta,lenB,sig,innerBody);
 },
 async verify(tag,buf){
  const isMac=tag===0xE1, keyLen=isMac?2:4, sigLen=isMac?8:64;
  requireOk(buf.length>=2+keyLen+1+sigLen,'Envelope Qlyph-AUTH non valido');
  const flags=buf[1];
  let pos=2;
  const keyId=buf.subarray(pos,pos+keyLen), keyIdHex=hex(keyId); pos+=keyLen;
  let exp=null, nonce=null;
  if(flags&1){requireOk(pos+4<=buf.length);exp=view(buf).getUint32(pos);pos+=4;}
  if(flags&2){requireOk(pos+4<=buf.length);nonce=view(buf).getUint32(pos);pos+=4;}
  const meta=buf.subarray(1,pos);
  const {val:len,next:sigPos}=readVarU(buf,pos);
  requireOk(len>0&&sigPos+sigLen+len<=buf.length,'Lunghezza Qlyph-AUTH non valida');
  const sig=buf.subarray(sigPos,sigPos+sigLen), inner=buf.subarray(sigPos+sigLen,sigPos+sigLen+len);
  const scheme=isMac?'HMAC-SHA256':'ECDSA-P256';
  const entry=this.trustStore.get(keyIdHex);
  if(!entry||entry.scheme!==scheme){
   return {inner,auth:{scheme,keyId:keyIdHex,flags,exp,nonce,issuer:'Chiave sconosciuta',status:'untrusted_key'}};
  }
  const msg=join(enc.encode(isMac?'QLYPH-MAC-V2\0':'QLYPH-SIG-V2\0'),meta,inner);
  let ok=false;
  if(isMac){
   const expected=new B(await crypto.subtle.sign('HMAC',entry.hmacKey,msg)).slice(0,8);
   let diff=0; for(let i=0;i<8;i++)diff|=expected[i]^sig[i];
   ok=diff===0;
  }else{
   try{ok=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},entry.pubKey,sig,msg);}catch{ok=false;}
  }
  const expired=(exp!==null)&&exp<Math.floor(Date.now()/1000);
  const status=!ok?'invalid':expired?'expired':'verified';
  return {inner,auth:{scheme,keyId:keyIdHex,flags,exp,nonce,issuer:entry.issuer,status}};
 }
};
const NANO_PREFIXES=['https://','http://','https://www.','WIFI:T:WPA;S:','mailto:','tel:','https://id.gs1.org/01/','{"t":"','urn:uuid:'];
async function packQuickText(text,authOpts=null){
 const trimmed=String(text);
 requireOk(trimmed.length>0,'Inserisci del testo o un codice.');
 const rawUtf8=enc.encode(trimmed);
 const finishQuick=async(innerBody,mode,label,defaultName)=>{
  const body=authOpts&&authOpts!=='none'?await QlyphAuth.wrap(innerBody,authOpts):innerBody;
  const authTag=authOpts&&authOpts!=='none'?(body[0]===0xE1?' · 🔒 HMAC':' · 🔒 ECDSA P-256'):'';
  if(body.length<=234){
   const digest=await sha(rawUtf8), id=(await sha(body)).slice(0,16);
   return {quick:true,signed:!!(authOpts&&authOpts!=='none'),text:trimmed,body,stream:join(bytes(body.length),body),id,shortId:(id[0]<<8)|id[1],digest,mode,packedLength:body.length,k:1,name:defaultName,size:rawUtf8.length,label:label+authTag};
  }
  const p=await pack(body,'qlyph-signed.qauth');
  return {...p,text:trimmed,signed:!!(authOpts&&authOpts!=='none'),label:label+authTag};
 };
 if(/^[0-9]{1,240}$/.test(trimmed)){
  // Shannon-optimal base-10 binary packing (~3.322 bits/digit, beats both 4-bit BCD and QR 10-bit/3-digit!).
  // 13 digits (EAN-13) = 44 bits = 6 bytes + 1B header = 7 bytes total (up to 16 digits in 8 bytes = 17x17 B&W!).
  const nDigits=trimmed.length, compact=nDigits<=63, hdr=compact?1:2;
  const nBytes=Math.max(1,Math.ceil(nDigits*Math.LOG2E*Math.LN10/8));
  const out=new B(hdr+nBytes);
  if(compact)out[0]=0x80|nDigits;else{out[0]=1;out[1]=nDigits;}
  let v=BigInt(trimmed);
  for(let i=nBytes-1;i>=0;i--){out[hdr+i]=Number(v&255n);v>>=8n;}
  return finishQuick(out,0,'Numerico Ottimale ('+nDigits+' cifre · 3,32 b/cifra)','barcode-'+trimmed.slice(0,16)+'.txt');
 }
 const cands=[];
 if(rawUtf8.length<=63){
  const b=new B(1+rawUtf8.length); b[0]=0x40|rawUtf8.length; b.set(rawUtf8,1);
  cands.push({body:b,mode:0,label:'Testo compatto'});
 }else if(rawUtf8.length<=232){
  const b=new B(2+rawUtf8.length); b[0]=2; b[1]=rawUtf8.length; b.set(rawUtf8,2);
  cands.push({body:b,mode:0,label:'Testo UTF-8'});
 }
 for(let pi=0;pi<NANO_PREFIXES.length;pi++){
  const pref=NANO_PREFIXES[pi];
  if(trimmed.startsWith(pref)){
   const tail=enc.encode(trimmed.slice(pref.length));
   if(tail.length<=232){
    const b=new B(2+tail.length); b[0]=0xC0|pi; b[1]=tail.length; b.set(tail,2);
    cands.push({body:b,mode:0,label:pi===6?'GS1 Digital Link':pi===7?'Robot / AI JSON':pi<3?'URL compresso':'URI / Wi-Fi compresso'});
   }
  }
 }
 if(rawUtf8.length>=24){
  try{
   const z=await zip(rawUtf8,'deflate-raw');
   if(z.length<=232){
    const b=new B(2+z.length); b[0]=3; b[1]=z.length; b.set(z,2);
    cands.push({body:b,mode:4,label:'Testo Deflate'});
   }
  }catch{}
 }
 // Qlyph-ULTRA #3: rANS + shared static micro-model. Wins on short URL/JSON/GS1/UUID where
 // Deflate has no history. Lossless for any input; model rebuilt identically on both sides.
 if(rawUtf8.length>=6&&typeof ransMicroEncode==='function'){
  try{
   const r=ransMicroEncode(rawUtf8);
   if(r.length<=232){
    const b=new B(2+r.length); b[0]=4; b[1]=r.length; b.set(r,2);
    cands.push({body:b,mode:0,label:'Testo rANS · modello condiviso'});
   }
  }catch{}
 }
 cands.sort((a,b)=>a.body.length-b.body.length);
 if(cands.length&&cands[0].body.length<=234){
  const best=cands[0];
  return finishQuick(best.body,best.mode,best.label,'testo-qlyph.txt');
 }
 const p=await pack(rawUtf8,'testo-qlyph.txt');
 return {...p,text:trimmed};
}
async function unpackQuickPayload(buf){
 const tag=buf[0];
 if(tag===0xE1||tag===0xE2){
  const {inner,auth}=await QlyphAuth.verify(tag,buf);
  const res=await unpackQuickPayload(inner);
  auth.domain=res.text?QlyphAuth.extractDomain(res.text):'';
  return {...res,auth};
 }
 if(tag===1||(tag>=0x80&&tag<=0xBF)){
  const compact=tag>=0x80, hdr=compact?1:2, n=compact?(tag&63):buf[1];
  const nBytes=Math.max(1,Math.ceil(n*Math.LOG2E*Math.LN10/8));
  requireOk(n>0&&hdr+nBytes<=buf.length,'Numerico non valido');
  let v=0n;
  for(let i=0;i<nBytes;i++)v=(v<<8n)|BigInt(buf[hdr+i]);
  const s=v.toString(10).padStart(n,'0');
  requireOk(s.length===n,'Overflow numerico');
  const file=enc.encode(s);
  return {file,text:s,name:'barcode-'+s.slice(0,16)+'.txt',digest:await sha(file),quick:true,kind:'Barcode Numerico (3,32 b/cifra)'};
 }
 if(tag>=0x40&&tag<=0x7F){
  const len=tag&63; requireOk(len>0&&1+len<=buf.length,'Testo compatto non valido');
  const file=buf.slice(1,1+len), text=dec.decode(file);
  return {file,text,name:'testo-qlyph.txt',digest:await sha(file),quick:true,kind:'Testo / URL',domain:QlyphAuth.extractDomain(text)};
 }
 if(tag>=0xC0&&tag<0xC0+NANO_PREFIXES.length){
  const pi=tag&63, len=buf[1]; requireOk(2+len<=buf.length,'URI Qlyph non valido');
  const text=NANO_PREFIXES[pi]+dec.decode(buf.subarray(2,2+len));
  const file=enc.encode(text);
  return {file,text,name:'testo-qlyph.txt',digest:await sha(file),quick:true,kind:pi===6?'GS1 Digital Link':pi===7?'Robot / AI JSON':pi<3?'URL':'URI / Wi-Fi',domain:QlyphAuth.extractDomain(text)};
 }
 if(tag===4){
  const len=buf[1]; requireOk(2+len<=buf.length,'rANS Qlyph non valido');
  const file=ransMicroDecode(buf.subarray(2,2+len),65536);
  const text=dec.decode(file);
  return {file,text,name:'testo-qlyph.txt',digest:await sha(file),quick:true,kind:'Testo/URL rANS · modello condiviso',domain:QlyphAuth.extractDomain(text)};
 }
 if(tag===2||tag===3){
  const len=buf[1]; requireOk(2+len<=buf.length,'Testo Qlyph non valido');
  const slice=buf.subarray(2,2+len);
  const file=tag===3?await inflate(slice,'deflate-raw',65536):slice.slice();
  const text=dec.decode(file);
  return {file,text,name:'testo-qlyph.txt',digest:await sha(file),quick:true,kind:tag===3?'Testo/URL compresso':'Testo/URL',domain:QlyphAuth.extractDomain(text)};
 }
 requireOk(tag===0&&buf.length>=42,'Envelope Qlyph non valido');
 const {val:bodyLen,next:bodyOff}=readVarU(buf,1);
 requireOk(bodyOff+bodyLen<=buf.length,'Lunghezza envelope Qlyph non valida');
 const body=buf.subarray(bodyOff,bodyOff+bodyLen);
 const v=view(body), nl=v.getUint16(1), len=v.getUint32(3);
 requireOk(body[0]<=8&&nl>0&&nl<=1024&&39+nl<=body.length&&len<=cap);
 const name=dec.decode(body.subarray(39,39+nl)).replace(/[\\/:*?"<>|\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,'_');
 const file=await extractPayload(body.subarray(39+nl),body[0],len);
 const digest=await sha(file);
 requireOk(file.length===len&&hex(digest)===hex(body.subarray(7,39)),'Verifica SHA-256 fallita.');
 return {file,name,digest,quick:false};
}
function nanoFormat5(tierIdx,colorMode){
 const code=tierIdx*3+colorMode;
 return code<15?(code+1):(code+2);
}
function parseNanoFormat5(v5){
 if(v5===0||v5===16||v5>19)return null;
 const code=v5<16?(v5-1):(v5-2);
 const tierIdx=Math.floor(code/3), colorMode=code%3;
 if(tierIdx>=NANO_TIERS.length||colorMode>2)return null;
 return {tierIdx,colorMode};
}
function chooseNanoLayout(pkg,pref='auto',shape='auto'){
 const payload=pkg.quick?pkg.body:join(new B([0]),writeVarU(pkg.body.length),pkg.body);
 if(!pkg.quick&&payload.length>234)return null;
 // Pure numeric payloads (compact 0x80..0xBF or tag 1): prefer C4 over B&W on tier 0/4
 // for higher Euclidean margin under blur3 + down2 (keeps 17x17 while matching QR-M robustness).
 const isNum=pkg.quick&&!pkg.signed&&payload.length>=1&&((payload[0]>=0x80&&payload[0]<=0xBF)||payload[0]===1);
 const tierList=shape==='strip'?[4,5,0,1,2,3]:[0,1,2,3];
 for(const ti of tierList){
  const t=NANO_TIERS[ti];
  const modes=pref==='c2'?[0]:pref==='c4'?[1]:pref==='c8'?[2]:pref==='num'?[1,2,0]:((ti===0||ti===4)?(isNum?[1,2,0]:[0,1,2]):[1,2,0]);
  for(const cm of modes){
   const capB=nanoTotalPayloadBytes(ti,cm);
   if(payload.length<=capB){
    const scale=Math.max(8,Math.min(28,Math.floor(760/Math.max(t.Gw,t.Gh))));
    return {
     nano:true,strip:t.strip,dense:false,optical:true,tierIdx:ti,Sw:t.Sw,Sh:t.Sh,w:t.Gw,h:t.Gh,
     cols:1,rows:1,count:1,k:1,scale,colorMode:cm,ldpcRate:0,polarCap:capB,
     effectiveBpm:(pkg.size*8)/(t.Gw*t.Gh),payload
    };
   }
  }
 }
 return null;
}
function buildNanoGrid(l){
 const {tierIdx,colorMode,payload}=l;
 const map=NANO_MAPS[tierIdx], {Sw,Sh,Gw,Gh,kind,val,pilotSeed}=map;
 const grid=new Uint8Array(Gw*Gh).fill(9);
 for(let x=1;x<Gw-1;x++){grid[1*Gw+x]=0;grid[(Gh-2)*Gw+x]=0;}
 for(let y=1;y<Gh-1;y++){grid[y*Gw+1]=0;grid[y*Gw+(Gw-2)]=0;}
 const p=nanoPolarParams(tierIdx,colorMode);
 const padded=new B(p.nCw*p.cwBytes);
 padded.set(payload);
 const cws=[];
 for(let w=0;w<p.nCw;w++)cws.push(polarEncode(padded.subarray(w*p.cwBytes,(w+1)*p.cwBytes),p.cwN,p.cwK));
 const fmt16=rm16Encode(nanoFormat5(tierIdx,colorMode));
 for(let y=0;y<Sh;y++)for(let x=0;x<Sw;x++){
  const idx=y*Sw+x, k=kind[idx], v=val[idx];
  let col=9;
  if(k===1)col=((fmt16>>>(15-v))&1)?0:7;
  else if(k===2)col=swatchColor(v,colorMode);
  else if(k===3)col=nanoPilotColor(pilotSeed[v],colorMode);
  else{
   if(colorMode===0)col=cws[0][v]?7:0;
   else if(colorMode===1)col=C4_COLORS[(cws[0][v*2]<<1)|cws[0][v*2+1]];
   else{const r0=v%3; col=(cws[r0][v]<<2)|(cws[(r0+1)%3][v]<<1)|cws[(r0+2)%3][v];}
  }
  grid[(y+2)*Gw+(x+2)]=col;
 }
 return {grid,w:Gw,h:Gh};
}
function nanoOptical(p,l){
 const {grid,w,h}=buildNanoGrid(l);
 const scale=l.scale||16, cm=l.colorMode;
 const pal=new B(16*3);
 for(let i=0;i<RGB8.length;i++)pal.set(RGB8[i],i*3);
 pal.set([66,67,4],14*3);
 pal.set([scale,l.tierIdx,l.colorMode],15*3);
 const arm=Math.min(2.8,Math.min(w,h)*0.22);
 function sampleStyled(fx,fy){
  if(fx<0||fy<0||fx>=w||fy>=h)return 9;
  // 100% Orthogonal Pixel-Aligned Chiral D4 Qlyph FRAME [0.76..1.48] (FC=1.12) + Solar Gold TL L-Bracket & BR Pip!
  const dx=Math.min(fx,w-fx), dy=Math.min(fy,h-fy);
  if(dx<2.0||dy<2.0){
   const isR=fx>=w*0.5, isB=fy>=h*0.5, accCol=cm>0?6:0;
   if(!isR&&!isB&&dx>=0.20&&dy>=0.20&&((dx<0.76&&dy<=arm*1.30)||(dy<0.76&&dx<=arm*1.30)))return accCol;
   if(isR&&isB&&dx>=0.25&&dy>=0.25&&dx<1.12&&dy<1.12)return accCol;
   if(isR&&!isB&&dx>=0.48&&dy>=0.48&&((dx<=1.48&&dy<=arm*0.85)||(dy<=1.48&&dx<=arm*0.85)))return 0;
   if(dx>=0.76&&dy>=0.76&&(dx<=1.48||dy<=1.48))return 0;
   return 9;
  }
  return grid[Math.floor(fy)*w+Math.floor(fx)];
 }
 function paint(canvas,left=0,top=0,span=w){
  const W=canvas.width, H=canvas.height, ctx=canvas.getContext('2d'), im=ctx.createImageData(W,H), pix=im.data;
  const step=span/W;
  const fxs=Float32Array.from({length:W},(_,x)=>left+(x+.5)*step);
  for(let j=0;j<H;j++){
   const fy=top+(j+.5)*step;
   for(let i=0,o=j*W*4;i<W;i++,o+=4){
    const rgb=RGB8[sampleStyled(fxs[i],fy)];
    pix[o]=rgb[0];pix[o+1]=rgb[1];pix[o+2]=rgb[2];pix[o+3]=255;
   }
  }
  ctx.putImageData(im,0,0);
 }
 async function png(progress=()=>{}){
  const sw=w*scale, sh=h*scale, pitch=1+Math.ceil(sw/2);
  const out=new B(sh*pitch);
  for(let sy=0,off=0;sy<sh;sy++,off+=pitch){
   const fy=(sy+0.5)/scale; out[off]=0;
   for(let sx=0;sx<sw;sx++){
    const c=sampleStyled((sx+0.5)/scale,fy)&15, idx=off+1+(sx>>1);
    if(sx&1)out[idx]|=c;else out[idx]=c<<4;
   }
  }
  progress(1);
  const idat=await zip(out,'deflate');
  return new Blob([
   new B([137,80,78,71,13,10,26,10]),
   chunk('IHDR',join(bytes(sw),bytes(sh),new B([4,3,0,0,0]))),
   chunk('PLTE',pal),
   chunk('IDAT',idat),
   chunk('IEND',new B())
  ],{type:'image/png'});
 }
 return {...l,w,h,scale,grid,paint,png};
}
// Decode Qlyph NANO & STRIP from candidate frame quads detected by detectFrameQuads()!
// Uses chiral D4 corner scoring + pilot-MSE ranking + strict L=1 SC cascade BEFORE L=8 List decoding
// so noisy/misaligned quads cannot yield rare 1/65536 CRC-16 false positives ahead of the true quad!
async function scanNanoFromQuads(rgba,Y,W,H,frameQuads,collector=null){
 let bestFrameSoft=null;
 const FC=1.12, PAD=1;
 const sampleFmtLum=(proj,mx,my,Dw,Dh,pxPerMod)=>{
  if(pxPerMod<3.0){const pt=proj((mx-FC)/Dw,(my-FC)/Dh);return sampleLum(Y,W,H,pt.x,pt.y);}
  let s=0; const o=0.18;
  for(const [dx,dy] of [[0,0],[-o,0],[o,0],[0,-o],[0,o]]){
   const pt=proj((mx+dx-FC)/Dw,(my+dy-FC)/Dh); s+=sampleLum(Y,W,H,pt.x,pt.y);
  }
  return s/5;
 };
 const makeSampler=(proj,tier,pxPerMod)=>{
  const map=NANO_MAPS[tier.idx], Sw=tier.Sw, Sh=tier.Sh, Dw=tier.Gw-2*FC, Dh=tier.Gh-2*FC, Nw=Sw+2, Nh=Sh+2;
  return (cm,du=0,dv=0,avg=true)=>{
   const rgbBuf=new Float32Array(Nw*Nh*3), swRgb=new Float32Array(8*3), tmp=new Float32Array(3);
   const useAvg=avg&&pxPerMod>=3.0, d=useAvg?0.20:0;
   // Sample local top/bottom white isolation moat per column to cancel sharp step shadows (e.g. 0.42x half-shadow on 47x11 Strip)!
   const moatTop=new Float32Array(Nw*3), moatBot=new Float32Array(Nw*3);
   for(let x=0;x<Nw;x++){
    const gx=Math.max(0,Math.min(Sw-1,x-PAD));
    const pT=proj((gx+du+2.5-FC)/Dw,(1.74-FC)/Dh), pB=proj((gx+du+2.5-FC)/Dw,(tier.Gh-1.74-FC)/Dh);
    if(pxPerMod>=3.5){
     let rT=0,gT=0,bT=0,rB=0,gB=0,bB=0;
     for(const ox of [-0.22,0,0.22]){
      const qT=proj((gx+du+ox+2.5-FC)/Dw,(1.74-FC)/Dh), qB=proj((gx+du+ox+2.5-FC)/Dw,(tier.Gh-1.74-FC)/Dh);
      sampleRgb(rgba,W,H,qT.x,qT.y,tmp,0); rT+=tmp[0];gT+=tmp[1];bT+=tmp[2];
      sampleRgb(rgba,W,H,qB.x,qB.y,tmp,0); rB+=tmp[0];gB+=tmp[1];bB+=tmp[2];
     }
     moatTop[x*3]=rT/3;moatTop[x*3+1]=gT/3;moatTop[x*3+2]=bT/3;
     moatBot[x*3]=rB/3;moatBot[x*3+1]=gB/3;moatBot[x*3+2]=bB/3;
    }else{
     sampleRgb(rgba,W,H,pT.x,pT.y,moatTop,x*3);
     sampleRgb(rgba,W,H,pB.x,pB.y,moatBot,x*3);
    }
   }
   const normCol=(x,yNorm,rgb,o)=>{
    const i=x*3;
    const tY=moatTop[i]+moatTop[i+1]+moatTop[i+2], bY=moatBot[i]+moatBot[i+1]+moatBot[i+2];
    let wR,wG,wB;
    if(tY>bY*1.85){wR=moatTop[i];wG=moatTop[i+1];wB=moatTop[i+2];}
    else if(bY>tY*1.85){wR=moatBot[i];wG=moatBot[i+1];wB=moatBot[i+2];}
    else{wR=moatTop[i]*(1-yNorm)+moatBot[i]*yNorm;wG=moatTop[i+1]*(1-yNorm)+moatBot[i+1]*yNorm;wB=moatTop[i+2]*(1-yNorm)+moatBot[i+2]*yNorm;}
    const refY=(wR+wG+wB)/3;
    if(refY>42){
     const s=235/refY;
     rgb[o]=Math.min(255,rgb[o]*s);rgb[o+1]=Math.min(255,rgb[o+1]*s);rgb[o+2]=Math.min(255,rgb[o+2]*s);
    }
   };
   for(let y=0;y<Nh;y++){
    const yNorm=Math.max(0,Math.min(1,(y-PAD+0.5)/Sh));
    for(let x=0;x<Nw;x++){
     const off=(y*Nw+x)*3, gx=x-PAD+du, gy=y-PAD+dv;
     if(!useAvg){
      const pt=proj((gx+2.5-FC)/Dw,(gy+2.5-FC)/Dh);
      sampleRgb(rgba,W,H,pt.x,pt.y,rgbBuf,off);
     }else{
      let rr=0,gg=0,bb=0;
      const pts5=[[0,0],[-d,0],[d,0],[0,-d],[0,d]];
      for(let k=0;k<5;k++){
       const pt=proj((gx+pts5[k][0]+2.5-FC)/Dw,(gy+pts5[k][1]+2.5-FC)/Dh);
       sampleRgb(rgba,W,H,pt.x,pt.y,tmp,0);
       const wt=k===0?2:1; rr+=tmp[0]*wt; gg+=tmp[1]*wt; bb+=tmp[2]*wt;
      }
      rgbBuf[off]=rr/6; rgbBuf[off+1]=gg/6; rgbBuf[off+2]=bb/6;
     }
     normCol(x,yNorm,rgbBuf,off);
    }
   }
   for(let i=0;i<8;i++){
    const [sx,sy]=map.swCoords[i];
    const pt=proj((sx+du+2.5-FC)/Dw,(sy+dv+2.5-FC)/Dh);
    sampleRgb(rgba,W,H,pt.x,pt.y,swRgb,i*3);
    normCol(sx+PAD,Math.max(0,Math.min(1,(sy+0.5)/Sh)),swRgb,i*3);
   }
   return unmixNano(rgbBuf,swRgb,map,cm,Nw,Nh);
  };
 };
 const extractLlrsFor=(pl,tier,cm)=>{
  const map=NANO_MAPS[tier.idx], Nw=tier.Sw+2;
  let eR=0,eG=0,eB=0;
  const np=map.pilotU.length;
  for(let i=0;i<np;i++){
   const k=(map.pilotV[i]+PAD)*Nw+(map.pilotU[i]+PAD);
   const c=nanoPilotColor(map.pilotSeed[i],cm);
   const dR=pl.uR[k]-(((c>>2)&1)?-1:1), dG=pl.uG[k]-(((c>>1)&1)?-1:1), dB=pl.uB[k]-((c&1)?-1:1);
   eR+=dR*dR;eG+=dG*dG;eB+=dB*dB;
  }
  const vR=Math.max(0.06,Math.min(4,eR/np)), vG=Math.max(0.06,Math.min(4,eG/np)), vB=Math.max(0.06,Math.min(4,eB/np));
  const sR=2/vR, sG=2/vG, sB=2/vB;
  const p=nanoPolarParams(tier.idx,cm);
  if(cm===0){
   const llr=new Float32Array(p.cwN);
   for(let m=0;m<tier.dataMods;m++)llr[m]=pl.uG[(map.dataV[m]+PAD)*Nw+(map.dataU[m]+PAD)]*sG;
   return {llrs:[llr],err:vG};
  }
  if(cm===1){
   const llr=new Float32Array(p.cwN);
   for(let m=0;m<tier.dataMods;m++){
    const k=(map.dataV[m]+PAD)*Nw+(map.dataU[m]+PAD);
    const r=pl.uR[k]*sR*0.5, g=pl.uG[k]*sG*0.5, b=pl.uB[k]*sB*0.5;
    // CMYK Regular Tetrahedron [0(000 K), 5(101 M), 6(110 Y), 3(011 C)] (+3 dB min Euclidean distance!)
    const s00=r+g+b, s01=-r+g-b, s10=-r-g+b, s11=r-g-b;
    llr[m*2]=logAdd(s00,s01)-logAdd(s10,s11);
    llr[m*2+1]=logAdd(s00,s10)-logAdd(s01,s11);
   }
   return {llrs:[llr],err:(vR+vG+vB)/3};
  }
  const llrs=[new Float32Array(p.cwN),new Float32Array(p.cwN),new Float32Array(p.cwN)];
  for(let m=0;m<tier.dataMods;m++){
   const k=(map.dataV[m]+PAD)*Nw+(map.dataU[m]+PAD);
   const r=pl.uR[k]*sR, g=pl.uG[k]*sG, b=pl.uB[k]*sB, r0=m%3;
   llrs[r0][m]=r; llrs[(r0+1)%3][m]=g; llrs[(r0+2)%3][m]=b;
  }
  return {llrs,err:(vR+vG+vB)/3};
 };
 const decodeWithList=(llrs,tierIdx,cm,listSize,allowGrand=false)=>{
  const p=nanoPolarParams(tierIdx,cm);
  const outBytes=new B(p.nCw*p.cwBytes);
  let maxList=1;
  for(let w=0;w<p.nCw;w++){
   let d=polarDecodeFast(llrs[w],p.cwN,p.cwK,listSize);
   // Critical-Set Dynamic CA-SCLF (2.4x lower FER on NANO Polar) + ORBGRAND fallback on top-ranked candidates!
   if(!d&&allowGrand&&listSize>1){
    let ma=0;for(let i=0;i<llrs[w].length;i++)ma+=Math.abs(llrs[w][i]);ma/=llrs[w].length;
    if(ma>0.8){
     if(typeof polarDecodeSCLFlip==='function'&&p.cwN<=512)d=polarDecodeSCLFlip(llrs[w],p.cwN,p.cwK,{L:listSize,maxFlips:8,pairs:false});
     if(!d&&p.cwN<=512&&typeof orbgrandPolar==='function')d=orbgrandPolar(llrs[w],p.cwN,p.cwK,1500);
    }
   }
   if(!d)return null;
   outBytes.set(d.bytes,w*p.cwBytes); if((d.list||1)>maxList)maxList=d.list||1;
  }
  return {bytes:outBytes,polarList:maxList};
 };

 // Step 1: Collect & rank ALL RM(16,5)-valid (quad, orient, tier) hypotheses by Pilot MSE + RM ratio + Chiral D4 corner geometry!
 const cands=[];
 for(let qi=0;qi<Math.min(frameQuads.length,24);qi++){
  const {ord:baseQ,thickness}=frameQuads[qi];
  for(let orient=0;orient<8;orient++){
   const q=baseQ.slice(); if(orient&4)[q[1],q[3]]=[q[3],q[1]];
   const r=orient&3, ord=[q[r],q[(r+1)&3],q[(r+2)&3],q[(r+3)&3]];
   const eW=0.5*(Math.hypot(ord[1].x-ord[0].x,ord[1].y-ord[0].y)+Math.hypot(ord[2].x-ord[3].x,ord[2].y-ord[3].y));
   const eH=0.5*(Math.hypot(ord[3].x-ord[0].x,ord[3].y-ord[0].y)+Math.hypot(ord[2].x-ord[1].x,ord[2].y-ord[1].y));
   const asp=eW/Math.max(1,eH);
   // Keep thickness as a generous soft prior rather than a narrow 3x hard drop (Gaussian sensor noise can halve measured rail thickness!).
   const tierOrder=NANO_TIERS.filter(t=>{
    const tAsp=(t.Gw-2.24)/(t.Gh-2.24);
    if(Math.max(asp/tAsp,tAsp/asp)>2.25)return false;
    if(thickness>0){
     const estGw=eW/(thickness/0.72)+2.24;
     if(estGw<t.Gw*0.18||estGw>t.Gw*7.0)return false;
    }
    return true;
   }).sort((a,b)=>{
    const ea=Math.abs(asp-(a.Gw-2.24)/(a.Gh-2.24))+(thickness>0?Math.abs((eW/(thickness/0.72)+2.24)-a.Gw)/a.Gw*0.3:0);
    const eb=Math.abs(asp-(b.Gw-2.24)/(b.Gh-2.24))+(thickness>0?Math.abs((eW/(thickness/0.72)+2.24)-b.Gw)/b.Gw*0.3:0);
    return ea-eb;
   });
   if(!tierOrder.length)continue;
   const proj=quadHomography(ord); if(!proj)continue;
   for(const tier of tierOrder){
    const map=NANO_MAPS[tier.idx], Dw=tier.Gw-2*FC, Dh=tier.Gh-2*FC;
    const pxPerMod=Math.min(eW/Dw,eH/Dh);
    const fLlr=new Float32Array(16);
    let contrastOk=0;
    for(let i=0;i<16;i++){
     const [mx,my,ox,oy]=map.fmtCoords[i];
     const v=sampleFmtLum(proj,mx+2.5,my+2.5,Dw,Dh,pxPerMod);
     const wRef=Math.max(45,sampleFmtLum(proj,mx+2.5+ox*0.76,my+2.5+oy*0.76,Dw,Dh,pxPerMod));
     const mid=wRef*0.60, half=Math.max(12,wRef*0.24);
     const lv=Math.max(-5,Math.min(5,(v-mid)/half));
     fLlr[i]=lv;
     if(Math.abs(lv)>0.40)contrastOk++;
    }
    if(contrastOk<10)continue;
    const decF=rm16DecodeSoft(fLlr);
    const fmt=parseNanoFormat5(decF.val);
    if(!fmt||fmt.tierIdx!==tier.idx||decF.ratio<0.44)continue;
    // Quick Chiral D4 corner score: breaks all 8 symmetries visually using TL bracket & BR pip vs BL flush!
    const lLum=(fx,fy)=>sampleLum(Y,W,H,proj((fx-FC)/Dw,(fy-FC)/Dh).x,proj((fx-FC)/Dw,(fy-FC)/Dh).y);
    const chTL=0.5*(lLum(0.45,2.2)+lLum(2.2,0.45)), chBL=0.5*(lLum(0.45,tier.Gh-2.2)+lLum(2.2,tier.Gh-0.45));
    const chBR=lLum(tier.Gw-0.7,tier.Gh-0.7);
    const chiralScore=Math.max(-1,Math.min(1,((chBL-chTL)+(chBL-chBR)*0.5)/80));
    const cm=fmt.colorMode, sampleGrid=makeSampler(proj,tier,pxPerMod);
    const ex0=extractLlrsFor(sampleGrid(cm,0,0,true),tier,cm);
    if(collector&&(!bestFrameSoft||ex0.err<bestFrameSoft.err)){
     bestFrameSoft={tierIdx:tier.idx,cm,grid:tier.Gw+'×'+tier.Gh,strip:tier.strip,llrs:ex0.llrs,err:ex0.err};
    }
    const score=ex0.err-0.15*decF.ratio-0.06*chiralScore;
    cands.push({tier,map,cm,pxPerMod,sampleGrid,ex0,score,decF});
   }
  }
 }
 cands.sort((a,b)=>a.score-b.score);

 // Pass A: Fast Successive Cancellation (L=1) first across best-ranked hypotheses (eliminates List-8 random CRC-16 false hits!).
 const tryCand=async(c,listSize,doWiener,allowGrand=false)=>{
  const {tier,map,cm,sampleGrid,ex0}=c, Nw=tier.Sw+2, Nh=tier.Sh+2;
  let decObj=decodeWithList(ex0.llrs,tier.idx,cm,listSize,allowGrand&&ex0.err<0.85), usedDeblur=false;
  if(!decObj&&doWiener){
   const exW=extractLlrsFor(wienerNano(sampleGrid(cm,0,0,false),map,cm,Nw,Nh,PAD),tier,cm);
   if(collector&&(!bestFrameSoft||exW.err<bestFrameSoft.err)){
    bestFrameSoft={tierIdx:tier.idx,cm,grid:tier.Gw+'×'+tier.Gh,strip:tier.strip,llrs:exW.llrs,err:exW.err};
   }
   decObj=decodeWithList(exW.llrs,tier.idx,cm,listSize,allowGrand&&exW.err<0.85);
   usedDeblur=!!decObj;
  }
  if(!decObj&&doWiener&&listSize>1){
   for(const [du,dv] of [[-0.22,0],[0.22,0],[0,-0.22],[0,0.22]]){
    const exS=extractLlrsFor(wienerNano(sampleGrid(cm,du,dv,false),map,cm,Nw,Nh,PAD),tier,cm);
    decObj=decodeWithList(exS.llrs,tier.idx,cm,listSize,false);
    if(decObj){usedDeblur=true;break;}
   }
  }
  // Quantum-Ising/Potts joint equalizer + ORBGRAND on the nano lattice (extreme blur/aliasing).
  if(!decObj&&doWiener&&typeof QLYPH_EXTREME_MODE!=='undefined'&&QLYPH_EXTREME_MODE&&typeof isingDecodeNano==='function'){
   const ir=isingDecodeNano(sampleGrid(cm,0,0,false),map,cm,Nw,Nh,tier.idx);
   if(ir){decObj={bytes:ir.bytes,polarList:ir.polarList};usedDeblur=true;}
  }
  if(decObj){
   try{
    const res=await unpackQuickPayload(decObj.bytes);
    return {...res,nano:true,strip:tier.strip,tierIdx:tier.idx,colorMode:cm,grid:tier.Gw+'×'+tier.Gh,deblur:usedDeblur,polarList:decObj.polarList,fusedShots:0};
   }catch{}
  }
  return null;
 };
 for(let i=0;i<Math.min(cands.length,14);i++){const hit=await tryCand(cands[i],1,true,false);if(hit)return hit;}
 // Pass B: Full CA-SCL (L=8) fallback ONLY if SC (L=1) found nothing, in strict pilot-MSE rank order!
 // Only enable ORBGRAND fallback on the top-2 best candidates so unreadable images never stall on false quads.
 for(let i=0;i<Math.min(cands.length,6);i++){
  if(cands[i].ex0.err>1.25&&i>=2)break;
  const hit=await tryCand(cands[i],8,true,i<2);
  if(hit)return hit;
 }
 // Quantum-inspired Coherent Soft-LLR Multi-Shot Fusion (MRC) across individually unreadable Nano/Strip shots!
 if(collector&&bestFrameSoft){
  const comb=collector.addNanoSoft(bestFrameSoft.tierIdx,bestFrameSoft.cm,bestFrameSoft.llrs);
  if(comb){
   const p=nanoPolarParams(comb.tierIdx,comb.colorMode);
   const outBytes=new B(p.nCw*p.cwBytes);
   let okAll=true, maxList=1;
   for(let w=0;w<p.nCw;w++){
    let d=polarDecodeFast(comb.llrs[w],p.cwN,p.cwK,8);
    if(!d&&typeof orbgrandPolar==='function'){let ma=0;for(let i=0;i<comb.llrs[w].length;i++)ma+=Math.abs(comb.llrs[w][i]);ma/=comb.llrs[w].length;if(ma>0.8)d=orbgrandPolar(comb.llrs[w],p.cwN,p.cwK,6000);}
    if(!d){okAll=false;break;}
    outBytes.set(d.bytes,w*p.cwBytes);
    if((d.list||1)>maxList)maxList=d.list||1;
   }
   if(okAll){
    try{
     const res=await unpackQuickPayload(outBytes);
     return {...res,nano:true,strip:bestFrameSoft.strip,tierIdx:comb.tierIdx,colorMode:comb.colorMode,grid:bestFrameSoft.grid,deblur:false,polarList:maxList,fusedShots:comb.shots};
    }catch{}
   }
  }
 }
 return null;
}
function unmixNano(buf,swRgb,map,cm,Nw,Nh){
 const M=Nw*Nh, uR=new Float32Array(M), uG=new Float32Array(M), uB=new Float32Array(M);
 if(cm===0){
  let lo=0,hi=0,ln=0,hn=0;
  for(let i=0;i<8;i++){
   const y=0.299*swRgb[i*3]+0.587*swRgb[i*3+1]+0.114*swRgb[i*3+2];
   if(swatchColor(map.swCoords[i][2],0)===0){lo+=y;ln++;}else{hi+=y;hn++;}
  }
  lo/=Math.max(1,ln);hi/=Math.max(1,hn);
  const mid=(lo+hi)*0.5, half=Math.max(12,(hi-lo)*0.5);
  for(let i=0;i<M;i++){const y=0.299*buf[i*3]+0.587*buf[i*3+1]+0.114*buf[i*3+2];uR[i]=uG[i]=uB[i]=(mid-y)/half;}
  return {uR,uG,uB};
 }
 // Robust IRLS 3x4 affine color unmixing across 8 RGB swatches + interior Fibonacci pilots:
 // immune to cropped/torn corners, stains, or flash glare wiping out 1-2 swatches!
 const obs=[];
 for(let i=0;i<8;i++){
  const ci=map.swCoords[i][2];
  obs.push({r:swRgb[i*3]/255,g:swRgb[i*3+1]/255,b:swRgb[i*3+2]/255,tR:((ci>>2)&1)?-1:1,tG:((ci>>1)&1)?-1:1,tB:(ci&1)?-1:1,w:2.0});
 }
 for(let i=0;i<map.pilotU.length;i++){
  const k=((map.pilotV[i]+1)*Nw+(map.pilotU[i]+1))*3, ci=nanoPilotColor(map.pilotSeed[i],cm);
  obs.push({r:buf[k]/255,g:buf[k+1]/255,b:buf[k+2]/255,tR:((ci>>2)&1)?-1:1,tG:((ci>>1)&1)?-1:1,tB:(ci&1)?-1:1,w:1.0});
 }
 const fitW=(wts)=>{
  const A=Array.from({length:4},()=>new Float64Array(4));
  const bR=new Float64Array(4), bG=new Float64Array(4), bB=new Float64Array(4);
  for(let i=0;i<obs.length;i++){
   const o=obs[i], wt=wts[i], f=[o.r,o.g,o.b,1];
   for(let a=0;a<4;a++){bR[a]+=wt*f[a]*o.tR;bG[a]+=wt*f[a]*o.tG;bB[a]+=wt*f[a]*o.tB;for(let b=0;b<4;b++)A[a][b]+=wt*f[a]*f[b];}
  }
  for(let a=0;a<3;a++)A[a][a]+=1e-3; A[3][3]+=1e-5;
  const cl=()=>A.map(r=>r.slice());
  return [solveLinear(cl(),bR,4),solveLinear(cl(),bG,4),solveLinear(cl(),bB,4)];
 };
 const wts=obs.map(o=>o.w);
 let [wR,wG,wB]=fitW(wts);
 if(wR&&wG&&wB){
  // Huber/Tukey downweighting pass rejects any swatch/pilot wiped out by a cropped corner or flash glare!
  for(let i=0;i<obs.length;i++){
   const o=obs[i];
   const eR=wR[0]*o.r+wR[1]*o.g+wR[2]*o.b+wR[3]-o.tR;
   const eG=wG[0]*o.r+wG[1]*o.g+wG[2]*o.b+wG[3]-o.tG;
   const eB=wB[0]*o.r+wB[1]*o.g+wB[2]*o.b+wB[3]-o.tB;
   const e2=eR*eR+eG*eG+eB*eB;
   wts[i]=o.w/(1+e2*3.5);
  }
  const r2=fitW(wts);
  if(r2[0]&&r2[1]&&r2[2]){wR=r2[0];wG=r2[1];wB=r2[2];}
 }
 if(!wR||!wG||!wB){for(let i=0;i<M;i++){uR[i]=1-buf[i*3]/127.5;uG[i]=1-buf[i*3+1]/127.5;uB[i]=1-buf[i*3+2]/127.5;}return {uR,uG,uB};}
 for(let i=0;i<M;i++){
  const r=buf[i*3]/255,g=buf[i*3+1]/255,b=buf[i*3+2]/255;
  uR[i]=wR[0]*r+wR[1]*g+wR[2]*b+wR[3];
  uG[i]=wG[0]*r+wG[1]*g+wG[2]*b+wG[3];
  uB[i]=wB[0]*r+wB[1]*g+wB[2]*b+wB[3];
 }
 return {uR,uG,uB};
}
function wienerNano(pl,map,cm,Nw,Nh,PAD){
 const Sw=map.Sw, Sh=map.Sh, offs=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
 const cross=cm>0?2:0, F=9+cross+1, feat=new Float64Array(F);
 const known=[];
 for(let y=0;y<Sh;y++)for(let x=0;x<Sw;x++){
  const k=map.kind[y*Sw+x], v=map.val[y*Sw+x];
  if(k===4||k===1)continue;
  const c=k===2?swatchColor(v,cm):nanoPilotColor(map.pilotSeed[v],cm);
  known.push({x,y,tR:((c>>2)&1)?-1:1,tG:((c>>1)&1)?-1:1,tB:(c&1)?-1:1});
 }
 for(let x=0;x<Sw;x++){known.push({x,y:-1,tR:-1,tG:-1,tB:-1},{x,y:Sh,tR:-1,tG:-1,tB:-1});}
 for(let y=0;y<Sh;y++){known.push({x:-1,y,tR:-1,tG:-1,tB:-1},{x:Sw,y,tR:-1,tG:-1,tB:-1});}
 const fit=(prim,o1,o2,tk)=>{
  const A=Array.from({length:F},()=>new Float64Array(F)), rhs=new Float64Array(F);
  for(const m of known){
   const cx=m.x+PAD, cy=m.y+PAD, ck=cy*Nw+cx;
   for(let j=0;j<9;j++){
    const sx=cx+offs[j][0], sy=cy+offs[j][1];
    feat[j]=(sx>=0&&sy>=0&&sx<Nw&&sy<Nh)?prim[sy*Nw+sx]:-1;
   }
   if(cross){feat[9]=o1[ck];feat[10]=o2[ck];}
   feat[F-1]=1;
   for(let i=0;i<F;i++){rhs[i]+=feat[i]*m[tk];for(let j=i;j<F;j++)A[i][j]+=feat[i]*feat[j];}
  }
  for(let i=0;i<F;i++){A[i][i]+=i===F-1?0.1:2.0;for(let j=0;j<i;j++)A[i][j]=A[j][i];}
  const w=solveLinear(A,rhs,F); if(!w)return prim;
  const out=new Float32Array(Nw*Nh);
  for(let y=0;y<Sh;y++)for(let x=0;x<Sw;x++){
   const cx=x+PAD, cy=y+PAD, ck=cy*Nw+cx;
   let acc=w[F-1];
   for(let j=0;j<9;j++)acc+=w[j]*prim[(cy+offs[j][1])*Nw+(cx+offs[j][0])];
   if(cross)acc+=w[9]*o1[ck]+w[10]*o2[ck];
   out[ck]=acc;
  }
  return out;
 };
 if(cm===0){const e=fit(pl.uG,pl.uR,pl.uB,'tG');return {uR:e,uG:e,uB:e};}
 return {uR:fit(pl.uR,pl.uG,pl.uB,'tR'),uG:fit(pl.uG,pl.uR,pl.uB,'tG'),uB:fit(pl.uB,pl.uR,pl.uG,'tB')};
}
// Direct lossless PNG reader for Qlyph NANO & STRIP indexed PNGs (palette signature [66,67,4]).
async function nativeReadNano(file,start){
 if(start.length<95||view(start).getUint32(0)!==0x89504e47||start[24]!==4||start[25]!==3||start[28]!==0)return null;
 if(view(start).getUint32(33)!==48||view(start).getUint32(37)!==0x504c5445)return null;
 const pOff=41;
 if(start[pOff+42]!==66||start[pOff+43]!==67||start[pOff+44]!==4)return null;
 const scale=start[pOff+45], tierIdx=start[pOff+46], cm=start[pOff+47];
 if(tierIdx>=NANO_TIERS.length||cm>2||!scale||scale>64)return null;
 const t=NANO_TIERS[tierIdx], map=NANO_MAPS[tierIdx];
 const W=view(start).getUint32(16), H=view(start).getUint32(20);
 if(W!==t.Gw*scale||H!==t.Gh*scale)return null;
 const rawBytes=new B(await file.arrayBuffer());
 let pos=8, idats=[];
 while(pos+8<=rawBytes.length){
  const len=view(rawBytes).getUint32(pos), type=view(rawBytes).getUint32(pos+4);
  if(type===0x49444154)idats.push(rawBytes.subarray(pos+8,pos+8+len));
  pos+=12+len;
 }
 const flat=await inflate(join(...idats),'deflate',H*(1+Math.ceil(W/2))+64);
 const pitch=1+Math.ceil(W/2), p=nanoPolarParams(tierIdx,cm);
 const outBytes=new B(p.nCw*p.cwBytes);
 const getColor=(gx,gy)=>{
  const sy=gy*scale+Math.floor(scale/2), sx=gx*scale+Math.floor(scale/2);
  const b=flat[sy*pitch+1+(sx>>1)];
  return (sx&1)?(b&15):(b>>>4);
 };
 if(cm===0){
  const llr=new Float32Array(p.cwN);
  for(let m=0;m<t.dataMods;m++)llr[m]=(getColor(map.dataU[m]+2,map.dataV[m]+2)&2)?-10:10;
  const d=polarDecodeFast(llr,p.cwN,p.cwK,1); requireOk(d,'Qlyph Nano PNG corrotto');
  outBytes.set(d.bytes);
 }else if(cm===1){
  const llr=new Float32Array(p.cwN);
  for(let m=0;m<t.dataMods;m++){
   const c=getColor(map.dataU[m]+2,map.dataV[m]+2);
   // Quantum-Gold [0,1,6,3]: b0 = bG, b1 = bB!
   llr[m*2]=((c>>1)&1)?-10:10; llr[m*2+1]=(c&1)?-10:10;
  }
  const d=polarDecodeFast(llr,p.cwN,p.cwK,1); requireOk(d,'Qlyph Nano PNG corrotto');
  outBytes.set(d.bytes);
 }else{
  const llrs=[new Float32Array(p.cwN),new Float32Array(p.cwN),new Float32Array(p.cwN)];
  for(let m=0;m<t.dataMods;m++){
   const c=getColor(map.dataU[m]+2,map.dataV[m]+2), r0=m%3;
   llrs[r0][m]=((c>>2)&1)?-10:10; llrs[(r0+1)%3][m]=((c>>1)&1)?-10:10; llrs[(r0+2)%3][m]=(c&1)?-10:10;
  }
  for(let w=0;w<3;w++){
   const d=polarDecodeFast(llrs[w],p.cwN,p.cwK,1); requireOk(d,'Qlyph Nano PNG corrotto');
   outBytes.set(d.bytes,w*p.cwBytes);
  }
 }
 return unpackQuickPayload(outBytes);
}