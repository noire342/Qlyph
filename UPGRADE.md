# Qlyph v4 + Qlyph-MAX (`logpolar`, `burst`, `grand`, `ising`, `bicm`, `physics`)

Estensioni avanzate lato decodificatore **100% trasparenti al wire-format**: ogni simbolo Qlyph v4 (CMYK `C4`, `C8`, `B&W`, `STRIP`, `NANO`, `MACRO`, `Dense`) resta leggibile byte-per-byte senza rompere la compatibilità.

## 1. Moduli Qlyph-MAX integrati (`android/src/main/assets/qlyph/`, package Android `it.noire342.qlyph`)

| Modulo | Funzionalità | Modalità attivazione |
| --- | --- | --- |
| `logpolar.js` | **Log-Polar Golden-Spiral Radar (`spiralFallbackQuads`, `fourierMellinRegister`, `phaseCorrelate`)** — trasforma $r = r_0 \varphi^{2\theta/\pi}$ in una retta nello spazio $(\theta, \ln r)$, agganciando il board anche con cornice esterna mancante/bruciata fino a `~3` moduli. | Automatico (gated su catture nitide quando `detectFrameQuads` non trova ancore) |
| `burst.js` | **Multi-Frame Burst Super-Resolution (`scanPixelsBurst`, `scanFilesBurst`, `decodeTileBurst`)** — registra 3–4 scatti tramite Fourier–Mellin + correlazione di fase e fonde i campioni sub-pixel per decodificare `C8` sotto `3 px/modulo`. Integrato anche in `studio.js` per caricamenti multipli. | Automatico su multi-scatto quando la fusione sequenziale LLR non completa il board |
| `grand.js` | **ORBGRAND (`orbgrandPolar`)** — decoding universale morbido su blocchi corti Polar `NANO`/`STRIP` tramite bit submask incrementali di $F^{\otimes n}$ e CRC-16, come fallback budgettato dopo CA-SCL `L=8`. | Automatico su candidati NANO affidabili (`Pass B`, budget `4000–6000`) |
| `ising.js` | **2D Potts Mean-Field / Ballistic Simulated Bifurcation (`isingDecodeTile`, `isingDecodeNano`)** — stima PSF gaussiana dai piloti della spirale e rilassa l’intera griglia CMYK/B&W; include percorso `sbSteps` per sfocature estreme. | Opt-in UI («Lettura estrema · Ising/BICM-ID», `{ extreme: true }`) |
| `bicm.js` | **BICM-ID (`demapC4Joint`, `bicmIdDecode`)** — demapping congiunto sul tetraedro CMYK `[K, M, Y, C]` con scambio di LLR estrinseci dentro il ciclo LDPC. | Opt-in (`{ extreme: true }`) / fallback su tile degradati |
| `physics.js` | **Modello Fisico Stampa CMYK (`physicalUnmix`, `unmixTilePhysical`, `unmixNanoPhysical`)** — linearizzazione sRGB, superficie bianca locale Retinex lungo la spirale e ricerca esponente dot-gain Yule–Nielsen `n ∈ [1.0..3.0]`. | Opt-in (`{ extreme: true }`) + Burst fallback |

## 2. Fix di integrazione applicati durante il merge in `main`

1. **`ldpc.js` (`toChPost`) + `ising.js` (`BICM-ID`):** quando un codeword LDPC converge presto, `ldpcDecode(..., returnSoft=true)` ora de-permuta e de-sbianca sempre `post` in ordine canale; risolto inoltre in `ising.js` lo scambio invertito di `a0[m]`/`a1[m]` sui moduli pari e passato esplicitamente `tierIdx` a `isingDescNano`.
2. **`ising.js` (`isingMeanField`):** aggiunta la dichiarazione locale mancante `const inflate = opts.inflate !== false;` (evitando il riferimento accidentale alla funzione globale `inflate()` di `core.js`).
3. **`vision.js` (`turboEqualizeDecode`):** aggiornata la ricostruzione morbida attesa su `C4` CMYK `[0, 5, 6, 3]` dalla vecchia formula `Quantum-Gold` alla parità esatta `xR = eG * eB`.
4. **`burst.js` & `web/studio.js`:** in `scanPixelsBurst` i frame già allineati con `burstWarp` ora usano offset residuo `{ dx: 0, dy: 0 }` anziché riapplicare `regs[i].dx/dy` una seconda volta; aggiunto `scanFilesBurst` nel flusso multi-immagine di Studio.

## 3. Verifiche eseguite (Microsoft Edge Headless post-merge & Node)

- **Suite Edge Headless complete (`run_all_suites.ps1`, 0 fallimenti dopo tutti i fix):**
  - `check36`: `36 / 36 PASS`
  - `dual7`: `7 / 7 PASS` (Dual + UI)
  - `bench13`: `13 / 13 PASS` (`7/7` NANO/STRIP decodificati in `L=1`, MACRO fino a `750×612`)
  - `vec9`: `9 / 9` vettori verificati
  - `soak16`: `16 MiB` RGB16 PASS (`peakHeapMiB: 125`)
  - `extra`: `36 / 36 PASS` (`lowPpm 8/8`, `s15Multi 5/5`, `s11Multi 5/5`, `noise σ=18/24 18/18`)
  - `qmax`: **Spirale senza cornice (`crop 18 px` / `3.0 mod` su 4 lati)**: `OK` (`spiralLock: true`, `4/8` tile); **Burst SR `1.8 px/mod` C8** (`single: FAIL`, `burst: OK`); **Burst con hand-shake multi-pixel**: `OK`; **ORBGRAND diretto (`N=128, K=80`)**: `OK` (`weight: 6`, `queries: 13`); **Extreme C4 + Yule–Nielsen dot-gain**: `OK`; **Chiamata diretta `unmixTilePhysical` + `bicmIdDecode` + `isingDecodeTile` + `inflate:false`**: `4/4 OK`.
- **Note storiche dai test Node su Linux (`workspace (2).tar.gz / sim/`):** su sfocatura gaussiana pura (`grid 3×2`, `5 px/mod`), `Ising/Potts` pareggia il già ottimo `wienerEqualize + Turbo` fino a `σ = 0.70 mod` e non lo supera a `σ ≥ 0.80 mod`; le vere vincite nette misurate sul campo rispetto alla baseline sono l’**aggancio senza cornice con la Spirale Aurea** e la **Super-Risoluzione Burst multi-frame (`1.6–1.8 px/mod` C8)**.
