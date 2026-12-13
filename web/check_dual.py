"""Exercise both layers of the offline studio in headless Edge or Chromium."""
import argparse
from pathlib import Path
import subprocess
import sys
import tempfile

# Also support the Windows embedded Python distribution with isolated sys.path.
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build import build
from check import browser


HARNESS = r"""
<pre id="dualResult">running</pre>
<script>
window.addEventListener('load', async () => {
    const status = document.getElementById('dualResult');
    const ticks = setInterval(() => {}, 1);
    let done = 0, stage = 'startup';
    const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
    const check = (value, message) => { if (!value) throw Error(message); };
    try {
        while (busy) await delay();
        check(subjects.length === 14 && new Set(subjects).size === 14, 'gallery');
        const raw = dualExample(), p = await pack(raw, 'Esempio.nyabk');
        const sourceName = 'Nyanime-PARZIALE-' + hex(p.digest) + '.nyabk';
        async function verify(image, expected, partial) {
            const c = new Collector();
            await scanFile(image, c, () => {});
            check(c.k && c.have === c.k, 'only ' + c.have + '/' + c.k + ' blocks');
            const result = await c.recover();
            check(isPartialName(result.name) === partial, 'wrong partial flag');
            check(result.name === (partial ? sourceName : p.name), 'wrong filename');
            check(same(result.file, expected), 'wrong bytes');
            status.textContent = 'running ' + (++done);
        }
        const photo = m => captureSeries(m, 2160, 4, .7, 8, true);
        async function decodedPhoto(png) {
            // Exercise the exported RGB pixels independently of the preview painter.
            const image = await createImageBitmap(png);
            try {
                return await photo({w: image.width, h: image.height, paint(canvas) {
                    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
                }});
            } finally { image.close(); }
        }
        for (const budget of [8192, 24576]) {
            stage = 'photoCopy ' + budget;
            const copy = await photoCopy(p, raw, budget);
            check(copy?.pkg && copy.file instanceof Uint8Array, 'no copy');
            check(copy.file.length <= budget && copy.file.length < raw.length, 'size');
            check(copy.file[0] === 31 && copy.file[1] === 139, 'missing gzip');
            check(copy.pkg.name === sourceName && copy.pkg.k <= 100, 'optical package');
            for (const i of budget === 8192 && ALL_ART ? subjects : [10]) {
                const label = 'budget ' + budget + ', subject ' + i;
                stage = label + ', PNG';
                const m = dualImage(p, .25, artMap(sketch(i, 1)), copy);
                check(m.dual === true, 'no dual image');
                const png = await m.png();
                await verify(png, raw, false);
                stage = label + ', studio photo';
                await verify(await photo(m), copy.file, true);
                stage = label + ', exported PNG photo';
                await verify(await decodedPhoto(png), copy.file, true);
            }
        }
        stage = 'without optical copy';
        const plain = dualImage(p, .25, artMap(sketch(10, 1)), null);
        check(!plain.dual, 'unexpected optical layer');
        const png = await plain.png();
        await verify(png, raw, false);
        const empty = new Collector();
        await scanFile(await decodedPhoto(png), empty, () => {});
        check(!empty.have, 'spurious data in photo');
        if (CHECK_UI) {
            const idle = async () => { while (busy) await delay(); };
            const select = async (id, value) => {
                $(id).value = String(value);
                $(id).dispatchEvent(new Event('change', {bubbles: true}));
                await idle();
            };
            const upload = (id, file) => {
                const transfer = new DataTransfer();
                transfer.items.add(file);
                $(id).files = transfer.files;
                $(id).dispatchEvent(new Event('change', {bubbles: true}));
            };
            stage = 'UI file import';
            upload('source', new File([raw], p.name));
            // The file signature is read asynchronously before the busy flag changes.
            for (let i = 0; i < 10000 && pkg?.name !== p.name && !busy; i++) await delay();
            await idle();
            check(pkg.name === p.name && !model.dual && !$('dualPanel').hidden, 'unexpected initial mode');
            for (const value of [8192, 0, 24576]) {
                stage = 'UI mode ' + value;
                await select('photoMode', value);
                check(+$('photoMode').value === value && !!model.dual === !!value, 'wrong mode');
                check($('photoNote').hidden === !value, 'missing partial status');
            }
            const file = await model.png(), partialBytes = model.copy.file;
            stage = 'UI lab photo';
            document.querySelector('[data-page="lab"]').click();
            check(!$('try').hidden && !$('photoControls').hidden, 'photo controls are hidden');
            await select('subject', 10);
            $('resolution').value = '2160';
            $('try').click();
            await idle();
            check(labFile && $('testTitle').classList.contains('ok'), $('testTitle').textContent);
            const jpeg = labFile;
            stage = 'UI lab PNG';
            $('verify').click();
            await idle();
            check($('testTitle').classList.contains('ok'), $('testTitle').textContent);
            document.querySelector('[data-page="read"]').click();
            for (const partial of [true, false]) {
                stage = partial ? 'UI photo restore' : 'UI PNG restore';
                $('reset').click();
                check($('get').disabled && $('restored').hidden, 'stale result');
                const input = partial ? jpeg : file;
                upload('pictures', new File([input], partial ? 'photo.jpg' : 'file.png', {type: input.type}));
                await idle();
                check(answer && same(answer.file, partial ? partialBytes : raw), 'wrong UI bytes');
                check(answer.name === (partial ? sourceName : p.name), 'wrong UI filename');
                check(!$('restored').hidden && !$('get').disabled, 'save unavailable');
                check($('partialNotice').hidden === !partial, 'wrong partial warning');
            }
        }
        status.textContent = 'success ' + done;
    } catch (e) {
        status.textContent = 'failure at ' + stage + ' after ' + done + ' recoveries. ' + String(e);
    } finally {
        clearInterval(ticks);
    }
});
</script>
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", type=Path)
    parser.add_argument("--full", action="store_true", help="Exercise all 14 artworks at 8 KiB.")
    parser.add_argument("--ui", action="store_true", help="Also check import, mode selection, lab and restore.")
    args = parser.parse_args()
    cases = (14 if args.full else 1) + 1
    expected = cases * 3 + 1
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as scratch:
        root = Path(scratch)
        test = root / "dual.html"
        script = HARNESS.replace("ALL_ART", "true" if args.full else "false")
        script = script.replace("CHECK_UI", "true" if args.ui else "false")
        html = build().replace("</body></html>", script + "</body></html>")
        test.write_text(html, encoding="utf-8")
        run = subprocess.run(
            [str(args.browser or browser()), "--headless=new", "--disable-gpu",
             "--disable-background-networking", "--no-first-run", "--disable-extensions",
             f"--user-data-dir={root / 'browser'}", "--virtual-time-budget=7200000",
             "--dump-dom", test.as_uri()],
            check=True, capture_output=True, timeout=600,
        )
        output = run.stdout.decode("utf-8", errors="replace")
        result = output.partition('<pre id="dualResult">')[2].partition('</pre>')[0]
        if result != f"success {expected}":
            raise SystemExit("Dual round trip failed. " + (result[:500] or "No result returned."))
        print(f"Verified {cases + 1} original PNG payloads and {cases * 2} reduced payloads from "
              "simulated photos. A PNG without a copy yielded no optical data.")
        if args.ui:
            print("Verified mode selection, both lab tests and both restore flows in the studio UI.")


if __name__ == "__main__":
    main()
