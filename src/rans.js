// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph-ULTRA #3 — rANS entropy coder + shared static micro-model (dictionary + order-1 context).
// Both encoder and decoder rebuild the IDENTICAL probability model from the embedded corpus +
// dictionary below, so nothing is transmitted: a 60-char URL or 80-byte robot JSON collapses to
// ~15-30 real bytes, lossless for ANY input. Beats Deflate/Brotli on short strings because the
// model already has "history" (Cover-style universal prior) instead of starting from scratch.
//
// Wire tag (nano.js): [0x04][len:1B][rANS stream...]  (len = stream length, <=232).

const RANS_DICT = [
 'https://','http://','https://www.','http://www.','www.','.com','.org','.net','.io','.dev','.app','.it','.co','.edu','.gov',
 'github.com','gitlab.com','google.com','youtube.com','wikipedia.org','amazon.','example.com','localhost',
 'WIFI:T:WPA;S:','WIFI:T:nopass;S:',';P:',';;','mailto:','tel:','urn:uuid:','https://id.gs1.org/01/','https://id.gs1.org/',
 '{"t":"','{"id":"','{"type":"','{"name":"','{"url":"','{"value":"','{"data":"','{"status":"','{"zone":"','{"key":"',
 '","t":"','","id":"','","type":"','","name":"','","url":"','","value":"','","data":"','","status":"','","zone":"','","key":"',
 '":"','","','"}','{"','"}','[',']','{','}',
 'robot','AGV-','sensor','status','online','offline','true','false','null','error','ok','id','type','name','value','data','zone','key','url','text','title','time','date','user','email','phone','address','city','country','code','token','version','label','category','progress','episode','season','series','anime','manga',
 'BEGIN:VCARD','END:VCARD','VERSION:3.0','FN:','TEL:','URL:','EMAIL:','NOTE:','ADR:','ORG:',
 '/01/','/10/','/17/','/21/','/22/','(01)','(10)','(17)','(21)',
 'the','and','for','with','from','this','that','you','are','was','have','not','but','all','can','will','one','out','new','old',
 'di','del','della','il','la','le','gli','una','per','con','non','che','sono','come','più','anche','questo','questa','serie','episodio',
 'http','https','ftp','ssh','git','npm','node','python','java','rust','golang','react','vue','angular',
 '.png','.jpg','.jpeg','.gif','.svg','.webp','.pdf','.json','.xml','.html','.css','.js','.ts','.zip','.gz','.mp4','.mp3',
 'index','home','about','contact','login','register','api','v1','v2','v3','docs','blog','shop','cart','product','item','list','page','post','user','admin','dashboard','search','query','filter','sort','limit','offset',
 '?','&','=','utm_source=','utm_medium=','utm_campaign=','ref=','id=','q=','page=','lang=','format=','callback=','redirect=',
 '2024','2025','2026','2027','0000','123456','abcdef','ABCDEF','0123456789','ffffffff','00000000',
 'A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z'
];

// Representative training corpus (URL / JSON / GS1 / UUID / Wi-Fi / vCard / IT+EN text).
// The model is rebuilt deterministically from this at init on BOTH sides -> identical tables.
const RANS_CORPUS = [
 'https://github.com/noire342/beyond-code','https://www.google.com/search?q=qlyph+code','http://example.com/path/to/page?id=42&lang=it',
 'https://id.gs1.org/01/08001234567890/10/ABC123/21/987654','https://id.gs1.org/01/09521234543213','urn:uuid:550e8400-e29b-41d4-a716-446655440000',
 'WIFI:T:WPA;S:MyNetwork;P:secret123;;','mailto:lorenzo@qlyph.io','tel:+393331234567','https://qlyph.io/v3/docs',
 '{"t":"robot","id":"AGV-7","zone":"B4"}','{"type":"sensor","value":23.5,"status":"online"}','{"id":"AGV-12","data":{"zone":"A1","status":"ok"}}',
 '{"name":"Serie di prova","episode":48,"progress":1440}','{"url":"https://example.com/cover.jpg","title":"Episodio 1"}',
 'BEGIN:VCARD\nVERSION:3.0\nFN:Lorenzo Qlyph\nTEL:+393331234567\nURL:https://qlyph.io/v3\nEND:VCARD',
 'https://www.youtube.com/watch?v=dQw4w9WgXcQ','https://en.wikipedia.org/wiki/QR_code','https://amazon.it/dp/B08N5WRWNW',
 'https://api.example.com/v2/users/12345?format=json&limit=50','https://shop.example.com/product/item-987?ref=home',
 'the quick brown fox jumps over the lazy dog','pack my box with five dozen liquor jugs','sphinx of black quartz judge my vow',
 'la serie di prova con gli episodi della stagione','questo codice batte il qr e il datamatrix da ogni punto di vista',
 'https://github.com/noire342/beyond-code/releases/download/v2.0.0-beta.1/Beyond-Code.html',
 '0123456789','8001234567890','09521234543213','1234567890128','ABCDEF0123456789','550e8400e29b41d4a716446655440000',
 '{"t":"robot","id":"AGV-7","zone":"B4","status":"online","value":12.5}','{"key":"token","value":"abcdef0123456789"}',
 'https://id.gs1.org/01/08001234567890','https://id.gs1.org/01/09521234543213/17/261231','https://example.org/.well-known/security.txt',
 'index.html','style.css','app.js','main.ts','data.json','config.xml','image.png','photo.jpg','video.mp4','song.mp3','archive.zip',
 'https://docs.example.com/api/v1/reference','https://blog.example.com/2026/01/qr-vs-qlyph','https://example.com/login?redirect=/dashboard',
 'utente email telefono indirizzo città paese codice token versione etichetta categoria progresso episodio stagione serie anime manga',
 'user email phone address city country code token version label category progress episode season series anime manga',
 'https://www.example.com/','http://www.example.org/','https://sub.domain.example.co.uk/path?query=value&other=123',
 '{"type":"event","data":{"id":"evt-001","time":"2026-01-01T00:00:00Z"}}','{"status":"ok","value":true,"error":null}',
 'A1 B2 C3 D4 E5 F6 G7 H8 I9 J0','AGV-1 AGV-2 AGV-3 AGV-7 AGV-12','zone A1 zone B4 zone C2 zone D9',
 'https://github.com/','https://gitlab.com/','https://google.com/','https://youtube.com/','https://wikipedia.org/',
 '0000 1234 5678 9abc def0','ffffffff 00000000 0123456789 abcdef','2024 2025 2026 2027',
 'the and for with from this that you are was have not but all can will one out new old',
 'di del della il la le gli una per con non che sono come più anche questo questa serie episodio'
].join('\n');

const RANS_PROB_BITS = 12, RANS_TOTAL = 1 << RANS_PROB_BITS, RANS_L = 1 << 23;

// byte -> context class (16 classes). Class of a dict token = class of its last byte.
function ransByteClass(b){
 if(b>=48&&b<=57)return 1;          // digit
 if(b>=97&&b<=122)return 2;         // lowercase
 if(b>=65&&b<=90)return 3;          // uppercase
 if(b===47)return 4;                // /
 if(b===46)return 5;                // .
 if(b===45)return 6;                // -
 if(b===58)return 7;                // :
 if(b===34)return 8;                // "
 if(b===123||b===125)return 9;      // { }
 if(b===91||b===93)return 10;       // [ ]
 if(b===44)return 11;               // ,
 if(b===95)return 12;               // _
 if(b===63||b===61||b===38)return 13; // ? = &
 if(b===32)return 14;               // space
 return 15;                         // other
}
const RANS_NCTX = 16;

let RANS_MODEL = null;
function ransModel(){
 if(RANS_MODEL)return RANS_MODEL;
 const D = RANS_DICT.length;
 const ASYM = 256 + D + 1;           // literals + dict tokens + EOF
 const EOF = 256 + D;
 // token symbol -> context class it leaves behind
 const symClass = new Uint8Array(ASYM);
 for(let b=0;b<256;b++)symClass[b]=ransByteClass(b);
 for(let d=0;d<D;d++){const ph=RANS_DICT[d];symClass[256+d]=ransByteClass(ph.charCodeAt(ph.length-1));}
 symClass[EOF]=0;
 // greedy longest-match dictionary trie (simple: sorted by length desc)
 const dictSorted = RANS_DICT.map((p,i)=>({p,i})).sort((a,b)=>b.p.length-a.p.length);
 const tokenize=(bytes)=>{
  const toks=[];let i=0;const n=bytes.length;
  // decode bytes to string for matching (UTF-8 safe: match on byte level via latin1 view)
  let str='';for(let k=0;k<n;k++)str+=String.fromCharCode(bytes[k]);
  while(i<n){
   let matched=null;
   for(const {p,i:di} of dictSorted){
    if(p.length<=n-i&&str.startsWith(p,i)){matched={len:p.length,sym:256+di};break;}
   }
   if(matched){toks.push(matched.sym);i+=matched.len;}
   else{toks.push(bytes[i]);i++;}
  }
  toks.push(EOF);
  return toks;
 };
 // train counts
 const counts=[];for(let c=0;c<RANS_NCTX;c++)counts.push(new Float64Array(ASYM));
 const corpusBytes=new TextEncoder().encode(RANS_CORPUS);
 const toks=tokenize(corpusBytes);
 let ctx=0;
 for(const s of toks){counts[ctx][s]++;ctx=symClass[s];}
 // normalize each row to RANS_TOTAL with floor 1 (guarantees any symbol encodable in any ctx)
 const freq=[],cum=[];
 for(let c=0;c<RANS_NCTX;c++){
  const row=counts[c];let sum=0;for(let s=0;s<ASYM;s++)sum+=row[s];
  const f=new Uint16Array(ASYM).fill(1);let rem=RANS_TOTAL-ASYM;
  if(sum>0){
   const ideal=new Float64Array(ASYM),base=new Uint16Array(ASYM);let used=0;
   for(let s=0;s<ASYM;s++){ideal[s]=rem*row[s]/sum;base[s]=Math.floor(ideal[s]);used+=base[s];}
   let left=rem-used;
   const order=Array.from({length:ASYM},(_,s)=>s).sort((a,b)=>(ideal[b]-base[b])-(ideal[a]-base[a]));
   for(let s=0;s<ASYM;s++)f[s]+=base[s];
   for(let k=0;k<left;k++)f[order[k]]++;
  }else{
   const each=Math.floor(rem/ASYM);let left=rem-each*ASYM;
   for(let s=0;s<ASYM;s++)f[s]+=each;
   for(let s=0;s<left;s++)f[s]++;
  }
  const cu=new Uint16Array(ASYM);let acc=0;
  for(let s=0;s<ASYM;s++){cu[s]=acc;acc+=f[s];}
  freq.push(f);cum.push(cu);
 }
 // decoder lookup: slot -> symbol (per context)
 const slot2sym=[];
 for(let c=0;c<RANS_NCTX;c++){
  const lut=new Uint16Array(RANS_TOTAL);
  for(let s=0;s<ASYM;s++)for(let k=cum[c][s];k<cum[c][s]+freq[c][s];k++)lut[k]=s;
  slot2sym.push(lut);
 }
 RANS_MODEL={D,ASYM,EOF,symClass,freq,cum,slot2sym,tokenize,dictSorted};
 return RANS_MODEL;
}

// rANS encode a token sequence (processed in reverse). Returns Uint8Array stream.
// Canonical ryg_rans layout: [state:4B LE][renorm bytes reversed]. Decoder reads forward.
function ransEncodeTokens(toks){
 const M=ransModel();
 const renorm=[];let x=RANS_L;
 const ctxs=new Uint8Array(toks.length);let c=0;
 for(let i=0;i<toks.length;i++){ctxs[i]=c;c=M.symClass[toks[i]];}
 for(let i=toks.length-1;i>=0;i--){
  const s=toks[i],ctx=ctxs[i],f=M.freq[ctx][s],cu=M.cum[ctx][s];
  const xMax=((RANS_L>>>RANS_PROB_BITS)<<8)*f; // 2^19 * f
  while(x>=xMax){renorm.push(x&255);x>>>=8;}
  x=(Math.floor(x/f)*RANS_TOTAL+(x%f)+cu)>>>0;
 }
 const out=new Uint8Array(4+renorm.length);
 out[0]=x&255;out[1]=(x>>>8)&255;out[2]=(x>>>16)&255;out[3]=(x>>>24)&255;
 for(let i=0;i<renorm.length;i++)out[4+i]=renorm[renorm.length-1-i];
 return out;
}
function ransDecodeTokens(stream,maxSym=4096){
 const M=ransModel();
 let pos=4;
 let x=(stream[0]|(stream[1]<<8)|(stream[2]<<16)|(stream[3]<<24))>>>0;
 const toks=[];let ctx=0;
 for(let n=0;n<maxSym;n++){
  const slot=x&(RANS_TOTAL-1);
  const s=M.slot2sym[ctx][slot];
  const f=M.freq[ctx][s],cu=M.cum[ctx][s];
  x=(f*(x>>>RANS_PROB_BITS)+slot-cu)>>>0;
  while(x<RANS_L&&pos<stream.length){x=((x<<8)|stream[pos++])>>>0;}
  if(s===M.EOF)break;
  toks.push(s);ctx=M.symClass[s];
 }
 return toks;
}

// Public: encode arbitrary bytes -> compact rANS stream (lossless).
function ransMicroEncode(bytes){
 const M=ransModel();
 const toks=M.tokenize(bytes);
 return ransEncodeTokens(toks);
}
// Public: decode rANS stream -> original bytes.
function ransMicroDecode(stream,maxLen=65536){
 const M=ransModel();
 const toks=ransDecodeTokens(stream,Math.max(64,maxLen*2+16));
 const parts=[];let len=0;
 for(const s of toks){
  if(s<256){parts.push(s);len++;}
  else{const ph=M===null?null:RANS_DICT[s-256];for(let k=0;k<ph.length;k++){parts.push(ph.charCodeAt(k));len++;}}
  if(len>maxLen)throw Error('rANS overflow');
 }
 return new Uint8Array(parts);
}
// Cryptographic SHA-256 pin of the frozen rANS v1 dictionary + corpus (wire tag 0x04).
// Any change to RANS_DICT or RANS_CORPUS changes this digest and MUST bump the wire tag!
const RANS_MODEL_VERSION=1;
let _ransDigestHex=null;
async function ransCorpusSha256(){
 if(_ransDigestHex)return _ransDigestHex;
 const canon='RANS-V1\x1e'+RANS_DICT.join('\x00')+'\x1f'+RANS_CORPUS;
 const d=await sha(enc.encode(canon));
 _ransDigestHex=hex(d);
 return _ransDigestHex;
}
