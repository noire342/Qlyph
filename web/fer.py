"""AWGN FER Monte Carlo for the Qlyph QC-LDPC inner code (ldpc.js).

Reproduces the methodology documented in README.md §3: BPSK over AWGN, Layered
Normalized Min-Sum BP (maxIter = 32), counting frame failures and undetected errors
(a syndrome-valid codeword that differs from the transmitted one).

Examples:
  python web/fer.py                     # quick representative validation
  python web/fer.py --full              # the README §3 table at 800 frames/point
  python web/fer.py --rate 3 --snr 4.2,4.7,5.2 --frames 1000000   # overnight error-floor run

The error floor below ~1e-3 needs >= 1e6 frames (README §3); run that on a fast
machine, not in CI. Results are printed as JSON, one row per (rate, SNR) point.
"""
import argparse
import json
from pathlib import Path
import subprocess
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build import build
from check import browser

HARNESS = r"""
<pre id="ferOut">running</pre>
<script>
window.addEventListener('load', async () => {
    const out = document.getElementById('ferOut');
    const ticks = setInterval(() => {}, 1);
    try {
        while (busy) await delay();
        const jobs = JOBS;
        const rateNames = ['1/2', '2/3', '3/4', '5/6'];
        const results = [];
        // Box-Muller standard normal generator (with a cached spare).
        let spare = null;
        const gauss = () => {
            if (spare !== null) { const v = spare; spare = null; return v; }
            let u = 0, v = 0;
            while (u === 0) u = Math.random();
            while (v === 0) v = Math.random();
            const m = Math.sqrt(-2 * Math.log(u));
            spare = m * Math.sin(2 * Math.PI * v);
            return m * Math.cos(2 * Math.PI * v);
        };
        const llrs = new Float32Array(LDPC_N);
        for (const job of jobs) {
            const { rate, snr, frames } = job;
            const R = LDPC_KB[rate] / LDPC_NB;           // info bits per coded bit
            const ebno = Math.pow(10, snr / 10);          // linear Eb/N0
            const sigma2 = 1 / (2 * R * ebno);            // AWGN variance per dimension
            const llrScale = 2 / sigma2;                  // BPSK channel LLR = 2*y/sigma^2
            const amp = Math.sqrt(sigma2);
            const nBytes = LDPC_INFO_BYTES[rate];
            const info = new Uint8Array(nBytes);
            let fails = 0, undetected = 0, itersSum = 0, decoded = 0;
            const t0 = performance.now();
            for (let f = 0; f < frames; f++) {
                for (let i = 0; i < nBytes; i++) info[i] = (Math.random() * 256) | 0;
                const cw = ldpcEncode(info, rate);
                for (let i = 0; i < LDPC_N; i++) {
                    const y = (1 - 2 * cw[i]) + amp * gauss();
                    llrs[i] = llrScale * y;
                }
                const dec = ldpcDecode(llrs, rate, 32);
                if (!dec) { fails++; }
                else {
                    decoded++; itersSum += dec.iters;
                    let same = true;
                    for (let i = 0; i < nBytes; i++) if (dec.bytes[i] !== info[i]) { same = false; break; }
                    if (!same) { fails++; undetected++; }
                }
                if ((f & 255) === 255) await delay();
            }
            const ms = performance.now() - t0;
            results.push({
                rate: rateNames[rate], snrDb: snr, frames, fails, undetected,
                fer: fails / frames,
                ferUpper95: fails === 0 ? 3 / frames : null,   // rule of 3
                avgIters: decoded ? +(itersSum / decoded).toFixed(2) : null,
                msPerBlock: +(ms / frames).toFixed(3)
            });
        }
        out.textContent = JSON.stringify(results);
    } catch (e) {
        out.textContent = 'ERROR: ' + (e.stack || e);
    } finally {
        clearInterval(ticks);
    }
});
</script>
"""

# README §3 table points (rate index, Eb/N0 dB).
FULL_POINTS = [
    (0, 1.5), (0, 2.0), (0, 2.5),
    (1, 2.2), (1, 2.7), (1, 3.2),
    (2, 2.8), (2, 3.3), (2, 3.8),
    (3, 3.2), (3, 3.7), (3, 4.2), (3, 4.7),
]
QUICK_POINTS = [(0, 1.5), (0, 2.0), (3, 3.7), (3, 4.2)]


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--browser", type=Path)
    parser.add_argument("--full", action="store_true", help="Run the README §3 table at 800 frames/point.")
    parser.add_argument("--rate", type=int, choices=[0, 1, 2, 3], help="Rate index: 0=1/2 1=2/3 2=3/4 3=5/6.")
    parser.add_argument("--snr", type=str, help="Comma-separated Eb/N0 dB points, e.g. 4.2,4.7,5.2.")
    parser.add_argument("--frames", type=int, default=None, help="Frames per point (default 400 quick / 800 full).")
    args = parser.parse_args()

    if args.rate is not None and args.snr:
        points = [(args.rate, float(s)) for s in args.snr.split(",")]
        frames = args.frames or 800
    elif args.full:
        points = FULL_POINTS
        frames = args.frames or 800
    else:
        points = QUICK_POINTS
        frames = args.frames or 400

    jobs = [{"rate": r, "snr": s, "frames": frames} for r, s in points]
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as scratch:
        root = Path(scratch)
        test = root / "fer.html"
        script = HARNESS.replace("JOBS", json.dumps(jobs))
        test.write_text(build().replace("</body></html>", script + "</body></html>"), encoding="utf-8")
        run = subprocess.run(
            [str(args.browser or browser()), "--headless=new", "--disable-gpu",
             "--disable-background-networking", "--no-first-run", "--disable-extensions",
             f"--user-data-dir={root / 'browser'}", "--virtual-time-budget=7200000",
             "--dump-dom", test.as_uri()],
            check=True, capture_output=True, timeout=1800,
        )
        output = run.stdout.decode("utf-8", errors="replace")
        result = output.partition('<pre id="ferOut">')[2].partition('</pre>')[0]
        if result.startswith("ERROR") or not result.startswith("["):
            raise SystemExit("FER run failed. " + (result[:500] or "No result returned."))
        rows = json.loads(result)
        print(f"{'rate':>5} {'Eb/N0':>6} {'frames':>9} {'fails':>7} {'undet':>6} {'FER':>11} {'avgIt':>6} {'ms/blk':>7}")
        for r in rows:
            fer = f"{r['fer']:.3e}" if r["fails"] else f"<{r['ferUpper95']:.2e}"
            print(f"{r['rate']:>5} {r['snrDb']:>6} {r['frames']:>9} {r['fails']:>7} {r['undetected']:>6} {fer:>11} {str(r['avgIters']):>6} {r['msPerBlock']:>7}")
        total_undetected = sum(r["undetected"] for r in rows)
        print(f"\n{sum(r['frames'] for r in rows)} frames, {total_undetected} undetected errors.")
        print("Note: FER/fails/undetected are authoritative. ms/blk is indicative only under")
        print("headless virtual-time (performance.now() is virtualized); measure real latency in a browser.")


if __name__ == "__main__":
    main()
