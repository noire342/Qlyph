"""Build the optional single-file offline studio. Android never loads the studio."""
from base64 import b64encode
from pathlib import Path
import argparse

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'android/src/main/assets'
SRC = ASSETS / 'beyondcode'
IMAGES = ROOT / 'android/src/main/res/drawable-nodpi'
WEB = ROOT / 'web'
ARTWORK = {"0":"night","1":"scream","2":"portrait","3":"sunflowers","4":"kiss","5":"ermine","7":"bridge","8":"gothic","9":"alps","10":"tree","11":"fruit","12":"milkmaid","13":"room","15":"fuji"}
SOURCES = ('core', 'codec', 'nested', 'dp', 'raster', 'dense', 'vision')


def read(path):
    return path.read_text(encoding="utf-8").strip()


def base64(path):
    return b64encode(path.read_bytes()).decode("ascii")


def build():
    library = read(SRC / 'brotli_wasm.js').replace('export default init;', '')
    library = library.replace('export ', '').replace('import.meta.url', 'location.href')
    library = library.replace('input = fetch(input);', "throw Error('Offline');")
    prefix = "const localBrotli=(()=>{\n" + library + "\nreturn {init,compress,DecompressStream};})();"
    prefix += "\nfunction brotliBytes(){return '" + base64(SRC / 'brotli_wasm_bg.wasm') + "'}"
    opts = [read(SRC / (name + '.js')) for name in SOURCES]
    frames = [
        f'<img id="motif{key}" hidden src="data:image/png;base64,{base64(IMAGES / ("beyond_" + name + ".png"))}" alt="">'
        for key, name in ARTWORK.items()
    ]
    notices = [read(p) for p in sorted((ASSETS / 'licenses').glob('*.txt'))]
    return '\n'.join([
        read(WEB / 'index.template.html'),
        *frames,
        '<script id="pakoScript">', read(SRC / 'pako_deflate.min.js'), '</script>',
        '<script id="bcLibrary">', prefix, *opts, read(WEB / 'artjs.js'),
        read(WEB / 'essentials.js'), read(WEB / 'dual.js'), '</script>',
        '<script>', read(WEB / 'studio.js'), '</script>',
        '<!--', *notices, '-->',
        '</body></html>',
    ])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ROOT / 'dist/Beyond-Code.html')
    dest = parser.parse_args().output
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(build(), encoding="utf-8", newline="\n")
    print(f"Built {dest.name} ({dest.stat().st_size} bytes)")
