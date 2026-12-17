// Head-to-head: rANS micro-model shrinks the physical NANO/STRIP tier vs baseline.
const {loadStack,loadBaseline}=require('./load.cjs');
const max=loadStack(), base=loadBaseline();
const cases=[
 ['URL repo','https://github.com/noire342/beyond-code'],
 ['URL 60ch','https://www.example.com/prodotti/scheda-tecnica?id=8001234567'],
 ['URL query','https://shop.example.com/product/item-987?ref=home&utm_source=qr&id=42'],
 ['JSON robot','{"t":"robot","id":"AGV-7","zone":"B4"}'],
 ['JSON 80B','{"t":"robot","id":"AGV-12","zone":"B4","status":"online","value":12.5,"ts":1741000}'],
 ['GS1 DL','https://id.gs1.org/01/08001234567890/10/ABC1'],
 ['UUID','urn:uuid:550e8400-e29b-41d4-a716-446655440000'],
 ['WiFi','WIFI:T:WPA;S:MyNetwork;P:secret123;;'],
 ['EAN-13','8001234567890'],
];
const tierName=l=>l?`${l.w}×${l.h} ${['B&W','C4','C8'][l.colorMode]} (NANO-${l.tierIdx+1}${l.strip?' STRIP':''})`:'—';
(async()=>{
 console.log('payload            | baseline tier            | ULTRA tier               | byte base→ultra | roundtrip');
 let smaller=0,rt=0;
 for(const [label,text] of cases){
  const pb=await base.packQuickText(text), pm=await max.packQuickText(text);
  const lb=base.chooseNanoLayout(pb,'auto','auto'), lm=max.chooseNanoLayout(pm,'auto','auto');
  const back=await max.unpackQuickPayload(pm.body);
  const ok=back.text===text; if(ok)rt++;
  const areaB=lb?lb.w*lb.h:1e9, areaM=lm?lm.w*lm.h:1e9;
  if(areaM<areaB)smaller++;
  console.log(`${label.padEnd(18)} | ${tierName(lb).padEnd(24)} | ${tierName(lm).padEnd(24)} | ${String(pb.body.length).padStart(3)}→${String(pm.body.length).padStart(3)}        | ${ok?'OK':'FAIL'}`);
 }
 console.log(`\nTier fisicamente più piccolo: ${smaller}/${cases.length} · Roundtrip无损: ${rt}/${cases.length}`);
 // strip preference
 console.log('\n-- STRIP (preferenza fascia) --');
 for(const [label,text] of [['URL repo','https://github.com/noire342/beyond-code'],['JSON robot','{"t":"robot","id":"AGV-7","zone":"B4"}']]){
  const pb=await base.packQuickText(text), pm=await max.packQuickText(text);
  const lb=base.chooseNanoLayout(pb,'auto','strip'), lm=max.chooseNanoLayout(pm,'auto','strip');
  console.log(`${label.padEnd(12)} base=${tierName(lb)}  ULTRA=${tierName(lm)}  (${pb.body.length}→${pm.body.length} B)`);
 }
})().catch(e=>{console.error(e);process.exit(1);});
