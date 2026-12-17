// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Beyond Code v3 (BC03) offline studio controller.
function posePhoto(base,pct=100,pitch=0,yaw=0){
 if(pct===100&&!pitch&&!yaw)return base;
 const W=base.width,H=base.height,frame=canvasOf(W,H),ctx=frame.getContext('2d',{willReadFrequently:true});
 const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#2d3843');bg.addColorStop(1,'#8e6e5d');
 ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 const ar=base.getContext('2d').getImageData(0,0,W,H).data,im=ctx.getImageData(0,0,W,H),out=im.data;
 const rho=pct/100,a=pitch*Math.PI/180,b=yaw*Math.PI/180,cx=Math.cos(a),sx=Math.sin(a),cy=Math.cos(b),sy=Math.sin(b);
 for(let y=0;y<H;y++){
  let v0=((y+.5)/H-.5)/(rho*cx);
  for(let x=0,o=y*W*4;x<W;x++,o+=4){
   let u0=(((x+.5)/W-.5)/rho-sy*sx*v0)/cy,k=1/(1+(sy*u0-cy*sx*v0)/3.3);
   let X=(u0*k+.5)*W-.5,Y=(v0*k+.5)*H-.5;
   if(X<0||Y<0||X>=W-1||Y>=H-1)continue;
   let ix=X|0,iy=Y|0,j=(iy*W+ix)*4,fx=X-ix,fy=Y-iy;
   for(let q=0;q<3;q++,j++)out[o+q]=(1-fy)*(ar[j]*(1-fx)+ar[j+4]*fx)+fy*(ar[j+W*4]*(1-fx)+ar[j+W*4+4]*fx);
  }
 }
 ctx.putImageData(im,0,0);return frame;
}
function poseSettings(){return [+$('coverSize').value,+$('pitch').value,+$('yaw').value]}
async function packInBrowser(file,report){
 const direct=async()=>pack(new B(await file.arrayBuffer()),file.name,report);
 if(!window.Worker||file.size<200000||file.size>32*1048576)return direct();
 const text=$('pakoScript')?.textContent,defs=$('bcLibrary')?.textContent;
 if(!text||!defs)return direct();
 const runner="self.onmessage=async e=>{try{let f=e.data,r=await pack(new Uint8Array(await f.arrayBuffer()),f.name,progress=>postMessage({progress}));postMessage({result:r},[r.body.buffer,r.stream.buffer])}catch(e){postMessage({error:e.message})}}";
 const url=URL.createObjectURL(new Blob([text,'\n;',defs,'\n;',runner],{type:'text/javascript'}));
 let worker,watchdog;
 try{
  worker=new Worker(url);
  const result=await new Promise((ok,fail)=>{
   // Inactivity watchdog: some runtimes (headless virtual-time, hardened WebViews) freeze
   // dedicated Workers. Fall back to main-thread packing rather than hanging on a silent
   // worker. Reset on every progress message so a slow-but-alive worker is never interrupted.
   const arm=()=>{clearTimeout(watchdog);watchdog=setTimeout(()=>fail(Error('Worker timeout')),Math.max(15000,Math.ceil(file.size/1024)*2))};
   arm();
   worker.onmessage=({data})=>{if(data.progress){arm();report(data.progress)}else if(data.error)fail(Error(data.error));else ok(data.result)};
   worker.onerror=e=>{e.preventDefault();fail(Error('Worker'))};
   worker.postMessage(file);
  });
  clearTimeout(watchdog);
  return result;
 }catch{clearTimeout(watchdog);report('Analisi locale…');return direct()}
 finally{worker?.terminate();URL.revokeObjectURL(url)}
}
async function looksLikeCode(file){
 if(!file||file.size<95)return false;
 const a=new B(await file.slice(0,128).arrayBuffer()), v=view(a);
 if(v.getUint32(0)!==0x89504e47)return false;
 if(isDenseHeader(a))return true;
 return a[24]===4&&a[25]===3&&v.getUint32(33)===48&&a[83]===66&&a[84]===67&&(a[85]===3||a[85]===4);
}
async function receiveFiles(files,drop=false){
 if(!files.length||busy)return;
 if(page==='read'||await looksLikeCode(files[0])){
  if(page!=='read')switchPage('read');
  return task(()=>ingest(files));
 }
 if(drop)switchPage('make');
 return task(()=>loadPayload(files[0]));
}
const $=id=>document.getElementById(id);
const icons={create:'M12 5v14M5 12h14',scan:'M3 9V5a2 2 0 0 1 2-2h4M15 3h4a2 2 0 0 1 2 2v4M3 15v4a2 2 0 0 0 2 2h4M21 15v4a2 2 0 0 1-2 2h-4M2 12h20',lab:'M9 3h6M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3M8 13h8',help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4 3q-1 .6-1 2M12 17v.2',doc:'M6 2h8l5 5v13q0 2-2 2H6q-2 0-2-2V4q0-2 2-2M14 2v6h5M8 12h7M8 16h5',upload:'M12 16V3m-5 5 5-5 5 5M3 15v4q0 2 2 2h14q2 0 2-2v-4',download:'M12 3v13m-5-5 5 5 5-5M3 16v3q0 2 2 2h14q2 0 2-2v-3',static:'M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 4a6 6 0 1 1-6 6 6 6 0 0 1 6-6zm0 4a2 2 0 1 0 2 2 2 2 0 0 0-2-2z',lock:'M8 10V7a4 4 0 1 1 8 0M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2M12 14v3',photo:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M3 16l5-5 3 3 4-5 6 7M9 7h.5',camera:'M3 6h4l2-3h6l2 3h4q1 0 1 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 1-2M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',minus:'M5 12h14',plus:'M12 5v14M5 12h14',full:'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6',close:'M5 5l14 14M19 5 5 19'};
document.querySelectorAll('[data-i]').forEach(n=>{n.outerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[n.dataset.i]+'"/></svg>'});
const rnd=()=>crypto.getRandomValues(new Uint32Array(1))[0], fmt=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KiB':(n/1048576).toFixed(2)+' MiB';
let pkg, edition=rnd(), model, page='make', busy=false, collector=new Collector(), answer, latestURL, zoom=1, centerX, centerY, drag;
let companion=null, sliderTimer, labFile=null, labModel=null;
const out=$('output');
const meta=[
 ['Qlyph · Il codice ottico universale.','Auto-scaling 27×11 / 17×17 → 748×748 · Cornice Ortogonale Chirale D4, Polar CA-SCL L=8, QC-LDPC & Anti-Quishing ECDSA P-256.'],
 ['Ripristina da PNG o foto Qlyph.','Carica il PNG originale oppure una o più foto (supporta riflessi vetro/selfie, rotazione 360° e fusione coerente Soft-LLR).'],
 ['Laboratorio Foto-di-Foto Qlyph.','Simula doppia cattura JPEG 4:2:0, prospettiva 40°, blur, ombre e angoli tagliati.']
];
const msg=t=>{$('feedback').textContent=t;$('feedback').hidden=!t};
async function task(fn){
 if(busy)return;busy=true;msg('');
 const controls=[...document.querySelectorAll('button,select,input[type=range],#twice,#badLight,#cropCorner')].filter(x=>!x.disabled);
 controls.forEach(x=>x.disabled=true);
 try{await fn()}catch(e){console.error(e);msg(e.message||'Operazione non riuscita.');if(page==='lab')labResult('Prova interrotta',e.message,false);if(page==='read')$('scanTitle').textContent='Controlla l’immagine'}
 finally{controls.forEach(x=>x.disabled=false);busy=false;$('get').disabled=!answer;$('saveLabel').textContent='Scarica PNG';$('save').disabled=!model}
}
function switchPage(p){
 if(busy||!pkg)return;
 msg('');page=p;const ix=['make','read','lab'].indexOf(p);
 $('title').textContent=meta[ix][0];$('subtitle').textContent=meta[ix][1];
 document.querySelectorAll('[data-page]').forEach(b=>{const on=b.dataset.page===p;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);$(b.dataset.page+'Panel').hidden=!on});
 $('tools').hidden=p!=='make';$('stage').hidden=$('caption').hidden=p==='read';$('scan').hidden=p!=='read';
 $('boardHead').hidden=p==='read';$('nextLabel').textContent=p==='lab'?'Azzera difetti':model?.dense&&!model.dual?'Prova il PNG':'Prova foto';
 if(p==='lab'){simulate();previewAdjust()}if(p==='make'){render(true)}
}
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>switchPage(b.dataset.page));
$('help').onclick=()=>$('guide').showModal();$('close').onclick=()=>$('guide').close();
function redundancy(){const v=$('rate').value;return v==='auto'?null:+v}
function profilePref(){return $('profile').value}
function shapePref(){return $('shape')?.value||'auto'}
function authPref(){return $('authMode')?.value||'none'}
const canReduce=p=>!p.quick&&layout(p,null,'auto').dense&&/\.nyabk$/i.test(p.name)&&!isPartialName(p.name);
function redraw(){
 const l=model=dualImage(pkg,redundancy(),companion,profilePref(),shapePref());
 $('dualPanel').hidden=!canReduce(pkg);
 $('photoNote').hidden=!l.dual;
 $('modeHint').textContent=l.dual?'Qlyph Dual · Ottico + PNG':l.dense?'Qlyph Dense PNG':l.strip?'Qlyph STRIP · Barcode 5G':l.nano?'Qlyph NANO · 5G Polar':'Qlyph MACRO · Ottico';
 $('archiveStat').textContent=pkg.quick?(pkg.label+' · '+pkg.packedLength+' B'):(codecLabel[pkg.mode]+' · '+fmt(pkg.packedLength)+' compressi');
 $('fileStat').textContent=pkg.quick?(pkg.size+' caratteri/byte → '+pkg.packedLength+' B codificati'):(pkg.packedLength===pkg.size?'Dimensioni originali':'Risparmio '+(100*(1-pkg.packedLength/pkg.size)).toFixed(1).replace('.',',')+'%'+(pkg.nestedCount?' · '+pkg.nestedCount+' flussi ricostruiti':''));
 const opt=l.copy?.board||(!l.dense?l:null);
 if(opt&&opt.nano){
  $('chosen').textContent=COLOR_NAMES[opt.colorMode]+' · Polar 5G CA-SCL L=8';
  $('benchStat').textContent='Griglia '+opt.w+'×'+opt.h+' mod ('+opt.payload.length+'/'+opt.polarCap+' B) · '+(opt.strip?'7,7× più piccolo di EAN-13 (fascia slim!)':opt.w===21?'7,5× più piccolo di EAN-13 / < QR V1':'Auto-scaled · batte QR & DataMatrix');
 }else if(opt){
  const qrX=(pkg.size/2953).toFixed(1).replace('.',',');
  $('chosen').textContent=COLOR_NAMES[opt.colorMode]+' · LDPC '+LDPC_RATE_NAMES[opt.ldpcRate];
  $('benchStat').textContent='Griglia '+opt.w+'×'+opt.h+' ('+opt.cols+'×'+opt.rows+' tile) · '+qrX+'× QR V40 (dati reali)';
 }else{
  $('chosen').textContent='Dense PNG '+l.bits+' bit/pixel';
  $('benchStat').textContent='Carrier digitale lossless '+l.w+'×'+l.h+' px · '+fmt(l.bytesPNG);
 }
 $('fileGuide').textContent=l.dual?'Il PNG da '+fmt(l.bytesPNG)+' contiene tutto il backup. Una foto legge lo strato BC03 ad alto contrasto.':
  l.dense?'File sopra la soglia ottica (~100 KiB compressi): usa il PNG lossless da '+fmt(l.bytesPNG)+'.':
  l.nano?'Micro-codice BC03-NANO con Codici Polari 5G CA-SCL List-8, Walsh-Hadamard RM(16,5) e piloti Fibonacci. Fotografia istantanea anche in B&W!':
  (isPartialName(pkg.name)?'Questa è già una copia parziale. ':'')+'Fotografabile anche da foto-di-foto, luci difficili, inclinazione 40° o angolo tagliato.';
 if(l.dual){
  $('photoStats').textContent=companion.summary+'.';
  $('photoTip').textContent='Strato BC03 '+COLOR_NAMES[companion.board.colorMode]+' ('+companion.board.w+'×'+companion.board.h+' mod).';
 }
 $('nextLabel').textContent=l.dense&&!l.dual?'Prova il PNG':'Prova foto';
 $('artName').textContent=opt?(opt.strip?('Qlyph STRIP · '+opt.w+'×'+opt.h):opt.nano?('Qlyph NANO · '+opt.w+'×'+opt.h):('Qlyph · '+COLOR_NAMES[opt.colorMode])):'Qlyph · PNG Denso';
 render(true);
}
function render(reset=false){
 if(!model||page!=='make')return;
 const {w,h,scale}=model;
 if(reset){zoom=1;centerX=w/2;centerY=h/2}
 const span=w/zoom, high=Math.min(h,span*h/w);
 centerX=Math.max(span/2,Math.min(w-span/2,centerX));centerY=Math.max(high/2,Math.min(h-high/2,centerY));
 let width=Math.min(1860,Math.max(960,Math.round($('mount').clientWidth*2)));
 if(!model.dense&&zoom===1)width=Math.ceil(width/w)*w;
 if(document.fullscreenElement&&span<width)width=Math.max(1,Math.floor($('mount').clientWidth*devicePixelRatio/span))*Math.round(span);
 out.width=width;out.height=Math.round(width*high/span);
 model.paint(out,centerX-span/2,centerY-high/2,span);
 out.classList.toggle('pan',zoom>1);$('fit').textContent=Math.round(zoom*100)+'%';
 $('dims').textContent=w*scale+' × '+h*scale+' px · '+(model.dense?model.bits+' bit/px':model.nano?(w+'×'+h+' mod · Polar 5G L=8'):(model.cols+'×'+model.rows+' tile · LDPC '+LDPC_RATE_NAMES[model.ldpcRate]));
 $('badge').textContent=model.dual?'Qlyph Dual':model.dense?'Qlyph Dense':model.strip?('Qlyph STRIP · '+w+'×'+h):model.nano?('Qlyph NANO · '+w+'×'+h):'Qlyph · Foto-di-Foto';
}
function zoomBy(f){if(page!=='make'||!model)return;zoom=Math.max(1,Math.min(Math.max(4,model.cols*1.4),zoom*f));render()}
$('plus').onclick=()=>zoomBy(1.5);$('minus').onclick=()=>zoomBy(1/1.5);$('fit').onclick=()=>render(true);
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('board').requestFullscreen()}catch{msg('Schermo intero non disponibile.')}};
document.addEventListener('fullscreenchange',()=>requestAnimationFrame(()=>render()));
out.onwheel=e=>{if(page==='make'&&!e.ctrlKey){e.preventDefault();zoomBy(e.deltaY>0?.8:1.25)}};
out.onpointerdown=e=>{if(page!=='make'||zoom<=1)return;out.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,a:centerX,b:centerY}};
let scheduled=false;
out.onpointermove=e=>{if(!drag)return;const k=model.w/zoom/out.clientWidth;centerX=drag.a+(drag.x-e.clientX)*k;centerY=drag.b+(drag.y-e.clientY)*k;if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;render()})}};
out.onpointerup=out.onpointercancel=out.onlostpointercapture=()=>drag=null;
 $('rate').onchange=()=>redraw();
$('profile').onchange=()=>redraw();
$('shape').onchange=()=>redraw();
$('authMode').onchange=()=>{const v=$('quickText').value.trim();if(v&&!busy)task(()=>loadQuickText(v));};
$('photoMode').onchange=()=>task(async()=>{
 const budget=+$('photoMode').value;
 try{
  if(budget){
   requireOk(pkg.size<=photoInputLimit,'La copia fotografica supporta archivi fino a 64 MiB.');
   $('saveLabel').textContent='Preparazione copia BC03…';
  }
  const next=budget?await photoCopy(pkg,await unpackOriginal(),budget,profilePref()):null;
  if(budget&&!next)throw Error('Libreria troppo grande o formato non supportato per Dual.');
  companion=next&&{...next,budget};
  redraw();
 }finally{$('photoMode').value=String(companion?.budget||0)}
});
$('next').onclick=()=>{if(page==='make')switchPage('lab');else{$('blur').value=1.2;$('tilt').value=4;$('twice').checked=true;$('badLight').checked=$('cropCorner').checked=false;$('coverSize').value=100;$('pitch').value=$('yaw').value=0;$('loss').value=0;simulate();previewAdjust()}};
$('testPng').onclick=()=>task(async()=>saveBlob(await labModel.png(),'BeCode-BC03-Prova-'+hex(pkg.id).slice(0,8)+'.png'));
async function loadPayload(file,example=false){
 requireOk(file.size<=cap,'Supporto fino a 500 MiB.');
 $('saveLabel').textContent='Analisi e compressione…';await delay();
 const p=await packInBrowser(file,s=>$('saveLabel').textContent=s);
 const copy=example?await photoCopy(p,new B(await file.arrayBuffer()),16384):null;
 pkg=p;edition=rnd();companion=copy&&{...copy,budget:16384};$('photoMode').value=copy?'16384':'0';
 $('name').textContent=file.name;$('size').textContent=fmt(p.size)+' · Cambia file';
 redraw();
}
async function loadQuickText(txt){
 const p=await packQuickText(txt,authPref());
 pkg=p;edition=rnd();companion=null;$('photoMode').value='0';
 $('name').textContent=p.quick?p.label:p.name;$('size').textContent=p.size+' B · Auto-scaled';
 redraw();
}
let quickTimer;
$('quickText').oninput=()=>{
 const val=$('quickText').value;
 clearTimeout(quickTimer);
 if(!val.trim())return;
 quickTimer=setTimeout(()=>{if(!busy)task(()=>loadQuickText(val))},90);
};
document.querySelectorAll('.chip[data-q]').forEach(btn=>btn.onclick=()=>{
 const v=btn.dataset.q;
 if(btn.dataset.s)$('shape').value=btn.dataset.s;
 $('quickText').value=v;
 task(()=>loadQuickText(v));
});
function demo(){return loadPayload(new File([syntheticNya()],'Nyanime-demo.pb'))}
$('demo').onclick=()=>task(()=>loadPayload(new File([dualExample()],'Nyanime-demo.nyabk'),true));
$('choose').onclick=()=>$('source').click();
$('source').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)receiveFiles([f])};
function saveBlob(blob,name){
 const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
 $('save').onclick=()=>task(async()=>{
 $('saveLabel').textContent='Esportazione…';await delay();
 const png=await model.png(p=>$('saveLabel').textContent='Esportazione '+Math.floor(100*p)+'%');
 saveBlob(png,(model.dual?'Qlyph-Dual-':model.strip?'Qlyph-STRIP-':model.nano?'Qlyph-NANO-':'Qlyph-')+hex(pkg.id).slice(0,8)+'.png');
});
function state(){
 const c=collector;$('fraction').textContent=c.have+' / '+(c.k||'—');$('bar').style.width=(c.k?100*c.have/c.k:0)+'%';
 $('scanId').textContent=c.id?'ID  '+c.id.slice(0,16):'';
 $('get').disabled=!answer||busy;$('restored').hidden=$('convert').hidden=!answer;
 if(answer){
  $('partialNotice').hidden=!isPartialName(answer.name);
  $('recoveredName').textContent=answer.name+' · '+fmt(answer.file.length);
  $('digest').textContent=hex(answer.digest);
  const showTxt=typeof answer.text==='string'&&answer.text.length>0;
  $('decodedTextWrap').hidden=!showTxt;
  if(showTxt)$('decodedText').textContent=answer.text;
  const tb=$('trustBadge');
  if(answer.auth){
   tb.hidden=false;
   const dom=answer.auth.domain?(' · Dominio: '+answer.auth.domain):'';
   if(answer.auth.status==='verified'){
    tb.className='trustBadge ok';
    tb.textContent='✓ FIRMA VERIFICATA ('+answer.auth.scheme+' · '+answer.auth.issuer+' · ID '+answer.auth.keyId+dom+')';
   }else if(answer.auth.status==='expired'){
    tb.className='trustBadge bad';
    tb.textContent='⚠ FIRMA SCADUTA — POSSIBILE REPLAY ('+answer.auth.scheme+' · ID '+answer.auth.keyId+dom+')';
   }else if(answer.auth.status==='invalid'){
    tb.className='trustBadge bad';
    tb.textContent='⚠ FIRMA NON VALIDA — POSSIBILE QUISHING / MANOMISSIONE ('+answer.auth.scheme+' · ID '+answer.auth.keyId+dom+')';
   }else{
    tb.className='trustBadge warn';
    tb.textContent='ℹ Firmato con chiave non in trust store ('+answer.auth.scheme+' · ID '+answer.auth.keyId+dom+')';
   }
  }else if(answer.domain){
   tb.hidden=false;tb.className='trustBadge warn';
   tb.textContent='⚠ Link non firmato · Verifica dominio prima di aprire: '+answer.domain;
  }else{tb.hidden=true;}
 }else{$('decodedTextWrap').hidden=true;$('trustBadge').hidden=true;}
}
$('copyText').onclick=async()=>{if(answer?.text)try{await navigator.clipboard.writeText(answer.text);$('copyText').textContent='Copiato!';setTimeout(()=>$('copyText').textContent='Copia testo recuperato',1400)}catch{}};
$('convert').onclick=()=>{if(!answer)return;const f=new File([answer.file],answer.name);switchPage('make');task(()=>loadPayload(f))};
$('sampleRead').onclick=()=>task(async()=>{
 if(answer)return;
 const source=await pack(syntheticNya(),'Nyanime-demo.pb'), m=optical(source,layout(source,null,'c4'));
 const photo=await captureSeries(m,1440,6,1.5,true,{badLight:false,cropCorner:false});
 await ingest([photo],true);$('sampleRead').hidden=true;
});
$('reset').onclick=()=>{
 $('sampleRead').hidden=false;collector=new Collector();answer=null;state();msg('');
 $('scanTitle').textContent='In attesa di un’immagine';$('scanText').textContent='Trascina qui un PNG BC03 oppure una foto (o più scatti).';
 $('details').textContent='Carica l’immagine per iniziare.';$('shot').removeAttribute('src');$('shot').hidden=true;$('scan').querySelector('svg').removeAttribute('hidden');
 if(latestURL)URL.revokeObjectURL(latestURL);latestURL='';
};
$('get').onclick=()=>{if(answer)saveBlob(new Blob([answer.file],{type:'application/octet-stream'}),answer.name)};
async function ingest(files,example=false){
 if(!example)$('sampleRead').hidden=true;
 if(answer){msg('Usa “Ricomincia” prima di caricare un altro file.');return}
 if(files.length>1&&!collector.id){
  const native=[],photos=[];
  for(const file of files)(await looksLikeCode(file)?native:photos).push(file);
  files=native.concat(photos);
 }
 let failures=0, c=collector, old=c.have, other=c.other, duplicates=c.dupes, lastError='', photoFiles=[];
 for(let i=0;i<files.length;i++){
  const file=files[i];
  $('scanTitle').textContent='Immagine '+(i+1)+' di '+files.length;
  $('scanText').textContent='Decodifica Qlyph…';await delay();
  try{
   const extreme=!!($('extremeRead')&&$('extremeRead').checked);
   const res=await scanFile(file,c,f=>{$('details').textContent='Lettura '+Math.round(100*f)+'%';state()},{extreme});
   if(!res.native)photoFiles.push(file);
   if(!res.found)failures++;
   if(latestURL)URL.revokeObjectURL(latestURL);latestURL='';
   $('shot').hidden=true;$('scan').querySelector('svg').removeAttribute('hidden');
   if(!res.native&&file.size<20000000){latestURL=URL.createObjectURL(file);$('shot').src=latestURL;$('shot').hidden=false;$('scan').querySelector('svg').setAttribute('hidden','')}
  }catch(e){lastError=e.message;failures++}
  state();if(c.k&&c.have===c.k)break;
 }
 if(!(c.k&&c.have===c.k)&&photoFiles.length>=2&&typeof scanFilesBurst==='function'){
  $('scanTitle').textContent='Super-risoluzione multi-scatto…';
  $('scanText').textContent='Allineamento Fourier-Mellin di '+photoFiles.length+' foto…';await delay();
  try{await scanFilesBurst(photoFiles,c,f=>{$('details').textContent='Burst SR '+Math.round(100*f)+'%';state()});}catch(_){}
  state();
 }
 if(c.k&&c.have===c.k){
  $('scanTitle').textContent='Verifica SHA-256…';$('details').textContent='Ricostruzione Cauchy e decompressione…';
  answer=await c.recover();
  const partial=isPartialName(answer.name);
  $('scanTitle').textContent=partial?'Copia parziale verificata':'File identico verificato';
  $('scanText').textContent=partial?'Recuperata la copia ottica BC03 dalla foto. Conserva il PNG originale per il backup integrale.':'Contenuto ricostruito byte per byte con SHA-256 identico.';
  $('details').textContent=c.nano?('BC03-NANO · Polar 5G CA-SCL L='+(c.errors||1)+' · RM(16,5) verificato.'):(c.have.toLocaleString('it-IT')+' blocchi utili · '+(c.digital?(c.rejected||0)+' scartati.':c.errors+' iterazioni LDPC.'));state();
 }else{
  $('scanTitle').textContent=c.have?'Recupero parziale — aggiungi un altro scatto':'Nessun blocco leggibile';
  $('scanText').textContent=c.have?'Mancano '+(c.k-c.have)+' blocchi: carica un’altra foto da angolazione diversa per completarli!':'Inquadra almeno 3 fari circolari e assicurati che il codice sia abbastanza risoluto.';
  $('details').textContent=(c.have-old)+' nuovi · '+(c.dupes-duplicates)+' ridondanti · '+(c.other-other)+' altri archivi.'+(failures?' Foto illeggibili: '+failures+'.':'')+(lastError?' '+lastError:'');
 }
}
$('import').onclick=()=>$('pictures').click();$('camera').onclick=()=>$('cameraInput').click();
for(let id of ['pictures','cameraInput'])$(id).onchange=e=>{const f=Array.from(e.target.files);e.target.value='';if(f.length)task(()=>ingest(f))};
window.addEventListener('dragover',e=>e.preventDefault());window.addEventListener('drop',e=>{e.preventDefault();const f=Array.from(e.dataTransfer.files);if(f.length&&!busy)receiveFiles(f,true)});
window.addEventListener('paste',e=>{if(page==='read'&&e.clipboardData.files.length)task(()=>ingest(Array.from(e.clipboardData.files)))});
function labResult(t,info,ok){$('testTitle').textContent=t;$('testInfo').textContent=info;$('testTitle').className=ok==null?'':ok?'ok':'alert'}
function canvasOf(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function emptyBlob(n){const z=new Blob([new B(Math.min(n,1048576))]),p=[];for(let i=0;i<n;i+=z.size)p.push(z.slice(0,Math.min(z.size,n-i)));return new Blob(p)}
function asJpeg(c,q){return new Promise((ok,fail)=>c.toBlob(b=>b?ok(b):fail(Error('JPEG non disponibile.')),'image/jpeg',q))}
async function capturePass(input,sw,angle,blur,tilt,q,noise,opts={}){
 const sh=Math.round(input.height*sw/input.width);
 const screen=canvasOf(sw,sh), ctx=screen.getContext('2d',{willReadFrequently:true});
 ctx.imageSmoothingQuality='high';ctx.drawImage(input,0,0,sw,sh);
 const arr=ctx.getImageData(0,0,sw,sh), src=arr.data, warped=ctx.createImageData(sw,sh), pix=warped.data;
 let seed=noise|0;
 const cm=opts.badLight?[[0.92,0.12,0.04],[0.08,0.86,0.10],[0.03,0.11,0.74]]:[[1,0,0],[0,1,0],[0,0,1]];
 const shadow=!!opts.badLight, glare=!!opts.cropCorner;
 for(let y=0;y<sh;y++){
  const t=y/sh, sc=1-Math.abs(tilt)*(tilt<0?1-t:t), off=sw*(1-sc)*.47;
  const sy=Math.max(0,Math.min(sh-1.0001,(tilt>0?t*(1-tilt):t)*sh/sc)), iy=sy|0, ty=sy-iy;
  const bright=1-.07*t+.02*Math.sin(t*313+noise);
  for(let x=0,j=y*sw*4;x<sw;x++,j+=4){
   const sx=(x-off)/sc, ix=sx|0;
   if(ix<0||ix>=sw-1){pix[j]=36;pix[j+1]=36;pix[j+2]=42;pix[j+3]=255;continue}
   const tx=sx-ix, k=(iy*sw+ix)*4, u=k+sw*4;
   seed=(Math.imul(seed,1664525)+1013904223)|0;
   let fl=Math.max(0,1-7*((x/sw-.4)**2+(t-.3)**2))*12+((seed>>>24)-128)*.035+4;
   if(glare){const d2=(x/sw-.62)**2+(t-.55)**2;if(d2<.012)fl+=240*(1-d2/.012)}
   const shMul=shadow?(x/sw<.52?0.42:1.05):1.0;
   const rgb=[0,0,0];
   for(let b=0;b<3;b++){
    const top=src[k+b]*(1-tx)+src[k+4+b]*tx, bot=src[u+b]*(1-tx)+src[u+4+b]*tx;
    rgb[b]=((1-ty)*top+ty*bot)*bright*shMul;
   }
   for(let b=0;b<3;b++)pix[j+b]=Math.max(0,Math.min(255,cm[b][0]*rgb[0]+cm[b][1]*rgb[1]+cm[b][2]*rgb[2]+fl));
   pix[j+3]=255;
  }
 }
 ctx.putImageData(warped,0,0);
 const rot=angle*Math.PI/180, co=Math.abs(Math.cos(rot)), si=Math.abs(Math.sin(rot));
 const w=Math.ceil(sw*co+sh*si)+16, h=Math.ceil(sh*co+sw*si)+16;
 const frame=canvasOf(w,h), cx=frame.getContext('2d');
 cx.fillStyle='#242737';cx.fillRect(0,0,w,h);cx.translate(w/2,h/2);cx.rotate(rot);
 if(blur)cx.filter='blur('+blur+'px)';
 cx.drawImage(screen,-sw/2,-sh/2);
 return asJpeg(frame,q);
}
async function captureSeries(m,width,angle,blur,double,opts={},pct=100,pitch=0,yaw=0){
 const w=m.dual?Math.min(m.w,4096):Math.max(m.w*4,Math.floor(Math.max(width,2200)/m.w)*m.w);
 const base=canvasOf(w,Math.round(w*m.h/m.w));
 if(m.dual){
  const bmp=await createImageBitmap(await m.png(),{resizeWidth:w,resizeHeight:base.height,resizeQuality:'high'});
  try{base.getContext('2d').drawImage(bmp,0,0)}finally{bmp.close()}
 }else m.paint(base);
 if(opts.cropCorner){
  const ctx=base.getContext('2d');ctx.fillStyle='#242737';
  ctx.fillRect(w*0.80,base.height*0.80,w*0.20,base.height*0.20);
 }
 const one=await capturePass(posePhoto(base,pct,pitch,yaw),width,angle,blur,.06,.86,129,opts);
 if(!double)return one;
 const first=await createImageBitmap(one);
 try{return await capturePass(first,Math.floor(width*.91),-3.5,.65,-.048,.79,777,{})}finally{first.close()}
}
function resetTest(){
 const [cov,x,y]=poseSettings();$('coverNum').textContent=cov+'%';$('pitchNum').textContent=x+'°';$('yawNum').textContent=y+'°';$('poseLabel').textContent=cov+'% · '+x+'° · '+y+'°';
 $('lossNum').textContent=$('loss').value+'%';clearTimeout(sliderTimer);labFile=null;$('photoSave').hidden=true;
 $('blurNum').textContent=(+$('blur').value).toFixed(1)+' px';$('tiltNum').textContent=$('tilt').value+'°';
 if(model.dense&&!model.dual){
  $('badge').textContent='Dense · PNG';$('dims').textContent=model.w+' × '+model.h+' px · '+fmt(model.bytesPNG);
  labResult('Verifica PNG','Legge direttamente i pixel lossless del PNG generato.');return;
 }
 $('badge').textContent=$('twice').checked?'Foto-di-Foto (2× JPEG)':'Foto singola (1× JPEG)';
 const b=model.copy?.board||model;
 $('dims').textContent=(model.dual?'Dual BC03 · ':b.nano?'BC03-NANO · ':'BC03 · ')+COLOR_NAMES[b.colorMode]+' · '+(b.nano?(b.w+'×'+b.h+' mod · Polar 5G'):(b.cols+'×'+b.rows+' tile'));
 labResult('Pronto per la prova','Il decoder riceverà solo il JPEG finale degradato.');
}
function simulate(){
 resetTest();labModel=model;
 out.classList.remove('pan');out.width=960;out.height=Math.round(960*model.h/model.w);labModel.paint(out);
 const d=model.dense&&!model.dual;
 $('photoControls').hidden=$('try').hidden=d;$('stress').hidden=!model.dense;
 $('verify').classList.toggle('secondary',!d);
 $('labHeading').textContent=d?'Verifica PNG Denso':model.dual?'Test Dual (Foto + PNG)':'Laboratorio Foto-di-Foto';
 $('labHint').textContent=d?'Verifica il recupero del PNG lossless anche con danno simulato.':'Simula una doppia fotografia JPEG 4:2:0 e verifica il recupero byte-for-byte.';
 $('verifyText').textContent=d?'Genera e verifica PNG':'Verifica anche il PNG lossless';
 const side=(model.copy?.board||model).w;
 if(!d&&side>280&&+$('resolution').value<2160)$('resolution').value=side>480?'3200':'2160';
}
function previewAdjust(){
 if(model.dense&&!model.dual)return;
 resetTest();
 const a=+$('tilt').value, r=a*Math.PI/180, co=Math.abs(Math.cos(r)), si=Math.abs(Math.sin(r));
 const w=880, h=Math.round(880*model.h/model.w), base=canvasOf(w,h);
 labModel.paint(base);
 if($('cropCorner').checked){const cx=base.getContext('2d');cx.fillStyle='#242737';cx.fillRect(w*.8,h*.8,w*.2,h*.2)}
 out.width=Math.ceil(co*w+si*h);out.height=Math.ceil(co*h+si*w);
 const d=out.getContext('2d');d.fillStyle='#242737';d.fillRect(0,0,out.width,out.height);d.translate(out.width/2,out.height/2);d.rotate(r);
 d.filter='blur('+(+$('blur').value*w/+$('resolution').value)+'px)';
 d.drawImage(posePhoto(base,...poseSettings()),-w/2,-h/2,w,h);
 $('badge').textContent='Anteprima dei difetti';
}
for(let id of ['blur','tilt','twice','badLight','cropCorner','resolution','coverSize','pitch','yaw'])$(id).oninput=()=>{resetTest();sliderTimer=setTimeout(()=>{if(page==='lab'&&!busy)previewAdjust()},100)};
$('photoSave').onclick=()=>{if(labFile)saveBlob(labFile,'BeCode-Scatto-'+($('twice').checked?2:1)+'.jpg')};
$('try').onclick=()=>task(async()=>{
 resetTest();const two=$('twice').checked;
 const opts={badLight:$('badLight').checked,cropCorner:$('cropCorner').checked};
 labResult('Simulazione ottica…','Prospettiva, 2× JPEG 4:2:0, sfocatura, luce e ricampionamento.');await delay();
 labFile=await captureSeries(labModel,+$('resolution').value,+$('tilt').value,+$('blur').value,two,opts,...poseSettings());
 const bmp=await createImageBitmap(labFile);
 out.width=bmp.width;out.height=bmp.height;out.getContext('2d').drawImage(bmp,0,0);bmp.close();
 $('photoSave').hidden=false;$('badge').textContent=two?'Foto-di-Foto simulata':'Foto singola simulata';
 $('dims').textContent='JPEG · '+out.width+' × '+out.height+' px';
 const c=new Collector();labResult('Decodifica BC03…','Unmixing locale 3×3, Wiener semi-blind e QC-LDPC.');await delay();
 const t0=performance.now();
 const res=await scanFile(labFile,c,()=>{});
 const ms=Math.round(performance.now()-t0);
 const expected=labModel.copy?.pkg||pkg;
 const wantK=labModel.copy?.board?.k||labModel.k;
 if(!c.k||c.have!==c.k||(!c.nano&&c.shortId!==expected.shortId)){
  labResult('Recupero incompleto',c.have+' di '+(c.k||wantK)+' blocchi utili ('+ms+' ms). Aumenta la risoluzione o passa a Tetraedro 4 colori.',false);return;
 }
 const rec=await c.recover(), original=labModel.copy?.file||await unpackOriginal();
 requireOk(original.length===rec.file.length&&original.every((v,i)=>rec.file[i]===v),'Confronto fallito');
 labResult(isPartialName(rec.name)?'Copia parziale identica, byte per byte':'File identico, byte per byte!',
  c.nano?('BC03-NANO '+res.grid+'×'+res.grid+' · Polar 5G CA-SCL L='+(res.polarList||1)+(res.deblurred?' · Wiener 3×3':'')+' · '+ms+' ms.'):
  (c.have+' blocchi utili · '+res.anchors+' ancore · '+res.deblurred+' con Wiener/Turbo · '+ms+' ms.'),true);
});
$('poseCase').onclick=()=>{$('resolution').value='1440';$('blur').value=0.5;$('tilt').value=-172;$('twice').checked=true;$('badLight').checked=$('cropCorner').checked=false;$('coverSize').value=42;$('pitch').value=40;$('yaw').value=38;$('coverSize').closest('details').open=true;simulate();previewAdjust()};
$('blurCase').onclick=()=>{$('resolution').value='1440';$('blur').value=4.5;$('tilt').value=4;$('twice').checked=true;$('badLight').checked=$('cropCorner').checked=false;$('coverSize').value=100;$('pitch').value=$('yaw').value=0;simulate();previewAdjust()};
$('harshCase').onclick=()=>{$('resolution').value='2160';$('blur').value=1.0;$('tilt').value=-12;$('twice').checked=true;$('badLight').checked=$('cropCorner').checked=true;$('coverSize').value=100;$('pitch').value=$('yaw').value=0;simulate();previewAdjust()};
$('loss').oninput=resetTest;
$('verify').onclick=()=>task(async()=>{
 resetTest();const m=labModel, loss=m.dense?+$('loss').value:0;
 const stage=(t,p)=>labResult(t,Math.round(100*p)+'% · '+fmt(pkg.size));
 stage('Creazione PNG…',0);await delay();
 const png=await m.png(p=>stage('Creazione PNG…',p)), n=Math.floor(png.size*loss/100);
 const at=Math.floor((png.size-n)/2);
 const file=n?new Blob([png.slice(0,at),emptyBlob(n),png.slice(at+n)],{type:'image/png'}):png;
 const c=new Collector();stage('Lettura lossless…',0);
 await nativeRead(file,c,p=>stage('Lettura lossless…',p));
 if(!c.k||c.have!==c.k){labResult('Dati insufficienti',c.have+' di '+c.k+' blocchi.',false);return}
 const rec=await c.recover(p=>stage('Ricostruzione…',p));
 requireOk(rec.file.length===pkg.size&&hex(rec.digest)===hex(pkg.digest),'Contenuto differente.');
 labResult('File identico, byte per byte!',fmt(rec.file.length)+' recuperati dal PNG da '+fmt(png.size)+(n?' ('+fmt(n)+' azzerati, '+c.rejected+' blocchi scartati).':'.'),true);
});
async function unpackOriginal(){if(pkg.quick)return enc.encode(pkg.text);const b=pkg.body;return extractPayload(b.subarray(39+view(b).getUint16(1)),b[0],pkg.size)}
async function init(){
 if(!globalThis.crypto?.subtle||!window.CompressionStream||!window.DecompressionStream){msg('Apri in Edge o Chrome recente.');return}
 await demo();
}
window.addEventListener('load',()=>task(init));
