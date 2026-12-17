<div align="center">

<img src="docs/qlyph-hero.svg" alt="Qlyph — Unified Optical Code" width="880"/>

<p>
  <a href="#abstract">Abstract</a> &nbsp;&middot;&nbsp;
  <a href="#1-introduction--normalized-density-comparison">I. Density Analysis</a> &nbsp;&middot;&nbsp;
  <a href="#2-symbol-geometry-chiral--symmetry--pilot-infrastructure">II. Geometry &amp; Pilots</a> &nbsp;&middot;&nbsp;
  <a href="#3-constellation-physics-cmyk-tetrahedron--d6-lattice-coding">III. Modulation Physics</a> &nbsp;&middot;&nbsp;
  <a href="#4-entropy-compression-0x04--dual-regime-soft-decision-fec">IV. Entropy &amp; FEC</a> &nbsp;&middot;&nbsp;
  <a href="#5-five-pass-adaptive-optical-acquisition--decoding">V. 5-Pass Decoder</a> &nbsp;&middot;&nbsp;
  <a href="#6-cryptographic-authentication-qlyph-auth-threat-model">VI. Security</a> &nbsp;&middot;&nbsp;
  <a href="#7-digital-archival-container-dense-png--dual">VII. Dense PNG</a> &nbsp;&middot;&nbsp;
  <a href="#8-verification-matrix-honest-limits--adoption-roadmap">VIII. Evaluation</a>
</p>

</div>

---

## Abstract

We present **Qlyph**, an open, self-adapting optical matrix system engineered for short structured identifiers (`27×11` linear strips, `17×17..37×37` square glyphs), high-capacity multi-tile boards (`60×60..750×612`), hierarchical dual-layer broadcast (`Superposition`), rateless screen-to-camera streaming (`Qlyph Stream`), and high-density archival PNG containers (`Dense` / `Dual`). Rather than treating detection, perspective rectification, channel estimation, entropy coding, and error correction as loosely coupled layers wrapped around hard-decision Reed–Solomon decoding, Qlyph unifies them into one deterministic offline stack (**[Qlyph Studio](dist/Qlyph.html)**, **[Qlyph Lab](dist/Qlyph-Lab.html)**, and Android library **`it.noire342.qlyph`**).

Across normalized comparisons against ISO/IEC benchmarks, Qlyph combines five measurable mechanisms: *(i)* a chiral $D_4$ corner frame paired with `RM(16,5)` / `Golay(24,12)` metadata that disambiguates mirror/selfie captures and survives corner tearing; *(ii)* `0%`-overhead channel-estimation pilots arranged along a logarithmic trajectory $r = r_0 \varphi^{2\theta/\pi}$ that simultaneously provide sub-pixel homography anchoring, radial bit ordering, frameless Log-Polar acquisition, 360° directional blur analysis, and cylindrical aspect unwarping; *(iii)* pure-ink CMYK regular-tetrahedron modulation (`+3.01 dB` squared minimum distance gain over cubic edges while reserving white exclusively for alignment geometry); *(iv)* shared-corpus `rANS` entropy coding (`tag 0x04`) for short URLs/JSON (`70 → 21 B`, `38 → 14 B`); and *(v)* dual-regime soft-decision FEC (`Polar CA-SCL + ORBGRAND` at $N \in [128, 2048]$, and `QC-LDPC N=1944` + `GF(256)` Cauchy MDS interleaved via a coprime 2D Kronecker bijection against `30%` spatially correlated bursts). We report all verified gains alongside explicit trade-offs—including cases where DataMatrix outperforms pure B&amp;W `NANO-1`, where standard `2×2` calibration swatches outperform swatch-free calibration under heavy blur, and the gap between synthetic emulation and physical `203/300 dpi` camera trials.

> [!NOTE]
> **Normative Wire Specification & Offline Artifacts:** Exact bit-level frame layouts, Golay/RM generators, binary escape rules, and conformance fixtures are pinned in **[FORMAT.md](FORMAT.md)**. Single-file offline web builds (`dist/Qlyph.html` ~`1.83 MiB` and `dist/Qlyph-Lab.html` ~`409 KiB`) execute locally without external network requests.

```mermaid
flowchart LR
  IN["Input Payload<br/>(EAN-13 / GS1 / URL / JSON / Arbitrary Binary)"] --> PACK{"Envelope<br/>Dispatcher"}
  PACK -->|"≤ 234 B"| ENC1["Shared rANS 0x04 /<br/>3.322 b/digit BigInt / Prefix<br/>+ Optional ECDSA 0xE2 / HMAC 0xE1"]
  ENC1 --> FEC1["CRC-16 + Polar CA-SCL L=1..8<br/>(K/N = 5/8) + RM(16,5) 0x0b24"]
  FEC1 --> NANO["STRIP 27×11 · 47×11<br/>NANO 17×17..37×37"]

  PACK -->|"> 234 B .. ~120 KiB"| ENC2["Brotli / Nested FEC<br/>+ Optional ECDSA 0xE2 / HMAC 0xE1"]
  ENC2 --> FEC2["QC-LDPC (N=1944, Z=81) +<br/>Cauchy MDS GF(256) (G=48)<br/>2D Coprime Interleave"]
  FEC2 --> MACRO["MACRO 60×60..750×612<br/>(+ Superposition / Stream / D6)"]

  PACK -->|"Digital Archival ≤ 500 MiB"| DENSE["Dense PNG (12 or 40 b/px)<br/>Streaming IDAT Container Only"]
```

---

## 1. Introduction & Normalized Density Comparison

Comparing 2D symbologies by raw pixel counts without normalizing for **information payload bytes**, **error-correction redundancy**, and **quiet-zone (QZ) boundaries** produces inflated claims. Table I evaluates Qlyph tiers against ISO/IEC symbologies under explicit active-grid and total-footprint rules.

| Symbology | Active Grid ($\text{mod}^2$) | Quiet Zone Rule | Total Area ($\text{mod}^2$) | Payload ($B$) | **Normalized $\text{mod}^2 / B$ (Active / Total)** | Engineering Trade-Offs |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **DataMatrix ECC200 `12×12`** | `12×12` (`144`) | `1` mod outside (`14×14`) | `196` | `5` *(+7 ECC)* | **`28.8` / `39.2`** | Hard-decision RS; very compact pure-B&amp;W footprint for short IDs. |
| **DataMatrix ECC200 `16×16`** | `16×16` (`256`) | `1` mod outside (`18×18`) | `324` | `12` *(+12 ECC)* | **`21.3` / `27.0`** | **Outperforms `Qlyph NANO-1 B&W`** in pure B&amp;W $\text{mod}^2/B$ (no swatches or soft pilots). |
| **QR Code V1-L** *(7% ECC)* | `21×21` (`441`) | `4` mod outside (`29×29`) | `841` | `19` *(byte)* | **`23.2` / `44.3`** | Hard-decision RS at minimal 7% redundancy. |
| **QR Code V1-H** *(30% ECC)* | `21×21` (`441`) | `4` mod outside (`29×29`) | `841` | `9` *(byte)* | **`49.0` / `93.4`** | Comparable ECC tier to `NANO-1`: **`NANO-1 B&W` is `1.64×` denser active-vs-active (`30.0` vs `49.0`)** and `2.59×` total *(built-in `0.76`-mod QZ vs QR's `4`-mod)*. |
| **`Qlyph NANO-1` B&amp;W** | `15.5×15.5` (`240`) | `~0.76` mod built-in (`17×17`) | `289` | `8` *(Polar `5/8`)* | **`30.0` / `36.1`** | Carries 8 calibration swatches, chiral frame, and spiral pilots at zero payload overhead. |
| **`Qlyph NANO-1` C4** *(2 b/m)* | `15.5×15.5` (`240`) | `~0.76` mod built-in (`17×17`) | `289` | `18` | **`13.3` / `16.1`** | CMYK `[K,M,Y,C]` tetrahedron + `rANS 0x04` fits full GitHub URLs (`17 B`) &amp; JSON (`14 B`) inside `17×17`. |
| **QR Code V40-L** *(7% ECC)* | `177×177` (`31,329`) | `4` mod outside (`185×185`) | `34,225` | `2,953` | **`10.6` / `11.6`** | Hard-decision B&amp;W baseline (`0.754` net bits/mod active). |
| **JAB Code C8** *(ISO/IEC 23634)* | `~3 b/m` raw | `0–2` mod | varies | `~1.35–1.75` net b/m | **`4.6–5.9` total** | Multi-color LDPC reference (ISO rates `0.45–0.65`). Qlyph's density gain at equal 8-color depth is **~20–35%**—from lower intra-tile overhead (`8.13%`), Wiener/Turbo ISI, and Cauchy MDS—not `20×`. |
| **`Qlyph MACRO` C8** *(Rates `2/3..5/6`)* | `60×60` .. `750×612` | `1.0` outer + `1.6` moat | `3,600` .. `459,000` | `1.14–1.95` net b/m | **`4.1–7.0` total** | `QC-LDPC` + `G=48` Cauchy MDS (`≥ 2×1` boards; `1×1` is LDPC-only) + `136` spiral pilots + `32` swatches. |

### Physical Pixel Pitch (`px/mod`), Aspect Ratio &amp; Print Constraints

- **Linear Sensor Framing vs Aspect Ratio:** Exact Fibonacci tile grids in `MACRO_GRIDS[0..15]` are **`1×1, 2×1, 3×2, 5×3, 8×5, 13×8`**, interpolated by `4×2, 4×3, 6×4, 7×4, 9×6, 10×6, 11×7, 14×9, 16×10, 16×13`. Compared to a square symbol of equal module count, a rectangular $\varphi$-ratio board gains **`+4.8%` linear resolution** (`+9.9%` pixel area) on standard **4:3** phone sensors and **`+27.2%` linear resolution** (`+61.8%` area) on **16:9** sensors (`+10.7%` linear on the flagship `16×13` `750×612` grid on both 4:3 and 16:9).
- **Chroma Subsampling Ceiling:** `C8` uses the 8 RGB corners, requiring **`≥ 4–5 px/mod`** under JPEG `4:2:0` (`2×2` chroma subsampling). On a **12 MP (`4000×3000`)** phone capturing a code spanning `70%` of width (`2800 px`), practical handheld `C8` caps near **`~400–550` modules wide** (`~16–40 KiB` incompressible). Full `612×382` (`5.2 px/mod`) and `750×612` (`4.8 px/mod`) boards require full-frame framing, 24–48 MP sensors, or document scanners.
- **203 DPI Thermal Printing:** While interior data cells sit on a strictly integer-aligned grid, sub-module rails (`0.76`-mod QZ, `0.52`-mod moat in `NANO`/`STRIP`) quantize to integer printer dots at `203 dpi` (`2–3 dots/mod`); adding `2–4` modules of clear print margin on dense labels remains recommended. Numeric base-10 `BigInt` encoding achieves $\log_2(10) \approx 3.322$ bits/digit (on par with QR's `3.33` bits/digit).

---

## 2. Symbol Geometry, Chiral $D_4$ Symmetry &amp; Pilot Infrastructure

<div align="center">
<img src="docs/qlyph-geometry.svg" alt="Qlyph Geometry, Chiral D4 Frame, Tile Budget and CMYK Tetrahedron" width="880"/>
</div>

### Breaking All 8 Dihedral Symmetries ($D_4$) &amp; 5-Gon Corner Recovery

Standard QR finder patterns are mirror-invariant across reflections, and missing corners break coarse homographies. Qlyph encloses every symbol in an orthogonal pixel frame whose corners uniquely break the 4 rotations $\times$ 2 reflections of $D_4$ (verified across `orient = 0..7`):

- **TL:** Solar Gold outer L-bracket (`1.35×` arm length in color; Obsidian in B&amp;W) tucked at `[0.35..1.0]` mod (`MACRO`).
- **TR:** Medium Obsidian outer wing (`0.85×` arm).
- **BR:** Solar Gold square orientation pip.
- **BL:** Flush 90° corner.

In decoding (`vision.js`), every candidate quad runs `simplifyHullToK(hull, 4)` and `simplifyHullToK(hull, 5)`: when one corner is physically torn or occluded by glare, the decoder detects the pentagonal convex hull, drops the shortest tear segment (`lens[drop] ≤ 0.86 · maxL`), and intersects the remaining four straight rails to reconstruct the missing corner. Multi-quad deduplication (`mergeFrameQuads`) uses sub-pixel distance (`max(4, min(12, sqrt(area) * 0.008))`, capped at `12 px`) so torn inner 5-gons never suppress the true outer quad.

### Functional Spiral Pilots (`0%` Extra Capacity Cost)

Instead of carving separate concentric finder bullseyes out of the payload budget, Qlyph places its **existing `136` channel-estimation pilots per `46×46 = 2,116` tile** (`6.43%` budget) along the nested Golden-Section axes $(x_1, y_1, x_2, y_2)$ and logarithmic spiral:

$$r(\theta) = r_0 \cdot \varphi^{2\theta/\pi}, \qquad \varphi = \frac{1 + \sqrt{5}}{2} = [1; 1, 1, 1, \dots]$$

Why $\varphi$ rather than an arbitrary constant? By **Hurwitz's theorem**, $\varphi$ is the *worst-approximable* irrational by rationals ($|\varphi - p/q| \ge 1/(\sqrt{5}q^2)$), so filling remaining pilot coordinates via Vogel phyllotaxis $\theta_k = k \cdot 2\pi/\varphi^2$ yields a low-discrepancy blue-noise distribution without periodic aliasing, while the continuous logarithmic sweep covers **every tangent angle in $[0, 2\pi)$**. Crucially, the identical pilot infrastructure drives six decoder tasks at zero additional symbol overhead:

1. **`measureGoldenSpiralScore()` &amp; `snapGoldenSpiralGuides()`:** Sub-pixel snaps the spiral ridge and section dividers into the IRLS homography (`buildAnchorMesh`), paired with $2\times 2$ checkerboard saddle crossings (`4` modules/tile, `0.19%`).
2. **Spiral-Outward Bit Ordering (`dataU, dataV`):** Data modules (`1,944` in standard MACRO, `91.87%`) are indexed radially outward along $\theta/\ln r$ from the spiral center, dispersing localized edge/corner damage across LDPC variable nodes.
3. **2D Wiener MMSE &amp; Huber-IRLS Variance Estimation:** Downweights pilot residuals exceeding `1.5` (`wt = 1 / (1 + (e² - 1.5)*2)`) so specular streaks or scratches never bias noise-variance scaling $2/\sigma^2$.
4. **Log-Polar Frameless Acquisition (`logpolar.js`):** Maps $(x,y) \to (\theta, \ln r)$ where the logarithmic spiral transforms into a straight line of slope $2\ln\varphi/\pi$, locking boards with up to `~3` outer modules cropped on all 4 sides.
5. **360° Directional Blur &amp; Cylindrical Aspect Unwarping (`spiralradar.js`):** Uses the $2\times 2$ gradient structure tensor across all edge orientations to extract linear motion-blur orientation and $\text{sinc}(k) = \sin(k)/k$ aspect inversion on curved surfaces.

---

## 3. Constellation Physics: CMYK Tetrahedron, `D6` Lattice &amp; Superposition

### CMYK Regular Tetrahedron (`C4` vs Cubic Gray-2)

Operating strictly on pure native printing inks (`0`: Obsidian `K` `#080C16`, `5`: Process Magenta `M` `#EA10CC`, `6`: Process Yellow `Y` `#FFD60A`, `3`: Process Cyan `C` `#00DAF8`) maps each `2-bit` symbol $(b_0, b_1)$ into the unmixed $(\pm 1)^3$ RGB cube using even-parity vertices:

$$S_{C4} = \big\{ (+1,+1,+1),\; (-1,+1,-1),\; (-1,-1,+1),\; (+1,-1,-1) \big\}, \qquad |\det| = 2$$

Any two distinct vertices differ in **two** normalized color axes, yielding squared minimum Euclidean distance $d^2_{\min} = 8$ compared to $d^2_{\min} = 4$ along adjacent cube faces—an exact **`+3.01 dB`** asymptotic separation gain over standard 2-bit planar projections while keeping Pure White (`7`: `#F8FAFE`) completely disjoint from payload ink so spiral pilots stay visually separated.

- **Exact Log-Sum-Exp MAP Demapping (`vision.js`):** Given unmixed observations $(u_R, u_G, u_B)$ scaled by Huber pilot precision $(s_R, s_G, s_B) = 2/\sigma_c^2$, per-bit LLRs marginalize all four tetrahedron scores jointly (swapping $b_0, b_1$ parity cleanly on odd indices).
- **Exact Turbo-ISI Reflectance Closure (`turboEqualizeDecode`):** Within $S_{C4}$, every vertex satisfies the exact algebraic invariant $t_R = t_G \cdot t_B$. During soft interference cancellation (`turbo = 0..1`), reconstructed channel expectations strictly preserve $x_R = \tanh(0.45\,p_0) \cdot \tanh(0.45\,p_1) = e_G \cdot e_B$ alongside $(e_G, e_B)$.

### `D6` Checkerboard Set-Partitioning (`lattice.js`) &amp; Hierarchical Superposition (`superposition.js`)

1. **Lattice Set-Partitioning (`D6`):** Fixed physical cube corners (`RGB8`) allow no geometric shaping gain, but pairing two consecutive `C8` modules into $\mathbb{R}^6$ (`64` points, $d^2_{\min} = 4$) and restricting to the even-parity sublattice `C8_PARITY[a] === C8_PARITY[b]` selects **`32` valid pairs (`5 bits / 2 modules`, rate `5/6`)** with doubled squared minimum distance **$d^2_{\min} = 8$ (`+3.01 dB` asymptotic; `+2.2 dB` net at equal $E_b/N_0$ after $-0.79\text{ dB}$ rate cost)**. Exact 32-point ML demapping (`d4PairDemap`) achieves **`~+1.3 dB` real BER gain** at `BER 10⁻³..10⁻⁵` before outer LDPC (**Fig. 2B**).
2. **Hierarchical Superposition Broadcast:** Over `kind === 3` interior data modules of any `C4`/`C8` board (`margin ~200 RGB`), `superposeEncode` adds a zero-mean offset vector of amplitude **`FINE_DELTA_RGB = 22`** along an odd-parity tetrahedron `FINE_T = [[-1,-1,-1],[1,1,-1],[1,-1,1],[-1,1,1]]` carrying an independent inner `C4` LDPC payload (`+2 b/mod`). Because base unmixing leaves color-dependent affine/ISI bias relative to $\pm 1$, `extractFineTile` performs **per-base-color residual centering** before LLR computation, and `scanPixelsSuperposed` adds an automatic sub-pixel `findShift` search over `(-0.5..+0.5)` so `fine` decodes even when `base` locks via Log-Polar fallback (**`1.10` net b/mod** close-range = **2× payload in the same $\text{cm}^2$**, degrading gracefully to base-only at distance).

---

## 4. Entropy Compression (`0x04`) &amp; Dual-Regime Soft-Decision FEC

<div align="center">
<img src="docs/qlyph-curves.svg" alt="Qlyph QC-LDPC AWGN Waterfall Curves and D6 Lattice BER Gain" width="880"/>
</div>

### Shared Static Micro-Model `rANS` (`tag 0x04` — Zero Transmitted Table Overhead)

Universal compressors (Deflate/Brotli) struggle below `~80 B` where dictionary headers dominate. `rans.js` deterministically builds an identical **32-bit byte-renormalized rANS** table (`RANS_PROB_BITS = 12`, `RANS_TOTAL = 4096`) at load time on both encoder and decoder from an embedded `270`-phrase dictionary (`527` symbols incl. literals + `EOF`) across `16` order-1 byte-class contexts. Enforcing probability floor `1` on every cell ensures **lossless coding for any arbitrary byte/UTF-8 string**. In `maxlab/test_rans.cjs` (Node 20), `rANS` beats both prefixes and Deflate on **`10/10`** benchmarks (`4000/4000` random text + binary fuzz OK), verified identically in Edge `benchmark.py` where short GitHub URLs and Robot JSON drop into **`17×17` NANO-1** / **`27×11` STRIP**.

### Short Blocklengths (`N = 128..2048`): `RM(16,5)` + Polar `CA-SCL` + `ORBGRAND`

- **Chiral `RM(16,5)` Coset (`0x0b24`):** Encodes `5` format bits (`v5`) with Hamming distance **`≥ 6`** across all wrong rotations/mirror reflections within a tier (`corr ≤ 0.25`) and `≥ 2` cross-tier (`d_min = 8`, weights `[5..11]`).
- **CRC-Aided Polar `CA-SCL` (`K/N = 5/8 = 0.625` exact across all 6 NANO/STRIP tiers):** Exact log-domain Bhattacharyya polarization ordering up to `N = 2048`; decoder evaluates fast **`SC` (`L = 1`)** first and escalates to **`CA-SCL` (`L = 8`) + `ORBGRAND`** (`grand.js`, ordered reliability soft noise guessing up to `4,000–6,000` queries) only on unresolved pilot-MSE-ranked candidates. Multiple captures fuse coherently via **Variance-Weighted MRC Soft-LLR Combining** ($\sum_j (2/\sigma_j^2)\,y_j$).

### Multi-KiB Boards (`N = 1944`): IEEE 802.11n/ac `QC-LDPC` + `G = 48` Cauchy MDS

- **Tanner Graph Integrity:** All 4 `LDPC` rates (`1/2, 2/3, 3/4, 5/6`; `Z = 81, nb = 24`, dual-diagonal) were programmatically verified to contain **`0` four-cycles** ($\text{girth} \ge 6$). Layered Normalized Min-Sum BP runs with zero-allocation pre-allocated buffers in **`0.35–0.43 ms/block`** on desktop V8 at photo SNR (**Fig. 2A**).
- **2D Coprime Golden-Stride Interleaving vs Burst Occlusions:** Every tile `(tx, ty)` maps to logical erasure slot via:
  $$\text{slot}(tx, ty) = \big((ty \cdot \text{cols} + tx) \cdot s\big) \bmod (\text{cols}\cdot\text{rows}), \qquad \gcd(s, N) = 1, \quad s \approx \frac{N}{\varphi}$$
  with round-robin stripe assignment $\text{stripe} = \text{slot} \bmod \lceil k/48 \rceil$ (`G = 48 < 255` in `GF(256)`). Contiguous `30%` horizontal bands (`S14`, e.g. specular wrap glare or thermal head dropouts) and `30%` compact circular stains (`S15`) distribute evenly across all Cauchy groups, making recovery deterministic up to `+60%` redundancy (`37.5%` tiles destroyed; single-tile `1×1` boards rely solely on inner LDPC). **Fig. 2A** confirms `0` undetected errors across `73,281` AWGN simulated frames and `FER < 1.50×10⁻⁴` (`95%` CI, `60,000` frames at rate `5/6`, `4.2–5.2 dB`).

<details>
<summary><b>Table II · Full QC-LDPC AWGN Monte Carlo Results (13,281 + 60,000 Frames)</b></summary>

| Rate | Binary Shannon Limit | $E_b/N_0$ (dB) | Measured Failures / Frames | Point FER &amp; **95% Upper Bound (Rule of 3)** | Avg Iters | Pure JS BP / Block (V8) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `1/2` | `0.19 dB` | `1.5` / `2.0` / `2.5` | `35/581` · `0/800` · `0/800` | `6.02×10⁻²` · **`< 3.75×10⁻³`** · **`< 3.75×10⁻³`** | `10.9 → 4.4` | `2.05 → 0.82 ms` |
| `2/3` | `1.06 dB` | `2.2` / `2.7` / `3.2` | `14/800` · `0/800` · `0/800` | `1.75×10⁻²` · **`< 3.75×10⁻³`** · **`< 3.75×10⁻³`** | `7.4 → 3.1` | `1.56 → 0.75 ms` |
| `3/4` | `1.63 dB` | `2.8` / `3.3` / `3.8` | `8/800` · `0/800` · `0/800` | `1.00×10⁻²` · **`< 3.75×10⁻³`** · **`< 3.75×10⁻³`** | `5.4 → 2.4` | `1.12 → 0.58 ms` |
| `5/6` | `2.36 dB` | `3.2` / `3.7` / `4.2` / `4.7` / `5.2` | `37/300` · `3/1500` · `0/21500` · `0/21500` · `0/21500` | `1.23×10⁻¹` · `2.00×10⁻³` · **`< 1.50×10⁻⁴`** | `9.4 → 1.32` | `1.55 → 0.35 ms` |

To resolve the floor below `1e-4`, run `python web/fer.py --rate 3 --snr 4.2,4.7,5.2 --frames 1000000`.
</details>

---

## 5. Five-Pass Adaptive Optical Acquisition &amp; Decoding

Qlyph structures decoding inside `scanPixels()` (`vision.js`) as a progressive cascade so crisp captures pay zero latency penalty while degraded captures unlock progressively deeper physical/statistical models:

1. **Pass 1 — Native Luminance + Log-Polar Spiral Fallback:** Runs multi-scale integral thresholding + Otsu bright-card segmentation (`detectFrameQuads` + `findMacroBoards`), weighted 2D homography snapping, per-tile `3×4` affine color unmixing, `3×3`/`13-tap` Wiener spatial-chromatic equalization, Turbo-ISI cancellation, and shift refinement. Sharp frameless shots (`~3` outer mods cropped on all 4 sides) trigger Log-Polar `spiralFallbackQuads()` cleanly without affecting blurry passes.
2. **Pass 2 &amp; 3 — Contrast Normalization &amp; Unsharp Masking:** Activates percentile histogram stretching only for low-contrast yellowed/sepia prints (`38%` attenuation, `S11`) and edge-preserving sharpening under severe defocus (`5.0 px`).
3. **Pass 4 — Opt-In Physical / Iterative Joint Decoders (`{ extreme: true }`):** Gated on measured channel degradation (`v > 0.20`): runs **Yule–Nielsen dot-gain linearization (`n ∈ [1.0..3.0]`) + Retinex white estimation** (`physics.js`), **joint CMYK `BICM-ID`** (`bicm.js`), and **2D Potts Mean-Field / Simulated Bifurcation** (`ising.js`). *(Honest Node observation: `Ising/Potts` matches `wienerEqualize + Turbo` up to gaussian $\sigma = 0.70$ mod and does not outperform it at $\sigma \ge 0.80$ mod; `Log-Polar` and multi-frame Fourier-Mellin **`Burst SR` (`1.6–1.8 px/mod` `C8`)** provide the decisive recovery wins.)*
4. **Pass 5 — Automatic 3D Cylinder Unwarping &amp; Motion Radar (`spiralradar.js`):** Invoked automatically inside `scanPixels()` if passes 1–4 fail to complete `collector.k`. Detects cylindrical foreshortening via internal mesh aspect compression $(W_{\text{obs}}/H_{\text{obs}})/(W_{\text{flat}}/H_{\text{flat}}) = \sin(k)/k$ (`60`-step bisection + bilinear unwarping `cylinderUnwarp`) or severe-curvature frame box search—leaving motion-blur FFT Wiener deconvolution gated (`aniso > 0.30`, flat captures) so clean curved cans never trigger deconvolution ringing.

| Mode / Option | Behavior &amp; Honest Trade-Off |
| :--- | :--- |
| **Rateless `Qlyph Stream` (`qstream.js`)** | `GF(256)` deterministic random-linear fountain (`fountainCoeffs(frameIdx, k)`) + `64`-position top-rail Solar Gold vernier (`readVernier`). Reconstructs streams after **any `k + 2` distinct valid frames** (starting at any frame index, `30%` loss tolerated). |
| **Optional `Zero-Swatch` Mode (`v5`)** | Replaces `8 × (2×2) = 32` swatches with unmixing from the `136` pilots + `4` anchors, reallocating freed cells to LDPC repetition (`dataN = 1976`, `+1.65%`, gated at pilot variance `< 0.15`). Equals standard tiles on clean captures up to $\sigma=50$, **but degrades under heavy blur (`3.0 px`: `4–9/12` vs `12/12`)** because `2×2` swatch averaging provides spatial denoising — hence `2×2` swatches stay default. |

---

## 6. Cryptographic Authentication (`Qlyph-AUTH`) Threat Model

To counter **sticker-replacement phishing (*quishing*)**, `Qlyph-AUTH` embeds authenticated envelopes natively into optical tags (`nano.js`, `NANO-3` `29×29` C8 and all `MACRO` boards) using **LEB128 varints** (no `255 B` ceiling) and explicit **1-byte `flags`** (`bit 0 = HAS_EXP`, `bit 1 = HAS_NONCE`):

```text
0xE2 (ECDSA P-256 · Public): [0xE2][flags:1B][keyId:4B][exp?:4B][nonce?:4B][len:varint][sig:64B][inner]
0xE1 (HMAC-SHA256 · Closed): [0xE1][flags:1B][keyId:2B][exp?:4B][nonce?:4B][len:varint][mac8:8B][inner]
```

- **Verified Protection:** Before any URI opens, `QlyphAuth.verify()` hashes domain-separated `"QLYPH-SIG-V2\0" || meta || inner` (or `MAC-V2`) via WebCrypto `crypto.subtle`, yielding explicit trust states (`verified`, `invalid`, `untrusted_key`, `expired`) alongside `extractDomain()`. Attacker-printed stickers using forged links or unknown keys are rejected immediately even completely offline.
- **Explicit Security Boundaries (What Signatures Alone Do NOT Guarantee):**
  1. **Physical 1:1 Cloning (*Sticker Swap*):** Photocopying a genuine merchant's intact signature from Terminal A onto Terminal B leaves `ECDSA` mathematically valid; stopping physical transplantation requires binding a physical serial/location string inside the signed URL verified against the fixture or online challenge-response.
  2. **Expiry vs Replay:** `HAS_EXP` relies on verifier clock integrity (`Date.now()`) and permits replay inside the validity window; preventing replay requires stateful `HAS_NONCE` checking.
  3. **PKI Scope:** Public key distribution (`trustStore`), root CAs, and revocation (`CRL`/`OCSP`/`DNS`) remain the responsibility of the host application/OS.

---

## 7. Digital Archival Container (`Dense PNG` &amp; `Dual`)

> [!WARNING]
> **Strictly Not an Optical Code:** `Dense PNG` (`dense.js`) is a lossless digital steganographic PNG format (`MAGIC = 0x42435304`) for archiving binary files (e.g., encrypted/compressed payloads up to `500 MiB`). Opening and re-saving a `48-bit RGB16` Dense PNG in any 8-bit image editor, viewer, or messenger **silently strips the `13` least-significant bits per channel and destroys all embedded data**.

- Streams PNG `IDAT` blocks directly to `Blob` chunks without allocating a full-resolution preview `<canvas>` (using `G = 48` Cauchy MDS across `18×12` RGB8 `12 b/px` or `13×5` RGB16 `40 b/px` tiles with per-tile `CRC-32`).
- In `RGB16`, `39` bits occupy the `13` LSBs of R, G, B and `1` bit rides on the XOR parity `(x ⊕ y ⊕ z) & 1` of the 3 MSBs (introducing a payload-dependent `±1` MSB step = `12.5%` full-scale dither on the `8`-bit visual Fibonacci spiral carrier).
- **Verified Ceiling:** Automated browser CI verifies `160 KiB`, `1 MiB`, and **`16 MiB` RGB16 streaming soak** (`21.2 MiB` PNG, `125 MiB` peak heap); desktop V8 (`web/soak_node.cjs`) verifies byte-for-byte **`64 MiB` round-trips** (`84.9 MiB` PNG, `~5.3 s` encode / `2.0 s` decode). Format capacity caps at `500 MiB`; host RAM bounds practical usage (`128 MiB` OOMs a 1 GB host).

---

## 8. Verification Matrix, Honest Limits &amp; Adoption Roadmap

### Reproducible Experimental Results

| Verification Suite | Test Parameters &amp; Coverage | Latest Verified Outcome | Environment / Provenance |
| :--- | :--- | :--- | :--- |
| **Android AAR &amp; JUnit (`it.noire342.qlyph`)** | `:android:testDebugUnitTest :android:assembleRelease` (`CarrierTest`, `LocalCodec`, `DensePng`) | **`BUILD SUCCESSFUL`** (41 tasks) | Headless Gradle (JDK 17, Android SDK 37, Windows, post-edit) |
| **`web/check.py --full`** | `STRIP` (`27×11` EAN/rANS, `47×11`), `NANO` (`8–56 ppm`, Mirror/$D_4$ `0/90/180/270°`, `5 px` blur, auth varint/`flags`/`untrusted_key`), `MACRO S1–S15` (`30%` bursts), `Dense 1 MiB` | **`37 / 37 PASS`** | Headless Microsoft Edge (Windows, post-edit) |
| **`web/check_dual.py --full --ui`** | High-Contrast Dual (`94.1%` Michelson) + optical photo copy + Restore UI workflow | **`7 / 7 PASS`** | Headless Microsoft Edge |
| **`web/benchmark.py`** | Multi-scale `2× JPEG 4:2:0`: `27×11..750×612` (`4.8–56.5 ppm`), up to `64 KiB` (`22.2× QR V40`) | **`13 / 13 PASS`** (`L=1` on all 7 NANO/STRIP) | Headless Microsoft Edge |
| **`web/vectors.py`** | Deterministic PNG conformance fixtures → `dist/vectors/manifest.json` | **`9 / 9 VERIFIED`** | Headless Microsoft Edge |
| **`web/soak.py` (`16 MiB`) &amp; `extra`** | `16 MiB` RGB16 + `lowPpm` (`6/8/12`), multi-seed `S11/S15`, sensor noise $\sigma=18/24$, decoder extensions (`Log-Polar`, `Burst 1.8ppm`, `ORBGRAND`, `Ising/BICM-ID/Physical`) | **`1/1` (`125 MiB` heap) · `36/36` · `ALL TRUE`** | Headless Microsoft Edge |
| **Integrated Module Suite &amp; `Qlyph-Lab.html`** | `rANS` (`70→21 B`), `Superposition` (close `1.10 b/m` base✓+fine✓ / far base✓), `Spiral Radar` (`scanPixels()` `R=129` vs `130`), `Zero-Swatch` (`C2/C4/C8`), `D6` (`32/32`), `Fountain+Vernier`, live DOM boot | **`ALL PASS` &amp; `DECODIFICA RIUSCITA`** | Headless Microsoft Edge + Chromium UI preview |
| **`web/versus.py` vs `zbarimg`** *(baseline)* | Same pixel canvas &amp; synthetic degradation vs `QR-H`/`M` decoded by third-party ZBar `0.23.x` | **`18 / 21` Parity** (ZBar run predates `noise18` fixes which then reached `18/18` in Edge) | Linux + `zbarimg` *(inherited)* |
| **`maxlab/run_all.sh`, `fer.py`, `soak_node.cjs`** | Node 20 synthetic suite ([maxlab/RESULTS.txt](maxlab/RESULTS.txt)), `60,000`-frame `5/6` FER, `64 MiB` V8 soak | **`PASS`** *(no JPEG/PIL in Linux box)* | Linux Node 20 *(inherited)* |

> [!IMPORTANT]
> **What Remains Required Before Standardization / Commercial Deployment:**
> 1. **Physical Print Trials:** All test campaigns above are synthetic software emulations. Real multi-smartphone camera benchmarks on **physical `203 dpi` thermal and CMYK laser prints** (curved cans, glossy packaging, low light) against `ZXing`, `zbarimg`, `libdmtx`, and `jabcode` are needed to establish field BER/read-rate claims.
> 2. **Lightweight Native Reference Decoder (`C99` / `Rust`):** While JS + Android WebView handle decoding smoothly on smartphones (`< ~5–270 ms`), embedded microcontrollers (`sub-dollar` POS scanners) require a deterministic C/Rust implementation without WebView overhead.
> 3. **Next-Generation Theoretical Upgrades (Open R&amp;D):** Replacing stochastic Ising fallbacks with quantum-LDPC **`BP-OSD`** (*Belief Propagation + Ordered Statistics Decoding* on `ldpc.js`), upgrading `D6` ($d^2_{\min}=8$) to **Viazovska-optimal $E_8$ `[8,4,4]` Construction A** ($+6\text{ dB}$ asymptotic), applying **finite-field Welch–Costas `p=47`** anti-moiré permutations (`TILE_PITCH = 46 = 47 - 1`), and **2D Riesz Monogenic Phase** illumination-invariant binarization.

---

## Run &amp; Reproduce

```sh
# Build offline single-file HTML studio & interactive optical lab
python web/build.py                   # -> dist/Qlyph.html
python web/lab.py                     # -> dist/Qlyph-Lab.html

# Browser verification suites (Chromium / Microsoft Edge)
python web/check.py --full            # 37 end-to-end tests (Strip/rANS, Nano, 8-12 px/mod, D4, Auth, S1-S15, Dense)
python web/check_dual.py --full --ui  # 7 High-Contrast Dual + Studio UI checks
python web/benchmark.py               # 13-case multi-scale 2x JPEG benchmark
python web/vectors.py                 # Generate & verify 9 deterministic conformance PNGs -> dist/vectors/
python web/soak.py --mib 16           # Dense PNG browser soak (<= 24 MiB)

# Node & third-party harnesses
node web/soak_node.cjs 64             # 64 MiB Dense PNG real-time soak
python web/fer.py --full              # AWGN QC-LDPC Monte Carlo sweep
python web/versus.py                  # Head-to-head vs QR decoded by zbarimg (requires zbar-tools, PIL, numpy, qrcode)
bash maxlab/run_all.sh                # Node synthetic suite -> maxlab/RESULTS.txt

# Android AAR build & JUnit verification
./gradlew :android:testDebugUnitTest :android:assembleRelease --no-daemon
```
