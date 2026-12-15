# Qlyph v4: cosa rimane da fare

> [!WARNING]
> Questo branch (`becode-v3`) contiene un refactor **a metà**. L'ultima build verificata (26/26 + 7/7 + 13/13)
> era la v3 a griglia quadrata. Con la migrazione al reticolo esagonale A2, **`vision.js` non è ancora allineato**:
> la lettura da foto di MACRO e NANO è rotta finché non si completano i punti 1–2 qui sotto.

## Già fatto (in questo commit)
- **LDPC zero-alloc** (`ldpc.js`): buffer riutilizzati, niente allocazioni per blocco.
- **FER Monte Carlo misurate** (AWGN, BP Min-Sum normalizzato, 32 iterazioni, 0 cicli di lunghezza 4 su tutti i grafi, 0 errori non rilevati):
  | Rate | FER (dove inizia il ginocchio) | FER = 0 a partire da |
  |---|---|---|
  | 1/2 | 6,0e-2 @ 1,5 dB | 0/800 @ 2,0 dB |
  | 2/3 | 1,75e-2 @ 2,2 dB | 0/800 @ 2,7 dB |
  | 3/4 | 1,0e-2 @ 2,8 dB | 0/800 @ 3,3 dB |
  | 5/6 | 1,23e-1 @ 3,2 dB · 2,0e-3 @ 3,7 dB | 0/1500 @ 4,2 dB |
  - Latenza misurata (desktop V8): 0,35–0,43 ms/blocco a SNR alto, circa 1–2 ms vicino alla soglia.
  - ⚠️ Con 1500 frame non si riesce a vedere un error floor sotto ~1e-3: per dimostrarlo servono ≥1e6 frame (vedi punto 6).
- **Qlyph-AUTH anti-quishing** (`nano.js`): `0xE1` HMAC-SHA256 (tag di 8 B + keyId di 2 B) e `0xE2` ECDSA P-256 (firma di 64 B + keyId di 4 B), verifica tramite trust store.
- **Reticolo esagonale A2** in `raster.js` (MACRO) e `nano.js` (NANO/STRIP): celle di Voronoi riempite al 100%, niente spazi bianchi, bordo MACRO ridotto da 9 a 6, chevron chirali D4, palette "Photonic", equalizzatore Wiener esagonale a 7 tap, lettori PNG nativi aggiornati.
- `core.js`: `BOARD_BORDER=6`, `HEX_Y`, `macroGeom()`.

## Da fare
1. **`vision.js` (MACRO), allineamento all'esagono**:
   - `readFormatOnQuad`: nuova geometria del frame (FC=1.5, strisce Golay a 4,2 con passo `fStep`, `gw`→`pw/ph` non quadrati).
   - `snapAnchor` / `buildAnchorMesh`: i vertici dei tile ora stanno a `B0 + tx*46`, `B0 + ty*46*HEX_Y`, con FC=1.5.
   - `sampleTileRgb` + unmix + Wiener 2D: campionare i centri esagonali `(u + 0.5*(v&1), v*HEX_Y)`, con vicini a 6 tap.
   - Stima del lato (`estGw`) nel `findMacroBoards`: spessore rail 1,6, aspetto pw/ph ≠ 1.
2. **`nano.js`, verifiche**: `NANO_MAPS` usa ancora `t.Gw/Gh` come dato: controllare che non serva altrove. Ricalibrare `thickness/0.72` e la soglia `contrastOk` sulle nuove foto.
3. **`dense.js` / `dual.js`**: il carrier Dual dipinge la board ottica: verificare il mapping `board.w` (ora frazionario → usare `Math.round`).
4. **Studio** (`studio.js`, `index.template.html`): UI per la firma (Nessuna / HMAC / ECDSA), Trust Badge verde o allarme rosso con il dominio reale, mostrare le dimensioni frazionarie (es. `17,5×15,4`).
5. **Test**:
   - Rieseguire `web/check.py --full`, `check_dual.py --full --ui`, `benchmark.py` (target: tutto PASS).
   - Nuovi casi: **specchiato/selfie**, **rotazione di 90°/270°**, **firma valida / manomessa / chiave sconosciuta**.
   - Aggiornare `LocalCodec.kt` / i test Android, se toccano geometrie.
6. **FER su larga scala**: ≥1e6 frame per rate 5/6 a 4,2–5,2 dB (Web Worker, notturno) per misurare davvero l'error floor; calcolo P(board) con Cauchy esterno.
7. **Latenza mobile reale**: benchmark su un telefono di fascia media + decodifica in parallelo con 4 Web Worker.
8. **Docs** (`README.md`, `FORMAT.md`):
   - split RGB16: 39 bit nei 13 LSB × 3 + 1 bit di parità degli MSB = 40 b/px; 8 bit restano al layer ottico.
   - overhead del tile: 4 saddle + 32 (8 swatch × 2×2) + 136 piloti = 172/2116 = 8,13%, restano 1944 moduli dati.
   - tabella FER, latenza, formato Qlyph-AUTH, risoluzione D4 (8 orientamenti + sideId Golay + chevron chirali).
9. Rigenerare le anteprime (`dist/preview_*.png`), aggiornare `dist/status.json` e la roadmap live.
