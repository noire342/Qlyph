"""Run offline end-to-end checks with a local Chromium browser and synthetic input."""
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
    // Keep virtual time advancing while the browser asynchronously decodes images.
    const ticks = setInterval(() => {}, 1);
    let done = 0;
    try {
        while (busy) await delay();
        if (subjects.length !== 14 || !subjects.includes(10)) throw Error('gallery');
        const demo = syntheticNya();
        const archive = await pack(demo, 'Nyanime-demo.pb');
        async function verify(image, input) {
            const c = new Collector();
            await scanFile(image, c, () => {});
            const result = await c.recover();
            if (input.length !== result.file.length ||
                !input.every((value, i) => value === result.file[i])) throw Error('wrong bytes');
            ++done;
            status.textContent = 'running ' + done;
        }
        const cases = [
            [1440, -180, 0, 0, true, false, 40, 44, 41],
            [1440, 4, 1.5, 8, true, true, 100, 0, 0],
            [1440, 4, 3, 8, true, true, 100, 0, 0],
            [1440, 36, 1.5, 8, true, false, 65, 21, -24],
            [1440, 4, 4, 8, true, false, 100, 0, 0],
            [1440, 4, 5, 8, true, false, 100, 0, 0],
            [3200, 4, 6, 8, true, false, 100, 0, 0],
        ];
        for (const artwork of subjects) {
            const image = staticImage(archive, layout(archive, redundancy(archive)), artMap(sketch(artwork, 1)));
            await verify(await image.png(), demo);
            for (const args of cases.slice(0, CASE_COUNT)) {
                await verify(await captureSeries(image, ...args), demo);
            }
        }
        for (const size of [60000, 1048577]) {
            const bytes = new Uint8Array(size);
            for (let off=0; off<bytes.length; off+=65536) {
                crypto.getRandomValues(bytes.subarray(off, off+65536));
            }
            const data = await pack(bytes, 'synthetic.bin');
            const image = staticImage(data, layout(data, redundancy(data)), artMap(sketch(10, 1)));
            await verify(await image.png(), bytes);
        }
        status.textContent = 'success ' + done;
    } catch (e) {
        status.textContent = 'failure after ' + done + ' tests ' + String(e);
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
    parser.add_argument("--full", action="store_true", help="Run all seven photo simulations for every artwork.")
    args = parser.parse_args()
    count = 7 if args.full else 1
    expected = 14 * (1 + count) + 2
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
        result = run.stdout.decode("utf-8", errors="replace").partition('<pre id="result">')[2].partition('</pre>')[0]
        if result != f"success {expected}":
            raise SystemExit("Offline round trip failed. " + (result[:300] or "No result returned."))
        print(f"Verified {expected} byte-for-byte recoveries, including {count * 14} simulated photographs.")


if __name__ == "__main__":
    main()
