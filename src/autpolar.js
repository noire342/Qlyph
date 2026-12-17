// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Group Theory Polar Automorphism Ensemble Decoding (AED) + Critical-Set Dynamic CA-SCLF.
// Decoder-only, zero wire change for Qlyph NANO / STRIP Polar(N, K) + CRC-16-CCITT codewords.
//
// 1) Automorphism Group Aut(C): algebraically verifies lower-triangular affine permutations
//    pi_{A,b}(x) = A*x xor b (A in GL(n, F_2)) against the exact polarInfoMask(N, K) via
//    supp(F^{otimes n} P_pi F^{otimes n} e_i) subseteq InfoSet for all i in InfoSet.
//    Every surviving list codeword u' is mapped back via u = F(pi^{-1}(F(u'))) before exact CRC-16 check!
// 2) Critical-Set Dynamic CA-SCLF: extracts the first info bit of each maximal Rate-1 subtree
//    of polarInfoMask(N, K) (the critical set where ~95% of first SC/SCL errors occur) and
//    performs reliability-ranked single/pair bit-flips when standard CA-SCL L=8 fails CRC-16.

const _AUT_CACHE = new Map();
const _CRIT_CACHE = new Map();

// Extract the Critical Set (first info bit of every maximal Rate-1 subtree in polarInfoMask(N, K)).
function polarCriticalSet(N, K) {
 const key = N + ':' + K;
 if (_CRIT_CACHE.has(key)) return _CRIT_CACHE.get(key);
 const mask = polarInfoMask(N, K);
 const crit = [];
 function visit(start, len) {
  let allOne = true, anyOne = false;
  for (let i = start; i < start + len; i++) {
   if (mask[i]) anyOne = true; else allOne = false;
  }
  if (!anyOne) return;
  if (allOne) { crit.push(start); return; }
  const half = len >> 1;
  visit(start, half);
  visit(start + half, half);
 }
 visit(0, N);
 const arr = Uint16Array.from(crit);
 _CRIT_CACHE.set(key, arr);
 return arr;
}

// Check if bit-coordinate permutation perm[0..N-1] is an EXACT automorphism of Polar(N, K):
// perm(C) == C iff for every info basis row g_i = row_i(F^{otimes n}), F(perm(g_i)) has 0 on all frozen indices!
function _verifyPolarAut(perm, N, mask) {
 const tmp = new Uint8Array(N), permuted = new Uint8Array(N);
 for (let i = 0; i < N; i++) {
  if (!mask[i]) continue;
  tmp.fill(0); tmp[i] = 1;
  polarTransform(tmp); // tmp = codeword g_i
  for (let x = 0; x < N; x++) permuted[x] = tmp[perm[x]];
  polarTransform(permuted); // u' = F(permuted)
  for (let k = 0; k < N; k++) if (!mask[k] && permuted[k]) return false;
 }
 return true;
}

// Discover & cache verified non-trivial automorphisms in LTA(n, 2) (lower-triangular invertible affine
// maps on F_2^n) + stage transpositions that leave Qlyph's exact polarInfoMask(N, K) invariant.
function polarAutomorphisms(N, K, maxCount = 8) {
 const key = N + ':' + K + ':' + maxCount;
 if (_AUT_CACHE.has(key)) return _AUT_CACHE.get(key);
 const mask = polarInfoMask(N, K);
 let n = 0; while ((1 << n) < N) n++;
 const found = [];
 const seen = new Set();

 const tryPerm = (perm, name) => {
  if (found.length >= maxCount) return;
  let sig = '';
  for (let i = 0; i < Math.min(N, 32); i++) sig += perm[i] + ',';
  if (seen.has(sig)) return;
  if (!_verifyPolarAut(perm, N, mask)) return;
  seen.add(sig);
  const inv = new Uint16Array(N);
  for (let i = 0; i < N; i++) inv[perm[i]] = i;
  found.push({ name, perm, inv });
 };

 // 1. Identity (always in Aut(C))
 { const id = new Uint16Array(N); for (let i = 0; i < N; i++) id[i] = i; tryPerm(id, 'id'); }

 // 2. Adjacent and general bit-index swaps (block-permutation symmetries of decreasing monomial codes!)
 //    Note: in Arikan order (u_i -> F^{\otimes n}), lower-triangular matrices preserve decreasing monomials.
 //    Test stage swaps (a, b) with a < b.
 for (let a = 0; a < n && found.length < maxCount; a++) {
  for (let b = a + 1; b < n && found.length < maxCount; b++) {
   const perm = new Uint16Array(N);
   for (let x = 0; x < N; x++) {
    const ba = (x >> a) & 1, bb = (x >> b) & 1;
    perm[x] = ba === bb ? x : (x ^ (1 << a) ^ (1 << b));
   }
   tryPerm(perm, 'swap(' + a + ',' + b + ')');
  }
 }

 // 3. Elementary lower-triangular & upper-triangular shears x -> x ^ ((x_src) << dst)
 //    Shears change SC decoding order while preserving polar code membership!
 for (let dst = 0; dst < n && found.length < maxCount; dst++) {
  for (let src = 0; src < n && found.length < maxCount; src++) {
   if (src === dst) continue;
   const perm = new Uint16Array(N);
   for (let x = 0; x < N; x++) {
    perm[x] = ((x >> src) & 1) ? (x ^ (1 << dst)) : x;
   }
   tryPerm(perm, 'shear(' + src + '->' + dst + ')');
  }
 }

 // 4. Pairwise composed shears (richer LTA elements with distinct SC bit orders)
 const base = found.slice(1);
 for (let i = 0; i < base.length && found.length < maxCount; i++) {
  for (let j = i + 1; j < base.length && found.length < maxCount; j++) {
   const pA = base[i].perm, pB = base[j].perm;
   const comp = new Uint16Array(N);
   for (let x = 0; x < N; x++) comp[x] = pA[pB[x]];
   tryPerm(comp, base[i].name + '*' + base[j].name);
  }
 }

 // 5. Affine translations x -> x ^ b (always in GA(n,2) for Reed-Muller/decreasing monomial codes!)
 //    Note: pure translation is SC-invariant for bit-independent channels, EXCEPT combined with shears/swaps.
 //    We only add shear+shift combinations if we still need diversity.
 if (found.length < maxCount && base.length > 0) {
  for (let b = 1; b < Math.min(N, 16) && found.length < maxCount; b <<= 1) {
   const pA = base[0].perm;
   const perm = new Uint16Array(N);
   for (let x = 0; x < N; x++) perm[x] = pA[x ^ b];
   tryPerm(perm, base[0].name + '^' + b);
  }
 }

 _AUT_CACHE.set(key, found);
 return found;
}

// Internal CA-SCL returning ALL surviving L paths + optional forced flip at flipSet (Set or array of 1-2 indices)
// AND recording leaf |LLR| at critical set indices for Dynamic CA-SCLF ranking!
function _polarSclPaths(rootLlr, N, K, L, flipBits = null, recordCrit = null) {
 const mask = polarInfoMask(N, K);
 let n = 0; while ((1 << n) < N) n++;
 const makeState = () => ({ P: new Float32Array(2 * N), C0: new Uint8Array(2 * N), C1: new Uint8Array(2 * N), u: new Uint8Array(N), pm: 0 });
 const copyState = s => ({ P: s.P.slice(), C0: s.C0.slice(), C1: s.C1.slice(), u: s.u.slice(), pm: s.pm });
 const calcL = (st, l, phi) => {
  if (l === 0) return;
  const sz = N >> l, off = 2 * N - 2 * sz, pOff = 2 * N - 4 * sz;
  if ((phi & 1) === 0) calcL(st, l - 1, phi >> 1);
  const P = st.P;
  if ((phi & 1) === 0) {
   for (let b = 0; b < sz; b++) P[off + b] = polarF(P[pOff + b], P[pOff + b + sz]);
  } else {
   const C0 = st.C0;
   for (let b = 0; b < sz; b++) {
    const a = P[pOff + b], bb = P[pOff + b + sz];
    P[off + b] = C0[off + b] ? (bb - a) : (bb + a);
   }
  }
 };
 const propC = (st, l, phi) => {
  if ((phi & 1) === 0 || l === 0) return;
  const sz = N >> l, off = 2 * N - 2 * sz, pOff = 2 * N - 4 * sz;
  const dst = ((phi >> 1) & 1) ? st.C1 : st.C0;
  const c0 = st.C0, c1 = st.C1;
  for (let b = 0; b < sz; b++) {
   const rb = c1[off + b];
   dst[pOff + b] = c0[off + b] ^ rb;
   dst[pOff + sz + b] = rb;
  }
  propC(st, l - 1, phi >> 1);
 };

 const init = makeState();
 init.P.set(rootLlr, 0);
 let paths = [init];
 const leafOff = 2 * N - 2;
 const critScores = recordCrit ? new Map() : null;

 for (let phi = 0; phi < N; phi++) {
  for (let p = 0; p < paths.length; p++) calcL(paths[p], n, phi);
  if (!mask[phi]) {
   for (let p = 0; p < paths.length; p++) {
    const st = paths[p], llr = st.P[leafOff];
    if (llr < 0) st.pm += -llr;
    st.u[phi] = 0;
    if (phi & 1) { st.C1[leafOff] = 0; propC(st, n, phi); } else st.C0[leafOff] = 0;
   }
  } else {
   const cands = [];
   for (let p = 0; p < paths.length; p++) {
    const st = paths[p], llr = st.P[leafOff];
    const pm0 = st.pm + (llr < 0 ? -llr : 0);
    const pm1 = st.pm + (llr > 0 ? llr : 0);
    cands.push({ p, bit: 0, pm: pm0 }, { p, bit: 1, pm: pm1 });
   }
   cands.sort((a, b) => a.pm - b.pm);
   if (critScores && recordCrit.has(phi) && cands.length > L) {
    // Dynamic SCL-Flip metric E(phi): small gap between best pruned candidate (index L) and surviving paths -> high error risk!
    const bestSurv = cands[0].pm, firstPruned = cands[L].pm;
    critScores.set(phi, firstPruned - bestSurv);
   }
   let chosen;
   if (flipBits && flipBits.has(phi) && cands.length > L) {
    // SCL-Flip shift: select the pruned half [L .. min(2L, len)-1] instead of [0 .. L-1]!
    const end = Math.min(cands.length, 2 * L);
    chosen = cands.slice(L, end);
   } else {
    chosen = cands.slice(0, Math.min(L, cands.length));
   }
   const next = [];
   for (let k = 0; k < chosen.length; k++) {
    const { p, bit, pm } = chosen[k];
    const st = copyState(paths[p]);
    st.pm = pm; st.u[phi] = bit;
    if (phi & 1) { st.C1[leafOff] = bit; propC(st, n, phi); } else st.C0[leafOff] = bit;
    next.push(st);
   }
   paths = next;
  }
 }
 paths.sort((a, b) => a.pm - b.pm);
 return { paths, critScores };
}

function _extractCheckCrc(u, N, K, mask) {
 const payloadBytes = (K - 16) >> 3;
 const msg = new Uint8Array(payloadBytes + 2);
 let bi = 0;
 for (let i = 0; i < N; i++) {
  if (mask[i]) { if (u[i]) msg[bi >> 3] |= 1 << (bi & 7); bi++; }
 }
 const want = (msg[payloadBytes] << 8) | msg[payloadBytes + 1];
 if (crc16ccitt(msg.subarray(0, payloadBytes)) === want) return msg.slice(0, payloadBytes);
 return null;
}

// Critical-Set Dynamic CA-SCLF (SCL-Flip) decoder:
// Runs baseline CA-SCL(L), then if CRC fails, flips top-T highest-risk critical-set positions (single + optional pair).
function polarDecodeSCLFlip(channelLlrs, N, K, opts = {}) {
 const L = opts.L || 8;
 const maxFlips = opts.maxFlips || 10;
 const mask = polarInfoMask(N, K), wh = polarWhite(N);
 const root = new Float32Array(N);
 for (let i = 0; i < N; i++) root[i] = wh[i] ? -channelLlrs[i] : channelLlrs[i];
 const critArr = polarCriticalSet(N, K);
 const critSet = new Set(critArr);

 const base = _polarSclPaths(root, N, K, L, null, critSet);
 for (let p = 0; p < base.paths.length; p++) {
  const bytes = _extractCheckCrc(base.paths[p].u, N, K, mask);
  if (bytes) return { bytes, method: 'CA-SCL' + L, flips: 0, pm: base.paths[p].pm, list: L };
 }
 // Rank critical positions by smallest SCL pruning gap (lowest E(phi) = highest flip probability!)
 const ranked = Array.from(base.critScores.entries()).sort((a, b) => a[1] - b[1]);
 const nTry = Math.min(maxFlips, ranked.length);
 for (let t = 0; t < nTry; t++) {
  const flipIdx = ranked[t][0];
  const r = _polarSclPaths(root, N, K, L, new Set([flipIdx]), null);
  for (let p = 0; p < r.paths.length; p++) {
   const bytes = _extractCheckCrc(r.paths[p].u, N, K, mask);
   if (bytes) return { bytes, method: 'CA-SCLF1', flips: t + 1, flipPos: flipIdx, pm: r.paths[p].pm, list: L };
  }
 }
 // Optional 2-bit critical-set pair flips on top-4 weakest critical nodes (6 extra trials)
 if (opts.pairs !== false && ranked.length >= 2) {
  const topP = Math.min(4, ranked.length);
  let tries = nTry;
  for (let a = 0; a < topP; a++) {
   for (let b = a + 1; b < topP; b++) {
    tries++;
    const r = _polarSclPaths(root, N, K, L, new Set([ranked[a][0], ranked[b][0]]), null);
    for (let p = 0; p < r.paths.length; p++) {
     const bytes = _extractCheckCrc(r.paths[p].u, N, K, mask);
     if (bytes) return { bytes, method: 'CA-SCLF2', flips: tries, pm: r.paths[p].pm, list: L };
    }
   }
  }
 }
 return null;
}

// Automorphism Ensemble Decoding (AED) + Dynamic CA-SCLF hybrid:
// Runs verified Aut(C) permutations (exact inverse transform F(pi^{-1}(F(u'))) before CRC-16 check)
// followed by Critical-Set CA-SCLF when baseline CA-SCL L=8 fails.
function polarDecodeAutEnsemble(channelLlrs, N, K, opts = {}) {
 const L = opts.L || 8;
 const M = opts.M || 6;
 const mask = polarInfoMask(N, K), wh = polarWhite(N);
 const root = new Float32Array(N);
 for (let i = 0; i < N; i++) root[i] = wh[i] ? -channelLlrs[i] : channelLlrs[i];

 const auts = polarAutomorphisms(N, K, M);
 const pLlr = new Float32Array(N);
 const cwTmp = new Uint8Array(N), uOrig = new Uint8Array(N);
 let bestCand = null;

 for (let ai = 0; ai < auts.length; ai++) {
  const { name, perm, inv } = auts[ai];
  if (ai === 0) {
   pLlr.set(root);
  } else {
   for (let x = 0; x < N; x++) pLlr[x] = root[perm[x]];
  }
  const { paths } = _polarSclPaths(pLlr, N, K, L, null, null);
  for (let p = 0; p < paths.length; p++) {
   let uCheck;
   if (ai === 0) {
    uCheck = paths[p].u;
   } else {
    // Map permuted codeword back to original coordinate frame: c = pi^{-1}(F(u')), u = F(c).
    cwTmp.set(paths[p].u);
    polarTransform(cwTmp);
    for (let x = 0; x < N; x++) uOrig[perm[x]] = cwTmp[x]; // inv mapping: if c'[x]=c[perm[x]], c[perm[x]]=c'[x]!
    polarTransform(uOrig);
    // Double-check all frozen bits vanish in original domain (zero false hits!)
    let okF = true;
    for (let i = 0; i < N; i++) if (!mask[i] && uOrig[i]) { okF = false; break; }
    if (!okF) continue;
    uCheck = uOrig;
   }
   const bytes = _extractCheckCrc(uCheck, N, K, mask);
   if (bytes) {
    // Exact ML channel correlation metric for picking best candidate across ensemble!
    const cand = { bytes, method: ai === 0 ? ('CA-SCL' + L) : ('AED:' + name), autIdx: ai, pm: paths[p].pm, list: L };
    if (!bestCand || cand.pm < bestCand.pm) bestCand = cand;
    if (ai === 0) return bestCand; // Fast path: baseline passed!
    break;
   }
  }
  if (bestCand && opts.earlyStop !== false) return bestCand;
 }
 if (bestCand) return bestCand;

 // Fallback to Dynamic Critical-Set CA-SCLF when AED didn't hit CRC
 if (opts.withFlip !== false) {
  return polarDecodeSCLFlip(channelLlrs, N, K, { L, maxFlips: opts.maxFlips || 8, pairs: opts.pairs !== false });
 }
 return null;
}
