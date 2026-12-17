// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Multi-Frame Super-Resolution for Qlyph. Instead of summing LLRs after sampling,
// estimate the sub-pixel shift between 3-4 camera frames (Fourier–Mellin +
// phase correlation on the anchors/spiral), register them, and fuse into a
// single effectively double-resolution tile grid — reading C8 even below 3 px/module.

function burstLuma(img) {
  const { width: W, height: H, data } = img;
  const Y = new Uint8Array(W * H);
  for (let i = 0, j = 0; i < Y.length; i++, j += 4) Y[i] = (77 * data[j] + 150 * data[j + 1] + 29 * data[j + 2]) >> 8;
  return Y;
}
function burstSharpness(Y, W, H) {
  let s = 0, n = 0;
  for (let y = 1; y < H - 1; y += 2) for (let x = 1; x < W - 1; x += 2) {
    const l = 4 * Y[y * W + x] - Y[(y - 1) * W + x] - Y[(y + 1) * W + x] - Y[y * W + x - 1] - Y[y * W + x + 1];
    s += l * l; n++;
  }
  return s / Math.max(1, n);
}
function burstCropY(Y, W, H, cx, cy, size) {
  const half = size >> 1, out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const sx = Math.min(W - 1, Math.max(0, Math.round(cx - half + x))), sy = Math.min(H - 1, Math.max(0, Math.round(cy - half + y)));
    out[y * size + x] = Y[sy * W + sx];
  }
  return out;
}

// Register mov to ref: returns {scale, rot, dx, dy}. Uses a centre crop for speed.
function burstRegister(refY, movY, W, H) {
  const size = Math.min(256, nextPow2(Math.min(W, H)) );
  const crop = Math.min(size, Math.min(W, H));
  const cx = W / 2, cy = H / 2;
  const a = burstCropY(refY, W, H, cx, cy, crop), b = burstCropY(movY, W, H, cx, cy, crop);
  let scale = 1, rot = 0;
  if (typeof fourierMellinRegister === 'function' && crop >= 64) {
    const fm = fourierMellinRegister(a, b, crop, crop);
    if (fm.scale > 0.8 && fm.scale < 1.25 && Math.abs(fm.rot) < 0.25) { scale = fm.scale; rot = fm.rot; }
  }
  // warp b by (scale,rot) about centre then phase-correlate for translation
  const warped = new Float32Array(crop * crop);
  const cs = Math.cos(-rot), sn = Math.sin(-rot), hc = crop / 2;
  for (let y = 0; y < crop; y++) for (let x = 0; x < crop; x++) {
    const dx = (x - hc) / scale, dy = (y - hc) / scale;
    const sx = hc + dx * cs - dy * sn, sy = hc + dx * sn + dy * cs;
    const ix = sx | 0, iy = sy | 0;
    if (ix >= 0 && iy >= 0 && ix < crop - 1 && iy < crop - 1) {
      const fx = sx - ix, fy = sy - iy, i0 = iy * crop + ix;
      warped[y * crop + x] = (b[i0] * (1 - fx) + b[i0 + 1] * fx) * (1 - fy) + (b[i0 + crop] * (1 - fx) + b[i0 + crop + 1] * fx) * fy;
    } else warped[y * crop + x] = b[y * crop + x];
  }
  const pc = phaseCorrelate(a, warped, crop, crop);
  return { scale, rot, dx: pc.dx, dy: pc.dy, peak: pc.peak };
}

// Warp a full RGBA frame into the reference geometry (W x H).
function burstWarp(img, reg, W, H) {
  const iW = img.width, iH = img.height, out = new Uint8ClampedArray(W * H * 4);
  const cs = Math.cos(-reg.rot), sn = Math.sin(-reg.rot), hcX = W / 2, hcY = H / 2, icX = iW / 2, icY = iH / 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x - hcX - reg.dx) / reg.scale, dy = (y - hcY - reg.dy) / reg.scale;
    const sx = icX + dx * cs - dy * sn, sy = icY + dx * sn + dy * cs;
    const o = (y * W + x) * 4;
    if (sx < 0 || sy < 0 || sx >= iW - 1 || sy >= iH - 1) { out[o] = 255; out[o + 1] = 255; out[o + 2] = 255; out[o + 3] = 255; continue; }
    const ix = sx | 0, iy = sy | 0, fx = sx - ix, fy = sy - iy;
    const i0 = (iy * iW + ix) * 4, i1 = i0 + 4, i2 = i0 + iW * 4, i3 = i2 + 4;
    for (let c = 0; c < 3; c++) out[o + c] = (img.data[i0 + c] * (1 - fx) + img.data[i1 + c] * fx) * (1 - fy) + (img.data[i2 + c] * (1 - fx) + img.data[i3 + c] * fx) * fy;
    out[o + 3] = 255;
  }
  return { width: W, height: H, data: out };
}

// Fuse registered frames into one super-resolved tile sample (shift-and-add).
function burstSampleTile(frames, shifts, tileQuad, pxPerMod) {
  const proj = quadHomography(tileQuad);
  if (!proj) return null;
  const P = TILE_PITCH, PAD = 2, N = P + 2 * PAD;
  const buf = new Float32Array(N * N * 3), swatches = new Float32Array(8 * 3);
  const tmp = new Float32Array(3);
  const area = pxPerMod >= 2.0;
  const d = area ? 0.24 : 0;
  const pts = area ? [[0, 0, 2], [-d, 0, 1], [d, 0, 1], [0, -d, 1], [0, d, 1]] : [[0, 0, 1]];
  let wtot = 0; for (const p of pts) wtot += p[2];
  const nf = frames.length;
  for (let y = 0; y < N; y++) {
    const mv = y - PAD + 0.5;
    for (let x = 0; x < N; x++) {
      const mu = x - PAD + 0.5;
      let r = 0, g = 0, b = 0;
      for (let f = 0; f < nf; f++) {
        const img = frames[f], sh = shifts[f];
        let rr = 0, gg = 0, bb = 0;
        for (const [ox, oy, wt] of pts) {
          const pt = proj((mu + ox) / P, (mv + oy) / P);
          sampleRgb(img.data, img.width, img.height, pt.x - sh.dx, pt.y - sh.dy, tmp, 0);
          rr += tmp[0] * wt; gg += tmp[1] * wt; bb += tmp[2] * wt;
        }
        r += rr / wtot; g += gg / wtot; b += bb / wtot;
      }
      const off = (y * N + x) * 3;
      buf[off] = r / nf; buf[off + 1] = g / nf; buf[off + 2] = b / nf;
    }
  }
  for (let s = 0; s < 8; s++) {
    const [u0, v0] = TILE_SWATCHES[s];
    let r = 0, g = 0, b = 0;
    for (let f = 0; f < nf; f++) {
      const img = frames[f], sh = shifts[f];
      for (const dv of [-0.25, 0.25]) for (const du of [-0.25, 0.25]) {
        const pt = proj((u0 + 1.0 + du) / P, (v0 + 1.0 + dv) / P);
        sampleRgb(img.data, img.width, img.height, pt.x - sh.dx, pt.y - sh.dy, tmp, 0);
        r += tmp[0]; g += tmp[1]; b += tmp[2];
      }
    }
    swatches[s * 3] = r / (4 * nf); swatches[s * 3 + 1] = g / (4 * nf); swatches[s * 3 + 2] = b / (4 * nf);
  }
  return { buf, swatches, N, PAD, pxPerMod: pxPerMod * Math.sqrt(nf) };
}

// Decode one MACRO tile by fusing all registered frames.
function decodeTileBurst(frames, shifts, tileQuad, colorMode, ldpcRate, tmap) {
  const pxPerMod = Math.min(
    Math.hypot(tileQuad[1].x - tileQuad[0].x, tileQuad[1].y - tileQuad[0].y),
    Math.hypot(tileQuad[3].x - tileQuad[0].x, tileQuad[3].y - tileQuad[0].y)
  ) / TILE_PITCH;
  const sampled = burstSampleTile(frames, shifts, tileQuad, pxPerMod);
  if (!sampled) return null;
  const { N, PAD } = sampled;
  const tryChain = (planes) => {
    const st = measurePilotStats(planes, colorMode, N, PAD, tmap);
    let r = unpackOpticalTile(demapTileLlrs(planes, st, colorMode, N, PAD, tmap), colorMode, ldpcRate, 30);
    if (r) return r;
    const eq = wienerEqualize(planes, colorMode, N, PAD, tmap, true);
    r = unpackOpticalTile(demapTileLlrs(eq, measurePilotStats(eq, colorMode, N, PAD, tmap), colorMode, N, PAD, tmap), colorMode, ldpcRate, 34);
    if (r) { r.deblur = true; return r; }
    if (typeof bicmIdDecode === 'function') { r = bicmIdDecode(planes, colorMode, ldpcRate, N, PAD, tmap); if (r) return r; }
    if (typeof isingDecodeTile === 'function') { r = isingDecodeTile(planes, colorMode, ldpcRate, N, PAD, tmap); if (r) return r; }
    return null;
  };
  let r = tryChain(unmixTile(sampled, colorMode));
  if (r) { r.burst = true; return r; }
  if (typeof unmixTilePhysical === 'function') {
    const ph = unmixTilePhysical(sampled, colorMode, tmap);
    if (ph) { r = tryChain(ph); if (r) { r.burst = true; return r; } }
  }
  return null;
}

// Top-level burst scan: register frames, decode reference, super-resolve failed tiles.
async function scanPixelsBurst(imgs, collector, progress = () => {}) {
  if (!imgs || !imgs.length) return { found: 0 };
  let W = imgs[0].width, H = imgs[0].height;
  const Y0 = burstLuma(imgs[0]);
  let refIdx = 0, bestSharp = burstSharpness(Y0, W, H);
  const Ys = imgs.map((im, i) => i === 0 ? Y0 : burstLuma(im));
  for (let i = 1; i < Ys.length; i++) { const s = burstSharpness(Ys[i], imgs[i].width, imgs[i].height); if (s > bestSharp) { bestSharp = s; refIdx = i; } }
  W = imgs[refIdx].width; H = imgs[refIdx].height;
  const regs = imgs.map((im, i) => {
    if (i === refIdx) return { scale: 1, rot: 0, dx: 0, dy: 0 };
    const rW = Math.min(W, im.width), rH = Math.min(H, im.height);
    const refCrop = (W === rW && H === rH) ? Ys[refIdx] : burstCropY(Ys[refIdx], W, H, W / 2, H / 2, Math.min(rW, rH));
    const movCrop = (im.width === rW && im.height === rH) ? Ys[i] : burstCropY(Ys[i], im.width, im.height, im.width / 2, im.height / 2, Math.min(rW, rH));
    const cW = (W === rW && H === rH && im.width === rW && im.height === rH) ? rW : Math.min(rW, rH);
    const cH = (W === rW && H === rH && im.width === rW && im.height === rH) ? rH : Math.min(rW, rH);
    return burstRegister(refCrop, movCrop, cW, cH);
  });
  const aligned = imgs.map((img, i) => i === refIdx ? img : burstWarp(img, regs[i], W, H));
  // pass 1: production decode on the sharpest frame (sets QLYPH_LAST_SCAN)
  let stats = await scanPixels(aligned[refIdx], collector, progress);
  const complete = () => collector.k && collector.have === collector.k;
  // nano MRC fusion across the remaining aligned frames
  if (!complete() && !collector.nano && aligned.length > 1) {
    for (let i = 0; i < aligned.length && !complete(); i++) {
      if (i === refIdx) continue;
      await scanPixels(aligned[i], collector, () => {});
    }
  }
  // MACRO super-resolution on failed tiles (`aligned` is already warped to refIdx coordinates -> zero shifts!)
  if (!complete() && typeof qlyphLastScan === 'function') {
    const ctx = qlyphLastScan();
    if (ctx && ctx.failed && ctx.failed.length) {
      const zeroShifts = aligned.map(() => ({ dx: 0, dy: 0 }));
      for (const f of ctx.failed) {
        const tile = decodeTileBurst(aligned, zeroShifts, f.q, ctx.colorMode, ctx.ldpcRate, f.tmap);
        if (tile) collector.add(tile);
        if (complete()) break;
      }
    }
  }
  return { ...stats, burst: aligned.length, fusedShots: aligned.length };
}

async function scanFilesBurst(files, collector, progress = () => {}) {
  if (!files || files.length < 2 || typeof createImageBitmap !== 'function') return { found: 0 };
  const imgs = [];
  for (const file of files.slice(0, 6)) {
    if (!file || file.size >= 25 * 1024 * 1024) continue;
    let bmp;
    try {
      bmp = await createImageBitmap(file);
      const c = document.createElement('canvas');
      const s = Math.min(1, Math.sqrt(12000000 / (bmp.width * bmp.height)), 4500 / Math.max(bmp.width, bmp.height));
      c.width = Math.max(1, Math.floor(bmp.width * s)); c.height = Math.max(1, Math.floor(bmp.height * s));
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = 'white'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(bmp, 0, 0, c.width, c.height);
      imgs.push(ctx.getImageData(0, 0, c.width, c.height));
    } catch (_) {
    } finally { if (bmp) bmp.close(); }
  }
  if (imgs.length < 2) return { found: 0 };
  return await scanPixelsBurst(imgs, collector, progress);
}
