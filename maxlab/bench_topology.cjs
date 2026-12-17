// Copyright 2026 noire342. SPDX-License-Identifier: Apache-2.0
// Benchmark: Exact Z_2 Cubical Persistent Homology (beta_0/beta_1) + Tropical Min-Plus Curved Rail Tracer.
const { loadStack } = require('./load.cjs');
const U = loadStack();

const W = 320, H = 320, Y = new Uint8Array(W * H).fill(240);
const cx0 = 160, cy0 = 160, half = 102, railW = 9;
const warp = (x, y) => {
 const nx = (x - cx0) / half, ny = (y - cy0) / half;
 return [x + 18 * Math.sin(ny * Math.PI * 0.85) + 12 * ny * ny, y + 24 * Math.sin(nx * Math.PI * 0.9) - 10 * nx * nx];
};
for (let y = 0; y < H; y++) {
 for (let x = 0; x < W; x++) {
  let ux = x, uy = y;
  for (let it = 0; it < 3; it++) { const [wx, wy] = warp(ux, uy); ux += (x - wx); uy += (y - wy); }
  const dm = Math.max(Math.abs(ux - cx0), Math.abs(uy - cy0));
  if (dm >= half - railW && dm <= half) Y[y * W + x] = 20;
  else if (dm < half - railW - 10) {
   const mx = Math.floor((ux - cx0) / 7), my = Math.floor((uy - cy0) / 7);
   Y[y * W + x] = ((mx * 37 + my * 17) & 3) ? 232 : 70;
  }
 }
}
const quadsFlat = U.detectFrameQuads(Y, null, W, H);
const t0 = performance.now();
const topo = U.topoFindCurvedFrame(Y, W, H, { maxDim: 160, nTheta: 96, nR: 48 });
const ms = performance.now() - t0;
let err2 = 0;
for (const pt of topo.rail.pts) {
 let ux = pt.x, uy = pt.y;
 for (let it = 0; it < 3; it++) { const [wx, wy] = warp(ux, uy); ux += (pt.x - wx); uy += (pt.y - wy); }
 const e = Math.max(Math.abs(ux - cx0), Math.abs(uy - cy0)) - (half - railW * 0.5);
 err2 += e * e;
}
const rms = Math.sqrt(err2 / topo.rail.pts.length);
console.log(`Banana-warped Qlyph frame (320x320):`);
console.log(`  Straight-line detectFrameQuads: ${quadsFlat.length} quads`);
console.log(`  Z_2 Persistent Homology beta_1: found=${topo.found}, top loop persistence=${topo.loop.persistence}/255, area=${topo.loop.area} px^2`);
console.log(`  Tropical (min,+) rail trace:    ${topo.rail.nTheta} pts, RMS error=${rms.toFixed(2)} px, total=${ms.toFixed(2)} ms`);
