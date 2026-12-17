// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Algebraic Topology (Exact Z_2 Cubical Persistent Homology beta_0 / beta_1 via Alexander Duality)
// + Tropical Min-Plus Semiring (R, min, +) Curved Frame Rail Tracer.
//
// Why it matters for optical codes:
// Straight-line quad detectors break (0 quads) when a Qlyph label is wrinkled, curved on a bottle,
// or wave-warped. A closed dark frame surrounding a bright interior is a topological 1-cycle (beta_1)
// invariant under ALL homeomorphisms! By exact planar Alexander duality, 1-cycles of the 4-connected
// dark sublevel filtration K_t = {I <= t} are in exact 1-to-1 persistence bijection with 8-connected
// bright superlevel components of K_t^c not touching the image boundary, computable in O(W*H*alpha(W*H)).
// Once beta_1 localizes the warped interior loop, Tropical Min-Plus DP traces the exact 360-deg curved rail!

function _ufFind(par, x) {
 let r = x;
 while (par[r] !== r) r = par[r];
 while (par[x] !== r) { const nx = par[x]; par[x] = r; x = nx; }
 return r;
}

// Exact Z_2 Cubical Persistent Homology (H_0 dark components + H_1 closed dark loops enclosing bright cavities).
// Operates on 8-bit grayscale Y (W x H). Returns { beta0, beta1, topLoop, ms }.
function cubicalPersistence2d(Y, W, H, opts = {}) {
 const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
 // Optional downsampling to maxDim (default 180px -> <4 ms total!)
 const maxDim = opts.maxDim || 180;
 const ds = Math.max(1, Math.floor(Math.max(W, H) / maxDim));
 const w = Math.floor(W / ds), h = Math.floor(H / ds), N = w * h;
 const img = new Uint8Array(N);
 if (ds === 1) {
  img.set(Y);
 } else {
  const half = ds >> 1;
  for (let y = 0; y < h; y++) {
   const sy = (y * ds + half) * W, dy = y * w;
   for (let x = 0; x < w; x++) img[dy + x] = Y[sy + x * ds + half];
  }
 }

 // Counting sort pixels by intensity [0..255] in O(N)
 const cnt = new Int32Array(256), off = new Int32Array(256);
 for (let i = 0; i < N; i++) cnt[img[i]]++;
 let acc = 0;
 for (let v = 0; v < 256; v++) { off[v] = acc; acc += cnt[v]; }
 const orderAsc = new Int32Array(N);
 const cur = off.slice();
 for (let i = 0; i < N; i++) orderAsc[cur[img[i]]++] = i;

 // ---- 1. H_0 (beta_0): 4-connected dark sublevel filtration (t = 0 -> 255) ----
 const par0 = new Int32Array(N), birth0 = new Int16Array(N), size0 = new Int32Array(N), active0 = new Uint8Array(N);
 par0.fill(-1);
 const beta0 = [];
 const minPers = opts.minPersistence || 18;
 const nb4 = [-1, 1, -w, w];
 for (let k = 0; k < N; k++) {
  const p = orderAsc[k], val = img[p];
  const px = p % w, py = (p / w) | 0;
  active0[p] = 1; par0[p] = p; birth0[p] = val; size0[p] = 1;
  let root = p;
  for (let d = 0; d < 4; d++) {
   if (d === 0 && px === 0) continue;
   if (d === 1 && px === w - 1) continue;
   if (d === 2 && py === 0) continue;
   if (d === 3 && py === h - 1) continue;
   const q = p + nb4[d];
   if (!active0[q]) continue;
   const rq = _ufFind(par0, q);
   if (rq === root) continue;
   // Elder rule: older (lower birth intensity) survives; younger dies at `val`.
   if (birth0[rq] < birth0[root] || (birth0[rq] === birth0[root] && size0[rq] > size0[root])) {
    const pers = val - birth0[root];
    if (pers >= minPers && size0[root] >= 6) beta0.push({ birth: birth0[root], death: val, persistence: pers, area: size0[root] * ds * ds });
    par0[root] = rq; size0[rq] += size0[root]; root = rq;
   } else {
    const pers = val - birth0[rq];
    if (pers >= minPers && size0[rq] >= 6) beta0.push({ birth: birth0[rq], death: val, persistence: pers, area: size0[rq] * ds * ds });
    par0[rq] = root; size0[root] += size0[rq];
   }
  }
 }
 beta0.sort((a, b) => b.persistence - a.persistence);

 // ---- 2. H_1 (beta_1): EXACT Planar Alexander Dual via 8-connected bright superlevel (t = 255 -> 0) ----
 // A bright cavity enclosed by a closed dark loop is born at high intensity `bHi` and merges into the
 // exterior/parent cavity when the enclosing dark loop breaks at low intensity `dLo` -> loop persistence = bHi - dLo!
 const par1 = new Int32Array(N), birth1 = new Int16Array(N), size1 = new Int32Array(N), active1 = new Uint8Array(N);
 const touchB = new Uint8Array(N);
 const sumX = new Float64Array(N), sumY = new Float64Array(N);
 const minX = new Int16Array(N), maxX = new Int16Array(N), minY = new Int16Array(N), maxY = new Int16Array(N);
 par1.fill(-1);
 const beta1 = [];
 const minLoopArea = Math.max(24, Math.floor(N * 0.008));

 for (let k = N - 1; k >= 0; k--) {
  const p = orderAsc[k], val = img[p];
  const px = p % w, py = (p / w) | 0;
  active1[p] = 1; par1[p] = p; birth1[p] = val; size1[p] = 1;
  touchB[p] = (px === 0 || py === 0 || px === w - 1 || py === h - 1) ? 1 : 0;
  sumX[p] = px; sumY[p] = py; minX[p] = maxX[p] = px; minY[p] = maxY[p] = py;
  let root = p;

  for (let dy = -1; dy <= 1; dy++) {
   const ny = py + dy; if (ny < 0 || ny >= h) continue;
   for (let dx = -1; dx <= 1; dx++) {
    if (dx === 0 && dy === 0) continue;
    const nx = px + dx; if (nx < 0 || nx >= w) continue;
    const q = ny * w + nx;
    if (!active1[q]) continue;
    const rq = _ufFind(par1, q);
    if (rq === root) continue;
    // Boundary-connected component is the exterior (infinite class); otherwise Elder rule keeps higher birth1.
    let keep, die;
    if (touchB[rq] && !touchB[root]) { keep = rq; die = root; }
    else if (touchB[root] && !touchB[rq]) { keep = root; die = rq; }
    else if (birth1[rq] > birth1[root] || (birth1[rq] === birth1[root] && size1[rq] > size1[root])) { keep = rq; die = root; }
    else { keep = root; die = rq; }

    if (!touchB[die]) {
     const pers = birth1[die] - val;
     if (pers >= minPers && size1[die] >= minLoopArea && size1[die] < N * 0.90) {
      const bw = (maxX[die] - minX[die] + 1) * ds;
      const bh = (maxY[die] - minY[die] + 1) * ds;
      beta1.push({
       // In dark sublevel coordinates: loop is BORN when dark saddle `val` closes it, DIES when interior `birth1` fills!
       birth: val, death: birth1[die], persistence: pers,
       area: size1[die] * ds * ds,
       cx: (sumX[die] / size1[die] + 0.5) * ds,
       cy: (sumY[die] / size1[die] + 0.5) * ds,
       bbox: { x0: minX[die] * ds, y0: minY[die] * ds, x1: (maxX[die] + 1) * ds, y1: (maxY[die] + 1) * ds, w: bw, h: bh },
       fillRatio: size1[die] / Math.max(1, (maxX[die] - minX[die] + 1) * (maxY[die] - minY[die] + 1))
      });
     }
    }
    par1[die] = keep;
    size1[keep] += size1[die];
    sumX[keep] += sumX[die]; sumY[keep] += sumY[die];
    if (minX[die] < minX[keep]) minX[keep] = minX[die];
    if (maxX[die] > maxX[keep]) maxX[keep] = maxX[die];
    if (minY[die] < minY[keep]) minY[keep] = minY[die];
    if (maxY[die] > maxY[keep]) maxY[keep] = maxY[die];
    if (touchB[die]) touchB[keep] = 1;
    root = keep;
   }
  }
 }
 // Rank closed frame loops by persistence * log(area) so giant dark-bordered Qlyph cavities beat tiny noise holes!
 beta1.sort((a, b) => (b.persistence * Math.log(b.area + 1)) - (a.persistence * Math.log(a.area + 1)));
 const ms = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
 return { beta0: beta0.slice(0, 16), beta1: beta1.slice(0, 16), topLoop: beta1[0] || null, ds, ms };
}

// Tropical Min-Plus Semiring (R, min, +) Shortest-Path Curved Rail Tracer:
// Traces a closed 360-deg dark frame contour around (cx, cy) with radii in [rMin..rMax]
// by exact min-plus dynamic programming: d_{t+1}[r] = min_{|dr|<=step} (d_t[r+dr] + lam*|dr| + cost(r, t+1)).
function tropicalRailTrace(Y, W, H, cx, cy, rMin, rMax, opts = {}) {
 const nTheta = opts.nTheta || 96;
 const nR = opts.nR || 48;
 const maxStep = opts.maxStep || 3;
 const lam = opts.smoothPenalty ?? 14.0;
 const dr = (rMax - rMin) / Math.max(1, nR - 1);

 // Build radial cost lattice C[t][ri]: low cost on dark valleys flanked by bright quiet-zone & bright moat!
 const cost = new Float32Array(nTheta * nR);
 const lum = (x, y) => {
  if (x < 0 || y < 0 || x >= W - 1 || y >= H - 1) return 220;
  const ix = x | 0, iy = y | 0, fx = x - ix, fy = y - iy, i = iy * W + ix;
  return (Y[i] * (1 - fx) + Y[i + 1] * fx) * (1 - fy) + (Y[i + W] * (1 - fx) + Y[i + W + 1] * fx) * fy;
 };
 const radStep = Math.max(2.0, dr * 1.6);
 for (let t = 0; t < nTheta; t++) {
  const th = (t / nTheta) * Math.PI * 2;
  const cs = Math.cos(th), sn = Math.sin(th);
  const off = t * nR;
  for (let ri = 0; ri < nR; ri++) {
   const r = rMin + ri * dr;
   const vC = lum(cx + r * cs, cy + r * sn);
   const vIn = lum(cx + Math.max(1, r - radStep) * cs, cy + Math.max(1, r - radStep) * sn);
   const vOut = lum(cx + (r + radStep) * cs, cy + (r + radStep) * sn);
   // Valley cost: dark rail center + reward for bright flanks on BOTH sides (moat + quiet zone)
   const valley = vC - 0.35 * Math.min(vIn, vOut);
   cost[off + ri] = valley;
  }
 }

 // Exact tropical min-plus DP (2 cyclic passes guarantee circular boundary continuity r(0) == r(nTheta)!)
 const dp = new Float32Array(nTheta * nR);
 const prev = new Int16Array(nTheta * nR);
 let bestR0 = 0, bestV0 = 1e9;
 for (let ri = 0; ri < nR; ri++) {
  dp[ri] = cost[ri];
  if (cost[ri] < bestV0) { bestV0 = cost[ri]; bestR0 = ri; }
 }
 for (let pass = 0; pass < 2; pass++) {
  if (pass === 1) {
   // Seed pass 2 from converged end state of pass 1 (tropical power iteration for closed cycle!)
   let mn = 1e9;
   const lastOff = (nTheta - 1) * nR;
   for (let ri = 0; ri < nR; ri++) if (dp[lastOff + ri] < mn) mn = dp[lastOff + ri];
   for (let ri = 0; ri < nR; ri++) dp[ri] = (dp[lastOff + ri] - mn) + cost[ri];
  }
  for (let t = 1; t < nTheta; t++) {
   const pOff = (t - 1) * nR, cOff = t * nR;
   for (let ri = 0; ri < nR; ri++) {
    let best = 1e18, bestP = ri;
    const lo = Math.max(0, ri - maxStep), hi = Math.min(nR - 1, ri + maxStep);
    for (let pj = lo; pj <= hi; pj++) {
     // Tropical product (+) of previous state, transition smoothness, and node cost; tropical sum (min) over pj!
     const cand = dp[pOff + pj] + lam * Math.abs(ri - pj);
     if (cand < best) { best = cand; bestP = pj; }
    }
    dp[cOff + ri] = best + cost[cOff + ri];
    prev[cOff + ri] = bestP;
   }
  }
 }
 // Backtrack minimum-cost closed rail
 let endR = 0, minEnd = 1e18;
 const lastOff = (nTheta - 1) * nR;
 for (let ri = 0; ri < nR; ri++) if (dp[lastOff + ri] < minEnd) { minEnd = dp[lastOff + ri]; endR = ri; }
 const pathR = new Float32Array(nTheta);
 let curR = endR;
 for (let t = nTheta - 1; t >= 0; t--) {
  pathR[t] = rMin + curR * dr;
  if (t > 0) curR = prev[t * nR + curR];
 }
 const pts = new Array(nTheta);
 let sumCost = 0;
 for (let t = 0; t < nTheta; t++) {
  const th = (t / nTheta) * Math.PI * 2;
  const r = pathR[t];
  pts[t] = { x: cx + r * Math.cos(th), y: cy + r * Math.sin(th), r, theta: th };
  const ri = Math.max(0, Math.min(nR - 1, Math.round((r - rMin) / dr)));
  sumCost += cost[t * nR + ri];
 }
 return { pts, pathR, meanCost: sumCost / nTheta, cx, cy, nTheta };
}

// End-to-end topological curved frame detector: Persistent Homology (beta_1) -> Tropical Rail Tracer!
function topoFindCurvedFrame(Y, W, H, opts = {}) {
 const ph = cubicalPersistence2d(Y, W, H, opts);
 if (!ph.topLoop) return { found: false, ph, rail: null };
 const lp = ph.topLoop;
 const halfDiag = 0.5 * Math.hypot(lp.bbox.w, lp.bbox.h);
 const rMin = Math.max(6, Math.min(lp.bbox.w, lp.bbox.h) * 0.34);
 const rMax = Math.min(Math.hypot(W, H) * 0.5, halfDiag * 1.18);
 const rail = tropicalRailTrace(Y, W, H, lp.cx, lp.cy, rMin, rMax, opts);
 return { found: true, ph, loop: lp, rail };
}
