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
echo; echo "############ Qlyph-ULTRA2 — sei upgrade (lab, gated, never worse) ############"
echo; echo "===== ULTRA2 #1 Shaping Voronoi E8/Λ24 (full rate, pari Eb/N0) ====="; node maxlab/bench_shaping.cjs
echo; echo "===== ULTRA2 #2a BP-LSD cluster locale vs OSD pieno ====="; node maxlab/bench_lsd.cjs
echo; echo "===== ULTRA2 #2b Equalizzatore MPS riga-per-riga (ISI 2D) ====="; node maxlab/bench_tnet.cjs
echo; echo "===== ULTRA2 #3a NB-QC-LDPC GF(4) su C4 tetraedro ====="; node maxlab/bench_nbldpc.cjs
echo; echo "===== ULTRA2 #3b Piloti GUE/log-gas anti-moiré ====="; node maxlab/bench_gue.cjs
echo; echo "===== ULTRA2 #4 Frammento olografico WHT+chirp ====="; node maxlab/bench_holo.cjs
echo; echo "===== ULTRA2 #5 CDP / paper-PUF anti-clonazione ====="; node maxlab/bench_cdp.cjs
echo; echo "===== ULTRA2 #6a Core WASM/SIMD C99 vs JS ====="; node maxlab/bench_wasm.cjs
echo; echo "===== ULTRA2 #6b Invariante proiettiva (cross-ratio) ====="; node maxlab/bench_projective.cjs
echo; echo "===== FRONTIER: Quantum QEC Relay-BP + SCMS vs BP-OSD ====="; node maxlab/bench_relaybp.cjs
echo; echo "===== FRONTIER: Polar Aut(C) AED + Dynamic CA-SCLF ====="; node maxlab/bench_autpolar.cjs
echo; echo "===== FRONTIER: Z2 Persistent Homology + Tropical Rail ====="; node maxlab/bench_topology.cjs
echo; echo "===== FRONTIER: Hermitian AG Codes (Hasse-Weil / Riemann-Roch) ====="; node maxlab/bench_agcode.cjs
} 2>&1
