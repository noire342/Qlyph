// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// ORBGRAND — Ordered Reliability Bits Guessing Random Additive Noise Decoding.
// Universal soft-decision ML-ish decoder for the Qlyph NANO/STRIP polar codewords:
// instead of traversing the polar tree, it guesses channel error patterns in
// increasing logistic-weight order (sum of reliability ranks) and tests code
// membership + CRC-16 directly. Near-ML at short blocklengths (N=128..2048),
// approaching the Polyanskiy-Poor-Verdu finite-blocklength bound at moderate noise.
//
// Key speed trick: the Arikan transform F^{otimes n} is self-inverse over GF(2),
// so u = F(c). Flipping channel bit j XORs u at exactly the SUBMASKS of j
// (row j of F^{otimes n}: entry k is 1 iff k & ~j == 0). We maintain u and the
// frozen-bit violation count INCREMENTALLY (~2^{popcount(j)} ops per flip,
// avg ~86 for N=2048) instead of re-running the O(N log N) transform per query.
// LLR convention: positive => bit 0, negative => bit 1.

const _GRAND_CACHE = new Map(); // N -> {sub: Uint16Array[], frozen: Uint8Array, mask, wh, order helpers}

function grandPrepare(N, K) {
  const key = N + ':' + K;
  if (_GRAND_CACHE.has(key)) return _GRAND_CACHE.get(key);
  const mask = polarInfoMask(N, K), wh = polarWhite(N);
  const frozen = new Uint8Array(N);
  let nFrozen = 0;
  for (let i = 0; i < N; i++) { if (!mask[i]) { frozen[i] = 1; nFrozen++; } }
  // Precompute submask lists for every channel position (total size 3^n).
  const sub = new Array(N);
  for (let j = 0; j < N; j++) {
    const cnt = 1 << popcount32(j);
    const list = new Uint16Array(cnt);
    let k = j, idx = 0;
    for (;;) { list[idx++] = k; if (k === 0) break; k = (k - 1) & j; }
    sub[j] = list;
  }
  const infoIdx = [];
  for (let i = 0; i < N; i++) if (mask[i]) infoIdx.push(i);
  const prep = { mask, wh, frozen, nFrozen, sub, infoIdx: Uint16Array.from(infoIdx) };
  _GRAND_CACHE.set(key, prep);
  return prep;
}
function popcount32(x) {
  x = x - ((x >> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >> 2) & 0x33333333);
  x = (x + (x >> 4)) & 0x0f0f0f0f;
  return (Math.imul(x, 0x01010101) >> 24) & 63;
}

// Generate integer partitions of W into DISTINCT positive parts <= maxPart,
// as arrays of parts (each part p means: flip the channel bit at reliability rank p-1).
// Cached per (W, maxPart) — the enumeration is shared across all codewords.
const _PART_CACHE = new Map();
function distinctPartitions(W, maxPart) {
  const key = W + ':' + maxPart;
  if (_PART_CACHE.has(key)) return _PART_CACHE.get(key);
  const out = [];
  const rec = (rem, maxP, cur) => {
    if (rem === 0) { out.push(Uint16Array.from(cur)); return; }
    for (let p = Math.min(rem, maxP); p >= 1; p--) {
      cur.push(p);
      rec(rem - p, p - 1, cur);
      cur.pop();
      if (out.length > 200000) return; // hard safety cap
    }
  };
  rec(W, maxPart, []);
  _PART_CACHE.set(key, out);
  return out;
}

// ORBGRAND soft decoder for a polar (N,K) codeword with 16-bit CRC aid.
// Returns {bytes, queries, weight} or null. maxQueries bounds latency.
function orbgrandPolar(channelLlrs, N, K, maxQueries = 60000) {
  const prep = grandPrepare(N, K);
  const { wh, frozen, sub, infoIdx } = prep;
  const payloadBytes = (K - 16) >> 3;
  if (payloadBytes <= 0) return null;
  // Base hard decision (de-whitened channel codeword) and its u-domain syndrome.
  const c = new Uint8Array(N);
  const order = new Uint16Array(N);
  const absL = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const l = channelLlrs[i];
    c[i] = (l < 0 ? 1 : 0) ^ wh[i];
    absL[i] = l < 0 ? -l : l;
    order[i] = i;
  }
  order.sort((a, b) => absL[a] - absL[b]); // least reliable first
  const u = new Uint8Array(N);
  for (let i = 0; i < N; i++) u[i] = c[i];
  polarTransform(u); // u = F(c)
  let viol = 0;
  for (let i = 0; i < N; i++) if (frozen[i] && u[i]) viol++;

  const msg = new Uint8Array(payloadBytes + 2);
  const checkCrc = () => {
    msg.fill(0);
    for (let bi = 0; bi < infoIdx.length; bi++) if (u[infoIdx[bi]]) msg[bi >> 3] |= 1 << (bi & 7);
    const want = (msg[payloadBytes] << 8) | msg[payloadBytes + 1];
    return crc16ccitt(msg.subarray(0, payloadBytes)) === want;
  };
  const flip = (j) => {
    const list = sub[j];
    for (let t = 0; t < list.length; t++) {
      const k = list[t];
      if (frozen[k]) viol += u[k] ? -1 : 1;
      u[k] ^= 1;
    }
  };
  let queries = 0;
  if (viol === 0 && checkCrc()) return { bytes: msg.slice(0, payloadBytes), queries: 0, weight: 0 };

  const nInfoBits = payloadBytes * 8;
  // Logistic-weight enumeration: W = 1,2,... ; patterns = distinct partitions of W.
  const maxW = Math.min(N, 90);
  for (let W = 1; W <= maxW && queries < maxQueries; W++) {
    const parts = distinctPartitions(W, Math.min(N, W));
    for (let pi = 0; pi < parts.length && queries < maxQueries; pi++) {
      const pat = parts[pi];
      let ok = true;
      for (let t = 0; t < pat.length; t++) {
        const rank = pat[t] - 1;
        if (rank >= N) { ok = false; break; }
        flip(order[rank]);
      }
      queries++;
      if (ok && viol === 0 && checkCrc()) {
        return { bytes: msg.slice(0, payloadBytes), queries, weight: W };
      }
      for (let t = 0; t < pat.length; t++) {
        const rank = pat[t] - 1;
        if (rank < N) flip(order[rank]); // undo
      }
    }
  }
  return null;
}
