"""Large-payload soak test for the lossless Dense PNG container (dense.js).

Round-trips incompressible payloads well beyond the 1 MiB CI ceiling to prove the
streaming IDAT/Blob architecture (no full-resolution preview canvas) holds at scale.
The optical threshold is on compressed bytes; incompressible input always lands in
Dense RGB16 (40 bits/px). Memory, not the format, is the practical ceiling.

  python web/soak.py            # 16 MiB (headless browser path)
  python web/soak.py --mib 24   # largest reliable headless size

Above 24 MiB the codec takes the chunked-compression path, whose CompressionStream
probes do not advance under --virtual-time-budget (the same headless limitation that
freezes dedicated Workers). For the documented 64 MiB+ target use the real-time Node
harness instead, which loads the identical scripts and has no virtual-time ceiling:

  node web/soak_node.cjs 64     # verified byte-for-byte, ~8 s on a desktop

Run on a machine with enough RAM; the format cap is 500 MiB but a 128 MiB payload
already OOMs a 1 GB host. Encode/decode ms below are virtual-time under headless and
are NOT latency measurements — only the round-trip, PNG size and heap are authoritative.
"""
import argparse
from pathlib import Path
import subprocess
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build import build
from check import browser

HARNESS = r"""
<pre id="soakOut">running</pre>
<script>
window.addEventListener('load', async () => {
    const out = document.getElementById('soakOut');
    const ticks = setInterval(() => {}, 1);
    try {
        while (busy) await delay();
        const MIB = SIZE_MIB;
        const n = MIB * 1048576;
        const raw = new Uint8Array(n);
        for (let o = 0; o < n; o += 65536) crypto.getRandomValues(raw.subarray(o, Math.min(n, o + 65536)));
        const heap = () => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null);
        const t0 = performance.now();
        const p = await pack(raw, 'soak.bin');
        const l = layout(p, null, 'auto');
        if (!l.dense) throw Error('expected Dense layout at ' + MIB + ' MiB');
        const m = staticImage(p, l);
        const png = await m.png();
        const tEnc = performance.now() - t0;
        const c = new Collector();
        const t1 = performance.now();
        await scanFile(png, c, () => {});
        if (!c.k || c.have !== c.k) throw Error('incomplete ' + c.have + '/' + c.k);
        const rec = await c.recover();
        const tDec = performance.now() - t1;
        if (rec.file.length !== n) throw Error('length mismatch');
        for (let i = 0; i < n; i++) if (rec.file[i] !== raw[i]) throw Error('byte mismatch at ' + i);
        out.textContent = JSON.stringify({
            mib: MIB, ok: true, depth: l.depth, bits: l.bits, grid: l.w + 'x' + l.h,
            pngBytes: png.size, pngMiB: +(png.size / 1048576).toFixed(1),
            encodeMs: Math.round(tEnc), decodeMs: Math.round(tDec), peakHeapMiB: heap()
        });
    } catch (e) {
        out.textContent = 'ERROR: ' + (e.stack || e);
    } finally { clearInterval(ticks); }
});
</script>
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--browser", type=Path)
    parser.add_argument("--mib", type=int, default=16, help="Payload size in MiB (incompressible).")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as scratch:
        root = Path(scratch)
        test = root / "soak.html"
        script = HARNESS.replace("SIZE_MIB", str(args.mib))
        test.write_text(build().replace("</body></html>", script + "</body></html>"), encoding="utf-8")
        run = subprocess.run(
            [str(args.browser or browser()), "--headless=new", "--disable-gpu",
             "--disable-background-networking", "--no-first-run", "--disable-extensions",
             "--enable-precise-memory-info",
             f"--user-data-dir={root / 'browser'}", "--virtual-time-budget=7200000",
             "--dump-dom", test.as_uri()],
            check=True, capture_output=True, timeout=1200,
        )
        output = run.stdout.decode("utf-8", errors="replace")
        result = output.partition('<pre id="soakOut">')[2].partition('</pre>')[0]
        if not result.startswith("{"):
            raise SystemExit("Soak failed. " + (result[:500] or "No result returned."))
        import json
        r = json.loads(result)
        print(f"Dense soak {r['mib']} MiB: OK  RGB{r['depth']} {r['bits']} b/px  grid {r['grid']}")
        print(f"  PNG {r['pngMiB']} MiB ({r['pngBytes']} bytes)  encode {r['encodeMs']} ms  decode {r['decodeMs']} ms  heap ~{r['peakHeapMiB']} MiB")


if __name__ == "__main__":
    main()
