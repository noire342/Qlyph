#!/usr/bin/env bash
cd "$(dirname "$0")/.."
{
echo "############ Qlyph-ULTRA — banco di misura (Node 20, degradazioni sintetiche) ############"
echo; echo "===== #3 rANS + modello condiviso (micro-payload) ====="; node maxlab/test_rans.cjs
echo; echo "===== #3 rANS → tier NANO/STRIP fisico ====="; node maxlab/bench_nano_rans.cjs
echo; echo "===== #1 Radar spirale: vettore mosso + cilindro ====="; node maxlab/bench_radar.cjs
echo; echo "===== #2 Superposition Coding (2 payload/cm²) ====="; node maxlab/bench_superposition.cjs
echo; echo "===== #4a Zero-Swatch v5 ====="; node maxlab/bench_zeroswatch.cjs
echo; echo "===== #4b Reticolo D6 set-partition ====="; node maxlab/bench_lattice.cjs
echo; echo "===== #5 Fountain rateless + verniero ====="; node maxlab/bench_fountain.cjs
echo; echo "===== Numerico: densità vs QR + robustezza EAN-13 C4 ====="; node maxlab/bench_numeric.cjs
echo; echo "===== Testa-a-testa vs QR (qrcode+jsqr reali) ====="; node maxlab/bench_versus_qr.cjs
echo; echo "===== ★ E8 / Leech Λ24 Construction-A (BER a pari Eb/N0) ====="; node maxlab/bench_lattice8.cjs
echo; echo "===== ★ BP-OSD vs BP min-sum (error floor) ====="; node maxlab/bench_osd.cjs
echo; echo "===== ★ BP-OSD end-to-end nel decoder reale ====="; node maxlab/bench_e2e_osd.cjs
echo; echo "===== ★ Costas + CAZAC + Riesz (segnale) ====="; node maxlab/bench_signal.cjs
echo; echo "===== ⚗ Qlyph-R redesign (canale ottico reale) ====="; node maxlab/bench_redesign.cjs
echo; echo "===== ⚗ Anti-regressione produzione ON vs OFF ====="; node maxlab/bench_antiregress.cjs
} 2>&1
