// Qlyph-R redesign — testa-a-testa nel CANALE OTTICO REALE (render palette RGB + rumore/blur/moiré/ombra).
const {loadStack}=require('./load.cjs');const U=loadStack();
console.log('=== A) Leech(24,12) Construction-A vs C8 cubo pieno — BER a pari Eb/N0, canale ottico ===');
console.log('Eb/N0 dB | C8 (3 b/mod) | Leech (1.5 b/mod) | guadagno');
for(const db of [2,3,4,5,6,7]){
 const r=U.rdLeechVsC8(db,500,0);
 const gain=r.c8>0&&r.leech>0?(10*Math.log10(r.c8/r.leech)).toFixed(1)+' dB BER-ratio':(r.leech===0&&r.c8>0?'Leech→0':'—');
 console.log(`${String(db).padStart(7)}  | ${r.c8.toExponential(2).padStart(12)} | ${r.leech.toExponential(2).padStart(15)} | ${gain}`);
}
console.log('\n=== B) Pilot Costas (Welch p=47) vs fillotassi aurea — errore stima canale sotto moiré ===');
console.log('moiré m | err Costas | err fillotassi | miglioramento');
for(const m of [0.1,0.2,0.3,0.4,0.5]){
 const r=U.rdCostasVsPhyllo(m,60);
 console.log(`${m.toFixed(2).padStart(6)}  | ${r.costas.toFixed(4).padStart(10)} | ${r.phyllo.toFixed(4).padStart(14)} | ${r.improvement.toFixed(2)}×`);
}
console.log('\n=== C) Calibrazione d\'illuminazione sotto ombra: grezzo vs box-blur vs flat-field sui PILOTI ===');
console.log('ombra a | BER grezzo | BER box-blur | BER piloti | piloti vs box');
for(const a of [1.0,1.5,2.0,2.5,3.0]){
 const r=U.rdCalibCompare(a,250);
 const imp=r.box>0&&r.pilot>0?(r.box/r.pilot).toFixed(2)+'×':(r.pilot===0&&r.box>0?'piloti→0':'—');
 console.log(`${a.toFixed(2).padStart(6)}  | ${r.raw.toExponential(2).padStart(10)} | ${r.box.toExponential(2).padStart(12)} | ${r.pilot.toExponential(2).padStart(10)} | ${imp}`);
}
console.log('\nOnestà: il flat-field sui piloti NOTI (interpolazione pesata) è immune alla texture del payload,');
console.log('a differenza del box-blur che la scambia per ombra. NON è la trasformata di Riesz (misurata a parte).');
console.log('Questi esperimenti sono a livello modulazione/pilot/calibrazione (no foto reali); la produzione');
console.log('resta la catena provata — nessun innesto che non dia guadagno E2E misurato (mai peggiore).');
