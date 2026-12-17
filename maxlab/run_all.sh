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
} 2>&1
