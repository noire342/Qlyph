// Quick rANS sanity + benchmark
const {readFileSync}=require('node:fs');const {join}=require('node:path');
const A=join(__dirname,'../android/src/main/assets/beyondcode');
const code=readFileSync(join(A,'rans.js'),'utf8');
const api=new Function(code+'\nreturn {ransMicroEncode,ransMicroDecode,ransModel,RANS_DICT};')();
const {deflateRawSync}=require('node:zlib');
const enc=new TextEncoder();
const cases=[
 ['URL repo (39 ch)','https://github.com/noire342/beyond-code'],
 ['URL lungo (60 ch)','https://www.example.com/prodotti/scheda-tecnica?id=8001234567'],
 ['URL query (72 ch)','https://shop.example.com/product/item-987?ref=home&utm_source=qr&id=42'],
 ['JSON robot (38 ch)','{"t":"robot","id":"AGV-7","zone":"B4"}'],
 ['JSON robot lungo (80 ch)','{"t":"robot","id":"AGV-12","zone":"B4","status":"online","value":12.5,"ts":1741000}'],
 ['GS1 DL (44 ch)','https://id.gs1.org/01/08001234567890/10/ABC1'],
 ['UUID (45 ch)','urn:uuid:550e8400-e29b-41d4-a716-446655440000'],
 ['WiFi (33 ch)','WIFI:T:WPA;S:MyNetwork;P:secret123;;'],
 ['vCard (110 ch)','BEGIN:VCARD\nFN:Lorenzo Qlyph\nTEL:+393331234567\nURL:https://qlyph.io/v3\nNOTE:Qlyph FRAME Polar L=8\nEND:VCARD'],
 ['Testo IT (64 ch)','La serie di prova con gli episodi della stagione è completa al 90%'],
];
console.log('=== Dimensioni (byte reali, header escluso) ===');
let wins=0;
for(const [label,text] of cases){
 const raw=enc.encode(text);
 const rans=api.ransMicroEncode(raw);
 const back=api.ransMicroDecode(rans);
 const ok=Buffer.from(back).equals(Buffer.from(raw));
 const def=deflateRawSync(raw,{level:9});
 const prefixSaving=Math.max(...['https://www.','https://','http://','WIFI:T:WPA;S:','mailto:','tel:','https://id.gs1.org/01/','{"t":"','urn:uuid:'].filter(p=>text.startsWith(p)).map(p=>p.length),0);
 const prefLen=raw.length-prefixSaving+(prefixSaving?2:1);
 if(rans.length<Math.min(def.length,prefLen))wins++;
 console.log(`${ok?'OK ':'ERR'} ${label.padEnd(22)} raw=${String(raw.length).padStart(3)} prefisso=${String(prefLen).padStart(3)} deflate=${String(def.length).padStart(3)} rANS=${String(rans.length).padStart(3)}  (${(8*rans.length/raw.length).toFixed(2)} bit/ch)`);
 if(!ok){console.log('MISMATCH!',Buffer.from(back).toString(),text);process.exit(1);}
}
console.log(`rANS vince su ${wins}/${cases.length}\n`);
// Fuzz roundtrip
console.log('=== Fuzz roundtrip (3000 casi) ===');
let seed=12345;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const alphabets=['abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-._~:/?#[]@!$&\'()*+,;=%','àèéìòùÀÈÉÌÒÙ€£¥©®™ñçüöäß','0123456789abcdef','{"t":"robot","id":"AGV-7","zone":"B4"}https://github.com/'];
let fails=0;
for(let t=0;t<3000;t++){
 const len=1+Math.floor(rnd()*200);
 const ab=alphabets[Math.floor(rnd()*alphabets.length)];
 let s='';for(let i=0;i<len;i++)s+=ab[Math.floor(rnd()*ab.length)];
 const raw=enc.encode(s);
 const rans=api.ransMicroEncode(raw);
 const back=api.ransMicroDecode(rans);
 if(!Buffer.from(back).equals(Buffer.from(raw))){fails++;console.log('FAIL len',len,s.slice(0,50));if(fails>3)process.exit(1);}
}
// binary fuzz (raw bytes via latin1)
for(let t=0;t<1000;t++){
 const len=1+Math.floor(rnd()*150);
 const raw=new Uint8Array(len);for(let i=0;i<len;i++)raw[i]=Math.floor(rnd()*256);
 const back=api.ransMicroDecode(api.ransMicroEncode(raw));
 if(!Buffer.from(back).equals(Buffer.from(raw))){fails++;console.log('BIN FAIL',len);if(fails>3)process.exit(1);}
}
console.log(fails===0?'Tutti i roundtrip OK (4000 casi)':`${fails} FALLIMENTI`);
const M=api.ransModel();
console.log(`Modello: ${M.D} frasi dizionario, ${M.ASYM} simboli, ${16} contesti, ${(16*M.ASYM*2/1024).toFixed(1)} KiB tabelle (ricostruite, 0 trasmessi)`);
