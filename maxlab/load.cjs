// Loads the full Qlyph-ULTRA stack in Node (canvas-free) for benchmarks.
const {readFileSync}=require('node:fs');const {join}=require('node:path');
const A=join(__dirname,'../src');
const SOURCES=['ldpc','wasmcore','osd','relaybp','lsd','polar','autpolar','core','codec','nested','dp','rans','lattice','shaping','nbldpc','costas','raster',
 'superposition','grand','ising','bicm','physics','tnet','logpolar','spiralradar','cazac','riesz','redesign','burst','qstream','holo','cdp','gue','projective','topology','agcode','vision','nano'];
function loadStack(extra=''){
 const pako=require(join(A,'pako_deflate.min.js'));
 const code=SOURCES.map(n=>readFileSync(join(A,n+'.js'),'utf8')).join('\n');
 const names=['packQuickText','unpackQuickPayload','chooseNanoLayout','nanoOptical','buildNanoGrid','optical','layout','pack',
  'Collector','chooseOpticalConfig','buildOpticalGrid','getBoardTileMaps','opticalTileCodewords','unpackOpticalTile',
  'ldpcEncode','ldpcDecode','LDPC_N','LDPC_INFO_BYTES','MACRO_GRIDS','TILE_PITCH','BOARD_BORDER','TILE_PILOTS','RGB8','C4_COLORS',
  'ransMicroEncode','ransMicroDecode','ransModel',
  'radarMotionBlur','motionDeconvolve','deconvolveRgb','spiralCurvatureFit','fitCylinderFromAspect','cylinderUnwarp','radarEnhanceBoard','srSpiralPoints',
  'superposeEncode','extractFineTile','fineTileCodewords','opticalSuperposed','scanPixelsSuperposed','srTruecolorPng','scanPixelsRadar',
  'latticeMapC8','latticeDemapC8','d4PairEncode','d4PairDemap','c8Demap','C8_SIGNS','D6_PAIRS',
  'E8_CW','E8_SIGNS','e8Encode','e8Demap','leechEncode','leechDemapHard','golayEncode','golayDecodeSoft',
  'ldpcDecodeOSD','osdDecodeInternal','QLYPH_OSD_CFG','ldpcGraphs','ldpcPerm','ldpcWhite',
  'ldpcDecodeLSD','lsdDecodeInternal','lsdClusters','lsdSyndrome','QLYPH_LSD_CFG',
  'e8Quantize','leechQuantizeInt','leechMember','shapeE8','unshapeE8','shapeLeech','unshapeLeech','hnfReduce','hnfLower','leechGenerators','e8Generators','SHAPE_E8_HNF','SHAPE_LEECH_HNF','E8_DIAG','LEECH_DIAG',
  'nbEncode','nbDecode','nbDemapC8','nbDemapC4','GF8_MUL','GF8_INV','GF8','GF4','nbGetCode','whtQ','nbSyndromeOk',
  'tnEqualize','tnEqualizeTile','TNET_CFG',
  'holoSpread','holoDespread','holoPartialLlrs','holoPerm','WHT2D',
  'cdpPattern','cdpFeatures','cdpEnroll','cdpVerify','cdpPrintScanSim','CDP_CFG',
  'guePilotPositions','logGas2d','structureFactor','gueSpectrum','phylloPilotPositions',
  'homographyDLT','crossRatio1d','projectiveUnwarp','pilotHomography','crossRatioFit','applyH',
  'welchCostas','isPrimitiveRoot','costasVerify','costasAutocorrSidelobe','costasGrid','COSTAS_ARRAY','COSTAS_INFO','srFft2d',
  'zadoffChu','cazacPilot2d','cazacAutocorr','cazacEstimateShift','cazacPsfSigma','riesz2d','monogenic','rieszIlluminationInvariance',
  'rdLeechVsC8','rdCostasVsPhyllo','rdCalibCompare','rdPilotPositions','QLYPH_R_PROD','rdLocalCalib','rdBoxBlur','rdCostasFillCandidates',
  'fountainCoeffs','fountainSymbol','fountainTileCodewords','FountainCollector','readVernier','vernierOffset','vernierMarkXY','buildFountainGrid','VERNIER_STEPS',
  'sampleTileRgb','unmixTile','measurePilotStats','demapTileLlrs','wienerEqualize','decodeTileFromQuad','scanPixels','detectFrameQuads','findMacroBoards',
  'quadHomography','buildIntegral','binarizeIntegral','sampleLum','sampleRgb',
  'cauchySymbol','stripes','groupLen','tileInfoBytes','tileSymSize','qlyphTileCrc',
  'fftRadix2','nextPow2','phaseCorrelate','spiralLock','lpMacroGeom',
  'unmixTileV5','getBoardTileMapsV5','decodeTileV5','buildOpticalGridV5','opticalTileCodewordsV5','encodeModuleColorV5','LDPC_EXT','EXT_POS','LDPC_N_V5',
  'NANO_TIERS','NANO_MAPS','nanoTotalPayloadBytes','nanoPolarParams','polarEncode','polarDecodeSCL',
  'crc','sha','join','bytes','view','hex','B','enc','dec','requireOk','PHI','golayEncode','golayDecodeSoft',
  'tileSlotAt','goldenStride','encodeModuleColor','formatCodeword','parseFormat12','swatchColor','pilotColor','TILE_SWATCHES',
  'wasmCoreInit','wasmGf2Rref','wasmWht','wasmGf256Mul','wasmMinsumCheck','QLYPH_WASM_CFG',
  'QLYPH_RELAY_CFG','relayBpInternal','ldpcDecodeRelayBP','ldpcSyndromeWeight',
  'polarCriticalSet','polarAutomorphisms','polarDecodeSCLFlip','polarDecodeAutEnsemble',
  'cubicalPersistence2d','tropicalRailTrace','topoFindCurvedFrame',
  'GF16','GF256_AG','hermitianPoints','riemannRochBasis','agHermitianCreate','agHermitianEncode','agHermitianRecover',
  'ransCorpusSha256','QLYPH_FORMAT_VERSION','QLYPH_NANO_VERSION','QLYPH_RANS_CORPUS_VERSION'];
 const expose=`const __out={};for(const __n of ${JSON.stringify(names)}){try{__out[__n]=eval(__n);}catch(e){__out[__n]=undefined;}}return __out;`;
 const {sha256js}=require('./sha256js.cjs');
 const shaOverride='\n;sha=async function(b){return __sha(b);};\n';
 const api=new Function('pako','__sha',"const localBrotli={};function brotliBytes(){throw Error('brotli unavailable in lab')}let busy=false;\n"+code+shaOverride+'\n'+extra+'\n'+expose)(pako,sha256js);
 return api;
}
// Baseline (original repo) loader for head-to-head comparison.
const BASE=join(__dirname,'../../repo/src');
const BASE_SOURCES=['ldpc','polar','core','codec','nested','dp','raster','dense','grand','ising','bicm','physics','logpolar','burst','vision','nano'];
function loadBaseline(){
 const pako=require(join(BASE,'pako_deflate.min.js'));
 const code=BASE_SOURCES.map(n=>readFileSync(join(BASE,n+'.js'),'utf8')).join('\n');
 const names=['packQuickText','unpackQuickPayload','chooseNanoLayout','nanoOptical','buildNanoGrid','optical','layout','pack','Collector','chooseOpticalConfig','buildOpticalGrid','getBoardTileMaps','opticalTileCodewords','unpackOpticalTile','ldpcEncode','ldpcDecode','LDPC_N','LDPC_INFO_BYTES','MACRO_GRIDS','TILE_PITCH','BOARD_BORDER','TILE_PILOTS','RGB8','C4_COLORS','sampleTileRgb','unmixTile','measurePilotStats','demapTileLlrs','wienerEqualize','decodeTileFromQuad','quadHomography','buildIntegral','binarizeIntegral','sampleLum','sampleRgb','cauchySymbol','stripes','groupLen','tileInfoBytes','tileSymSize','qlyphTileCrc','NANO_TIERS','NANO_MAPS','nanoTotalPayloadBytes','nanoPolarParams','polarEncode','polarDecodeSCL','crc','sha','join','bytes','view','hex','B','enc','dec','requireOk','PHI','golayEncode','golayDecodeSoft','tileSlotAt','goldenStride','encodeModuleColor','formatCodeword','parseFormat12','swatchColor','pilotColor','TILE_SWATCHES',
  'wasmCoreInit','wasmGf2Rref','wasmWht','wasmGf256Mul','wasmMinsumCheck','QLYPH_WASM_CFG',
  'QLYPH_RELAY_CFG','relayBpInternal','ldpcDecodeRelayBP','ldpcSyndromeWeight',
  'polarCriticalSet','polarAutomorphisms','polarDecodeSCLFlip','polarDecodeAutEnsemble',
  'cubicalPersistence2d','tropicalRailTrace','topoFindCurvedFrame',
  'GF16','GF256_AG','hermitianPoints','riemannRochBasis','agHermitianCreate','agHermitianEncode','agHermitianRecover',
  'ransCorpusSha256','QLYPH_FORMAT_VERSION','QLYPH_NANO_VERSION','QLYPH_RANS_CORPUS_VERSION'];
 const expose=`const __out={};for(const __n of ${JSON.stringify(names)}){try{__out[__n]=eval(__n);}catch(e){__out[__n]=undefined;}}return __out;`;
 return new Function('pako',"const localBrotli={};function brotliBytes(){throw Error('x')}let busy=false;\n"+code+'\n'+expose)(pako);
}
module.exports={loadStack,loadBaseline,A,BASE,SOURCES};
