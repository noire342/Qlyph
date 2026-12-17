"""Generate deterministic Qlyph conformance vectors (PNG + manifest.json).

Each vector is a fixed payload encoded to a PNG. A third-party decoder conforms if it
recovers `expected` byte-for-byte from the PNG. Payloads and encoding are deterministic,
so the PNG bytes (and their SHA-256) are reproducible across runs. The generator decodes
every PNG back and asserts it equals `expected` before writing, so each shipped vector is
proven recoverable (manifest carries `verified: true`). Optical vectors decode through the
same vision pipeline as a camera scan; Dense vectors through the lossless PNG reader.

  python web/vectors.py                 # write dist/vectors/
  python web/vectors.py --output DIR

Vectors are generated artifacts (dist/ is git-ignored); regenerate or attach them to a
release / format spec. Binary payloads use a fixed LCG seed, never crypto randomness.
"""
import argparse
import base64
import json
from pathlib import Path
import subprocess
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build import build
from check import browser

HARNESS = r"""
<pre id="vecOut">running</pre>
<script>
window.addEventListener('load', async () => {
    const out = document.getElementById('vecOut');
    const ticks = setInterval(() => {}, 1);
    const b64 = async blob => {
        const buf = new Uint8Array(await blob.arrayBuffer());
        let s = '';
        for (let i = 0; i < buf.length; i += 8192) s += String.fromCharCode(...buf.subarray(i, i + 8192));
        return btoa(s);
    };
    const lcg = n => {
        const a = new Uint8Array(n);
        let s = 123456789;
        for (let i = 0; i < n; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; a[i] = s >>> 24; }
        return a;
    };
    try {
        while (busy) await delay();
        const url = 'https://github.com/noire342/qlyph';
        const gs1 = 'https://id.gs1.org/01/08001234567890';
        const bot = '{"t":"robot","id":"AGV-7","zone":"B4"}';
        const specs = [
            { name: 'strip-ean-bw', text: '8001234567890', pref: 'c2', shape: 'strip' },
            { name: 'nano-ean-bw', text: '8001234567890', pref: 'c2' },
            { name: 'nano-url-c4', text: url },
            { name: 'nano-gs1', text: gs1 },
            { name: 'nano-json-c4', text: bot },
            { name: 'macro-demo-c4', bin: syntheticNya(12, 48), binName: 'Nyanime-demo.pb', pref: 'c4' },
            { name: 'macro-rand-c8', bin: lcg(4096), binName: 'fixed-4k.bin', pref: 'c8' },
            { name: 'dense-rgb8', bin: lcg(16000), binName: 'fixed-16k.bin', forceDense: true },
            { name: 'dense-rgb16', bin: lcg(200000), binName: 'fixed-200k.bin' },
        ];
        const vectors = [];
        for (const sp of specs) {
            let p, expected, expectedText = null;
            if (sp.text !== undefined) {
                p = await packQuickText(sp.text);
                expected = enc.encode(sp.text);
                expectedText = sp.text;
            } else {
                p = await pack(sp.bin, sp.binName);
                expected = sp.bin;
            }
            const l = layout(p, null, sp.pref || 'auto', 'auto', !!sp.forceDense, sp.shape || 'auto');
            const m = l.dense ? staticImage(p, l) : optical(p, l);
            const png = await m.png();
            const pngBytes = new Uint8Array(await png.arrayBuffer());
            // A conformance vector must decode back to `expected` byte-for-byte.
            const cc = new Collector();
            await scanFile(png, cc, () => {});
            const rr = await cc.recover();
            const exp = expectedText === null ? expected : enc.encode(expectedText);
            if (rr.file.length !== exp.length) throw Error(sp.name + ': decode length ' + rr.file.length + ' != ' + exp.length);
            for (let i = 0; i < exp.length; i++) if (rr.file[i] !== exp[i]) throw Error(sp.name + ': decode byte mismatch at ' + i);
            vectors.push({
                name: sp.name,
                verified: true,
                pngB64: await b64(png),
                sha256: hex(await sha(pngBytes)),
                expectedB64: expectedText === null ? await b64(new Blob([expected])) : null,
                expectedText,
                w: l.w, h: l.h, scale: l.scale || 1,
                dense: !!l.dense, depth: l.depth || null,
                colorMode: l.dense ? null : l.colorMode,
                ldpcRate: (!l.dense && !l.nano && !l.strip) ? l.ldpcRate : null,
                nano: !!l.nano, strip: !!l.strip,
            });
        }
        out.textContent = JSON.stringify(vectors);
    } catch (e) {
        out.textContent = 'ERROR: ' + (e.stack || e);
    } finally { clearInterval(ticks); }
});
</script>
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--browser", type=Path)
    parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[1] / "dist" / "vectors")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as scratch:
        root = Path(scratch)
        test = root / "vectors.html"
        test.write_text(build().replace("</body></html>", HARNESS + "</body></html>"), encoding="utf-8")
        run = subprocess.run(
            [str(args.browser or browser()), "--headless=new", "--disable-gpu",
             "--disable-background-networking", "--no-first-run", "--disable-extensions",
             f"--user-data-dir={root / 'browser'}", "--virtual-time-budget=3600000",
             "--dump-dom", test.as_uri()],
            check=True, capture_output=True, timeout=600,
        )
        output = run.stdout.decode("utf-8", errors="replace")
        result = output.partition('<pre id="vecOut">')[2].partition('</pre>')[0]
        if not result.startswith("["):
            raise SystemExit("Vector generation failed. " + (result[:500] or "No result returned."))
        vectors = json.loads(result)
        args.output.mkdir(parents=True, exist_ok=True)
        manifest = []
        for v in vectors:
            png_path = args.output / (v["name"] + ".png")
            png_path.write_bytes(base64.b64decode(v.pop("pngB64")))
            if v.get("expectedB64"):
                (args.output / (v["name"] + ".expected.bin")).write_bytes(base64.b64decode(v.pop("expectedB64")))
            else:
                v.pop("expectedB64", None)
            v["pngFile"] = png_path.name
            manifest.append(v)
        (args.output / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
        print(f"Wrote {len(manifest)} conformance vectors to {args.output}")
        for v in manifest:
            print(f"  {v['name']}: {v['w']}x{v['h']} sha256={v['sha256'][:16]}…")


if __name__ == "__main__":
    main()
