// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Qlyph "Quantum-Ising" joint 2D equalizer for extreme defocus.
// Models the whole CMYK tile as a lattice of coupled spins whose couplings J_ij
// are the MEASURED optical PSF (fitted on the spiral pilots + calibration swatches):
//   y_c(i) = b_c + h0*x_c(i) + sum_{t!=0} h_t * x_c(i+t) + noise.
// Two solvers, both trivially parallelizable over Float32Array:
//  (A) Damped mean-field / AMP relaxation of the 4-state Potts factor graph
//      (regular tetrahedron [0,5,6,3] for C4, cube for C8, Ising for C2) with
//      neighbour-uncertainty inflation  v_eff = v + sum h_t^2 (1-m_t^2)  and,
//      for C4, true BICM-ID extrinsic exchange with the two LDPC decoders.
//  (B) Ballistic Simulated Bifurcation (Toshiba-style quantum-inspired Ising
//      machine):  dx/dt = y ;  dy/dt = (p-1)x - K x^3 + c0 (b_i + sum J_d x_{i+d}),
//      annealed p, symplectic Euler, spins = sign(x).  J = -H^T H (PSF autocorr),
//      b = H^T (y - bias)  ->  the ML data-fit Ising Hamiltonian.
// This inverts blur where a linear Wiener filter destroys the signal.
// LLR convention: positive => bit 0.

const ISING_TAPS_R2 = (() => {
  const o = [[0, 0]];
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx || dy) o.push([dx, dy]);
  return o;
})();
const ISING_TAPS_R1 = (() => {
  const o = [[0, 0]];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) o.push([dx, dy]);
  return o;
})();

// Build the lattice descriptor. known = [{u,v,tR,tG,tB}] pinned cells.
function isingDescriptor(colorMode, N, PAD, dataU, dataV, known, taps, oobVal) {
  const nTap = taps.length;
  const isKnown = new Uint8Array(N * N);
  const knownT = new Float32Array(N * N * 3);
  for (const k of known) {
    const idx = (k.v + PAD) * N + (k.u + PAD);
    isKnown[idx] = 1;
    knownT[idx * 3] = k.tR; knownT[idx * 3 + 1] = k.tG; knownT[idx * 3 + 2] = k.tB;
  }
  const isData = new Uint8Array(N * N);
  const nData = dataU.length;
  for (let m = 0; m < nData; m++) isData[(dataV[m] + PAD) * N + (dataU[m] + PAD)] = 1;
  // free cells = everything not pinned (data + padding ring + any unmarked interior)
  const freeIdx = [];
  for (let i = 0; i < N * N; i++) if (!isKnown[i]) freeIdx.push(i);
  const nFree = freeIdx.length;
  // neighbour table: for each free cell & tap -> neighbour index or -1 (oob)
  const nb = new Int32Array(nFree * nTap);
  for (let f = 0; f < nFree; f++) {
    const i = freeIdx[f], cy = (i / N) | 0, cx = i - cy * N;
    for (let t = 0; t < nTap; t++) {
      const sx = cx + taps[t][0], sy = cy + taps[t][1];
      nb[f * nTap + t] = (sx >= 0 && sy >= 0 && sx < N && sy < N) ? sy * N + sx : -1;
    }
  }
  // known-cell neighbour table for PSF fitting
  const kIdx = [], kNb = [];
  for (const k of known) {
    const cx = k.u + PAD, cy = k.v + PAD;
    kIdx.push(cy * N + cx);
    for (let t = 0; t < nTap; t++) {
      const sx = cx + taps[t][0], sy = cy + taps[t][1];
      kNb.push((sx >= 0 && sy >= 0 && sx < N && sy < N) ? sy * N + sx : -1);
    }
  }
  return { colorMode, N, PAD, nTap, taps, oobVal, isKnown, knownT, isData, freeIdx: Int32Array.from(freeIdx), nFree, nb, kIdx: Int32Array.from(kIdx), kNb: Int32Array.from(kNb), nKnown: known.length, dataU, dataV, nData };
}

function isingDescMacro(colorMode, N, PAD, tmap) {
  return isingDescriptor(colorMode, N, PAD, tmap.dataU, tmap.dataV, tmap.getKnown(colorMode), ISING_TAPS_R2, 0);
}
function isingDescNano(colorMode, Nw, Nh, map, tierIdx = 0) {
  // nano PAD=1; known = format bits + swatches + pilots + white moat ring
  const known = [];
  const Sw = map.Sw, Sh = map.Sh;
  for (let y = 0; y < Sh; y++) for (let x = 0; x < Sw; x++) {
    const k = map.kind[y * Sw + x], v = map.val[y * Sw + x];
    if (k === 4) continue;
    const c = k === 1 ? (((rm16Encode(nanoFormat5(map.tierIdx ?? tierIdx, colorMode)) >>> (15 - v)) & 1) ? 0 : 7)
      : k === 2 ? swatchColor(v, colorMode) : nanoPilotColor(map.pilotSeed[v], colorMode);
    known.push({ u: x, v: y, tR: ((c >> 2) & 1) ? -1 : 1, tG: ((c >> 1) & 1) ? -1 : 1, tB: (c & 1) ? -1 : 1 });
  }
  for (let x = 0; x < Sw; x++) { known.push({ u: x, v: -1, tR: -1, tG: -1, tB: -1 }, { u: x, v: Sh, tR: -1, tG: -1, tB: -1 }); }
  for (let y = 0; y < Sh; y++) { known.push({ u: -1, v: y, tR: -1, tG: -1, tB: -1 }, { u: Sw, v: y, tR: -1, tG: -1, tB: -1 }); }
  const d = isingDescriptor(colorMode, Nw, 1, map.dataU, map.dataV, known, ISING_TAPS_R1, -1);
  d.Nh = Nh;
  return d;
}

// Fit forward PSF per channel: obs(i) = bias + sum_t h_t * x(i+t), where x are SPIN
// ESTIMATES (xHat) over ALL interior cells (random data => well-excited regression).
// Known cells use their exact ±1 targets. This is the measured optical PSF.
function isingFitPsf(obs, desc, xHat) {
  const { N, nTap, taps, isKnown, knownT, oobVal } = desc;
  const F = nTap + 1;
  const chans = desc.colorMode === 0 ? [obs.uG] : [obs.uR, obs.uG, obs.uB];
  const xch = xHat ? (desc.colorMode === 0 ? [xHat.uG] : [xHat.uR, xHat.uG, xHat.uB]) : null;
  const tKeys = desc.colorMode === 0 ? [1] : [0, 1, 2];
  // interior cells with all taps in-bounds
  const cells = [];
  const rad = 2;
  for (let cy = rad; cy < N - rad; cy++) for (let cx = rad; cx < N - rad; cx++) cells.push(cy * N + cx);
  const out = [];
  for (let ci = 0; ci < chans.length; ci++) {
    const plane = chans[ci], tk = tKeys[ci];
    const xplane = xch ? xch[ci] : null;
    const A = Array.from({ length: F }, () => new Float64Array(F)), rhs = new Float64Array(F);
    const feat = new Float64Array(F);
    for (const i of cells) {
      const cy = (i / N) | 0, cx = i - cy * N;
      for (let t = 0; t < nTap; t++) {
        const j = (cy + taps[t][1]) * N + (cx + taps[t][0]);
        feat[t] = isKnown[j] ? knownT[j * 3 + tk] : (xplane ? xplane[j] : Math.max(-1, Math.min(1, plane[j])));
      }
      feat[F - 1] = 1;
      const tgt = plane[i];
      for (let a = 0; a < F; a++) { rhs[a] += feat[a] * tgt; for (let b = a; b < F; b++) A[a][b] += feat[a] * feat[b]; }
    }
    for (let a = 0; a < F; a++) { A[a][a] += a === F - 1 ? 0.05 : 2.0; for (let b = 0; b < a; b++) A[a][b] = A[b][a]; }
    const w = solveLinear(A, rhs, F);
    if (!w) { out.push({ h: Float64Array.from([1, ...new Array(nTap - 1).fill(0)]), bias: 0, v: 0.3 }); continue; }
    const h = new Float64Array(nTap);
    for (let t = 0; t < nTap; t++) h[t] = w[t];
    const bias = w[F - 1];
    let e2 = 0, wsum = 0;
    for (const i of cells) {
      const cy = (i / N) | 0, cx = i - cy * N;
      let pred = bias;
      for (let t = 0; t < nTap; t++) { const j = (cy + taps[t][1]) * N + (cx + taps[t][0]); pred += h[t] * (isKnown[j] ? knownT[j * 3 + tk] : (xplane ? xplane[j] : Math.max(-1, Math.min(1, plane[j])))); }
      const d = plane[i] - pred, r2 = d * d;
      const wt = r2 > 1.2 ? 1 / (1 + (r2 - 1.2) * 2) : 1;
      e2 += wt * r2; wsum += wt;
    }
    const v = Math.max(0.03, Math.min(3.5, e2 / Math.max(16, wsum)));
    out.push({ h, bias, v });
  }
  if (desc.colorMode === 0) return [out[0], out[0], out[0]];
  return out;
}

// C4 tetrahedron states: colors [0,5,6,3] <-> (b0b1) [00,01,10,11]; (tR,tG,tB) per state.
const C4_STATES = [[1, 1, 1], [-1, 1, -1], [-1, -1, 1], [1, -1, -1]];
const C4_B0 = [0, 0, 1, 1], C4_B1 = [0, 1, 0, 1];

// Damped mean-field / AMP relaxation. Returns soft spins, posterior & extrinsic LLRs, ISI-cancelled planes.
function isingMeanField(obs, desc, psf, opts = {}) {
  const { N, nTap, freeIdx, nFree, nb, isKnown, knownT, oobVal, colorMode, dataU, dataV, nData, PAD } = desc;
  const iters = opts.iters || 36, gamma = opts.gamma || 0.6, inflate = opts.inflate !== false;
  const M = N * N;
  const mR = new Float32Array(M), mG = new Float32Array(M), mB = new Float32Array(M);
  const planes = [obs.uR, obs.uG, obs.uB];
  const hs = [psf[0].h, psf[1].h, psf[2].h], bias = [psf[0].bias, psf[1].bias, psf[2].bias], vv = [psf[0].v, psf[1].v, psf[2].v];
  const h0 = [hs[0][0], hs[1][0], hs[2][0]];
  const sumH2 = hs.map(h => { let s = 0; for (let t = 1; t < nTap; t++) s += h[t] * h[t]; return s; });
  const mArr = [mR, mG, mB];
  // initialise
  for (let i = 0; i < M; i++) {
    if (isKnown[i]) { mR[i] = knownT[i * 3]; mG[i] = knownT[i * 3 + 1]; mB[i] = knownT[i * 3 + 2]; continue; }
    for (let c = 0; c < 3; c++) {
      const f0 = 2 * h0[c] * (planes[c][i] - bias[c]) / (vv[c] + sumH2[c] + 1e-6);
      mArr[c][i] = Math.tanh(0.5 * f0);
    }
  }
  if (opts.warm) { mR.set(opts.warm.mR); mG.set(opts.warm.mG); mB.set(opts.warm.mB); }
  const priors = opts.priors || null; // C4: {a0,a1} per module; else {aR,aG,aB} per cell
  const aR = priors && priors.aR, aG = priors && priors.aG, aB = priors && priors.aB;
  const a0 = priors && priors.a0, a1 = priors && priors.a1;
  const r = [new Float32Array(M), new Float32Array(M), new Float32Array(M)];
  const f = [new Float32Array(M), new Float32Array(M), new Float32Array(M)];
  for (let it = 0; it < iters; it++) {
    for (let fi = 0; fi < nFree; fi++) {
      const i = freeIdx[fi], base = fi * nTap;
      // residual + uncertainty-inflated variance per channel
      let vR = vv[0], vG = vv[1], vB = vv[2];
      let rR = planes[0][i] - bias[0], rG = planes[1][i] - bias[1], rB = planes[2][i] - bias[2];
      for (let t = 1; t < nTap; t++) {
        const j = nb[base + t];
        const mr = j >= 0 ? mR[j] : oobVal, mg = j >= 0 ? mG[j] : oobVal, mb = j >= 0 ? mB[j] : oobVal;
        const hr = hs[0][t], hg = hs[1][t], hb = hs[2][t];
        rR -= hr * mr; rG -= hg * mg; rB -= hb * mb;
        if (inflate) { vR += hr * hr * (1 - mr * mr); vG += hg * hg * (1 - mg * mg); vB += hb * hb * (1 - mb * mb); }
      }
      r[0][i] = rR; r[1][i] = rG; r[2][i] = rB;
      const fR = 2 * h0[0] * rR / vR, fG = 2 * h0[1] * rG / vG, fB = 2 * h0[2] * rB / vB;
      f[0][i] = fR; f[1][i] = fG; f[2][i] = fB;
      if (colorMode === 1) {
        // joint 4-state Potts posterior with BICM priors on (b0,b1)
        const m = desc.cellMod ? desc.cellMod[i] : -1;
        const p0 = (a0 && m >= 0) ? a0[m] : 0, p1 = (a1 && m >= 0) ? a1[m] : 0;
        let l0 = 0.5 * (fR + fG + fB) + 0.5 * (p0 + p1);
        let l1 = 0.5 * (-fR + fG - fB) + 0.5 * (p0 - p1);
        let l2 = 0.5 * (-fR - fG + fB) + 0.5 * (-p0 + p1);
        let l3 = 0.5 * (fR - fG - fB) + 0.5 * (-p0 - p1);
        const mx = Math.max(l0, l1, l2, l3);
        const e0 = Math.exp(l0 - mx), e1 = Math.exp(l1 - mx), e2 = Math.exp(l2 - mx), e3 = Math.exp(l3 - mx);
        const Z = e0 + e1 + e2 + e3;
        const P0 = e0 / Z, P1 = e1 / Z, P2 = e2 / Z, P3 = e3 / Z;
        const nR = P0 - P1 - P2 + P3, nG = P0 + P1 - P2 - P3, nB = P0 - P1 + P2 - P3;
        mR[i] += gamma * (nR - mR[i]); mG[i] += gamma * (nG - mG[i]); mB[i] += gamma * (nB - mB[i]);
      } else {
        const prR = aR ? aR[i] : 0, prG = aG ? aG[i] : 0, prB = aB ? aB[i] : 0;
        mR[i] += gamma * (Math.tanh(0.5 * (fR + prR)) - mR[i]);
        mG[i] += gamma * (Math.tanh(0.5 * (fG + prG)) - mG[i]);
        mB[i] += gamma * (Math.tanh(0.5 * (fB + prB)) - mB[i]);
      }
    }
    // re-pin known cells (numerical safety)
    for (let p = 0; p < desc.nKnown; p++) {
      const i = desc.kIdx[p];
      mR[i] = knownT[i * 3]; mG[i] = knownT[i * 3 + 1]; mB[i] = knownT[i * 3 + 2];
    }
  }
  // final LLRs (posterior & extrinsic) + ISI-cancelled observation planes
  const nCw = colorMode + 1;
  const llrs = Array.from({ length: nCw }, () => new Float32Array(nData));
  const llrsExt = Array.from({ length: nCw }, () => new Float32Array(nData));
  const eqR = new Float32Array(M), eqG = new Float32Array(M), eqB = new Float32Array(M);
  for (let fi = 0; fi < nFree; fi++) {
    const i = freeIdx[fi];
    eqR[i] = r[0][i] / h0[0]; eqG[i] = r[1][i] / h0[1]; eqB[i] = r[2][i] / h0[2];
  }
  for (let m = 0; m < nData; m++) {
    const i = (dataV[m] + PAD) * N + (dataU[m] + PAD);
    const fR = f[0][i], fG = f[1][i], fB = f[2][i];
    if (colorMode === 0) {
      const pr = aG ? aG[i] : 0;
      llrs[0][m] = fG + pr; llrsExt[0][m] = fG;
    } else if (colorMode === 1) {
      const p0 = a0 ? a0[m] : 0, p1 = a1 ? a1[m] : 0;
      const l0 = 0.5 * (fR + fG + fB) + 0.5 * (p0 + p1);
      const l1 = 0.5 * (-fR + fG - fB) + 0.5 * (p0 - p1);
      const l2 = 0.5 * (-fR - fG + fB) + 0.5 * (-p0 + p1);
      const l3 = 0.5 * (fR - fG - fB) + 0.5 * (-p0 - p1);
      const Lb0 = logAdd(l0, l1) - logAdd(l2, l3);
      const Lb1 = logAdd(l0, l2) - logAdd(l1, l3);
      const e0 = Lb0 - p0, e1 = Lb1 - p1;
      if (m & 1) { llrs[1][m] = Lb0; llrs[0][m] = Lb1; llrsExt[1][m] = e0; llrsExt[0][m] = e1; }
      else { llrs[0][m] = Lb0; llrs[1][m] = Lb1; llrsExt[0][m] = e0; llrsExt[1][m] = e1; }
    } else {
      const r0 = m % 3;
      const prR = aR ? aR[i] : 0, prG = aG ? aG[i] : 0, prB = aB ? aB[i] : 0;
      llrs[r0][m] = fR + prR; llrs[(r0 + 1) % 3][m] = fG + prG; llrs[(r0 + 2) % 3][m] = fB + prB;
      llrsExt[r0][m] = fR; llrsExt[(r0 + 1) % 3][m] = fG; llrsExt[(r0 + 2) % 3][m] = fB;
    }
  }
  return { mR, mG, mB, llrs, llrsExt, eq: { uR: eqR, uG: eqG, uB: eqB }, stats: { vR: vv[0], vG: vv[1], vB: vv[2] } };
}

// Ballistic Simulated Bifurcation on the ML Ising Hamiltonian of one channel.
function simulatedBifurcation(plane, psfChan, desc, opts = {}) {
  const { N, nTap, taps, freeIdx, nFree, nb, isKnown, knownT, oobVal } = desc;
  const M = N * N, h = psfChan.h, bias = psfChan.bias;
  const steps = opts.steps || 160, dt = opts.dt || 0.45, pMax = opts.pMax || 1.6, K = 1;
  // Ising fields b_i = (H^T (y-bias))_i ; couplings J_d = -(H^T H)_d (PSF autocorrelation).
  const b = new Float32Array(M);
  for (let i = 0; i < M; i++) {
    const cy = (i / N) | 0, cx = i - cy * N;
    let acc = 0;
    for (let t = 0; t < nTap; t++) {
      const sx = cx - taps[t][0], sy = cy - taps[t][1]; // transpose
      const j = (sx >= 0 && sy >= 0 && sx < N && sy < N) ? sy * N + sx : -1;
      acc += h[t] * ((j >= 0 ? plane[j] : oobVal) - bias);
    }
    b[i] = acc;
  }
  // J over difference offsets d in [-4..4]^2
  const JR = 4, JW = 2 * JR + 1;
  const J = new Float32Array(JW * JW);
  for (let a = 0; a < nTap; a++) for (let c = 0; c < nTap; c++) {
    const dx = taps[a][0] - taps[c][0], dy = taps[a][1] - taps[c][1];
    if (Math.abs(dx) <= JR && Math.abs(dy) <= JR) J[(dy + JR) * JW + (dx + JR)] -= h[a] * h[c];
  }
  // neighbour offsets for J application
  const jOff = [];
  for (let dy = -JR; dy <= JR; dy++) for (let dx = -JR; dx <= JR; dx++) if ((dx || dy) && J[(dy + JR) * JW + (dx + JR)] !== 0) jOff.push([dx, dy, J[(dy + JR) * JW + (dx + JR)]]);
  // normalise fields/couplings
  let bRms = 0, jAbs = 0;
  for (let i = 0; i < M; i++) bRms += b[i] * b[i];
  bRms = Math.sqrt(bRms / M) || 1;
  for (const o of jOff) jAbs += Math.abs(o[2]);
  const c0 = (opts.c0 || 0.55) / Math.max(1e-6, jAbs);
  const bScale = 1 / bRms;
  const x = new Float32Array(M), y = new Float32Array(M);
  for (let i = 0; i < M; i++) x[i] = (Math.random() - 0.5) * 0.2;
  // pin known spins via strong local field
  const pin = new Float32Array(M);
  for (let p = 0; p < desc.nKnown; p++) pin[desc.kIdx[p]] = knownT[desc.kIdx[p] * 3 + (opts.chan || 0)];
  const nbJ = new Int32Array(M * jOff.length);
  for (let i = 0; i < M; i++) {
    const cy = (i / N) | 0, cx = i - cy * N;
    for (let t = 0; t < jOff.length; t++) {
      const sx = cx + jOff[t][0], sy = cy + jOff[t][1];
      nbJ[i * jOff.length + t] = (sx >= 0 && sy >= 0 && sx < N && sy < N) ? sy * N + sx : -1;
    }
  }
  const nJ = jOff.length;
  for (let s = 0; s < steps; s++) {
    const p = pMax * (s / steps);
    for (let i = 0; i < M; i++) {
      let field = b[i] * bScale;
      const base = i * nJ;
      for (let t = 0; t < nJ; t++) { const j = nbJ[base + t]; field += c0 * jOff[t][2] * (j >= 0 ? x[j] : 0); }
      if (pin[i] !== 0) field += 4 * pin[i];
      const xi = x[i];
      y[i] += dt * ((p - 1) * xi - K * xi * xi * xi + field);
      x[i] += dt * y[i];
    }
  }
  const spins = new Float32Array(M);
  for (let i = 0; i < M; i++) spins[i] = isKnown[i] ? knownT[i * 3 + (opts.chan || 0)] : (x[i] >= 0 ? 1 : -1);
  return spins;
}

// Parametric Gaussian PSF fit: obs(i) = gain * (G_sigma * x)(i) + bias.
// One nonlinear parameter (sigma in module units) + linear gain/bias => robust with
// sparse pilots, unlike a free 25-tap fit. Returns per-channel {h,bias,v,sigma}.
function isingFitPsfGaussian(obs, desc, xHat) {
  const { N, nTap, taps, isKnown, knownT } = desc;
  const chans = desc.colorMode === 0 ? [obs.uG] : [obs.uR, obs.uG, obs.uB];
  const xch = xHat ? (desc.colorMode === 0 ? [xHat.uG] : [xHat.uR, xHat.uG, xHat.uB]) : null;
  const tKeys = desc.colorMode === 0 ? [1] : [0, 1, 2];
  const cells = [];
  for (let cy = 2; cy < N - 2; cy++) for (let cx = 2; cx < N - 2; cx++) cells.push(cy * N + cx);
  const sigmas = [0.3, 0.45, 0.6, 0.75, 0.9, 1.05, 1.2, 1.4, 1.6, 1.85, 2.1];
  const kernels = sigmas.map(s => {
    const h = new Float64Array(nTap); let sum = 0;
    for (let t = 0; t < nTap; t++) { const d2 = taps[t][0] * taps[t][0] + taps[t][1] * taps[t][1]; h[t] = Math.exp(-d2 / (2 * s * s)); sum += h[t]; }
    for (let t = 0; t < nTap; t++) h[t] /= sum;
    return h;
  });
  const out = [];
  for (let ci = 0; ci < chans.length; ci++) {
    const plane = chans[ci], tk = tKeys[ci], xplane = xch ? xch[ci] : null;
    const xval = (j) => isKnown[j] ? knownT[j * 3 + tk] : (xplane ? xplane[j] : Math.max(-1, Math.min(1, plane[j])));
    let best = null;
    for (let ki = 0; ki < kernels.length; ki++) {
      const h = kernels[ki];
      // conv = (h * x)(i) for each cell ; linear fit obs = gain*conv + bias
      let sc = 0, scc = 0, sy = 0, scy = 0, n = cells.length;
      const conv = new Float64Array(n);
      for (let a = 0; a < n; a++) {
        const i = cells[a], cy = (i / N) | 0, cx = i - cy * N;
        let cv = 0;
        for (let t = 0; t < nTap; t++) cv += h[t] * xval((cy + taps[t][1]) * N + (cx + taps[t][0]));
        conv[a] = cv; sc += cv; scc += cv * cv; sy += plane[i]; scy += cv * plane[i];
      }
      const mc = sc / n, my = sy / n;
      const varc = scc / n - mc * mc;
      const gain = varc > 1e-9 ? (scy / n - mc * my) / varc : 1;
      const bias = my - gain * mc;
      let mse = 0;
      for (let a = 0; a < n; a++) { const d = plane[cells[a]] - (gain * conv[a] + bias); mse += d * d; }
      mse /= n;
      if (!best || mse < best.mse) best = { mse, gain, bias, h, sigma: sigmas[ki] };
    }
    const h = new Float64Array(nTap);
    for (let t = 0; t < nTap; t++) h[t] = best.gain * best.h[t];
    out.push({ h, bias: best.bias, v: Math.max(0.02, Math.min(3.5, best.mse)), sigma: best.sigma });
  }
  if (desc.colorMode === 0) return [out[0], out[0], out[0]];
  return out;
}

const isingTanhArr = (a) => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = Math.tanh(a[i]); return o; };
const isingClampArr = (a) => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = Math.max(-1, Math.min(1, a[i])); return o; };

// Orchestrate the full Ising decode of one MACRO tile. Returns unpacked tile or null.
function isingDecodeTile(obsPlanes, colorMode, ldpcRate, N, PAD, tmap, opts = {}) {
  const desc = isingDescMacro(colorMode, N, PAD, tmap);
  // cell -> module index for C4 priors
  desc.cellMod = new Int32Array(N * N).fill(-1);
  for (let m = 0; m < desc.nData; m++) desc.cellMod[(tmap.dataV[m] + PAD) * N + (tmap.dataU[m] + PAD)] = m;
  // initial spin estimate from a linear Wiener pass (well-excited forward PSF fit)
  let xHat;
  if (typeof wienerEqualize === 'function') {
    const eq = wienerEqualize(obsPlanes, colorMode, N, PAD, tmap, false);
    xHat = { uR: isingTanhArr(eq.uR), uG: isingTanhArr(eq.uG), uB: isingTanhArr(eq.uB) };
  } else xHat = { uR: isingClampArr(obsPlanes.uR), uG: isingClampArr(obsPlanes.uG), uB: isingClampArr(obsPlanes.uB) };
  let psf = isingFitPsfGaussian(obsPlanes, desc, xHat);
  const tryLlrs = (llrs, tag) => {
    const r = unpackOpticalTile(llrs, colorMode, ldpcRate, opts.maxIter || 30);
    if (r) { r.ising = tag; return r; }
    return null;
  };
  // (A) mean-field + EM refit of the PSF from the resolved spins
  let mf = isingMeanField(obsPlanes, desc, psf, { iters: 12 });
  psf = isingFitPsfGaussian(obsPlanes, desc, { uR: mf.mR, uG: mf.mG, uB: mf.mB });
  mf = isingMeanField(obsPlanes, desc, psf, { iters: opts.iters || 16, warm: mf });
  let res = tryLlrs(mf.llrsExt, 'mf');
  if (res) return res;
  // (A2) BICM-ID outer rounds: exchange extrinsic LLRs with the LDPC decoders
  if (colorMode >= 1) {
    let priors = null;
    for (let round = 0; round < (opts.bicmRounds || 2); round++) {
      const nCw = colorMode + 1, posts = [];
      let ok = true;
      for (let w = 0; w < nCw; w++) {
        const d = ldpcDecode(mf.llrsExt[w], ldpcRate, 22, true);
        if (!d) { ok = false; break; }
        posts.push(d.post);
      }
      if (!ok) break;
      // extrinsic = post - input ; map back to per-module / per-channel priors
      if (colorMode === 1) {
        const a0 = new Float32Array(desc.nData), a1 = new Float32Array(desc.nData);
        for (let m = 0; m < desc.nData; m++) {
          a0[m] = posts[m & 1][m] - mf.llrsExt[m & 1][m];
          a1[m] = posts[(m + 1) & 1][m] - mf.llrsExt[(m + 1) & 1][m];
        }
        priors = { a0, a1 };
      } else {
        const aR = new Float32Array(N * N), aG = new Float32Array(N * N), aB = new Float32Array(N * N);
        for (let m = 0; m < desc.nData; m++) {
          const i = (tmap.dataV[m] + PAD) * N + (tmap.dataU[m] + PAD), r0 = m % 3;
          aR[i] = posts[r0][m] - mf.llrsExt[r0][m];
          aG[i] = posts[(r0 + 1) % 3][m] - mf.llrsExt[(r0 + 1) % 3][m];
          aB[i] = posts[(r0 + 2) % 3][m] - mf.llrsExt[(r0 + 2) % 3][m];
        }
        priors = { aR, aG, aB };
      }
      mf = isingMeanField(obsPlanes, desc, psf, { iters: 18, warm: mf, priors });
      res = tryLlrs(mf.llrsExt, 'bicm');
      if (res) return res;
    }
  }
  // (B) Simulated Bifurcation per channel -> hard spins -> residual LLRs -> LDPC
  if (opts.skipSB) return null;
  const sbPlanes = { uR: null, uG: null, uB: null };
  const chans = colorMode === 0 ? [1] : [0, 1, 2];
  const srcArr = [obsPlanes.uR, obsPlanes.uG, obsPlanes.uB];
  const eqArr = [sbPlanes.uR, sbPlanes.uG, sbPlanes.uB];
  const spinsArr = [null, null, null];
  for (const c of chans) {
    const spins = simulatedBifurcation(srcArr[c], psf[c], desc, { chan: c, steps: opts.sbSteps || 160 });
    spinsArr[c] = spins;
    const eq = new Float32Array(N * N), h = psf[c].h, bias = psf[c].bias;
    for (let fi = 0; fi < desc.nFree; fi++) {
      const i = desc.freeIdx[fi], base = fi * desc.nTap;
      let acc = srcArr[c][i] - bias;
      for (let t = 1; t < desc.nTap; t++) { const j = desc.nb[base + t]; acc -= h[t] * (j >= 0 ? spins[j] : desc.oobVal); }
      eq[i] = acc / h[0];
    }
    eqArr[c] = eq;
  }
  if (colorMode === 0) { sbPlanes.uR = sbPlanes.uG = sbPlanes.uB = eqArr[1]; }
  else { sbPlanes.uR = eqArr[0]; sbPlanes.uG = eqArr[1]; sbPlanes.uB = eqArr[2]; }
  const stSb = { vR: psf[0].v, vG: psf[1].v, vB: psf[2].v };
  res = tryLlrs(demapTileLlrs(sbPlanes, stSb, colorMode, N, PAD, tmap), 'sb');
  if (res) return res;
  // (B2) mean-field warm-started from SB spins
  const warm = { mR: spinsArr[0] || spinsArr[1], mG: spinsArr[1], mB: spinsArr[2] || spinsArr[1] };
  mf = isingMeanField(obsPlanes, desc, psf, { iters: 24, warm });
  res = tryLlrs(mf.llrsExt, 'sb+mf');
  return res;
}

// Nano/STRIP variant: polar CA-SCL + ORBGRAND fallback on the Ising-equalized LLRs.
function isingDecodeNano(obsPlanes, map, colorMode, Nw, Nh, tierIdx) {
  const desc = isingDescNano(colorMode, Nw, Nh, map, tierIdx);
  desc.cellMod = null;
  const xHat = { uR: isingClampArr(obsPlanes.uR), uG: isingClampArr(obsPlanes.uG), uB: isingClampArr(obsPlanes.uB) };
  let psf = isingFitPsfGaussian(obsPlanes, desc, xHat);
  const p = nanoPolarParams(tierIdx, colorMode);
  let mf = isingMeanField(obsPlanes, desc, psf, { iters: 18 });
  psf = isingFitPsfGaussian(obsPlanes, desc, { uR: mf.mR, uG: mf.mG, uB: mf.mB });
  mf = isingMeanField(obsPlanes, desc, psf, { iters: 22, warm: mf });
  const outBytes = new Uint8Array(p.nCw * p.cwBytes);
  let ok = true, maxList = 1;
  for (let w = 0; w < p.nCw; w++) {
    let d = polarDecodeFast(mf.llrsExt[w], p.cwN, p.cwK, 8);
    if (!d && typeof orbgrandPolar === 'function') d = orbgrandPolar(mf.llrsExt[w], p.cwN, p.cwK, 40000);
    if (!d) { ok = false; break; }
    outBytes.set(d.bytes, w * p.cwBytes);
    if ((d.list || 1) > maxList) maxList = d.list || 1;
  }
  if (!ok) return null;
  return { bytes: outBytes, polarList: maxList, ising: true };
}
