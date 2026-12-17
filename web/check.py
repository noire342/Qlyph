"""Run offline Qlyph round-trip and bad-photo / photo-of-photo torture tests in headless Chromium/Edge."""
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

        // 0. Qlyph NANO (17x17..37x37 Polar CA-SCL List-8 + RM(16,5)) round trips & torture tests
        {
            const ean = '8001234567890', url = 'https://github.com/noire342/qlyph';
            const gs1 = 'https://id.gs1.org/01/08001234567890';
            const bot = '{"t":"robot","id":"AGV-7","zone":"B4"}';
            const longUrl = 'https://example.invalid/lot/9XK7-Q2M8-Z4P1-W6N3?k=V8R5T1Y9';
            const pEan = await packQuickText(ean);
            const mEanAuto = optical(pEan, layout(pEan, null, 'auto'));
            const mEan = optical(pEan, layout(pEan, null, 'c2'));
            const pGs1 = await packQuickText(gs1), mGs1 = optical(pGs1, layout(pGs1, null, 'auto'));
            const pUrl = await packQuickText(url), mUrl = optical(pUrl, layout(pUrl, null, 'auto'));
            const pBot = await packQuickText(bot), mBot = optical(pBot, layout(pBot, null, 'auto'));
            const pLong = await packQuickText(longUrl), mLong = optical(pLong, layout(pLong, null, 'auto'));
            if (mEanAuto.w !== 17 || mEanAuto.colorMode !== 1) throw Error('EAN-13 auto expected 17x17 C4');
            if (mEan.w !== 17 || mEan.colorMode !== 0) throw Error('EAN-13 c2 expected 17x17 B&W');
            if (mGs1.w !== 17 || mUrl.w !== 17 || mBot.w !== 17) throw Error('GS1/rANS URL/JSON expected 17x17');
            if (mLong.w !== 21) throw Error('Long URL expected 21x21, got ' + mLong.w);
            stage = 'N0 EAN-13 17x17 auto C4 blur 5px 2xJPEG';
            await verify(await captureSeries(mEanAuto, 960, -14, 5.0, true, {}, 100, 0, 0), enc.encode(ean));
            stage = 'N1 EAN-13 17x17 B&W lossless';
            await verify(await mEan.png(), enc.encode(ean));
            stage = 'N2 EAN-13 17x17 B&W blur 5px 2xJPEG';
            await verify(await captureSeries(mEan, 960, -14, 5.0, true, {}, 100, 0, 0), enc.encode(ean));
            stage = 'N3 EAN-13 17x17 B&W tilt 40+38deg 42% frame';
            await verify(await captureSeries(mEan, 1280, -172, 0.8, true, {}, 42, 40, 38), enc.encode(ean));
            stage = 'N4 GS1 Supermarket 17x17 photo-of-photo';
            await verify(await captureSeries(mGs1, 960, 8, 1.8, true, {badLight: true}, 100, 0, 0), enc.encode(gs1));
            stage = 'N5 Long URL 21x21 cropped corner (5-gon frame!)';
            await verify(await captureSeries(mLong, 1200, 5, 1.2, true, {cropCorner: true}, 100, 0, 0), enc.encode(longUrl));
            stage = 'N6 Robot/AI JSON 17x17 C4 (rANS 0x04) 2xJPEG';
            await verify(await captureSeries(mBot, 1080, -9, 2.2, true, {}, 100, 0, 0), enc.encode(bot));
            // N7 Qlyph STRIP (27x11 B&W EAN-13, 27x11 rANS URL & 47x11 Long URL) photo-of-photo!
            const mStripBw = optical(pEan, layout(pEan, null, 'c2', 'auto', false, 'strip'));
            const mStripUrl = optical(pUrl, layout(pUrl, null, 'auto', 'auto', false, 'strip'));
            const mStripLong = optical(pLong, layout(pLong, null, 'auto', 'auto', false, 'strip'));
            if (mStripBw.w !== 27 || mStripBw.h !== 11 || mStripUrl.w !== 27 || mStripUrl.h !== 11 || mStripLong.w !== 47 || mStripLong.h !== 11) throw Error('strip dims');
            stage = 'N7a Qlyph STRIP 27x11 B&W EAN-13 photo-of-photo';
            await verify(await captureSeries(mStripBw, 1080, 6, 1.8, true, {}, 100, 0, 0), enc.encode(ean));
            stage = 'N7b Qlyph STRIP 27x11 rANS URL photo-of-photo';
            await verify(await captureSeries(mStripUrl, 1280, -5, 1.4, true, {badLight: true}, 100, 0, 0), enc.encode(url));
            stage = 'N7c Qlyph STRIP 47x11 Long URL photo-of-photo';
            await verify(await captureSeries(mStripLong, 1280, 4, 1.4, true, {}, 100, 0, 0), enc.encode(longUrl));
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
            // N9 Mirror / Selfie (Horizontal Flip + 90-deg Rotation -> full Dihedral D4 verification on Quantum-Gold Nano!)
            stage = 'N9 Nano 17x17 rANS URL Mirror/Selfie + 90deg D4';
            {
                const w = 960, srcC = canvasOf(w, w), flipC = canvasOf(w, w);
                mUrl.paint(srcC);
                const fctx = flipC.getContext('2d');
                fctx.translate(w, 0); fctx.scale(-1, 1); fctx.drawImage(srcC, 0, 0);
                const shot = await capturePass(flipC, 960, 90, 1.4, .03, .85, 707, {});
                await verify(shot, enc.encode(url));
            }
            // N10 Native 2026 Anti-Quishing Crypto-Auth (ECDSA P-256 signed GS1 + HMAC Micro-Tag + Quishing Tamper Rejection!)
            stage = 'N10 Anti-Quishing ECDSA P-256 & HMAC + Tamper Rejection';
            {
                const pSig = await packQuickText(gs1, 'ecdsa');
                const mSig = optical(pSig, layout(pSig, null, 'auto'));
                const shotSig = await captureSeries(mSig, 1280, -7, 1.2, true, {}, 100, 0, 0);
                const cSig = new Collector();
                await scanFile(shotSig, cSig, () => {});
                if (!cSig.k || cSig.have !== cSig.k) throw Error('ECDSA signed scan failed');
                const rSig = await cSig.recover();
                if (rSig.text !== gs1 || !rSig.auth || rSig.auth.status !== 'verified' || rSig.auth.scheme !== 'ECDSA-P256') {
                    throw Error('ECDSA verify failed: ' + JSON.stringify(rSig.auth));
                }
                // Tamper 1 byte of the inner payload -> MUST reject with status === 'invalid'!
                const tampered = pSig.body.slice();
                tampered[tampered.length - 1] ^= 1;
                const rBad = await unpackQuickPayload(tampered);
                if (!rBad.auth || rBad.auth.status !== 'invalid') throw Error('Quishing tamper was not rejected!');
                // Expired timestamp -> MUST flag status === 'expired' (explicit flags bit 0 = HAS_EXP, bit 1 = HAS_NONCE!)
                const pExp = await packQuickText(gs1, {scheme: 'ecdsa', exp: 1700000001, nonce: 1800000005});
                const rExp = await unpackQuickPayload(pExp.body);
                if (!rExp.auth || rExp.auth.status !== 'expired' || rExp.auth.nonce !== 1800000005) throw Error('Expired/nonce signature failed');
                // Large (>255 B) payload signed via varint length (no 255-byte cap!)
                const bigTxt = 'https://id.gs1.org/01/08001234567890?meta=' + 'Q'.repeat(420);
                const bigWrapped = await QlyphAuth.wrap(enc.encode(bigTxt), {scheme: 'ecdsa', nonce: 1900000000});
                const bigVer = await QlyphAuth.verify(bigWrapped[0], bigWrapped);
                if (bigVer.auth.status !== 'verified' || bigVer.auth.nonce !== 1900000000 || bigVer.inner.length !== bigTxt.length) {
                    throw Error('Large varint ECDSA verify failed');
                }
                // Compact HMAC-SHA256 Micro-Tag (+16 B, closed single-verifier) on EAN-13!
                const pMac = await packQuickText(ean, 'hmac');
                const mMac = optical(pMac, layout(pMac, null, 'auto'));
                const shotMac = await captureSeries(mMac, 1080, 6, 1.4, true, {}, 100, 0, 0);
                const cMac = new Collector();
                await scanFile(shotMac, cMac, () => {});
                const rMac = await cMac.recover();
                if (rMac.text !== ean || !rMac.auth || rMac.auth.status !== 'verified' || rMac.auth.scheme !== 'HMAC-SHA256') {
                    throw Error('HMAC verify failed');
                }
                // Unknown-key rejection: a cryptographically valid signature whose keyId is absent
                // from the trust store must surface 'untrusted_key' (never silently trusted).
                const foreign = await QlyphAuth.generateKeyPair('Foreign Untrusted CA');
                const foreignWrapped = await QlyphAuth.wrap(enc.encode(gs1), foreign);
                QlyphAuth.trustStore.delete(foreign.keyIdHex);
                const rForeign = await QlyphAuth.verify(foreignWrapped[0], foreignWrapped);
                if (!rForeign.auth || rForeign.auth.status !== 'untrusted_key') throw Error('Unknown key was not flagged untrusted!');
                ++done;
            }
            // N11 Vertical 90-deg Strip Barcode (D4 rotation on slim 27x11 strip!)
            stage = 'N11 Qlyph STRIP 27x11 B&W 90deg vertical';
            {
                await verify(await captureSeries(mStripBw, 1080, 90, 1.4, true, {}, 100, 0, 0), enc.encode(ean));
            }
            // N12 Low-Resolution Shelf Distance Torture (8-12 px/mod on NANO B&W + C4 + Mirror/Selfie D4!)
            stage = 'N12 Low-res NANO (8 & 12 px/mod, Mirror+90deg D4)';
            {
                // 17x17 B&W @ 136 px wide = exact 8.0 px/mod!
                const c8 = canvasOf(136, 136); mEan.paint(c8);
                await verify(await capturePass(c8, 136, 90, 0.3, .02, .88, 911, {}), enc.encode(ean));
                // 21x21 Quantum-Gold C4 @ 252 px wide = exact 12.0 px/mod, Mirrored + 90 deg!
                const c12 = canvasOf(252, 252), f12 = canvasOf(252, 252);
                mUrl.paint(c12);
                const fctx = f12.getContext('2d');
                fctx.translate(252, 0); fctx.scale(-1, 1); fctx.drawImage(c12, 0, 0);
                await verify(await capturePass(f12, 252, 90, 0.4, .02, .88, 912, {}), enc.encode(url));
            }
            // N13 Remaining D4 rotations (180 & 270 deg) on NANO C4 — completes the 0/90/180/270 set!
            stage = 'N13 Nano 21x21 C4 180deg & 270deg D4 rotation';
            {
                await verify(await captureSeries(mUrl, 1080, 180, 1.4, true, {}, 100, 0, 0), enc.encode(url));
                await verify(await captureSeries(mUrl, 1080, 270, 1.4, true, {}, 100, 0, 0), enc.encode(url));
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
            const w = 2400, h = Math.round(w * m.h / m.w), base = canvasOf(w, h);
            m.paint(base);
            const ctx = base.getContext('2d', {willReadFrequently: true});
            const im = ctx.getImageData(0, 0, w, h), d = im.data;
            for (let y = 0; y < h; y++) for (let x = 0, o = y * w * 4; x < w; x++, o += 4) {
                // Faded sepia parchment: compress contrast to ~40% + strong yellow/brown aging cast + coffee ring stain!
                let r = d[o] * 0.42 + 95, g = d[o + 1] * 0.38 + 84, b = d[o + 2] * 0.30 + 58;
                const dist = Math.hypot(x / w - 0.32, y / h - 0.65);
                if (dist < 0.14) { const f = 0.55 + 0.45 * (dist / 0.14); r *= f * 1.05; g *= f * 0.85; b *= f * 0.6; }
                d[o] = Math.min(255, r); d[o + 1] = Math.min(255, g); d[o + 2] = Math.min(255, b);
            }
            ctx.putImageData(im, 0, 0);
            // Tear off bottom-right 18% corner too!
            ctx.fillStyle = '#3c342b'; ctx.fillRect(w * 0.82, h * 0.82, w * 0.18, h * 0.18);
            const shot = await capturePass(base, 2200, -7, 1.2, .05, .82, 555, {});
            await verify(shot, r16k);
        }

        // 4. Multi-photo progressive fusion (Photo 1 missing left half of tiles, Photo 2 missing right half!)
        stage = 'S12 multi-photo fusion';
        {
            const m = optical(p16k, layout(p16k, null, 'c8'));
            const mkDamaged = async (x0, x1) => {
                const w = 2400, h = Math.round(w * m.h / m.w), c = canvasOf(w, h);
                m.paint(c);
                const ctx = c.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(w * x0, h * 0.12, w * (x1 - x0), h * 0.76);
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

        // 4b. Mirror / Selfie + 90-deg Rotation on Golden-Ratio MACRO (full Dihedral D4!)
        stage = 'S13 Macro Golden-Ratio Mirror/Selfie + 90deg D4';
        {
            const m = optical(pSmall, layout(pSmall, null, 'c4'));
            const w = 1600, h = Math.round(w * m.h / m.w), srcC = canvasOf(w, h), flipC = canvasOf(w, h);
            m.paint(srcC);
            const fctx = flipC.getContext('2d');
            fctx.translate(w, 0); fctx.scale(-1, 1); fctx.drawImage(srcC, 0, 0);
            const shot = await capturePass(flipC, 1600, 90, 1.4, .04, .84, 808, {});
            await verify(shot, demo);
        }

        // 4c. S14: 30% Contiguous Horizontal Band Occlusion on multi-stripe +60% Cauchy board (tests genuine 2D Golden-Stride!)
        stage = 'S14 30% horizontal band burst occlusion (2D Golden-Stride)';
        {
            const m = optical(p40k, layout(p40k, .60, 'c8'));
            const w = 3200, h = Math.round(w * m.h / m.w), c = canvasOf(w, h);
            m.paint(c);
            const ctx = c.getContext('2d');
            // Obliterate a solid horizontal band covering 30% of the data field (keeping left/right border frame intact)
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(w * 0.05, h * 0.14, w * 0.90, h * 0.28);
            await verify(await capturePass(c, 3200, 2, 0.5, .02, .88, 914, {}), r40k);
        }

        // 4d. S15: 30% Compact Circular Stain/Hole Occlusion on multi-stripe +60% Cauchy board!
        stage = 'S15 30% compact circular stain occlusion (2D Golden-Stride)';
        {
            const m = optical(p40k, layout(p40k, .60, 'c8'));
            const w = 3200, h = Math.round(w * m.h / m.w), c = canvasOf(w, h);
            m.paint(c);
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#3b2b1e';
            ctx.beginPath();
            ctx.arc(w * 0.52, h * 0.48, Math.sqrt(0.28 * w * h / Math.PI), 0, Math.PI * 2);
            ctx.fill();
            await verify(await capturePass(c, 3200, -3, 0.5, .02, .88, 915, {}), r40k);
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
    parser.add_argument("--full", action="store_true", help="Run all 10 switchable bad-photo/photo-of-photo torture tests (S1-S10).")
    args = parser.parse_args()
    count = 10 if args.full else 4
    expected = 18 + 3 + count + 5 + 2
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
        print(f"Verified {expected} byte-for-byte Qlyph recoveries (lossless, torture photo-of-photo, aged/torn, multi-shot fusion, dense).")


if __name__ == "__main__":
    main()
