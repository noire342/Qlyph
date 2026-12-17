// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Physical CMYK print model for real photographs of printed Qlyph codes.
// Paper is not a monitor: light enters the fibres and bounces through the ink
// micro-dots (Yule–Nielsen optical dot gain / Neugebauer), curving the CMYK
// tetrahedron in sRGB and creating colour casts under mixed LED/tungsten light.
// This unmixes in LINEARISED light with a fitted Yule–Nielsen n-factor and a
// local Retinex white-balance surface measured along the white spiral pilots,
// instead of a single linear 3x4 matrix on gamma-encoded sRGB.

const SRGB_LIN = (() => {
  const t = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const c = i / 255;
    t[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }
  return t;
})();

// IRLS affine 3x4 fit (Huber/Tukey) on known cells in a given reflectance space.
function physFitAffine(obs) {
  const fit = (wts) => {
    const A = Array.from({ length: 4 }, () => new Float64Array(4));
    const bR = new Float64Array(4), bG = new Float64Array(4), bB = new Float64Array(4);
    for (let i = 0; i < obs.length; i++) {
      const o = obs[i], wt = wts[i], f = [o.r, o.g, o.b, 1];
      for (let a = 0; a < 4; a++) {
        bR[a] += wt * f[a] * o.tR; bG[a] += wt * f[a] * o.tG; bB[a] += wt * f[a] * o.tB;
        for (let b = 0; b < 4; b++) A[a][b] += wt * f[a] * f[b];
      }
    }
    for (let a = 0; a < 3; a++) A[a][a] += 1e-3; A[3][3] += 1e-5;
    const cl = () => A.map(r => r.slice());
    return [solveLinear(cl(), bR, 4), solveLinear(cl(), bG, 4), solveLinear(cl(), bB, 4)];
  };
  let wts = obs.map(o => o.w || 1);
  let [wR, wG, wB] = fit(wts);
  if (wR && wG && wB) {
    for (let i = 0; i < obs.length; i++) {
      const o = obs[i];
      const eR = wR[0] * o.r + wR[1] * o.g + wR[2] * o.b + wR[3] - o.tR;
      const eG = wG[0] * o.r + wG[1] * o.g + wG[2] * o.b + wG[3] - o.tG;
      const eB = wB[0] * o.r + wB[1] * o.g + wB[2] * o.b + wB[3] - o.tB;
      wts[i] = (o.w || 1) / (1 + (eR * eR + eG * eG + eB * eB) * 3.5);
    }
    const r2 = fit(wts);
    if (r2[0] && r2[1] && r2[2]) { wR = r2[0]; wG = r2[1]; wB = r2[2]; }
  }
  if (!wR || !wG || !wB) return null;
  return { wR, wG, wB };
}

// Generic physical unmix. buf: Float32Array(N*N*3) sRGB 0..255.
// known: [{cx,cy,tR,tG,tB,w}] in buffer coords. Returns {uR,uG,uB,n} or null.
function physicalUnmix(buf, N, known, colorMode) {
  const M = N * N;
  // 1) linearise
  const lin = new Float32Array(M * 3);
  for (let i = 0; i < M; i++) {
    lin[i * 3] = SRGB_LIN[Math.max(0, Math.min(255, buf[i * 3] | 0))];
    lin[i * 3 + 1] = SRGB_LIN[Math.max(0, Math.min(255, buf[i * 3 + 1] | 0))];
    lin[i * 3 + 2] = SRGB_LIN[Math.max(0, Math.min(255, buf[i * 3 + 2] | 0))];
  }
  // 2) local Retinex white surface from white known cells (tR=tG=tB=-1)
  const whites = known.filter(k => k.tR === -1 && k.tG === -1 && k.tB === -1);
  let whiteSurf = null;
  if (whites.length >= 6) {
    whiteSurf = [0, 1, 2].map(c => {
      const A = Array.from({ length: 4 }, () => new Float64Array(4)), rhs = new Float64Array(4);
      for (const k of whites) {
        const u = (k.cx - N * 0.5) / N, v = (k.cy - N * 0.5) / N;
        const f = [1, u, v, u * v], val = lin[(k.cy * N + k.cx) * 3 + c];
        for (let a = 0; a < 4; a++) { rhs[a] += f[a] * val; for (let b = a; b < 4; b++) A[a][b] += f[a] * f[b]; }
      }
      for (let a = 0; a < 4; a++) { A[a][a] += 0.02; for (let b = 0; b < a; b++) A[a][b] = A[b][a]; }
      return solveLinear(A, rhs, 4);
    });
    if (whiteSurf.some(w => !w)) whiteSurf = null;
  }
  const norm = new Float32Array(M * 3);
  for (let i = 0; i < M; i++) {
    const cx = i % N, cy = (i / N) | 0;
    const u = (cx - N * 0.5) / N, v = (cy - N * 0.5) / N;
    for (let c = 0; c < 3; c++) {
      let val = lin[i * 3 + c];
      if (whiteSurf) {
        const w = whiteSurf[c];
        let ref = w[0] + w[1] * u + w[2] * v + w[3] * u * v;
        ref = Math.max(0.25, ref);
        val = val / ref;
      }
      norm[i * 3 + c] = val;
    }
  }
  // normalise known-cell observations into the same space
  const obsBase = known.map(k => {
    const i = k.cy * N + k.cx;
    return { r: norm[i * 3], g: norm[i * 3 + 1], b: norm[i * 3 + 2], tR: k.tR, tG: k.tG, tB: k.tB, w: k.w || 1 };
  });
  // 3) Yule–Nielsen n-factor search: R_eff = R^(1/n)
  const nCands = [1.0, 1.4, 1.8, 2.3, 3.0];
  let best = null;
  for (const n of nCands) {
    const inv = 1 / n;
    const obs = obsBase.map(o => ({ r: Math.pow(Math.max(0, o.r), inv), g: Math.pow(Math.max(0, o.g), inv), b: Math.pow(Math.max(0, o.b), inv), tR: o.tR, tG: o.tG, tB: o.tB, w: o.w }));
    const fit = physFitAffine(obs);
    if (!fit) continue;
    let mse = 0, cnt = 0;
    for (const o of obs) {
      const eR = fit.wR[0] * o.r + fit.wR[1] * o.g + fit.wR[2] * o.b + fit.wR[3] - o.tR;
      const eG = fit.wG[0] * o.r + fit.wG[1] * o.g + fit.wG[2] * o.b + fit.wG[3] - o.tG;
      const eB = fit.wB[0] * o.r + fit.wB[1] * o.g + fit.wB[2] * o.b + fit.wB[3] - o.tB;
      mse += eR * eR + eG * eG + eB * eB; cnt++;
    }
    mse /= Math.max(1, cnt);
    if (!best || mse < best.mse) best = { n, fit, mse };
  }
  if (!best) return null;
  const { fit, n } = best, inv = 1 / n;
  const uR = new Float32Array(M), uG = new Float32Array(M), uB = new Float32Array(M);
  for (let i = 0; i < M; i++) {
    const r = Math.pow(Math.max(0, norm[i * 3]), inv), g = Math.pow(Math.max(0, norm[i * 3 + 1]), inv), b = Math.pow(Math.max(0, norm[i * 3 + 2]), inv);
    uR[i] = fit.wR[0] * r + fit.wR[1] * g + fit.wR[2] * b + fit.wR[3];
    uG[i] = fit.wG[0] * r + fit.wG[1] * g + fit.wG[2] * b + fit.wG[3];
    uB[i] = fit.wB[0] * r + fit.wB[1] * g + fit.wB[2] * b + fit.wB[3];
  }
  if (colorMode === 0) {
    for (let i = 0; i < M; i++) { const y = 0.299 * uR[i] + 0.587 * uG[i] + 0.114 * uB[i]; uR[i] = uG[i] = uB[i] = y; }
  }
  return { uR, uG, uB, n };
}

// MACRO tile wrapper. sampled from sampleTileRgb; tmap for known cells.
function unmixTilePhysical(sampled, colorMode, tmap) {
  const { buf, N, PAD } = sampled;
  const known = tmap.getKnown(colorMode).map(k => ({ cx: k.u + PAD, cy: k.v + PAD, tR: k.tR, tG: k.tG, tB: k.tB, w: 1 }));
  return physicalUnmix(buf, N, known, colorMode);
}

// NANO wrapper.
function unmixNanoPhysical(buf, map, colorMode, Nw, Nh) {
  const known = [];
  const Sw = map.Sw, Sh = map.Sh;
  for (let y = 0; y < Sh; y++) for (let x = 0; x < Sw; x++) {
    const k = map.kind[y * Sw + x], v = map.val[y * Sw + x];
    if (k === 4 || k === 1) continue;
    const c = k === 2 ? swatchColor(v, colorMode) : nanoPilotColor(map.pilotSeed[v], colorMode);
    known.push({ cx: x + 1, cy: y + 1, tR: ((c >> 2) & 1) ? -1 : 1, tG: ((c >> 1) & 1) ? -1 : 1, tB: (c & 1) ? -1 : 1, w: k === 2 ? 2 : 1 });
  }
  return physicalUnmix(buf, Nw, known, colorMode);
}
