"""Head-to-head: Qlyph NANO vs QR Code, decoded by a REAL third-party decoder (zbar).

This is the empirical comparison the README used to list as "still to do". Both formats
encode the SAME payload, are rendered into the SAME pixel canvas, and are pushed through
the SAME synthetic degradation pipeline (JPEG 4:2:0, defocus blur, sensor noise, perspective
tilt, resolution loss, partial occlusion). QR is decoded by `zbarimg` (ZBar 0.23.x, the
same barcode family as ZXing); Qlyph is decoded by its own production vision pipeline.

Honest scope: these are SYNTHETIC degradations, not photographs of physical prints. Each
format keeps its own native quiet zone (Qlyph NANO ~0.76 module vs QR 4 modules), which is
part of what is being compared: at equal canvas size that is a real density advantage.

  python web/versus.py                 # full matrix
  python web/versus.py --quick         # 3 degradations only

Requires: zbar-tools, python3-pil, python3-numpy, python3-qrcode, Node 20, Chromium.
"""
import argparse
import base64
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build import build
from check import browser

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'android/src/main/assets/beyondcode'

PAYLOADS = [
    ('ean', '8001234567890'),
    ('url', 'https://github.com/noire342/beyond-code'),
    ('json', '{"t":"robot","id":"AGV-7","zone":"B4"}'),
]

# name -> (jpeg_quality, blur_radius, noise_sigma, tilt, downscale_px_per_mod, occlude_frac)
DEGRADES = [
    ('clean',    None, 0.0, 0.0, 0.0, 0, 0.0),
    ('jpeg70',   70,   0.0, 0.0, 0.0, 0, 0.0),
    ('blur1.6',  88,   1.6, 0.0, 0.0, 0, 0.0),
    ('noise18',  88,   0.0, 18.0, 0.0, 0, 0.0),
    ('tilt28',   88,   0.0, 0.0, 0.28, 0, 0.0),
    ('lowres',   88,   0.4, 6.0, 0.0, 5, 0.0),
    ('occl12',   88,   0.0, 0.0, 0.0, 0, 0.12),
]
QUICK = {'clean', 'jpeg70', 'blur1.6', 'lowres'}

NODE_ENCODE = r"""
const {readFileSync}=require('node:fs'),{join}=require('node:path');
const A=process.argv[2], OUT=process.argv[3];
const S=['ldpc','polar','core','codec','nested','dp','raster','dense','vision','nano'];
const pako=require(join(A,'pako_deflate.min.js'));
const code=S.map(n=>readFileSync(join(A,n+'.js'),'utf8')).join('\n');
const api=new Function('pako',"const localBrotli={};function brotliBytes(){throw Error('x')}let busy=false;\n"+code
  +"\nreturn {packQuickText,chooseNanoLayout,nanoOptical,optical,layout,pack};")(pako);
(async()=>{
  const jobs=JSON.parse(readFileSync(OUT,'utf8'));
  const res=[];
  for(const j of jobs){
    const p=await api.packQuickText(j.text);
    const l=api.chooseNanoLayout(p,'auto','auto');
    if(!l){res.push({name:j.name,error:'no nano layout'});continue;}
    const png=await api.nanoOptical(p,l).png();
    const b=Buffer.from(await png.arrayBuffer());
    res.push({name:j.name,b64:b.toString('base64'),w:l.w,h:l.h,scale:l.scale,tier:l.tierIdx,cm:l.colorMode});
  }
  process.stdout.write(JSON.stringify(res));
})().catch(e=>{console.error(e);process.exit(1)});
"""

DECODE_HARNESS = r"""
<pre id="vsOut">running</pre>
<script>
window.addEventListener('load', async () => {
    const out = document.getElementById('vsOut');
    const ticks = setInterval(() => {}, 1);
    const jobs = JOBS_JSON;
    const results = [];
    try {
        while (busy) await delay();
        for (const j of jobs) {
            try {
                const bin = atob(j.b64);
                const a = new Uint8Array(bin.length);
                for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
                const blob = new Blob([a], { type: j.mime });
                const c = new Collector();
                await scanFile(blob, c, () => {});
                if (!c.k || c.have !== c.k) throw Error('incomplete ' + c.have + '/' + c.k);
                const r = await c.recover();
                const want = enc.encode(j.text);
                const ok = r.file.length === want.length && r.file.every((v, i) => v === want[i]);
                results.push({ name: j.name, ok, err: ok ? null : 'wrong bytes' });
            } catch (e) {
                results.push({ name: j.name, ok: false, err: String(e.message || e).slice(0, 90) });
            }
        }
        out.textContent = JSON.stringify(results);
    } catch (e) {
        out.textContent = 'ERROR: ' + (e.stack || e);
    } finally { clearInterval(ticks); }
});
</script>
"""


def need(mod):
    try:
        return __import__(mod)
    except ImportError:
        raise SystemExit(f'Missing dependency: {mod}. Install zbar-tools python3-pil python3-numpy python3-qrcode.')


def render_qr(text, ecc, canvas):
    """Render a QR code into a `canvas` x `canvas` white image, native 4-module quiet zone."""
    import qrcode
    from PIL import Image
    q = qrcode.QRCode(error_correction=ecc, border=4, box_size=1)
    q.add_data(text)
    q.make(fit=True)
    img = q.make_image(fill_color='black', back_color='white').convert('RGB')
    n = img.size[0]
    box = max(1, canvas // n)
    img = img.resize((n * box, n * box), Image.NEAREST)
    bg = Image.new('RGB', (canvas, canvas), 'white')
    bg.paste(img, ((canvas - img.size[0]) // 2, (canvas - img.size[1]) // 2))
    return bg, n


def degrade(img, spec, px_per_mod):
    from PIL import Image, ImageFilter, ImageDraw
    import numpy as np
    jq, blur, noise, tilt, lowres, occl = spec
    im = img.convert('RGB')
    W, H = im.size
    if tilt:
        d = int(W * tilt * 0.5)
        # perspective: squeeze the top edge, keep the bottom -> genuine projective warp
        coeffs = _perspective_coeffs((0, 0, W, 0, W, H, 0, H), (d, 0, W - d, 0, W, H, 0, H))
        im = im.transform((W, H), Image.PERSPECTIVE, coeffs, Image.BICUBIC, fillcolor='white')
    if occl:
        dr = ImageDraw.Draw(im)
        w = int(W * occl)
        dr.rectangle([W - w - int(W * .08), int(H * .30), W - int(W * .08), int(H * .30) + w], fill=(20, 20, 20))
    if blur:
        im = im.filter(ImageFilter.GaussianBlur(blur))
    if noise:
        a = np.asarray(im).astype(np.float32)
        rng = np.random.default_rng(20261216)
        a = np.clip(a + rng.normal(0, noise, a.shape), 0, 255).astype(np.uint8)
        im = Image.fromarray(a)
    if lowres:
        target = max(24, int(px_per_mod * lowres))
        im = im.resize((target, target), Image.BOX).resize((W, H), Image.BICUBIC)
    return im, jq


def _perspective_coeffs(src, dst):
    import numpy as np
    A = []
    for (x, y), (X, Y) in zip(zip(src[0::2], src[1::2]), zip(dst[0::2], dst[1::2])):
        A.append([X, Y, 1, 0, 0, 0, -x * X, -x * Y])
        A.append([0, 0, 0, X, Y, 1, -y * X, -y * Y])
    res = np.linalg.solve(np.array(A, dtype=float), np.array(src, dtype=float))
    return res.tolist()


def zbar_ok(path, text):
    try:
        r = subprocess.run(['zbarimg', '-q', '--raw', str(path)], capture_output=True, timeout=60)
    except (subprocess.TimeoutExpired, FileNotFoundError):
        return False
    if r.returncode != 0:
        return False
    got = r.stdout.decode('utf-8', 'replace').strip().splitlines()
    return any(g.strip() == text for g in got)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--browser', type=Path)
    ap.add_argument('--quick', action='store_true')
    ap.add_argument('--canvas', type=int, default=620)
    ap.add_argument('--output', type=Path, default=ROOT / 'dist' / 'versus')
    args = ap.parse_args()
    need('PIL'); need('numpy'); need('qrcode')
    if not shutil.which('zbarimg'):
        raise SystemExit('zbarimg not found. Install zbar-tools.')
    import qrcode
    from PIL import Image

    args.output.mkdir(parents=True, exist_ok=True)
    specs = [d for d in DEGRADES if not args.quick or d[0] in QUICK]

    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as scratch:
        root = Path(scratch)
        # 1. Qlyph NANO encodes (Node, real time).
        jobs = [{'name': n, 'text': t} for n, t in PAYLOADS]
        (root / 'jobs.json').write_text(json.dumps(jobs), encoding='utf-8')
        (root / 'enc.cjs').write_text(NODE_ENCODE, encoding='utf-8')
        enc = subprocess.run(['node', str(root / 'enc.cjs'), str(ASSETS), str(root / 'jobs.json')],
                             capture_output=True, timeout=300, check=True)
        qlyph = {r['name']: r for r in json.loads(enc.stdout.decode())}

        rows, decode_jobs = [], []
        for name, text in PAYLOADS:
            q = qlyph.get(name)
            if not q or 'b64' not in q:
                raise SystemExit(f'Qlyph encode failed for {name}: {q}')
            qimg = Image.open(__import__('io').BytesIO(base64.b64decode(q['b64']))).convert('RGB')
            # Keep Qlyph at its NATIVE integer pixel scale (no resampling artefacts), and render
            # QR into that exact canvas: both formats get identical, sharp, equal-size targets.
            canvas = qimg.size[0]
            qr_h, nh = render_qr(text, qrcode.constants.ERROR_CORRECT_H, canvas)
            qr_m, nm = render_qr(text, qrcode.constants.ERROR_CORRECT_M, canvas)
            for d in specs:
                dname = d[0]
                spec = d[1:]
                out = {}
                for tag, img, ppm in (('qr_h', qr_h, canvas / nh), ('qr_m', qr_m, canvas / nm),
                                      ('qlyph', qimg, canvas / q['w'])):
                    dim, jq = degrade(img, spec, ppm)
                    p = root / f'{name}-{dname}-{tag}.png'
                    if jq:
                        p = p.with_suffix('.jpg')
                        dim.save(p, 'JPEG', quality=jq, subsampling=2)
                    else:
                        dim.save(p, 'PNG')
                    if tag == 'qlyph':
                        b64 = base64.b64encode(p.read_bytes()).decode()
                        mime = 'image/jpeg' if jq else 'image/png'
                        decode_jobs.append({'name': f'{name}|{dname}', 'text': text,
                                            'b64': b64, 'mime': mime})
                        out['qlyph'] = None  # filled after the browser pass
                    else:
                        out[tag] = zbar_ok(p, text)
                    shutil.copy(p, args.output / p.name)
                rows.append({'payload': name, 'degrade': dname, **out})

        # 2. Qlyph decodes in one headless pass.
        html = build().replace('</body></html>',
                               DECODE_HARNESS.replace('JOBS_JSON', json.dumps(decode_jobs)) + '</body></html>')
        test = root / 'versus.html'
        test.write_text(html, encoding='utf-8')
        run = subprocess.run(
            [str(args.browser or browser()), '--headless=new', '--disable-gpu', '--disable-background-networking',
             '--no-first-run', '--disable-extensions', f'--user-data-dir={root / "browser"}',
             '--virtual-time-budget=3600000', '--dump-dom', test.as_uri()],
            capture_output=True, timeout=900, check=True)
        body = run.stdout.decode('utf-8', 'replace').partition('<pre id="vsOut">')[2].partition('</pre>')[0]
        if not body.startswith('['):
            raise SystemExit('Qlyph decode pass failed: ' + (body[:400] or 'no result'))
        for r in json.loads(body):
            pname, dname = r['name'].split('|')
            for row in rows:
                if row['payload'] == pname and row['degrade'] == dname:
                    row['qlyph'] = bool(r['ok'])
                    row['qlyph_err'] = r.get('err')

    # 3. Report.
    mark = lambda v: ' PASS ' if v else ' fail '
    print(f'\nHead-to-head on equal native canvases (QR target {args.canvas}px) — QR decoded by zbarimg (ZBar), Qlyph by its own pipeline')
    print(f'{"payload":8} {"degradation":12} {"QR-H":>7} {"QR-M":>7} {"Qlyph NANO":>11}')
    print('-' * 50)
    tally = {'qr_h': 0, 'qr_m': 0, 'qlyph': 0}
    for r in rows:
        for k in tally:
            tally[k] += 1 if r[k] else 0
        print(f'{r["payload"]:8} {r["degrade"]:12} {mark(r["qr_h"]):>7} {mark(r["qr_m"]):>7} {mark(r["qlyph"]):>11}')
    print('-' * 50)
    n = len(rows)
    print(f'TOTAL    {n} cases    {tally["qr_h"]:>3}/{n}  {tally["qr_m"]:>3}/{n}  {tally["qlyph"]:>7}/{n}')
    (args.output / 'results.json').write_text(json.dumps(rows, indent=2), encoding='utf-8')
    print(f'\nImages + results.json written to {args.output}')
    print('Synthetic degradations only — not photographs of physical prints.')


if __name__ == '__main__':
    main()
