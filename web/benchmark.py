"""Benchmark Qlyph against QR Code V40 and JAB Code (145x145 8-color) in headless Edge/Chromium."""
import argparse
from pathlib import Path
import subprocess
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build import build
from check import browser

HARNESS = r"""
<pre id="benchOut">running</pre>
<script>
window.addEventListener('load', async () => {
    const out = document.getElementById('benchOut');
    const ticks = setInterval(() => {}, 1);
    const trueRandom = n => {
        const a = new Uint8Array(n);
        for (let o = 0; o < n; o += 65536) crypto.getRandomValues(a.subarray(o, Math.min(n, o + 65536)));
        return a;
    };
    try {
        while (busy) await delay();
        const rows = [];
        const nanoCases = [
            ['EAN-13 Fascia Slim (B&W 27×11)', '8001234567890', 'c2', 'strip', 1080, 1.8],
            ['EAN-13 Quadrato (B&W 17×17)', '8001234567890', 'c2', 'auto', 960, 1.8],
            ['EAN-13 Quadrato (Auto C4 17×17)', '8001234567890', 'auto', 'auto', 960, 1.8],
            ['GS1 Supermercato (17×17)', 'https://id.gs1.org/01/08001234567890', 'auto', 'auto', 960, 1.8],
            ['Robot / AI Agent JSON (17×17 rANS)', '{"t":"robot","id":"AGV-7","zone":"B4"}', 'auto', 'auto', 1080, 1.8],
            ['URL GitHub Fascia (27×11 rANS)', 'https://github.com/noire342/qlyph', 'auto', 'strip', 1280, 1.4],
            ['URL GitHub Quadrato (17×17 rANS)', 'https://github.com/noire342/qlyph', 'auto', 'auto', 1080, 1.6],
            ['vCard / ID Aziendale (29×29)', 'BEGIN:VCARD\nFN:Lorenzo Qlyph\nTEL:+393331234567\nURL:https://qlyph.io/v3\nNOTE:Qlyph FRAME Polar L=8\nEND:VCARD', 'auto', 'auto', 1200, 1.4],
        ];
        for (const [label, text, pref, shape, resW, blur] of nanoCases) {
            const p = await packQuickText(text);
            const l = layout(p, null, pref, 'auto', false, shape);
            const m = optical(p, l);
            const png = await m.png();
            const jpg = await captureSeries(m, resW, 5, blur, true, {});
            const c = new Collector();
            const t0 = performance.now();
            const info = await scanFile(jpg, c, () => {});
            const decodeMs = Math.round(performance.now() - t0);
            let ok = false;
            if (c.k && c.have === c.k) {
                const rec = await c.recover();
                ok = rec.text === text;
            }
            rows.push({
                label, tier: 'NANO', rawBytes: p.size, compressedBytes: p.packedLength,
                profile: COLOR_NAMES[l.colorMode] + ' · Polar 5G L=8',
                grid: l.w + 'x' + l.h, pngBytes: png.size, decodeMs,
                doublePhotoOk: ok, info: 'L=' + (info.polarList || 1)
            });
        }
        const cases = [
            ['Nyanime Protobuf (81.6 KiB raw)', syntheticNya(12, 48), 'nyanime.pb', 'c4', 1440, 1.5],
            ['Incompressible 4.3 KiB (Head-to-Head vs QR/JAB!)', trueRandom(4300), 'r4k.bin', 'c8', 1800, 1.2],
            ['Incompressible 16 KiB (5.5x QR V40)', trueRandom(16384), 'r16k.bin', 'c8', 2400, 1.0],
            ['Incompressible 40 KiB (13.9x QR V40)', trueRandom(40960), 'r40k.bin', 'c8', 3200, 0.7],
            ['Incompressible 64 KiB (22.2x QR V40)', trueRandom(65536), 'r64k.bin', 'c8', 3600, 0.5],
            ['Incompressible 16 KiB Extreme Photo-of-Photo (C4)', trueRandom(16384), 'r16c4.bin', 'c4', 2400, 2.5],
        ];
        for (const [label, raw, name, pref, resW, blur] of cases) {
            const p = await pack(raw, name);
            const l = layout(p, null, pref);
            const m = optical(p, l);
            const png = await m.png();
            const jpg = await captureSeries(m, resW, 4, blur, true, {});
            const c = new Collector();
            const t0 = performance.now();
            const info = await scanFile(jpg, c, () => {});
            const decodeMs = Math.round(performance.now() - t0);
            let ok = false;
            if (c.k && c.have === c.k) {
                const rec = await c.recover();
                ok = rec.file.length === raw.length && hex(rec.digest) === hex(p.digest);
            }
            rows.push({
                label, tier: 'MACRO', rawBytes: raw.length, compressedBytes: p.body.length,
                profile: COLOR_NAMES[l.colorMode] + ' · LDPC ' + LDPC_RATE_NAMES[l.ldpcRate],
                grid: l.w + 'x' + l.h, tiles: l.cols + 'x' + l.rows,
                pngBytes: png.size, effBpm: +(l.effectiveBpm.toFixed(2)),
                vsQrV40: +((raw.length / 2953).toFixed(1)), decodeMs,
                doublePhotoOk: ok, info: info.anchors + '/' + ((l.cols + 1) * (l.rows + 1)) + ' ancore'
            });
        }
        out.textContent = JSON.stringify(rows);
    } catch (e) {
        out.textContent = 'ERROR: ' + e.stack;
    } finally {
        clearInterval(ticks);
    }
});
</script>
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", type=Path)
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as scratch:
        root = Path(scratch)
        test = root / "bench.html"
        test.write_text(build().replace("</body></html>", HARNESS + "</body></html>"), encoding="utf-8")
        run = subprocess.run(
            [str(args.browser or browser()), "--headless=new", "--disable-gpu",
             "--disable-background-networking", "--no-first-run", "--disable-extensions",
             f"--user-data-dir={root / 'browser'}", "--virtual-time-budget=7200000",
             "--dump-dom", test.as_uri()],
            check=True, capture_output=True, timeout=600,
        )
        output = run.stdout.decode("utf-8", errors="replace")
        print(output.partition('<pre id="benchOut">')[2].partition('</pre>')[0])


if __name__ == "__main__":
    main()
