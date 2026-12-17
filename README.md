<div align="center">

<img src="docs/qlyph-hero.svg" alt="Qlyph — Unified Optical Code" width="880"/>

<p>
  <a href="#why-qlyph">Architecture</a> &nbsp;&middot;&nbsp;
  <a href="#1-normalized-density-comparison-mod%C2%B2--byte">Benchmarks</a> &nbsp;&middot;&nbsp;
  <a href="#3-soft-decision-fec-burst-resilience--error-floor">FEC &amp; Error Floor</a> &nbsp;&middot;&nbsp;
  <a href="#4-native-cryptographic-authentication-qlyph-auth">Security</a> &nbsp;&middot;&nbsp;
  <a href="FORMAT.md">Format Spec</a> &nbsp;&middot;&nbsp;
  <a href="#run--verify">Run &amp; Verify</a>
</p>

</div>

---

**Qlyph** is an open, self-adapting optical code architecture unifying compact retail barcodes (`STRIP`), short structured tags (`NANO`), multi-kilobyte resilient boards (`MACRO`), rateless optical streaming (`Qlyph Stream`), dual-layer superposition, and lossless high-density archival PNG containers (`Dense` / `Dual`).

Every component runs **100% locally offline** across two browser tools — [Qlyph Studio](dist/Qlyph.html) and [Qlyph Lab](dist/Qlyph-Lab.html) (generated in `dist/` via `web/build.py` and `web/lab.py`) — alongside an offline Android library (`it.noire342.qlyph`).

---

## Why Qlyph

Most 2D matrix designs bolt aesthetics onto data bits or stop at hard-decision Reed–Solomon. Qlyph treats **geometry, channel estimation, entropy coding, and soft-decision FEC** as a single mathematical pipeline:

| Pillar | Engineering Mechanism | Practical Payoff |
| :--- | :--- | :--- |
| **Golden-Spiral Pilots (`0%` extra overhead)** | The `136` channel-estimation pilots per `46×46` tile trace a logarithmic spiral $r = r_0\varphi^{2\theta/\pi}$ and nested dividers in `#F8FAFE` / `#080C16`. | Sub-pixel homography snapping, $D_4$ verification, outward bit ordering, frameless Log-Polar acquisition, 360° motion-blur estimation, and `sin(k)/k` cylinder unwarping from pixels already spent on pilots. |
| **CMYK Tetrahedron `C4` (`+3.0 dB`)** | Maps `2 bits/mod` strictly to the 4 native printing inks `[K, M, Y, C]` (`[0, 5, 6, 3]`) forming the maximal equilateral tetrahedron inside RGB ($d^2_{\min}=8$ vs $4$). | `+3.0 dB` Euclidean separation using pure CMYK inks while keeping Pure White `#F8FAFE` exclusive to the spiral alignment skeleton. |
| **Modern Soft FEC + `rANS` (`0x04`)** | Short payloads use shared-model `rANS` $\to$ CRC-16 Polar `CA-SCL` (`L = 1→8`) + `ORBGRAND`. Larger boards use `QC-LDPC` (`N = 1944`, girth $\ge 6$) + outer `GF(256)` Cauchy MDS (`G = 48`). | Shrinks short URLs/JSON (`70→21 B`, `38→14 B`) into **`17×17` / `27×11`**, survives multi-frame blur via Log-Sum-Exp LLRs and weighted multi-shot fusion (`Burst SR` down to `1.8 px/mod`). |
| **Chiral $D_4$ Frame & Native Auth** | Asymmetric corner geometry (TL Gold L-bracket, TR Obsidian wing, BR pip, BL 90°) + clockwise `RM(16,5)` (`0x0b24`) or `Golay(24,12)` + `Qlyph-AUTH`. | Distinguishes all 8 symmetries (rotations + mirror/selfie glass captures), survives a torn corner via 5-gon edge intersection, and prevents URL forging via WebCrypto `ECDSA P-256` / `HMAC-SHA256`. |

```mermaid
flowchart LR
  IN["Input Payload<br/>(EAN-13 / URL / JSON / Binary)"] --> PACK{"Short or<br/>Multi-KiB?"}
  PACK -->|"≤ 234 B"| COMP["Shared rANS 0x04 /<br/>3.32 b/digit / Prefixes<br/>+ Optional ECDSA 0xE2"]
  COMP --> POLAR["Polar CA-SCL L=1..8<br/>(K/N = 5/8) + RM(16,5)"]
  POLAR --> NANO["STRIP 27×11..47×11<br/>NANO 17×17..37×37"]

  PACK -->|"> 234 B .. ~120 KiB"| COMP2["Brotli / Nested FEC<br/>+ Optional ECDSA 0xE2"]
  COMP2 --> LDPC["QC-LDPC N=1944 +<br/>Cauchy MDS (G=48)<br/>2D Coprime Interleave"]
  LDPC --> MACRO["MACRO 60×60..750×612<br/>(+ Optional Superposition /<br/>Stream Vernier / D6)"]

  PACK -->|"Archive ≤ 500 MiB"| DENSE["Dense PNG 12 / 40 b/px<br/>(Digital Container Only)"]
```

---

## 1. Normalized Density Comparison (`mod² / byte`)

Comparing footprint areas without normalizing for payload length, error correction level, and quiet zone rules is misleading. Below are **exact normalized `mod² / byte`** numbers (interior active grid vs total footprint) alongside real trade-offs:

| Symbol | Active Grid | Quiet Zone Rule | Total Area (`mod²`) | Payload (`B`) | **Normalized `mod² / B` (active / total)** | Honest Engineering Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **DataMatrix ECC200 `12×12`** | `12×12` (`144`) | `1` mod outside (`14×14`) | `196` | `5` *(+7 ECC)* | **`28.8` / `39.2`** | Hard-decision RS; very compact pure-B&W footprint for tiny IDs. |
| **DataMatrix ECC200 `16×16`** | `16×16` (`256`) | `1` mod outside (`18×18`) | `324` | `12` *(+12 ECC)* | **`21.3` / `27.0`** | **Beats `Qlyph NANO-1 B&W` in pure B&W `mod²/B`** (no color swatches or soft pilots). |
| **QR Code V1-L** *(7% ECC)* | `21×21` (`441`) | `4` mod outside (`29×29`) | `841` | `19` *(byte)* | **`23.2` / `44.3`** | Hard-decision RS with low 7% redundancy. |
| **QR Code V1-H** *(30% ECC)* | `21×21` (`441`) | `4` mod outside (`29×29`) | `841` | `9` *(byte)* | **`49.0` / `93.4`** | Comparable ECC tier to `NANO-1`: **`NANO-1 B&W` is `1.64×` denser active-vs-active (`30.0` vs `49.0`)** and `2.59×` total *(uses `0.76`-mod outer QZ vs QR `4`-mod)*. |
| **`Qlyph NANO-1` B&W** | `15.5×15.5` (`240`) | `~0.76` mod built-in (`17×17`) | `289` | `8` *(Polar `5/8`)* | **`30.0` / `36.1`** | Carries 8 calibration swatches, chiral frame, and Fibonacci spiral pilots (`0%` payload cost). |
| **`Qlyph NANO-1` C4** *(2 b/m)* | `15.5×15.5` (`240`) | `~0.76` mod built-in (`17×17`) | `289` | `18` | **`13.3` / `16.1`** | CMYK `[K,M,Y,C]` tetrahedron + `rANS 0x04` fits full URLs/JSON (`33–38 B → 14–17 B`) in `17×17`. |
| **QR Code V40-L** *(7% ECC)* | `177×177` (`31,329`) | `4` mod outside (`185×185`) | `34,225` | `2,953` | **`10.6` / `11.6`** | Hard-decision B&W baseline (`0.754` net bits/mod active). |
| **JAB Code C8** *(ISO/IEC 23634)* | `~3 b/m` raw | `0–2` mod | varies | `~1.35–1.75` net b/m | **`4.6–5.9` total** | Multi-color LDPC reference (ISO/IEC 23634 rates `0.45–0.65`). Qlyph's net density gain at equal 8-color depth is **~20–35%** (not `20×`!), driven by `8.13%` tile overhead, Wiener/Turbo ISI, and Cauchy MDS. |
| **`Qlyph MACRO` C8** *(Rates `2/3..5/6`)* | `60×60` .. `750×612` | `1.0` outer + `1.6` moat | `3,600` .. `459,000` | `1.14–1.95` net b/m | **`4.1–7.0` total** | `QC-LDPC` + `G=48` Cauchy MDS (`≥ 2×1` boards; `1×1` is LDPC-only) + `136` spiral pilots + `32` swatches. |

> [!NOTE]
> **Thermal Printing & Quiet-Zone Guidance:** `NANO` and `STRIP` keep interior data modules on a strict integer grid while the outer rail (`~0.76` mod QZ, `0.52` mod moat) quantizes to printer dots at low DPI (`203 dpi`, `2–3 dots/mod`). `scale ≥ 4 px/mod` is recommended, and leaving `2–4` modules of external white margin on cluttered packaging remains good physical practice.

---

## 2. Aspect Ratio, `px/mod`, and Realistic Smartphone Limits

- **Linear Resolution Gain (what governs decodability):**
  - Exact Fibonacci tile grids in `MACRO_GRIDS[0..15]` are **`1×1, 2×1, 3×2, 5×3, 8×5, 13×8`**, bridged smoothly by `4×2, 4×3, 6×4, 7×4, 9×6, 10×6, 11×7, 14×9, 16×10, 16×13`.
  - Relative to a `1:1` square board with equal module count, a `φ = 1.618` rectangular grid improves **linear resolution** by **`+4.8%`** on a **4:3** phone camera sensor (`+9.9%` pixel area) and **`+27.2%`** on a **16:9** sensor/crop (`+61.8%` area). On the top `16×13` (`750×612`, aspect `1.225`) board, linear gain is **`+10.7%`** on both 4:3 and 16:9.
- **Physical Pixel Pitch (`px/mod`):**
  - `C8` requires **`≥ 4–5 px/mod`** under JPEG `4:2:0` (`2×2` chroma subsampling). On a **12 MP (`4000×3000`)** phone capturing a symbol at `70%` frame width (`2800 px`), handheld `C8` peaks around **`~400–550` modules wide** (`~16–40 KiB` incompressible). Larger boards (`612×382` @ `5.2 px/mod`, `750×612` @ `4.8 px/mod`) require full-frame framing, 24–48 MP sensors, or flatbed scanners.
- **Numeric Mode:** Base-10 `BigInt` encoding achieves `3.322 bits/digit` (essentially identical to QR alphanumeric/numeric packing at `3.33 bits/digit`; 13 digits fit in `7 B`, or `6 B` if omitting GS1's 13th check digit).

---

## 3. Soft-Decision FEC, Burst Resilience & Error Floor

`ldpc.js` implements **IEEE 802.11n/ac (Wi-Fi)-class QC-LDPC (`N = 1944, Z = 81, nb = 24`, dual-diagonal, girth $\ge 6$, `0` 4-cycles verified across all 4 rates)** with zero-allocation pre-allocated buffers and Layered Normalized Min-Sum BP (`maxIter = 32`).

- **Coprime 2D Golden-Stride Burst Dispersion:** Real captures suffer correlated bursts (glare bands, torn corners, motion blur, coffee stains) rather than i.i.d. AWGN bit errors — therefore Qlyph never claims extrapolated `10^-16` i.i.d. board failure probabilities. Instead, every multi-tile board maps tile `(tx, ty)` deterministically via the **2D coprime Kronecker bijection** `slot = ((ty*cols + tx) * stride) mod (cols*rows)` (`stride ≈ N/φ`, $\gcd(\text{stride}, N) = 1$, e.g. `129` on `16×13 = 208`) with round-robin Cauchy striping (`stripe = slot % stripes(k)`, `G = 48`). This guarantees deterministic recovery of **30% contiguous horizontal bands (`S14`)** and **30% circular occlusions (`S15`)** up to the `+60%` (`37.5%`) MDS budget.
- **Latency & Browser Context:** Single-thread V8 BP runs at `~0.35–0.43 ms/block` at photo SNR (`~140–270 ms` pure BP across `390–567` codewords on `16×13 C8` desktop, `~400–800 ms` single-thread mid-range mobile). Spawning Web Workers from `file://` uses Blob URLs (Chromium/Edge supported; restricted in some browsers), and WebCrypto `crypto.subtle` requires a Secure Context (`https://`, `localhost`, or Chromium/Firefox `file://`).

<details>
<summary><b>AWGN QC-LDPC Monte Carlo Table (13,281 + 60,000 frames, 0 undetected errors)</b></summary>

Measured across 14 SNR points (`13,281` total baseline frames, plus `60,000` dedicated rate-`5/6` frames at `4.2 / 4.7 / 5.2 dB` yielding `0` failures and **95% Rule-of-3 upper bound `FER < 1.50×10⁻⁴`**):

| Rate | Binary Shannon Limit | $E_b/N_0$ (dB) | Measured Failures / Frames | Point FER & **95% Upper Bound** | Avg Iters | Pure JS BP / Block (V8) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `1/2` | `0.19 dB` | `1.5` / `2.0` / `2.5` | `35/581` · `0/800` · `0/800` | `6.02×10⁻²` · `< 3.75×10⁻³` · `< 3.75×10⁻³` | `10.9 → 4.4` | `2.05 → 0.82 ms` |
| `2/3` | `1.06 dB` | `2.2` / `2.7` / `3.2` | `14/800` · `0/800` · `0/800` | `1.75×10⁻²` · `< 3.75×10⁻³` · `< 3.75×10⁻³` | `7.4 → 3.1` | `1.56 → 0.75 ms` |
| `3/4` | `1.63 dB` | `2.8` / `3.3` / `3.8` | `8/800` · `0/800` · `0/800` | `1.00×10⁻²` · `< 3.75×10⁻³` · `< 3.75×10⁻³` | `5.4 → 2.4` | `1.12 → 0.58 ms` |
| `5/6` | `2.36 dB` | `3.2` / `3.7` / `4.2` / `4.7` / `5.2` | `37/300` · `3/1500` · `0/21500` · `0/21500` · `0/21500` | `1.23×10⁻¹` · `2.00×10⁻³` · **`< 1.50×10⁻⁴`** *(60k run @ 4.2–5.2 dB)* | `9.4 → 1.32` | `1.55 → 0.35 ms` |

Resolving the rate-`5/6` floor *below* `1e-4` requires $\ge 10^6$ frames (`python web/fer.py --rate 3 --snr 4.2,4.7,5.2 --frames 1000000`).

</details>

---

## 4. Native Cryptographic Authentication (`Qlyph-AUTH`)

`Qlyph-AUTH` ([nano.js](android/src/main/assets/qlyph/nano.js), [FORMAT.md](FORMAT.md#native-anti-forgery--anti-replay-envelopes-qlyph-auth)) wraps payloads using domain-separated WebCrypto signatures with **LEB128 varint lengths** (no `255 B` ceiling — signs multi-KiB `MACRO` files too) and explicit **1-byte `flags`** (`bit 0 = HAS_EXP`, `bit 1 = HAS_NONCE`):

- **`0xE2` ECDSA P-256 (`4-byte keyId`, `+75 B` header/sig):** Use for **public verification and robot/fleet commands** (compromised verifiers hold only the public key). Signs `"QLYPH-SIG-V2\0" || meta || inner`.
- **`0xE1` HMAC-SHA256 (`2-byte keyId`, `+17 B` header/MAC):** Reserve strictly for **closed single-verifier / HSM workflows**. Signs `"QLYPH-MAC-V2\0" || meta || inner`.
- **Thwarted Threats (vs Raw QR):** Stops sticker-replacement **quishing** where an attacker glues a forged/unsigned malicious URL onto a terminal — `QlyphAuth.verify()` immediately flags `untrusted_key` or `invalid` signature before opening any URI, and extracts domain + issuer identity clearly (`extractDomain`).
- **Honest Cryptographic Boundaries:**
  - *Signature $\neq$ Anti-Clone:* Copying a valid victim sticker 1:1 onto another physical product preserves a valid signature unless the signed URL includes context/serial binding checked by the verifier app or database.
  - *Expiry vs Replay:* `HAS_EXP` limits validity windows (subject to offline device `Date.now()` integrity), while stateful `HAS_NONCE` tracking (`nonce > lastSeen`) is required to prevent replay.
  - *PKI Scope:* Key distribution, trust anchors (`trustStore`), and revocation (`CRL`/`OCSP`/`DNSSEC`) live outside the optical symbol format.

---

## 5. Unified Advanced Modules & Trade-Offs

All modules live under [android/src/main/assets/qlyph/](android/src/main/assets/qlyph/) and are packaged in [LocalCodec.kt](android/src/main/java/it/noire342/qlyph/LocalCodec.kt) and [Qlyph Lab](dist/Qlyph-Lab.html):

| Module | Capability | Measured Impact & Honest Trade-Offs |
| :--- | :--- | :--- |
| **`rans.js`** | Shared static micro-model `rANS` (`0x04`): 270 phrases, 527 symbols, 16 order-1 byte contexts (`4096`-norm, floor `1`). | **Net Win.** `0` transmitted dictionary bytes; `10/10` shorter than prefixes/Deflate on short URL/JSON/GS1 (`maxlab/` `4000/4000` fuzz OK; Edge drops GitHub URL & Robot JSON from `21×21`/`47×11` to **`17×17`/`27×11`**). |
| **`superposition.js`** | Hierarchical cover broadcast: base CMYK layer + `±22 RGB` fine tetrahedron layer (`+2 b/mod`) on data modules, with per-base-color residual centering. | **Net Win.** **2 payloads/cm²** (`1.10 b/m` close-range in Edge & Node `bench_superposition.cjs`), gracefully falling back to base-only when blurred/downscaled; invisible to base-only decoders. |
| **`spiralradar.js`** | 360° structure-tensor motion vector + analytical `sin(k)/k` cylinder unwarp (`Pass 5` automatic fallback inside `scanPixels()`). | **Cylinder Net Win.** Rescues severely curved cans/bottles (`R=110..258 mod`, `0/5/6 → 12/12` in Node; **`R=129` vs true `130`, `radarCylOk: true`** via `scanPixels()` directly in Edge). Motion direction is accurate (`1–13°`), whereas single-image motion length is approximate (`±2–3 px`). |
| **`qstream.js`** | Rateless `GF(256)` random-linear fountain (`FountainCollector`) + rotating 64-step gold border vernier (`readVernier`). | **Net Win.** Recovers screen$\to$camera streams after `k + 2` distinct good frames from arbitrary starting offsets (`30%` dropped frames tolerated in Node; `k=39 → 41` + `vernier=2` OK in Edge). |
| **`lattice.js` & `Zero-Swatch`** | `D6` even-parity checkerboard on `C8` pairs ($d^2_{\min}=8$, rate `5/6`) + optional `buildOpticalGridV5` (`1976` data mods/tile `+1.65%` calibrated from 136 pilots). | **Mixed / Opt-In.** `D6` delivers **`~+1.3 dB`** simulated BER coding gain at `1e-3..1e-5` (`32/32` OK in Edge). Zero-Swatch matches v4 on clean prints up to $\sigma=50$, **but loses under heavy blur (`3.0 px`: `4–9/12` vs `12/12`)** because `2×2` swatch averaging suppresses blur better — so `2×2` swatches remain the default. |
| **`logpolar.js` & `burst.js`** | Log-polar spiral lock without outer frame + multi-frame Fourier-Mellin sub-pixel burst SR (`scanFilesBurst`). | **Net Wins.** Locks sharp boards with `~3` outer modules cropped on all 4 sides; decodes `C8` down to **`1.8 px/mod`** (`Edge`) / **`1.6 px/mod`** (`Node`) where single frames fail. |
| **`grand`, `ising`, `bicm`, `physics`** | `ORBGRAND` Polar fallback, 2D Potts/SB equalizer, joint CMYK `BICM-ID`, Yule–Nielsen dot-gain physical model (`{ extreme: true }`). | Gated so fast paths pay `0 ms`. On pure Gaussian blur (`Node`), `Ising` equals `wiener+Turbo` through $\sigma=0.70$ mod and does not beat it at $\sigma\ge 0.80$; real gains come cleanly from `Log-Polar` + `Burst SR`. |

---

## 6. Separate Digital Container Mode: `Dense PNG` & `Dual`

> [!WARNING]
> **Not an Optical Code:** `Dense PNG` (`dense.js`) is a **lossless digital file container / steganographic archival format**, never meant to be printed or photographed. Opening and re-saving a `48-bit RGB16` Dense PNG in an 8-bit image editor, browser screenshot, or chat app **silently strips the 13 LSBs and destroys the payload**.

- Streams chunked PNG `IDAT` blobs directly without allocating a giant full-frame preview canvas (`G = 48` Cauchy MDS per `13×5` / `18×12` pixel tiles).
- **`RGB8` (`12 payload bits/px`)** and **`RGB16` (`40 payload bits/px`:** `39` LSB bits + `1` MSB XOR parity bit leaving `8` visual carrier bits/px with a payload-dependent `±1` MSB dither step = `12.5%` full scale).
- **Verified Limits:** Edge CI runs `160 KiB` & `1 MiB` end-to-end (`check.py`) plus `16 MiB` browser soak (`21.2 MiB` PNG, `125 MiB` peak heap); desktop V8 `soak_node.cjs` verifies **`64 MiB`** byte-for-byte (`84.9 MiB` PNG, `~5.3 s` encode / `2.0 s` decode). Architecture ceiling is `500 MiB`; host RAM is the practical bound (`128 MiB` OOMs a 1 GB host).

---

## 7. Verification Matrix & Honest Scope

| Suite / Environment | Scope & Parameters | Latest Verified Result | Provenance |
| :--- | :--- | :--- | :--- |
| **Android Library (`it.noire342.qlyph`)** | `:android:testDebugUnitTest` + `:android:assembleRelease` (`CarrierTest`, `LocalCodec`, `DensePng`) | **`BUILD SUCCESSFUL`** (41 tasks) | Headless Gradle (Windows, post-edit) |
| **`web/check.py --full`** | `STRIP` (`27×11` EAN/rANS, `47×11`), `NANO` (`8–56 ppm`, Mirror/$D_4$ 0/90/180/270°, 5px blur, `0xE1`/`0xE2` auth), `MACRO` `S1–S15`, `Dense` `1 MiB` | **`37 / 37 PASS`** | Headless Edge (`check36`) |
| **`web/check_dual.py --full --ui`** | High-Contrast Dual (`94.1%` Michelson) + optical fallback + Restore UI flow | **`7 / 7 PASS`** | Headless Edge |
| **`web/benchmark.py`** | Multi-scale `2× JPEG 4:2:0`: `27×11..750×612` (`4.8–56.5 ppm`), up to `64 KiB` (`22.2× QR V40`) | **`13 / 13 PASS`** (`L=1` on all 7 NANO/STRIP) | Headless Edge |
| **`web/vectors.py`** | Deterministic PNG conformance fixtures → `dist/vectors/manifest.json` | **`9 / 9 VERIFIED`** | Headless Edge |
| **`web/soak.py` (`16 MiB`) & `extra` Stress** | `16 MiB` RGB16 streaming + `lowPpm` (6/8/12), `S11/S15` multi-seed, `σ=18/24` sensor noise, decoder extensions | **`1/1` (`125 MiB` heap) · `36/36` · `ALL TRUE`** | Headless Edge |
| **Integrated Modules & `Qlyph-Lab.html`** | `rANS`, `Superposition` (close+far), `Spiral Radar` (`scanPixels()` `R=130`), `Zero-Swatch`, `D6` (`32/32`), `Fountain+Vernier`, Lab DOM boot | **`ALL PASS` & `DECODIFICA RIUSCITA`** | Headless Edge + Chromium UI preview |
| **`web/versus.py` vs `zbarimg`** *(baseline pre-fix)* | Same canvas & synthetic degradation vs `QR-H` / `QR-M` decoded by third-party ZBar `0.23.x` | **`18/21` Parity** (ZBar run predates `noise18` fixes which then reached `18/18` in Edge) | Linux + `zbarimg` *(inherited)* |
| **`maxlab/run_all.sh` & `fer.py` / `soak_node.cjs`** | Standalone Node 20 suite ([RESULTS.txt](maxlab/RESULTS.txt)), `60k` LDPC frames, `64 MiB` Node soak | **`PASS`** *(no JPEG/PIL in Linux box)* | Linux Node 20 *(inherited)* |

> [!IMPORTANT]
> **What Still Needs Real-World Validation Before Production/Standardization:** All automated checks above use **synthetic degradations** (Gaussian/motion blur, double JPEG `4:2:0`, perspective/cylinder warps, sepia attenuation, Gaussian noise). Physical tests using **printed `203/300 dpi` thermal and CMYK labels photographed with multiple smartphones** and re-benchmarked head-to-head against `ZXing`, `zbarimg`, `libdmtx`, and `jabcode` remain the next essential step.

---

## Run & Verify

```sh
# Offline web builds
python web/build.py                   # Offline Qlyph Studio -> dist/Qlyph.html
python web/lab.py                     # Interactive Qlyph Lab -> dist/Qlyph-Lab.html

# Browser verification suites (Chromium / Microsoft Edge)
python web/check.py --full            # 37 end-to-end tests (Strip/rANS, Nano, 8-12 px/mod, D4 mirror/rot, Auth, S1-S15, Dense)
python web/check_dual.py --full --ui  # 7 High-Contrast Dual + Studio UI tests
python web/benchmark.py               # 13-case multi-scale 2x JPEG benchmark
python web/vectors.py                 # Generate & verify 9 deterministic conformance PNGs -> dist/vectors/
python web/soak.py --mib 16           # Dense PNG browser soak (<= 24 MiB)

# Node & third-party tools
node web/soak_node.cjs 64             # 64 MiB Dense PNG real-time soak
python web/fer.py --full              # AWGN QC-LDPC Monte Carlo table
python web/versus.py                  # Head-to-head vs QR decoded by zbarimg (needs zbar-tools, PIL, numpy, qrcode)
bash maxlab/run_all.sh                # Node synthetic suite -> maxlab/RESULTS.txt

# Android library
./gradlew :android:testDebugUnitTest :android:assembleRelease --no-daemon
```
