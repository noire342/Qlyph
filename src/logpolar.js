// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Log-Polar Radar — frameless acquisition of the Qlyph Golden Spiral.
// A golden logarithmic spiral r = r0 * PHI^(2θ/π) becomes a STRAIGHT LINE of
// fixed slope m = 2 ln(PHI)/π in (θ, ln r) coordinates. A Hough shear-sum in
// log-polar space therefore locks the Golden Eye + scale/rotation even when the
// obsidian perimeter frame is burnt or cropped away (detectFrameQuads fails).
// Also provides FFT phase correlation + Fourier–Mellin registration for the
// multi-frame super-resolution pipeline.

const LP_M = 2 * Math.log(PHI) / Math.PI; // log-spiral slope in (θ, ln r)

// Iterative radix-2 Cooley–Tukey FFT (in-place). n must be a power of two.
function fftRadix2(re, im, n, inverse) {
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (inverse ? 2 : -2) * Math.PI / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cwr = 1, cwi = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const ur = re[a], ui = im[a];
        const vr = re[b] * cwr - im[b] * cwi, vi = re[b] * cwi + im[b] * cwr;
        re[a] = ur + vr; im[a] = ui + vi;
        re[b] = ur - vr; im[b] = ui - vi;
        const nwr = cwr * wr - cwi * wi; cwi = cwr * wi + cwi * wr; cwr = nwr;
      }
    }
  }
  if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

function nextPow2(x) { let n = 1; while (n < x) n <<= 1; return n; }

// Phase correlation: sub-pixel translation of B relative to A (A,B Float32Array W*H).
function phaseCorrelate(A, B, W, H) {
  const nW = nextPow2(W), nH = nextPow2(H);
  const size = nW * nH;
  const ar = new Float64Array(size), ai = new Float64Array(size);
  const br = new Float64Array(size), bi = new Float64Array(size);
  let mA = 0, mB = 0;
  for (let i = 0; i < W * H; i++) { mA += A[i]; mB += B[i]; }
  mA /= W * H; mB /= W * H;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    ar[y * nW + x] = A[y * W + x] - mA; br[y * nW + x] = B[y * W + x] - mB;
  }
  // 2D FFT = rows then cols
  const fftRows = (re, im, inv) => { const tr = new Float64Array(nW), ti = new Float64Array(nW); for (let y = 0; y < nH; y++) { for (let x = 0; x < nW; x++) { tr[x] = re[y * nW + x]; ti[x] = im[y * nW + x]; } fftRadix2(tr, ti, nW, inv); for (let x = 0; x < nW; x++) { re[y * nW + x] = tr[x]; im[y * nW + x] = ti[x]; } } };
  const fftCols = (re, im, inv) => { const tr = new Float64Array(nH), ti = new Float64Array(nH); for (let x = 0; x < nW; x++) { for (let y = 0; y < nH; y++) { tr[y] = re[y * nW + x]; ti[y] = im[y * nW + x]; } fftRadix2(tr, ti, nH, inv); for (let y = 0; y < nH; y++) { re[y * nW + x] = tr[y]; im[y * nW + x] = ti[y]; } } };
  fftRows(ar, ai, false); fftCols(ar, ai, false);
  fftRows(br, bi, false); fftCols(br, bi, false);
  const cr = new Float64Array(size), ci = new Float64Array(size);
  for (let i = 0; i < size; i++) {
    const rr = ar[i] * br[i] + ai[i] * bi[i], ri = ai[i] * br[i] - ar[i] * bi[i];
    const mag = Math.hypot(rr, ri) || 1e-9;
    cr[i] = rr / mag; ci[i] = ri / mag;
  }
  fftRows(cr, ci, true); fftCols(cr, ci, true);
  let best = -1e9, bx = 0, by = 0;
  for (let y = 0; y < nH; y++) for (let x = 0; x < nW; x++) { const v = cr[y * nW + x]; if (v > best) { best = v; bx = x; by = y; } }
  const wrap = (v, n) => v > n / 2 ? v - n : v;
  let dx = wrap(bx, nW), dy = wrap(by, nH);
  // parabolic sub-pixel
  const at = (x, y) => cr[((y + nH) % nH) * nW + ((x + nW) % nW)];
  const sx = 0.5 * (at(bx - 1, by) - at(bx + 1, by)) / (at(bx - 1, by) - 2 * best + at(bx + 1, by) || 1e-9);
  const sy = 0.5 * (at(bx, by - 1) - at(bx, by + 1)) / (at(bx, by - 1) - 2 * best + at(bx, by + 1) || 1e-9);
  if (Math.abs(sx) < 1) dx += sx; if (Math.abs(sy) < 1) dy += sy;
  return { dx, dy, peak: best };
}

// Bright-ridge mask (spiral white core / gold stroke stands above local mean).
function lpBrightMask(Y, W, H) {
  const S = buildIntegral(Y, W, H);
  const rad = Math.max(6, Math.round(Math.min(W, H) / 26));
  return binarizeIntegral(Y, S, W, H, rad, 4); // 1 where DARKER than mean-bias; we want bright -> invert below
}

// Log-polar Hough lock of the golden spiral around candidate centres.
// Returns {cx, cy, c, score} where ln r = c + LP_M * θ (θ from image +x axis).
function spiralLock(Y, W, H, opts = {}) {
  // Signed local-contrast evidence: white spiral core -> +, dark data -> -, random ~ 0.
  // This gives a far sharper Hough peak than a binary bright mask.
  const S = buildIntegral(Y, W, H);
  const rad = Math.max(5, Math.round(Math.min(W, H) / 30));
  const sW = W + 1;
  const evid = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const y0 = Math.max(0, y - rad), y1 = Math.min(H, y + rad + 1), dy = y1 - y0;
    for (let x = 0; x < W; x++) {
      const x0 = Math.max(0, x - rad), x1 = Math.min(W, x + rad + 1);
      const mean = (S[y1 * sW + x1] - S[y0 * sW + x1] - S[y1 * sW + x0] + S[y0 * sW + x0]) / ((x1 - x0) * dy);
      let e = (Y[y * W + x] - mean) / 34;
      evid[y * W + x] = e > 1 ? 1 : e < -1 ? -1 : e;
    }
  }
  const nTheta = opts.nTheta || 96, nR = opts.nR || 44;
  const lnRmin = Math.log(2.0), lnRmax = Math.log(Math.max(8, Math.min(W, H) * 0.62));
  const dLnR = (lnRmax - lnRmin) / nR;
  const slopePerBin = LP_M * 2 * Math.PI / (nTheta * dLnR);
  const wrapBins = slopePerBin * nTheta;
  const sampleE = (x, y) => {
    const ix = x | 0, iy = y | 0;
    if (ix < 0 || iy < 0 || ix >= W - 1 || iy >= H - 1) return 0;
    return evid[iy * W + ix];
  };
  const scoreCenter = (cx, cy) => {
    const A = new Float32Array(nTheta * nR);
    for (let t = 0; t < nTheta; t++) {
      const th = t * 2 * Math.PI / nTheta, cs = Math.cos(th), sn = Math.sin(th);
      for (let r = 0; r < nR; r++) {
        const rr = Math.exp(lnRmin + (r + 0.5) * dLnR);
        A[t * nR + r] = sampleE(cx + rr * cs, cy + rr * sn);
      }
    }
    let bestC = -1, bestS = -1e9;
    for (let c = 0; c < nR; c++) {
      let s = 0;
      for (let t = 0; t < nTheta; t++) {
        for (let k = 0; k < 4; k++) {
          const rb = Math.round(c + slopePerBin * t + k * wrapBins);
          if (rb >= 0 && rb < nR) s += A[t * nR + rb];
        }
      }
      if (s > bestS) { bestS = s; bestC = c; }
    }
    return { score: bestS, cBin: bestC };
  };
  const stride = Math.max(10, Math.round(Math.min(W, H) / (opts.grid || 16)));
  const peaks = [];
  for (let cy = stride; cy < H - stride; cy += stride) for (let cx = stride; cx < W - stride; cx += stride) {
    const r = scoreCenter(cx, cy);
    peaks.push({ cx, cy, ...r });
  }
  peaks.sort((a, b) => b.score - a.score);
  // refine the top-K coarse peaks on a fine grid (the spiral peak is sharp)
  let ref = null;
  const fine = Math.max(2, stride / 5);
  for (const seed of peaks.slice(0, opts.seeds || 5)) {
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const cx = seed.cx + dx * fine, cy = seed.cy + dy * fine;
      if (cx < 4 || cy < 4 || cx >= W - 4 || cy >= H - 4) continue;
      const r = scoreCenter(cx, cy);
      if (!ref || r.score > ref.score) ref = { cx, cy, ...r };
    }
  }
  if (!ref) return null;
  const c = lnRmin + (ref.cBin + 0.5) * dLnR;
  return { cx: ref.cx, cy: ref.cy, c, score: ref.score, nTheta, nR };
}

// Board geometry helpers (mirror raster.js getBoardTileMaps).
function lpMacroGeom(gridIdx) {
  const [cols, rows] = MACRO_GRIDS[gridIdx], P = TILE_PITCH, dw = cols * P, dh = rows * P;
  let eyeX = (dw - 1) * 0.5, eyeY = (dh - 1) * 0.5, r0 = 0.9;
  if (cols >= 2) {
    const x1 = Math.round(dw * 0.618034), y1 = Math.round(dh * 0.618034);
    const x2 = Math.round(dw * 0.854102), y2 = Math.round(dh * 0.381966);
    eyeX = x1 + (x2 - x1) * 0.62; eyeY = y2 + (y1 - y2) * 0.42; r0 = 1.35;
  }
  return { cols, rows, dw, dh, gw: dw + 14, gh: dh + 14, eyeX: eyeX + 7, eyeY: eyeY + 7, r0, x1: Math.round(dw * 0.618034) + 7, y1: Math.round(dh * 0.618034) + 7 };
}

// Score a candidate rotation by the bright golden-section divider lines.
function lpRotScore(Y, W, H, lock, geom, s, rot) {
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const map = (bx, by) => {
    const dx = bx - geom.eyeX, dy = by - geom.eyeY;
    return { x: lock.cx + s * (dx * cs - dy * sn), y: lock.cy + s * (dx * sn + dy * cs) };
  };
  let good = 0, tot = 0;
  // vertical divider at x1 (bright white core) with dark flank at x1-1
  for (let k = 1; k <= 8; k++) {
    const by = geom.y1 - 7 + (geom.dh * k) / 9;
    const pw = map(geom.x1, by), pk = map(geom.x1 - 1.2, by);
    if (pw.x < 1 || pw.y < 1 || pw.x >= W - 2 || pw.y >= H - 2) continue;
    tot++;
    if (sampleLum(Y, W, H, pw.x, pw.y) - sampleLum(Y, W, H, pk.x, pk.y) >= 12) good++;
  }
  // horizontal divider at y1
  for (let k = 1; k <= 6; k++) {
    const bx = geom.x1 + ((geom.gw - 7 - geom.x1) * k) / 7;
    const pw = map(bx, geom.y1), pk = map(bx, geom.y1 - 1.2);
    if (pw.x < 1 || pw.y < 1 || pw.x >= W - 2 || pw.y >= H - 2) continue;
    tot++;
    if (sampleLum(Y, W, H, pw.x, pw.y) - sampleLum(Y, W, H, pk.x, pk.y) >= 12) good++;
  }
  return tot ? good / tot : 0;
}

// Synthesize frame-quad hypotheses from a spiral lock (frameless acquisition).
// Returns {macro:[quadObj], nano:[quadObj]} compatible with findMacroBoards / scanNanoFromQuads.
function spiralFallbackQuads(Y, W, H, opts = {}) {
  const lock = spiralLock(Y, W, H, opts);
  const FC = 1.85, out = { macro: [], nano: [], lock };
  // Candidate board-centre seeds: image centre (centred crops) + spiral-lock-derived
  // centre + a small offset grid. The golden-spiral eye is offset from board centre,
  // so we also try the lock point directly and a few shifts.
  const seeds = [{ x: W / 2, y: H / 2 }];
  if (lock) {
    seeds.push({ x: lock.cx, y: lock.cy });
    seeds.push({ x: lock.cx - W * 0.12, y: lock.cy - H * 0.10 });
    seeds.push({ x: lock.cx + W * 0.10, y: lock.cy + H * 0.08 });
  }

  // rank grids by aspect-ratio match to the image (crop preserves aspect)
  const imgAsp = W / H;
  const grids = MACRO_GRIDS.map((g, i) => i).sort((a, b) => {
    const ga = lpMacroGeom(a), gb = lpMacroGeom(b);
    const aa = ga.gw / ga.gh, ab = gb.gw / gb.gh;
    return Math.abs(Math.log(aa / imgAsp)) - Math.abs(Math.log(ab / imgAsp));
  });
  const rots = [0, 0.1, -0.1, Math.PI / 2];
  let calls = 0; const maxCalls = opts.maxCalls || 320;
  const seen = [];
  for (const gi of grids.slice(0, opts.maxGrids || 6)) {
    const geom = lpMacroGeom(gi);
    const sBase = Math.min(W / geom.gw, H / geom.gh);
    const sBase2 = Math.max(W / geom.gw, H / geom.gh);
    const scales = [sBase * 0.86, sBase * 0.94, sBase, sBase * 1.06, sBase * 1.12, sBase * 1.2, sBase2 * 1.0, sBase2 * 1.08];
    for (const seed of seeds) {
      for (const s of scales) {
        for (const rot of rots) {
          if (calls++ > maxCalls) return out;
          const cs = Math.cos(rot), sn = Math.sin(rot);
          const map = (bx, by) => { const dx = bx - geom.gw / 2, dy = by - geom.gh / 2; return { x: seed.x + s * (dx * cs - dy * sn), y: seed.y + s * (dx * sn + dy * cs) }; };
          const ord = [map(FC, FC), map(geom.gw - FC, FC), map(geom.gw - FC, geom.gh - FC), map(FC, geom.gh - FC)];
          // validate with the production Golay format reader (the oracle)
          const hit = readFormatOnQuad(Y, W, H, { ord, missing: 1 }, gi);
          if (!hit || hit.ratio < 0.88) continue;
          const spScore = measureGoldenSpiralScore(Y, W, H, hit.proj, hit);
          if (spScore < 0.30) continue;
          const cv = orderConvexQuad(hit.quad, 0.05);
          if (!cv) continue;
          // dedup
          let dup = false;
          for (const o of seen) { let all = true; for (let i = 0; i < 4; i++) { let bd = 1e9; for (let j = 0; j < 4; j++) { const d = Math.hypot(cv.ord[i].x - o[i].x, cv.ord[i].y - o[i].y); if (d < bd) bd = d; } if (bd > 8) { all = false; break; } } if (all) { dup = true; break; } }
          if (dup) continue;
          seen.push(cv.ord);
          out.macro.push({ ord: cv.ord, area: cv.area, thickness: 1.7 * s, missing: 1, spiral: true });
        }
      }
    }
  }
  return out;
}

// Fourier–Mellin registration: estimate scale + rotation + translation of Ymov vs Yref.
function fourierMellinRegister(Yref, Ymov, W, H) {
  const n = nextPow2(Math.max(W, H));
  const magSpec = (Y) => {
    const re = new Float64Array(n * n), im = new Float64Array(n * n);
    let m = 0; for (let i = 0; i < W * H; i++) m += Y[i]; m /= W * H;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) re[y * n + x] = Y[y * W + x] - m;
    const tr = new Float64Array(n), ti = new Float64Array(n);
    for (let y = 0; y < n; y++) { for (let x = 0; x < n; x++) { tr[x] = re[y * n + x]; ti[x] = im[y * n + x]; } fftRadix2(tr, ti, n, false); for (let x = 0; x < n; x++) { re[y * n + x] = tr[x]; im[y * n + x] = ti[x]; } }
    for (let x = 0; x < n; x++) { for (let y = 0; y < n; y++) { tr[y] = re[y * n + x]; ti[y] = im[y * n + x]; } fftRadix2(tr, ti, n, false); for (let y = 0; y < n; y++) { re[y * n + x] = tr[y]; im[y * n + x] = ti[y]; } }
    const mag = new Float64Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const sx = (x + n / 2) % n, sy = (y + n / 2) % n; // fftshift
      mag[sy * n + sx] = Math.log1p(Math.hypot(re[y * n + x], im[y * n + x]));
    }
    return mag;
  };
  const mr = magSpec(Yref), mm = magSpec(Ymov);
  // log-polar resample of magnitude spectra about centre
  const nT = 128, nR = 64, cx = n / 2, cy = n / 2;
  const lnRmin = Math.log(2), lnRmax = Math.log(n / 2);
  const lp = (mag) => {
    const out = new Float32Array(nT * nR);
    for (let t = 0; t < nT; t++) {
      const th = t * Math.PI / nT; // magnitude spectrum is conjugate-symmetric: 0..π suffices
      for (let r = 0; r < nR; r++) {
        const rr = Math.exp(lnRmin + (r + 0.5) * (lnRmax - lnRmin) / nR);
        const x = cx + rr * Math.cos(th), y = cy + rr * Math.sin(th);
        const ix = x | 0, iy = y | 0;
        if (ix >= 0 && iy >= 0 && ix < n - 1 && iy < n - 1) {
          const fx = x - ix, fy = y - iy, i0 = iy * n + ix;
          out[t * nR + r] = (mag[i0] * (1 - fx) + mag[i0 + 1] * fx) * (1 - fy) + (mag[i0 + n] * (1 - fx) + mag[i0 + n + 1] * fx) * fy;
        }
      }
    }
    return out;
  };
  const pc = phaseCorrelate(lp(mr), lp(mm), nR, nT);
  // pc.dx -> ln-radius shift (scale), pc.dy -> theta shift (rotation)
  const dLnR = (lnRmax - lnRmin) / nR;
  const scale = Math.exp(pc.dx * dLnR);
  let rot = pc.dy * Math.PI / nT;
  if (rot > Math.PI / 2) rot -= Math.PI; if (rot < -Math.PI / 2) rot += Math.PI;
  return { scale, rot, peak: pc.peak };
}
