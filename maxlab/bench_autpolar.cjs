// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Benchmark: Group Theory Polar Automorphism Ensemble (AED) + Dynamic Critical-Set CA-SCLF vs CA-SCL L=8 & ORBGRAND.
const { loadStack } = require('./load.cjs');
const U = loadStack();

const mkRng = s => {
 let x = s >>> 0;
 const u = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
 const g = () => { let a = 0, b = 0; while (!a) a = u(); while (!b) b = u(); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b); };
 return { u, g };
};

for (const [N, K, label, sigmas] of [[128, 80, 'NANO-1 C2 (128,80)', [0.76, 0.82, 0.88]], [256, 160, 'NANO-1 C4 (256,160)', [0.74, 0.79, 0.84]]]) {
 const auts = U.polarAutomorphisms(N, K, 8);
 const crit = U.polarCriticalSet(N, K);
 console.log(`${label}: verified |Aut(C)|>=${auts.length} [${auts.map(a => a.name).join(', ')}], |CriticalSet|=${crit.length}`);
 const payloadBytes = (K - 16) >> 3;
 const msg = Uint8Array.from({ length: payloadBytes }, (_, i) => (i * 41 + 9) & 255);
 const cw = U.polarEncode(msg, N, K);
 const same = b => b && b.length === payloadBytes && b.every((v, i) => v === msg[i]);
 const NF = 250;
 for (const sig of sigmas) {
  const rng = mkRng(2000 + N + Math.round(sig * 100));
  const scale = 2 / (sig * sig);
  let sclOk = 0, grandOk = 0, autOk = 0, fails = 0, autMs = 0;
  for (let f = 0; f < NF; f++) {
   const llr = new Float32Array(N);
   for (let i = 0; i < N; i++) llr[i] = ((cw[i] ? -1 : 1) + rng.g() * sig) * scale;
   const d0 = U.polarDecodeSCL(llr, N, K, 8);
   if (d0 && same(d0.bytes)) { sclOk++; grandOk++; autOk++; continue; }
   fails++;
   const dG = U.orbgrandPolar(llr, N, K, 2000);
   if (dG && same(dG.bytes)) grandOk++;
   const t0 = performance.now();
   const dA = U.polarDecodeAutEnsemble(llr, N, K, { L: 8, M: 6, maxFlips: 8, pairs: true });
   autMs += performance.now() - t0;
   if (dA && same(dA.bytes)) autOk++;
  }
  console.log(`  sigma=${sig.toFixed(2)} | SCL8 FER=${((NF-sclOk)/NF).toFixed(4)} | +ORBGRAND2k=${((NF-grandOk)/NF).toFixed(4)} | +AED/SCLF=${((NF-autOk)/NF).toFixed(4)} (+${autOk-sclOk} rescued) | ${(fails?autMs/fails:0).toFixed(2)} ms/fail`);
 }
}
