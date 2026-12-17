#!/usr/bin/env python3
"""Build and synchronize GitHub Pages deployment artifacts in docs/:
- docs/assets/qlyph-preview.js : lightweight pure-JS encoder bundle for the overview hero
- docs/studio.html              : synced from dist/Qlyph.html (linking index.html + lab.html)
- docs/lab.html                 : synced from dist/Qlyph-Lab.html (linking index.html + studio.html)
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
DOCS = ROOT / "docs"
DIST = ROOT / "dist"


def build_preview_bundle() -> None:
    pako = (SRC / "pako_deflate.min.js").read_text(encoding="utf-8").strip()
    sha = (ROOT / "maxlab/sha256js.cjs").read_text(encoding="utf-8").strip()
    sha = sha.replace("module.exports={sha256js};", "")
    parts = [pako, sha] + [
        (SRC / f"{name}.js").read_text(encoding="utf-8").strip()
        for name in ("ldpc", "polar", "core", "rans", "raster", "nano")
    ]
    prelude = """
// Lightweight browser-safe Qlyph micro+macro preview bundle (zero WASM/crypto.subtle needed).
sha = async (b) => sha256js(b);
zip = async (b, fmt) => {
  if (fmt === 'deflate-raw') return new Uint8Array(pako.deflateRaw(b));
  if (fmt === 'deflate') return new Uint8Array(pako.deflate(b));
  return new Uint8Array(pako.gzip(b));
};
async function compressBest(raw) {
  if (raw.length < 18) return { data: raw, mode: 0, isGzip: false, nestedCount: 0 };
  try {
    const gz = new Uint8Array(pako.gzip(raw));
    if (gz.length < raw.length) return { data: gz, mode: 1, isGzip: true, nestedCount: 0 };
  } catch {}
  return { data: raw, mode: 0, isGzip: false, nestedCount: 0 };
}
"""
    epilogue = """
return { packQuickText, layout, optical, COLOR_NAMES, LDPC_RATE_NAMES, NANO_TIERS };
})();
"""
    bundle = "\n;\n".join(
        ["window.QlyphPreview = (() => {", *parts, prelude, epilogue]
    )
    out = DOCS / "assets" / "qlyph-preview.js"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(bundle, encoding="utf-8", newline="\n")
    print(f"Built docs/assets/qlyph-preview.js ({out.stat().st_size} bytes)")


def sync_apps() -> None:
    studio = (DIST / "Qlyph.html").read_text(encoding="utf-8")
    studio = studio.replace('href="Qlyph-Lab.html"', 'href="lab.html"')
    studio = studio.replace(
        '<a class="pill-btn" id="labLink" href="lab.html">Lab Ottico ↗</a>',
        '<a class="pill-btn" href="index.html">Overview</a>\n  <a class="pill-btn" id="labLink" href="lab.html">Lab Ottico ↗</a>',
    )
    (DOCS / "studio.html").write_text(studio, encoding="utf-8", newline="\n")

    lab = (DIST / "Qlyph-Lab.html").read_text(encoding="utf-8")
    lab = lab.replace('href="Qlyph.html"', 'href="studio.html"')
    lab = lab.replace(
        '<a class="pill-link studio-nav" href="studio.html">Studio Qlyph ↗</a>',
        '<a class="pill-link studio-nav" href="index.html">Overview</a>\n  <a class="pill-link studio-nav" href="studio.html">Studio Qlyph ↗</a>',
    )
    (DOCS / "lab.html").write_text(lab, encoding="utf-8", newline="\n")
    print("Synced docs/studio.html and docs/lab.html cleanly (UTF-8 without BOM)")


if __name__ == "__main__":
    build_preview_bundle()
    sync_apps()
