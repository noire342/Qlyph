<div align="center">

<img src="docs/qlyph-hero.svg" alt="Qlyph — Unified Optical Code" width="880"/>

<p>
  <img src="docs/qlyph-pills.svg" alt="Qlyph Core Capabilities: Polar CA-SCLF, QC-LDPC N=1944, CMYK D6 Lattice, Static rANS 0x04, Edge CI 36/36 PASS, Auth ECDSA P-256" width="880"/>
</p>

# Qlyph: A Self-Adapting Optical Matrix Architecture with Lattice-Coded Modulation, Dual-Regime Soft Algebraic Decoding, and Chiral Pilot Geometry

*Technical Monograph & Reference Implementation · Normative Wire Specification: **[FORMAT.md](FORMAT.md)** (`QLYPH-SPEC-V1`)*

<p>
  <a href="#abstract">Abstract</a> &nbsp;&middot;&nbsp;
  <a href="#1-introduction-optical-channel-model--contributions">I. Introduction</a> &nbsp;&middot;&nbsp;
  <a href="#2-system-architecture--conformance-profiles">II. Architecture</a> &nbsp;&middot;&nbsp;
  <a href="#3-information-theoretic-density-finite-blocklength-bounds--qr-evaluation">III. Density &amp; Bounds</a> &nbsp;&middot;&nbsp;
  <a href="#4-projective-acquisition-chiral-d4-symmetry-breaking--pilot-geometry">IV. Geometry</a> &nbsp;&middot;&nbsp;
  <a href="#5-colorimetric-physics-euclidean-lattices--broadcast-superposition">V. Physics &amp; Lattices</a> &nbsp;&middot;&nbsp;
  <a href="#6-zero-overhead-rans-entropy-coding--dual-regime-soft-fec">VI. Entropy &amp; FEC</a> &nbsp;&middot;&nbsp;
  <a href="#7-complexity-gated-vision-cascade-streaming--cryptographic-auth">VII. Decoder &amp; AUTH</a> &nbsp;&middot;&nbsp;
  <a href="#8-mathematical-frontier-laboratory--negative-results">VIII. Frontier Lab</a> &nbsp;&middot;&nbsp;
  <a href="#9-empirical-verification-threats-to-validity--standardization-roadmap">IX. Evaluation</a> &nbsp;&middot;&nbsp;
  <a href="#10-reproducibility-module-map--references">X. References</a>
</p>

<p>
  <b>Executable Single-File Artifacts (100% Offline, Zero Network Calls):</b>
  <a href="https://noire342.github.io/Qlyph/">Qlyph Studio (Live Camera + ECDSA)</a> &nbsp;&middot;&nbsp;
  <a href="https://noire342.github.io/Qlyph/lab.html">Qlyph Optical &amp; Mathematical Lab</a>
</p>

</div>

---

## Abstract

Classical two-dimensional optical matrix symbologies—including ISO/IEC 18004 (QR Code), ISO/IEC 16022 (DataMatrix), and ISO/IEC 23634 (JAB Code)—decouple spatial finder geometry, colorimetric channel estimation, source compression, and hard-decision or unconcatenated forward error correction (FEC). On real print–display–camera channels degraded by anisotropic defocus/motion point-spread functions (PSFs), nonlinear subtractive-ink dot gain, spatially varying illumination, `4:2:0` chroma subsampling, mirror reflections, and localized burst occlusions, this separation forfeits `2–3 dB` of soft-decision coding gain, suffers Lempel–Ziv dictionary expansion on short structured identifiers (`< 80 B`), and provides no native cryptographic defense against physical sticker-overlay tampering (*quishing*).

We present **Qlyph**, an open, strictly optical 2D matrix architecture spanning sub-centimeter retail ribbons (`STRIP`, `27×11`–`47×11`), short structured micro-tags (`NANO`, `17×17`–`37×37`), multi-kilobyte resilient boards (`MACRO`, `60×60`–`750×612`, up to `~125 KiB` compressed payload), two-layer degraded broadcast modulation (`Superposition`), and rateless screen-to-camera optical fountains (`Qlyph Stream`). *(All former non-optical `Dense PNG` steganographic modes have been excised so the specification defines exclusively printable/scannable optical symbols under a frozen **Core Profile v1**.)* Qlyph unifies seven signal-processing and coding mechanisms:
1. **Chiral $D_4$ perimeter framing** paired with coset-masked `RM(16,5)` (`0x0b24`) and versioned `Golay(24,12)` (`ver = 2`) headers, breaking all `8` dihedral symmetries (4 rotations $\times$ 2 reflections) and reconstructing single-corner tears from 5-gon convex hulls;
2. **Multi-role logarithmic Fibonacci spiral pilots** $r(\theta)=r_0\varphi^{2\theta/\pi}$ (`6.43%` of tile modules, zero additional finder overhead) simultaneously driving IRLS homography snapping, Huber-weighted 2D Wiener MMSE equalization, log-polar frameless lock, 360° structure-tensor motion-blur estimation, and $\sin(k)/k$ cylindrical surface unwarping;
3. **Pure-ink CMYK regular-tetrahedron (`C4`)** modulation ($\Delta d^2_{\min} = +3.01\text{ dB}$ over cubic neighbors, reserving Ceramic Pearl `#F8FAFE` exclusively for geometric alignment) and optional **`D6` checkerboard lattice set-partitioning** (`~+1.3 dB` measured pre-LDPC gain);
4. **Zero-header shared-corpus `rANS` micro-compression (`tag 0x04`)**, cryptographically pinned by `SHA-256`, outperforming raw Deflate on `10/10` benchmark short URIs/JSON payloads with dynamic fallback on incompressible inputs;
5. **Length-adapted soft algebraic FEC**: `CRC-16-CCITT` Polar codes ($N \in [128, 2048]$, rate $5/8$) decoded via `SC` $\to$ `CA-SCL (L=8)` $\to$ **Critical-Set Dynamic `CA-SCLF`** (**`2.43×` lower FER** on `NANO-1 C2` in `10.0 ms/fail`), transitioning at $N = 1944$ to girth-6 IEEE 802.11n-class **`QC-LDPC`** backed by **WebAssembly-SIMD Ordered Statistics Decoding (`BP-OSD` in `1.47 ms`, `17.6–19.8×` speedup)**, a gated **1D Matrix-Product-State (`MPS`) row-BCJR equalizer**, and striped `GF(256)` Cauchy MDS (`G = 48`) under 2D coprime Kronecker interleaving;
6. **Domain-separated `Qlyph-AUTH` envelopes** (`0xE2` `ECDSA P-256` and `0xE1` `HMAC-SHA256-64`) with orthogonal expiration (`HAS_EXP`) and stateful anti-replay (`HAS_NONCE`) flags; and
7. **A reproducible frontier research laboratory (`Qlyph-Lab` & `maxlab/`)** investigating $\mathbb{Z}_2$ cubical persistent homology ($\beta_0/\beta_1$) + tropical $(\mathbb{R},\min,+)$ curved rail tracing, Hermitian algebraic-geometry codes saturating the Hasse–Weil bound (`4,096` affine points over $\mathbb{F}_{256}$), full-rate `E8`/Leech $\Lambda_{24}$ Voronoi shaping, `NB-QC-LDPC`, hyperuniform Ginibre Coulomb log-gas pilots, and **honest negative results** (such as quantum QEC `Relay-BP` yielding `0/1,600` rescues on girth-6 classical QC-LDPC). Under a strict *"never worse"* engineering invariant, no research mechanism enters Core Profile v1 without a verified end-to-end gain.

**Index Terms—** *Optical matrix symbologies, lattice-coded modulation, CMYK colorimetry, 5G polar codes, dynamic SC-flip decoding, quasi-cyclic LDPC, ordered statistics decoding (OSD), WebAssembly SIMD, range asymmetric numeral systems (rANS), persistent homology, tropical geometry, Hermitian algebraic-geometry codes.*

---

## 1. Introduction, Optical Channel Model & Contributions

### 1.1 Mathematical Formulation of the Print–Display–Camera Channel

Let $\mathbf{C} : \Omega \to \mathcal{A} \subset [0,1]^3$ denote an ideal continuous 2D color matrix symbol defined over planar domain $\Omega = [0, W_g) \times [0, H_g)$. When rendered onto paper (subtractive CMYK halftone at $203\!-\!600\;\text{dpi}$) or an emissive display and captured by a handheld camera sensor, the observed discrete RGB frame $\mathbf{I}[m,n] \in \{0,\dots,255\}^3$ obeys the composite non-linear spatio-chromatic channel:

```math
\mathbf{I}(\mathbf{x}) = \mathcal{Q}_{4:2:0}\!\left( \mathcal{W}_{\Psi}\!\Big( \big(h_{\text{PSF}} * [\mathbf{A}(\mathbf{u})\,\Phi_{n}(\mathbf{C}(\mathbf{u})) + \mathbf{b}(\mathbf{u})]\big)(\mathbf{u}) \Big) + \boldsymbol{\eta}(\mathbf{x}) \right)
```

where each operator introduces a distinct failure mechanism for conventional barcode decoders:

1. **Nonlinear Ink Reflectance $\Phi_{n}$ (Yule–Nielsen Optical Dot Gain):** Subsurface photon scattering in paper fibers curves subtractive reflectance according to $R_{\text{eff}} = R_{\text{lin}}^{1/n}$ ($n \in [1.4, 3.0]$), distorting Euclidean decision boundaries if unmixed directly in gamma-encoded sRGB.
2. **Spatially Varying Illumination & Spectral Crosstalk $(\mathbf{A}(\mathbf{u}), \mathbf{b}(\mathbf{u}))$:** Non-uniform ambient lighting (diagonal shadows $\times 0.4$, specular flash glare) and sensor CFA dye overlap couple the R, G, and B planes via a locally varying $3 \times 4$ affine tensor.
3. **Anisotropic Optical Blur $h_{\text{PSF}}$:** Defocus and linear camera motion convolve adjacent modules, creating severe 2D inter-symbol interference (ISI) that collapses hard-threshold binarizers well before channel capacity vanishes.
4. **Non-Euclidean Geometric Warp $\mathcal{W}_{\Psi}$:** Perspective tilt ($\Psi \in \text{PGL}(3,\mathbb{R})$), cylindrical label curvature ($u' = R\sin(u/R)$), front-camera mirror reflection ($\det \mathbf{J}_{\Psi} < 0$), and physical corner tears violate planar three-bullseye affine assumptions.
5. **Chroma Subsampling $\mathcal{Q}_{4:2:0}$ & Heteroscedastic Noise $\boldsymbol{\eta}$:** Standard JPEG `4:2:0` compression decimates `Cb`/`Cr` resolution by $2\times$ along both axes, directly attacking naive 8-color (`C8`) cube constellations at low pixel pitches ($\text{px/mod} < 4$).

### 1.2 Summary of Architectural & Algorithmic Contributions

Table I summarizes Qlyph's technical mechanisms, their information-theoretic or geometric role, verified empirical effect, and normative conformance status in **[FORMAT.md](FORMAT.md)**.

| # | Mechanism & Reference Module | Protocol Layer | Verified Mathematical / Empirical Effect | Conformance Tier |
| :---: | :--- | :--- | :--- | :--- |
| **1** | Chiral $D_4$ rail + versioned `RM(16,5)` / `Golay(24,12)` (`raster.js`, `polar.js`) | Acquisition | Trivial stabilizer $\text{Stab}_{D_4}(\mathcal{F})=\lbrace e \rbrace$ (resolves all 8 rotation/mirror states); 5-gon torn-corner recovery; `ver=2` + 14 reserved RM codepoints | **Core Profile v1** |
| **2** | Logarithmic Fibonacci spiral pilots $r(\theta)=r_0\varphi^{2\theta/\pi}$ (`raster.js`, `vision.js`, `spiralradar.js`) | Channel Est. & Sync | Zero extra finder area beyond `6.43%` channel pilots; IRLS mesh snap, Huber-Wiener MMSE, log-polar lock, 360° blur tensor, $\sin(k)/k$ cylinder unwarp | **Core Profile v1** |
| **3** | Pure-ink CMYK regular tetrahedron `C4` (`raster.js`, `vision.js`) | Modulation | Inscribed simplex in $[-1,+1]^3$: $d^2_{\min}=8$ vs $4$ (**$+3.01\text{ dB}$**), parity closure $t_R = t_G t_B$, Ceramic Pearl `#F8FAFE` reserved for spiral geometry | **Core Profile v1** |
| **4** | `C4`-first numeric routing (`nano.js`) | Routing | `EAN-13` (`7 B`) routes to `17×17 C4` (`289` vs QR `441` mod), surviving `blur3` at `6 px/mod` where `17×17 B&W` fails ISI | **Core Profile v1** |
| **5** | Hash-pinned zero-header `rANS` micro-model (`tag 0x04`, `rans.js`) | Source Coding | `0 B` transmitted table (`SHA-256` pinned); beats Deflate on `10/10` short structured strings (`URL-60 → 28 B`, `JSON-80 → 26 B`) with dynamic fallback | **Core Profile v1** |
| **6** | Polar `CA-SCL (L=8)` + **Critical-Set Dynamic `CA-SCLF`** (`polar.js`, `autpolar.js`) | Short-Block FEC | Rate $5/8$, $N\in[128,2048]$: cuts `NANO-1 C2` FER **`0.136 → 0.056` (`2.43×`, `10.0 ms/fail`)** & `NANO-2 C4` **`0.056 → 0.028` (`2.00×`)** vs `0` for `ORBGRAND-2k`; verifies $\lvert\text{Aut}_{\text{LTA}}\rvert \ge 8$ SC-absorption | **Core Profile v1** |
| **7** | `QC-LDPC (N=1944)` + **`WASM-SIMD BP-OSD`** + 2D Coprime Cauchy MDS (`ldpc.js`, `osd.js`, `wasmcore.js`) | Long-Block FEC | Girth $\ge 6$ layered min-sum + `v128` SIMD RREF & 8-bit Four-Russians LUT (**`1.47 ms`** OSD, **`17.6–19.8×`** vs legacy JS); `G=48` `GF(256)` stripes disperse `30%` 2D bursts | **Core Profile v1** |
| **8** | Gated 1D **MPS Tensor-Network EQ** (`tnet.js`) + Complexity-Gated Vision (`vision.js`) | Equalization / Vision | Row-BCJR ($\chi=q^2$) cuts LLR MSE `34%` and rescues `blur 3.5`; downsampled integral + exact-ML Golay + Shannon pilot cutoffs power live `getUserMedia` scanning | **Core Profile v1** |
| **9** | Domain-separated `Qlyph-AUTH` (`0xE2` ECDSA P-256, `0xE1` HMAC) (`nano.js`) | Cryptography | Offline URI/payload anti-forgery (*anti-quishing*) with `LEB128` lengths and independent `HAS_EXP` / `HAS_NONCE` flags | `0xE2` Core · `0xE1` Opt. |
| **10** | `D6` Set-Partitioning, `Superposition`, `Qlyph Stream` + 64-Phase Vernier | Optical Extensions | `~+1.3 dB` pre-LDPC BER (`D6`); `1.10 b/mod` near/far Cover broadcast; $k+2$ rateless screen-to-camera streaming (`30%` drop OK) | **Optional Profile** |
| **11** | **$\mathbb{Z}_2$ Persistent Homology ($\beta_0/\beta_1$) + Tropical `(min,+)`** (`topology.js`) | Algebraic Topology | Planar Alexander-duality $\beta_1$ loop persistence (`220/255`) + min-plus geodesic rail tracer (**`2.46 px` RMS in `15.5 ms`** on `24 px` banana warp) | **Lab (`Qlyph-Lab`)** |
| **12** | **Hermitian Algebraic-Geometry Codes** (`agcode.js`) | Algebraic Geometry | Saturates Hasse–Weil (`64` pts on $\mathbb{F}_{16}$, **`4,096` pts on $\mathbb{F}_{256}$**, `16×` RS limit); `[512,320]` survives `140/512` (`27.3%`) burst in **`77.1 ms`** where 7-stripe Cauchy fails | **Lab (`Qlyph-Lab`)** |
| **13** | **Quantum QEC `Relay-BP + SCMS`** (`relaybp.js`) & Frontier Suite (`shaping`, `lsd`, `nbldpc`, `gue`, `holo`, `cdp`, `projective`) | Negative Control & Lab | `Relay-BP` tested across `1,600` V8 frames: **`0` rescues** over plain BP on girth-6 classical QC-LDPC (`31 ms/fail` vs `1.47 ms` WASM-OSD); full reproducible controls in §8 | **Lab (`Qlyph-Lab`)** |

---

## 2. System Architecture & Conformance Profiles

Figure 1 illustrates the deterministic end-to-end routing architecture. Payloads up to `234 B` enter the low-latency micro-regime (`NANO` / `STRIP`, Polar `CA-SCL + CA-SCLF`), whereas larger payloads (`235 B` to `~125 KiB` compressed, up to `24 MiB` raw archive input) enter the concatenated macro-regime (`MACRO`, `QC-LDPC + WASM-SIMD BP-OSD + Cauchy MDS`).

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

  IN(["Input Payload<br/>EAN / URI / JSON / File"]):::slate --> PACK{"Payload Router"}:::gold

  subgraph MICRO ["Level 1 · Core Profile v1 (Micro)"]
    direction LR
    ENC1(["rANS 0x04 / Base-10<br/>+ Qlyph-AUTH 0xE2"]):::cyan --> FEC1(["Polar CA-SCL + CA-SCLF<br/>+ Chiral RM(16,5)"]):::cyan
    FEC1 --> NANO(["NANO 17x17..37x37<br/>(Opt: STRIP 27x11..47x11)"]):::cyanHi
  end

  subgraph MACRO_G ["Level 1 · Core Profile v1 (Macro)"]
    direction LR
    ENC2(["Brotli-11 / Nested FEC<br/>+ SHA-256 Envelope"]):::mag --> FEC2(["QC-LDPC + WASM BP-OSD<br/>+ Cauchy MDS G=48"]):::mag
    FEC2 --> MACRO(["MACRO 60x60..750x612<br/>C2 / C4 / C8"]):::magHi
  end

  subgraph EXT_G ["Level 2 · Optional Optical Extensions"]
    direction LR
    EXT(["Qlyph Stream Fountain<br/>Superposition / D6 / v5"]):::blue
  end

  PACK -->|"<= 234 B"| ENC1
  PACK -->|"235 B .. 125 KiB"| ENC2
  PACK -->|"Screen -> Camera"| EXT

  style MICRO fill:#081624,stroke:#00daf8,stroke-width:1.5px,color:#00daf8
  style MACRO_G fill:#1e0a24,stroke:#ea10cc,stroke-width:1.5px,color:#ea10cc
  style EXT_G fill:#09152b,stroke:#0a84ff,stroke-width:1.5px,color:#0a84ff

  linkStyle 0 stroke:#94a3b8,stroke-width:2px
  linkStyle 1,2,5 stroke:#00daf8,stroke-width:2.5px
  linkStyle 3,4,6 stroke:#ea10cc,stroke-width:2.5px
  linkStyle 7 stroke:#0a84ff,stroke-width:2.5px
```

> [!NOTE]
> **Minimal Core Interoperability & Zero-Dependency Execution:** Following the lesson of ISO/IEC 18004 (where adoption requires a compact, immutable reader core), **Level 1 Core Profile v1** ([FORMAT.md](FORMAT.md)) freezes exclusively `NANO`, `MACRO`, `rANS 0x04` (`SHA-256 = 0e72b7df159f17be…`), and `ECDSA 0xE2`. All extensions (`STRIP`, `0xE1`, `Stream`, `Superposition`, `D6`, `Zero-Swatch`) are isolated in Level 2, and all research modules (`Qlyph-Lab`) have **zero wire footprint**. `Qlyph Studio` (`docs/index.html`) bundles Brotli WASM, WebCrypto, WebAssembly SIMD `BP-OSD`, and live `getUserMedia` camera scanning into a single offline HTML file; `Qlyph Lab` (`docs/lab.html`) runs entirely without `crypto.subtle` or `CompressionStream` so it executes deterministically even inside sandboxed iframes and headless runners.

---

## 3. Information-Theoretic Density, Finite-Blocklength Bounds & QR Evaluation

### 3.1 Normalized Areal Efficiency ($\text{mod}^2 / \text{Byte}$) & Quiet-Zone Sensitivity

Comparing 2D symbologies by raw pixel count without normalizing simultaneously for **net payload bytes $B$**, **error-correction capability**, and **mandatory quiet-zone (QZ) perimeter** produces misleading claims. Define the **active** and **total** normalized module areas per payload byte:

```math
\alpha_{\text{act}} = \frac{A_{\text{act}}}{B} \;\left[\frac{\text{mod}^2}{\text{B}}\right], \qquad \alpha_{\text{tot}}(m_{\text{QZ}}) = \frac{(W_{\text{act}} + 2 m_{\text{QZ}})(H_{\text{act}} + 2 m_{\text{QZ}})}{B} \;\left[\frac{\text{mod}^2}{\text{B}}\right], \qquad \eta = \frac{8}{\alpha} \;\left[\frac{\text{net bits}}{\text{mod}^2}\right]
```

Table II evaluates Qlyph against ISO/IEC 16022 (DataMatrix ECC200), ISO/IEC 18004 (QR Code), and ISO/IEC 23634 (JAB Code) under both active-matrix and quiet-zone-inclusive metrics.

| Symbology & Tier | Active Matrix $A_{\text{act}}$ ($\text{mod}^2$) | Standard Quiet Zone $m_{\text{QZ}}$ | Total Footprint $A_{\text{tot}}$ ($\text{mod}^2$) | Net Payload $B$ (Bytes) | **$\alpha_{\text{act}}$ / $\alpha_{\text{tot}}$ ($\text{mod}^2/\text{B}$)** | Information-Theoretic & Physical Assessment |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **DataMatrix ECC200 `12×12`** | `12×12` (`144`) | `1.0` mod (`14×14`) | `196` | `5` *(+7 RS B)* | **`28.8` / `39.2`** | Compact L-finder hard-decision $\text{RS}(12,5)$ over $\mathbb{F}_{2^8}$. |
| **DataMatrix ECC200 `16×16`** | `16×16` (`256`) | `1.0` mod (`18×18`) | `324` | `12` *(+12 RS B)* | **`21.3` / `27.0`** | **Outperforms `Qlyph NANO-1 B&W`** in monochrome $\text{mod}^2/\text{B}$ because it omits soft channel pilots (`17`) and RGB swatches (`8`). |
| **QR Code V1-L** *(~7% ECC)* | `21×21` (`441`) | `4.0` mod (`29×29`) | `841` | `19` *(byte mode)* | **`23.2` / `44.3`** | Low-redundancy hard-decision RS; 3 finders consume `38%` of active area. |
| **QR Code V1-H** *(~30% ECC)* | `21×21` (`441`) | `4.0` mod (`29×29`) | `841` | `9` *(byte mode)* | **`49.0` / `93.4`** | Resilience tier comparable to `NANO-1` rate-$5/8$ Polar: **`NANO-1 B&W` is `1.64×` denser active-vs-active** (`30.0` vs `49.0`). |
| **`Qlyph NANO-1` B&amp;W (`C2`)** | `15.48×15.48` (`240`) | `0.76` built-in (`17×17`) | `289` | `8` *(Polar $5/8$)* | **`30.0` / `36.1`** | `2.59×` smaller than QR V1-H at native `0.76`-mod QZ. Adding `2` external mod (`21²=441 → 55.1`) or **equalized `4.0`-mod QZ (`23.48²=551 → 68.9 mod²/B`)** yields **`1.36×` total** (`1.64×` active). |
| **`Qlyph NANO-1` CMYK (`C4`)** | `15.48×15.48` (`240`) | `0.76` built-in (`17×17`) | `289` | `18` *(joint $2N$)* | **`13.3` / `16.1`** | `+3.01 dB` CMYK simplex + `rANS 0x04` fits GitHub URLs (`17 B`), Robot JSON (`14 B`), and `EAN-13` (`blur3` OK) in `17×17`. |
| **QR Code V40-L** *(~7% ECC)* | `177×177` (`31,329`) | `4.0` mod (`185×185`) | `34,225` | `2,953` | **`10.6` / `11.6`** | Asymptotic monochrome QR ceiling ($\eta_{\text{act}} = 0.754\;\text{b/mod}$). |
| **JAB Code C8** *(ISO/IEC 23634)* | `~3 b/mod` raw | `0–2` mod | varies | $\eta \approx 1.35\!-\!1.75$ b/m | **`4.6–5.9` total** | 8-color LDPC standard (rates `0.45–0.65`). At equal 8-color depth, Qlyph's net density gain is **`~20–35%`** (not `20×`), driven by `8.13%` tile overhead, Wiener/Turbo ISI, and Cauchy MDS. |
| **`Qlyph MACRO` C8** *(Rates $2/3..5/6$)* | `58×58` .. `748×610` | `1.0` outer + `1.6` moat | `3,600` .. `459,000` | $\eta = 1.14\!-\!1.95$ b/m | **`4.1–7.0` total** | Concatenated `QC-LDPC + WASM BP-OSD` + `G=48` Cauchy MDS (`≥ 2×1` boards; `1×1` is inner-LDPC-only) up to `~125 KiB`. |

### 3.2 Finite-Blocklength Coding Analysis (Polyanskiy–Poor–Verdú Normal Approximation)

To justify Qlyph's **dual-regime FEC transition** between short micro-symbols ($N \in [128, 2048]$) and macro-tiles ($N = 1944$), recall the Polyanskiy–Poor–Verdú (PPV) finite-blocklength normal approximation [25] for the maximal achievable rate $R^*(N, \varepsilon)$ at blocklength $N$ and frame error rate (FER) $\varepsilon$ over the binary-input AWGN (BI-AWGN) channel at SNR $\gamma$:

```math
R^*(N, \varepsilon) = C_{\text{BI}}(\gamma) - \sqrt{\frac{V_{\text{BI}}(\gamma)}{N}}\,Q^{-1}(\varepsilon) + \frac{\log_2 N}{2N} + O\!\left(\frac{1}{N}\right)
```

where $C_{\text{BI}}(\gamma)$ is the binary-input Shannon capacity and $V_{\text{BI}}(\gamma)$ is the channel dispersion.

- **Why Polar + `CA-SCLF` Dominates $N \in [128, 512]$:** At $N = 128..256$, sparse-graph belief propagation suffers from short cycles ($\text{girth} \le 4$) and severe finite-length dispersion penalty $\propto N^{-1/2}$. Concatenating a `16`-bit `CRC-16-CCITT` outer detector with Arıkan's $F^{\otimes n}$ polarization kernel and **Critical-Set Dynamic `CA-SCLF`** (`autpolar.js`) directly targets finite-length minimum-distance errors alongside channel polarization, cutting `NANO-1 (128, 80)` FER by **`2.43×`** over `CA-SCL L=8` (§6.2).
- **Why Girth-6 `QC-LDPC` + `BP-OSD` Dominates $N = 1944$:** For Qlyph's four `MACRO` rates $R \in \{1/2, 2/3, 3/4, 5/6\}$, the asymptotic BI-AWGN Shannon limits $E_b/N_0$ are **`0.19 / 1.06 / 1.63 / 2.36 dB`**. At $N = 1944$ and $\varepsilon = 2\times 10^{-3}$ ($R = 5/6$), the PPV finite-blocklength bound sits near **`~1.71 dB`** ($E_s/N_0$) / **`~2.50 dB`** ($E_b/N_0$); Qlyph's layered min-sum decoder achieves $\text{FER} = 2.0\times 10^{-3}$ at **`3.70 dB`** ($1.34\text{ dB}$ above asymptotic Shannon capacity and `~1.2 dB` above the PPV bound, with **zero observed error floor across `64,500` frames at `4.2–5.2 dB`**)—matching theoretical performance for low-complexity hardware-implementable quasi-cyclic codes without custom irregular degree distributions.

### 3.3 Empirical Head-to-Head vs Real `QR` (`qrcode` + `jsqr` at `6 px/mod`)

Table III reports controlled head-to-head experiments (`maxlab/bench_versus_qr.cjs`, `maxlab/bench_numeric.cjs`) rendering both Qlyph and standard ISO/IEC 18004 QR (`qrcode`) at identical module pitch (`6 px/mod`) and subjecting the resulting rasters to identical AWGN ($\sigma$), isotropic Gaussian PSF (`blur`), and `2×` downsampling (`down2`) prior to blind decoding (`scanPixels` vs `jsqr`).

| Test Payload | QR-L ($A_{\text{act}}$) | QR-M ($A_{\text{act}}$) | QR-H ($A_{\text{act}}$) | **Qlyph Active Symbol** | Blind Decode Outcome at `6 px/mod` (QR-M `jsqr` vs Qlyph) |
| :--- | :---: | :---: | :---: | :--- | :--- |
| **URL Query (`72 ch`)** | `33²` (`1,089`) | `37²` (`1,369`) | `49²` (`2,401`) | **`17×17 C4` (`289`) — `4.74×` smaller vs QR-M** | Clean / `σ40` / `blur2` / `down2`: both ✓ · **`blur3`:** QR-M ✗, **Qlyph MACRO ✓** |
| **Robot JSON (`38 ch`)** | `29²` (`841`) | `29²` (`841`) | `37²` (`1,369`) | **`17×17 C4` (`289`) — `2.91×` smaller** | Clean / `σ40` / `blur2`: both ✓ · **`blur3`:** QR-M ✗, **Qlyph NANO ✓** |
| **URL `60 ch` / JSON `80 B` / UUID** | `33²–37²` | `33²–37²` | `41²–49²` | **`21×21 C4` (`441`)** | Consistent **`2.47–4.39×`** active area reduction across all structured payloads |
| **EAN-13 (`13 digits`)** | `21²` (`441`) | `21²` (`441`) | `21²` (`441`) | **`17×17 C4` (`289`) — `1.53×` smaller** | Edge `6 px/mod`: `NANO B&W` fails `blur3`; **`NANO C4` passes `clean/σ30/blur2/blur3`** (`STRIP 27×11 C4` also passes `down2`; `NANO C4` fails `51 px` integer-box `down2` in Edge while Node bilinear-offset passes) |

> **Methodological Scope & Physical Constraints:**
> 1. *Joint Symbology–Decoder Coupling:* `bench_versus_qr.cjs` measures **symbology + reference decoder jointly** against pure-JS `jsqr`. Industrial C++ readers (`ZXing-C++`, `zbar`, commercial deblurring scanners) implement stronger local thresholding and PSF inversion than `jsqr`; conversely, `JAB Code` and `DataMatrix` lack pure-JS decoders in `maxlab/` and are compared analytically in Table II.
> 2. *Short Decimal Header Overhead:* Base-10 `BigInt` packing achieves the asymptotic entropy rate $R_{\text{num}} = \log_2(10) \approx 3.3219\;\text{bits/digit}$ (`6 B` for 13 digits), slightly tighter than QR's 10-bit-per-3-digit grouping ($3.333\;\text{b/digit}$). Adding Qlyph's byte-aligned 1-byte semantic tag (`7 B = 56 bits` $\implies 4.31\;\text{b/digit}$ at $D=13$) makes raw bit count higher than QR's 14-bit bit-packed numeric header on very short strings, while `C4` modulation still yields a `1.53×` smaller physical matrix (`17×17` vs `21×21`).
> 3. *Sensor Aspect Framing & `4:2:0` Nyquist Floor:* Exact Fibonacci tile grids (`1×1, 2×1, 3×2, 5×3, 8×5, 13×8`) approach $\varphi \approx 1.618$, improving **linear spatial resolution** ($\text{px/mod}$) at constant module count by **`+4.8%`** on native **4:3** smartphone sensors (`+9.9%` area) and **`+27.2%`** on **16:9** video/display crops (`+61.8%` area); on the largest `16×13` (`750×612`, aspect `1.225`) board, linear gain is **`+10.7%`** on both 4:3 and 16:9. Under JPEG `4:2:0` chroma decimation, reliable `C8` separation requires **`≥ 4–5 px/mod`** (capping handheld 12 MP `70%`-width captures near `~400–550` modules wide, or `~16–40 KiB` incompressible; `612×382` and `750×612` target full-frame 24–48 MP sensors or flatbed scanners).

---

## 4. Projective Acquisition, Chiral `D4` Symmetry Breaking & Pilot Geometry

### 4.1 Algebraic Breaking of the Dihedral Group `D4` & 5-Gon Torn-Corner Reconstruction

Standard square finders (QR's three `7×7` concentric rings or DataMatrix's L-border) exhibit non-trivial mirror confusion or fail when a finder corner is physically torn away. Qlyph encloses every symbol in a continuous orthogonal dark rail (`FC = 1.12` on `NANO`/`STRIP`, `FC = 1.85` on `MACRO`) whose four corners carry distinct radial profiles (`TL` `1.35×` L-bracket, `TR` `0.85×` obsidian wing, `BR` square pip, `BL` flush $90^\circ$ corner; Fig. 2), reducing the geometric stabilizer in $D_4 = \lbrace R_0, R_{90}, R_{180}, R_{270}, M_x, M_y, M_d, M_{d'} \rbrace$ to the identity $\lbrace e \rbrace$.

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

  CAM(["8-Connected CCL<br/>Convex Hull Polygon"]):::blue --> HULL{"Vertices k?"}:::gold
  HULL -->|"k = 4"| ORIENT(["Evaluate All 8<br/>D4 Group Actions"]):::green
  HULL -->|"k = 5 (Torn Corner)"| TEAR(["Excise Tear Chord<br/>Intersect 4 IRLS Rails"]):::gold --> ORIENT
  ORIENT --> FMT(["Exact-ML Soft Header<br/>Golay(24,12) / RM(16,5)"]):::mag
  FMT --> LOCK(["Spiral IRLS Homography<br/>+ 3x4 Affine Unmix"]):::cyan

  linkStyle 0 stroke:#0a84ff,stroke-width:2px
  linkStyle 1 stroke:#30d158,stroke-width:2.5px
  linkStyle 2,3 stroke:#ffd60a,stroke-width:2.5px
  linkStyle 4 stroke:#ea10cc,stroke-width:2.5px
  linkStyle 5 stroke:#00daf8,stroke-width:2.5px
```

- **Prominence-Gated IRLS Rail Refinement (`refineEdgeLine`):** Rather than fitting edge gradients (which lock onto dark tabletops behind aged/sepia paper), `vision.js` extracts 23 3-tap tangentially smoothed normal profiles per edge and selects the dark valley maximizing **topographic prominence** $\min(v_{\text{out}}, v_{\text{in}}) - v_{\min}$, followed by Iteratively Reweighted Least Squares (`fitLineIRLS`) line intersection. When a corner up to `20%` of board area is torn away, the component convex hull forms a 5-gon ($k=5$); dropping each candidate tear chord in turn and intersecting the 4 surviving rail lines reconstructs the missing projective vertex analytically.
- **Coset-Masked Chiral Headers:** Because linear first-order Reed–Muller $\text{RM}(1,4) = [16,5,8]$ is closed under affine variable permutations, an unmasked perimeter header aliases under $90^\circ$ rotations. XORing with the chiral mask **`RM16_MASK = 0x0b24`** shifts the codebook into a non-trivial coset satisfying:
  ```math
  \min_{\substack{v \in \mathcal{V}_{\text{tier}} \\ g \in D_4 \setminus \lbrace e \rbrace}} d_H\!\big(c(v),\; g \cdot c(v)\big) \ge 6 \quad (\text{normalized correlation } \le 0.25)
  ```
  within every tier ($d_H \ge 2$ cross-tier), while `MACRO` boards place four independent clockwise `Golay(24,12)` ($d_{\min}=8$) strips carrying explicit `sideId ∈ {0,1,2,3}` and `ver = 2`.

### 4.2 Multi-Role Logarithmic Spiral Pilots (Zero Additional Finder Overhead)

Every coherent multi-color 2D receiver requires known channel-estimation pilots to track spatially varying PSF blur and noise variance. In Qlyph `MACRO`, each `46×46` tile allocates `136` pilots (`6.43%` of `2,116` modules), `32` swatch cells (`1.51%`), and `4` corner `2×2` saddle crossings (`0.19%`), leaving `1,944` (`91.87%`) coded payload modules. By sculpting those **already-required `136` channel pilots** along Golden-Section dividers and the continuous logarithmic Fibonacci spiral $r(\theta) = r_0 \varphi^{2\theta/\pi}$ supplemented by Vogel golden-angle phyllotaxis ($\theta_k = 2\pi k / \varphi^2$), Qlyph extracts five distinct estimators at **zero additional finder overhead**:

1. **Sub-Pixel Homography Refinement (`snapGoldenSpiralGuides`):** Snaps the high-contrast Ceramic Pearl / Obsidian Golden-Section axes and Golden Eye directly into the 2-pass `DLT + IRLS` anchor mesh (`buildAnchorMesh`).
2. **Radial Burst Dispersion (`dataU, dataV`):** Ordering codeword bits outward from the Golden Eye maps linear scratches and thermal printhead dropouts across disjoint radial rings.
3. **Huber-Weighted 2D Wiener MMSE Equalization (`wienerEqualize`):** Fits a regularized `14`- to `18`-tap spatio-chromatic FIR filter (`3×3` or `5×5` cross-channel taps plus planar illumination drift) exclusively on known cells, downweighting scratched pilots via $w_i = (1 + 2\max(0, e_i^2 - 1.5))^{-1}$.
4. **Frameless Log-Polar Scale–Rotation Lock (`logpolar.js`):** Under log-polar coordinates $(\rho = \ln r, \theta)$, the self-similar spiral $r(\theta) = r_0 e^{b\theta}$ ($b = \frac{2}{\pi}\ln\varphi$) converts isotropic scaling and rotation into pure 2D translations, recovering boards with up to `~3` cropped borders via 2D FFT phase correlation.
5. **360° Anisotropic Blur Radar & Cylindrical Label Unwarping (`spiralradar.js`):** Because the spiral tangent sweeps uniformly across $[0, 2\pi)$, the minor eigenvector of the local gradient structure tensor $\mathbf{J} = \sum \nabla I \nabla I^\top$ along spiral arcs estimates linear motion-blur orientation within `1–10°` for frequency-domain Wiener deconvolution, while apparent aspect contraction $a_{\text{obs}}/a_{\text{true}} = \sin(\theta_{\max})/\theta_{\max}$ inverts cylindrical curvature radius $R$ via bisection for bottle/can label unwarping.

### 4.3 Calibration Frontier Controls (*Lab-Only — `"never worse"` Gate*)

Three classical signal-design alternatives are benchmarked in `maxlab/` and `Qlyph-Lab` (`QLYPH_R_PROD = {riesz: false, costas: false}` in production):
- **Welch–Costas Permutation Pilots (`costas.js`, $p=47, g=5$):** Since $p - 1 = 46 = \text{TILE\_PITCH}$ [6], Welch construction $y_x \equiv 5^x \pmod{47} - 1$ yields `46` pilots whose `1,035` pairwise displacement vectors are all distinct (aperiodic autocorrelation sidelobe $\le 1$), reducing channel-estimation MSE under periodic print moiré by **`1.43–1.62×`** vs phyllotaxis (`bench_redesign.cjs`). Extending beyond `46` to `136` pilots via shifted copies breaks the single-hit Costas property and produced **`0` end-to-end macro decoding gains** (`VERSUS-ANTIREFRESS.txt`), so Core Profile v1 retains phyllotaxis.
- **2D Separable CAZAC Zadoff–Chu Pilots (`cazac.js`):** Constant-amplitude zero-autocorrelation sequences [8] achieve periodic sidelobe $4.6 \times 10^{-15}$, localizing sub-pixel shifts to `0.000–0.003 px` up to $\sigma = 0.8$ and estimating isotropic PSF $\sigma$ from correlation peak curvature.
- **2D Riesz Monogenic Phase vs Pilot Flat-Field (`riesz.js`, `redesign.js`):** Under multiplicative diagonal shading ($\times 0.4\dots 1.6$), monogenic phase [9] shifts by only `0.0205 rad` vs `19.6%` amplitude (`~10×` illumination invariance). Crucially, `rdCalibCompare` proves a subtle estimation pitfall: dividing image luma by a **box-blurred payload estimate** mistakes low-frequency payload clusters for shadows (introducing severe bias), whereas fitting a weighted bilinear **flat-field surface exclusively over known pilots** reduces BER by **`1.22–14.00×`** across shading intensities `1.0–3.0`.

---

## 5. Colorimetric Physics, Euclidean Lattices & Broadcast Superposition

### 5.1 Physical Reflectance Unmixing & CMYK Regular-Tetrahedron Optimality (`C4`)

Before demapping on challenging photographs, `physicalUnmix` (`physics.js`) invertibly linearizes sRGB (`SRGB_LIN`), normalizes local illumination against a regularized bilinear Retinex white surface $W_c(u,v) = w_{c,0} + w_{c,1}u + w_{c,2}v + w_{c,3}uv$ fitted over Ceramic Pearl (`#F8FAFE`) cells, and searches the Yule–Nielsen dot-gain exponent $n \in \{1.0, 1.4, 1.8, 2.3, 3.0\}$ minimizing Huber-IRLS $3 \times 4$ unmixing residual MSE.

**Proposition 1 (Euclidean Distance & Parity Closure of the `C4` CMYK Simplex).** *Let $\mathcal{Q}_3 = \lbrace -1, +1 \rbrace^3$ be the bipolar RGB cube ($d^2_{\min}(\mathcal{Q}_3) = 4$ at `3 bits/mod`). Selecting the four even-parity vertices*

```math
\mathcal{S}_{C4} = \big\lbrace \mathbf{t} = (t_R, t_G, t_B) \in \lbrace -1, +1 \rbrace^3 \;:\; t_R \cdot t_G \cdot t_B = +1 \big\rbrace = \begin{pmatrix} +1 & +1 & +1 \\ -1 & +1 & -1 \\ -1 & -1 & +1 \\ +1 & -1 & -1 \end{pmatrix}
```

*(corresponding physically to pure Obsidian `K`, Process Magenta `M`, Process Yellow `Y`, and Process Cyan `C`) satisfies:*
1. **Maximal 4-Point Minimum Distance:** Every distinct pair $\mathbf{u} \neq \mathbf{v} \in \mathcal{S}_{C4}$ differs in exactly two coordinates, achieving $d^2_{\min}(\mathcal{S}_{C4}) = 8 = 2\,d^2_{\min}(\mathcal{Q}_3)$ (**$+3.01\text{ dB}$** Euclidean margin gain at `2 bits/mod`).
2. **Exact Soft-ISI Parity Closure:** Under Gray labeling $(b_0, b_1) \mapsto (t_G, t_B) = (1-2b_0,\, 1-2b_1)$, the third coordinate satisfies $t_R = t_G t_B$. Consequently, given independent bit-plane extrinsic posteriors $(p_0, p_1)$ during Turbo soft-ISI cancellation (`turboEqualizeDecode`), the soft expected symbol in $\mathbb{R}^3$ closes analytically without a 4-state marginalization loop:
   ```math
   \mathbb{E}[t_G] = \tanh(0.45\,p_0), \qquad \mathbb{E}[t_B] = \tanh(0.45\,p_1), \qquad \mathbb{E}[t_R] = \mathbb{E}[t_G]\cdot\mathbb{E}[t_B]
   ```
   and exact Log-Sum-Exp MAP bit LLRs reduce to:
   ```math
   L(b_0) = \ln(e^{s_{00}} + e^{s_{01}}) - \ln(e^{s_{10}} + e^{s_{11}}), \qquad L(b_1) = \ln(e^{s_{00}} + e^{s_{10}}) - \ln(e^{s_{01}} + e^{s_{11}})
   ```
   where $s_{b_0 b_1} = \frac{1}{2}\big(t_R(b_0,b_1) s_R u_R + t_G(b_0) s_G u_G + t_B(b_1) s_B u_B\big)$ and $s_c = 2/\hat{\sigma}_c^2$.
3. **Geometric Chromatic Orthogonality:** Ceramic Pearl (`idx 7`, $\mathbf{t} = (-1,-1,-1)$) has odd parity $t_R t_G t_B = -1$ and squared Euclidean distance $d^2 = 4$ to three vertices and $d^2 = 12$ to `K`, ensuring the white Fibonacci spiral stroke never collides with any valid `C4` payload symbol.

### 5.2 `D6` Checkerboard Lattice Set-Partitioning (`lattice.js` — Level 2 Extension)

Generalizing Proposition 1 to dimension $n = 6$ by pairing consecutive `C8` modules $(\mathbf{t}_1, \mathbf{t}_2) \in \lbrace \pm 1 \rbrace^6$ (`64` points, `6 bits/pair`, $d^2_{\min}=4$) and restricting to the **even-parity $D_6$ checkerboard sublattice** [2, 18]:

```math
\mathcal{D}_6 = \Big\lbrace (a, b) \in \lbrace 0,\dots,7 \rbrace^2 \;:\; \text{popcount}(a) \equiv \text{popcount}(b) \pmod 2 \Big\rbrace, \qquad \lvert\mathcal{D}_6\rvert = 32 \quad (5\;\text{bits} / 2\;\text{mod})
```

doubles minimum squared Euclidean distance to $d^2_{\min}(\mathcal{D}_6) = 8$ ($+3.01\text{ dB}$) at spectral rate $5/6$ ($10\log_{10}(5/6) = -0.79\text{ dB}$ rate normalization $\implies$ **$+2.22\text{ dB}$ asymptotic coding gain**). Joint 32-point MAP soft demapping (`d4PairDemap`) yields **`~+1.3 dB` measured pre-LDPC BER gain** across $\text{BER} \in [10^{-3}, 10^{-5}]$ (Fig. 3).

<p align="center">
  <img src="docs/qlyph-d6.svg" alt="D6 Checkerboard Set-Partitioning vs Plain C8 Pre-LDPC BER" width="880"/>
</p>

### 5.3 Higher-Dimensional Construction-A Lattices: $E_8$ & Leech $\Lambda_{24}$ Codebook (`lattice.js` — Lab)

Embedding a binary linear $[n, k, d_H]$ code $\mathcal{C}$ into $\lbrace \pm 1 \rbrace^n$ via Construction A ($\Lambda(\mathcal{C}) = 2\mathbb{Z}^n + \mathcal{C}$) yields squared Euclidean distance $d^2_{\min} = \min(16,\, 4 d_H)$ [1–3]:
- **Gosset Lattice $E_8$ (`e8Encode` / `e8Demap`):** $\mathcal{C} = \text{RM}(1,3) = [8, 4, 4]$ (`16` codewords, $d^2_{\min} = 16$, proven densest sphere packing in $\mathbb{R}^8$ by Viazovska [1]).
- **24D Golay / Leech $\Lambda_{24}$ Codebook (`leechEncode` / `golayDecodeSoft`):** $\mathcal{C} = \text{Golay}(24,12,8)$ across `8` `C8` modules (`4,096` codewords, $d^2_{\min} = 32$, exact ML soft decoding in `< 0.05 ms` via 6-nibble LUTs; *scope note:* evaluates the 4,096-point binary Golay Construction-A slice rather than full 196,560-kissing-neighbor $\Lambda_{24}$ coset decoding).

Both operate at code rate $1/2$ ($-3.01\text{ dB}$ rate penalty $\implies +3.01\text{ dB}$ and $+6.02\text{ dB}$ asymptotic $E_b/N_0$ gain). Table IV reports measured BER at equal $E_b/N_0$ (`bench_lattice8.cjs`, `bench_redesign.cjs`):

| $E_b / N_0$ | Uncoded Cube (`1.0 b/dim`) | **$E_8$ `[8,4,4]` (`0.5 b/dim`)** | **Golay / $\Lambda_{24}$ (`0.5 b/dim`)** | **Simulated Optical Channel (`C8` vs `Leech`)** |
| :---: | :---: | :---: | :---: | :---: |
| `2.0 dB` | `3.67×10⁻²` | `3.06×10⁻²` | `1.59×10⁻²` | `3.51×10⁻²` vs **`1.88×10⁻²`** |
| `3.0 dB` | `2.31×10⁻²` | `1.35×10⁻²` | `4.01×10⁻³` | `2.34×10⁻²` vs **`4.83×10⁻³`** |
| `4.0 dB` | `1.21×10⁻²` | `3.85×10⁻³` | `7.36×10⁻⁴` | `1.28×10⁻²` vs **`8.33×10⁻⁴`** |
| `5.0 dB` | `5.64×10⁻³` | `9.79×10⁻⁴` | **`5.56×10⁻⁵`** | `5.33×10⁻³` vs **`0` (`< 2.5×10⁻⁴`)** |
| `6.0–7.0 dB` | `2.46×10⁻³ → 7.40×10⁻⁴` | `3.54×10⁻⁴ → 0` | **`0`** | `2.67×10⁻³ → 8.33×10⁻⁴` vs **`0`** |

> **Why `C4` Beats Rate-1/2 `Leech` as the Production Optical Default:** Applying rate-1/2 Golay modulation over `C8` yields $3 \times 0.5 = 1.5\;\text{bits/mod}$ while still suffering `C8`'s sensitivity to `4:2:0` chroma subsampling; Qlyph's native `C4` CMYK tetrahedron achieves **$2.0\;\text{bits/mod}$** ($+33\%$ higher density) at $d^2_{\min}=8$ using pure primary printing inks, leaving outer coding gain to the $N = 1944$ `QC-LDPC` graph.

### 5.4 Degraded Broadcast Superposition (`superposition.js` — Cover Broadcast Channel)

Implementing Cover's degraded broadcast channel [15] directly in RGB color space, `superposeEncode` modulates a coarse base payload $\mathbf{x}_{\text{base}} \in \mathcal{S}_{C4/C8}$ (inter-vertex distance $\approx 200\;\text{sRGB units}$) and superimposes an odd-parity fine tetrahedron perturbation $\Delta\mathbf{x}_{\text{fine}} \in \lbrace \pm 22 \rbrace^3$ (`FINE_DELTA_RGB = 22`, $+2\;\text{bits/mod}$ inner `C4` `QC-LDPC` stream) on payload cells (`kind == 3`). At large camera standoff, optical blur attenuates $\Delta\mathbf{x}_{\text{fine}}$ into zero-mean Gaussian-like noise well below the coarse decision margin (`0.55 net b/mod` base decoded unchanged); at close range, per-base-color empirical centroid subtraction (`extractFineTile`) plus sub-pixel `findShift` recovers both layers simultaneously (**`1.10 net b/mod`**).

---

## 6. Zero-Overhead `rANS` Entropy Coding & Dual-Regime Soft FEC

### 6.1 Static Shared-Corpus `rANS` (`tag 0x04`, `rans.js`)

For short structured messages $\mathbf{x}$ of length $n \le 100$ bytes (URIs, GS1 Digital Links, IoT/robotics JSON, vCards), adaptive LZ77 + Huffman coders (`Deflate`, `Brotli`) pay an irreducible tree-serialization header $H_{\text{hdr}}$ and lack backward window history, yielding net expansion. By contrast, a range Asymmetric Numeral Systems (`rANS`) coder [13] driven by a **deterministic, zero-transmitted-byte static order-1 prior $Q_M$** (`527` symbols = `256` literals + `270` greedy dictionary tokens + `EOF`, across `16` byte-class contexts normalized to $M = 2^{12} = 4096$ with Laplace floor $\ge 1$) achieves expected codelength:

```math
\mathbb{E}[L_{0\text{x}04}(\mathbf{X})] \le 16 + \sum_{t=1}^{T(\mathbf{X})} \log_2 \frac{4096}{f_{c_{t-1}}(s_t)} + \Delta_{\text{rANS}} \;\approx\; 16 + n\,H(P) + n\,D_{\text{KL}}(P \parallel Q_M) \;\;[\text{bits}]
```

eliminating $H_{\text{hdr}}$ completely (`0` table bytes on wire, `2 B` framing `[0x04][len]`). On the 10-payload structured short-message benchmark (Fig. 4), `0x04 rANS` is shorter than raw Deflate on **`10/10` test payloads** (e.g., `60-ch URL → 28 B`, `80-B Robot JSON → 26 B`). Because arbitrary incompressible byte inputs have larger $D_{\text{KL}}(P \parallel Q_M)$, `packQuickText()` evaluates all applicable tags (`0x01..0x04`, `0x40..0xBF`, `0xC0..0xC8`) and selects the strictly shortest representation dynamically. As mandated in [FORMAT.md §3.2](FORMAT.md), the v1 model is frozen forever under **`SHA-256 = 0e72b7df159f17be9dbc1a362daf10c963a03e8095bab18d2009331081574cad`**.

<p align="center">
  <img src="docs/qlyph-rans.svg" alt="Short-Payload Compression: Raw vs Prefix vs Deflate vs rANS 0x04" width="880"/>
</p>

### 6.2 Short-Block Regime ($N \in [128, 2048]$): Polar `CA-SCL`, Critical-Set Dynamic `CA-SCLF` & `LTA` Automorphisms

All `NANO` and `STRIP` tiers use Arıkan polar codes [26] at exact rate $K/N = 5/8 = 0.625$ (`16`-bit `CRC-16-CCITT`, exact log-domain Bhattacharyya ordering from $Z_0 = 0.45$). Decoding executes a latency-gated soft cascade (`0 ms` extra cost on clean captures):
1. **Tier 0 (`< 0.4 ms`):** Successive Cancellation (`SC`, $L=1$).
2. **Tier 1 (`~1.5 ms`):** `CRC-16`-Aided Successive Cancellation List (`CA-SCL`, $L=8$) [27].
3. **Tier 2 (Top-2 pilot-ranked candidates with `err < 0.85` & $N \le 512$, `autpolar.js` — Production):** **Critical-Set Dynamic `CA-SCLF`** [20] followed by bounded `ORBGRAND` (`1,500` queries) [28].

**Critical-Set Construction & SC-Absorption Theorem Verification (`autpolar.js`):** Decomposing `polarInfoMask(N, K)` recursively over the binary polarization tree, every maximal **Rate-1 subtree** (all leaves unfrozen) can suffer its first undetected list-pruning error only at its lowest-index leaf. The union of these Rate-1 subtree roots defines the **Critical Set** $\mathcal{C}(N,K)$ (e.g., $\lvert\mathcal{C}(128, 80)\rvert = 18 \ll K = 80$). During the initial failed `CA-SCL (L=8)` pass, `polarDecodeSCLFlip` records at each $i \in \mathcal{C}(N,K)$ the **pruning vulnerability metric** $\Delta_i = \text{PM}_{\text{kept}}^{(L)} - \text{PM}_{\text{pruned}}^{(1)}$, ranks critical indices by ascending $\Delta_i$, and runs up to $T_{\max} = 8$ targeted list-flip trials forcing the alternate path competition at $i^*$.

Furthermore, `polarAutomorphisms(N, K)` algebraically tests lower-triangular affine (`LTA`) bit-index permutations $\pi(\mathbf{z}) = \mathbf{A}\mathbf{z} \oplus \mathbf{b}$ stabilizing `polarInfoMask`, verifying $\lvert\text{Aut}_{\text{LTA}}\rvert \ge 8$ while empirically confirming Geiselhart et al.'s theorem [21]: *every $\text{LTA}$ automorphism commutes with successive-cancellation decoding order and is therefore absorbed into standard `SCL`* (`0` additional diversity rescues from `LTA` Automorphism Ensemble Decoding). Production therefore bypasses redundant `LTA` ensemble passes and executes pure `CA-SCLF`. Table V reports real-clock Edge V8 AWGN benchmarks (`250` frames/point, `maxlab/bench_autpolar.cjs`):

| Geometry & Code $(N, K)$ | Channel $\sigma$ | `CA-SCL (L=8)` FER | `+ ORBGRAND (2k)` FER | **`+ Critical-Set CA-SCLF` FER** | **FER Reduction & Cost per Failed Frame** |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`NANO-1 C2` `(128, 80)`** | `0.76` | `0.136` (`34/250`) | `0.136` (`0` rescued) | **`0.056` (`14/250`, `20/34` rescued)** | **`2.43×` lower FER · `10.0 ms/fail`** (`0.00 ms` clean) |
| **`NANO-1 C4` `(256, 160)`** | `0.74` | `0.108` (`27/250`) | `0.108` (`0` rescued) | **`0.072` (`18/250`, `9/27` rescued)** | **`1.50×` lower FER · `25.6 ms/fail`** |
| **`NANO-2 C4` `(512, 320)`** | `0.71` | `0.056` (`14/250`) | `0.056` (`0` rescued) | **`0.028` (`7/250`, `7/14` rescued)** | **`2.00×` lower FER · `74.7 ms/fail`** |

### 6.3 Long-Block Regime ($N = 1944$): `QC-LDPC`, End-to-End `WASM-SIMD BP-OSD`, `MPS` Equalizer & 2D Cauchy MDS

1. **Pooled Layered Normalized Min-Sum `QC-LDPC` (`ldpc.js`):** Uses IEEE 802.11n/ac-class dual-diagonal protographs (`Z = 81, nb = 24`, girth $\ge 6$, normalization $\alpha = 0.78$, `0.35–0.82 ms/block` in pure V8 JS). On non-soft passes, a **syndrome-stagnation early cutoff** checks syndrome weight $w_s = \lVert \mathbf{H}\hat{\mathbf{c}}^\top \rVert_1$ at iterations `8` and `12`, aborting unrecoverable garbled tiles immediately when $w_s^{(12)} > 0.42\,M$ and $w_s^{(12)} \ge 0.90\,w_s^{(8)}$.
2. **WebAssembly-SIMD Ordered Statistics Decoding (`osd.js`, `wasmcore.js`, `wasm/qlyph_core.wasm`):** When layered BP stalls in trapping sets on heavy passes (`allowOsd = true`, budget `24`), `osdDecodeInternal` sorts columns by posterior reliability $\lvert L_j \rvert$, transfers the bit-packed parity-check matrix into linear WASM scratch memory (`WASM_HEAP_BASE = 73728`, safely above `.bss` and C stack), executes **128-bit `v128` SIMD Gaussian elimination (`gf2_rref`, `~0.69 ms`)** to systematic form $[\mathbf{I}_M \mid \mathbf{P}]$, transposes via branchless **`32×32` SWAR** bit blocks, and evaluates order-1/2 test error patterns via a zero-allocation **8-bit Method-of-Four-Russians delta-metric LUT**. Inside the production `dist/Qlyph.html` Edge V8 bundle (`30/30` bit-identical across WASM and pure-JS SWAR fallback), end-to-end OSD latency drops from `25.8–29.2 ms` to **`1.47 ms`** (**`17.6–19.8×` speedup**; `2.80–2.84 ms` on pure-JS fallback)—outperforming JS cluster `BP-LSD` (`~34 ms`, kept Lab-only).
3. **Gated 1D Matrix-Product-State (`MPS`) Row-BCJR Equalizer (`tnet.js`):** Under severe 2D blur (`blur 3.5`), mean-field soft-ISI cancellation underestimates correlated horizontal/vertical blur rings. `tnEqualizeTile` fits PSF tap weights over pilot/soft-initialized cells and contracts each row exactly as a 1D Matrix Product State of bond dimension $\chi = q^2$ via forward–backward BCJR recursion coupled across rows by Potts exchange fields, reducing LLR MSE by **`34%`** (`6.70` vs `10.18` at $\sigma = 0.25$) and rescuing `blur 3.5` tiles cleanly.
4. **2D Coprime Golden-Stride Interleaver & `G = 48` `GF(256)` Cauchy MDS:** Physical tiles $(tx, ty)$ map via the 2D Kronecker bijection:
   ```math
   \text{slot}(tx, ty) = \big((ty \cdot \text{cols} + tx) \cdot s\big) \bmod (\text{cols}\cdot\text{rows}), \qquad \gcd(s, N_{\text{tiles}}) = 1, \quad s \approx \frac{N_{\text{tiles}}}{\varphi}
   ```
   into $n_g = \lceil k / 48 \rceil$ round-robin systematic Cauchy stripes ($\text{stripe} = \text{slot} \bmod n_g$, length $\le 240 < 255$ over $\mathbb{F}_{2^8}$ modulo `0x11d`). Unlike row-cyclic shifts (which concentrate horizontal glare bands into a single stripe), 2D coprime striding disperses `30%` horizontal bands (`S14`) and `30%` compact circular stains (`S15`) uniformly across all stripes up to the `+60%` (`37.5%` board erasure) MDS budget.

<p align="center">
  <img src="docs/qlyph-ldpc.svg" alt="QC-LDPC Binary Shannon Gap and AWGN Waterfall" width="880"/>
</p>

**Table VI — Measured `QC-LDPC` ($N = 1944$) AWGN Waterfall & Clopper–Pearson / Rule-of-3 95% Upper Bounds (`73,281` Simulated Frames, `0` Undetected Errors):**

| Code Rate $R$ | BI-AWGN Shannon Limit | Tested $E_b/N_0$ (dB) | Failures / Frames | Empirical FER & **95% Upper Confidence Bound** | Mean BP Iters | Pure-JS V8 Latency / Block |
| :---: | :---: | :--- | :--- | :--- | :---: | :---: |
| **`1/2`** | `0.19 dB` | `1.5` / `2.0` / `2.5` | `35/581` · `0/800` · `0/800` | `6.02×10⁻²` · **`< 3.75×10⁻³`** · **`< 3.75×10⁻³`** | `10.9 → 4.4` | `2.05 → 0.82 ms` |
| **`2/3`** | `1.06 dB` | `2.2` / `2.7` / `3.2` | `14/800` · `0/800` · `0/800` | `1.75×10⁻²` · **`< 3.75×10⁻³`** · **`< 3.75×10⁻³`** | `7.4 → 3.1` | `1.56 → 0.75 ms` |
| **`3/4`** | `1.63 dB` | `2.8` / `3.3` / `3.8` | `8/800` · `0/800` · `0/800` | `1.00×10⁻²` · **`< 3.75×10⁻³`** · **`< 3.75×10⁻³`** | `5.4 → 2.4` | `1.12 → 0.58 ms` |
| **`5/6`** | `2.36 dB` | `3.2` / `3.7` / `4.2..5.2` | `37/300` · `3/1500` · `0/64500` | `1.23×10⁻¹` · `2.00×10⁻³` · **`< 1.50×10⁻⁴`** | `9.4 → 1.32` | `1.55 → 0.35 ms` |

*(Reproduce or tighten statistical bounds below $10^{-5}$ via `python web/fer.py --rate 3 --snr 4.2,4.7,5.2 --frames 1000000`.)*

---

## 7. Complexity-Gated Vision Cascade, Streaming & Cryptographic `AUTH`

### 7.1 Five-Pass Complexity-Gated Optical Decoder (`vision.js`, `spiralradar.js`)

To sustain interactive frame rates (`~40–180 ms/frame`) for real-time **`getUserMedia` live camera scanning** while retaining deep algebraic recovery on degraded stills—and avoiding multi-second stalls on unrecoverable extreme defocus—`scanPixels()` executes a strictly gated five-pass cascade (Fig. 6):
- **Fast Pre-Filtering:** Integral-image adaptive thresholding runs on a `<= 960 px` pyramid (preserving full-resolution image data for sub-pixel `refineFrameQuad` normal profiling), paired with a single-allocation unrolled 8-connected CCL, polarity-separated bounding-box deduplication, exact-ML Golay fast-path (`GOLAY_CW[hVal] === hWord` in `~30 ns`), cross-pass `triedBoards` deduplication, priority sorting of failed tiles by descending pilot correlation `st1.corr`, and a **Shannon pilot-correlation cutoff** (`st3.corr < 0.14`) that skips futile Turbo/MPS passes when optical mutual information has collapsed.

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

  P1(["Pass 1 · Luma + 2D Wiener<br/>+ Log-Polar Crop"]):::cyan -->|Incomplete| P2(["Pass 2 · Percentile Stretch<br/>(Aged / Sepia Paper)"]):::blue
  P2 -->|Incomplete| P3(["Pass 3 · Unsharp PSF<br/>+ WASM BP-OSD + MPS EQ"]):::gold
  P3 -->|Extreme Opt-In| P4(["Pass 4 · Yule-Nielsen<br/>BICM-ID + Potts Field"]):::mag
  P3 -->|Bounded FFT| P5(["Pass 5 · Spiral Radar<br/>sin(k)/k + Wiener Deconv"]):::red
  P4 -->|Incomplete| P5

  P1 -->|"k/k Tiles"| DONE(["SHA-256 Verified<br/>Byte-Exact Payload"]):::green
  P2 -->|"k/k Tiles"| DONE
  P3 -->|"k/k Tiles"| DONE
  P4 -->|"k/k Tiles"| DONE
  P5 -->|"k/k Tiles"| DONE

  linkStyle 0,1 stroke:#ffd60a,stroke-width:2px
  linkStyle 2,4 stroke:#ea10cc,stroke-width:2px
  linkStyle 3 stroke:#ff9f0a,stroke-width:2px
  linkStyle 5,6,7,8,9 stroke:#30d158,stroke-width:2.5px
```

- **Multi-Frame Burst Super-Resolution (`burst.js`) & Rateless `Qlyph Stream` (`qstream.js`):** Fourier–Mellin sub-pixel registration across multiple handheld shots decodes `C8` down to **`1.8 px/mod`** (Edge) / **`1.6 px/mod`** (Node). For air-gapped screen-to-camera transfer, `Qlyph Stream` emits rateless `GF(256)` linear combinations with a 64-phase Solar Gold **Optical Vernier** pip along the top rail (rejecting rolling-shutter frame duplicates prior to LDPC), reconstructing $k$-symbol payloads from **any $k + 2$ distinct frames** under `30%` random frame loss.

### 7.2 Cryptographic Origin Authentication & Formal Threat Model (`Qlyph-AUTH`)

Physical *quishing* attacks paste a malicious barcode sticker over a legitimate public sign, exploiting the fact that standard QR symbols carry unauthenticated plaintext URIs. `Qlyph-AUTH` ([FORMAT.md §3.3](FORMAT.md#native-anti-forgery--anti-replay-envelopes-qlyph-auth)) embeds compact, domain-separated cryptographic envelopes directly inside `NANO`, `STRIP`, or `MACRO` payloads using `LEB128` varint payload lengths and orthogonal `flags` (`0x01 = HAS_EXP`, `0x02 = HAS_NONCE`):

```text
0xE2 (Qlyph-SIG · ECDSA P-256, Core v1): [0xE2][flags:1B][keyId:4B][exp?:4B][nonce?:4B][len:LEB128][sig:64B][inner]
0xE1 (Qlyph-MAC · HMAC-SHA256-64, Opt.): [0xE1][flags:1B][keyId:2B][exp?:4B][nonce?:4B][len:LEB128][mac8:8B][inner]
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
  participant M as Legitimate Signed Label
  participant A as Quishing Overlay Sticker
  participant R as Offline Qlyph Verifier

  rect rgba(48, 209, 88, 0.14)
    Note over M,R: 0xE2 Authenticated Verification (Zero Network Required)
    M->>R: Optical decode -> 0xE2 || meta(flags, keyId, exp?, nonce?) || sig64 || inner
    R-->>R: Resolve keyId in local Trust Store + Verify ECDSA-P256("QLYPH-SIG-V2\0" || meta || inner)
    R-->>M: STATUS = VERIFIED (Display pinned Issuer identity & certified URI domain)
  end

  rect rgba(255, 69, 58, 0.14)
    Note over A,R: Tampered Payload or Rogue-Key Overlay Rejected
    A->>R: Optical decode -> Unsigned URI / Modified inner / Unpinned keyId
    R-->>R: Missing signature, unknown keyId, or invalid ECDSA verification
    R-->>A: STATUS = INVALID / UNTRUSTED (URI blocked prior to browser navigation)
  end
```

| Attack Vector / Property | `0xE2` (`ECDSA P-256`) | `0xE1` (`HMAC-SHA256-64`) | Required Assumption & Explicit Security Boundary |
| :--- | :---: | :---: | :--- |
| **Offline URI / Payload Forgery (*Quishing*)** | **Protected ($2^{-128}$)** | Protected ($2^{-64}$ MAC) | Scanner holds pinned public key (`0xE2`) or shared verifier secret (`0xE1`); `0xE1` **MUST** rate-limit verifications and **MUST NOT** be shared across untrusted multi-node fleets. |
| **Command Replay Across Sessions** | **Protected (`HAS_NONCE`)** | **Protected (`HAS_NONCE`)** | Stateful verifier enforces monotonic `nonce > lastSeen[keyId]`. |
| **Stale Credential Use After Cutoff** | **Bounded (`HAS_EXP`)** | **Bounded (`HAS_EXP`)** | Requires tamper-resistant verifier clock; replay *within* $[t_0, \text{exp}]$ is **not** blocked unless `HAS_NONCE` is also set. |
| **1:1 Photocopy / Physical Sticker-Clone** | **Not Prevented Alone** | **Not Prevented Alone** | A digital signature authenticates *data origin*, not *substrate uniqueness*. Counterfeit anti-cloning requires online serial tracking, challenge–response, or physical `CDP` (`H_phys`) calibration (§8.4). |
| **Compromised Key Revocation** | External (`CRL`/`OCSP`) | Key Rotation | Trust-store distribution and revocation lists operate at the application PKI layer above the wire format. |

---

## 8. Mathematical Frontier Laboratory & Negative Results

To push optical coding theory beyond incremental engineering without destabilizing Core Profile v1, `Qlyph-Lab` (`docs/lab.html`) and `maxlab/` implement twelve self-contained mathematical research modules. Every module is reproducible in real browser/Node V8 execution and governed by strict **wire invariance** and **honest reporting of negative results**.

### 8.1 Computational Algebraic Topology & Tropical Geometry (`topology.js`, `bench_topology.cjs`)

Projective quad detectors assume straight planar frame rails; labels adhered to flexible pouches, cables, or warped packaging bend into non-projective curves ($C^2$ homeomorphisms).
- **$\mathbb{Z}_2$ Cubical Persistent Homology ($\beta_0, \beta_1$):** Viewing inverted frame luma as a 2D cubical sublevel-set filtration $\mathcal{K}_{t_0} \subseteq \mathcal{K}_{t_1} \subseteq \dots \subseteq \mathcal{K}_{255}$, `cubicalPersistence2d` computes exact 1st Betti number ($\beta_1$) birth–death persistence pairs $(b_i, d_i)$ in $O(N \alpha(N))$ time via **planar Alexander duality** (union–find elder-rule persistence on dual background 4-connected components). Because $\beta_1$ is a topological invariant under arbitrary planar homeomorphisms, a closed Qlyph frame rail produces a single dominant $\beta_1 = 1$ homology class (`persistence = 220/255`) regardless of severe non-linear curvature.
- **Tropical Semiring $(\mathbb{R} \cup \lbrace +\infty \rbrace, \oplus = \min, \odot = +)$ Rail Geodesics:** Over the tropical min-plus algebra, shortest-path dynamic programming computes minimal-action curved boundary geodesics along the dark rail valley. On a `320×320` Qlyph symbol subjected to a `24 px` quadratic banana deflection where straight projective rail fitting fails, `topoFindCurvedFrame` isolates the unique $\beta_1$ frame cycle and traces all four curved rails to **`2.46 px` RMS accuracy in `15.5 ms`** (Edge V8).

### 8.2 Algebraic Function Fields: Hermitian Curves & Riemann–Roch Decoding (`agcode.js`, `bench_agcode.cjs`)

Classical Reed–Solomon and Cauchy MDS codes over $\mathbb{F}_q$ obey the MDS length ceiling $n \le q + 1$ ($n \le 256$ over $\mathbb{F}_{256}$), forcing Qlyph `MACRO` to partition large boards into $n_g = \lceil k/48 \rceil$ interleaved stripes. Algebraic-Geometry (AG / Goppa) codes [23] shatter this barrier by evaluating functions on smooth projective curves of genus $g > 0$ over $\mathbb{F}_{r^2}$.
- **Saturating the Hasse–Weil Bound:** Consider the Hermitian curve $\mathcal{H}_r : y^r + y = x^{r+1}$ over $\mathbb{F}_{r^2}$ of genus $g = \frac{r(r-1)}{2}$. The Hasse–Weil theorem bounds the number of $\mathbb{F}_{r^2}$-rational points on any smooth curve of genus $g$ by $\lvert \mathcal{X}(\mathbb{F}_{r^2}) \rvert \le r^2 + 1 + 2gr$. `hermitianPoints` constructs and verifies **every rational point** of $\mathcal{H}_r$, saturating Hasse–Weil with equality:
  - Over $\mathbb{F}_{16}$ ($r = 4, g = 6$): **`64` affine points** + $P_\infty = 65 = 16 + 1 + 2(6)(4)$ projective points;
  - Over $\mathbb{F}_{256}$ ($r = 16, g = 120$): **`4,096` affine points** + $P_\infty = 4,097 = 256 + 1 + 2(120)(16)$ projective points (**`16×` beyond the $\mathbb{F}_{256}$ Reed–Solomon / Cauchy wall**).
- **Riemann–Roch Pole Basis $\mathcal{L}(m P_\infty)$ & Unstriped Burst Resilience:** Monomials $x^i y^j$ ($0 \le j < r$) of pole order $v_{P_\infty}(x^i y^j) = r i + (r+1) j \le m$ span $\mathcal{L}(m P_\infty)$ with exact Riemann–Roch dimension $k = m - g + 1$ for $m \ge 2g - 1$ and designed minimum distance $d^* = n - m = n - k + 1 - g$. Evaluating an **unstriped `[512, 320]`** Hermitian code over $\mathbb{F}_{256}$ ($g = 120$, max correctable erasures $n - k - g$ vs actual full-rank random/burst submatrices up to $n - k = 192$ with high probability away from curve intersections), a contiguous `140/512` (**`27.3%`**) spatial burst overwhelms at least one stripe of a 7-stripe `G = 48` `[512, 320]` Cauchy code (**FAIL ✗**), whereas the unstriped Hermitian AG code solves the $\mathbb{F}_{256}$ erasure system in **`77.1 ms` (100% EXACT RECOVERY ✓)**.

### 8.3 Negative Result: Quantum QEC Disordered Spin-Glass `Relay-BP` on Classical Girth-6 QC-LDPC (`relaybp.js`)

Rigorous scientific evaluation requires publishing negative controls alongside positive gains. Recently, Müller et al. (IBM Quantum, 2025) [24] introduced **`Relay-BP`**—augmenting belief propagation with site-disordered spin-glass memory strengths $\gamma_v \sim \mathcal{U}[\gamma_0 - \Delta, \gamma_0 + \Delta]$ across sequential relay legs (`SCMS`) to break symmetric degenerate trapping-set oscillations on quantum CSS LDPC codes without $O(N^3)$ Gaussian elimination.

We implemented exact `Relay-BP + SCMS` (`src/relaybp.js`, `maxlab/bench_relaybp.cjs`) and evaluated it across **`1,600` real-clock Edge V8 AWGN frames** (`R = 3/4` and `R = 5/6`) on Qlyph's $N = 1944$ IEEE 802.11n `QC-LDPC` matrices:
- **Measured Result:** **`0 / 1,600` additional frame rescues** beyond standard 32-iteration layered normalized min-sum BP, at an average cost of **`31.0 ms` per failed codeword** (versus **`1.47 ms`** for Qlyph's deterministic `WASM-SIMD BP-OSD`, which rescues finite-length trapping errors cleanly).
- **Physical Diagnosis:** Quantum CSS codes possess massive stabilizer degeneracy (many equivalent low-weight error patterns yielding identical syndromes, causing symmetric split-belief limit cycles that $\gamma_v$ disorder breaks). Classical girth-6 dual-diagonal `QC-LDPC` codes in the waterfall regime fail instead via non-degenerate high-weight pseudocodewords where soft belief magnitudes collapse globally rather than oscillating symmetrically. Consequently, `QLYPH_RELAY_CFG.useInOsd` is strictly `false` in production and preserved in `Qlyph-Lab` as a documented negative control.

### 8.4 Complete Frontier Research Matrix (`maxlab/` & `Qlyph-Lab`)

| Research Domain | Module & Benchmark | Mathematical Formulation & Measured Edge / V8 Result | Production Status & Domain Limit |
| :--- | :--- | :--- | :--- |
| **$\mathbb{Z}_2$ Persistent Homology + Tropical `(min,+)`** | `topology.js`, `bench_topology.cjs` | Alexander-duality $\beta_1$ persistence (`220/255`) + min-plus rail DP: **`2.46 px` RMS in `15.5 ms`** on `24 px` banana warp. | **Lab ✓** (candidate curved-label pre-unwarper). |
| **Hermitian AG Codes ($\mathbb{F}_{16}/\mathbb{F}_{256}$)** | `agcode.js`, `bench_agcode.cjs` | Hasse–Weil `64 / 4,096` affine pts; unstriped `[512,320]` recovers `140/512` (`27.3%`) burst in **`77.1 ms`** where 7-stripe Cauchy fails. | **Lab ✓** ($g=120$ genus penalty makes Cauchy optimal at $n \le 255$). |
| **Quantum `Relay-BP + SCMS`** | `relaybp.js`, `bench_relaybp.cjs` | Disordered memory $\gamma_v$: **`0 / 1,600` rescues** on girth-6 classical 802.11n QC-LDPC (`31 ms/fail` vs `1.47 ms` WASM-OSD). | **Lab Negative Control** (`useInOsd = false`). |
| **Full-Rate Voronoi Shaping ($E_8 / \Lambda_{24}$)** | `shaping.js`, `bench_shaping.cjs` | Conway–Sloane / Forney Voronoi constellations [5] via Hermite Normal Form (`1000/1000` lossless, `0` rate loss): NSM shaping gain **`0.49–0.63 dB`** ($E_8$) and **`0.87–0.96 dB`** ($\Lambda_{24}$ vs `1.53 dB` ultimate sphere bound). | **Lab ✓** (requires multilevel quasi-continuous OLED$\to$camera channel, not binary ink). |
| **Localized Statistics (`BP-LSD`)** | `lsd.js`, `bench_lsd.cjs` | Syndrome-cluster mini-OSD [16] cuts pure-JS OSD-2 cost `1.7–2.4×` (`68 → 29 ms`). | **Lab ✓** (`WASM-SIMD` full OSD is `1.47 ms`, faster than `~34 ms` JS clustering). |
| **Non-Binary `NB-QC-LDPC` ($\mathbb{F}_4 / \mathbb{F}_8$)** | `nbldpc.js`, `bench_nbldpc.cjs` | Fast `WHT` check-node BP over girth-6 base: **`+0.7 dB`** aligned AWGN gain; cuts `25°` hue-rotated `C4` FER (`0.55 → 0.00`) via `+0.082..0.174 b/mod` joint GMI gap. **Control on `C8` cube: `0.000` GMI gap** (Cartesian product factorization). | **Lab ✓** (`~10–30×` higher BP cost than binary min-sum). |
| **Hyperuniform GUE / Ginibre Pilots** | `gue.js`, `bench_gue.cjs` | 2D Coulomb log-gas ($\beta=2$, Montgomery–Odlyzko / Ginibre repulsion [17]): suppresses phyllotaxis Bragg spikes (`max S(k) = 1.448` vs `2.284`, `S(0.5) = 0.199` vs Poisson `0.685`). | **Lab ✓** (true spectral hyperuniformity, *not* ad-hoc Riemann LUTs in palettes). |
| **Holographic 2D WHT + Fresnel Chirp** | `holo.js`, `bench_holo.cjs` | Unitary $\mathbf{T} = \mathbf{P}(\mathbf{H}_{2\text{D}}/\sqrt{M})\mathbf{D}_{\text{chirp}}$ (`7.8×10⁻¹⁶` roundtrip err); arbitrary `80%` spatial crop recovers `100%` at $\sigma=0.5$. | **Lab ✓** (honest finding: plain LDPC+erasure matches BER at equal $f$; useful only for arbitrary-window OLED crops). |
| **CDP / Paper-PUF Anti-Cloning** | `cdp.js`, `bench_cdp.cjs` | High-frequency micro-dither ADC$\to$DAC copy-loss check signed inside `0xE2` (`H_phys`): original `0.971±0.005` vs 1:1 clone `0.784±0.008` ($d' = 29.2$, `EER ≈ 0.3%` synthetic). | **Lab ✓** (requires per-printer/scanner physical threshold calibration). |
| **Projective Cross-Ratio Unwarp** | `projective.js`, `bench_projective.cjs` | `DLT + RANSAC + IRLS` over internal spiral nodes (`cross-ratio` invariance err `2.0×10⁻¹³`, `0.28–0.51 px` median under `35%` outliers): recovers tilted boards with **2 corners excised** (`0/12 → 12/12` affine). | **Lab ✓** (homography extension beyond 1-corner 5-gon hull). |

---

## 9. Empirical Verification, Threats to Validity & Standardization Roadmap

### 9.1 End-to-End Automated Verification Matrix

Every commit on `main` is gated by deterministic headless browser and vector verification suites:

| Verification Suite | Experimental Scope & Degradations | Verified Result | Execution Environment |
| :--- | :--- | :--- | :--- |
| **`web/check.py --full`** | `36` end-to-end byte-exact optical recoveries: `STRIP`, `NANO` (`EAN-13 C4` & `B&W`, `8–56 px/mod`, Mirror/$D_4$, `5 px` blur, `0x00` raw binary, `0xE1/0xE2 AUTH`), `MACRO S1–S15` (`30%` horizontal & circular bursts, `40°+38°` tilt, sepia/glare/tear, multi-shot LLR fusion) | **`36 / 36 PASS`** | Headless Microsoft Edge (Chromium V8) |
| **`web/benchmark.py`** | `14`-tier multi-scale double-capture `2× JPEG 4:2:0` (`27×11` to `750×612`, `4.8–56.5 px/mod`, incompressible payloads up to `64 KiB`) | **`14 / 14 PASS`** (`doublePhotoOk: true`) | Headless Microsoft Edge |
| **`web/vectors.py`** | `7` deterministic conformance PNG fixtures (`LCG seed = 123456789`) + `SHA-256` manifest + frozen `rANS` v1 corpus hash pin | **`7 / 7 VERIFIED`** | Headless Microsoft Edge |
| **Studio & Lab Live Probe** | `dist/Qlyph.html` & `dist/Qlyph-Lab.html` (`docs/index.html`, `docs/lab.html`): WASM SIMD boot, `getUserMedia` scanner, 360° Polar-Rose Radar (`31° vs 35° Δ4°`), all 4 live Frontier interactive benchmarks | **`0` console errors · `wasmReady: true`** | Headless Microsoft Edge (real clock) |
| **Anti-Regression (`bench_antiregress.cjs`)** | Production decoder hooks vs baseline `60×60` optical torture suite | **`0` regressions · density invariant** | Node 20 (`maxlab/VERSUS-ANTIREFRESS.txt`) |

### 9.2 Threats to Validity & Standardization Roadmap

In keeping with scientific transparency, four boundary conditions separate the current reference repository from formal ISO/IEC JTC 1/SC 31 standardization:

1. **Physical Print–Camera Corpus vs. Synthetic Channel Models:** While `check.py`, `benchmark.py`, and `maxlab/` model perspective homographies, Yule–Nielsen dot gain, anisotropic motion blur, diagonal shadows, specular flash, and double `4:2:0` JPEG recompression, all automated CI gates currently execute over *synthetically degraded rasters*. A public physical dataset of **`203 dpi` direct-thermal and `300/600 dpi` CMYK laser/offset prints** captured across multiple smartphone sensors (iOS/Android ISP sharpening/denoising pipelines) under controlled lux/glare protocols—benchmarked head-to-head against native C++ `ZXing-C++`, `zbar`, `libdmtx`, and ISO `jabcode`—is Priority #1.
2. **Cross-Engine IEEE-754 Determinism:** All encoders (`polarInfoMask`, `ransModel`) are integer- or IEEE-754 deterministic, and `polarInfoMask` tie-breaks strictly, but automated browser CI currently runs on Chromium/Edge V8. Adding **Firefox (SpiderMonkey)** and **WebKit (JavaScriptCore)** CI runners will verify cross-engine transcendental (`Math.log`, `Math.exp`, `Math.atan2`) determinism across all platforms.
3. **Native C99 / Rust Embedded Scanner SDK:** Extending `wasm/qlyph_core.c` (`4.6 KiB` SIMD kernel) into a standalone zero-heap C99 / `no_std` Rust decoder library covering `CCL` + homography + `Polar CA-SCLF` + `QC-LDPC` will bring full-frame decode latency below `15–25 ms` on embedded ARM Cortex-M/A barcode readers.
4. **Deployment Beachhead:** Because universal camera-app OS integration creates a chicken-and-egg barrier for any new optical code, Qlyph targets two high-leverage beachheads where ISO/IEC 18004 QR is structurally inadequate: *(a)* **offline `0xE2`-authenticated anti-quishing labels** verifiable immediately via the zero-install HTTPS WebApp (`docs/index.html`), and *(b)* **air-gapped rateless `Qlyph Stream` screen-to-camera transfer**.

---

## 10. Reproducibility, Module Map & References

```sh
# 1. Build self-contained single-file offline applications
python web/build.py                   # -> dist/Qlyph.html (Core Profile v1 Studio + Live Camera + WASM-SIMD OSD + CA-SCLF)
python web/lab.py                     # -> dist/Qlyph-Lab.html (Interactive Optical & Mathematical Frontier Lab)

# 2. Run deterministic browser end-to-end verification suites (Chromium / Microsoft Edge)
python web/check.py --full            # 36/36 byte-for-byte optical torture & security checks
python web/benchmark.py               # 14/14 multi-scale 2x JPEG 4:2:0 photo-of-photo benchmark
python web/vectors.py                 # Generate & verify 7 deterministic conformance PNGs + rANS SHA-256 pin
python web/fer.py --rate 3 --snr 4.2,4.7,5.2 --frames 60000   # QC-LDPC AWGN waterfall & confidence bounds

# 3. Run full Node >= 20 comparative & mathematical frontier benchmarks
bash maxlab/run_all.sh                # QR head-to-head, CA-SCLF, WASM-OSD, Topology, Hermitian AG, Relay-BP, Voronoi, GUE...
```

<details>
<summary><b>Complete Source Architecture (<code>src/</code>, <code>wasm/</code>, <code>web/</code>, <code>maxlab/</code>)</b></summary>

| Module Path | Technical Responsibility | Conformance Scope |
| :--- | :--- | :--- |
| `src/core.js`, `src/codec.js`, `src/nested.js`, `src/dp.js` | Archive envelope, Brotli/Deflate/nested stream recompression, `G=48` `GF(256)` Cauchy MDS | **Core Profile v1** |
| `src/ldpc.js`, `src/wasmcore.js`, `src/osd.js`, `wasm/qlyph_core.c` | Girth-6 `QC-LDPC (N=1944)`, `Golay(24,12)`, C99 `v128` WASM-SIMD RREF + SWAR/LUT `BP-OSD` | **Core Profile v1** |
| `src/polar.js`, `src/autpolar.js`, `src/grand.js`, `src/nano.js`, `src/rans.js` | `RM(16,5)` (`0x0b24`), `CA-SCL (L=8)`, Critical-Set `CA-SCLF`, `ORBGRAND`, `NANO`/`STRIP`, `rANS 0x04`, `Qlyph-AUTH` | **Core Profile v1** (`STRIP`/`0xE1` Level 2) |
| `src/raster.js`, `src/vision.js`, `src/physics.js`, `src/bicm.js`, `src/ising.js`, `src/tnet.js`, `src/spiralradar.js`, `src/logpolar.js` | Chiral $D_4$ & spiral rendering, 5-pass complexity-gated decoder, Yule–Nielsen Retinex unmix, MPS row-BCJR, 360° blur radar & cylinder unwarp | **Core Profile v1** |
| `src/superposition.js`, `src/qstream.js`, `src/burst.js`, `src/lattice.js` | Cover broadcast superposition, rateless `GF(256)` fountain + 64-phase Vernier, Fourier–Mellin burst SR, `D6` & `E8`/`Leech` lattices | **Level 2 Optional** (`E8`/`Leech` Lab) |
| `src/topology.js`, `src/agcode.js`, `src/relaybp.js` | $\mathbb{Z}_2$ persistent homology ($\beta_0/\beta_1$) + tropical `(min,+)` rail tracer, Hermitian AG codes ($\mathbb{F}_{16}/\mathbb{F}_{256}$), quantum `Relay-BP` control | **Lab (`Qlyph-Lab` & `maxlab/`)** |
| `src/shaping.js`, `src/lsd.js`, `src/nbldpc.js`, `src/gue.js`, `src/holo.js`, `src/cdp.js`, `src/projective.js`, `src/costas.js`, `src/cazac.js`, `src/riesz.js`, `src/redesign.js` | Voronoi shaping, `BP-LSD`, `NB-QC-LDPC`, Ginibre log-gas pilots, WHT-Fresnel holography, `CDP/PUF`, cross-ratio DLT, Costas/CAZAC/Riesz | **Lab (`Qlyph-Lab` & `maxlab/`)** |

</details>

### References

1. M. S. Viazovska, "The sphere packing problem in dimension 8," *Annals of Mathematics*, vol. 185, no. 3, pp. 991–1015, 2017.
2. J. H. Conway and N. J. A. Sloane, *Sphere Packings, Lattices and Groups*, 3rd ed. New York, NY, USA: Springer, 1999.
3. J. Leech, "Notes on sphere packings," *Canadian Journal of Mathematics*, vol. 19, pp. 251–267, 1967.
4. M. J. E. Golay, "Notes on digital coding," *Proceedings of the IRE*, vol. 37, p. 657, 1949.
5. G. D. Forney, Jr., "Multidimensional constellations—Part II: Voronoi constellations," *IEEE Journal on Selected Areas in Communications*, vol. 7, no. 6, pp. 941–958, Aug. 1989.
6. L. R. Welch and E. N. Gilbert, constructions in J. P. Costas, "A study of a class of detection waveforms having nearly ideal range–Doppler ambiguity properties," *Proceedings of the IEEE*, vol. 72, no. 8, pp. 996–1009, Aug. 1984.
7. S. W. Golomb and H. Taylor, "Constructions and properties of Costas arrays," *Proceedings of the IEEE*, vol. 72, no. 9, pp. 1143–1163, Sept. 1984.
8. D. C. Chu, "Polyphase codes with good periodic correlation properties," *IEEE Transactions on Information Theory*, vol. 18, no. 4, pp. 531–532, Jul. 1972.
9. M. Felsberg and G. Sommer, "The monogenic signal," *IEEE Transactions on Signal Processing*, vol. 49, no. 12, pp. 3136–3144, Dec. 2001.
10. R. G. Gallager, "Low-density parity-check codes," *IRE Transactions on Information Theory*, vol. 8, no. 1, pp. 21–28, Jan. 1962.
11. T. Richardson and R. Urbanke, *Modern Coding Theory*. Cambridge, U.K.: Cambridge University Press, 2008.
12. M. P. C. Fossorier and S. Lin, "Soft-decision decoding of linear block codes based on ordered statistics," *IEEE Transactions on Information Theory*, vol. 41, no. 5, pp. 1379–1396, Sept. 1995.
13. J. Duda, "Asymmetric numeral systems: Entropy coding combining speed of Huffman coding with compression rate of arithmetic coding," *arXiv:1311.2540* (preliminary *arXiv:0902.0271*), 2009–2013.
14. D. J. C. MacKay, "Fountain codes," *IEE Proceedings—Communications*, vol. 152, no. 6, pp. 1062–1068, Dec. 2005; A. Shokrollahi, "Raptor codes," *IEEE Transactions on Information Theory*, vol. 52, no. 6, pp. 2551–2567, Jun. 2006.
15. T. M. Cover, "Broadcast channels," *IEEE Transactions on Information Theory*, vol. 18, no. 1, pp. 2–14, Jan. 1972.
16. T. Hillmann, L. Berent, A. O. Quintavalle, J. Eisert, R. Wille, and J. Roffe, "Localized statistics decoding: A parallel decoding algorithm for quantum low-density parity-check codes," *arXiv:2406.18655*, 2024.
17. I. Dumitriu and A. Edelman, "Matrix models for beta ensembles," *Journal of Mathematical Physics*, vol. 43, no. 11, pp. 5830–5847, 2002; S. Torquato, "Hyperuniform states of matter," *Physics Reports*, vol. 745, pp. 1–95, 2018.
18. G. D. Forney, Jr. and L.-F. Wei, "Multidimensional constellations—Part I: Introduction, figures of merit, and generalized cross constellations," *IEEE Journal on Selected Areas in Communications*, vol. 7, no. 6, pp. 877–892, Aug. 1989.
19. R. Hartley and A. Zisserman, *Multiple View Geometry in Computer Vision*, 2nd ed. Cambridge, U.K.: Cambridge University Press, 2004.
20. L. Chandesris, V. Savin, and D. Declercq, "Dynamic-SCFlip decoding of polar codes," *IEEE Transactions on Communications*, vol. 66, no. 6, pp. 2333–2345, Jun. 2018.
21. M. Geiselhart, A. Elkelesh, M. Ebada, S. Cammerer, and S. ten Brink, "Automorphism ensemble decoding of Reed–Muller and polar codes," *IEEE Transactions on Communications*, vol. 69, no. 10, pp. 6424–6438, Oct. 2021.
22. H. Edelsbrunner and J. Harer, *Computational Topology: An Introduction*. Providence, RI, USA: American Mathematical Society, 2010; D. Maclagan and B. Sturmfels, *Introduction to Tropical Geometry*. Providence, RI, USA: AMS, 2015.
23. V. D. Goppa, "Codes on algebraic curves," *Soviet Mathematics Doklady*, vol. 24, no. 1, pp. 170–172, 1981; H. Stichtenoth, *Algebraic Function Fields and Codes*, 2nd ed. Berlin, Germany: Springer, 2009.
24. T. Müller *et al.* (IBM Quantum), "Improved belief propagation is sufficient for real-time decoding of quantum memory" (`Relay-BP`), *arXiv:2506.01779*, 2025.
25. Y. Polyanskiy, H. V. Poor, and S. Verdú, "Channel coding rate in the finite blocklength regime," *IEEE Transactions on Information Theory*, vol. 56, no. 5, pp. 2307–2359, May 2010.
26. E. Arıkan, "Channel polarization: A method for constructing capacity-achieving codes for symmetric binary-input memoryless channels," *IEEE Transactions on Information Theory*, vol. 55, no. 7, pp. 3051–3073, Jul. 2009.
27. I. Tal and A. Vardy, "List decoding of polar codes," *IEEE Transactions on Information Theory*, vol. 61, no. 5, pp. 2213–2226, May 2015.
28. K. R. Duffy, W. An, and M. Médard, "Ordered reliability bits guessing random additive noise decoding (`ORBGRAND`)," *IEEE Transactions on Signal Processing*, vol. 70, pp. 4528–4542, 2022.
29. *Information technology — Automatic identification and data capture techniques*: ISO/IEC 18004 (QR Code), ISO/IEC 16022 (Data Matrix), and ISO/IEC 23634 (JAB Code — Polychrome bar code symbology).

```bibtex
@techreport{qlyph2026,
  title       = {Qlyph: A Self-Adapting Optical Matrix Architecture with Lattice-Coded
                 Modulation, Dual-Regime Soft Algebraic Decoding, and Chiral Pilot Geometry},
  author      = {noire342},
  year        = {2026},
  institution = {Qlyph Open Symbology Project (QLYPH-SPEC-V1)},
  url         = {https://github.com/noire342/Qlyph},
  note        = {Apache-2.0. Normative wire specification, WASM-SIMD reference implementation, and reproducible verification suites.}
}
```

## License

Licensed under the Apache License, Version 2.0. Canonical repository: `https://github.com/noire342/Qlyph` (formerly `noire342/beyond-code`); modifications marked and upstream attribution preserved. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
