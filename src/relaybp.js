// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Quantum QEC / Spin-Glass Relay-BP (IBM Quantum 2025) + Self-Corrected Min-Sum (SCMS) for QC-LDPC (N=1944).
// Decoder-only, zero wire change: breaks symmetric trapping-set split-belief oscillations via
// disordered per-variable memory strength gamma_v in [gMin, gMax] across relay legs, retaining
// the minimum-syndrome-weight soft posterior to feed into WASM-SIMD BP-OSD (osd.js).

const QLYPH_RELAY_CFG = {
 enabled: true,
 legs: 5,          // Leg 0 = SCMS; Legs 1..R-1 = disordered spin-glass memory + varied min-sum scale
 itersPerLeg: 36,  // Sufficient depth for damped layered min-sum convergence
 alpha: 0.78,
 gMin: 0.04,
 gMax: 0.34,
 useInOsd: false   // Kept opt-in unless Edge V8 AWGN proves clear gain over fast WASM-OSD!
};

const _rbMaxE = Math.max(...ldpcGraphs.map(g => g.varIdx.length));
const _rbPost = new Float32Array(LDPC_N);
const _rbBestPost = new Float32Array(LDPC_N);
const _rbHard = new Uint8Array(LDPC_N);
const _rbMsg = new Float32Array(_rbMaxE);
const _rbPrevQ = new Float32Array(_rbMaxE);
const _rbQBuf = new Float32Array(32);
const _rbGamma = new Float32Array(LDPC_N);

// Deterministic spin-glass disordered memory profile gamma_v in [gMin, gMax] per relay leg.
function _rbFillGamma(leg, gMin, gMax) {
 if (leg === 0) {
  _rbGamma.fill(0.18);
  return;
 }
 let s = (0x9e3779b9 ^ Math.imul(leg + 1, 0x85ebca6b)) >>> 0;
 const span = gMax - gMin;
 for (let i = 0; i < LDPC_N; i++) {
  s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
  _rbGamma[i] = gMin + ((s >>> 0) / 4294967296) * span;
 }
}

function _rbExtractBytes(hard, rateIdx) {
 const nBytes = LDPC_INFO_BYTES[rateIdx], out = new Uint8Array(nBytes);
 for (let i = 0; i < nBytes * 8; i++) if (hard[i]) out[i >> 3] |= 1 << (i & 7);
 return out;
}

// Run Relay-BP + SCMS directly in internal (de-permuted, de-whitened) LLR domain.
// Returns { bytes, leg, iters, synWeight, bestPost } where bestPost is ALWAYS the lowest-syndrome soft posterior.
function relayBpInternal(g, internalCh, rateIdx, opts = {}) {
 const { M, rowPtr, varIdx } = g, E = varIdx.length;
 const legs = opts.legs || QLYPH_RELAY_CFG.legs;
 const itersPerLeg = opts.itersPerLeg || QLYPH_RELAY_CFG.itersPerLeg;
 const alpha = opts.alpha || QLYPH_RELAY_CFG.alpha;
 const gMin = opts.gMin ?? QLYPH_RELAY_CFG.gMin;
 const gMax = opts.gMax ?? QLYPH_RELAY_CFG.gMax;
 const post = _rbPost, hard = _rbHard, msg = _rbMsg, prevQ = _rbPrevQ, qBuf = _rbQBuf, gamma = _rbGamma;

 let bestSyn = M + 1;
 _rbBestPost.set(internalCh);
 for (let i = 0; i < LDPC_N; i++) hard[i] = internalCh[i] < 0 ? 1 : 0;
 const syn0 = ldpcSyndromeWeight(g, hard);
 if (syn0 === 0) return { bytes: _rbExtractBytes(hard, rateIdx), leg: 0, iters: 0, synWeight: 0, bestPost: Float32Array.from(internalCh) };
 bestSyn = syn0;

 let totalIters = 0;
 const legAlphas = [alpha, 0.72, 0.82, 0.75, 0.85, 0.70, 0.80];
 for (let leg = 0; leg < legs; leg++) {
  _rbFillGamma(leg, gMin, gMax);
  const aLeg = legAlphas[leg % legAlphas.length];
  // Relay reset: Leg 0 starts from channel LLRs; Legs 1..R-1 relay with subtle deterministic perturbation
  if (leg === 0) {
   post.set(internalCh);
  } else {
   const blend = 0.15;
   for (let i = 0; i < LDPC_N; i++) {
    let v = internalCh[i] + blend * (_rbBestPost[i] - internalCh[i]);
    if (v > 24) v = 24; else if (v < -24) v = -24;
    post[i] = v;
   }
  }
  msg.fill(0, 0, E);
  prevQ.fill(0, 0, E);
  const useScms = (leg === 0 || leg === 2);

  for (let it = 1; it <= itersPerLeg; it++) {
   totalIters++;
   for (let c = 0; c < M; c++) {
    const s = rowPtr[c], end = rowPtr[c + 1], deg = end - s;
    let sgn = 1, min1 = 1e9, min2 = 1e9, idx1 = 0;
    for (let k = 0; k < deg; k++) {
     const e = s + k, v = varIdx[e];
     let q = post[v] - msg[e];
     // Self-Corrected Min-Sum (SCMS): erase unreliable sign-flipping variable-to-check messages.
     const pq = prevQ[e];
     if (useScms && pq !== 0 && ((q < 0 && pq > 0) || (q > 0 && pq < 0))) {
      q = 0;
     } else if (pq !== 0 && leg > 0) {
      // Spin-glass disordered variable memory damping breaks symmetric split-belief cycles!
      const gv = gamma[v];
      q = (1 - gv) * q + gv * pq;
     }
     prevQ[e] = q;
     qBuf[k] = q;
     let a = q;
     if (q < 0) { sgn = -sgn; a = -q; }
     if (a < min1) { min2 = min1; min1 = a; idx1 = k; }
     else if (a < min2) min2 = a;
    }
    const m1 = aLeg * min1, m2 = aLeg * min2;
    for (let k = 0; k < deg; k++) {
     const e = s + k, q = qBuf[k];
     const esgn = q < 0 ? -sgn : sgn;
     const r = esgn * (k === idx1 ? m2 : m1);
     msg[e] = r;
     let nv = q + r;
     if (nv > 24) nv = 24; else if (nv < -24) nv = -24;
     post[varIdx[e]] = nv;
    }
   }
   for (let i = 0; i < LDPC_N; i++) hard[i] = post[i] < 0 ? 1 : 0;
   const sw = ldpcSyndromeWeight(g, hard);
   if (sw === 0) {
    return { bytes: _rbExtractBytes(hard, rateIdx), leg, iters: totalIters, synWeight: 0, bestPost: Float32Array.from(post) };
   }
   if (sw < bestSyn) {
    bestSyn = sw;
    _rbBestPost.set(post);
   }
  }
 }
 return { bytes: null, leg: legs, iters: totalIters, synWeight: bestSyn, bestPost: Float32Array.from(_rbBestPost) };
}

// Public wrapper accepting channel-ordered LLRs: runs Relay-BP, then optionally WASM-SIMD OSD on best low-syndrome posterior.
function ldpcDecodeRelayBP(channelLlrs, rateIdx, opts = {}) {
 const g = ldpcGraphs[rateIdx];
 const internalCh = new Float32Array(LDPC_N);
 for (let i = 0; i < LDPC_N; i++) {
  let v = channelLlrs[ldpcPerm[i]];
  if (ldpcWhite[i]) v = -v;
  if (v > 24) v = 24; else if (v < -24) v = -24;
  internalCh[i] = v;
 }
 const rb = relayBpInternal(g, internalCh, rateIdx, opts);
 if (rb.bytes) return { bytes: rb.bytes, method: 'RelayBP-L' + rb.leg, iters: rb.iters, synWeight: 0 };
 if (opts.withOsd && typeof osdDecodeInternal === 'function') {
  const order = opts.osdOrder ?? 1;
  const osd = osdDecodeInternal(g, rb.bestPost, rateIdx, order);
  if (osd && osd.bytes) return { bytes: osd.bytes, method: 'RelayBP+OSD' + order, iters: rb.iters, synWeight: rb.synWeight };
 }
 return null;
}
