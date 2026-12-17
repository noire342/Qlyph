<div align="center">

<img src="docs/qlyph-hero.svg" alt="Qlyph — Unified Optical Code" width="880"/>

<p>
  <a href="#abstract">Abstract</a> &nbsp;&middot;&nbsp;
  <a href="#1-introduction--normalized-density-comparison">I. Density</a> &nbsp;&middot;&nbsp;
  <a href="#2-symbol-geometry-chiral--frame--functional-spiral-pilots">II. Geometry</a> &nbsp;&middot;&nbsp;
  <a href="#3-modulation-physics-cmyk-tetrahedron-d6-lattice--superposition">III. Modulation Physics</a> &nbsp;&middot;&nbsp;
  <a href="#4-entropy-coding-0x04-rans--dual-regime-fec">IV. Entropy &amp; FEC</a> &nbsp;&middot;&nbsp;
  <a href="#5-five-pass-adaptive-decoder--rateless-streaming">V. 5-Pass Decoder</a> &nbsp;&middot;&nbsp;
  <a href="#6-cryptographic-threat-model-qlyph-auth">VI. Security</a> &nbsp;&middot;&nbsp;
  <a href="#7-digital-archival-container-dense-png--dual">VII. Dense PNG</a> &nbsp;&middot;&nbsp;
  <a href="#8-verification-matrix-honest-limits--adoption-roadmap">VIII. Evaluation</a>
</p>

</div>

---

## Abstract

We present **Qlyph**, an open, self-adapting optical matrix architecture unifying compact retail barcodes (`STRIP`), short structured tags (`NANO`), multi-kilobyte resilient boards (`MACRO`), hierarchical two-layer broadcast (`Superposition`), rateless screen-to-camera transfer (`Qlyph Stream`), and high-density archival PNG containers (`Dense` / `Dual`). Rather than decoupling geometric acquisition, channel estimation, entropy compression, and hard-decision Reed–Solomon decoding, Qlyph integrates all layers into one deterministic offline pipeline (**[Qlyph Studio](dist/Qlyph.html)**, **[Qlyph Lab](dist/Qlyph-Lab.html)**, and Android library **`it.noire342.qlyph`**).

Across normalized comparisons against ISO/IEC standards, Qlyph combines five measurable mechanisms: *(i)* a chiral $D_4$ corner frame paired with `RM(16,5)` / `Golay(24,12)` format strips that disambiguates mirror/selfie reflections and recovers torn corners via 5-gon edge intersection; *(ii)* `0%`-overhead channel-estimation pilots positioned along the logarithmic spiral $r(\theta) = r_0 \varphi^{2\theta/\pi}$ that drive sub-pixel homography snapping, radial bit ordering, frameless Log-Polar acquisition, 360° directional blur analysis, and cylindrical aspect unwarping; *(iii)* pure-ink CMYK regular-tetrahedron modulation ($\Delta d^2_{\min} = +3.01\text{ dB}$ over cubic neighbors while keeping Pure White `#F8FAFE` exclusive to alignment geometry); *(iv)* shared-corpus `rANS` entropy coding (`tag 0x04`) for sub-80 B URLs/JSON/GS1 payloads; and *(v)* dual-regime soft-decision FEC (`Polar CA-SCL + ORBGRAND` at $N \in [128, 2048]$, and `QC-LDPC N=1944` + `GF(256)` Cauchy MDS interleaved via a 2D coprime Kronecker bijection against `30%` spatially correlated bursts). We state all verified results alongside explicit trade-offs—including cases where `DataMatrix` beats pure B&amp;W `NANO-1`, where standard `2×2` calibration swatches beat swatch-free calibration under heavy blur, and the boundary between synthetic emulation and physical `203/300 dpi` camera trials.

> [!NOTE]
> **Normative Wire Specification & Offline Builds:** Exact bit-level frame geometry, generator polynomials, `LEB128` tag rules, and conformance vectors are pinned in **[FORMAT.md](FORMAT.md)**. Single-file browser builds (`dist/Qlyph.html` ~`1.83 MiB`, `dist/Qlyph-Lab.html` ~`409 KiB`) run 100% locally offline.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"background": "#0b101d", "primaryColor": "#111a2e", "primaryTextColor": "#f8fafc", "primaryBorderColor": "#00daf8", "lineColor": "#38bdf8", "secondaryColor": "#1e1b4b", "tertiaryColor": "#0f172a", "tertiaryTextColor": "#ffd60a", "edgeLabelBackground": "#111827", "textColor": "#f8fafc", "fontFamily": "-apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif"}}}%%
flowchart LR
  classDef slate fill:#0f172a,stroke:#94a3b8,stroke-width:2px,color:#f8fafc
  classDef gold fill:#281e04,stroke:#ffd60a,stroke-width:2.5px,color:#fef08a
  classDef cyan fill:#062336,stroke:#00daf8,stroke-width:2px,color:#e0fbff
  classDef cyanHi fill:#083344,stroke:#00daf8,stroke-width:2.5px,color:#ffffff
  classDef mag fill:#2e092b,stroke:#ea10cc,stroke-width:2px,color:#fae8ff
  classDef magHi fill:#410b3c,stroke:#ea10cc,stroke-width:2.5px,color:#ffffff
  classDef blue fill:#0a1d3d,stroke:#0a84ff,stroke-width:2.5px,color:#e0f2fe

  IN["Input Payload<br/>EAN-13 / GS1 / URL / JSON / Binary"]:::slate --> PACK{"Envelope<br/>Router"}:::gold

  subgraph MICRO ["Micro Tier · Sub-80 B & IDs"]
    direction LR
    ENC1["rANS 0x04 / 3.322 b/digit<br/>BigInt / Prefix + AUTH"]:::cyan --> FEC1["CRC-16 + Polar CA-SCL L=1..8<br/>Rate 5/8 + Chiral RM(16,5)"]:::cyan
    FEC1 --> NANO["STRIP 27x11..47x11<br/>NANO 17x17..37x37"]:::cyanHi
  end

  subgraph MACRO_G ["Macro Tier · Multi-KiB Boards"]
    direction LR
    ENC2["Brotli / Nested FEC<br/>+ Optional ECDSA 0xE2"]:::mag --> FEC2["QC-LDPC N=1944 Z=81<br/>+ Cauchy MDS G=48"]:::mag
    FEC2 --> MACRO["MACRO 60x60..750x612<br/>Superposition / Stream / D6"]:::magHi
  end

  subgraph DENSE_G ["Digital Archival"]
    direction LR
    DENSE["Dense PNG 12 / 40 b/px<br/>Digital Container Only"]:::blue
  end

  PACK -->|"<= 234 B"| ENC1
  PACK -->|"> 234 B .. ~120 KiB"| ENC2
  PACK -->|"Archive <= 500 MiB"| DENSE

  style MICRO fill:#081624,stroke:#00daf8,stroke-width:1.5px,color:#00daf8
  style MACRO_G fill:#1e0a24,stroke:#ea10cc,stroke-width:1.5px,color:#ea10cc
  style DENSE_G fill:#09152b,stroke:#0a84ff,stroke-width:1.5px,color:#0a84ff

  linkStyle 0 stroke:#94a3b8,stroke-width:2px
  linkStyle 1,2,5 stroke:#00daf8,stroke-width:2.5px
  linkStyle 3,4,6 stroke:#ea10cc,stroke-width:2.5px
  linkStyle 7 stroke:#0a84ff,stroke-width:2.5px
```

---

## 1. Introduction & Normalized Density Comparison

Comparing 2D symbologies by raw pixel count without normalizing for **payload length**, **error-correction level**, and **quiet-zone rules** misrepresents efficiency. Table I reports **exact normalized module area per information byte ($\text{mod}^2 / B$)** alongside real trade-offs.

| Symbology | Active Grid ($\text{mod}^2$) | Quiet Zone Rule | Total Area ($\text{mod}^2$) | Payload ($B$) | **Normalized $\text{mod}^2 / B$ (Active / Total)** | Engineering Trade-Offs |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **DataMatrix ECC200 `12×12`** | `12×12` (`144`) | `1` mod outside (`14×14`) | `196` | `5` *(+7 ECC)* | **`28.8` / `39.2`** | Hard-decision RS; compact pure-B&amp;W footprint for short IDs. |
| **DataMatrix ECC200 `16×16`** | `16×16` (`256`) | `1` mod outside (`18×18`) | `324` | `12` *(+12 ECC)* | **`21.3` / `27.0`** | **Outperforms `Qlyph NANO-1 B&W`** in pure B&amp;W $\text{mod}^2/B$ (no calibration swatches or soft pilots). |
| **QR Code V1-L** *(7% ECC)* | `21×21` (`441`) | `4` mod outside (`29×29`) | `841` | `19` *(byte)* | **`23.2` / `44.3`** | Hard-decision RS at low 7% redundancy. |
| **QR Code V1-H** *(30% ECC)* | `21×21` (`441`) | `4` mod outside (`29×29`) | `841` | `9` *(byte)* | **`49.0` / `93.4`** | Comparable ECC tier to `NANO-1`: **`NANO-1 B&W` is `1.64×` denser active-vs-active (`30.0` vs `49.0`)** and `2.59×` total *(built-in `0.76`-mod QZ vs QR `4`-mod)*. |
| **`Qlyph NANO-1` B&amp;W** | `15.5×15.5` (`240`) | `~0.76` mod built-in (`17×17`) | `289` | `8` *(Polar `5/8`)* | **`30.0` / `36.1`** | Includes 8 calibration swatches, chiral frame, and spiral pilots at zero payload overhead. |
| **`Qlyph NANO-1` C4** *(2 b/m)* | `15.5×15.5` (`240`) | `~0.76` mod built-in (`17×17`) | `289` | `18` | **`13.3` / `16.1`** | CMYK `[K,M,Y,C]` tetrahedron + `rANS 0x04` fits GitHub URLs (`17 B`) &amp; Robot JSON (`14 B`) in `17×17`. |
| **QR Code V40-L** *(7% ECC)* | `177×177` (`31,329`) | `4` mod outside (`185×185`) | `34,225` | `2,953` | **`10.6` / `11.6`** | Hard-decision B&amp;W ceiling (`0.754` net bits/mod active). |
| **JAB Code C8** *(ISO/IEC 23634)* | `~3 b/m` raw | `0–2` mod | varies | `~1.35–1.75` net b/m | **`4.6–5.9` total** | Multi-color LDPC reference (ISO rates `0.45–0.65`). Qlyph's net density gain at equal 8-color depth is **~20–35%**—from lower intra-tile overhead (`8.13%`), Wiener/Turbo ISI, and Cauchy MDS—not `20×`. |
| **`Qlyph MACRO` C8** *(Rates `2/3..5/6`)* | `60×60` .. `750×612` | `1.0` outer + `1.6` moat | `3,600` .. `459,000` | `1.14–1.95` net b/m | **`4.1–7.0` total** | `QC-LDPC` + `G=48` Cauchy MDS (`≥ 2×1` boards; `1×1` is LDPC-only) + `136` spiral pilots + `32` swatches. |

### Physical Pixel Pitch ($\text{px/mod}$), Aspect Ratio &amp; Print Constraints

- **Linear Framing Gain vs Aspect Ratio:** Exact Fibonacci tile grids in `MACRO_GRIDS[0..15]` are **`1×1, 2×1, 3×2, 5×3, 8×5, 13×8`**, bridged smoothly by intermediate grids (`4×2..16×13`). For equal module counts, a $\varphi = 1.618$ rectangular grid improves **linear camera resolution** by **`+4.8%`** on standard **4:3** smartphone photo sensors (`+9.9%` pixel area) and **`+27.2%`** on **16:9** crops/screens (`+61.8%` area); on the top `16×13` (`750×612`, aspect `1.225`) board, linear resolution gain is **`+10.7%`** on both 4:3 and 16:9.
- **JPEG 4:2:0 &amp; Handheld Camera Ceiling:** Because `C8` encodes information across the 8 RGB cube corners, JPEG `4:2:0` chroma subsampling (`2×2` chroma blocks) imposes a practical floor of **`≥ 4–5 px/mod`**. On a **12 MP (`4000×3000`)** sensor capturing the code across `70%` of frame width (`2800 px`), handheld `C8` caps near **`~400–550` modules wide** (`~16–40 KiB` incompressible); larger `612×382` (`5.2 px/mod`) and `750×612` (`4.8 px/mod`) boards assume full-frame capture, 24–48 MP sensors, or document scanners.
- **203 DPI Thermal Printing:** Interior payload cells sit on an integer grid, while sub-module frame edges (`0.76`-mod QZ and `0.52`-mod moat on `NANO`/`STRIP`) quantize to integer printer dots at `203 dpi` (`2–3 dots/mod`). Leaving `2–4` external white margin modules on cluttered packaging remains recommended. Numeric base-10 `BigInt` encoding achieves:

$$R_{\text{num}} = \log_2(10) \approx 3.3219\text{ bits/digit}$$

putting 13 numeric digits into `7 B` (`6 B` if dropping GS1's redundant 13th checksum digit, essentially matching QR's `3.33` bits/digit).

---

## 2. Symbol Geometry, Chiral $D_4$ Frame &amp; Functional Spiral Pilots

### Breaking Dihedral Group $D_4$ &amp; Five-Gon Missing-Corner Recovery

Both `NANO`/`STRIP` and `MACRO` symbols enclose data modules in a contiguous orthogonal rail with four distinct corners (`TL` Gold L-bracket `1.35×`, `TR` Obsidian wing `0.85×`, `BR` Gold orientation pip, `BL` flush 90° corner) breaking all `8` elements of $D_4 = \{R_0, R_{90}, R_{180}, R_{270}, M_x, M_y, M_d, M_{d'}\}$.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"background": "#0b101d", "primaryColor": "#111a2e", "primaryTextColor": "#f8fafc", "primaryBorderColor": "#00daf8", "lineColor": "#00daf8", "tertiaryColor": "#0f172a", "tertiaryTextColor": "#ffd60a", "edgeLabelBackground": "#111827", "textColor": "#f8fafc", "fontFamily": "-apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif"}}}%%
flowchart TD
  classDef blue fill:#0a1d3d,stroke:#0a84ff,stroke-width:2px,color:#e0f2fe
  classDef gold fill:#281e04,stroke:#ffd60a,stroke-width:2px,color:#fef08a
  classDef green fill:#082918,stroke:#30d158,stroke-width:2.5px,color:#dcfce7
  classDef mag fill:#2e092b,stroke:#ea10cc,stroke-width:2px,color:#fae8ff
  classDef cyan fill:#062336,stroke:#00daf8,stroke-width:2.5px,color:#e0fbff

  CAM["Captured Quad<br/>4-gon or 5-gon (Torn Corner)"]:::blue --> HULL{"Convex Hull<br/>Vertices k?"}:::gold
  HULL -->|"k = 4 Intact Frame"| ORIENT["Evaluate All 8 Symmetries<br/>of Dihedral Group D4"]:::green
  HULL -->|"k = 5 Torn Corner"| TEAR["Drop Shortest Tear Edge<br/>Intersect 4 Straight Rails"]:::gold --> ORIENT
  ORIENT --> FMT["Soft Format Decode<br/>Golay(24,12) MACRO / RM(16,5) NANO"]:::mag
  FMT --> BUDGET["Per-Tile Budget (46x46 = 2,116 mod)<br/>1,944 LDPC (91.87%) | 136 Spiral Pilots (6.43%)<br/>32 Swatches (1.51%) | 4 Saddle Anchors (0.19%)"]:::cyan

  linkStyle 0 stroke:#0a84ff,stroke-width:2px
  linkStyle 1 stroke:#30d158,stroke-width:2.5px
  linkStyle 2,3 stroke:#ffd60a,stroke-width:2.5px
  linkStyle 4 stroke:#ea10cc,stroke-width:2.5px
  linkStyle 5 stroke:#00daf8,stroke-width:2.5px
```

```mermaid
%%{init: {"theme": "base", "themeVariables": {"background": "#0b101d", "titleColor": "#f8fafc", "pie1": "#00daf8", "pie2": "#ffd60a", "pie3": "#ea10cc", "pie4": "#30d158", "pieTitleTextColor": "#f8fafc", "pieSectionTextColor": "#070a12", "pieLegendTextColor": "#e2e8f0", "pieStrokeColor": "#0b101d", "pieStrokeWidth": "2px", "pieOuterStrokeColor": "#334155", "pieOuterStrokeWidth": "2px", "pieOpacity": "0.95"}}}%%
pie showData
  title 46x46 MACRO Tile Module Budget (2,116 Modules)
  "QC-LDPC Payload + Parity (91.87%)" : 1944
  "Golden Spiral Pilots (6.43%)" : 136
  "CMYK Calibration Swatches (1.51%)" : 32
  "Checkerboard Anchors (0.19%)" : 4
```

On `NANO`/`STRIP`, $D_4$-chiral Walsh–Hadamard coset masking (`RM16_MASK = 0x0b24`, $d_{\min} = 8$) enforces pairwise Hamming separation $d_H \ge 6$ across every wrong rotation or mirror reflection inside a tier (correlation $\le 0.25$) and $d_H \ge 2$ cross-tier. On `MACRO`, four clockwise `Golay(24,12)` format strips ($d_{\min}=8$) resolve `sideId` and `gridIdx` simultaneously.

### Channel Pilots Along $r(\theta) = r_0 \varphi^{2\theta/\pi}$ (`0%` Extra Module Cost)

Rather than spending extra payload area on isolated target bullseyes, Qlyph organizes each tile's **existing `136` channel-estimation pilots** (`6.43%` of `2,116` modules) along nested Golden-Section axes and the logarithmic curve:

$$r(\theta) = r_0 \cdot \varphi^{2\theta/\pi}, \qquad \varphi = \frac{1+\sqrt{5}}{2} = [1; 1, 1, \dots]$$

By **Hurwitz's theorem**, $|\varphi - p/q| \ge (\sqrt{5}\,q^2)^{-1}$ is asymptotically minimal among irrationals, so angular placement $\theta_k = k \cdot 2\pi/\varphi^2$ (Vogel phyllotaxis) avoids rational periodicity and halftoning beat frequencies while the logarithmic curve spans all tangent directions $[0, 2\pi)$. The decoder extracts five independent measurements from those same `136` pilots:

1. **Sub-Pixel IRLS Guide Snapping (`snapGoldenSpiralGuides`):** Snaps internal divider edges and logarithmic ridges directly into `buildAnchorMesh()`, paired with `4` corner `2×2` photogrammetric checkerboard saddle crossings (`■□/□■`, `0.19%`).
2. **Spiral-Outward Bit Indexing (`dataU, dataV`):** Orders the `1,944` coded bits radially outward from the spiral eye $(e_x, e_y)$, spreading localized optical smears and edge chipping across LDPC codewords.
3. **Huber-Weighted Noise Estimation:** Downweights scratched/stained pilots (`wt = 1 / (1 + max(0, e² - 1.5)*2)`) before scaling soft LLR reliability $2/\sigma^2$ and fitting `3×3`/`13-tap` 2D Wiener MMSE equalization.
4. **Log-Polar Frameless Lock (`logpolar.js`):** Under $(\theta, \ln r)$ projection, the logarithmic curve becomes a straight line of slope $2\ln\varphi / \pi$, recovering framing even when `~3` outer modules are cropped off all four edges.
5. **Directional Structure Tensor &amp; Aspect Inversion (`spiralradar.js`):** Sweeping all edge angles $[0, 2\pi)$ populates both parallel and orthogonal edge gradients for motion-blur vector estimation and cylinder curvature unwarping.

---

## 3. Modulation Physics: CMYK Tetrahedron, `D6` Lattice &amp; Superposition

### CMYK Regular Tetrahedron (`C4` $\to$ `+3.01 dB`) &amp; Turbo Parity Closure

In `C4` (`2 bits/mod`), Qlyph avoids suboptimal planar RGB selections and maps symbols $(b_0, b_1) \in \{0,1\}^2$ onto the 4 native CMYK printing inks (`0`: Obsidian `K` `#080C16`, `5`: Process Magenta `M` `#EA10CC`, `6`: Process Yellow `Y` `#FFD60A`, `3`: Process Cyan `C` `#00DAF8`). In unmixed bipolar RGB space $t = (t_R, t_G, t_B) \in \{\pm 1\}^3$, these four colors constitute an **even-parity regular tetrahedron**:

$$S_{C4} = \begin{pmatrix} +1 &amp; +1 &amp; +1 \\ -1 &amp; +1 &amp; -1 \\ -1 &amp; -1 &amp; +1 \\ +1 &amp; -1 &amp; -1 \end{pmatrix}, \qquad |\det| = 2, \qquad d^2_{\min}(S_{C4}) = \min_{u \neq v \in S_{C4}} \|u - v\|_2^2 = 8$$

Because every distinct pair differs in **two** normalized color axes, $d^2_{\min} = 8$ doubles the cubic neighbor squared distance $d^2_{\min} = 4$ (**`+3.01 dB`** asymptotic separation gain) while keeping **Pure White (`7`: `#F8FAFE`, `(-1,-1,-1)`)** unemitted by payload data so spiral pilots remain visually distinct.

Soft demapping (`demapTileLlrs`) scores all four tetrahedron vertices jointly via Log-Sum-Exp MAP detection:

$$L(b_0) = \operatorname{logadd}(s_{00}, s_{01}) - \operatorname{logadd}(s_{10}, s_{11}), \qquad L(b_1) = \operatorname{logadd}(s_{00}, s_{10}) - \operatorname{logadd}(s_{01}, s_{11})$$

and inside `turboEqualizeDecode`, soft expected channel reflectances preserve the exact algebraic parity closure across all four tetrahedron points:

$$t_R = t_G \cdot t_B \implies x_R = \tanh(0.45\,p_0)\cdot\tanh(0.45\,p_1) = e_G \cdot e_B$$

### `D6` Checkerboard Set-Partitioning (`lattice.js`)

With fixed printable corner levels (`RGB8`), constellation points cannot be geometrically shaped in 2D alone. Instead, grouping consecutive `C8` pairs into $\mathbb{R}^6$ (`64` cubic pairs, $d^2_{\min} = 4$) and restricting to the **even-parity checkerboard sublattice**:

$$\mathcal{D}_6 = \big\{(a, b) \in \{0..7\}^2 : \operatorname{popcount}(a) \equiv \operatorname{popcount}(b) \pmod 2 \big\}, \qquad |\mathcal{D}_6| = 32 \;\; (5\text{ bits / 2 mod})$$

doubles minimum squared distance to **$d^2_{\min} = 8$ (`+3.01 dB` asymptotic)** at coding rate `5/6` (`-0.79 dB` rate penalty $\implies$ **`+2.2 dB` theoretical net $E_b/N_0$ gain**). Exact 32-point soft ML demapping (`d4PairDemap`) yields **`~+1.3 dB` real BER reduction** across `BER 10⁻³..10⁻⁵` before outer LDPC:

```mermaid
%%{init: {"theme": "base", "themeVariables": {"xyChart": {"backgroundColor": "#0b101d", "titleColor": "#f8fafc", "xAxisTitleColor": "#ffd60a", "xAxisLabelColor": "#cbd5e1", "xAxisTickColor": "#475569", "xAxisLineColor": "#334155", "yAxisTitleColor": "#00daf8", "yAxisLabelColor": "#cbd5e1", "yAxisTickColor": "#475569", "yAxisLineColor": "#334155", "plotColorPalette": "#ea10cc,#00daf8"}}}}%%
xychart-beta
  title "D6 Checkerboard vs Plain C8 Pre-LDPC Channel: -log10(BER) (higher is better)"
  x-axis "Channel Eb/N0 (dB)" [2, 3, 4, 5, 6, 7, 8]
  y-axis "-log10(BER)" 1 --> 5
  line [1.42, 1.64, 1.91, 2.23, 2.61, 3.10, 3.78]
  line [1.47, 1.76, 2.12, 2.60, 3.17, 3.95, 4.60]
```

> *Legend (`maxlab/bench_lattice.cjs`, `120k` trials/pt): Lower line = Plain `C8` (`3.0 b/m`: `3.77e-2` $\to$ `1.67e-4` at `8 dB`); Upper line = `D6` Checkerboard (`2.5 b/m`: `3.41e-2` $\to$ `2.50e-5` at `8 dB`, **`+~1.3 dB` measured around `BER 10⁻³`**).*

### Hierarchical Cover Superposition (`superposition.js`)

Over interior data cells (`kind === 3`) of any `C4`/`C8` board (`RGB8` margin `~200`), `superposeEncode` adds a zero-mean residual offset of amplitude **`FINE_DELTA_RGB = 22`** along an odd-parity fine tetrahedron `FINE_T = [[-1,-1,-1],[1,1,-1],[1,-1,1],[-1,1,1]]` carrying an independent inner `C4` LDPC stream (`+2 b/mod`). Because affine/ISI channel inversion leaves a small color-dependent residual mean on each base color, `extractFineTile` centers residuals **per base color** before computing fine LLRs, and `scanPixelsSuperposed` adds an automatic sub-pixel `findShift` step so fine recovery succeeds even when base alignment falls back via Log-Polar matching (**`1.10 b/mod`** close-range vs `0.55` base-only, seamlessly degrading to base-only at far/blurred distances).

---

## 4. Entropy Coding (`0x04` `rANS`) &amp; Dual-Regime FEC

### Shared Static Micro-Model `rANS` (`rans.js` — Zero Table Transmission)

Deflate/Brotli headers expand short strings below `~80 B`. `rans.js` deterministically reconstructs an identical **32-bit byte-renormalized rANS** table (`RANS_PROB_BITS = 12`, `RANS_TOTAL = 4096`) at load time on both encoder and decoder from a static `270`-phrase dictionary (`527` symbols incl. byte literals + `EOF`) conditioned on `16` order-1 byte-class contexts, quantized with strict floor `1` (exact lossless recovery for arbitrary bytes/UTF-8, `0` transmitted table bytes).

```mermaid
%%{init: {"theme": "base", "themeVariables": {"xyChart": {"backgroundColor": "#0b101d", "titleColor": "#f8fafc", "xAxisTitleColor": "#ffd60a", "xAxisLabelColor": "#cbd5e1", "xAxisTickColor": "#475569", "xAxisLineColor": "#334155", "yAxisTitleColor": "#00daf8", "yAxisLabelColor": "#cbd5e1", "yAxisTickColor": "#475569", "yAxisLineColor": "#334155", "plotColorPalette": "#0a84ff,#ffd60a,#ea10cc,#00daf8"}}}}%%
xychart-beta
  title "Short-Payload Size in Bytes: Raw vs Prefix vs Deflate vs rANS 0x04 (lower is better)"
  x-axis ["URL 39ch", "URL 60ch", "URL Query", "JSON 38ch", "JSON 80B", "GS1 DL", "vCard"]
  y-axis "Bytes" 0 --> 115
  bar [39, 61, 70, 38, 83, 44, 107]
  line [33, 51, 64, 34, 79, 24, 108]
  line [41, 63, 70, 40, 78, 46, 100]
  line [17, 28, 21, 12, 26, 13, 54]
```

> *Legend (`maxlab/test_rans.cjs`): Bars = Raw UTF-8; Top/middle lines = Prefix dict &amp; `deflateRaw -9`; Bottom line = `rANS 0x04` (`10/10` shortest overall, `4000/4000` random text + binary fuzz OK). In Edge `benchmark.py`, this shifts URL GitHub (`33→17 B`) and Robot JSON (`38→14 B`) into **`17×17` NANO-1** / **`27×11` STRIP**.*

### Short Blocklengths ($N = 128..2048$): `Polar CA-SCL + ORBGRAND`

- **Exact Bhattacharyya Ordering &amp; Rate `5/8`:** Log-domain Bhattacharyya recursion (`zLog`, underflow-free up to $N = 2048$) pairs with exact code rate **$K/N = 5/8 = 0.625$** (including `16`-bit `CRC-16-CCITT`): single codeword on `C2`/`C4` (joint `2N` giving `+2 B` shared CRC margin in `C4`) and 3 channel-independent codewords in `C8`.
- **Cascaded Soft Recovery &amp; Multi-Shot Combining:** Candidate orientations run fast **`SC` (`L = 1`)** first, escalating to **`CA-SCL` (`L = 8`)** and **`ORBGRAND`** (`grand.js`, ordered reliability pattern search up to `4,000–6,000` queries) only on unresolved pilot-MSE-ranked candidates. Unreadable sequential frames sum variance-weighted soft LLRs ($\sum_j (2/\sigma_j^2)\,y_j$, `Collector.addNanoSoft`).

### Multi-KiB Boards ($N = 1944$): `QC-LDPC` + `G = 48` Cauchy MDS &amp; 2D Coprime Interleaving

- **Girth $\ge 6$ &amp; Throughput:** `ldpc.js` implements IEEE 802.11n/ac-class `QC-LDPC` (`Z = 81, nb = 24`, dual-diagonal, `0` four-cycles verified across all 4 rates) with pre-allocated scratch buffers in **`0.35–0.43 ms/block`** on desktop V8 (`~140–270 ms` across `390–567` active codewords on `16×13 C8` desktop, `~400–800 ms` single-thread mid-range phone). Note: spawning Workers from `file://` uses Blob URLs (Chromium/Edge supported; browser-dependent), and WebCrypto requires a Secure Context (`https://`, `localhost`, or Chromium/Firefox `file://`).
- **Deterministic Burst Protection (No i.i.d. Extrapolation):** Physical losses come from spatially correlated bursts (glare stripes, torn corners, motion streaks), not independent i.i.d. flips—so Qlyph avoids extrapolated $10^{-16}$ i.i.d. board numbers. Multi-tile boards (`≥ 2×1`) map tile $(tx, ty)$ via the **2D coprime Kronecker bijection**:

$$\text{slot}(tx, ty) = \big((ty \cdot \text{cols} + tx) \cdot s\big) \bmod (\text{cols}\cdot\text{rows}), \qquad \gcd(s, N)=1,\quad s \approx \frac{N}{\varphi}$$

with round-robin stripe indexing $\text{stripe} = \text{slot} \bmod \lceil k / 48 \rceil$ (`G = 48 < 255` over `GF(256)`). This disperses `30%` horizontal bands (`S14`) and `30%` circular stains (`S15`) across all Cauchy stripes up to `+60%` (`37.5%` erased tiles; single-tile `1×1` boards carry inner LDPC only).

```mermaid
%%{init: {"theme": "base", "themeVariables": {"xyChart": {"backgroundColor": "#0b101d", "titleColor": "#f8fafc", "xAxisTitleColor": "#ffd60a", "xAxisLabelColor": "#cbd5e1", "xAxisTickColor": "#475569", "xAxisLineColor": "#334155", "yAxisTitleColor": "#00daf8", "yAxisLabelColor": "#cbd5e1", "yAxisTickColor": "#475569", "yAxisLineColor": "#334155", "plotColorPalette": "#30d158,#00daf8,#ffd60a"}}}}%%
xychart-beta
  title "QC-LDPC (N=1944, Z=81) Threshold vs Binary Shannon Limit & Finite-Length Gap (dB)"
  x-axis ["Rate 1/2", "Rate 2/3", "Rate 3/4", "Rate 5/6"]
  y-axis "Eb/N0 (dB)" 0 --> 4.5
  bar [0.19, 1.06, 1.63, 2.36]
  bar [2.00, 2.70, 3.30, 3.70]
  line [1.81, 1.64, 1.67, 1.34]
```

> *Legend (`web/fer.py`, `N = 1944`): Emerald bars = Binary-input Shannon limit; Cyan bars = Observed AWGN threshold (`0/800` / `< 3.75e-3` on `1/2..3/4`, `3/1500 = 2.00e-3` at `3.7 dB` on `5/6`, plus `0/21,500` `< 1.50e-4` at `4.2 dB`); Solar Gold line = Finite-blocklength gap (`+1.34..+1.81 dB`).*

<details>
<summary><b>Table II · Measured QC-LDPC AWGN Waterfall &amp; 95% Error-Floor Bounds (13,281 + 60,000 Frames)</b></summary>

Zero undetected errors across all `73,281` simulated AWGN frames (`13,281` across 14 baseline points + `60,000` dedicated rate-`5/6` frames at `4.2, 4.7, 5.2 dB` yielding `0` failures and Rule-of-3 **95% upper bound `FER < 1.50×10⁻⁴`**):

| Rate | Binary Shannon Limit | $E_b/N_0$ (dB) | Measured Failures / Frames | Point FER &amp; **95% Upper Bound (Rule of 3)** | Avg Iters | Pure JS BP / Block (V8) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `1/2` | `0.19 dB` | `1.5` / `2.0` / `2.5` | `35/581` · `0/800` · `0/800` | `6.02×10⁻²` · **`< 3.75×10⁻³`** · **`< 3.75×10⁻³`** | `10.9 → 4.4` | `2.05 → 0.82 ms` |
| `2/3` | `1.06 dB` | `2.2` / `2.7` / `3.2` | `14/800` · `0/800` · `0/800` | `1.75×10⁻²` · **`< 3.75×10⁻³`** · **`< 3.75×10⁻³`** | `7.4 → 3.1` | `1.56 → 0.75 ms` |
| `3/4` | `1.63 dB` | `2.8` / `3.3` / `3.8` | `8/800` · `0/800` · `0/800` | `1.00×10⁻²` · **`< 3.75×10⁻³`** · **`< 3.75×10⁻³`** | `5.4 → 2.4` | `1.12 → 0.58 ms` |
| `5/6` | `2.36 dB` | `3.2` / `3.7` / `4.2` / `4.7` / `5.2` | `37/300` · `3/1500` · `0/21500` · `0/21500` · `0/21500` | `1.23×10⁻¹` · `2.00×10⁻³` · **`< 1.50×10⁻⁴`** | `9.4 → 1.32` | `1.55 → 0.35 ms` |

To extend statistical sensitivity below $10^{-4}$, run `python web/fer.py --rate 3 --snr 4.2,4.7,5.2 --frames 1000000`.
</details>

---

## 5. Five-Pass Adaptive Decoder &amp; Rateless Streaming

`scanPixels()` (`vision.js` + `spiralradar.js`) executes a tiered cascade so clean captures exit at **Pass 1** with zero extra latency while severe optical distortions unlock targeted recovery:

```mermaid
%%{init: {"theme": "base", "themeVariables": {"background": "#0b101d", "primaryColor": "#111a2e", "primaryTextColor": "#f8fafc", "primaryBorderColor": "#00daf8", "lineColor": "#94a3b8", "tertiaryColor": "#0f172a", "tertiaryTextColor": "#ffd60a", "edgeLabelBackground": "#111827", "textColor": "#f8fafc", "fontFamily": "-apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif"}}}%%
flowchart TD
  classDef cyan fill:#062336,stroke:#00daf8,stroke-width:2.5px,color:#e0fbff
  classDef blue fill:#0a1d3d,stroke:#0a84ff,stroke-width:2px,color:#e0f2fe
  classDef gold fill:#281e04,stroke:#ffd60a,stroke-width:2px,color:#fef08a
  classDef mag fill:#2e092b,stroke:#ea10cc,stroke-width:2px,color:#fae8ff
  classDef red fill:#330b14,stroke:#ff453a,stroke-width:2px,color:#ffe4e6
  classDef green fill:#082918,stroke:#30d158,stroke-width:2.5px,color:#dcfce7

  P1["Pass 1 · Native Luma + 5-Gon Frame + Wiener & Turbo-ISI<br/>(+ Frameless Log-Polar Fallback on Sharp Cropped Targets)"]:::cyan -->|Incomplete| P2["Pass 2 · Percentile Contrast Stretch<br/>(Rescues 38%-Contrast Aged / Sepia Prints)"]:::blue
  P1 -->|Complete| DONE["Verified Byte-Exact Recovery"]:::green
  P2 -->|Incomplete| P3["Pass 3 · Edge-Preserving Unsharp<br/>(Rescues 5 px Double Blur)"]:::gold
  P2 -->|Complete| DONE
  P3 -->|"Incomplete & extreme=true"| P4["Pass 4 · Yule-Nielsen Dot-Gain n=1..3<br/>+ Joint CMYK BICM-ID + 2D Potts/SB Ising"]:::mag
  P3 -->|Fast Fallback| P5["Pass 5 · Spiral Radar Auto-Unwarp<br/>Aspect sinc(k)=sin(k)/k Cylinder Unwarp + FFT Motion Wiener"]:::red
  P4 -->|Incomplete| P5
  P4 -->|Complete| DONE
  P5 -->|Success| DONE

  linkStyle 0,2 stroke:#ffd60a,stroke-width:2px
  linkStyle 4,6 stroke:#ea10cc,stroke-width:2px
  linkStyle 5 stroke:#ff9f0a,stroke-width:2px
  linkStyle 1,3,7,8 stroke:#30d158,stroke-width:2.5px
```

- **Multi-Frame Burst Super-Resolution (`burst.js`):** Aligns 3–4 sub-pixel handheld frames via `fourierMellinRegister` + FFT `phaseCorrelate`, decoding `C8` below `3 px/mod` (`1.8 px/mod` verified in Edge, `1.6 px/mod` in Node where single captures fail).
- **Honest Note on Pass 4 (`Ising` vs `Wiener+Turbo`) &amp; Pass 5 (`Motion Length`):** Standalone Linux measurements established that `Ising/Potts` matches `wienerEqualize + Turbo` through Gaussian $\sigma=0.70$ mod and does not outperform it at $\ge 0.80$ mod; `Log-Polar` frameless locking, `Burst SR`, and **`Pass 5` cylindrical aspect unwarping (`sin(k)/k` $\to$ `R=129` fit vs true `130` mod in Edge)** deliver the clear practical wins. In Pass 5, directional motion angle estimates cleanly (`1–13°`), whereas blur length from a single arbitrary image remains inherently approximate (`±2–3 px`).
- **Rateless `Qlyph Stream` (`qstream.js`):** Emits deterministic `GF(256)` linear combinations `fountainCoeffs(frameIdx, k)` plus a `64`-position top-rail Solar Gold vernier (`readVernier`), reconstructing any `k`-symbol stream from arbitrary arrival subsets in `k + 2` distinct frames (`30%` frame loss tolerated in Node; `k=39 → 41` + `vernier=2` OK in Edge).
- **Optional `Zero-Swatch` Mode (`v5`):** Reclaims `32` calibration modules per tile (`dataN = 1976`, `+1.65%`) by calibrating `3×4` affine color matrices from the `136` pilots + `4` anchors and spending freed cells on gated LDPC repetition (`variance < 0.15`). Equals swatch tiles up to $\sigma=50$ noise on crisp prints, **but degrades under heavy `3.0 px` blur (`4–9/12` vs `12/12`)** where `2×2` swatch block averaging improves SNR—therefore `2×2` swatches stay the default.

---

## 6. Cryptographic Threat Model (`Qlyph-AUTH`)

Standard optical codes carry raw strings, enabling physical **sticker-replacement *quishing*** on EV chargers, parking meters, and menus. `Qlyph-AUTH` ([nano.js](android/src/main/assets/qlyph/nano.js), [FORMAT.md](FORMAT.md#native-anti-forgery--anti-replay-envelopes-qlyph-auth)) wraps payloads natively using **LEB128 varints** (supporting multi-KiB `MACRO` files) and explicit **1-byte `flags`** (`bit 0 = HAS_EXP`, `bit 1 = HAS_NONCE`):

```text
0xE2 (ECDSA P-256 · Public / Fleet): [0xE2][flags:1B][keyId:4B][exp?:4B][nonce?:4B][len:LEB128][sig:64B][inner]
0xE1 (HMAC-SHA256 · Closed HSM):     [0xE1][flags:1B][keyId:2B][exp?:4B][nonce?:4B][len:LEB128][mac8:8B][inner]
```

```mermaid
%%{init: {"theme": "base", "themeVariables": {"background": "#0b101d", "actorBkg": "#0f1c34", "actorBorder": "#00daf8", "actorTextColor": "#f8fafc", "actorLineColor": "#475569", "signalColor": "#00daf8", "signalTextColor": "#f8fafc", "labelBoxBkgColor": "#111c33", "labelBoxBorderColor": "#334155", "labelTextColor": "#ffd60a", "loopTextColor": "#ffd60a", "noteBkgColor": "#172038", "noteBorderColor": "#ffd60a", "noteTextColor": "#ffd60a", "activationBkgColor": "#172038", "activationBorderColor": "#ea10cc"}}}%%
sequenceDiagram
  participant M as Issuer / Merchant Sticker
  participant A as Attacker Forged Sticker
  participant R as Qlyph Offline Scanner (trustStore)

  rect rgba(48, 209, 88, 0.14)
    Note over M,R: Authenticated Flow (0xE2 ECDSA P-256)
    M->>R: Scan 0xE2 Tag ("QLYPH-SIG-V2\0" || flags || keyId || inner)
    R-->>R: Lookup keyId in trustStore + Check exp/nonce + Verify ECDSA P-256
    R-->>M: State: verified -> Display certified Issuer & domain
  end

  rect rgba(255, 69, 58, 0.14)
    Note over A,R: Rogue or Tampered Sticker Blocked
    A->>R: Scan malicious / unsigned sticker or altered byte
    R-->>R: Unknown keyId or broken ECDSA signature
    R-->>A: State: untrusted_key / invalid -> Blocked prior to opening URI
  end
```

- **Explicit Security Scope:** Signatures prevent **payload tampering and unsigned/forged sticker injection offline**, while `ECDSA P-256` keeps verification keys non-secret for distributed fleets (reserving `HMAC` strictly for closed single-verifier HSMs). However, **signatures alone do not block physical 1:1 copying (*sticker swap* of a legitimate victim code onto another fixture)** without binding a printed serial/location ID verified by the host app or server database; `HAS_EXP` relies on client clock accuracy (`Date.now()`); and PKI root/revocation (`CRL`/`OCSP`/`DNS`) lies outside the optical wire format.

---

## 7. Digital Archival Container (`Dense PNG` &amp; `Dual`)

> [!WARNING]
> **Strictly Not an Optical Code:** `Dense PNG` (`dense.js`) is a **lossless digital steganographic container** (`MAGIC = 0x42435304`) for binary archival, never intended for printing or camera capture. Opening and re-saving a `48-bit RGB16` Dense PNG in any 8-bit viewer, editor, or messaging app **silently discards the 13 LSBs per channel and destroys the embedded file**.

- Streams chunked `IDAT` blobs directly without allocating full-frame `<canvas>` memory, striped with `G = 48` `GF(256)` Cauchy MDS across `18×12` RGB8 (`12 payload bits/px`) or `13×5` RGB16 (`40 payload bits/px`) tiles (`320 B + 4 B CRC-32`).
- In `RGB16`, `39` bits occupy the `13` channel LSBs and `1` bit rides on the MSB parity $(x \oplus y \oplus z) \bmod 2$ (`12.5%` payload-dependent MSB step on the `8`-bit visual Fibonacci spiral carrier).
- **Verified Ceiling:** Edge CI verifies `160 KiB`, `1 MiB`, and **`16 MiB` RGB16 browser streaming** (`21.2 MiB` PNG, `125 MiB` peak heap); desktop V8 (`web/soak_node.cjs`) verifies **`64 MiB` byte-for-byte** (`84.9 MiB` PNG, `~5.3 s` encode / `2.0 s` decode). Architecture cap is `500 MiB`; host RAM bounds practical usage (`128 MiB` OOMs a 1 GB host).

---

## 8. Verification Matrix, Honest Limits &amp; Adoption Roadmap

| Suite | Scope &amp; Parameters | Latest Verified Result | Provenance |
| :--- | :--- | :--- | :--- |
| **Android Library (`it.noire342.qlyph`)** | `:android:testDebugUnitTest :android:assembleRelease` (`CarrierTest`, `LocalCodec`, `DensePng`) | **`BUILD SUCCESSFUL`** (`41` tasks) | Headless Gradle (JDK 17, SDK 37, Windows, post-edit) |
| **`web/check.py --full`** | `STRIP` (`27×11` EAN/`rANS`, `47×11`), `NANO` (`8–56 ppm`, Mirror/$D_4$ `0/90/180/270°`, `5 px` blur, `AUTH`), `MACRO S1–S15` (`30%` bursts), `Dense 1 MiB` | **`37 / 37 PASS`** | Headless Microsoft Edge (Windows, post-edit) |
| **`web/check_dual.py --full --ui`** | High-Contrast Dual (`94.1%` Michelson) + optical photo copy + Restore UI workflow | **`7 / 7 PASS`** | Headless Microsoft Edge |
| **`web/benchmark.py`** | Multi-scale `2× JPEG 4:2:0`: `27×11..750×612` (`4.8–56.5 ppm`), up to `64 KiB` (`22.2× QR V40`) | **`13 / 13 PASS`** (`L=1` on all 7 NANO/STRIP) | Headless Microsoft Edge |
| **`web/vectors.py`** | Deterministic PNG fixtures → `dist/vectors/manifest.json` | **`9 / 9 VERIFIED`** | Headless Microsoft Edge |
| **`web/soak.py` (`16 MiB`) &amp; `extra`** | `16 MiB` RGB16 + `lowPpm` (`6/8/12`), `S11/S15` multi-seed, $\sigma=18/24$ noise, `Log-Polar`/`Burst 1.8ppm`/`ORBGRAND`/`Ising`/`BICM-ID` | **`1/1` (`125 MiB` heap) · `36/36` · `ALL TRUE`** | Headless Microsoft Edge |
| **Integrated Modules &amp; `Qlyph-Lab.html`** | `rANS`, `Superposition`, `Spiral Radar` (`scanPixels()` `R=130`), `Zero-Swatch` (`C2/C4/C8`), `D6` (`32/32`), `Fountain+Vernier`, Lab DOM boot | **`ALL PASS` &amp; `DECODIFICA RIUSCITA`** | Headless Edge + Chromium UI preview |
| **`web/versus.py` vs `zbarimg`** *(baseline)* | Equal canvas &amp; synthetic degradation vs `QR-H`/`M` decoded by ZBar `0.23.x` | **`18 / 21` Parity** *(pre-`noise18` fixes; Edge `noise18/24` later `18/18`)* | Linux + `zbarimg` *(inherited)* |
| **`maxlab/run_all.sh`, `fer.py`, `soak_node.cjs`** | Node 20 synthetic suite ([RESULTS.txt](maxlab/RESULTS.txt)), `60k` `5/6` FER, `64 MiB` V8 soak | **`PASS`** *(no JPEG/PIL in Linux box)* | Linux Node 20 *(inherited)* |

> [!IMPORTANT]
> **Adoption &amp; Research Roadmap Before Standardization:**
> 1. **Physical Camera Trials:** Replace synthetic emulation with multi-smartphone capture benchmarks across real **`203/300 dpi` thermal and CMYK laser prints** (curved cans, glossy packaging, low light) against `ZXing`, `zbarimg`, `libdmtx`, and `jabcode`.
> 2. **C99 / Rust Reference Core:** Compile the fixed decoder core (`ldpc`, `polar`, `rans`, `vision`) to dependency-free native C99/Rust for sub-dollar MCU POS scanners (`< ~270 ms` already on smartphone WebView/V8).
> 3. **Mathematical Extensions Under Evaluation:** Replacing heuristic fallbacks with quantum-LDPC **`BP-OSD`** (*Ordered Statistics Decoding* over `ldpc.js` to suppress residual trapping sets), **Viazovska-optimal $E_8$ `[8,4,4]` Construction A lattices** (`+6 dB` asymptotic in $\mathbb{R}^8$), **finite-field Welch–Costas `p = 47` permutations** matched to `TILE_PITCH = 46 = 47 - 1` for zero periodic moiré, and **2D Riesz Monogenic Phase** for illumination-invariant edge binarization.

---

## Run &amp; Reproduce

```sh
# Offline web builds
python web/build.py                   # -> dist/Qlyph.html
python web/lab.py                     # -> dist/Qlyph-Lab.html

# Browser test suites (Chromium / Microsoft Edge)
python web/check.py --full            # 37 end-to-end synthetic checks
python web/check_dual.py --full --ui  # 7 Dual PNG + Studio UI checks
python web/benchmark.py               # 13-case multi-scale 2x JPEG benchmark
python web/vectors.py                 # Generate & verify 9 deterministic conformance PNGs
python web/soak.py --mib 16           # Dense PNG browser soak (<= 24 MiB)

# Node & third-party tools
node web/soak_node.cjs 64             # 64 MiB Dense PNG real-time soak
python web/fer.py --full              # AWGN QC-LDPC Monte Carlo table
python web/versus.py                  # Head-to-head vs QR decoded by zbarimg (needs zbar-tools, PIL, numpy, qrcode)
bash maxlab/run_all.sh                # Node synthetic suite -> maxlab/RESULTS.txt

# Android AAR build & unit tests
./gradlew :android:testDebugUnitTest :android:assembleRelease --no-daemon
```
