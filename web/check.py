"""Run offline BC03 round-trip and bad-photo / photo-of-photo torture tests in headless Chromium/Edge."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

from build import build

HARNESS = r"""
<pre id="result">running</pre>
<script>
window.addEventListener('load', async () => {
    const status = document.getElementById('result');
    const ticks = setInterval(() => {}, 1);
    let done = 0, stage = 'init';
    const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
    const trueRandom = n => {
        const a = new Uint8Array(n);
        for (let o = 0; o < n; o += 65536) crypto.getRandomValues(a.subarray(o, Math.min(n, o + 65536)));
        return a;
    };
    async function verify(image, input) {
        const c = new Collector();
        await scanFile(image, c, () => {});
        if (!c.k || c.have !== c.k) throw Error('incomplete ' + c.have + '/' + c.k);
        const result = await c.recover();
        if (!same(input, result.file)) throw Error('wrong bytes');
        ++done;
        status.textContent = 'running ' + done;
    }
    try {
        while (busy) await delay();
        const demo = syntheticNya(12, 48);
        const pSmall = await pack(demo, 'Nyanime-demo.pb');
        const r16k = trueRandom(16384), p16k = await pack(r16k, 'random-16k.bin');
        const r40k = trueRandom(40960), p40k = await pack(r40k, 'random-40k.bin');

        // 0. BC03-NANO (21x21..39x39 5G Polar CA-SCL List-8 + RM(16,5)) round trips & torture tests
        {
            const ean = '8001234567890', url = 'https://github.com/noire342/beyond-code';
            const gs1 = 'https://id.gs1.org/01/08001234567890';
            const bot = '{"t":"robot","id":"AGV-7","zone":"B4"}';
            const pEan = await packQuickText(ean), mEan = optical(pEan, layout(pEan, null, 'auto'));
            const pGs1 = await packQuickText(gs1), mGs1 = optical(pGs1, layout(pGs1, null, 'auto'));
            const pUrl = await packQuickText(url), mUrl = optical(pUrl, layout(pUrl, null, 'auto'));
            const pBot = await packQuickText(bot), mBot = optical(pBot, layout(pBot, null, 'auto'));
            if (mEan.w !== 17 || mEan.colorMode !== 0) throw Error('EAN-13 expected 17x17 B&W');
            if (mGs1.w !== 17) throw Error('GS1 expected 17x17');
            stage = 'N1 EAN-13 17x17 B&W lossless';
            await verify(await mEan.png(), enc.encode(ean));
            stage = 'N2 EAN-13 17x17 B&W blur 5px 2xJPEG';
            await verify(await captureSeries(mEan, 960, -14, 5.0, true, {}, 100, 0, 0), enc.encode(ean));
            stage = 'N3 EAN-13 17x17 B&W tilt 40+38deg 42% frame';
            await verify(await captureSeries(mEan, 1280, -172, 0.8, true, {}, 42, 40, 38), enc.encode(ean));
            stage = 'N4 GS1 Supermarket 17x17 photo-of-photo';
            await verify(await captureSeries(mGs1, 960, 8, 1.8, true, {badLight: true}, 100, 0, 0), enc.encode(gs1));
            stage = 'N5 URL 21x21 C4 cropped corner (5-gon frame!)';
            await verify(await captureSeries(mUrl, 1200, 5, 1.2, true, {cropCorner: true}, 100, 0, 0), enc.encode(url));
            stage = 'N6 Robot/AI JSON 21x21 C4 2xJPEG';
            await verify(await captureSeries(mBot, 1080, -9, 2.2, true, {}, 100, 0, 0), enc.encode(bot));
            // N7 Qlyph STRIP (27x11 B&W EAN-13 & 47x11 C4 URL) photo-of-photo!
            const mStripBw = optical(pEan, layout(pEan, null, 'auto', 'auto', false, 'strip'));
            const mStripUrl = optical(pUrl, layout(pUrl, null, 'auto', 'auto', false, 'strip'));
            if (mStripBw.w !== 27 || mStripBw.h !== 11 || mStripUrl.w !== 47 || mStripUrl.h !== 11) throw Error('strip dims');
            stage = 'N7a Qlyph STRIP 27x11 B&W EAN-13 photo-of-photo';
            await verify(await captureSeries(mStripBw, 1080, 6, 1.8, true, {}, 100, 0, 0), enc.encode(ean));
            stage = 'N7b Qlyph STRIP 47x11 C4 URL photo-of-photo';
            await verify(await captureSeries(mStripUrl, 1280, -5, 1.4, true, {badLight: true}, 100, 0, 0), enc.encode(url));
            // N8 Quantum-inspired Coherent Soft-LLR Multi-Shot Fusion: two individually unreadable shots fused in LLR space!
            stage = 'N8 Nano Soft-LLR coherent multi-shot fusion';
            {
                const mkSmudged = async (x0, x1) => {
                    const w = 960, c = canvasOf(w, w);
                    mUrl.paint(c);
                    const ctx = c.getContext('2d');
                    // Heavy translucent glare/smudge wiping out 42% of interior data (preserves corner beacons & format edges)
                    ctx.fillStyle = 'rgba(132,132,132,0.92)';
                    ctx.fillRect(w * x0, w * 0.24, w * (x1 - x0), w * 0.52);
                    return capturePass(c, 960, 3, 1.0, .03, .82, 444, {});
                };
                const col = new Collector();
                const s1 = await mkSmudged(0.14, 0.54);
                const s2 = await mkSmudged(0.46, 0.86);
                await scanFile(s1, col, () => {});
                if (!col.k || col.have !== col.k) await scanFile(s2, col, () => {});
                if (!col.k || col.have !== col.k) throw Error('nano soft fusion failed');
                const rec = await col.recover();
                if (!same(rec.file, enc.encode(url))) throw Error('nano soft fusion wrong bytes');
                ++done;
            }
        }

        // 1. Lossless PNG round trips across C4, C8, C2
        for (const pref of ['c4', 'c8', 'c2']) {
            stage = 'lossless ' + pref;
            const m = optical(pSmall, layout(pSmall, null, pref));
            await verify(await m.png(), demo);
        }

        // 2. Bad-photo & photo-of-photo torture suite
        const cases = [
            ['S1 photo-of-photo C4', pSmall, demo, 'c4', 1440, 6, 2.0, true, {}, 100, 0, 0],
            ['S2 extreme tilt 40+38deg 42% frame', pSmall, demo, 'c4', 1440, -172, 0.5, true, {}, 42, 40, 38],
            ['S3 heavy blur 4.5px double-photo C4', pSmall, demo, 'c4', 1440, 4, 4.5, true, {}, 100, 0, 0],
            ['S4 bad light + half shadow C4', pSmall, demo, 'c4', 1440, -12, 1.5, true, {badLight: true}, 100, 0, 0],
            ['S5 B&W C2 heavy blur 5.0px', pSmall, demo, 'c2', 1440, 8, 5.0, true, {}, 100, 0, 0],
            ['S6 16KiB random C8 photo-of-photo', p16k, r16k, 'c8', 2400, 4, 1.0, true, {}, 100, 0, 0],
            ['S7 16KiB C8 bad light + shadow', p16k, r16k, 'c8', 2400, -15, 0.9, true, {badLight: true}, 100, 0, 0],
            ['S8 16KiB C8 glare + cropped corner', p16k, r16k, 'c8', 2400, 3, 0.8, true, {cropCorner: true}, 100, 0, 0],
            ['S9 40KiB random C8 (13.9x QR V40) 2xJPEG', p40k, r40k, 'c8', 3200, 3, 0.7, true, {}, 100, 0, 0],
            ['S10 16KiB C4 heavy blur 2.8px 2xJPEG', p16k, r16k, 'c4', 2400, 5, 2.8, true, {}, 100, 0, 0],
        ];
        for (const [name, pkg, raw, pref, w, ang, blur, dbl, opts, pct, pitch, yaw] of cases.slice(0, CASE_COUNT)) {
            stage = name;
            const m = optical(pkg, layout(pkg, null, pref));
            const jpg = await captureSeries(m, w, ang, blur, dbl, opts, pct, pitch, yaw);
            await verify(jpg, raw);
        }

        // 3. Aged / yellowed / low-contrast faded + coffee-stained print simulation
        stage = 'S11 aged yellowed faded stain';
        {
            const m = optical(p16k, layout(p16k, null, 'c4'));
            const w = 2400, base = canvasOf(w, w);
            m.paint(base);
            const ctx = base.getContext('2d', {willReadFrequently: true});
            const im = ctx.getImageData(0, 0, w, w), d = im.data;
            for (let y = 0; y < w; y++) for (let x = 0, o = y * w * 4; x < w; x++, o += 4) {
                // Faded sepia parchment: compress contrast to ~40% + strong yellow/brown aging cast + coffee ring stain!
                let r = d[o] * 0.42 + 95, g = d[o + 1] * 0.38 + 84, b = d[o + 2] * 0.30 + 58;
                const dist = Math.hypot(x / w - 0.32, y / w - 0.65);
                if (dist < 0.14) { const f = 0.55 + 0.45 * (dist / 0.14); r *= f * 1.05; g *= f * 0.85; b *= f * 0.6; }
                d[o] = Math.min(255, r); d[o + 1] = Math.min(255, g); d[o + 2] = Math.min(255, b);
            }
            ctx.putImageData(im, 0, 0);
            // Tear off bottom-right 18% corner too!
            ctx.fillStyle = '#3c342b'; ctx.fillRect(w * 0.82, w * 0.82, w * 0.18, w * 0.18);
            const shot = await capturePass(base, 2200, -7, 1.2, .05, .82, 555, {});
            await verify(shot, r16k);
        }

        // 4. Multi-photo progressive fusion (Photo 1 missing left half of tiles, Photo 2 missing right half!)
        stage = 'S12 multi-photo fusion';
        {
            const m = optical(p16k, layout(p16k, null, 'c8'));
            const mkDamaged = async (x0, x1) => {
                const w = 2400, c = canvasOf(w, w);
                m.paint(c);
                const ctx = c.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(w * x0, w * 0.12, w * (x1 - x0), w * 0.76);
                return capturePass(c, 2200, 3, 0.8, .04, .85, 333, {});
            };
            const pA = await mkDamaged(0.12, 0.52);
            const pB = await mkDamaged(0.48, 0.88);
            const col = new Collector();
            await scanFile(pA, col, () => {});
            await scanFile(pB, col, () => {});
            if (!col.k || col.have !== col.k) throw Error('fusion incomplete ' + col.have + '/' + col.k);
            const rec = await col.recover();
            if (!same(r16k, rec.file)) throw Error('fusion wrong bytes');
            ++done;
        }

        // 5. Dense PNG round trips (160 KiB & 1 MiB incompressible)
        for (const size of [160000, 1048577]) {
            stage = 'dense ' + size;
            const raw = trueRandom(size);
            const data = await pack(raw, 'synthetic.bin');
            const image = staticImage(data, layout(data, null, 'auto'));
            await verify(await image.png(), raw);
        }
        status.textContent = 'success ' + done;
    } catch (e) {
        status.textContent = 'failure at ' + stage + ' after ' + done + ' tests: ' + String(e);
    } finally {
        clearInterval(ticks);
    }
});
</script>
"""


def browser():
    for command in ("google-chrome", "chromium", "chromium-browser", "msedge"):
        if binary := shutil.which(command):
            return binary
    for target in ("PROGRAMFILES(X86)", "PROGRAMFILES"):
        if base := os.environ.get(target):
            path = Path(base) / "Microsoft/Edge/Application/msedge.exe"
            if path.exists():
                return str(path)
    raise SystemExit("Pass --browser with the path to a Chromium or Edge executable.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", type=Path)
    parser.add_argument("--full", action="store_true", help="Run all 12 bad-photo/photo-of-photo torture tests.")
    args = parser.parse_args()
    count = 10 if args.full else 4
    expected = 9 + 3 + count + 2 + 2
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as scratch:
        root = Path(scratch)
        test = root / "roundtrip.html"
        script = HARNESS.replace("CASE_COUNT", str(count))
        test.write_text(build().replace("</body></html>", script + "</body></html>"), encoding="utf-8")
        run = subprocess.run(
            [str(args.browser or browser()), "--headless=new", "--disable-gpu",
             "--disable-background-networking", "--no-first-run", "--disable-extensions",
             f"--user-data-dir={root / 'browser'}", "--virtual-time-budget=7200000",
             "--dump-dom", test.as_uri()],
            check=True, capture_output=True, timeout=600,
        )
        output = run.stdout.decode("utf-8", errors="replace")
        result = output.partition('<pre id="result">')[2].partition('</pre>')[0]
        if result != f"success {expected}":
            raise SystemExit("Offline round trip failed. " + (result[:400] or "No result returned."))
        print(f"Verified {expected} byte-for-byte BC03 recoveries (lossless, torture photo-of-photo, aged/torn, multi-shot fusion, dense).")


if __name__ == "__main__":
    main()
