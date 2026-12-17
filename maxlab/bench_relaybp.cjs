// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Benchmark: Quantum QEC / Spin-Glass Relay-BP + SCMS feeding WASM-SIMD BP-OSD vs plain BP & BP-OSD.
const { loadStack } = require('./load.cjs');
const U = loadStack();

(async () => {
 if (U.wasmCoreInit) await U.wasmCoreInit();
 const mkRng = s => {
  let x = s >>> 0;
  const u = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
  const g = () => { let a = 0, b = 0; while (!a) a = u(); while (!b) b = u(); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b); };
  return { u, g };
 };
 for (const [rateIdx, label, sigmas] of [[3, 'R=5/6', [0.51, 0.53, 0.55]], [2, 'R=3/4', [0.59, 0.61, 0.63]]]) {
  const nB = U.LDPC_INFO_BYTES[rateIdx];
  const info = Uint8Array.from({ length: nB }, (_, i) => (i * 53 + 17) & 255);
  const cw = U.ldpcEncode(info, rateIdx);
  const same = b => b && b.length === nB && b.every((v, i) => v === info[i]);
  const N = 250;
  for (const sig of sigmas) {
   const rng = mkRng(1000 + rateIdx * 100 + Math.round(sig * 100));
   const scale = 2 / (sig * sig);
   let bpOk = 0, osdOk = 0, relOk = 0, relOsdOk = 0, fails = 0, relMs = 0;
   for (let f = 0; f < N; f++) {
    const llr = new Float32Array(U.LDPC_N);
    for (let i = 0; i < U.LDPC_N; i++) llr[i] = ((cw[i] ? -1 : 1) + rng.g() * sig) * scale;
    const dBp = U.ldpcDecode(llr, rateIdx, 32, true);
    if (dBp && same(dBp.bytes)) { bpOk++; osdOk++; relOk++; relOsdOk++; continue; }
    fails++;
    const g = U.ldpcGraphs[rateIdx];
    const intP = new Float32Array(U.LDPC_N), intC = new Float32Array(U.LDPC_N);
    for (let i = 0; i < U.LDPC_N; i++) {
     let v = dBp.post[U.ldpcPerm[i]]; if (U.ldpcWhite[i]) v = -v; intP[i] = Math.max(-24, Math.min(24, v));
     let vc = llr[U.ldpcPerm[i]]; if (U.ldpcWhite[i]) vc = -vc; intC[i] = Math.max(-24, Math.min(24, vc));
    }
    const dO = U.osdDecodeInternal(g, intP, rateIdx, 1);
    if (dO && same(dO.bytes)) osdOk++;
    const t0 = performance.now();
    const rb = U.relayBpInternal(g, intC, rateIdx, { legs: 5, itersPerLeg: 18 });
    relMs += performance.now() - t0;
    if (rb.bytes && same(rb.bytes)) { relOk++; relOsdOk++; }
    else {
     const dRO = U.osdDecodeInternal(g, rb.bestPost, rateIdx, 1);
     if (dRO && same(dRO.bytes)) relOsdOk++;
    }
   }
   console.log(`${label} sigma=${sig.toFixed(2)} | BP FER=${((N-bpOk)/N).toFixed(4)} | BP+OSD1=${((N-osdOk)/N).toFixed(4)} | RelayBP=${((N-relOk)/N).toFixed(4)} | RelayBP+OSD1=${((N-relOsdOk)/N).toFixed(4)} (+${relOsdOk-osdOk} vs BP+OSD) | ${(fails?relMs/fails:0).toFixed(2)} ms/fail`);
  }
 }
})();
