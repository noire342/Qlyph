// Project a square print onto a plane in a camera frame. The camera then sees
// only the projected bitmap, including the surrounding tabletop.
function posePhoto(base,pct=100,pitch=0,yaw=0){
 if(pct===100&&!pitch&&!yaw)return base;
 const W=base.width,H=base.height,frame=canvasOf(W,H),ctx=frame.getContext('2d',{willReadFrequently:true});
 const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#2d3843');bg.addColorStop(1,'#8e6e5d');
 ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 ctx.save();ctx.translate(.11*W,.13*H);ctx.rotate(-.27);ctx.fillStyle='#ddc5a6';ctx.fillRect(-W*.3,-H*.15,.38*W,.48*H);
 for(let i=0;i<8;i++){ctx.fillStyle='#97887b';ctx.fillRect(-.2*W,(i*.046-.08)*H,.25*W,.005*H)}
 ctx.restore();ctx.beginPath();ctx.fillStyle='#e7e0cb';ctx.arc(.925*W,.785*H,W*.118,0,Math.PI*2);ctx.fill();
 ctx.beginPath();ctx.fillStyle='#492b21';ctx.arc(.925*W,.785*H,W*.092,0,Math.PI*2);ctx.fill();
 const ar=base.getContext('2d').getImageData(0,0,W,H).data,im=ctx.getImageData(0,0,W,H),out=im.data;
 const rho=pct/100,a=pitch*Math.PI/180,b=yaw*Math.PI/180,cx=Math.cos(a),sx=Math.sin(a),cy=Math.cos(b),sy=Math.sin(b);
 for(let y=0;y<H;y++){
  let v0=((y+.5)/H-.5)/(rho*cx);
  for(let x=0,o=y*W*4;x<W;x++,o+=4){
   let u0=(((x+.5)/W-.5)/rho-sy*sx*v0)/cy,k=1/(1+(sy*u0-cy*sx*v0)/3.3);
   let X=(u0*k+.5)*W-.5,Y=(v0*k+.5)*H-.5;
   if(X<0||Y<0||X>=W-1||Y>=H-1)continue;
   let ix=X|0,iy=Y|0,j=(iy*W+ix)*4,fx=X-ix,fy=Y-iy;
   for(let q=0;q<3;q++,j++)out[o+q]=(1-fy)*(ar[j]*(1-fx)+ar[j+4]*fx)+fy*(ar[j+W*4]*(1-fx)+ar[j+W*4+4]*fx)
  }
 }
 ctx.putImageData(im,0,0);return frame
}
function poseSettings(){return [+$('coverSize').value,+$('pitch').value,+$('yaw').value]}
// The worker exists only for the current import. It has no network access.
async function packInBrowser(file,report){
 const direct=async()=>pack(new B(await file.arrayBuffer()),file.name,report);
 if(!window.Worker||file.size<200000||file.size>32*1048576)return direct();
 const text=$('pakoScript')?.textContent,defs=$('bcLibrary')?.textContent;
 if(!text||!defs)return direct();
 const runner="self.onmessage=async e=>{try{let f=e.data,r=await pack(new Uint8Array(await f.arrayBuffer()),f.name,progress=>postMessage({progress}));postMessage({result:r},[r.body.buffer])}catch(e){postMessage({error:e.message})}}";
 const url=URL.createObjectURL(new Blob([text,'\n;',defs,'\n;',runner],{type:'text/javascript'}));
 let worker;
 try{
  worker=new Worker(url);
  return await new Promise((ok,fail)=>{
   worker.onmessage=({data})=>{if(data.progress)report(data.progress);else if(data.error)fail(Error(data.error));else ok(data.result)};
   worker.onerror=e=>{e.preventDefault();fail(Error('Worker'))};
   worker.postMessage(file)
  })
 }catch{report('Analisi locale…');return direct()}
 finally{worker?.terminate();URL.revokeObjectURL(url)}
}
async function looksLikeCode(file){
 if(!file||file.size<820)return false;
 const a=new B(await file.slice(0,820).arrayBuffer()),v=view(a);
 if(v.getUint32(0)!==0x89504e47)return false;
 if(isDenseHeader(a))return true;
 if(a[25]!==3)return false;
 if(a[24]===1&&v.getUint32(33)===6&&v.getUint32(16)>1024&&(v.getUint32(16)-32)%80===0)return true;
 return a[24]===8&&v.getUint32(33)===768&&palette.subarray(762).every((x,i)=>a[803+i]===x)
}
async function receiveFiles(files,drop=false){
 if(!files.length||busy)return;
 if(page==='read'||await looksLikeCode(files[0])){
  if(page!=='read')switchPage('read');
  return task(()=>ingest(files))
 }
 if(drop)switchPage('make');
 return task(()=>loadPayload(files[0]))
}
function damageCenters(base,m){
 const ctx=base.getContext('2d');ctx.fillStyle='#888888';let k=base.width/m.w;
 for(let y=0;y<m.rows;y++)for(let x=0;x<m.cols;x++)
  ctx.fillRect((20+m.margin+x*80)*k,(20+m.margin+y*80)*k,64*k,64*k)
}
const $=id=>document.getElementById(id);
const icons={create:'M12 5v14M5 12h14',scan:'M3 9V5a2 2 0 0 1 2-2h4M15 3h4a2 2 0 0 1 2 2v4M3 15v4a2 2 0 0 0 2 2h4M21 15v4a2 2 0 0 1-2 2h-4M2 12h20M7 8v1M11 7v2M15 8v1M7 15v2M11 15v1M16 15v2',lab:'M9 3h6M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3M8 13h8M10 17h1',help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4 3q-1 .6-1 2M12 17v.2',doc:'M6 2h8l5 5v13q0 2-2 2H6q-2 0-2-2V4q0-2 2-2M14 2v6h5M8 12h7M8 16h5',upload:'M12 16V3m-5 5 5-5 5 5M3 15v4q0 2 2 2h14q2 0 2-2v-4',download:'M12 3v13m-5-5 5 5 5-5M3 16v3q0 2 2 2h14q2 0 2-2v-3',static:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h2v3h5v4M14 20v1M21 14v.1',shuffle:'M3 6h2q3 0 5 4l4 6q1.5 2 4 2h3m-3-3 3 3-3 3M3 18h2q3 0 5-4M14 8q1-2 4-2h3m-3-3 3 3-3 3',lock:'M8 10V7a4 4 0 1 1 8 0M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2M12 14v3',photo:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M3 16l5-5 3 3 4-5 6 7M9 7h.5',camera:'M3 6h4l2-3h6l2 3h4q1 0 1 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 1-2M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',minus:'M5 12h14',plus:'M12 5v14M5 12h14',full:'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6',spark:'M10 3Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 3M19 2v6M16 5h6',close:'M5 5l14 14M19 5 5 19'};
document.querySelectorAll('[data-i]').forEach(n=>{n.outerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[n.dataset.i]+'"/></svg>'});
const rnd=()=>crypto.getRandomValues(new Uint32Array(1))[0],fmt=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KiB':(n/1048576).toFixed(2)+' MiB';
let pkg,art,artId=0,edition=rnd(),model,page='make',busy=false,collector=new Collector(),answer,latestURL,zoom=1,centerX,centerY,drag;
const out=$('output'),meta=[['Il tuo file, in un’immagine.','Scegli un file e trasformalo in un codice illustrato.'],['Ripristina da un’immagine.','Carica il PNG originale o una foto di un codice fotografabile.'],['Metti alla prova il codice.','Controlla se il file recuperato è identico all’originale.']];
const msg=t=>{$('feedback').textContent=t;$('feedback').hidden=!t};
async function task(fn){
 if(busy)return;busy=true;msg('');
 const controls=[...document.querySelectorAll('button,select,input[type=range],#twice,#erased')].filter(x=>!x.disabled);
 controls.forEach(x=>x.disabled=true);
 try{await fn()}catch(e){console.error(e);msg(e.message||'Operazione non riuscita.');if(page==='lab')labResult('Prova interrotta',e.message,false);if(page==='read')$('scanTitle').textContent='Controlla l’immagine'}
 finally{controls.forEach(x=>x.disabled=false);busy=false;$('get').disabled=!answer;$('saveLabel').textContent='Scarica PNG';$('save').disabled=!model}
}
function switchPage(p){
 if(busy||!pkg)return;
 msg('');page=p;let ix=['make','read','lab'].indexOf(p);
 $('title').textContent=meta[ix][0];$('subtitle').textContent=meta[ix][1];
 document.querySelectorAll('[data-page]').forEach(b=>{let on=b.dataset.page===p;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);$(b.dataset.page+'Panel').hidden=!on});
 $('tools').hidden=p!=='make';$('stage').hidden=$('caption').hidden=p==='read';$('scan').hidden=p!=='read';
 $('boardHead').hidden=p==='read';$('nextLabel').textContent=p==='lab'?'Azzera difetti':model?.dense&&!model.dual?'Prova il PNG':'Prova foto';
 if(p==='lab'){$('subject').value=String(artId);simulate();previewAdjust()}if(p==='make'){$('artName').textContent=names[artId];render(true)}
}
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>switchPage(b.dataset.page));
$('help').onclick=()=>$('guide').showModal();$('close').onclick=()=>$('guide').close();
function redundancy(p){
 let choice=$('rate').value;if(choice!=='auto')return +choice;
 return p.k<=2?1:p.k===3?.25:p.k<=64?.5:p.k<=100?1/(PHI*PHI):p.k<1600?.25:1/12
}
function assignArt(){
 artId=nextSubject();edition=rnd();const source=sketch(artId,edition);art=artMap(source);
 $('thumb').getContext('2d').drawImage(source,0,0,95,95);
 $('artName').textContent=$('chosen').textContent=names[artId];
 $('archiveStat').textContent=codecLabel[pkg.mode]+' · '+fmt(pkg.packedLength);
 $('fileStat').textContent=pkg.packedLength===pkg.size?'Dimensioni originali':'Risparmio '+(100*(1-pkg.packedLength/pkg.size)).toFixed(1).replace('.',',')+'%'+(pkg.nestedCount?' · '+pkg.nestedCount+' flussi ricostruiti':'');
 redraw()
}
let companion=null;
const canReduce=p=>p.k>100&&/\.nyabk$/i.test(p.name)&&!isPartialName(p.name);
function redraw(){
 const l=model=dualImage(pkg,redundancy(pkg),art,companion);
 $('dualPanel').hidden=!canReduce(pkg);
 $('photoNote').hidden=!l.dual;
 $('modeHint').textContent=l.dual?'Dual · beta':l.dense?'PNG originale':'PNG o foto';
 $('fileGuide').textContent=l.dual?'Il PNG da '+fmt(l.bytesPNG)+' contiene tutto il backup. Conservalo senza modifiche.':
  l.dense?'Tutto in un PNG da '+fmt(l.bytesPNG)+'. Conservalo senza modifiche. Una foto o uno screenshot perdono i dati.':
  (isPartialName(pkg.name)?'Questa è già una copia parziale. ':'')+'Inquadra i quattro angoli e tieni il codice a fuoco. Conserva anche il PNG.';
 if(l.dual){
  $('photoStats').textContent=companion.summary+'.';
  $('photoTip').textContent='Inquadra il codice con almeno '+(companion.board.w>650?'3.200':'2.160')+' px di lato se possibile. La foto espone titoli e URL delle fonti.';
 }
 $('nextLabel').textContent=l.dense&&!l.dual?'Prova il PNG':'Prova foto';
 render(true)
}
function render(reset=false){
 if(!model||page!=='make')return;
 let {w,h,cols,rows,scale}=model;
 if(reset){zoom=1;centerX=w/2;centerY=h/2}
 const span=w/zoom,high=Math.min(h,span*h/w);
 centerX=Math.max(span/2,Math.min(w-span/2,centerX));centerY=Math.max(high/2,Math.min(h-high/2,centerY));
 let width=Math.min(1860,Math.max(960,Math.round($('mount').clientWidth*2)));if(!model.dense&&zoom===1)width=Math.ceil(width/w)*w;
 if(document.fullscreenElement&&span<width)width=Math.max(1,Math.floor($('mount').clientWidth*devicePixelRatio/span))*Math.round(span);out.width=width;out.height=Math.round(width*high/span);
 model.paint(out,centerX-span/2,centerY-high/2,span);
 out.classList.toggle('pan',zoom>1);$('fit').textContent=Math.round(zoom*100)+'%';
 $('dims').textContent=w*scale+' × '+h*scale+' px · '+(model.dense?model.bits+' bit/pixel':'Lettura ottica');
 $('badge').textContent=model.dual?'Dual · PNG + foto':'Static · '+(model.dense?'PNG':'Foto')
}
function zoomBy(factor){
 if(page!=='make'||!model)return;
 zoom=Math.max(1,Math.min(Math.max(4,model.cols*1.25),zoom*factor));render()
}
$('plus').onclick=()=>zoomBy(1.5);$('minus').onclick=()=>zoomBy(1/1.5);$('fit').onclick=()=>render(true);
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('board').requestFullscreen()}catch{msg('Schermo intero non disponibile. Usa lo zoom del codice.')}};
document.addEventListener('fullscreenchange',()=>requestAnimationFrame(()=>render()));
out.onwheel=e=>{if(page==='make'&&!e.ctrlKey){e.preventDefault();zoomBy(e.deltaY>0?.8:1.25)}};
out.onpointerdown=e=>{if(page!=='make'||zoom<=1)return;out.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,a:centerX,b:centerY}};
let scheduled=false;
out.onpointermove=e=>{if(!drag)return;let k=model.w/zoom/out.clientWidth;centerX=drag.a+(drag.x-e.clientX)*k;centerY=drag.b+(drag.y-e.clientY)*k;
 if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;render()})}};
out.onpointerup=out.onpointercancel=out.onlostpointercapture=()=>drag=null;
$('rate').onchange=()=>{redraw();if(companion&&!model.dual)msg('Ridondanza incompatibile con la copia fotografica. Riprova con Automatica.')};
$('photoMode').onchange=()=>task(async()=>{
 const budget=+$('photoMode').value;
 try{
  if(budget){
   requireOk(pkg.size<=photoInputLimit,'La copia fotografica è sperimentale e supporta archivi fino a 64 MiB. Puoi conservare il PNG completo.');
   $('saveLabel').textContent='Preparazione della libreria…';
  }
  const next=budget?await photoCopy(pkg,await unpackOriginal(),budget):null;
  if(budget&&!next)throw Error('Libreria troppo grande o formato non supportato per questa modalità. La selezione precedente resta attiva.');
  companion=next&&{...next,budget};
  redraw()
 }finally{$('photoMode').value=String(companion?.budget||0)}
});
$('next').onclick=()=>{if(page==='make')switchPage('lab');else{$('cut').value=$('blur').value=$('tilt').value=0;$('twice').checked=$('erased').checked=false;$('coverSize').value=100;$('pitch').value=$('yaw').value=0;$('loss').value=0;simulate()}};
$('testPng').onclick=()=>task(async()=>saveBlob(await labModel.png(),'Beyond-Prova-'+hex(pkg.id).slice(0,8)+'.png'));
async function loadPayload(file,example=false){
 requireOk(file.size<=cap,'Questo prototipo supporta file fino a 500 MiB. Il file è rimasto invariato.');
 $('saveLabel').textContent='Analisi del file…';await delay();
 let p=await packInBrowser(file,s=>$('saveLabel').textContent=s);
 const copy=example?await photoCopy(p,new B(await file.arrayBuffer())):null;
 pkg=p;companion=copy&&{...copy,budget:8192};$('photoMode').value=copy?'8192':'0';
 $('name').textContent=file.name;$('size').textContent=fmt(p.size)+' · Cambia file';
 assignArt()
}
function demo(){return loadPayload(new File([syntheticNya()],'Nyanime-demo.pb'))}
$('demo').onclick=()=>task(()=>loadPayload(new File([dualExample()],'Nyanime-demo.nyabk'),true));
$('choose').onclick=()=>$('source').click();
$('source').onchange=e=>{let file=e.target.files[0];e.target.value='';if(file)receiveFiles([file])};
function saveBlob(blob,name){
 let a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
$('save').onclick=()=>task(async()=>{
 $('saveLabel').textContent='Preparazione…';await delay();
 let png=await model.png(p=>$('saveLabel').textContent='Esportazione '+Math.floor(100*p)+'%');
 saveBlob(png,(model.dual?'Beyond-Dual-':'Beyond-Static-')+hex(pkg.id).slice(0,8)+'-'+edition.toString(36)+'.png')
});
function state(){
 let c=collector;$('fraction').textContent=c.have+' / '+(c.k||'—');$('bar').style.width=(c.k?100*c.have/c.k:0)+'%';
 $('scanId').textContent=c.id?'ID  '+c.id.slice(0,16):'';
 $('get').disabled=!answer||busy;$('restored').hidden=$('convert').hidden=!answer;
 if(answer){$('partialNotice').hidden=!isPartialName(answer.name);$('recoveredName').textContent=answer.name+' · '+fmt(answer.file.length);$('digest').textContent=hex(answer.digest)}
}
let sampleStage=0;
$('convert').onclick=()=>{if(!answer)return;let f=new File([answer.file],answer.name);switchPage('make');task(()=>loadPayload(f))};
$('sampleRead').onclick=()=>task(async()=>{
 if(answer)return;
 let source=await pack(syntheticNya(),'Nyanime-demo.pb'),m=staticImage(source,layout(source,.5),artMap(sketch(0,81)));
 let photo=await captureSeries(m,1440,4,.7,8,true);
 await ingest([photo],true);$('sampleRead').hidden=true
});
$('reset').onclick=()=>{
 sampleStage=0;$('sampleRead').hidden=false;$('sampleRead').textContent='Prova con una foto simulata';
 collector=new Collector();answer=null;state();msg('');$('scanTitle').textContent='In attesa di un’immagine';$('scanText').textContent='Trascina qui il codice oppure seleziona un’immagine dal dispositivo.';
 $('details').textContent='Carica l’immagine per iniziare.';$('shot').removeAttribute('src');$('shot').hidden=true;$('scan').querySelector('svg').removeAttribute('hidden');
 if(latestURL)URL.revokeObjectURL(latestURL);latestURL=''
};
$('get').onclick=()=>{if(answer)saveBlob(new Blob([answer.file],{type:'application/octet-stream'}),answer.name)};
async function ingest(files,example=false){
 if(!example){sampleStage=-1;$('sampleRead').hidden=true}
 if(answer){msg('Usa “Ricomincia” prima di caricare un altro backup.');return}
 // Prefer a full native original to its photograph in the same selection.
 if(files.length>1&&!collector.id){
  const native=[],photos=[];
  for(const file of files)(await looksLikeCode(file)?native:photos).push(file);
  files=native.concat(photos)
 }
 let failures=0,c=collector,old=c.have,other=c.other,duplicates=c.dupes,lastError='';
 for(let i=0;i<files.length;i++){
  let file=files[i];
  $('scanTitle').textContent='Immagine '+(i+1)+' di '+files.length;
  $('scanText').textContent='Ricerca dei blocchi…';await delay();
  try{
   let res=await scanFile(file,c,f=>{$('details').textContent='Lettura '+Math.round(100*f)+'%';state()});
   if(!res.found)failures++;
   if(latestURL)URL.revokeObjectURL(latestURL);latestURL='';
   $('shot').hidden=true;$('scan').querySelector('svg').removeAttribute('hidden');
   if(!res.native&&file.size<20000000){latestURL=URL.createObjectURL(file);$('shot').src=latestURL;$('shot').hidden=false;$('scan').querySelector('svg').setAttribute('hidden','')}
  }catch(e){lastError=e.message;failures++}
  state();if(c.k&&c.have===c.k)break
 }
 if(c.k&&c.have===c.k){
  $('scanTitle').textContent='Verifica del file…';$('details').textContent='Ricostruzione e confronto SHA-256…';
  answer=await c.recover();
  const partial=isPartialName(answer.name);
  $('scanTitle').textContent=partial?'Copia parziale verificata':'File verificato';
  $('scanText').textContent=partial?'Hai recuperato la copia fotografica della libreria. Tieni il PNG originale per il ripristino completo.':'Il contenuto coincide con l’impronta del file originale.';
  $('details').textContent=c.have.toLocaleString('it-IT')+' blocchi utili · '+(c.digital?(c.rejected||0)+' scartati.':c.errors+' simboli corretti.');state()
 }else{
  $('scanTitle').textContent=c.have?'Recupero in corso':'Nessun blocco leggibile';
  $('scanText').textContent=c.have?'Servono ancora '+(c.k-c.have)+' blocchi utili. Prova il PNG originale integro.':'Usa il PNG originale. Per i codici fotografabili, inquadra i quattro marcatori e aumenta la risoluzione.';
  $('details').textContent=(c.have-old)+' nuovi · '+(c.dupes-duplicates)+' ridondanti · '+(c.other-other)+' di altri archivi.'+(failures?' Foto illeggibili: '+failures+'.':'')+(lastError?' '+lastError:'');
  if(c.other>other)msg('Le immagini di altri archivi non sono state unite. Usa “Ricomincia” per cambiare file.')
 }
}
$('import').onclick=()=>$('pictures').click();$('camera').onclick=()=>$('cameraInput').click();
for(let id of ['pictures','cameraInput'])$(id).onchange=e=>{let files=Array.from(e.target.files);e.target.value='';if(files.length)task(()=>ingest(files))};
window.addEventListener('dragover',e=>e.preventDefault());window.addEventListener('drop',e=>{
 e.preventDefault();let files=Array.from(e.dataTransfer.files);if(!files.length||busy)return;
 receiveFiles(files,true)
});
window.addEventListener('paste',e=>{if(page==='read'&&e.clipboardData.files.length){let f=Array.from(e.clipboardData.files);task(()=>ingest(f))}});
function labResult(t,info,ok){
 $('testTitle').textContent=t;$('testInfo').textContent=info;$('testTitle').className=ok==null?'':ok?'ok':'alert'
}
function canvasOf(w,h){
 let c=document.createElement('canvas');c.width=w;c.height=h;return c
}
function emptyBlob(n){
 let zero=new Blob([new B(Math.min(n,1048576))]),parts=[];
 for(let i=0;i<n;i+=zero.size)parts.push(zero.slice(0,Math.min(zero.size,n-i)));
 return new Blob(parts)
}
function asJpeg(c,q){return new Promise((ok,fail)=>c.toBlob(blob=>blob?ok(blob):fail(Error('JPEG non disponibile.')),'image/jpeg',q))}
async function capturePass(input,screenWidth,angle,blur,tilt,quality,noise,cut=0){
 // Simulate an independently rasterized screen and camera. Each pass sees only
 // the preceding bitmap. The second pass has no access to the first code grid.
 const sw=screenWidth,sh=Math.round(input.height*sw/input.width),visible=Math.max(1,Math.floor(sw*(1-cut/100)));
 const screen=canvasOf(visible,sh),ctx=screen.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingQuality='high';
 ctx.drawImage(input,0,0,sw,sh);
 const arr=ctx.getImageData(0,0,visible,sh),src=arr.data,warped=ctx.createImageData(visible,sh),pix=warped.data;
 let seed=noise|0,shadeX=.4,shadeY=.29;
 for(let y=0;y<sh;y++){
  let t=y/sh,scale=1-Math.abs(tilt)*(tilt<0?1-t:t),off=visible*(1-scale)*.47,
      sy=Math.max(0,Math.min(sh-1.0001,(tilt>0?t*(1-tilt):t)*sh/scale)),iy=Math.floor(sy),ty=sy-iy;
  let brightness=1-.075*t+.02*Math.sin(t*419+noise);
  for(let x=0,j=y*visible*4;x<visible;x++,j+=4){
   let sx=(x-off)/scale,ix=Math.floor(sx);
   if(ix<0||ix>=visible-1){pix[j]=pix[j+1]=pix[j+2]=36;pix[j+3]=255;continue}
   let tx=sx-ix,k=(iy*visible+ix)*4,u=k+visible*4;
   seed=(Math.imul(seed,1664525)+1013904223)|0;
   let flare=Math.max(0,1-7*((x/visible-shadeX)**2+(t-shadeY)**2))*12+((seed>>>24)-128)*.032+4;
   for(let b=0;b<3;b++){
    let top=src[k+b]*(1-tx)+src[k+4+b]*tx,bot=src[u+b]*(1-tx)+src[u+4+b]*tx;
    pix[j+b]=((1-ty)*top+ty*bot)*brightness+flare
   }
   pix[j+3]=255
  }
 }
 ctx.putImageData(warped,0,0);
 let rot=angle*Math.PI/180,co=Math.abs(Math.cos(rot)),si=Math.abs(Math.sin(rot)),w=Math.ceil(visible*co+sh*si)+8,h=Math.ceil(sh*co+visible*si)+8;
 let frame=canvasOf(w,h),cx=frame.getContext('2d');
 cx.fillStyle='#242737';cx.fillRect(0,0,w,h);cx.translate(w/2,h/2);cx.rotate(rot);
 if(blur)cx.filter='blur('+blur+'px)';
 cx.drawImage(screen,-visible/2,-sh/2);
 return asJpeg(frame,quality)
}
async function captureSeries(m,width,angle,blur,cut,double,erased=false,pct=100,pitch=0,yaw=0){
 const w=m.dual?Math.min(m.w,4096):Math.max(m.w,Math.floor(Math.max(width,2410)/m.w)*m.w),base=canvasOf(w,Math.round(w*m.h/m.w));
 if(m.dual){
  // Use the actual exported raster including its data residues. A pristine
  // optical rendering would overestimate performance after two photographs.
  const bitmap=await createImageBitmap(await m.png(),{resizeWidth:w,resizeHeight:base.height,resizeQuality:'high'});
  try{base.getContext('2d').drawImage(bitmap,0,0)}finally{bitmap.close()}
 }else m.paint(base);
 if(erased)damageCenters(base,m.copy?.board||m);
 const one=await capturePass(posePhoto(base,pct,pitch,yaw),width,angle,blur,.063,.87,129,cut);
 if(!double)return one;
 const first=await createImageBitmap(one);
 try{return await capturePass(first,Math.floor(width*.91),-3.8,.65,-.048,.81,777)}finally{first.close()}
}
let sliderTimer,labFile=null,runId=0,labModel=null;
function resetTest(){
 const [coverage,x,y]=poseSettings();$('coverNum').textContent=coverage+'%';$('pitchNum').textContent=x+'°';$('yawNum').textContent=y+'°';$('poseLabel').textContent=coverage+'% · '+x+'° · '+y+'°';
 $('lossNum').textContent=$('loss').value+'%';
 clearTimeout(sliderTimer);runId++;labFile=null;$('photoSave').hidden=true;
 $('cutNum').textContent=$('cut').value+'%';$('blurNum').textContent=(+$('blur').value).toFixed(1)+' px';$('tiltNum').textContent=$('tilt').value+'°';
 if(model.dense&&!model.dual){
  $('badge').textContent='Static · PNG';
  $('dims').textContent=model.w+' × '+model.h+' px · '+fmt(model.bytesPNG);
  labResult('Verifica del PNG','La lettura parte dai pixel del PNG generato. Il confronto avviene dopo il ripristino.');
  return
 }
 $('badge').textContent=$('twice').checked?'Due foto simulate':'Una foto simulata';
 $('dims').textContent=(model.dual?'Foto parziale · ':'Solo pixel · ')+(model.copy?.board||model).count.toLocaleString('it-IT')+' blocchi';
 labResult('Pronto per la prova','Il lettore riceverà solo il JPEG finale. Il file originale serve al confronto dopo la verifica.');
}
function simulate(){
 resetTest();
 const i=+$('subject').value;
 let map=i===artId?art:artMap(sketch(i,edition));
 labModel=i===artId?model:dualImage(pkg,redundancy(pkg),map,companion);$('artName').textContent=names[i];
 out.classList.remove('pan');out.width=960;out.height=Math.round(960*model.h/model.w);labModel.paint(out);
 const d=model.dense&&!model.dual;
 $('photoControls').hidden=$('try').hidden=d;$('stress').hidden=!model.dense;
 $('verify').classList.toggle('secondary',!d);
 $('labHeading').textContent=d?'Prova di recupero':'Prova fotografica';
 $('labHint').textContent=d?'Il file è troppo denso per una fotografia. Qui puoi verificare il recupero del PNG completo, anche con una zona danneggiata.':'Il lettore riceve solo il JPEG finale. La simulazione non garantisce il risultato con una fotocamera reale.';
 $('verifyText').textContent=d?'Genera e verifica il PNG':'Verifica anche il PNG';
 if(model.dual){
  $('labHeading').textContent='Due letture dello stesso PNG';
  $('labHint').textContent='La foto verifica la copia parziale della libreria. La verifica del PNG controlla il backup completo. Le prove fotografiche sono simulazioni.';
  $('verifyText').textContent='Verifica il PNG completo'
 }
 const side=(model.copy?.board||model).w;
 if(!d&&side>410&&+$('resolution').value<2160)$('resolution').value=side>650?'3200':'2160';
}
function previewAdjust(){if(model.dense&&!model.dual)return;
 resetTest();
 let a=+$('tilt').value,r=a*Math.PI/180,co=Math.abs(Math.cos(r)),si=Math.abs(Math.sin(r)),w=Math.round(920*(1-+$('cut').value/100)),h=Math.round(920*model.h/model.w),base=canvasOf(920,h);
 labModel.paint(base);if($('erased').checked)damageCenters(base,labModel.copy?.board||labModel);out.width=Math.ceil(co*w+si*h);out.height=Math.ceil(co*h+si*w);
 let d=out.getContext('2d');d.fillStyle='#242737';d.fillRect(0,0,out.width,out.height);d.translate(out.width/2,out.height/2);d.rotate(r);
 d.filter='blur('+(+$('blur').value*920/+$('resolution').value)+'px)';d.drawImage(posePhoto(base,...poseSettings()),0,0,w,h,-w/2,-h/2,w,h);
 $('badge').textContent='Anteprima dei difetti'
}
for(let id of ['cut','blur','tilt','twice','erased','resolution','coverSize','pitch','yaw'])$(id).oninput=()=>{resetTest();sliderTimer=setTimeout(()=>{if(page==='lab'&&!busy)previewAdjust()},100)};
$('subject').onchange=()=>{simulate();previewAdjust()};
$('photoSave').onclick=()=>{if(labFile)saveBlob(labFile,'Beyond-Scatto-'+($('twice').checked?2:1)+'.jpg')};
$('try').onclick=()=>task(async()=>{
 resetTest();let two=$('twice').checked;
 labResult('Simulazione ottica…','Prospettiva, riflessi, sfocatura, ricampionamento e JPEG.');await delay();
 labFile=await captureSeries(labModel,+$('resolution').value,+$('tilt').value,+$('blur').value,+$('cut').value,two,$('erased').checked,...poseSettings());
 let bitmap=await createImageBitmap(labFile);
 out.width=bitmap.width;out.height=bitmap.height;out.getContext('2d').drawImage(bitmap,0,0);bitmap.close();
 $('photoSave').hidden=false;$('badge').textContent=two?'Seconda foto simulata':'Prima foto simulata';
 $('dims').textContent='JPEG · '+out.width+' × '+out.height+' px';
 let c=new Collector();labResult('Lettura del JPEG…','Nessun dato viene recuperato dalla prima foto.');await delay();
 const res=await scanFile(labFile,c,()=>{});
 const expected=labModel.copy?.pkg||pkg;
 console.info('Beyond Code · Prova',JSON.stringify({px:out.width,height:out.height,markers:res.marks,board:res.board,read:c.have,needed:expected.k,edge:res.edge,filtered:res.deblurred}));
 if(c.have!==expected.k||c.id!==hex(expected.id)){labResult('Recupero incompleto',c.have+' di '+expected.k+' blocchi utili. '+(res.board?'Griglia rilevata. Il dettaglio è insufficiente.':'Inquadra tutti i marcatori e aumenta la risoluzione.'),false);return}
 let rec=await c.recover(),original=labModel.copy?.file||await unpackOriginal();
 requireOk(original.length===rec.file.length&&original.every((v,i)=>rec.file[i]===v),'Confronto fallito');
 labResult(isPartialName(rec.name)?'Copia parziale identica, byte per byte':'File identico, byte per byte',c.have+' blocchi utili · '+c.errors+' simboli corretti · '+(res.edge||0)+' grazie al bordo · '+(res.deblurred||0)+' con filtro anti-sfocatura. Simulazione.',true)
});
function preset(isTilt,medium=false){
 $('subject').value=String(isTilt||medium?1:15);$('resolution').value=isTilt||medium?'1440':'3200';
 $('blur').value=isTilt?0:medium?5:6;$('cut').value=isTilt?0:8;$('twice').checked=true;$('erased').checked=false;
 $('coverSize').value=isTilt?40:100;$('pitch').value=isTilt?44:0;$('yaw').value=isTilt?41:0;
 $('tilt').value=isTilt?-180:4;
 $('coverSize').closest('details').open=isTilt;
 simulate();previewAdjust()
}
$('poseCase').onclick=()=>preset(true);$('blurCase').onclick=()=>preset(false);$('mediumCase').onclick=()=>preset(false,true);
$('loss').oninput=resetTest;
$('verify').onclick=()=>task(async()=>{
 resetTest();let m=labModel,loss=m.dense?+$('loss').value:0;
 const stage=(t,p)=>labResult(t,Math.round(100*p)+'% · '+fmt(pkg.size)+' da controllare.');
 stage('Creazione del PNG…',0);await delay();
 let png=await m.png(p=>stage('Creazione del PNG…',p)),n=Math.floor(png.size*loss/100);
 let at=Math.floor((png.size-n)/2);
 let file=n?new Blob([png.slice(0,at),emptyBlob(n),png.slice(at+n)],{type:'image/png'}):png;
 let c=new Collector();stage('Lettura dei pixel…',0);
 await nativeRead(file,c,p=>stage('Lettura dei pixel…',p));
 if(!c.k||c.have!==c.k||c.id!==hex(pkg.id)){
  labResult('Dati insufficienti',c.have+' di '+pkg.k+' blocchi disponibili. Riduci il danno oppure aumenta la ridondanza in Crea.',false);return
 }
 let rec=await c.recover(p=>stage('Ricostruzione…',p));
 requireOk(rec.file.length===pkg.size&&hex(rec.digest)===hex(pkg.digest),'Contenuto differente.');
 let exact=false;
 if(pkg.size<=64*1048576){let b=await unpackOriginal();exact=b.length===rec.file.length&&b.every((v,i)=>v===rec.file[i]);requireOk(exact,'Confronto fallito.')}
 labResult(exact?'File identico, byte per byte':'SHA-256 verificato',fmt(rec.file.length)+' recuperati da un solo PNG · '+fmt(png.size)+'. '+(n?fmt(n)+' azzerati nella copia. '+c.rejected+' blocchi scartati.':'La verifica ha usato il PNG originale.'),true)
});
async function unpackOriginal(){let b=pkg.body;return extractPayload(b.subarray(39+view(b).getUint16(1)),b[0],pkg.size)}
async function init(){
 if(!globalThis.crypto?.subtle||!window.CompressionStream||!window.DecompressionStream){msg('Apri il file in una versione recente di Edge o Chrome.');return}
 for(const i of subjects)$('subject').add(new Option(names[i],i));
 await demo()
}
window.addEventListener('load',()=>task(init));
