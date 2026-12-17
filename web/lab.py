#!/usr/bin/env python3
"""Assembla dist/Qlyph-Lab.html: laboratorio ottico interattivo self-contained.
Embed pako + codec Qlyph + sha256 puro + app. Nessun crypto.subtle/CompressionStream:
funziona sia nell'iframe sandboxed sia in un browser reale. Nessuna risorsa esterna."""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
A = ROOT / "android/src/main/assets/qlyph"
SOURCES = (
    'ldpc', 'osd', 'polar', 'core', 'codec', 'nested', 'dp', 'rans', 'lattice', 'costas', 'raster',
    'superposition', 'dense', 'grand', 'ising', 'bicm', 'physics', 'logpolar',
    'spiralradar', 'cazac', 'riesz', 'redesign', 'burst', 'qstream', 'vision', 'nano'
)
NAMES = (
    'pack', 'chooseOpticalConfig', 'buildOpticalGrid', 'buildOpticalGridV5',
    'getBoardTileMaps', 'getBoardTileMapsV5', 'decodeTileFromQuad', 'decodeTileV5',
    'Collector', 'tileSymSize', 'tileInfoBytes', 'MACRO_GRIDS', 'TILE_PITCH',
    'BOARD_BORDER', 'QLYPH_BORDER', 'RGB8', 'C4_COLORS', 'chooseNanoLayout',
    'buildNanoGrid', 'nanoOptical', 'packQuickText', 'unpackQuickPayload',
    'NANO_TIERS', 'NANO_MAPS', 'ransMicroEncode', 'ransMicroDecode', 'ransModel',
    'radarMotionBlur', 'motionDeconvolve', 'deconvolveRgb', 'fitCylinderFromAspect',
    'cylinderUnwarp', 'spiralCurvatureFit', 'srSpiralPoints', 'superposeEncode',
    'extractFineTile', 'fineTileCodewords', 'sampleTileRgb', 'unmixTile',
    'measurePilotStats', 'demapTileLlrs', 'd4PairEncode', 'd4PairDemap', 'c8Demap',
    'C8_SIGNS', 'D6_PAIRS', 'latticeMapC8', 'fountainSymbol', 'fountainTileCodewords',
    'FountainCollector', 'buildFountainGrid', 'readVernier', 'vernierOffset',
    'vernierMarkXY', 'VERNIER_STEPS', 'ldpcEncode', 'ldpcDecode', 'LDPC_N',
    'LDPC_INFO_BYTES', 'crc', 'sha', 'join', 'bytes', 'view', 'PHI', 'lpMacroGeom',
    'spiralLock', 'EXT_POS', 'LDPC_EXT',
    'e8Encode', 'e8Demap', 'E8_SIGNS', 'leechEncode', 'leechDemapHard', 'golayEncode', 'golayDecodeSoft',
    'ldpcDecodeOSD', 'QLYPH_OSD_CFG', 'ldpcGraphs', 'ldpcPerm', 'ldpcWhite',
    'welchCostas', 'costasVerify', 'costasAutocorrSidelobe', 'costasGrid', 'COSTAS_ARRAY', 'COSTAS_INFO',
    'zadoffChu', 'cazacPilot2d', 'cazacAutocorr', 'cazacEstimateShift', 'cazacPsfSigma', 'srFft2d',
    'riesz2d', 'monogenic', 'rieszIlluminationInvariance',
    'rdLeechVsC8', 'rdCostasVsPhyllo', 'rdCalibCompare', 'rdPilotPositions', 'QLYPH_R_PROD', 'rdLocalCalib'
)


def main():
    pako = (A / "pako_deflate.min.js").read_text(encoding="utf-8")
    codec = "\n;\n".join((A / (n + ".js")).read_text(encoding="utf-8") for n in SOURCES)
    sha = (ROOT / "maxlab/sha256js.cjs").read_text(encoding="utf-8")
    sha = sha.replace("module.exports={sha256js};", "")
    app = (ROOT / "web/lab_app.js").read_text(encoding="utf-8")
    tmpl = (ROOT / "web/lab_template.html").read_text(encoding="utf-8")
    bindings = ";".join(f"if(typeof {n}!=='undefined')o.{n}={n};" for n in NAMES)
    boot = f"""
// --- override crypto-free: sha puro, envelope non compresso, zip via pako ---
{sha}
;sha=async function(b){{return sha256js(b);}};
;compressBest=async function(raw){{return {{data:raw,mode:0,isGzip:false,nestedCount:0}};}};
;zip=async function(b,fmt){{if(fmt==='deflate-raw')return new Uint8Array(pako.deflateRaw(b));if(fmt==='deflate')return new Uint8Array(pako.deflate(b));return new Uint8Array(pako.gzip(b));}};
window.ULTRA=(function(){{const o={{}};{bindings}return o;}})();
"""
    html = tmpl.replace("__PAKO__", pako).replace("__CODEC__", codec).replace("__BOOT__", boot).replace("__APP__", app)
    out = ROOT / "dist"
    out.mkdir(exist_ok=True)
    dest = out / "Qlyph-Lab.html"
    dest.write_text(html, encoding="utf-8", newline="\n")
    print(f"Built dist/Qlyph-Lab.html ({len(html)} bytes)")


if __name__ == "__main__":
    main()
