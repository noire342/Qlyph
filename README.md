# Qlyph (`CMYK Fibonacci Spiral` · `STRIP` · `NANO` · `MACRO` · `Stream`)

**Qlyph** is an open, self-adapting optical code architecture combining four core engineering pillars:

1. **Spirale Aurea Funzionale (`0%` Overhead — Super-Bullseye, Ordinamento Dati & Piloti):** instead of QR/Aztec concentric bullseyes, the `136` channel-estimation pilots per `46×46` tile carve a high-contrast **Pure White (`#F8FAFE`) + Obsidian** **Fibonacci Golden Spiral & nested Golden-Section rectangles** that physically guide: (a) sub-pixel internal homography snapping & $D_4$ disambiguation (`snapGoldenSpiralGuides`, `measureGoldenSpiralScore`), (b) **Golden-Eye outward spiral ordering** of `LDPC`/`Polar` data bits (`raster.js`, `nano.js`), and (c) 2D Wiener MMSE & Huber-IRLS noise estimation.
2. **CMYK-Calibrated JAB-Class Constellations (`C4` Regular Tetrahedron +3 dB & `C8`):** `C4` uses purely the **4 native CMYK printing inks `[K, M, Y, C]` = `[0, 5, 6, 3]`** sitting on the maximal equilateral tetrahedron inside RGB (`|\det| = 2`, minimum Euclidean distance squared `d_min^2 = 8` vs `4` → **pure +3.0 dB gain!** while keeping Pure White `#F8FAFE` exclusive to the Golden Spiral!). `C8` provides 8 CMYK+RGB print/camera vertices (`3 b/m`).
3. **Dual-Regime Soft-Decision FEC:** **Polar CA-SCL (`L = 1 → L = 8`) + CRC-16** with **$D_4$-chiral `RM(16,5)` coset `0x0b24`** on short blocklengths (`N = 128..2048`), paired with **IEEE 802.11n/ac (Wi-Fi)-class QC-LDPC (`N = 1944, Z = 81, nb = 24`, girth ≥ 6)** + outer **GF(256) Cauchy MDS** (striped in `G = 48` groups, 2D coprime Golden-Stride interleaving) on multi-KiB tiles.
4. **Chiral $D_4$ Frame & Native Anti-Quishing (`Qlyph-AUTH`):** breaks all 8 symmetries of $D_4$, survives a torn 4th corner via 5-gon straight-edge intersection, and supports WebCrypto `ECDSA P-256` / `HMAC-SHA256` with domain separation, explicit `flags` (`HAS_EXP`, `HAS_NONCE`), and `LEB128` varint payload lengths.

A portable offline studio ([Qlyph.html](dist/Qlyph.html), ~**1.83 MiB**) and interactive optical laboratory ([Qlyph-Lab.html](dist/Qlyph-Lab.html), ~**409 KiB**) implement the full Qlyph encoder, unified soft/physical decoder, Superposition, Spiral Radar 3D, rANS micro-model, D6 checkerboard lattice, Stream Fountain+Vernier, and synthetic camera simulator locally in the browser.

---

## 1. Normalized Optical Comparison (`mod² / byte` at Comparable ECC & Quiet Zone)

Comparing total symbol areas without normalizing for payload bytes, error-correction level, and quiet-zone rules is misleading. Below are **exact normalized `mod² / byte`** figures (interior active grid vs. standard quiet zone), plus the critical physical variable **`px/mod`**:

| Symbol (B&W unless noted) | Active Grid | Quiet Zone Rule | Total Area (`mod²`) | Payload (`B`) | **Normalized `mod² / B` (active / total)** | Notes & Honest Trade-Offs |
| --- | --- | --- | --- | --- | --- | --- |
| **DataMatrix ECC200 `12×12`** | `12×12` (`144`) | `1` mod outside (`14×14`) | `196` | `5` *(+7 ECC)* | **`28.8` / `39.2`** | Hard-decision RS; smallest pure-B&W symbol for tiny IDs. |
| **DataMatrix ECC200 `16×16`** | `16×16` (`256`) | `1` mod outside (`18×18`) | `324` | `12` *(+12 ECC)* | **`21.3` / `27.0`** | Beats `Qlyph NANO-1 B&W` in pure B&W `mod²/B` (no color swatches / soft-decision pilots). |
| **QR Code V1-L** *(7% ECC)* | `21×21` (`441`) | `4` mod outside (`29×29`) | `841` | `19` *(byte)* | **`23.2` / `44.3`** | Low ECC (7%), hard-decision RS. |
| **QR Code V1-H** *(30% ECC)* | `21×21` (`441`) | `4` mod outside (`29×29`) | `841` | `9` *(byte)* | **`49.0` / `93.4`** | Comparable robustness to `NANO-1`: **`NANO-1 B&W` is `1.64×` denser active-vs-active (`30.0` vs `49.0`)** and `2.59×` total-vs-total *(note: NANO uses a `0.76`-mod outer margin vs QR's `4`-mod QZ)*. |
| **`Qlyph NANO-1` B&W** | `15.5×15.5` (`240`) | `~0.76` mod outer (`17×17`) | `289` | `8` *(Polar `K/N = 5/8`)* | **`30.0` / `36.1`** | Carries 8 swatches + a **visible Fibonacci Golden-Spiral pilot stroke** (carved from the pilot budget, `0.00%` capacity cost — see FORMAT §2) + `0.52`-mod inner moat for blur/color compatibility. |
| **`Qlyph NANO-1` C4** *(2 b/m)* | `15.5×15.5` (`240`) | `~0.76` mod outer (`17×17`) | `289` | `18` | **`13.3` / `16.1`** | Pure **CMYK `[K,M,Y,C]` Regular Tetrahedron** (`+3.0 dB` distance gain vs cubic edges) + Polar `L=1→8`. |
| **QR Code V40-L** *(7% ECC)* | `177×177` (`31,329`) | `4` mod outside (`185×185`) | `34,225` | `2,953` | **`10.6` / `11.6`** | Hard-decision B&W (`0.754` net bits/mod active). |
| **JAB Code C8** *(ISO/IEC 23634)* | `~3 b/m` raw | `0`–`2` mod | varies | `~1.35–1.75` net b/m *(ISO/IEC 23634 LDPC rates `0.45–0.65`)* | **`4.6–5.9` total** | Multi-color LDPC reference (ISO/IEC 23634); Qlyph's realistic gain at equal 8-color depth is **~20–35%** from lower intra-tile overhead (`8.13%`), Wiener/Turbo ISI, and Cauchy MDS — not 20×! |
| **`Qlyph MACRO` C8** *(Rate 2/3..5/6)* | `60×60` (`1×1`, LDPC only) .. `750×612` (`16×13`) | `1.0` mod outer + `1.6` mod inner moat | `3,600` .. `459,000` | `1.14–1.95` net b/m | **`4.1–7.0` total** | Soft-decision Wi-Fi-class QC-LDPC + outer `G=48` Cauchy MDS (on `≥ 2×1` boards; `1×1` has inner LDPC only) + 136 spiral pilots + 32 swatches. |

> **Quiet-Zone & Thermal-Printer Note:** `NANO`/`STRIP` embed a thin `~0.76`-mod outer quiet margin and `0.52`-mod inner moat (`scale ≥ 4 px/mod` recommended; at `203 dpi` thermal printing with 2–3 dots/mod, sub-module rails quantize to integer dots, while the **interior data module grid** is strictly integer-aligned). Adding a `2–4` mod external margin in print layouts is still good practice on cluttered packaging.

---

## 2. Aspect Ratio, `px/mod`, and Realistic Smartphone Limits

- **Rectangular Aspect Gain (Linear Resolution — what governs decodability!):**
  - Exact Fibonacci tile pairs in `MACRO_GRIDS[0..15]` are **`1×1, 2×1, 3×2, 5×3, 8×5, 13×8`** (intermediate capacity steps `4×2, 4×3, 6×4, 7×4, 9×6, 10×6, 11×7, 14×9, 16×10, 16×13` bridge smoothly between Fibonacci pairs).
  - Compared to a `1:1` square code of equal module count, a `φ = 1.618` rectangular board gains **`+4.8%` linear resolution** (`+9.9%` pixel area) on a **4:3 default smartphone photo sensor**, and **`+27.2%` linear resolution** (`+61.8%` pixel area) on a **16:9** crop/screen. On the largest `16×13` (`750×612`, aspect `1.225`) board, the linear gain is **`+10.7%`** on both 4:3 and 16:9.
- **Physical Resolution (`px/mod`) & Practical Smartphone Ceiling:**
  - `C8` (8 RGB cube corners) requires **`≥ 4–5 px/mod`** under JPEG 4:2:0 (whose `2×2` chroma subsampling halves color resolution).
  - On a standard **12 MP (`4000×3000`) smartphone** with the code spanning `70%` of frame width (`2800 px`), the practical ceiling for handheld `C8` is **`~400–550` modules wide** (`~16–40 KiB` incompressible). Larger boards (`612×382` at `5.2 px/mod`, `750×612` at `4.8 px/mod` in our `3200–3600 px` synthetic tests) require full-frame close-up capture, 24–48 MP sensors, or flatbed/document scanners — they are **not** readable at `42%` frame width on a 12 MP phone.
- **Numeric Packing Note:** Base-10 `BigInt` packing achieves `3.322 bits/digit` (matching QR's `3.33 bits/digit` 10-bit/3-digit mode). For EAN-13 specifically, dropping the redundant 13th GS1 check digit would allow `12` digits in `5 B + 1 B = 6 B` (currently stored generically as `13` digits in `7 B`).

---

## 3. Measured QC-LDPC FER, Confidence Bounds & Burst-Erasure Behavior

`ldpc.js` implements **IEEE 802.11n/ac (Wi-Fi)-class QC-LDPC (`N = 1944, Z = 81, nb = 24`, dual-diagonal)** with pre-allocated zero-GC scratch buffers and Layered Normalized Min-Sum BP (`maxIter = 32`).
- **Tanner Graph Girth:** **`0` four-cycles** verified programmatically across all 4 rates (`girth ≥ 6`).
- **AWGN Monte Carlo (`11,781` frames summed across the 13 SNR points in the table below, plus `1,500` additional frames at `5.2 dB` = `13,281` total across 14 points; `0` undetected errors):**

| Rate | Binary Shannon Limit | $E_b/N_0$ (dB) | Measured Failures / Frames | Point FER & **95% Upper Bound (Rule of 3)** | Avg Iters | Pure JS BP / Block (V8 desktop) |
| --- | --- | --- | --- | --- | --- | --- |
| `1/2` | `0.19 dB` | `1.5` / `2.0` / `2.5` | `35/581` · `0/800` · `0/800` | `6.02×10⁻²` · **`< 3.75×10⁻³`** · **`< 3.75×10⁻³`** | `10.9 → 4.4` | `2.05 → 0.82 ms` |
| `2/3` | `1.06 dB` | `2.2` / `2.7` / `3.2` | `14/800` · `0/800` · `0/800` | `1.75×10⁻²` · **`< 3.75×10⁻³`** · **`< 3.75×10⁻³`** | `7.4 → 3.1` | `1.56 → 0.75 ms` |
| `3/4` | `1.63 dB` | `2.8` / `3.3` / `3.8` | `8/800` · `0/800` · `0/800` | `1.00×10⁻²` · **`< 3.75×10⁻³`** · **`< 3.75×10⁻³`** | `5.4 → 2.4` | `1.12 → 0.58 ms` |
| `5/6` | `2.36 dB` | `3.2` / `3.7` / `4.2` / `4.7` | `37/300` · `3/1500` · `0/1500` · `0/1500` | `1.23×10⁻¹` · `2.00×10⁻³` · **`< 2.00×10⁻³`** · **`< 2.00×10⁻³`** | `9.4 → 1.75` | `1.55 → 0.35 ms` |

- **Large-scale error-floor confirmation (`60,000` frames, `0` failures, `0` undetected):** a dedicated `web/fer.py --rate 3 --snr 4.2,4.7,5.2 --frames 20000` run (`20,000` frames per point, rate `5/6`) decoded **every** frame correctly, tightening the `4.2 / 4.7 / 5.2 dB` bound from `< 2.00×10⁻³` to **`< 1.50×10⁻⁴`** (95% rule-of-3 — `13×` tighter). Average BP iterations fell `2.19 → 1.73 → 1.32`. Resolving the floor *below* `1e-4` still needs `≥ 1e6` frames (see Run & Verify); `0` undetected errors across all `73,281` simulated frames to date.
- **Burst-Occlusion & Genuine 2D Golden-Stride Interleaving (No i.i.d. Extrapolation!):** In real photography, failures are dominated by **spatially correlated bursts** (stains, glare, torn corners, motion blur) and detection/focus loss — **not** i.i.d. AWGN bit flips. Every multi-tile board (`≥ 2×1`; single-tile `1×1` uses inner QC-LDPC only) maps physical tile `(tx, ty)` via the **2D coprime Golden-Stride bijection** `slot = ((ty*cols + tx) * stride) mod (cols*rows)` (`gcd(stride, N) = 1`, `stride ≈ N/φ`, e.g. `129` for `16×13 = 208`) with round-robin stripe assignment `stripe = slot % stripes(k)` (`G = 48`). This disperses **30% contiguous horizontal bands (`S14`)** and **30% compact circular stains (`S15`)** evenly across all Cauchy MDS stripes (deterministically recoverable up to `+60%` = `37.5%` total destroyed tiles), while **Huber-IRLS pilot weighting** prevents localized scratches on the spiral from biasing Wiener noise estimation.
- **Latency & Local `file://` Caveat:** Pure single-thread V8 BP takes `~0.35–0.43 ms/block` at photo SNR. On the largest `16×13 C8` board (`208 tiles × 3 = 624` total codewords; `390–567` active codewords needed before early-exit depending on `+60%..+10%` Cauchy parity), total pure BP time is **`~140–270 ms`** on desktop V8 (~`400–800 ms` single-thread on mid-range mobile). Note that Web Workers spawned from `file://` require Blob URLs (supported in Chromium/Edge, restricted in some browsers), and `crypto.subtle` requires a Secure Context (`https://`, `localhost`, or Chromium/Firefox `file://`).

---

## 4. Cryptographic Authentication (`Qlyph-AUTH`): Honest Threat Model

`Qlyph-AUTH` (`0xE1` HMAC-SHA256 with `2-byte keyId`, `0xE2` ECDSA P-256 with `4-byte keyId`) uses native WebCrypto with domain separation, **LEB128 varint payload lengths** (no 255-byte cap — works on multi-KiB MACRO payloads!), and an explicit **1-byte `flags` bitmask** (`bit 0 = HAS_EXP` 4 B Unix timestamp, `bit 1 = HAS_NONCE` 4 B monotonic counter — independently combinable without magic-number overloading):

- **What it DOES prevent:** **Forgery & Quishing (URL/payload substitution)** — altering even 1 byte invalidates the signature. Setting `HAS_NONCE` enables strict stateful anti-replay; `HAS_EXP` limits validity windows *(note: expiry alone does NOT prevent replay within the validity window, and offline `Date.now()` cannot be trusted on a clock-tampered device!)*.
- **What it does NOT prevent alone:** **Physical cloning / photocopying** of a valid sticker onto a counterfeit product (requires server-side serial tracking or online challenge-response).
- **Symmetric vs. Asymmetric:** Use **`ECDSA P-256` (`0xE2`)** for public verification and distributed robot fleets (a compromised verifier holds only the public key). Reserve **`HMAC-SHA256` (`0xE1`)** strictly for closed single-verifier / HSM systems.
- **PKI Scope:** `keyId` (`2 B` HMAC / `4 B` ECDSA) is a compact lookup hint; key distribution, trust roots, and revocation (CRL/OCSP/DNSSEC-DANE) must be managed by the verifying application — a green badge is only as trustworthy as its external trust store and revocation policy.

---

## 5. Synthetic Test Suite (Headless Microsoft Edge — Own Encoder → Own Decoder)

> **Honest Scope:** The automated tests below validate synthetic end-to-end recoveries (`captureSeries` double JPEG 4:2:0, perspective, blur, sepia aging, mirror/selfie, burst occlusions, low-`px/mod`) against Qlyph's own encoder→decoder. A **real third-party head-to-head against QR Code decoded by ZBar** on identical synthetic degradations is now included (`web/versus.py`, results below). Still outstanding: physical 203/300 dpi prints photographed with multiple phones, and comparisons against `libdmtx` / `jabcode` on identical *printed* targets.

- **`web/check.py --full` (`37 / 37` PASS):** `STRIP` `27×11` (EAN-13 B&W horizontal & 90° vertical + **`rANS` URL**), `47×11` Long URL + shadow; `NANO` `17×17..37×37` incl. **low-resolution `8 & 12 px/mod` shelf-distance + Mirror/Selfie $D_4$ (`N12`)** and **`N13` 180°/270° $D_4$ rotation** (completing the 0/90/180/270 set), `5.0 px` blur @ `56 px/mod`, `40°+38°` tilt at `42%` frame, `20%` cropped corner 5-gon, **Variance-Weighted Soft-LLR Multi-Shot Combining**, **ECDSA P-256 & HMAC + varint >255 B + tamper, `HAS_EXP`/`HAS_NONCE` & unknown-key (`untrusted_key`) rejection (`N10`)**; `MACRO` lossless + `S1–S15` (incl. sepia 38% + coffee stain + 18% torn corner, multi-photo fusion, Macro Mirror/Selfie $D_4$, **`S14` 30% horizontal band burst**, **`S15` 30% compact circular stain**); Dense `160 KiB` & `1 MiB`.
- **`web/check_dual.py --full --ui` (`7 / 7` PASS):** High-Contrast Dual (`94.1%` Michelson contrast) + Studio UI.
- **`web/benchmark.py` (`13 / 13` PASS):** `27×11` (`40 px/mod`), `17×17` (`56 px/mod`), `21×21` (`51 px/mod`), `152×106` (`9.5 px/mod`), `244×152` (`7.4 px/mod`), `428×290` (`5.6 px/mod`), `612×382` (`5.2 px/mod`), `750×612` (`4.8 px/mod`).
- **`web/vectors.py` (`9` conformance vectors, all round-trip verified):** deterministic PNG fixtures spanning `STRIP` (EAN), `NANO` (EAN/URL/GS1/JSON, B&W & C4), `MACRO` (C4 demo & C8 random) and `Dense` (RGB8 & RGB16), each with a SHA-256 and expected payload in `dist/vectors/manifest.json` — interoperability fixtures for third-party decoders.

### 5b. Head-to-Head vs QR Code — Decoded by a Real Third-Party Decoder (`web/versus.py`)

Same payload, same native pixel canvas (Qlyph keeps its integer `px/mod` scale; QR is rendered into that exact canvas), **same degradation pipeline**. QR is decoded by **`zbarimg` (ZBar 0.23.x)** — not by Qlyph. Each format keeps its own native quiet zone (`NANO ~0.76` mod vs QR `4` mod), which is part of what is being compared.

| Degradation | QR-H (30% ECC) | QR-M (15% ECC) | **Qlyph NANO** |
| --- | --- | --- | --- |
| `clean` | 3/3 | 3/3 | **3/3** |
| `jpeg70` (4:2:0) | 3/3 | 3/3 | **3/3** |
| `blur1.6` (defocus) | 3/3 | 3/3 | **3/3** |
| `noise18` (σ=18) | 1/3 | 0/3 | **0/3** |
| `tilt28` (projective) | 2/3 | 3/3 | **3/3** |
| `lowres` (5 px/mod) | 3/3 | 3/3 | **3/3** |
| `occl12` (12% block) | 3/3 | 3/3 | **3/3** |
| **Total (21 cases)** | **18/21** | **18/21** | **18/21** |

**Read this honestly:** at equal canvas size Qlyph NANO was at **parity** (`18/21`) with QR-H in the captured `web/versus.py` `zbarimg` run shown above (winning `tilt28` while losing the pre-fix `noise18` run). Subsequent fixes to edge rail smoothing (`refineEdgeLine`), `RM(16,5)` $D_4$ masking (`0x0b24`), removing the strict `3×` rail-thickness cutoff, **CMYK `[K, M, Y, C]` Tetrahedron (+3 dB)**, and **Golden-Spiral bit ordering** brought all 3 `noise18` (`σ=18`) and `noise24` (`σ=24`) payloads to **`18/18` PASS** in headless Edge emulation; re-running `web/versus.py` with `zbarimg` is needed to refresh the full third-party comparison table. Payloads: EAN-13 `8001234567890`, a 37-char URL, and a 36-char robot JSON. These are **synthetic** degradations, not photographs of prints.

---

## 6. Separate Digital Container Mode: `Qlyph Dense PNG` & `Dual` (NOT an Optical Code!)

For large offline file archival (beyond the optical ceiling), Qlyph includes a **separate digital steganographic PNG container** (`dense.js`) that streams `IDAT` blocks directly to `Blob` chunks (never allocating a full-resolution preview `<canvas>`). **Automated CI verifies round-trips up to `1 MiB`; a real-time Node soak (`web/soak_node.cjs`) has now verified a byte-for-byte `64 MiB` round-trip** (RGB16 `40 b/px`, `3848×3855` grid, `84.9 MiB` PNG, ~`5.3 s` encode / `2.0 s` decode on desktop V8). Larger files are supported architecturally via `G = 48` striping and chunked Blobs; the format cap is `500 MiB` and **RAM is the practical ceiling** (`128 MiB` already OOMs a `1 GB` host). The headless browser soak (`web/soak.py`) covers `≤ 24 MiB`; above that the chunked-compression `CompressionStream` probes do not advance under `--virtual-time-budget`, so large payloads use the real-time Node harness:
- **Standard 24-bit RGB8 PNG (`12 payload bits/px`)** and **48-bit RGB16 PNG (`40 payload bits/px`)**: in RGB16, `39` payload bits occupy the `13 LSBs` of R, G, B plus `1` payload bit in the XOR parity of the 3 MSBs `(x⊕y⊕z)&1`, leaving `8` effective visual bits/px for the $O(1)$ analytical Fibonacci Golden Spiral carrier *(note: the MSB parity constraint introduces a payload-dependent `±1` MSB step = `12.5%` full-scale dither on one channel, so the visual carrier is not pixel-exact)*. Block integrity & `GF(256)` Cauchy MDS striping (`G = 48`) live at the `13×5` pixel tile level (`320 B` data/parity + `4 B` CRC-32 + `1 B` pad).
- **Critical Caveat:** **Dense PNG is a lossless digital file container, NOT a printable/photographable optical code.** Opening and re-saving a Dense RGB16 PNG in any 8-bit image editor, viewer, or messaging app **silently strips the 13 LSBs and destroys the payload**.

---

## 7. Integrated Core Architecture & Experimental Measurements

All extensions below are built directly into **Qlyph** (`android/src/main/assets/qlyph/`, Kotlin AAR package `it.noire342.qlyph`):

- **`rans.js` (Shared Static Micro-Model Entropy Coder, tag `0x04` — Net Win):** deterministic 270-phrase dictionary + `527` symbols + `16` order-1 byte-class contexts (`4096` quantized table, probability floor `1` → lossless on any byte/UTF-8 sequence; `0` table bytes transmitted). Wins on short URLs/JSON/GS1 where Deflate lacks history: in `maxlab/test_rans.cjs` / `bench_nano_rans.cjs` (Node 20), URL query (`70 → 21 B`), URL 60-ch (`61 → 28 B`), Robot JSON 80-B (`83 → 26 B`), GS1 DL (`44 → 13 B`), winning `10/10` vs prefixes/Deflate with `4000/4000` fuzz round-trips (`0x04` collapses URL GitHub `33→17 B` and Robot JSON `38→14 B` into **`17×17` NANO-1** / **`27×11` STRIP** on Edge `benchmark.py` as well).
- **`superposition.js` (Cover Broadcast / Layered Modulation — Net Win):** embeds a robust `C4`/`C8` base layer plus a `±22 RGB` odd-parity tetrahedron fine layer (`+2 b/mod`) over `kind === 3` data modules, recovered by `extractFineTile` / `scanPixelsSuperposed` via per-base-color residual centering (**2 payloads/cm²** close-range, `1.10` net b/mod; graceful base-only fallback when blurred/downscaled; verified both in Edge headless `superposition` suite and `bench_superposition.cjs` `7/8` close tiles → base+fine OK, far `blur 2.2 + noise 14 + 0.5×` → base only OK).
- **`spiralradar.js` (Spiral Radar 360° & 3D Cylinder Unwarp — Automatic Pass 5):** uses the Golden Spiral's 0–360° contours for structure-tensor motion-blur direction estimation (`1–13°` synthetic error in Edge/Node tests; blur length estimate `±2–3 px` is inherently approximate on arbitrary single frames) and analytical `sin(k)/k` cylinder unwarping (`fitCylinderFromAspect` + `cylinderUnwarp`), wired automatically as **Pass 5 inside `scanPixels()`** with zero overhead on flat captures (`cylFitRmod: 129` vs true `130`, `radarCylOk: true` in Edge; `bench_radar.cjs`: `R = 110..258 mod`, `0/5/6 → 12/12` tiles rescued).
- **`qstream.js` (Rateless Fountain + Optical Vernier — Net Win):** `GF(256)` random-linear fountain frames + `64`-step rotating Solar Gold vernier (`FountainCollector`, `buildFountainGrid`, `readVernier`), recovering from arbitrary non-systematic frame subsets after `k + 2` distinct good frames (`bench_fountain.cjs` `30 KB`, `k=64`: `66` random non-systematic frames OK, `30%` loss OK; Edge suite `k=39 → 41` OK, `vernierRead: 2 === 2`).
- **`lattice.js` & Zero-Swatch (`raster.js` / `vision.js`):** checkerboard set-partitioned **`D6`** on `C8` pairs ($d^2_{\min} = 8$, `+3.0 dB` asymptotic / `+2.2 dB` theoretical net; `bench_lattice.cjs` measures **`~+1.3 dB` real coding gain** at `BER 1e-3..1e-5` before LDPC, `32/32` soft demap OK on Edge), plus optional **Zero-Swatch** tiles (`buildOpticalGridV5` / `decodeTileV5`, `1976` data mods/tile `+1.65%` calibrated from `136` pilots + `4` anchors; Edge `C2/C4/C8` clean round-trips OK). **Honest trade-off:** on clean captures Zero-Swatch equals standard swatch tiles up to `σ = 50` noise, while under heavy blur (`3.0 px`) `2×2` swatch averaging clearly outperforms single pilots (`12/12` vs `4–9/12` tiles in `bench_zeroswatch.cjs`), so `2×2` swatches stay the default.
- **`logpolar.js`, `burst.js`, `grand.js`, `ising.js`, `bicm.js`, `physics.js`:** frameless Log-Polar Golden-Spiral lock (`spiralFallbackQuads`, locking sharp boards even with `~3` outer modules cropped on all 4 sides), multi-frame Fourier-Mellin Burst SR (`scanPixelsBurst` / `scanFilesBurst`, decoding `C8` at `1.8 px/mod` in Edge and `1.6 px/mod` in Node), `ORBGRAND` Polar soft fallback (`orbgrandPolar`, `budget 4000–6000`), and opt-in `{ extreme: true }` decoders (**2D Potts/SB `isingDecodeTile`**, **joint CMYK `bicmIdDecode`**, **Yule–Nielsen dot-gain `unmixTilePhysical`** — zero slowdown on fast path; honest Linux note: `Ising/Potts` matches `wiener+Turbo` on pure Gaussian blur up to `σ = 0.70 mod` and does not surpass it at `≥ 0.80 mod`, while frameless Log-Polar and Burst SR deliver clear net wins).

> **Verification Matrix Honest Scope:**
> - **Executed here on Windows (after final code edit):** Gradle `:android:testDebugUnitTest :android:assembleRelease` (**`BUILD SUCCESSFUL`**, `41` tasks) + headless Microsoft Edge across `check` (`37/37`), `dual` (`7/7`), `benchmark` (`13/13`), `vectors` (`9/9`), `soak16` (`16 MiB` RGB16), `extra` (`36/36`), decoder extensions, integrated module checks (`rANS`, `Superposition`, `Radar 3D`, `Zero-Swatch`, `D6`, `Fountain+Vernier`), and real DOM boot of [Qlyph-Lab.html](dist/Qlyph-Lab.html).
> - **Inherited Node 20 / Linux synthetic suites:** [maxlab/RESULTS.txt](maxlab/RESULTS.txt) (without JPEG / PIL / `zbarimg` in that Linux environment), `60,000`-frame `fer.py`, `64 MiB` `soak_node.cjs`, and baseline `versus.py` (`18/21` vs ZBar). All synthetic suites simulate degradations rather than photographing physical 203/300 dpi thermal/CMYK prints.

---

## Run & Verify

```sh
python web/build.py                   # Builds offline Qlyph studio (dist/Qlyph.html)
python web/lab.py                     # Builds interactive Qlyph Lab (dist/Qlyph-Lab.html)
python web/check.py --full            # 37 end-to-end synthetic tests (Strip/rANS, Nano, 8-12 px/mod, Mirror/Selfie D4, Auth varint/flags/unknown-key, 30% burst S14/S15, Dense)
python web/check_dual.py --full --ui  # 7 High-Contrast Dual + Studio UI tests
python web/benchmark.py               # 13-case synthetic benchmark
python web/fer.py --full              # AWGN QC-LDPC FER Monte Carlo (README §3 table)
python web/soak.py --mib 16           # Dense PNG soak, headless browser path (≤24 MiB)
node web/soak_node.cjs 64             # Dense PNG soak, real-time Node (64 MiB verified byte-for-byte)
python web/vectors.py                 # 9 deterministic conformance vectors → dist/vectors/ (round-trip verified)
python web/versus.py                  # head-to-head vs QR decoded by zbarimg (§5b; needs zbar-tools, PIL, numpy, qrcode)
bash maxlab/run_all.sh                # Node synthetic suite for rANS/Superposition/Radar/D6/Zero-Swatch/Fountain → maxlab/RESULTS.txt
```

A `60,000`-frame run already bounds rate-`5/6` FER at **`< 1.50×10⁻⁴`** (`4.2–5.2 dB`, `0` failures, `0` undetected).
To resolve the floor *below* `1e-4`, run `python web/fer.py --rate 3 --snr 4.2,4.7,5.2 --frames 1000000`
overnight on a fast machine (≥`1e6` frames are needed; not suitable for CI).

`web/vectors.py` writes `dist/vectors/` (git-ignored): one PNG per vector plus `manifest.json`
(SHA-256, dimensions, color mode, LDPC rate, expected payload) and `.expected.bin` sidecars.
Each vector is decoded back and asserted equal to `expected` before writing (`verified: true`),
so third-party decoders can use them as interoperability / format-spec conformance fixtures.

## License

Licensed under [Apache-2.0](LICENSE). Keep [NOTICE](NOTICE) and license notices with redistributions.
