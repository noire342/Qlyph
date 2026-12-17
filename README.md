<div align="center">

<img src="docs/qlyph-hero.svg" alt="Qlyph — Unified Optical Code" width="880"/>

<p>
  <img src="docs/qlyph-pills.svg" alt="Qlyph Core Capabilities: Polar CA-SCLF, QC-LDPC N=1944, CMYK D6 Lattice, Static rANS 0x04, Edge CI 36/36 PASS, Auth ECDSA P-256" width="880"/>
</p>

# Qlyph

**An open, self-adapting optical matrix architecture with lattice-coded modulation, algebraic decoding, and hardware-agnostic calibration.**

*Deterministic · offline · pure-JS reference implementation · single-file Studio & Lab · reproducible benchmarks*

<p>
  <a href="#abstract">Abstract</a> &nbsp;&middot;&nbsp;
  <a href="#1-contributions">I. Contributions</a> &nbsp;&middot;&nbsp;
  <a href="#2-architecture">II. Architecture</a> &nbsp;&middot;&nbsp;
  <a href="#3-normalized-density-qr-head-to-head--physical-constraints">III. Density &amp; QR</a> &nbsp;&middot;&nbsp;
  <a href="#4-symbol-geometry-chiral-d4-frame--calibration-research">IV. Geometry</a> &nbsp;&middot;&nbsp;
  <a href="#5-modulation-physics-cmyk-tetrahedron-lattices--superposition">V. Physics &amp; Lattices</a> &nbsp;&middot;&nbsp;
  <a href="#6-entropy-coding-0x04-rans--dual-regime-fec">VI. Entropy &amp; FEC</a> &nbsp;&middot;&nbsp;
  <a href="#7-five-pass-decoder-live-camera-streaming--qlyph-auth">VII. Decoder &amp; AUTH</a> &nbsp;&middot;&nbsp;
  <a href="#8-verification-matrix-honest-limits--adoption-roadmap">VIII. Evaluation</a> &nbsp;&middot;&nbsp;
  <a href="#9-reproducibility--module-map">IX. Reproduce</a> &nbsp;&middot;&nbsp;
  <a href="#10-references--citation">X. References</a>
</p>

<p>
  <b>Live Browser Demo (Camera + Offline Studio):</b>
  <a href="https://noire342.github.io/Qlyph/">Qlyph Studio (Live Camera)</a> &nbsp;&middot;&nbsp;
  <a href="https://noire342.github.io/Qlyph/lab.html">Qlyph Optical &amp; Math Lab</a>
</p>

</div>

---

## Abstract

We present **Qlyph**, an open, pure-optical, self-adapting 2D matrix symbology unifying compact retail strips (`STRIP`), short structured tags (`NANO`), multi-kilobyte resilient boards (`MACRO`), hierarchical two-layer broadcast (`Superposition`), and rateless screen-to-camera transfer (`Qlyph Stream`). *(Non-optical `Dense PNG` steganography has been removed so Qlyph remains strictly a printable/scannable optical code with a frozen **Core Profile v1**.)* Rather than decoupling acquisition, channel estimation, entropy compression, and hard-decision Reed–Solomon FEC, Qlyph integrates all layers into one deterministic offline pipeline (**[Qlyph Studio](docs/index.html)** with live `getUserMedia` camera scanning and **[Qlyph Lab](docs/lab.html)**).

Across normalized comparisons against ISO/IEC standards, Qlyph combines chiral $D_4$ corner framing with versioned `RM(16,5)` / `Golay(24,12)` headers; channel-estimation pilots (`6.43%` of tile modules, zero additional finder overhead) along the logarithmic spiral $r(\theta)=r_0\varphi^{2\theta/\pi}$; pure-ink CMYK regular-tetrahedron (`C4`) and `D6` checkerboard lattice modulation; hash-pinned shared-corpus `rANS` entropy coding (`tag 0x04`); numeric **`C4`-first routing** (`EAN-13 → 17×17 C4`); dual-regime soft-decision FEC (`Polar CA-SCL L=8 + Critical-Set Dynamic CA-SCLF + ORBGRAND` at $N\in[128,2048]$, `QC-LDPC N=1944` with **WASM-SIMD accelerated `BP-OSD`** + gated **MPS Tensor-Network equalizer** + `GF(256)` Cauchy MDS via 2D coprime Kronecker interleaving); and offline cryptographic `Qlyph-AUTH` envelopes. Alongside Core Profile v1, `Qlyph-Lab` and `maxlab/` provide a strict *lab-only* mathematical-frontier suite (**E8** / **Leech $\Lambda_{24}$** Construction-A & full-rate Voronoi shaping, **$\mathbb{Z}_2$ Cubical Persistent Homology ($\beta_0/\beta_1$) + Tropical Min-Plus $(\mathbb{R},\min,+)$ rail tracing**, **Hermitian Algebraic-Geometry codes** saturating Hasse–Weil at `4,096` points over $\mathbb{F}_{256}$, **Quantum QEC `Relay-BP`**, **BP-LSD**, **NB-QC-LDPC GF(4/8)**, **Welch–Costas** / **GUE log-gas** / **CAZAC** pilots, **Riesz** phase, **Holographic WHT**, **CDP/paper-PUF**, and **Projective cross-ratio**). Following a *"never worse"* rule, **no research hook is enabled in production without a measured end-to-end gain**.

> [!NOTE]
> **Frozen Core Profile v1, Versioning &amp; Live Demo:** Exact wire rules, `Golay ver=2` / `RM(16,5)` version reservation, the frozen `rANS 0x04` corpus hash (`0e72b7df159f17be…`), and deterministic conformance vectors are pinned in **[FORMAT.md](FORMAT.md)**. Single-file offline apps (`docs/index.html` / `dist/Qlyph.html` and `docs/lab.html` / `dist/Qlyph-Lab.html`) run 100% locally with zero network calls.

---

## 1. Contributions

| # | Mechanism | Layer | Measured Effect &amp; Scope | Status |
| :--- | :--- | :--- | :--- | :--- |
| **1** | Chiral $D_4$ frame + versioned Golay/RM strips | Acquisition | Disambiguates all 8 mirror/rotation symmetries; 5-gon torn-corner hull recovery; `ver=2` / 14 reserved RM codepoints | **Core Profile v1** |
| **2** | Log-spiral pilots $r(\theta)=r_0\varphi^{2\theta/\pi}$ | Acquisition | Zero additional finder overhead beyond `6.43%` channel pilots; IRLS snap, 360° blur radar, $\sin(k)/k$ cylinder unwarp | **Core Profile v1** |
| **3** | CMYK regular-tetrahedron (`C4`) | Modulation | $\Delta d^2_{\min}=+3.01\text{ dB}$ vs cubic neighbors; Pure White `#F8FAFE` reserved for geometry | **Core Profile v1** |
| **4** | **`C4`-first numeric routing** (`nano.js`) | Modulation | `EAN-13 → 17×17 C4` (`7 B`): survives `blur3` at `6 px/mod` (`289` vs `441` mod) | **Core Profile v1** |
| **5** | Hash-pinned shared-corpus **`rANS`** (`tag 0x04`) | Entropy | `10/10` shorter than Deflate on the 10-payload short-message suite (`URL-60 → 28 B`, `JSON-80 → 26 B`; dynamic fallback on incompressible inputs); frozen v1 SHA-256 pinned | **Core Profile v1** |
| **6** | **Polar `CA-SCL L=8` + Critical-Set `CA-SCLF`** (`autpolar.js`) | FEC | Cuts `NANO-1 C2` FER **`0.136 → 0.056` (`2.43×`, `20/34` rescued in `10 ms/fail`)** and `NANO-2 C4` **`0.056 → 0.028` (`2.00×`)** vs `0` for `ORBGRAND-2k`; verifies `|Aut_LTA| ≥ 8` SC-absorption | **Core Profile v1** |
| **7** | **`QC-LDPC N=1944` + `WASM-SIMD BP-OSD` + `Cauchy MDS`** | FEC | End-to-end WASM SIMD `gf2_rref` + SWAR `32×32` + 8-bit LUT: **`1.47 ms`** OSD (`17.6–19.8×` vs legacy JS; `2.8 ms` JS fallback); `30%` correlated burst dispersion | **Core Profile v1** |
| **8** | **MPS Tensor-Network EQ (`tnet.js`)** + **Fast Vision Cutoff** | Equalizer / Vision | Gated row-wise BCJR ($\chi=q^2$) rescues `blur 3.5`; downsampled integral + exact-ML Golay + Shannon pilot cutoff cut unreadable-blur stalls up to `4–10×` + enable live camera scanning | **Core Profile v1** |
| **9** | `D6` lattice, `Superposition`, `Qlyph Stream` + Vernier | Extensions | Optional optical profiles: `D6` (`~+1.3 dB` pre-LDPC), `1.10 b/mod` near/far broadcast, `k+2` rateless screen→camera transfer | **Optional Profile** |
| **10** | **$\mathbb{Z}_2$ Persistent Homology ($\beta_0/\beta_1$) + Tropical `(min,+)`** | Topology | Exact Alexander-duality $\beta_1$ loop detection (`pers. 220/255`) + curved rail tracing (**`2.46 px` RMS in `15.5 ms`**) on banana-warped frames | **Lab (`topology.js`)** |
| **11** | **Hermitian AG Codes ($\mathbb{F}_{16}/\mathbb{F}_{256}$, Hasse–Weil)** | Number Theory | Exact Hasse–Weil `64 / 4,096` pts (`16×` RS length wall) + Riemann–Roch `[512,320]`: survives `140/512` (`27.3%`) correlated burst in **`77.1 ms`** where 7-stripe `G=48` Cauchy fails | **Lab (`agcode.js`)** |
| **12** | **Quantum QEC `Relay-BP + SCMS`** (`relaybp.js`) | FEC (Negative) | Disordered spin-glass memory tested over `1,600` Edge V8 frames: **`0` rescues** over BP on classical girth-6 802.11n QC-LDPC (`31 ms/fail` vs `1.47 ms` WASM-OSD) — kept Lab-only | **Lab (negative)** |
| **13** | **E8/Leech Voronoi, `BP-LSD`, `NB-LDPC`, `Costas/GUE/CAZAC`, `Riesz`, `Holo`, `CDP`, `Projective`** | Frontier Lab | Full reproducible benchmark suite in `Qlyph-Lab` &amp; `maxlab/` with honest scope &amp; negative controls | **Lab (`Qlyph-Lab`)** |

---

## 2. Architecture

```mermaid
---
config:
  themeVariables:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif"
---
flowchart LR
  classDef slate fill:#0f172a,stroke:#94a3b8,stroke-width:2px,color:#f8fafc
  classDef gold fill:#281e04,stroke:#ffd60a,stroke-width:2.5px,color:#fef08a
  classDef cyan fill:#062336,stroke:#00daf8,stroke-width:2px,color:#e0fbff
  classDef cyanHi fill:#083344,stroke:#00daf8,stroke-width:2.5px,color:#ffffff
  classDef mag fill:#2e092b,stroke:#ea10cc,stroke-width:2px,color:#fae8ff
  classDef magHi fill:#410b3c,stroke:#ea10cc,stroke-width:2.5px,color:#ffffff
  classDef blue fill:#0a1d3d,stroke:#0a84ff,stroke-width:2.5px,color:#e0f2fe

  IN(["Payload Input<br/>EAN / URL / JSON / Bin"]):::slate --> PACK{"Router"}:::gold

  subgraph MICRO ["Core Profile v1 · Micro"]
    direction LR
    ENC1(["rANS 0x04 / C4 Numeric<br/>+ Qlyph-AUTH 0xE2"]):::cyan --> FEC1(["Polar CA-SCL + CA-SCLF<br/>+ Chiral RM 16,5"]):::cyan
    FEC1 --> NANO(["NANO / STRIP<br/>17x17..37x37 / 27x11"]):::cyanHi
  end

  subgraph MACRO_G ["Core Profile v1 · Macro"]
    direction LR
    ENC2(["Brotli / Nested FEC<br/>+ ECDSA 0xE2"]):::mag --> FEC2(["QC-LDPC + WASM BP-OSD<br/>+ Cauchy MDS G=48"]):::mag
    FEC2 --> MACRO(["MACRO Boards<br/>C2 / C4 / C8"]):::magHi
  end

  subgraph EXT_G ["Optional Optical Extensions"]
    direction LR
    EXT(["Qlyph Stream Fountain<br/>Superposition / D6"]):::blue
  end

  PACK -->|"<= 234 B"| ENC1
  PACK -->|"235 B..125 KiB"| ENC2
  PACK -->|"Screen -> Camera"| EXT

  style MICRO fill:#081624,stroke:#00daf8,stroke-width:1.5px,color:#00daf8
  style MACRO_G fill:#1e0a24,stroke:#ea10cc,stroke-width:1.5px,color:#ea10cc
  style EXT_G fill:#09152b,stroke:#0a84ff,stroke-width:1.5px,color:#0a84ff

  linkStyle 0 stroke:#94a3b8,stroke-width:2px
  linkStyle 1,2,5 stroke:#00daf8,stroke-width:2.5px
  linkStyle 3,4,6 stroke:#ea10cc,stroke-width:2.5px
  linkStyle 7 stroke:#0a84ff,stroke-width:2.5px
```

> [!TIP]
> **Conformance Profiles &amp; Sandbox Execution:** To avoid mode explosion for third-party implementers, **Core Profile v1** freezes only `NANO` (`C2/C4/C8`), `MACRO` (`C2/C4/C8`), `rANS 0x04` (frozen v1 hash), and `ECDSA 0xE2`. `STRIP`, `HMAC 0xE1`, `Qlyph Stream`, `Superposition`, and `D6`/Zero-Swatch are explicit optional extension profiles. In `Qlyph-Lab.html` and `maxlab/`, `sha256js.cjs` + `pako` + `rANS` run without `crypto.subtle` or `CompressionStream`; `Qlyph Studio` uses Brotli WASM + WebCrypto (`crypto.subtle`) and `getUserMedia` live camera scanning locally in any browser Secure Context (including GitHub Pages HTTPS).

---

## 3. Normalized Density, QR Head-to-Head & Physical Constraints

Comparing 2D symbologies by raw pixel count without normalizing for **payload length**, **error-correction level**, and **quiet-zone rules** misrepresents efficiency. Table I reports **exact normalized module area per information byte ($\text{mod}^2 / B$)** alongside real trade-offs.

| Symbology | Active Grid ($\text{mod}^2$) | Quiet Zone Rule | Total Area ($\text{mod}^2$) | Payload ($B$) | **Normalized $\text{mod}^2 / B$ (Active / Total)** | Engineering Trade-Offs |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **DataMatrix ECC200 `12×12`** | `12×12` (`144`) | `1` mod outside (`14×14`) | `196` | `5` *(+7 ECC)* | **`28.8` / `39.2`** | Hard-decision RS; compact pure-B&amp;W footprint for short IDs. |
| **DataMatrix ECC200 `16×16`** | `16×16` (`256`) | `1` mod outside (`18×18`) | `324` | `12` *(+12 ECC)* | **`21.3` / `27.0`** | **Outperforms `Qlyph NANO-1 B&W`** in pure B&amp;W $\text{mod}^2/B$ (no calibration swatches or soft pilots). |
| **QR Code V1-L** *(7% ECC)* | `21×21` (`441`) | `4` mod outside (`29×29`) | `841` | `19` *(byte)* | **`23.2` / `44.3`** | Hard-decision RS at low 7% redundancy. |
| **QR Code V1-H** *(30% ECC)* | `21×21` (`441`) | `4` mod outside (`29×29`) | `841` | `9` *(byte)* | **`49.0` / `93.4`** | Comparable ECC tier to `NANO-1`: **`NANO-1 B&W` is `1.64×` denser active-vs-active (`30.0` vs `49.0`)** and `2.59×` total *(built-in `0.76`-mod QZ vs QR `4`-mod)*. |
| **`Qlyph NANO-1` B&amp;W** *(native `0.76` QZ)* | `15.5×15.5` (`240`) | `~0.76` mod built-in (`17×17`) | `289` | `8` *(Polar `5/8`)* | **`30.0` / `36.1`** | Built-in `0.76`-mod QZ (`2.59×` vs QR V1-H total). On cluttered packaging, adding `2` mod (`21×21=441 → 55.1`) or equal **`4` mod (`23.5×23.5=552 → 69.0 mod²/B`)** reduces total gain vs QR V1-H (`93.4`) from `2.59×` to **`1.35×`** (active-vs-active remains **`1.64×`**). |
| **`Qlyph NANO-1` C4** *(2 b/m)* | `15.5×15.5` (`240`) | `~0.76` mod built-in (`17×17`) | `289` | `18` | **`13.3` / `16.1`** | CMYK `[K,M,Y,C]` tetrahedron + `rANS 0x04` fits GitHub URLs (`17 B`), Robot JSON (`14 B`) &amp; `EAN-13` (`blur3` OK) in `17×17`. |
| **QR Code V40-L** *(7% ECC)* | `177×177` (`31,329`) | `4` mod outside (`185×185`) | `34,225` | `2,953` | **`10.6` / `11.6`** | Hard-decision B&amp;W ceiling (`0.754` net bits/mod active). |
| **JAB Code C8** *(ISO/IEC 23634)* | `~3 b/m` raw | `0–2` mod | varies | `~1.35–1.75` net b/m | **`4.6–5.9` total** | Multi-color LDPC reference (ISO rates `0.45–0.65`). Qlyph's net density gain at equal 8-color depth is **~20–35%**—from lower intra-tile overhead (`8.13%`), Wiener/Turbo ISI, and Cauchy MDS—not `20×`. |
| **`Qlyph MACRO` C8** *(Rates `2/3..5/6`)* | `60×60` .. `750×612` | `1.0` outer + `1.6` moat | `3,600` .. `459,000` | `1.14–1.95` net b/m | **`4.1–7.0` total** | `QC-LDPC + BP-OSD` + `G=48` Cauchy MDS (`≥ 2×1` boards; `1×1` is LDPC-only) + `136` spiral pilots + `32` swatches. |

### Measured Head-to-Head vs Real `QR` Encoder/Decoder (`qrcode` + `jsqr`, `6 px/mod`)

Using `maxlab/bench_versus_qr.cjs` and `maxlab/bench_numeric.cjs` with identical synthetic degradations (`σ`, Gaussian `blur`, `2×` downscale) against real `qrcode` generation and `jsqr` decoding:

| Payload | QR-L (active) | QR-M (active) | QR-H (active) | **Qlyph NANO** | Real Decode Robustness (`6 px/mod`, QR-M vs Qlyph) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **URL Query (`72 ch`)** | `33²` (`1,089`) | `37²` (`1,369`) | `49²` (`2,401`) | **`17×17` (`289`) — `4.7×` smaller vs QR-M** | Clean / `σ40` / `blur2` / `down2`: both ✓ · **`blur3`:** QR-M ✗, **MACRO ✓** |
| **JSON Robot (`38 ch`)** | `29²` (`841`) | `29²` (`841`) | `37²` (`1,369`) | **`17×17` (`289`) — `2.9×` smaller** | **`blur3`:** QR-M ✗, **Qlyph NANO ✓** |
| **URL `60 ch` / JSON `80 B` / UUID** | `33²–37²` | `33²–37²` | `41²–49²` | **`21×21` (`441`)** | Consistent `2.5–4.4×` active area savings |
| **EAN-13 (`13 digits`)** | `21²` (`441`) | `21²` (`441`) | — | **`17×17 C4` (`289`) — `1.5×` smaller** | Edge `6 px/mod`: **`NANO B&W` fails `blur3`**, whereas **`NANO C4` passes `clean/σ30/blur2/blur3`** (`STRIP 27×11 C4` also passes `down2`; `NANO C4` fails `51 px` integer-box `down2` in Edge while Node `bench_numeric.cjs` uses bilinear-offset scaling) |

> **Honest Scope:** Head-to-head tests in `maxlab/bench_versus_qr.cjs` evaluate **symbology + decoder jointly** against `qrcode` + `jsqr` (a single pure-JS baseline decoder, not `ZXing-C++`/`zbar` or commercial deblurring readers); `JAB Code` and `DataMatrix` are not head-to-head decoded in `maxlab/` due to lacking pure-JS reference decoders. On raw headerless bits/digit for very short decimal strings (`6–13` digits), QR numeric mode (`3.33 b/digit`) beats Qlyph's byte-aligned 1-byte tag (`4.31 b/digit`), whereas Qlyph `C4` color still produces the smaller physical grid (`17×17` vs `21×21`). Thermal B&amp;W printers without color/grayscale require opting into monochrome mode (`pref='c2'`).

### Physical Pixel Pitch ($\text{px/mod}$), Aspect Ratio &amp; Print Constraints

- **Linear Framing Gain vs Aspect Ratio:** Exact Fibonacci tile grids in `MACRO_GRIDS[0..15]` are **`1×1, 2×1, 3×2, 5×3, 8×5, 13×8`**, bridged smoothly by intermediate grids (`4×2..16×13`). For equal module counts, a $\varphi = 1.618$ rectangular grid improves **linear camera resolution** by **`+4.8%`** on standard **4:3** smartphone photo sensors (`+9.9%` pixel area) and **`+27.2%`** on **16:9** crops/screens (`+61.8%` area); on the top `16×13` (`750×612`, aspect `1.225`) board, linear resolution gain is **`+10.7%`** on both 4:3 and 16:9.
- **JPEG 4:2:0 &amp; Handheld Camera Ceiling:** Because `C8` encodes across the 8 RGB cube corners, JPEG `4:2:0` chroma subsampling imposes a practical floor of **`≥ 4–5 px/mod`**. On a **12 MP (`4000×3000`)** capture filling `70%` width (`2800 px`), handheld `C8` caps near **`~400–550` modules wide** (`~16–40 KiB` incompressible); `612×382` (`5.2 px/mod`) and `750×612` (`4.8 px/mod`) assume full-frame capture, 24–48 MP sensors, or document scanners.
- **203 DPI Thermal Printing:** Interior payload cells sit on an integer grid, while sub-module frame edges (`0.76`-mod QZ and `0.52`-mod moat on `NANO`/`STRIP`) quantize to integer dots at `203 dpi` (`2–3 dots/mod`). Leaving `2–4` external white margin modules on cluttered packaging remains recommended. Numeric base-10 `BigInt` encoding achieves:

```math
R_{\text{num}} = \log_2(10) \approx 3.3219\;\text{bits/digit}
```

---

## 4. Symbol Geometry, Chiral `D4` Frame & Calibration Research

### Breaking Dihedral Group `D4` & Five-Gon Missing-Corner Recovery

Both `NANO`/`STRIP` and `MACRO` symbols enclose data modules in a contiguous orthogonal rail with four distinct corners (`TL` Gold L-bracket `1.35×`, `TR` Obsidian wing `0.85×`, `BR` Gold orientation pip, `BL` flush 90° corner) breaking all `8` elements of $D_4 = \lbrace R_0, R_{90}, R_{180}, R_{270}, M_x, M_y, M_d, M_{d'} \rbrace$.

<p align="center">
  <img src="docs/qlyph-geometry.svg" alt="Qlyph Chiral D4 Frame, Golden-Spiral Pilots &amp; 46x46 Budget" width="880"/>
</p>

```mermaid
---
config:
  themeVariables:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif"
---
flowchart LR
  classDef blue fill:#0a1d3d,stroke:#0a84ff,stroke-width:2px,color:#e0f2fe
  classDef gold fill:#281e04,stroke:#ffd60a,stroke-width:2px,color:#fef08a
  classDef green fill:#082918,stroke:#30d158,stroke-width:2.5px,color:#dcfce7
  classDef mag fill:#2e092b,stroke:#ea10cc,stroke-width:2px,color:#fae8ff
  classDef cyan fill:#062336,stroke:#00daf8,stroke-width:2.5px,color:#e0fbff

  CAM(["Captured Quad<br/>4-gon / 5-gon"]):::blue --> HULL{"Hull k?"}:::gold
  HULL -->|"k = 4"| ORIENT(["Test All 8<br/>D4 Symmetries"]):::green
  HULL -->|"k = 5 Tear"| TEAR(["Drop Tear Edge<br/>Intersect 4 Rails"]):::gold --> ORIENT
  ORIENT --> FMT(["Soft Format<br/>Golay / RM 16,5"]):::mag
  FMT --> LOCK(["Spiral Mesh Snap<br/>+ Swatch Unmix"]):::cyan

  linkStyle 0 stroke:#0a84ff,stroke-width:2px
  linkStyle 1 stroke:#30d158,stroke-width:2.5px
  linkStyle 2,3 stroke:#ffd60a,stroke-width:2.5px
  linkStyle 4 stroke:#ea10cc,stroke-width:2.5px
  linkStyle 5 stroke:#00daf8,stroke-width:2.5px
```

On `NANO`/`STRIP`, $D_4$-chiral Walsh–Hadamard coset masking (`RM16_MASK = 0x0b24`, $d_{\min} = 8$) enforces pairwise Hamming separation $d_H \ge 6$ across wrong rotations or reflections inside a tier and $d_H \ge 2$ cross-tier. On `MACRO`, four clockwise `Golay(24,12)` format strips ($d_{\min}=8$) resolve `sideId` and `gridIdx`.

### Channel Pilots Along $r(\theta) = r_0 \varphi^{2\theta/\pi}$ (Zero Extra Finder Overhead)

Qlyph organizes each tile's **existing `136` channel-estimation pilots** (`6.43%` of `2,116` modules) along Golden-Section axes and $r(\theta) = r_0 \cdot \varphi^{2\theta/\pi}$, extracting five measurements without allocating separate QR-style bullseye finders: *(1)* IRLS sub-pixel mesh snapping (`snapGoldenSpiralGuides`) + `4` corner `2×2` saddle crossings (`0.19%`), *(2)* radial bit ordering (`dataU, dataV`) dispersing localized smears across codewords, *(3)* Huber-weighted Wiener noise estimation (`wt = 1/(1 + max(0, e² - 1.5)*2)`), *(4)* Log-Polar frameless acquisition (`logpolar.js`) recovering targets with `~3` cropped borders, and *(5)* 360° structure-tensor motion blur &amp; cylinder aspect inversion (`spiralradar.js`).

### Calibration Frontier Benchmarks (*Lab-Only — `never worse` Gate*)

`maxlab/` and `Qlyph-Lab.html` evaluate three signal-level calibration mechanisms that remain **disabled in production (`QLYPH_R_PROD = {riesz: false, costas: false}`)** because the baseline global affine unmix + phyllotaxis + LDPC already clears end-to-end tests:

1. **Welch–Costas Permutation Pilots (`costas.js`, $p=47, g=5$):** Since $p-1 = 46 = \text{TILE\_PITCH}$ (Welch 1974), all $1035/1035$ pairwise shifts are distinct with aperiodic sidelobe $= 1$. In channel estimation under periodic print moiré (`bench_redesign.cjs`), error drops **$1.43\!-\!1.62\times$** vs phyllotaxis; however, tiling Costas shifts beyond `46` points loses the Costas property and yielded **0 end-to-end gains** (`VERSUS-ANTIREFRESS.txt`), so production preserves `FORMAT.md` phyllotaxis.
2. **CAZAC / Zadoff–Chu 2D Pilots (`cazac.js`):** Complex constant-amplitude separable sequences yield ideal Dirac periodic autocorrelation (sidelobe $4.6\times10^{-15}$), localizing shifts to `0.000–0.003 px` up to $\sigma=0.8$ and estimating PSF $\sigma$ from the peak second moment (`bench_signal.cjs`).
3. **2D Riesz Monogenic Phase vs Pilot Flat-Field (`riesz.js`, `redesign.js`):** Under diagonal shading $\times 0.4\dots1.6$, monogenic phase shifts `0.0205 rad` vs `19.6%` amplitude ($\approx 10\times$ shade-invariant). Crucially, `rdCalibCompare` proves that normalizing shadows via a naive **box-blur of the payload luminance** confuses data texture with shading (`biased`), whereas a weighted LS planar **flat-field fit on known pilots** outperforms payload box-blur by **`1.22–14.00×` BER** across shading levels `1.0–3.0`.

---

## 5. Modulation Physics: CMYK Tetrahedron, Lattices & Superposition

### CMYK Regular Tetrahedron (`C4` → `+3.01 dB`) & Turbo Parity Closure

In `C4` (`2 bits/mod`), symbols $(b_0, b_1) \in \lbrace 0,1 \rbrace^2$ map onto the 4 CMYK printing inks (`0`: Obsidian `K` `#080C16`, `5`: Process Magenta `M` `#EA10CC`, `6`: Process Yellow `Y` `#FFD60A`, `3`: Process Cyan `C` `#00DAF8`), forming an **even-parity regular tetrahedron** in bipolar RGB space $t \in \lbrace \pm 1 \rbrace^3$:

```math
S_{C4} = \begin{pmatrix} +1 & +1 & +1 \\ -1 & +1 & -1 \\ -1 & -1 & +1 \\ +1 & -1 & -1 \end{pmatrix}, \qquad |\det| = 2, \qquad d^2_{\min}(S_{C4}) = \min_{u \neq v \in S_{C4}} \|u - v\|_2^2 = 8
```

Soft MAP demapping (`demapTileLlrs`) and `turboEqualizeDecode` preserve exact parity closure $t_R = t_G \cdot t_B \implies x_R = \tanh(0.45\,p_0)\cdot\tanh(0.45\,p_1) = e_G \cdot e_B$, keeping **Pure White (`7`: `#F8FAFE`)** exclusive to alignment geometry:

```math
L(b_0) = \text{logadd}(s_{00}, s_{01}) - \text{logadd}(s_{10}, s_{11}), \qquad L(b_1) = \text{logadd}(s_{00}, s_{10}) - \text{logadd}(s_{01}, s_{11})
```

### `D6` Checkerboard Set-Partitioning (`lattice.js` — Production)

Pairing consecutive `C8` modules into $\mathbb{R}^6$ (`64` cubic pairs, $d^2_{\min}=4$) and restricting to the **even-parity checkerboard sublattice**:

```math
\mathcal{D}_6 = \big\lbrace (a, b) \in \lbrace 0..7 \rbrace^2 : \text{popcount}(a) \equiv \text{popcount}(b) \pmod 2 \big\rbrace, \qquad |\mathcal{D}_6| = 32 \quad (5\text{ bits / 2 mod})
```

doubles $d^2_{\min}$ to **`8` (`+3.01 dB`)** at coding rate `5/6` (`-0.79 dB` $\implies$ `+2.2 dB` theoretical net gain). Exact 32-point MAP soft demapping (`d4PairDemap`) achieves **`~+1.3 dB` real BER reduction** across `BER 10⁻³..10⁻⁵` before outer LDPC:

<p align="center">
  <img src="docs/qlyph-d6.svg" alt="D6 Checkerboard Set-Partitioning vs Plain C8 Pre-LDPC BER" width="880"/>
</p>

### Construction A Lattices: **E8** $[8,4,4]$ & **Leech $\Lambda_{24}$** (`lattice.js` — *Lab Opt-In Mode*)

In $\mathbb{R}^n$, binary linear $[n,k,d]$ codes under Construction A ($\mathbf{x}\in\lbrace\pm 1\rbrace^n$) yield $d^2_{\min}=4\,d_H$: **E8** via $\text{RM}(1,3) = [8,4,4]$ (`16` codewords, $d^2_{\min}=16$, optimal packing in $\mathbb{R}^8$) and **Leech $\Lambda_{24}$** codebook via Qlyph's existing `Golay(24,12)` (`4,096` codewords, $d^2_{\min}=32$, decoded in `<0.1 ms` by `golayDecodeSoft` — *honest scope:* codebook coding gain, not full 196,560-neighbor lattice decoding). Both operate at **rate `1/2`** (`-3 dB` rate penalty $\implies$ $+3/+6\text{ dB}$ asymptotic net gain). Measured BER at equal $E_b/N_0$ (`bench_lattice8.cjs`, `bench_redesign.cjs`):

| $E_b/N_0$ | BPSK (`1 b/dim`) | **E8 (`0.5 b/dim`)** | **Leech / Golay (`0.5 b/dim`)** | **Optical Channel (`C8` vs `Leech`)** |
| :--- | :--- | :--- | :--- | :--- |
| `2 dB` | `3.67e-2` | `3.06e-2` | `1.59e-2` | `3.51e-2` vs **`1.88e-2`** |
| `3 dB` | `2.31e-2` | `1.35e-2` | `4.01e-3` | `2.34e-2` vs **`4.83e-3`** |
| `4 dB` | `1.21e-2` | `3.85e-3` | `7.36e-4` | `1.28e-2` vs **`8.33e-4`** |
| `5 dB` | `5.64e-3` | `9.79e-4` | **`5.56e-5`** | `5.33e-3` vs **`0`** |
| `6–7 dB` | `2.46e-3 → 7.40e-4` | `3.54e-4 → 0` | **`0`** | `2.67e-3 → 8.33e-4` vs **`0`** |

> [!IMPORTANT]
> **Why Leech is not the blanket optical default:** Construction-A rate `1/2` halves spectral efficiency (`1.5 b/mod` in `C8` — lower density than Qlyph's native `2.0 b/mod` `C4` tetrahedron at $d^2_{\min}=8$). Preserving density is a primary advantage over QR/JAB, so `Leech`/`E8` remains an explicit **resilience-over-density** lab mode rather than a forced default.

### Hierarchical Cover Superposition (`superposition.js`)

Over interior data cells (`kind === 3`) of `C4`/`C8` boards (`RGB8` margin `~200`), `superposeEncode` adds a zero-mean residual offset (`FINE_DELTA_RGB = 22`) carrying an independent `C4` inner stream (`+2 b/mod`). Per-base-color residual centering (`extractFineTile`) + sub-pixel `findShift` deliver **`1.10 b/mod`** near-field capacity while degrading seamlessly to `0.55` base-only at distance.

---

## 6. Entropy Coding (`0x04` `rANS`) & Dual-Regime FEC

### Shared Static Micro-Model `rANS` (`rans.js` — Zero Table Transmission)

Deflate/Brotli headers expand strings below `~80 B`. `rans.js` deterministically rebuilds an identical **32-bit byte-renormalized rANS** table (`RANS_PROB_BITS = 12`, `RANS_TOTAL = 4096`) at load time from `270` static phrases (`527` symbols across `16` order-1 byte-class contexts, floor `1`), guaranteeing lossless recovery for arbitrary bytes/UTF-8 with **`0` transmitted header table bytes**.

<p align="center">
  <img src="docs/qlyph-rans.svg" alt="Short-Payload Compression: Raw vs Prefix vs Deflate vs rANS 0x04" width="880"/>
</p>

### Short Blocklengths ($N = 128..2048$): `Polar CA-SCL + Critical-Set CA-SCLF + ORBGRAND`

- **Exact Bhattacharyya Ordering &amp; Rate `5/8`:** Log-domain Bhattacharyya recursion (`zLog`, underflow-free up to $N = 2048$) pairs with exact code rate **$K/N = 5/8 = 0.625$** (`16`-bit `CRC-16-CCITT`): joint `2N` in `C4`, 3 channel-independent codewords in `C8`.
- **Cascaded Soft Recovery &amp; Critical-Set Dynamic `CA-SCLF` (`autpolar.js`, Production):** Candidates try fast `SC` (`L=1`) first, escalating to `CA-SCL` (`L=8`), then **Critical-Set Dynamic `CA-SCLF`** (identifying the first info bit of each maximal Rate-1 subtree of `polarInfoMask`, ranking by minimum SCL path-metric pruning gap, and flipping up to `8` critical nodes) and bounded `ORBGRAND` (`1,500` queries) on only the top-2 pilot-ranked candidates (`0 ms` overhead on clean frames). In real-clock Edge V8 AWGN benchmarks (`250` frames/point), `CA-SCLF` cuts FER by **`2.43×`** on `NANO-1 C2 (128,80)` ($\sigma=0.76$: **`0.136 → 0.056`**, `20/34` rescued in `10.0 ms/fail` vs `0` for `ORBGRAND-2k`), **`1.50×`** on `NANO-1 C4 (256,160)` ($\sigma=0.74$: **`0.108 → 0.072`**, `25.6 ms/fail`), and **`2.00×`** on `NANO-2 C4 (512,320)` ($\sigma=0.71$: **`0.056 → 0.028`**, `74.7 ms/fail`). Algebraic verification also confirms `|Aut_LTA(C)| ≥ 8` lower-triangular shears on `polarInfoMask`, empirically reproducing Geiselhart et al.'s (2021) theorem that `LTA` automorphisms are SC-absorbing (`0` extra AED diversity), so production skips `LTA` ensemble passes and runs pure `CA-SCLF`. Sequential captures sum variance-weighted soft LLRs (`Collector.addNanoSoft`).

### Multi-KiB Boards ($N = 1944$): `QC-LDPC` + `BP-OSD` + `Cauchy MDS`

- **IEEE 802.11n/ac-Class `QC-LDPC` (`Z = 81, nb = 24`, girth $\ge 6$):** Runs pre-allocated sum/min-sum passes in **`0.35–0.43 ms/block`** on desktop V8 (`~140–270 ms` across `390–567` active codewords on `16×13 C8` desktop).
- **Deterministic `BP-OSD` Accelerated End-to-End in WASM SIMD (`osd.js`, `wasmcore.js`, `wasm/qlyph_core.wasm`):** When BP fails on heavy passes (`allowOsd=true`, per-scan budget `24`), columns are reliability-sorted in C++ (`Float64Array.sort`), packed into WASM scratch heap safely above static `.bss` & C stack (`WASM_HEAP_BASE = 73728`), reduced via C99 `v128` SIMD `gf2_rref` (`~0.69 ms`), transposed branchlessly (`32×32` SWAR), and searched via a zero-allocation **8-bit Method of Four Russians** delta-metric LUT. Inside the built `dist/Qlyph.html` Edge V8 bundle (`30/30` bit-identical across WASM & JS fallback), end-to-end OSD-1/2 latency drops from `25.8–29.2 ms` (legacy JS) to **`1.47 ms`** with WASM SIMD (**`17.6–19.8×`**) and **`2.80–2.84 ms`** even on the SWAR+LUT pure-JS fallback — beating full-cluster JS `BP-LSD` (`~34 ms`), which stays opt-in in `Qlyph-Lab`. On extreme optical blur (`blur 3.5`), the gated **MPS Tensor-Network equalizer (`tnet.js`)** contracts rows via exact BCJR ($\chi = q^2$) after fitting PSF parameters over soft-initialized channel observations.
- **2D Coprime Kronecker Interleaving:** Multi-tile boards (`≥ 2×1`) map tile $(tx, ty)$ via:

```math
\text{slot}(tx, ty) = \big((ty \cdot \text{cols} + tx) \cdot s\big) \bmod (\text{cols}\cdot\text{rows}), \qquad \gcd(s, N)=1,\quad s \approx \frac{N}{\varphi}
```

with round-robin stripe assignment $\text{stripe} = \text{slot} \bmod \lceil k / 48 \rceil$ (`G = 48 < 255` over `GF(256)`), dispersing `30%` horizontal bands (`S14`) and `30%` circular stains (`S15`) across stripes up to `+60%` (`37.5%` erased tiles).

<p align="center">
  <img src="docs/qlyph-ldpc.svg" alt="QC-LDPC Binary Shannon Gap and AWGN Waterfall" width="880"/>
</p>

<details>
<summary><b>Table III · Measured QC-LDPC AWGN Waterfall &amp; 95% Error-Floor Bounds (13,281 + 60,000 Frames)</b></summary>

Zero undetected errors across all `73,281` simulated AWGN frames (`13,281` baseline + `60,000` rate-`5/6` frames at `4.2, 4.7, 5.2 dB`, Rule-of-3 **95% upper bound `FER < 1.50×10⁻⁴`**):

| Rate | Binary Shannon Limit | $E_b/N_0$ (dB) | Failures / Frames | Point FER &amp; **95% Upper Bound** | Avg Iters | Pure JS BP / Block (V8) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `1/2` | `0.19 dB` | `1.5` / `2.0` / `2.5` | `35/581` · `0/800` · `0/800` | `6.02×10⁻²` · **`< 3.75×10⁻³`** · **`< 3.75×10⁻³`** | `10.9 → 4.4` | `2.05 → 0.82 ms` |
| `2/3` | `1.06 dB` | `2.2` / `2.7` / `3.2` | `14/800` · `0/800` · `0/800` | `1.75×10⁻²` · **`< 3.75×10⁻³`** · **`< 3.75×10⁻³`** | `7.4 → 3.1` | `1.56 → 0.75 ms` |
| `3/4` | `1.63 dB` | `2.8` / `3.3` / `3.8` | `8/800` · `0/800` · `0/800` | `1.00×10⁻²` · **`< 3.75×10⁻³`** · **`< 3.75×10⁻³`** | `5.4 → 2.4` | `1.12 → 0.58 ms` |
| `5/6` | `2.36 dB` | `3.2` / `3.7` / `4.2..5.2` | `37/300` · `3/1500` · `0/64500` | `1.23×10⁻¹` · `2.00×10⁻³` · **`< 1.50×10⁻⁴`** | `9.4 → 1.32` | `1.55 → 0.35 ms` |

To push statistical bounds below $10^{-4}$: `python web/fer.py --rate 3 --snr 4.2,4.7,5.2 --frames 1000000`.
</details>

---

## 7. Five-Pass Decoder, Live Camera, Streaming & `Qlyph-AUTH`

`scanPixels()` (`vision.js` + `spiralradar.js`) executes an embedded-ready tiered cascade with downsampled integral binarization, unrolled 8-connected CCL, exact-ML Golay fast-path, priority-sorted failed-tile recovery (highest pilot SNR first), board-quad deduplication across passes, and Shannon pilot-correlation early cutoffs — so clean captures decode in **`~100–200 ms`** (powering real-time **`getUserMedia` live camera scanning** in `Qlyph Studio`) while unreadable extreme blur aborts cleanly instead of hanging:

```mermaid
---
config:
  themeVariables:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif"
---
flowchart LR
  classDef cyan fill:#062336,stroke:#00daf8,stroke-width:2.5px,color:#e0fbff
  classDef blue fill:#0a1d3d,stroke:#0a84ff,stroke-width:2px,color:#e0f2fe
  classDef gold fill:#281e04,stroke:#ffd60a,stroke-width:2px,color:#fef08a
  classDef mag fill:#2e092b,stroke:#ea10cc,stroke-width:2px,color:#fae8ff
  classDef red fill:#330b14,stroke:#ff453a,stroke-width:2px,color:#ffe4e6
  classDef green fill:#082918,stroke:#30d158,stroke-width:2.5px,color:#dcfce7

  P1(["Pass 1 · Luma + Wiener<br/>+ Log-Polar Crop"]):::cyan -->|Miss| P2(["Pass 2 · Contrast<br/>Stretch (Sepia)"]):::blue
  P2 -->|Miss| P3(["Pass 3 · Edge Unsharp<br/>(5px Blur) + BP-OSD"]):::gold
  P3 -->|Extreme| P4(["Pass 4 · Dot-Gain<br/>BICM-ID + Potts"]):::mag
  P3 -->|Fast| P5(["Pass 5 · Spiral Radar<br/>sin(k)/k + FFT"]):::red
  P4 -->|Miss| P5

  P1 -->|OK| DONE(["Verified<br/>Byte-Exact"]):::green
  P2 -->|OK| DONE
  P4 -->|OK| DONE
  P5 -->|OK| DONE

  linkStyle 0,1 stroke:#ffd60a,stroke-width:2px
  linkStyle 2,4 stroke:#ea10cc,stroke-width:2px
  linkStyle 3 stroke:#ff9f0a,stroke-width:2px
  linkStyle 5,6,7,8 stroke:#30d158,stroke-width:2.5px
```

- **Burst SR (`burst.js`), `Qlyph Stream` (`qstream.js`) &amp; `Zero-Swatch v5`:** Multi-frame FFT super-resolution decodes `C8` down to `1.8 px/mod` (Edge) / `1.6 px/mod` (Node); `GF(256)` rateless fountains recover any $k$-symbol stream in $k+2$ arbitrary frames (`30%` frame drop OK); and optional `Zero-Swatch v5` (`+1.65%` capacity on crisp captures) trades off heavy `3.0 px` blur performance (`4–9/12` vs `12/12` with `2×2` swatches), keeping swatches default.

### Cryptographic Threat Model (`Qlyph-AUTH`)

`Qlyph-AUTH` ([nano.js](src/nano.js), [FORMAT.md](FORMAT.md#native-anti-forgery--anti-replay-envelopes-qlyph-auth)) prevents **offline payload tampering and unsigned/forged *quishing* stickers** via `LEB128`-length signatures with explicit `flags` (`HAS_EXP`, `HAS_NONCE`):

```text
0xE2 (ECDSA P-256 · Public / Fleet): [0xE2][flags:1B][keyId:4B][exp?:4B][nonce?:4B][len:LEB128][sig:64B][inner]
0xE1 (HMAC-SHA256 · Closed HSM):     [0xE1][flags:1B][keyId:2B][exp?:4B][nonce?:4B][len:LEB128][mac8:8B][inner]
```

```mermaid
---
config:
  themeVariables:
    actorBorder: "#00daf8"
    signalColor: "#00daf8"
    noteBorderColor: "#ffd60a"
    activationBorderColor: "#ea10cc"
---
sequenceDiagram
  participant M as Issuer Sticker
  participant A as Attacker Sticker
  participant R as Qlyph Offline Scanner

  rect rgba(48, 209, 88, 0.14)
    Note over M,R: Authenticated Flow (0xE2 ECDSA P-256)
    M->>R: Scan 0xE2 ("QLYPH-SIG-V2\0" || flags || keyId || inner)
    R-->>R: Lookup keyId + Verify exp/nonce + ECDSA P-256
    R-->>M: VERIFIED -> Display certified Issuer & domain
  end

  rect rgba(255, 69, 58, 0.14)
    Note over A,R: Rogue or Tampered Sticker Blocked
    A->>R: Scan unsigned / altered / rogue-keyId sticker
    R-->>R: Unknown keyId or invalid ECDSA signature
    R-->>A: BLOCKED (untrusted_key / invalid) before opening URI
  end
```

*(Security boundary: signatures stop forgery offline, whereas physical 1:1 cloning/sticker-swap of a genuine code requires binding a printed serial/fixture ID verified by the host app; `0xE1` 64-bit `mac8` provides $2^{-64}$ per-attempt forgery resistance requiring rate-limiting, so `0xE2` ECDSA P-256 is recommended for public/fleet use; `HAS_EXP` assumes a trusted device clock; CRL/OCSP revocation lives above the wire format.)*

---

## 8. Verification Matrix, Honest Limits & Adoption Roadmap

| Suite | Scope &amp; Parameters | Latest Verified Result | Provenance |
| :--- | :--- | :--- | :--- |
| **`web/check.py --full`** | `STRIP`, `NANO` (`EAN-13 auto C4` + `B&W c2`, `8–56 ppm`, Mirror/$D_4$, `5 px` blur, `AUTH`), `MACRO S1–S15` (`30%` bursts) | **`36 / 36 PASS`** | Headless Microsoft Edge |
| **`web/benchmark.py` &amp; `web/vectors.py`** | Multi-scale `2× JPEG 4:2:0` (`27×11..750×612`, `4.8–56.5 ppm`) + `7` deterministic optical conformance PNGs + `rANS` v1 SHA-256 pin | **`14 / 14 PASS` · `7 / 7 VERIFIED`** | Headless Microsoft Edge |
| **`Qlyph.html` &amp; `Qlyph-Lab.html` UI** | Live boot, `wasmReady: true`, Live Camera DOM, 360° Polar-Rose Radar (`31° vs 35° Δ4°`), all 4 Frontier interactive demos | **`0` console errors · `wasmReady: true`** | Headless Microsoft Edge V8 (real clock) |
| **WASM-SIMD `BP-OSD` &amp; `CA-SCLF`** | Built `Qlyph.html` `osdDecodeInternal` (`1.47 ms`, `30/30` bit-exact) + `polarDecodeSCLFlip` (`FER 0.136 → 0.056` on `NANO-1 C2`) | **`17.6–19.8×` OSD · `2.43×` lower Polar FER** | Headless Microsoft Edge V8 (real clock) |
| **Anti-Regression (`bench_antiregress.cjs`)** | Production hooks vs baseline `60×60` MACRO suite | **`0` regressions · density invariant** | Upstream Node 20 log (`maxlab/VERSUS-ANTIREFRESS.txt`) |
| **QR Head-to-Head (`bench_versus_qr`, `bench_numeric`)** | Same `6 px/mod` canvas vs `qrcode` + `jsqr` (URL/JSON/`EAN-13`) | **`2.9–4.7×` smaller · `blur3` MACRO/EAN ✓** *(vs `jsqr` baseline)* | Upstream Node 20 scripts + Edge `6 px/mod` |
| **Frontier Suite (`maxlab/bench_*.cjs`)** | Topology `β₁` + Tropical, Hermitian AG `F16/F256`, `Relay-BP`, Voronoi `E8/Λ24`, `BP-LSD`, `MPS`, `NB-LDPC`, `GUE`, `Holo`, `CDP`, `Projective` | **Measured live in Edge V8** *(honest limits &amp; negative results below)* | Edge V8 real clock + `maxlab/` |

### Lab-Only Mathematical Frontier Suite (`maxlab/` & `Qlyph-Lab`, Wire Format Unchanged)

The experimental research modules below live cleanly in `src/`, `web/lab.py`, and `maxlab/` behind strict **lab-only or gated decoder-fallback flags** (*"never worse"* rule, zero wire-format changes to [FORMAT.md](FORMAT.md)):

| Area | Module &amp; Bench | Measured Effect &amp; Honest Limits |
| :--- | :--- | :--- |
| **$\mathbb{Z}_2$ Persistent Homology + Tropical `(min,+)`** | `topology.js`, `bench_topology.cjs` | Exact planar Alexander-duality $\beta_1$ loop detection (`1` loop, persistence `220/255`) + Tropical min-plus curved rail tracer: recovers banana-warped `24 px`-deflected Qlyph frames at **`2.46 px` RMS error in `15.5 ms`**. |
| **Hermitian AG Codes (Hasse–Weil / Riemann–Roch)** | `agcode.js`, `bench_agcode.cjs` | Saturates Hasse–Weil bound (`64` affine pts on $\mathbb{F}_{16}$, **`4,096` affine pts on $\mathbb{F}_{256}$ = `16×` past RS/Cauchy wall $n \le 256$**); exact Riemann–Roch dim $k=m-g+1$. On `[512,320]` under `140/512` (`27.3%`) correlated burst: 7-stripe Cauchy `G=48` fails (`✗`), **unstriped Hermitian AG recovers 100% in `77.1 ms` (`✓`)**. |
| **Quantum QEC `Relay-BP + SCMS`** *(Negative Control)* | `relaybp.js`, `bench_relaybp.cjs` | IBM Quantum 2025 disordered spin-glass memory tested over `1,600` Edge V8 AWGN frames (`R=3/4, 5/6`): **`0` rescues** over plain BP (`31 ms/fail` vs `1.47 ms` WASM-OSD). Honest insight: classical girth-6 802.11n QC-LDPC waterfall failures are not symmetric QLDPC split-belief oscillations — kept Lab-only. |
| **Voronoi Shaping** (`E8`/`Λ24`, full rate) | `shaping.js`, `bench_shaping.cjs` | `1000/1000` lossless HNF roundtrip (`0` rate loss); NSM gain **`0.49–0.63 dB`** (`E8`) and **`0.87–0.96 dB`** ($\Lambda_{24}$ vs `1.53 dB` asymptotic limit); $\Lambda_{24}$ $\rho=2.5$ @12 dB beats PAM (`3.38e-3` vs `6.61e-3`). Multilevel OLED→camera only; not for binary print. |
| **Localized Statistics (`BP-LSD`)** | `lsd.js`, `bench_lsd.cjs` | Cluster mini-OSD (`qLDPC`); cuts JS OSD-2 cost `1.7–2.4×` (`68 → 29 ms`), whereas in production WASM-SIMD full OSD (`1.47 ms`) is faster than cluster JS (`~34 ms`), so `QLYPH_LSD_CFG.useInOsd = false` by default. |
| **MPS Tensor-Network Equalizer** | `tnet.js`, `bench_tnet.cjs` | Exact intra-row BCJR ($\chi=q^2$) + inter-row Potts exchange; cuts LLR MSE `34%` vs mean-field (`6.70` vs `10.18` at $\sigma=0.25$). Production gated fallback in `vision.js` rescues `blur 3.5` cleanly after pilot sign &amp; regression fixes. |
| **NB-QC-LDPC (`GF(4)` / `GF(8)`)** | `nbldpc.js`, `bench_nbldpc.cjs` | Reuses girth-6 QC base; `WHT` check-node BP gains **`~0.7 dB`** aligned and cuts `25°`-rotated `C4` FER (`0.55 → 0.00`) via `+0.082..0.174 b/mod` GMI gap. **Control on `C8` cube: `0.000` gap** (Cartesian product factorization). |
| **GUE / Log-Gas Anti-Moiré Pilots** | `gue.js`, `bench_gue.cjs` | $\beta=2$ Coulomb repulsion eliminates phyllotaxis Bragg spikes (`max S(k)=1.448` vs `2.284`, `S(0.5)=0.199` vs Poisson `0.685`). Spectral random-matrix statistics, *not* Riemann-zero LUTs in color tables. |
| **Holographic WHT + Fresnel Chirp** | `holo.js`, `bench_holo.cjs` | Orthogonal `P·(H_2D/√M)·D` (`7.8e-16` roundtrip err); `f=0.8` recovers `100%` at $\sigma=0.5$. Honest result: plain LDPC+erasure matches/beats spreading at equal $f$; value is arbitrary-crop geometry on OLED. |
| **CDP / Paper-PUF Anti-Cloning** | `cdp.js`, `bench_cdp.cjs` | High-frequency ADC→DAC copy-loss check (`original 0.971±0.005` vs `1:1 copy 0.784±0.008`, `d'=29.2`, `EER ≈ 0.3%` in simulated print/scan), verified offline inside `0xE2` ECDSA (`H_phys`). Needs real printer/scanner calibration. |
| **WASM / SIMD C99 Kernels** | `wasmcore.js`, `wasm/qlyph_core.wasm`, `bench_wasm.cjs` | C99 `wasm32 -msimd128` kernels (`4.6 KiB` embedded, heap `0x12000` safe above `.bss`/stack) + SWAR/LUT JS fallback: **`17.6–19.8×`** built-bundle OSD (`25.8–29.2 → 1.47 ms`), `WHT` `3.3–5.3×`, `GF256` `2.9×`, `minsum` `1.0–1.1×`. |
| **Projective Cross-Ratio Unwarp** | `projective.js`, `bench_projective.cjs` | `DLT + RANSAC + IRLS` on internal spiral nodes (`cross-ratio` err `2.0e-13`, `0.28–0.51 px` median with `35%` outliers): recovers tilted boards with **2 corners removed** (`0/12 → 12/12` affine, near-oracle under perspective). |

> [!IMPORTANT]
> **Roadmap Before Standardization:**
> 1. **Physical Camera &amp; Cross-Engine Benchmarks:** Capture multi-phone camera sets over real **`203/300 dpi` thermal and CMYK laser prints** directly against `ZXing-C++`, `zbarimg`, `libdmtx`, and `jabcode`, and add **Firefox (SpiderMonkey) &amp; WebKit (JavaScriptCore)** CI jobs alongside Edge V8 to verify cross-engine floating-point determinism.
> 2. **Full-Pipeline C99 / Rust WASM &amp; Native Reader SDK:** Extend `wasm/qlyph_core.c` beyond `gf2_rref`/`wht_f64`/`gf256` to cover `LDPC` BP + `Polar CA-SCLF` + homography sampling for sub-25 ms embedded scanner / mobile decode.
> 3. **Beachhead &amp; Live Deployment:** Enable GitHub Pages from `/docs` (`docs/index.html` + `docs/lab.html`) for instant HTTPS live-camera scanning, focusing adoption on niches where standard QR is structurally weak: **offline `0xE2`-authenticated anti-quishing labels** and **rateless screen-to-camera streaming**.

---

## 9. Reproducibility & Module Map

```sh
# Offline web builds (pure optical Core Profile v1 + Lab)
python web/build.py                   # -> dist/Qlyph.html (Studio + Live Camera + WASM-SIMD OSD + CA-SCLF)
python web/lab.py                     # -> dist/Qlyph-Lab.html (interactive optical & frontier math lab)

# Browser E2E test suites (Chromium / Microsoft Edge)
python web/check.py --full            # 36 end-to-end synthetic optical checks
python web/benchmark.py               # 14-case multi-scale 2x JPEG benchmark
python web/vectors.py                 # Generate & verify 7 deterministic optical conformance PNGs + rANS SHA-256 pin

# Node 20 maxlab bench
bash maxlab/run_all.sh                # Full Qlyph + QR/OSD/E8/Redesign/Frontier bench (needs Node >= 20; QR tests need qrcode, jsqr)
```

<details>
<summary><b>Module Map (<code>src/</code> &amp; <code>wasm/</code>)</b></summary>

| File | Responsibility | Scope |
| :--- | :--- | :--- |
| `core.js`, `ldpc.js`, `wasmcore.js`, `osd.js` | Envelope, `GF(256)` Cauchy MDS, `QC-LDPC`, WASM SIMD RREF (`wasm/qlyph_core.wasm`) + SWAR `BP-OSD` | Core Profile v1 |
| `polar.js`, `autpolar.js`, `grand.js`, `nano.js`, `rans.js` | `CA-SCL (L=8)`, Critical-Set `CA-SCLF`, `ORBGRAND`, `NANO`/`STRIP`, hash-pinned `rANS 0x04`, `AUTH` | Core Profile v1 |
| `raster.js`, `vision.js`, `tnet.js`, `spiralradar.js`, `logpolar.js` | Spirals &amp; $D_4$ rendering, fast 5-pass unmix/Wiener/Turbo, gated MPS EQ, motion radar &amp; cylinder unwarp | Core Profile v1 |
| `superposition.js`, `qstream.js`, `burst.js` | Broadcast superposition, rateless fountain stream + vernier, multi-shot burst SR | Optional Profile |
| `lattice.js`, `costas.js`, `cazac.js`, `riesz.js`, `redesign.js` | `D6` (`opt`) + `E8`/`Leech` Construction A, `Costas p=47`, `CAZAC 2D`, `Riesz`, `pilot flat-field` | `D6` opt · rest Lab |
| `topology.js`, `agcode.js`, `relaybp.js` | $\mathbb{Z}_2$ Persistent Homology + Tropical rail tracer, Hermitian AG codes ($\mathbb{F}_{16}/\mathbb{F}_{256}$), `Relay-BP` | Lab (`Qlyph-Lab` &amp; `maxlab/`) |
| `shaping.js`, `lsd.js`, `nbldpc.js`, `holo.js`, `cdp.js`, `gue.js`, `projective.js` | Voronoi shaping, `BP-LSD`, `NB-QC-LDPC GF(4/8)`, holographic WHT, `CDP/PUF`, `GUE` pilots, cross-ratio unwarp | Lab (`Qlyph-Lab` &amp; `maxlab/`) |

</details>

---

## 10. References & Citation

1. M. Viazovska, *The sphere packing problem in dimension 8*, Annals of Mathematics **185** (2017).
2. J. H. Conway &amp; N. J. A. Sloane, *Sphere Packings, Lattices and Groups*, Springer, 1999.
3. J. Leech, *Notes on sphere packings*, Canadian J. Math. **19** (1967).
4. M. J. E. Golay, *Notes on digital coding*, Proc. IRE **37** (1949).
5. G. D. Forney, *Multidimensional constellations — Part II: Voronoi constellations*, IEEE JSAC **7** (1989).
6. R. L. Welch, *Construction of permutation arrays*, IEEE Trans. Inform. Theory **20** (1974).
7. J. P. Costas, *A study of a class of detection waveforms having nearly ideal range–Doppler ambiguity properties*, Proc. IEEE **72** (1984).
8. D. C. Chu, *Polyphase codes with good periodic correlation properties*, IEEE Trans. Inform. Theory **18** (1972).
9. M. Felsberg &amp; G. Sommer, *The monogenic signal*, IEEE Trans. Signal Processing **49** (2001).
10. R. G. Gallager, *Low-density parity-check codes*, IRE Trans. Inform. Theory **8** (1962).
11. T. Richardson &amp; R. Urbanke, *Modern Coding Theory*, Cambridge University Press, 2008.
12. M. P. C. Fossorier &amp; S. Lin, *Soft-decision decoding of linear block codes based on ordered statistics*, IEEE Trans. Inform. Theory **41** (1995).
13. J. Duda, *Asymmetric numeral systems*, arXiv:0902.0271 (2009); F. Giesen, *rANS notes* (2014).
14. D. J. C. MacKay, *Fountain codes*, IEE Proc. Commun. **152** (2005); A. Shokrollahi, *Raptor codes*, IEEE Trans. Inform. Theory **52** (2006).
15. T. M. Cover, *Broadcast channels*, IEEE Trans. Inform. Theory **18** (1972).
16. T. Hillmann et al., *Localized statistics decoding for quantum LDPC codes* (`BP-LSD`), arXiv:2406.18655 (2024).
17. I. Dumitriu &amp; A. Edelman, *Matrix models for beta ensembles*, J. Math. Phys. **43** (2002); S. Torquato, *Hyperuniform states of matter*, Phys. Rep. **745** (2018).
18. G. D. Forney &amp; L.-F. Wei, *Multidimensional constellations — Part I: Introduction, figures of merit, and generalized cross constellations*, IEEE JSAC **7** (1989).
19. R. Hartley &amp; A. Zisserman, *Multiple View Geometry in Computer Vision*, Cambridge University Press, 2004.
20. L. Chandesris, V. Savin &amp; D. Declercq, *Dynamic-SCFlip decoding of polar codes*, IEEE Trans. Commun. **66** (2018).
21. M. Geiselhart et al., *Automorphism ensemble decoding of Reed–Muller and polar codes*, IEEE Trans. Commun. **69** (2021).
22. H. Edelsbrunner &amp; J. Harer, *Computational Topology: An Introduction*, AMS, 2010; D. Maclagan &amp; B. Sturmfels, *Introduction to Tropical Geometry*, AMS, 2015.
23. V. D. Goppa, *Codes on algebraic curves*, Soviet Math. Dokl. **24** (1981); H. Stichtenoth, *Algebraic Function Fields and Codes*, 2nd ed., Springer, 2009.
24. T. Müller et al. (IBM Quantum), *Improved belief propagation is sufficient for real-time decoding of quantum memory* (`Relay-BP`), arXiv:2506.01779 (2025).

```bibtex
@software{qlyph2026,
  title  = {Qlyph: An Open Self-Adapting Optical Matrix Architecture with
            Lattice-Coded Modulation and Algebraic Decoding},
  author = {noire342},
  year   = {2026},
  url    = {https://github.com/noire342/Qlyph},
  note   = {Apache-2.0. Pure-JS + WASM-SIMD reference implementation and reproducible benchmarks.}
}
```

## License

Apache-2.0. Maintained at `noire342/Qlyph` (formerly `noire342/beyond-code`); modifications marked, `NOTICE` preserved. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
