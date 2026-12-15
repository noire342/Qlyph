# Qlyph (`FRAME + Chevron` · `STRIP` · `NANO` · `MACRO` · `Dual`)

**Qlyph** is a unified, artwork-free, self-adapting optical & digital code family with a razor-thin **Frame + Corner Chevron (`⌜ ⌝ ⌞ ⌟`)** geometry (zero QR corner bullseyes, zero interior diamond/circle targets) and **invisible `2×2` photogrammetric checkerboard saddle crossings** (`■□ / □■`).

A single offline engine ([Qlyph.html](dist/Qlyph.html), **1.60 MiB**) seamlessly adapts from a **13-digit retail code (`27×11` slim ribbon or `17×17` square B&W)** up to **~100–125 KiB compressed optical payloads** (~250–450 KiB uncompressed for compressible formats) and **up to 500 MiB** via a lossless digital PNG container.

---

## Clear Optical vs. Digital Boundaries & Honest Benchmarks

| Paradigm | Target Use | Grid (`Gw × Gh`, incl. quiet zone) | Raw / Compressed Capacity | Per-Area Efficiency & Honest Comparison |
| --- | --- | --- | --- | --- |
| **`Qlyph STRIP`** *(B&W / C4 / C8)* | Shelves, cables, vials, modern 2D camera POS *(not legacy 1D laser POS)* | **`27×11`** / **`47×11`** *(297 / 517 mod)* | `8–24 B` / `18–54 B` *(16 digits in 8 B @ 3.32 b/digit)* | **~11× smaller area** than truncated EAN-13 (`95×35`) and **~22× smaller** than nominal-height EAN-13 (`~22.85 mm`), with full soft-decision Polar FEC (EAN-13 has none). |
| **`Qlyph NANO`** *(B&W / C4 / C8)* | Retail, GS1 Digital Link, URLs, Wi-Fi, Robot/AI JSON, vCards, tiny files | **`17×17`**, **`21×21`**, **`29×29`**, **`37×37`** | `8–234 B` *(EAN-13/GTIN-14 in `17×17` B&W)* | `17×17` total (active frame `15×15`) is smaller than QR V1 both without quiet zone (`21×21`) and with QR's mandatory 4-mod quiet zone (`29×29`, 841 mod = **2.9× smaller footprint**). `21×21` C4 holds 38 B (full URL/JSON) with CA-SCL List-8 Polar FEC. |
| **`Qlyph MACRO`** *(B&W / C4 / C8)* | Large offline documents, protobufs, keys, multi-KiB payloads | **`64×64`** (`1×1`) → **`616×616`** (`13×13`) → **`754×754`** (`16×16`) | Up to **~100–125 KiB compressed** optical *(~64 KiB incompressible verified 2× JPEG)* | **Per-area:** `1.38–1.65` effective bits/module in `C8` vs `0.754` b/m of QR V40-L (**~1.8×–2.2× denser per unit area**, matching the 3-bit RGB channel gain minus FEC/pilots). **Single-symbol total:** up to **22×–40× QR V40** because soft-decision QC-LDPC + local unmixing + Turbo ISI keeps `616×616` readable from double JPEG 4:2:0 captures where QR caps at `177×177`. |
| **`Qlyph Dense` / `Dual`** *(Digital PNG)* | Archival backups up to **500 MiB** *(digital file container, not optical!)* | Standard **24-bit RGB8** or **48-bit RGB16** PNG | **Up to 500 MiB** lossless *(+ optional 16–48 KiB optical Dual layer)* | Embeds **12 payload bits/pixel** (in standard 24-bit RGB8 PNG) or **40 payload bits/pixel** (in standard 48-bit RGB16 PNG) with Cauchy erasure blocks. **Dual RGB8** places the optical layer in the 4 MSBs (`0..15` dark vs `240..255` bright → **94.1% Michelson contrast**, Δ ≈ 240/255). |

---

## Key Technical Innovations

1. **Razor-Thin `FRAME + Chevron` Geometry + `2×2` Photogrammetric Saddle Crossings:**
   - **Zero QR bullseyes or interior crystals.** Every Qlyph uses a topologically isolated continuous obsidian frame (`0.68`-mod on Nano/Strip, `1.8`-mod on Macro) with subtle corner chevrons (`⌜ ⌝ ⌞ ⌟`).
   - **Dual-Topology Vision (`vision.js`):** detects both the dark frame loop (light backgrounds) and the bright inner isolation moat (dark tabletops / torn corners) via `O(W·H)` adaptive integral thresholding, convex hull simplification, blur-invariant dark-valley centerline fitting, and **5-gon straight-edge intersection** to reconstruct a torn/cropped 4th corner in true 3D perspective.
   - **Invisible `2×2` Saddle Crossings (`■□ / □■`):** replaces giant `6×6` anchor bullseyes on Macro tiles (`4` modules/tile instead of `36` = **-89% anchor overhead**), freeing 32 extra modules/tile for **136 `1×1` Golden-Angle Fibonacci Phyllotaxis Pilots** (`136 / 2116 = 6.4%` pilot overhead; total intra-tile overhead `4 + 32 + 136 = 172 / 2116 = 8.1%`).
2. **Dual-Regime Capacity-Approaching Soft-Decision FEC:**
   - **Short blocklengths (`Qlyph STRIP` & `NANO`, `N = 128..2048`):** custom **CRC-16-Aided Successive Cancellation List (`CA-SCL`, `L = 8`) Polar codes** (`polar.js`, using 3GPP-style reliability ordering up to `N = 1024` and a custom Polarization-Weight extension for `N = 2048`) + balanced **Walsh–Hadamard `RM(16,5)`** (`d_min = 8`, exact 8-black/8-white codewords) format metadata.
   - **Medium/large tiles (`Qlyph MACRO`, `N = 1944`):** dual-diagonal **QC-LDPC (`Z = 81, nb = 24`, girth ≥ 6, rates `1/2, 2/3, 3/4, 5/6`)** decoded with Layered Normalized Min-Sum BP + outer **Systematic Cauchy Erasure (`GF(256)`)** + 4-side soft-combined **Extended Binary Golay(24,12)** format strips.
3. **Shannon-Optimal Numeric & Semantic Micro-Packer (`nano.js`):**
   - Pure numeric strings (EAN-13, GTIN-14, serials) use exact `BigInt` base-10 binary packing (**3.322 bits/digit** — beating both 4-bit BCD and QR's 10-bit/3-digit mode: 13 digits fit in 44 bits = 6 B + 1 B header = **7 bytes**).
   - 1-byte prefix dictionary for GS1 Digital Link (`https://id.gs1.org/01/`), Robot/AI JSON (`{"t":"`), URLs, Wi-Fi, UUID, plus automatic raw-Deflate fallback.
4. **Unified RGB Cube Constellations (`[3,3,1]` / `[3,2,2]` / `[3,1,3]`):**
   - `C8` (8 RGB corners, cyclic Green-balanced rotation across 3 codewords), `C4` (maximal-distance even-parity RGB tetrahedron `{K, C, M, Y}` with `R⊕G⊕B = 0` and exact Log-Sum-Exp MAP demapping), and `C2` (pure B&W for thermal printers & severe defocus).
5. **Local Unmixing + 2D-Gradient Semi-Blind Wiener + Turbo ISI + Coherent Soft-LLR Fusion:**
   - Per-tile IRLS `3×4` affine color/lighting unmixing on 8 calibration swatches, 2D spatial+chromatic+illumination-gradient `(∂I/∂u, ∂I/∂v)` Wiener MMSE trained on the 136 blue-noise Fibonacci pilots (attenuates periodic moiré aliasing), **Turbo Soft-ISI Cancellation (MMSE-PIC ↔ QC-LDPC)**, and **Coherent Multi-Shot Soft-LLR Combining (MRC)** on Nano/Strip (up to +3 dB SNR gain per independent noisy shot).

---

## Verified Test Matrix (Headless Microsoft Edge)

- **`web/check.py --full` (26 / 26 PASS):**
  - `STRIP` `27×11` B&W & `47×11` C4+shadow; `NANO` `17×17..37×37` incl. `5.0 px` blur @ `960 px` (`~0.09×` module pitch on `17×17`, `~0.44×` pitch on `110×110` Macro), `40°+38°` tilt at `42%` frame, `20%` cropped corner + flash glare (5-gon reconstruction), **Coherent Soft-LLR Multi-Shot Fusion**.
  - `MACRO` lossless (`C4/C8/C2`), S1–S10 double-JPEG 4:2:0 photo-of-photo torture, **S11** aged/yellowed 38%-contrast sepia + coffee ring stain + 18% torn corner, **S12** multi-photo tile fusion, and Dense PNG `160 KiB` & `1 MiB`.
- **`web/check_dual.py --full --ui` (7 / 7 PASS):** 16 KiB & 48 KiB High-Contrast Dual (PNG lossless + 2× JPEG photo reads + full Studio UI flow).
- **`web/benchmark.py` (13 / 13 PASS):** measured end-to-end 2× JPEG 4:2:0 photo-of-photo recoveries from `27×11` B&W EAN-13 up to `616×616` 64 KiB incompressible random (`196/196` saddle anchors).

## Run & Verify

```sh
python web/build.py                   # Builds portable offline studio (~1.60 MiB)
python web/check.py --full            # 26 end-to-end tests (Strip, Nano, Soft-LLR, Macro torture, aged/torn, dense)
python web/check_dual.py --full --ui  # High-Contrast Dual + Studio UI flow
python web/benchmark.py               # 13-case Universal Benchmark (27x11 .. 616x616)
node --test web/essentials.test.cjs
```

## Android Library

```kotlin
val isOptical = BeyondCode.encode(context, bytes, output)
val restored = BeyondCode.decode(context, input)
check(bytes.contentEquals(restored))
```

Build with `./gradlew :android:testDebugUnitTest :android:assembleRelease`. See [FORMAT.md](FORMAT.md) for the complete binary and optical specification.

## License

Licensed under [Apache-2.0](LICENSE). Keep [NOTICE](NOTICE) and license notices with redistributions.
