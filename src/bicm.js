// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// BICM-ID — Bit-Interleaved Coded Modulation with Iterative Demapping on the
// CMYK regular tetrahedron [0(K),5(M),6(Y),3(C)]. Instead of treating b0,b1 as
// independent, the joint 4-state demapper and the two LDPC decoders exchange
// EXTRINSIC LLRs inside the loop (not only at the end), recovering most of the
// +0.5..1.0 dB that a non-binary GF(4) code would give — without changing the
// on-disk format, so every already-printed Qlyph stays readable.
// LLR convention: positive => bit 0.

// Joint tetrahedron demapper with a-priori LLRs (a0,a1) -> extrinsic (b0,b1).
// planes are unmixed ±1 soft channels; stats = {vR,vG,vB}.
function demapC4Joint(uR, uG, uB, k, stats, a0, a1) {
  const sR = 1 / stats.vR, sG = 1 / stats.vG, sB = 1 / stats.vB;
  const r = uR[k] * sR, g = uG[k] * sG, b = uB[k] * sB;
  const p0 = a0 || 0, p1 = a1 || 0;
  const l00 = 0.5 * (r + g + b) + 0.5 * (p0 + p1);
  const l01 = 0.5 * (-r + g - b) + 0.5 * (p0 - p1);
  const l10 = 0.5 * (-r - g + b) + 0.5 * (-p0 + p1);
  const l11 = 0.5 * (r - g - b) + 0.5 * (-p0 - p1);
  const Lb0 = logAdd(l00, l01) - logAdd(l10, l11);
  const Lb1 = logAdd(l00, l10) - logAdd(l01, l11);
  return { e0: Lb0 - p0, e1: Lb1 - p1, Lb0, Lb1 };
}

// Fast BICM-ID middle tier: mean-field Potts relaxation + extrinsic LDPC exchange,
// no Simulated Bifurcation (cheaper than the full Ising fallback).
function bicmIdDecode(obsPlanes, colorMode, ldpcRate, N, PAD, tmap, opts = {}) {
  if (typeof isingDecodeTile !== 'function') return null;
  return isingDecodeTile(obsPlanes, colorMode, ldpcRate, N, PAD, tmap, {
    iters: opts.iters || 28, bicmRounds: opts.bicmRounds || 4, skipSB: true, maxIter: opts.maxIter || 28,
  });
}
