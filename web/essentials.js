// Optional optical copy. Decode only the library fields in Nyanime's Backup,
// BackupAnime/Manga, BackupEpisode/Chapter, BackupHistory and BackupCategory.
// Never pass an entire input message through, even inside a kept collection.
const photoInputLimit=64*1024*1024;
async function nyaEssentials(raw,maxBytes=12000){
 try{
  if(!(raw instanceof B)||!Number.isSafeInteger(maxBytes)||maxBytes<=0||raw.length>photoInputLimit)return null;
  let data=raw;
  if(raw[0]===31&&raw[1]===139){
   const length=view(raw).getUint32(raw.length-4,true);
   requireOk(length>0&&length<=photoInputLimit);
   data=await inflate(raw,'gzip',length);
   requireOk(data.length===length)
  }
  const wrap=(field,b)=>join(vint(field*8+2),vint(b.length),b);
  // Keep 64-bit source and season IDs byte-exact. Numeric comparisons below
  // are only used for flags, dates and sorting, never to re-encode a Long.
  function integer(a,s){
   let n=0;
   for(let i=0;i<10;i++){
    const x=a[s.i++];requireOk(x!==undefined&&(i!==9||x<=1));
    n+=(x&127)*2**(i*7);
    if(x<128)return n
   }
  }
  function scan(a,visit){
   const s={i:0};
   while(s.i<a.length){
    const p=s.i,t=varAt(a,s),w=t&7;requireOk(t>=8&&t<=0xffffffff);
    let n=0;
    if(w===2)n=varAt(a,s);
    else requireOk(w===0||w===1||w===5);
    const start=s.i;
    if(w===0)n=integer(a,s);
    else s.i+=w===2?n:w===1?8:4;
    requireOk(s.i<=a.length);
    visit(t>>>3,w,a.subarray(start,s.i),a.subarray(p,s.i),n)
   }
  }
  function record(a,schema,extra){
   const fields={};
   scan(a,(k,w,b,wire,n)=>{
    if(schema[k]===undefined){if(extra)extra(k,w,b,wire);return}
    requireOk(w===schema[k]&&!fields[k]);
    fields[k]={wire,b,n};
    if(w===2)fields[k].text=dec.decode(b)
   });
   return fields
  }
  const pick=(f,keys)=>join(...keys.filter(k=>f[k]).map(k=>f[k].wire));
  // URLs are identifiers during restore. Refuse credential-bearing identifiers
  // instead of changing them and creating unrelated library entries.
  function publicKey(s){
   if(!s||!s.trim())return false;
   try{s=decodeURIComponent(s)}catch{}
   return !/^(?:data|file|content):|\/\/[^/?#\s]*@|\bbearer\s|\b(?:[\w-]*token|api[_-]?key|authorization|auth|secret|cookie|password|passwd|session(?:id)?|signature|sig|x-amz-[\w-]+)["']?\s*[:=]/i.test(s)
  }
  const titleFields={1:0,2:2,3:2,8:0,100:0};
  const animeFields={...titleFields,502:0,503:0,505:1,506:0,507:0};
  const itemFields={1:2,2:2,4:0,5:0,6:0,9:5,10:0,11:0,16:0};
  const entries=[],groups=[],parents=new Set();
  let anime=0,manga=0,records=0,marked=0,allSize=0,legacy=false,modern=false;
  function entry(a,isAnime){
   let last=null,best=null;
   const cats=[],items=[];
   requireOk(entries.length<20000);
   const f=record(a,isAnime?animeFields:titleFields,(k,w,b,wire)=>{
    if(k===17){
     requireOk((w===0||w===2)&&cats.length<4096);
     if(w===0)cats.push(wire);
     else{
      // Convert packed category order values to the normal unpacked form.
      const s={i:0};
      while(s.i<b.length){
       requireOk(cats.length<4096);
       const p=s.i;integer(b,s);
       cats.push(join(vint(17*8),b.subarray(p,s.i)))
      }
     }
    }else if(k===104){
     requireOk(w===2&&++records<=2000000);
     const h=record(b,{1:2,2:0});
     if(h[2]?.n>(last?.time||0)&&publicKey(h[1]?.text))
      last={url:h[1].text,time:h[2].n,wire:wrap(104,pick(h,[1,2]))}
    }
   });
   requireOk(f[1]&&publicKey(f[2]?.text)&&f[3]?.text.trim());
   if(f[100])requireOk(f[100].n<=1);
   if(f[507])requireOk(f[507].n<=1);
   if(f[502])parents.add(hex(f[502].b));
   // History follows episodes in normal exports. Match by URL, never by
   // list order, and keep its timestamp only alongside the referenced item.
   scan(a,(k,w,b)=>{
    if(k!==16)return;
    requireOk(w===2&&++records<=2000000);
    const x=record(b,itemFields),url=x[1]?.text;
    const recent=last&&last.url===url;
    if(!recent&&!x[4]?.n&&!x[5]?.n&&!x[6]?.n)return;
    marked++;
    if(!publicKey(url)||!x[2]||x[4]?.n>1||x[5]?.n>1)return;
    const number=x[9]?view(x[9].b).getFloat32(0,true):0;
    const time=recent?last.time:x[11]?.n||0;
    const partial=!!x[6]?.n&&!x[4]?.n;
    const wire=wrap(16,pick(x,isAnime?[1,2,4,5,6,9,10,16]:[1,2,4,5,6,9,10]));
    // Bound the optional all-progress tier even for very large libraries.
    allSize+=wire.length;
    if(allSize<=1048576)items.push(wire);
    if(!best||recent||(!best.history&&(time>best.time||
       (time===best.time&&(partial!==best.partial?partial:number>best.number)))))
     best={wire,history:recent?last.wire:null,time,partial,number}
   });
   const base=pick(f,[1,2,3,8,100,502,505,506,507]);
   entries.push({field:isAnime?501:1,base,id:f[503],cats:join(...cats),items,best});
   if(isAnime)anime++;else manga++
  }
  scan(data,(k,w,b,wire,n)=>{
   requireOk(++records<=2000000);
   if(k===1||k===3||k===501){
    requireOk(w===2);
    legacy||=k===3;modern||=k===501;
    entry(b,k!==1)
   }else if(k===2||k===4||k===502){
    requireOk(w===2);
    const g=record(b,{1:2,2:0,3:0,100:0,101:2,102:0});
    requireOk(g[1]&&groups.length<4096);
    groups.push(wrap(k===4?502:k,pick(g,[1,2,3,100,101,102])))
   }else if(k===500){
    requireOk(w===0&&n<=1);
    modern||=n===0
   }else if(k===516){
    // A separate JSON collection holds novels. Never silently drop books.
    requireOk(w===2&&b.length<=32*1048576);
    const archive=JSON.parse(dec.decode(b));
    requireOk((archive.version??1)===1&&Array.isArray(archive.records)&&
     archive.records.every(r=>r.kind==='appearance'))
   }
  });
  if(!entries.length||(legacy&&modern))return null;
  for(const e of entries)if(e.id&&parents.has(hex(e.id.b)))e.base=join(e.base,e.id.wire);
  const ranked=entries.filter(e=>e.best).sort((a,b)=>b.best.time-a.best.time);
  ranked.forEach((e,i)=>{e.rank=i});
  async function build(count,categories,history,all=false){
   const parts=[vint(500*8),vint(0)];
   let positions=0;
   for(const e of entries){
    const fields=[e.base];
    if(categories)fields.push(e.cats);
    if(e.rank<count){
     if(all){fields.push(...e.items);positions+=e.items.length}
     else{fields.push(e.best.wire);positions++}
     if(history&&e.best.history)fields.push(e.best.history)
    }
    parts.push(wrap(e.field,join(...fields)))
   }
   if(categories)parts.push(...groups);
   const body=join(...parts);
   // Level 6 allows the studio's reversible Gzip + Brotli transform.
   const file=typeof pako!=='undefined'?pako.gzip(body,{level:6}):await zip(body);
   if(file.length>maxBytes)return null;
   const kept=categories?groups.length:0;
   const summary=[anime+' anime e '+manga+' manga','Categorie '+kept,
    marked?'Progressi e segnalibri '+positions+'/'+marked:'Senza progressi',
    'Senza APK, impostazioni e cronologia completa'].join(' · ');
   return {file,summary,anime,manga,positions,categories:kept}
  }
  const count=ranked.length;
  if(allSize<=1048576&&marked>count){
   const full=await build(count,true,true,true);
   if(full)return full
  }
  if(count){
   const recent=await build(count,true,true)||await build(count,true,false);
   if(recent)return recent
  }
  // Never cut the list of titles. Fit the most recent remaining positions
  // in the space left after the library and, if possible, its categories.
  let result=await build(0,true,false)||await build(0,false,false);
  if(!result)return null;
  let low=0,high=count;
  while(low<high){
   const mid=Math.ceil((low+high)/2),candidate=await build(mid,!!result.categories,true);
   if(candidate){result=candidate;low=mid}else high=mid-1
  }
  return result
 }catch{return null}
}
