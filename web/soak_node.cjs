// Real-time Dense soak in Node — no headless virtual-time limits.
//
// Loads the SAME codec scripts the browser and Android WebView use (build.py
// SOURCES order) and round-trips an incompressible payload through the full
// lossless Dense pipeline:
//     pack -> layout -> staticImage().png() -> denseRead -> Collector.recover()
//
// CompressionStream / Blob streams advance in real time here, so this exercises
// the >24 MiB chunked-compression path that stalls under --virtual-time-budget.
// Incompressible input lands in mode 0, so the bundled Brotli WASM is never
// invoked (a stub stands in for it). Node 20 provides Blob, CompressionStream,
// DecompressionStream, crypto.subtle, TextEncoder and performance globally.
//
//   node web/soak_node.cjs 64      # 64 MiB
//   node web/soak_node.cjs 128     # push further (RAM permitting)
//
// The optical threshold is on compressed bytes; memory, not the format, is the
// practical ceiling. Run on a machine with enough RAM for the payload + PNG.
'use strict';
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const assets = join(__dirname, '../android/src/main/assets/beyondcode');
const SOURCES = ['ldpc', 'polar', 'core', 'codec', 'nested', 'dp', 'raster', 'dense', 'vision', 'nano'];
const pako = require(join(assets, 'pako_deflate.min.js'));
const code = SOURCES.map(n => readFileSync(join(assets, n + '.js'), 'utf8')).join('\n');
// Brotli is never reached for incompressible payloads (mode 0); stub it so the
// scripts load without the WASM bundle. `busy` mirrors the studio idle flag.
const prefix = "const localBrotli={};function brotliBytes(){throw Error('Brotli unavailable in Node soak');}let busy=false;\n";
const api = new Function('pako', prefix + code + '\nreturn {pack,layout,staticImage,denseRead,isDenseHeader,Collector};')(pako);

async function soak(mib) {
    const n = mib * 1048576;
    const raw = new Uint8Array(n);
    let s = 123456789 >>> 0;                       // deterministic incompressible fill
    for (let i = 0; i < n; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; raw[i] = s >>> 24; }
    const heap = () => Math.round(process.memoryUsage().heapUsed / 1048576);
    const t0 = performance.now();
    const p = await api.pack(raw, 'soak.bin');
    const l = api.layout(p, null, 'auto');
    if (!l.dense) throw Error('expected Dense layout at ' + mib + ' MiB');
    const png = await api.staticImage(p, l).png();
    const tEnc = performance.now() - t0;
    const start = new Uint8Array(await png.slice(0, 48).arrayBuffer());
    if (!api.isDenseHeader(start)) throw Error('not a Dense PNG header');
    const c = new api.Collector();
    const t1 = performance.now();
    const ok = await api.denseRead(png, start, c, () => {});
    if (!ok) throw Error('denseRead rejected the PNG');
    const rec = await c.recover();
    const tDec = performance.now() - t1;
    if (rec.file.length !== n) throw Error('length mismatch ' + rec.file.length + ' != ' + n);
    for (let i = 0; i < n; i++) if (rec.file[i] !== raw[i]) throw Error('byte mismatch at ' + i);
    console.log(`Dense soak ${mib} MiB: OK  RGB${l.depth} ${l.bits} b/px  grid ${l.w}x${l.h}`);
    console.log(`  PNG ${(png.size / 1048576).toFixed(1)} MiB (${png.size} bytes)  ` +
        `encode ${Math.round(tEnc)} ms  decode ${Math.round(tDec)} ms  heap ~${heap()} MiB  (real time)`);
}

const mib = parseInt(process.argv[2] || '64', 10);
if (!Number.isInteger(mib) || mib < 1) { console.error('usage: node web/soak_node.cjs <MiB>'); process.exit(2); }
soak(mib).then(() => process.exit(0)).catch(e => { console.error('SOAK FAIL:', e && e.stack || e); process.exit(1); });
