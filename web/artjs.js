const names=['Notte stellata','L’urlo','Autoritratto di Van Gogh','Girasoli','Il bacio','Dama con l’ermellino',null,'Il ponte giapponese','American Gothic','Napoleone sulle Alpi','L’albero della vita','Ritratto di frutta','La lattaia','La camera di Arles',null,'Fuji rosso'];
// Gallery controls belong to the standalone browser edition.
const subjects=[0,1,2,3,4,5,7,8,9,10,11,12,13,15];
function prng(s){return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function sketch(index,seed,side=768){
 const c=document.createElement('canvas'),source=document.getElementById('motif'+index);
 c.width=c.height=side;c.dataset.subject=index;
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingQuality='high';
 ctx.drawImage(source,0,0,side,side);
 return c
}
// Shuffle bag. Only subject numbers are persisted, never user data.
let bag=[],lastSubject=-1;
try{let b=JSON.parse(localStorage.getItem('BeyondCode.art14.v3'));if(b&&Array.isArray(b.bag)&&b.bag.every(i=>subjects.includes(i))){bag=b.bag;lastSubject=b.last}}catch{}
function nextSubject(){
 if(!bag.length){
  bag=subjects.slice();
  for(let i=bag.length-1;i>0;i--){let j=rnd()%(i+1);[bag[i],bag[j]]=[bag[j],bag[i]]}
  if(bag[bag.length-1]===lastSubject)[bag[0],bag[bag.length-1]]=[bag[bag.length-1],bag[0]]
 }
 lastSubject=bag.pop();
 try{localStorage.setItem('BeyondCode.art14.v3',JSON.stringify({bag,last:lastSubject}))}catch{}
 return lastSubject
}
