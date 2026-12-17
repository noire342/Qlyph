// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Benchmark: Hermitian Algebraic-Geometry Codes (Hasse-Weil Bound + Riemann-Roch) vs Striped G=48 Cauchy MDS.
const { loadStack } = require('./load.cjs');
const U = loadStack();

const pts16 = U.hermitianPoints(16), pts256 = U.hermitianPoints(256);
console.log(`Hermitian H_4 / F_16 : ${pts16.count} affine pts (+P_inf = ${pts16.count+1} == Hasse-Weil ${pts16.hasseWeilTotal})`);
console.log(`Hermitian H_16 / F_256: ${pts256.count} affine pts (+P_inf = ${pts256.count+1} == Hasse-Weil ${pts256.hasseWeilTotal}, 16x RS length wall!)`);

const ag16 = U.agHermitianCreate(16, 64, 47);
const msg16 = Array.from({ length: ag16.k }, (_, i) => Uint8Array.from({ length: 16 }, (_, j) => (i * 7 + j * 3) & 15));
const enc16 = U.agHermitianEncode(ag16, msg16);
const mask16 = new Uint8Array(64).fill(1);
for (let e = 0; e < 16; e++) mask16[e] = 0;
const rec16 = U.agHermitianRecover(ag16, enc16, mask16);
const ok16 = !!rec16 && rec16.every((s, i) => s.every((v, j) => v === msg16[i][j]));
console.log(`AG-F16 [n=${ag16.n}, k=${ag16.k}, g=${ag16.g}, d>=${ag16.dGoppa}]: 16 erasures recovered=${ok16}`);

const ag256 = U.agHermitianCreate(256, 512, 439);
const msg256 = Array.from({ length: ag256.k }, (_, i) => Uint8Array.from({ length: 32 }, (_, j) => (i * 31 + j * 13 + 5) & 255));
const enc256 = U.agHermitianEncode(ag256, msg256);
const maskBurst = new Uint8Array(512).fill(1);
let erased = 0;
for (let s = 0; s < 35; s++) { const p = s * 7; if (maskBurst[p]) { maskBurst[p] = 0; erased++; } }
for (let p = 100; p < 512 && erased < 140; p++) { if (maskBurst[p]) { maskBurst[p] = 0; erased++; } }
const ng = U.stripes(320);
let cauchyOk = true;
for (let g = 0; g < ng; g++) {
 let surv = 0;
 for (let slot = g; slot < 512; slot += ng) if (maskBurst[slot]) surv++;
 if (surv < U.groupLen(320, g)) { cauchyOk = false; break; }
}
const t0 = performance.now();
const rec256 = U.agHermitianRecover(ag256, enc256, maskBurst);
const decMs = performance.now() - t0;
const ok256 = !!rec256 && rec256.every((s, i) => s.every((v, j) => v === msg256[i][j]));
console.log(`AG-F256 [n=${ag256.n}, k=${ag256.k}, g=${ag256.g}] vs Cauchy G=48 (${ng} stripes) under ${erased}/512 (${(100*erased/512).toFixed(1)}%) correlated burst:`);
console.log(`  Cauchy G=48 recovered=${cauchyOk} | Hermitian AG (unstriped!) recovered=${ok256} in ${decMs.toFixed(1)} ms`);
