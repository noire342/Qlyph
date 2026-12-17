# Qlyph Technical Wire & Optical Symbology Specification (`QLYPH-SPEC-V1`)

| Field | Normative Value |
| :--- | :--- |
| **Document Identifier** | `QLYPH-SPEC-V1` (Pure Optical 2D Matrix Symbology) |
| **Wire Format Versions** | `MACRO`: `QLYPH_FORMAT_VERSION = 2` (`Golay` `ver = 2`) · `NANO` / `STRIP`: `QLYPH_NANO_VERSION = 1` |
| **Entropy Model Pin (`0x04`)** | `QLYPH_RANS_CORPUS_VERSION = 1` · `SHA-256 = 0e72b7df159f17be9dbc1a362daf10c963a03e8095bab18d2009331081574cad` |
| **Conformance Levels** | **Core Profile v1** (Mandatory) · **Extension Profiles** (Optional) |
| **License & Governance** | Apache License 2.0 (`noire342/Qlyph`) |

---

## Abstract & Scope

This specification defines the bit-exact physical geometry, colorimetric modulation constellations, channel-coding polynomials, interleaving bijections, entropy framing, cryptographic authentication envelopes, and deterministic conformance vectors of **Qlyph**, a pure optical two-dimensional matrix symbology. *(All former non-optical `Dense PNG` / `Dual` steganographic containers have been excised from the specification and codebase; Qlyph specifies exclusively printable and optically scannable symbols.)*

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHALL**, **SHALL NOT**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY**, and **OPTIONAL** in this document are to be interpreted as normative requirements in accordance with IETF BCP 14 (RFC 2119 and RFC 8174).

### Conformance Levels & Wire Invariance

To prevent combinatorial mode explosion for independent C99, Rust, Go, or hardware reader implementations, conformance is partitioned into two strict tiers:

1. **Level 1 — Core Profile v1 (Mandatory for all compliant encoders/decoders):**
   - **Micro-tier:** `Qlyph NANO` (`NANO-1..4`, `17×17` to `37×37`) across `C2`, `C4`, and `C8`, protected by $D_4$-chiral coset `RM(16,5)` (`0x0b24`) and `CRC-16-CCITT` Polar `CA-SCL`.
   - **Macro-tier:** `Qlyph MACRO` (`MACRO_GRIDS[0..15]`, `60×60` to `750×612`) across `C2`, `C4`, and `C8`, protected by `Golay(24,12)` (`ver = 2`), inner `QC-LDPC (N = 1944, Z = 81)`, and outer striped `GF(256)` Cauchy MDS (`G = 48`) under 2D coprime Golden-Stride interleaving.
   - **Payload Framing & Auth:** Semantic tags `0x00..0x04`, `0x40..0xBF`, `0xC0..0xC8`, frozen `rANS 0x04` v1 model, and `Qlyph-AUTH 0xE2` (`ECDSA P-256`).
2. **Level 2 — Optional Optical Extension Profiles:**
   - `Qlyph STRIP` (`27×11` and `47×11` slim retail ribbons),
   - `Qlyph-AUTH 0xE1` (`HMAC-SHA256-64` closed single-verifier micro-tags),
   - `Qlyph Stream` (`GF(256)` rateless optical fountain + 64-phase Solar Gold Vernier, `qstream.js`),
   - `Hierarchical Superposition` (two-layer degraded broadcast modulation, `superposition.js`),
   - `D6` Checkerboard Lattice Set-Partitioning (`lattice.js`) and `Zero-Swatch v5` repetition tiles (`raster.js`).
3. **Decoder-Only Non-Normative Accelerators & Research Modules (Zero Wire Footprint):**
   - Production decoder accelerators (`wasmcore.js` WebAssembly SIMD `v128` RREF inside `osd.js`, `autpolar.js` Critical-Set Dynamic `CA-SCLF`, `grand.js` `ORBGRAND`, gated `tnet.js` 1D MPS row-BCJR equalizer, `spiralradar.js` structure-tensor motion/cylinder recovery) and `Qlyph-Lab` research modules (`topology.js`, `agcode.js`, `relaybp.js`, `lsd.js`, `shaping.js`, `nbldpc.js`, `holo.js`, `cdp.js`, `gue.js`, `projective.js`, `costas.js`, `cazac.js`, `riesz.js`) **DO NOT** alter any transmitted wire bit of Core Profile v1. Copy-detection digests (`cdp.js` `H_phys`), when employed, travel as application payload bytes inside a signed `0xE2` envelope without introducing new wire tags.

> [!IMPORTANT]
> **Strict Version Pinning & Forward Evolution:**
> - `MACRO` `Golay(24,12)` headers allocate bits `11..10` to an explicit 2-bit format version (`ver = 2` in Core Profile v1). Compliant Level-1 decoders **MUST** reject any `MACRO` format word with `ver != 2` (`parseFormat12` returns `null`).
> - `NANO` / `STRIP` `RM(16,5)` headers allocate 18 of 32 five-bit codepoints (`v5 ∈ {1..15, 17..19}`), reserving 14 codepoints (`{0, 16, 20..31}`) for future format revisions.
> - The `0x04` `rANS` shared model (`QLYPH_RANS_CORPUS_VERSION = 1`) is cryptographically pinned to **`SHA-256 = 0e72b7df159f17be9dbc1a362daf10c963a03e8095bab18d2009331081574cad`** (`ransCorpusSha256()`, computed over `RANS_DICT.join('\0') + '\n---\n' + RANS_CORPUS`). Any future modification to `RANS_DICT`, `RANS_CORPUS`, or context transitions **MUST** allocate a new tag byte (leaving `0x04` frozen in perpetuity) so already-printed symbols never fail or misdecode.

---

## 1. Coordinate Systems, Physical Geometry & Chiral $D_4$ Symbology

### 1.1 Continuous Symbol Coordinate Frame & Radial Zones

A Qlyph symbol of nominal grid width $W_g$ and height $H_g$ (in module units) occupies the continuous Euclidean rectangle $\Omega = [0, W_g) \times [0, H_g)$ with origin $(0,0)$ at the top-left corner, $+x$ pointing right, and $+y$ pointing down. Define the boundary distance coordinates:

```math
d_x(x) = \min(x,\; W_g - x), \qquad d_y(y) = \min(y,\; H_g - y), \qquad d_{\min}(x,y) = \min\!\big(d_x(x),\, d_y(y)\big)
```

All interior payload, pilot, calibration-swatch, format-bit (`NANO`/`STRIP`), and photogrammetric saddle-crossing cells occupy unit squares $[u, u+1) \times [v, v+1)$ at strictly integer coordinates $(u,v) \in \mathbb{Z}^2$ with **100% solid fill** (zero sub-cell rounding or decorative corner cutouts in Core Profile v1). The outer perimeter is partitioned into concentric annular zones:

| Zone (Outward $\to$ Inward) | `NANO` / `STRIP` Radial Interval ($W_g=G_w, H_g=G_h$) | `MACRO` Radial Interval ($W_g=w, H_g=h, B_0=7$) | Color / Physical Role |
| :--- | :--- | :--- | :--- |
| **Built-In Quiet Margin** | $d_{\min} \in [0.00,\; 0.76)$ (`0.76` mod; `0.35` at chiral arms) | $d_{\min} \in [0.00,\; 1.00)$ (`1.00` mod; `0.35` at chiral arms) | Pure Background White (`idx 9`, `#FFFFFF`) |
| **Chiral $D_4$ Outer Rail** | $d_{\min} \in [0.76,\; 1.48)$ (centerline `FC = 1.12`) | $d_{\min} \in [1.00,\; 2.70]$ (centerline `FC = 1.85`) | Obsidian (`idx 0`, `#080C16`) + Chiral Corner Features |
| **Inner Isolation Moat** | $d_{\min} \in [1.48,\; 2.00)$ (`0.52` mod) | $d_{\min} \in (2.70,\; 4.30)$ (`1.60` mod) | Pure Background White (`idx 9`, `#FFFFFF`) |
| **Golay Format Ring** | *(Encoded at interior perimeter $S_w \times S_h$, §2.2)* | $d_{\min} \in [4.30,\; 5.90)$ (`1.60` mod) | 4 Clockwise `Golay(24,12)` Strips (`idx 0` / `idx 9`) |
| **Inner Buffer Ring** | — | $d_{\min} \in [5.90,\; 7.00)$ (`1.10` mod) | Pure Background White (`idx 9`, `#FFFFFF`) |
| **Active Integer Lattice** | $[2,\, G_w - 2) \times [2,\, G_h - 2)$ ($S_w \times S_h$) | $[7,\, w - 7) \times [7,\, h - 7)$ ($\text{cols}\cdot 46 \times \text{rows}\cdot 46$) | Integer-aligned `1×1` modules |

> **Printer Dot Quantization & Cluttered-Substrate Margin:** At integer rendering scale $s \in \mathbb{Z}_{\ge 3}$ pixels/module, rasterization samples $(x,y) = ((i+0.5)/s,\, (j+0.5)/s)$ (`sampleBoardStyled` / `sampleNanoStyled`). On low-resolution `203 dpi` (`8 dots/mm`) thermal heads at `2–3 dots/mod`, sub-module frame boundaries (`0.76`, `1.48`, `4.30`, `5.90`) quantize to integer printer dots while interior cells remain exact $s \times s$ dot blocks. When printing onto visually cluttered packaging rather than isolated labels, integrators **SHOULD** surround the symbol with an additional `2–4` module external white margin to prevent adaptive local thresholding from merging nearby text into the outer rail.

### 1.2 Chiral Dihedral ($D_4$) Corner Asymmetry

Let $D_4 = \langle r, s \mid r^4 = s^2 = (sr)^2 = e \rangle$ denote the order-8 dihedral symmetry group of the rectangle (4 planar rotations $\{R_0, R_{90}, R_{180}, R_{270}\}$ and 4 reflections $\{M_x, M_y, M_d, M_{d'}\}$, which occur optically under front-facing "selfie" cameras, mirror scanning, or transparent back-lit substrates). Define the base arm length:

- For `NANO` / `STRIP`: $L_{\text{arm}} = \min\!\big(4.6,\; 0.25 \cdot \min(G_w, G_h)\big)$
- For `MACRO`: $L_{\text{arm}} = \min\!\big(10.0,\; 0.14 \cdot \min(w, h)\big)$

Let $c_{\text{acc}} = 6$ (Solar Gold `#FFD60A`) when `colorMode > 0`, and $c_{\text{acc}} = 0$ (Obsidian `#080C16`) when `colorMode == 0` (`B&W`). The four corners of the outer rail carry mutually non-isomorphic geometric signatures:

1. **Top-Left (`TL`, $x < W_g/2, y < H_g/2$):** Extended outer L-bracket of length $1.35\,L_{\text{arm}}$ rendered in $c_{\text{acc}}$ occupying $d_x \in [0.35, t_{\text{TL}})$ or $d_y \in [0.35, t_{\text{TL}})$ ($t_{\text{TL}} = 0.76$ on `NANO`/`STRIP`, $1.00$ on `MACRO`).
2. **Top-Right (`TR`, $x \ge W_g/2, y < H_g/2$):** Thickened Obsidian wing of length $0.85\,L_{\text{arm}}$ extending outward to $d_{\min} = 0.48$.
3. **Bottom-Right (`BR`, $x \ge W_g/2, y \ge H_g/2$):** Detached square orientation pip in $c_{\text{acc}}$ at $d_x, d_y \in [0.35, 1.32)$ (`NANO`) or $[0.35, 1.75)$ (`MACRO`).
4. **Bottom-Left (`BL`, $x < W_g/2, y \ge H_g/2$):** Unadorned flush $90^\circ$ Obsidian rail intersection.

Because the radial thickness tuple $(w_{\text{TL}}, w_{\text{TR}}, w_{\text{BR}}, w_{\text{BL}})$ is strictly chiral (no two corners share equal radial profile or arm span, even in `B&W`), the geometric stabilizer subgroup $\text{Stab}_{D_4}(\mathcal{F}) = \{e\}$ is trivial, and any single torn corner ($k=5$ convex-hull polygon after dropping the tear chord and intersecting the 4 surviving rail lines) retains 3 distinct corners sufficient to constrain orientation. Compliant decoders **MUST** still confirm orientation algebraically across all 8 $D_4$ hypotheses (`orient = 0..7`) via the clockwise `Golay(24,12)` `sideId` strips (`MACRO`) or chiral `RM(16,5)` + `CRC-16` (`NANO`/`STRIP`).

### 1.3 Colorimetric Palette & Constellation Mapping (`RGB8`)

All optical tiers draw from a 10-entry calibrated sRGB palette `RGB8[0..9]`. Index $c \in \{0..7\}$ corresponds to the 3-bit cube vertex $(b_R, b_G, b_B) = ((c \gg 2)\&1,\; (c \gg 1)\&1,\; c\&1)$ mapped into bipolar coordinates $\mathbf{t}(c) = (t_R, t_G, t_B) \in \{-1, +1\}^3$ via the convention **$0 \mapsto +1$, $1 \mapsto -1$** ($t_k = 1 - 2 b_k$, matching positive LLR $\iff$ bit $0$):

| Index `c` | Binary `(bR bG bB)` | Bipolar `(tR, tG, tB)` | sRGB Triple | Hex | Semantic & Ink Role |
| :---: | :---: | :---: | :---: | :---: | :--- |
| `0` | `000` | `(+1, +1, +1)` | `(8, 12, 22)` | `#080C16` | **Obsidian (`K`)** — `C2`, `C4` (`00`), `C8`, rails & anchors |
| `1` | `001` | `(+1, +1, -1)` | `(28, 72, 248)` | `#1C48F8` | **Cobalt Blue (`B`)** — `C8` & calibration swatch |
| `2` | `010` | `(+1, -1, +1)` | `(0, 208, 88)` | `#00D058` | **Emerald Green (`G`)** — `C8` & calibration swatch |
| `3` | `011` | `(+1, -1, -1)` | `(0, 218, 248)` | `#00DAF8` | **Process Cyan (`C`)** — `C4` (`11`), `C8` & calibration swatch |
| `4` | `100` | `(-1, +1, +1)` | `(244, 32, 48)` | `#F42030` | **Vermilion Red (`R`)** — `C8` & calibration swatch |
| `5` | `101` | `(-1, +1, -1)` | `(234, 16, 204)` | `#EA10CC` | **Process Magenta (`M`)** — `C4` (`01`), `C8` & calibration swatch |
| `6` | `110` | `(-1, -1, +1)` | `(255, 214, 10)` | `#FFD60A` | **Process Yellow / Solar Gold (`Y`)** — `C4` (`10`), `C8`, chiral accents |
| `7` | `111` | `(-1, -1, -1)` | `(248, 250, 254)` | `#F8FAFE` | **Ceramic Pearl** — `C2` (`1`), `C8`, **exclusive Golden-Spiral pilot stroke in `C4`** |
| `8` | — | — | `(8, 12, 22)` | `#080C16` | Reserved frame alias (Obsidian) |
| `9` | — | — | `(255, 255, 255)` | `#FFFFFF` | Pure Quiet-Zone / Moat Background White |

The three `colorMode` constellations are:

- **`colorMode = 0` (`C2`, Monochrome B&W, `1 bit/mod`):** `C2_COLORS = [0, 7]`. Bit $b \in \{0,1\}$ maps to `0` ($b=0$) or `7` ($b=1$). Calibration swatches remap `[0, 1, 2, 4] -> 0` and `[3, 5, 6, 7] -> 7`.
- **`colorMode = 1` (`C4`, CMYK Regular Tetrahedron, `2 bits/mod`):** `C4_COLORS = [0, 5, 6, 3]`. Bit pair $(b_0, b_1) \in \{0,1\}^2$ maps to index `C4_COLORS[(b0 << 1) | b1]`. Notice that for every $c \in \{0, 5, 6, 3\}$:
  - $b_G = b_0$, $b_B = b_1$, and $b_R = b_0 \oplus b_1$ (equivalently $t_R = t_G \cdot t_B$), forming an inscribed regular simplex in $[-1, +1]^3$ with squared Euclidean minimum distance $d^2_{\min} = 8$ (`+3.01 dB` over adjacent cube vertices $d^2_{\min} = 4$),
  - Only pure subtractive CMYK primary inks (`K`, `M`, `Y`, `C`) are emitted as data cells (zero secondary RGB overprint dot-gain),
  - Palette entry `7` (`#F8FAFE` Ceramic Pearl) is **never** emitted by payload data, reserving maximum luminance contrast exclusively for the Fibonacci Golden-Spiral pilot stroke.
- **`colorMode = 2` (`C8`, Full Cube, `3 bits/mod`):** Bit triple $(b_R, b_G, b_B) \in \{0,1\}^3$ maps directly to palette index `(bR << 2) | (bG << 1) | bB` ($d^2_{\min} = 4$; requires $\ge 4\!-\!5\;\text{px/mod}$ optical sampling under `4:2:0` chroma subsampling).

---

## 2. Micro-Tier Specification: `Qlyph NANO` & `Qlyph STRIP` ($N \in [128, 2048]$)

### 2.1 Normative Geometry & Polar Code Table (`NANO_TIERS[0..5]`)

Every micro-symbol has total outer dimensions $(G_w, G_h) = (S_w + 4, S_h + 4)$ enclosing an integer interior matrix of $S_w \times S_h$ cells partitioned into: `16` `RM(16,5)` format cells (`kind = 1`), `8` single-cell RGB calibration swatches (`kind = 2`), $N_{\text{pil}} = S_w S_h - 24 - N_{\text{mod}}$ Fibonacci pilots (`kind = 3`), and $N_{\text{mod}}$ Polar data modules (`kind = 4`). Across all 6 tiers and all 3 color modes, the Polar code rate is **identically $K / N = 5 / 8 = 0.625$** (with `16` bits of `CRC-16-CCITT` included inside $K$):

| `tierIdx` | Tier Name | Profile | Outer $G_w \times G_h$ | Interior $S_w \times S_h$ | Pilots $N_{\text{pil}}$ | Data Mods $N_{\text{mod}}$ | **`C2` (`1 b/m`)** $(n_{\text{cw}} \times N, K) \to B$ | **`C4` (`2 b/m`)** $(n_{\text{cw}} \times N, K) \to B$ | **`C8` (`3 b/m`)** $(n_{\text{cw}} \times N, K) \to B$ |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `0` | **`NANO-1`** | Core v1 | `17×17` (`289`) | `13×13` (`169`) | `17` | `128` | `1×(128, 80)` $\to$ **`8 B`** | `1×(256, 160)` $\to$ **`18 B`** | `3×(128, 80)` $\to$ **`24 B`** |
| `1` | **`NANO-2`** | Core v1 | `21×21` (`441`) | `17×17` (`289`) | `9` | `256` | `1×(256, 160)` $\to$ **`18 B`** | `1×(512, 320)` $\to$ **`38 B`** | `3×(256, 160)` $\to$ **`54 B`** |
| `2` | **`NANO-3`** | Core v1 | `29×29` (`841`) | `25×25` (`625`) | `89` | `512` | `1×(512, 320)` $\to$ **`38 B`** | `1×(1024, 640)` $\to$ **`78 B`** | `3×(512, 320)` $\to$ **`114 B`** |
| `3` | **`NANO-4`** | Core v1 | `37×37` (`1369`) | `33×33` (`1089`) | `41` | `1024` | `1×(1024, 640)` $\to$ **`78 B`** | `1×(2048, 1280)` $\to$ **`158 B`** | `3×(1024, 640)` $\to$ **`234 B`** |
| `4` | **`STRIP-1`** | Opt. Ext. | `27×11` (`297`) | `23×7` (`161`) | `9` | `128` | `1×(128, 80)` $\to$ **`8 B`** | `1×(256, 160)` $\to$ **`18 B`** | `3×(128, 80)` $\to$ **`24 B`** |
| `5` | **`STRIP-2`** | Opt. Ext. | `47×11` (`517`) | `43×7` (`301`) | `21` | `256` | `1×(256, 160)` $\to$ **`18 B`** | `1×(512, 320)` $\to$ **`38 B`** | `3×(256, 160)` $\to$ **`54 B`** |

*Capacity Accounting Note:* Let $B_{\text{cw}} = \frac{5}{64} N_{\text{mod}} - 2$ be the net payload bytes of a single length-$N_{\text{mod}}$ codeword after deducting the 2-byte `CRC-16`. `C2` transmits $1$ codeword ($B_{\text{cw}}$ bytes). `C4` concatenates both bit-planes into **one joint codeword** of length $2 N_{\text{mod}}$ and dimension $K = \frac{5}{4} N_{\text{mod}}$, paying only a single 2-byte CRC instead of two and gaining **$+2\text{ B}$** ($2 B_{\text{cw}} + 2$). `C8` transmits **3 channel-independent codewords** of length $N_{\text{mod}}$ ($3 B_{\text{cw}}$ bytes, trading `4 B` of additional CRC overhead against joint `3N` coding so per-channel chroma degradation cannot couple all three planes before list decoding).

### 2.2 $D_4$-Chiral Coset `RM(16,5)` Format Header

1. **Codepoint Assignment:** Pair `(tierIdx ∈ {0..5}, colorMode ∈ {0..2})` maps to linear index $c = 3 \cdot \text{tierIdx} + \text{colorMode} \in \{0..17\}$ and 5-bit message $v_5 \in \{1..15, 17..19\}$ via:
   ```math
   v_5(c) = \begin{cases} c + 1 & \text{if } c < 15 \\ c + 2 & \text{if } c \ge 15 \end{cases}
   ```
   This deliberately skips $v_5 = 0$ (all-zero RM codeword) and $v_5 = 16$ (all-one RM codeword), leaving `14` codepoints (`{0, 16, 20..31}`) **RESERVED** (`parseNanoFormat5` **MUST** return `null` for any reserved codepoint).
2. **Coset Encoding (`rm16Encode`):** Decompose $v_5 = (c_0 c_1 c_2 c_3 c_4)_2$ with $c_0 = (v_5 \gg 4)\&1, \dots, c_4 = v_5\&1$. For bit position $x \in \{0..15\}$ (MSB $x=0$ to LSB $x=15$ of the 16-bit word $w$), first-order Reed–Muller evaluation XORed with the chiral mask **`RM16_MASK = 0x0b24`** (`0000_1011_0010_0100₂`) gives:
   ```math
   \text{RM}_{16}(v_5)_x = c_0 \oplus \big(c_1 \wedge x_3\big) \oplus \big(c_2 \wedge x_2\big) \oplus \big(c_3 \wedge x_1\big) \oplus \big(c_4 \wedge x_0\big), \qquad w = \text{RM}_{16}(v_5) \oplus \mathtt{0x0b24}
   ```
   where $x = (x_3 x_2 x_1 x_0)_2$ and bit $i \in \{0..15\}$ transmitted on the grid is $(w \gg (15 - i))\&1$ (`0 -> idx 7` Ceramic Pearl, `1 -> idx 0` Obsidian). Standard $\text{RM}(1,4) = [16, 5, 8]$ is invariant under affine permutations, which would alias $90^\circ$ rotations; coset masking by `0x0b24` breaks dihedral closure while preserving $d_{\min} = 8$, guaranteeing Hamming distance $d_H \ge 6$ against all 7 non-identity $D_4$ symmetries of the same symbol and $d_H \ge 2$ across distinct tiers, with balanced codeword weights in $[5, 11]$.
3. **Perimeter Placement (`fmtCoords` & `swCoords` in interior $S_w \times S_h$):**
   - **Square `NANO` (`tierIdx ∈ {0..3}`):** Let $m = \lfloor (S_w - 7)/2 \rfloor$. Format bits $i = 0..3$ sit on the top edge $(m + 2i, 0)$; $i = 4..7$ on the right edge $(S_w - 1, m + 2(i-4))$; $i = 8..11$ on the bottom edge $(S_w - 1 - (m + 2(i-8)), S_h - 1)$; $i = 12..15$ on the left edge $(0, S_h - 1 - (m + 2(i-12)))$. The 8 calibration swatches `(x, y, rgbIdx)` sit at `(1,0,0), (Sw-2,0,7), (Sw-1,1,1), (Sw-1,Sh-2,6), (Sw-2,Sh-1,2), (1,Sh-1,5), (0,Sh-2,3), (0,1,4)`.
   - **Ribbon `STRIP` (`tierIdx ∈ {4, 5}`):** Let $x_0 = \lfloor (S_w - 15)/2 \rfloor$ and $s_0 = \lfloor (S_w - 13)/2 \rfloor$. Format bits $i = 0..7$ sit at $(x_0 + 2i, 0)$ and $i = 8..15$ at $(x_0 + 2(15 - i), S_h - 1)$. Swatches sit on rows $y=1$ (`(s0 + 4j, 1)` for `rgbIdx = [0, 7, 1, 6]`) and $y = S_h - 2$ (`(s0 + 4(3-j), Sh-2)` for `rgbIdx = [2, 5, 3, 4]`).

### 2.3 Deterministic Pilot Map, Role Encoding & Spiral Bit Ordering (`NANO_MAPS`)

1. **Logarithmic Golden-Spiral Pilot Stroke:** Let $\varphi = \frac{1 + \sqrt{5}}{2}$. Define the Golden Eye $(e_x, e_y)$, aspect flattening $\kappa$, and paired-halo flag:
   - Square `NANO`: $e_x = 0.58\,(S_w - 1)$, $e_y = 0.44\,(S_h - 1)$, $\kappa = 1$.
   - Ribbon `STRIP`: $e_x = (1 - \varphi^{-1})(S_w - 1)$, $e_y = \varphi^{-1}(S_h - 1)$, $\kappa = S_h / S_w$.
   - Paired halo flag: $\text{paired} = (N_{\text{pil}} \ge 32)$, initial radius $r_0 = 0.85$ if $\text{paired}$ else $0.68$, core budget $N_{\text{core}} = \max\!\big(4, \lfloor \alpha N_{\text{pil}} \rfloor\big)$ with $\alpha = 0.42$ (`paired`) or $0.80$ (`!paired`), and $r_{\max} = 0.60\sqrt{S_w^2 + S_h^2}$.
   Stepping $\theta_i = 0.05\,i$ ($i = 0..3999$) along $r(\theta) = r_0 \varphi^{2\theta/\pi}$, candidate integer cells $(\text{round}(e_x - r\cos(\theta+0.5)),\, \text{round}(e_y - \kappa r\sin(\theta+0.5)))$ that are currently free (`kind == 4`) and distinct from the previous candidate are collected contiguously. The first $N_{\text{core}}$ candidates become spiral core pilots (`seed = 6 | ((paired ? 1 : 3) << 4)`), and when `paired` is true, each core cell claims its first free outward-normal neighbor (`seed = 7 | (2 << 4)`), forming a continuous outlined ribbon.
2. **Phyllotaxis Completion:** Remaining pilot slots up to $N_{\text{pil}}$ are filled by Golden-Angle Vogel phyllotaxis $\theta_k = 2\pi k / \varphi^2$, $r_k = \sqrt{(k + 0.5)/N_{\text{pil}}}$ around $((S_w-1)/2, (S_h-1)/2)$ with half-spans $(0.52 S_w, 0.52 S_h)$ (falling back to row-major free scan if needed), assigning `role = 0` and choosing at each step the least-used 3-bit color seed $c \in \{0..7\}$.
3. **Normative Pilot Color Function (`nanoPilotColor(seed, colorMode)`):** Let $\text{role} = (\text{seed} \gg 4)\&3$ and $s = \text{seed}\&7$:
   - `role == 0`: `C2` $\to (s\&1)\text{ ? }7:0$; `C4` $\to \text{C4\_COLORS}[s\&3]$; `C8` $\to s$.
   - `role == 1` (paired spiral core): `C2` $\to 0$ (Obsidian); `C4` / `C8` $\to 6$ (Solar Gold).
   - `role == 2` (spiral halo): `C2` / `C4` $\to 7$ (Ceramic Pearl); `C8` $\to 0$ (Obsidian).
   - `role == 3` (compact spiral core): `C2` $\to 0$ (Obsidian); `C4` / `C8` $\to 7$ (Ceramic Pearl).
4. **Outward Golden-Spiral Data Ordering (`dataU, dataV`):** All remaining $N_{\text{mod}}$ cells (`kind == 4`) are sorted in ascending order of `(key, y, x)` where, for $\Delta x = x - e_x$, $\Delta y = (y - e_y)/\kappa$, and $\rho = \sqrt{\Delta x^2 + \Delta y^2}$:
   ```math
   \tau = \left(\frac{\text{atan2}(\Delta y, \Delta x) + 0.5}{\pi / 2} - \frac{\ln \max(0.6, \rho)}{\ln \varphi}\right) \bmod 4, \qquad \text{key}(x,y) = 8\left\lfloor \frac{\rho}{1.4} \right\rfloor + 2\tau
   ```
   with $\tau \in [0, 4)$. Module index $m \in \{0..N_{\text{mod}}-1\}$ maps to `(dataU[m], dataV[m])`.

### 2.4 Polar Channel Coding & Module Modulation (`polar.js`, `nano.js`)

1. **CRC-16-CCITT Generation (`crc16ccitt`):** Given $B_{\text{cw}} = (K - 16)/8$ payload bytes `info[0..B_cw-1]` (zero-padded if shorter), compute the 16-bit big-endian `CRC-16-CCITT-FALSE` over `info[0..B_cw-1]` with generator polynomial $g_{\text{CRC16}}(x) = x^{16} + x^{12} + x^5 + 1$ (`0x1021`), initial register `0xFFFF`, MSB-first shift, no reflection, and no final XOR. Append `[crc >> 8, crc & 0xFF]` to form `msg[0..B_cw+1]` ($K$ bits total).
2. **Exact Log-Domain Bhattacharyya Information Set (`polarInfoMask(N, K)`):** Initialize a `Float64` array $z^{(0)} = [\ln(0.45)]$. For each polarization stage $s = 0..\log_2 N - 1$ (doubling length $L = 2^s \to 2L$), compute in IEEE-754 double precision:
   ```math
   z_{2i}^{(s+1)} = \ln \max\!\Big(10^{-300},\; \min\!\big(0.999999999,\; 2 e^{z_i^{(s)}} - e^{2 z_i^{(s)}}\big)\Big), \qquad z_{2i+1}^{(s+1)} = 2 z_i^{(s)}
   ```
   Sort bit-channel indices $\{0..N-1\}$ by ascending $z_i^{(\log_2 N)}$ (ties broken by ascending index, standard ECMAScript `TypedArray.prototype.sort`). The first $K$ indices form the information mask $\mathcal{A}$ (`mask[i] = 1`); the remaining $N - K$ indices are frozen to zero (`mask[i] = 0`).
3. **Arıkan Transform & Xorshift32 Whitening (`polarEncode`):** Unpack `msg` **LSB-first within each byte** (`(msg[bi >> 3] >> (bi & 7)) & 1`) sequentially into $u_i$ for $i \in \mathcal{A}$ in ascending natural index order $i = 0..N-1$. Apply the in-place $\mathbb{F}_2$ butterfly (`for step = 1, 2, 4, .., N/2`: `u[i + j] ^= u[i + j + step]`) and XOR with the deterministic whitening sequence $w_i = s_i \& 1$ generated by xorshift32 initialized at $s = (\mathtt{0x27d4eb2f} \oplus N) \ggg 0$ with transition `s ^= s << 13; s ^= s >>> 17; s ^= s << 5`.
4. **Module-to-Codeword Bit Mapping:** For module $m \in \{0..N_{\text{mod}}-1\}$:
   - `C2`: `cw[0][m] ? 7 : 0`.
   - `C4`: `C4_COLORS[(cw[0][2*m] << 1) | cw[0][2*m + 1]]`.
   - `C8`: `(cw[r0][m] << 2) | (cw[(r0+1)%3][m] << 1) | cw[(r0+2)%3][m]` with cyclic channel rotation $r_0 = m \bmod 3$.

---

## 3. Semantic Micro-Framing, `rANS 0x04` Entropy Codec & `Qlyph-AUTH`

### 3.1 Unsigned LEB128 Varint & Unambiguous Tag Dispatch Table

Multi-byte lengths in raw binary (`0x00`) and authentication (`0xE1`, `0xE2`) envelopes use standard **unsigned Little-Endian Base-128 (`LEB128`)** (`writeVarU` / `readVarU`): 7 payload bits per byte (`b & 0x7F`), continuation bit `0x80` set on all bytes except the last, up to 5 bytes (`shift <= 28`, encoding 32-bit unsigned lengths without a 255-byte ceiling).

Every `NANO` / `STRIP` payload buffer begins with a single dispatch tag byte `tag = buf[0]`:

| Tag Byte Range | Mnemonic | Wire Layout | Normative Semantics |
| :---: | :--- | :--- | :--- |
| `0x00` | `RAW_ENV` | `[0x00][bodyLen:LEB128][body:bodyLen B]` | **Unambiguous Raw Binary Escape:** wraps a full `Qlyph` file archive `body` (§4.2). Mandatory for all non-text binary files so arbitrary leading bytes never collide with semantic tags. |
| `0x01` | `NUM_LONG` | `[0x01][D:1B][bigInt:nB]` | Base-10 numeric string of $D \in [64..240]$ digits in $n_B = \max(1, \lceil D \log_2(10)/8 \rceil)$ big-endian bytes (leading zeros preserved via $D$). |
| `0x02` | `UTF8_LONG` | `[0x02][len:1B][utf8:len B]` | Literal valid UTF-8 text of byte length `len ∈ [64..232]`. |
| `0x03` | `DEFLATE_UTF8` | `[0x03][len:1B][deflateRaw:len B]` | RFC 1951 `deflate-raw` compressed UTF-8 text (`len <= 232`, expanded limit `65,536 B`). |
| `0x04` | `RANS_V1` | `[0x04][len:1B][ransStream:len B]` | **Shared Static Micro-Model `rANS` v1** (`len <= 232`, §3.2) decoding to valid UTF-8. |
| `0x40..0x7F` | `UTF8_SHORT` | `[0x40 \| len][utf8:len B]` | Single-byte header UTF-8 literal for `len = tag & 0x3F ∈ [1..63]`. |
| `0x80..0xBF` | `NUM_SHORT` | `[0x80 \| D][bigInt:nB]` | Single-byte header base-10 numeric packing ($3.3219\;\text{b/digit}$) for $D = \text{tag} \& \mathtt{0x3F} \in [1..63]$; e.g., `EAN-13` ($D=13 \implies n_B=6$) packs into **`7 B`** total. |
| `0xC0..0xC8` | `URI_PREFIX` | `[0xC0 \| pi][len:1B][tailUtf8:len B]` | Prepends `NANO_PREFIXES[pi]` (`0`: `https://`, `1`: `http://`, `2`: `https://www.`, `3`: `WIFI:T:WPA;S:`, `4`: `mailto:`, `5`: `tel:`, `6`: `https://id.gs1.org/01/`, `7`: `{"t":"`, `8`: `urn:uuid:`) to `tailUtf8` (`len <= 232`). |
| `0xE1` | `AUTH_MAC` | `[0xE1][meta][len:LEB128][mac8:8B][inner]` | `Qlyph-MAC` (`HMAC-SHA256-64`, Optional Profile, §3.3) wrapping an inner semantic payload `inner`. |
| `0xE2` | `AUTH_SIG` | `[0xE2][meta][len:LEB128][sig:64B][inner]` | `Qlyph-SIG` (`ECDSA P-256`, Core Profile v1, §3.3) wrapping an inner semantic payload `inner`. |

*(All unassigned tag bytes `0x05..0x3F`, `0xC9..0xE0`, `0xE3..0xFF` are **RESERVED** and **MUST** raise a decoding error.)*

### 3.2 Normative `rANS 0x04` Shared Static Micro-Model v1 (`rans.js`)

1. **Alphabet & Greedy Tokenization:** The model alphabet contains $A = 527$ symbols: raw byte literals `0..255`, `270` multi-byte UTF-8 dictionary tokens `256..525` (`RANS_DICT[0..269]`), and `EOF = 526`. Input bytes are tokenized left-to-right by greedy longest-match against `RANS_DICT` (ties broken by lowest dictionary index), falling back to a single byte literal, and terminated by `EOF`.
2. **16-Class Order-1 Context State (`ransByteClass`):** Context $c \in \{0..15\}$ starts at `0` (BOS) and updates after each symbol to the byte class of that symbol's final byte: `1` (`0-9`), `2` (`a-z`), `3` (`A-Z`), `4` (`/`), `5` (`.`), `6` (`-`), `7` (`:`), `8` (`"`), `9` (`{` or `}`), `10` (`[` or `]`), `11` (`,`), `12` (`_`), `13` (`?`, `=`, `&`), `14` (space `0x20`), `15` (all other bytes).
3. **Exact Frequency Normalization (`RANS_PROB_BITS = 12`, $M = 4096$):** Counts are accumulated over the frozen training corpus `RANS_CORPUS` (`4×` weight) plus one occurrence of each dictionary phrase in context `0`, with a strict Laplace floor of `1` on every `(context, symbol)` pair (guaranteeing non-zero probability and lossless invertibility on *any* arbitrary byte sequence). Each context row is normalized to sum to $M = 4096$ with largest-remainder adjustment preserving `freq >= 1`.
4. **32-Bit Byte-Renormalized rANS State Machine:** Encoder state initializes at $x = L = 2^{23}$ (`RANS_L = 1 << 23`) and encodes symbols in **reverse** order: before pushing symbol $s$ with `(cum, freq)` in context $c$, while $x \ge \text{freq} \cdot 2^{19}$ (`((RANS_L >> 12) << 8) * freq`), emit `x & 0xFF` and set $x \leftarrow \lfloor x / 256 \rfloor$; then update:
   ```math
   x \leftarrow \left\lfloor \frac{x}{\text{freq}} \right\rfloor \cdot 4096 + (x \bmod \text{freq}) + \text{cum}
   ```
   Finally flush $x$ as 4 big-endian bytes and reverse the emitted byte array. Decoding reads the 4-byte big-endian initial state $x$, extracts slot $u = x \& 4095$, looks up symbol $s$ with $\text{cum} \le u < \text{cum} + \text{freq}$, updates $x \leftarrow \text{freq} \cdot (x \ggg 12) + (u - \text{cum})$, and while $x < 2^{23}$ shifts in the next stream byte $x \leftarrow (x \cdot 256) + b$, stopping at `EOF`.

### Native Anti-Forgery & Anti-Replay Envelopes (`Qlyph-AUTH`)

`Qlyph-AUTH` wraps any inner semantic payload `inner` (or travels inside a `MACRO` archive `.qauth` payload when total signed length exceeds `234 B`) to provide offline cryptographic origin authentication:

```text
meta := [flags:1B] || [keyId: K_len B] || [exp:4B BE if flags&0x01] || [nonce:4B BE if flags&0x02]

0xE1 (Qlyph-MAC · HMAC-SHA256-64):  [0xE1] || meta(K_len=2) || [len:LEB128] || [mac8:8B] || [inner:len B]
0xE2 (Qlyph-SIG · ECDSA P-256):     [0xE2] || meta(K_len=4) || [len:LEB128] || [sig:64B] || [inner:len B]
```

- **`flags` Bitmask (`1 B`):**
  - `bit 0 (0x01) = HAS_EXP`: 32-bit unsigned big-endian Unix epoch expiration timestamp `exp` (seconds).
  - `bit 1 (0x02) = HAS_NONCE`: 32-bit unsigned big-endian monotonic counter `nonce`. Both flags **MAY** be set simultaneously without overloading.
- **Key Identifier Derivation:**
  - `0xE1`: `keyId = SHA-256("QLYPH-HMAC-ID\0" || rawSecret)[0..1]` (`2 B`).
  - `0xE2`: `keyId = SHA-256(rawUncompressedP256PubKey_65B)[0..3]` (`4 B`, SEC 1 `0x04 || X || Y` format).
- **Domain-Separated Signing Transcripts:**
  - `0xE1`: `mac8 = HMAC-SHA256(K_hmac, "QLYPH-MAC-V2\0" || meta || inner)[0..7]` (`8 B`, verified in constant time).
  - `0xE2`: `sig = ECDSA-P256-SHA256(K_priv, "QLYPH-SIG-V2\0" || meta || inner)` encoded as `64 B` fixed-width IEEE-P1363 `(r_32B || s_32B)`.
- **Verification Outcomes & Threat-Model Boundaries:**
  - Verifiers return `status ∈ {'verified', 'expired', 'invalid', 'untrusted_key'}`: if `keyId` is absent from the local trust store $\to$ `'untrusted_key'`; else if cryptographic verification fails $\to$ `'invalid'`; else if `HAS_EXP` and `exp < floor(Date.now()/1000)` $\to$ `'expired'`; else `'verified'`.
  - *Security Scope:* `0xE2` prevents offline payload/URI forgery (*quishing*) without exposing signing keys on scanners. `0xE1` shares a symmetric secret across verifiers and carries a 64-bit truncation bound ($2^{-64}$ per offline guess; verifiers **MUST** rate-limit automated queries and **MUST NOT** deploy `0xE1` across untrusted multi-node fleets). `HAS_EXP` relies on verifier clock integrity and does not block replay prior to `exp`; stateful replay prevention requires `HAS_NONCE` (`nonce > lastSeen[keyId]`). Neither signature alone prevents 1:1 physical photocopying of a genuine sticker onto a counterfeit item without binding an external serial/fixture ID or physical `CDP` digest.

---

## 4. Macro-Tier Specification: `Qlyph MACRO` ($N = 1944$ Concatenated Boards)

### 4.1 The 16 Rectangular Board Geometries (`MACRO_GRIDS[0..15]`)

A `MACRO` board of index `gridIdx ∈ {0..15}` tiles `cols × rows` self-calibrating `46×46` tiles inside a `7`-module perimeter (`TILE_PITCH = 46`, `BOARD_BORDER = 7`), giving total dimensions $w = 46\,\text{cols} + 14$ and $h = 46\,\text{rows} + 14$:

| `gridIdx` | Tiles (`cols×rows`) | Total Tiles $N_{\text{tiles}}$ | Board $w \times h$ ($\text{mod}$) | Aspect $w/h$ | Fibonacci Pair? | Coprime Stride $s$ | Max Stream (`C4`, $R=2/3$) | Max Stream (`C8`, $R=5/6$) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `0` | `1×1` | `1` *(LDPC-only)* | `60×60` | `1.000` | Yes ($F_1, F_2$) | `1` | `314 B` | `596 B` |
| `1` | `2×1` | `2` | `106×60` | `1.767` | Yes ($F_3, F_2$) | `1` | `628 B` | `1,192 B` |
| `2` | `3×2` | `6` | `152×106` | `1.434` | Yes ($F_4, F_3$) | `5` | `1,884 B` | `3,576 B` |
| `3` | `4×2` | `8` | `198×106` | `1.868` | Intermediate | `5` | `2,512 B` | `4,768 B` |
| `4` | `4×3` | `12` | `198×152` | `1.303` | Intermediate | `7` | `3,768 B` | `7,152 B` |
| `5` | `5×3` | `15` | `244×152` | `1.605` | Yes ($F_5, F_4$) | `8` | `4,710 B` | `8,940 B` |
| `6` | `6×4` | `24` | `290×198` | `1.465` | Intermediate | `17` | `7,536 B` | `14,304 B` |
| `7` | `7×4` | `28` | `336×198` | `1.697` | Intermediate | `17` | `8,792 B` | `16,688 B` |
| `8` | `8×5` | `40` | `382×244` | `1.566` | Yes ($F_6, F_5$) | `27` | `12,560 B` | `23,840 B` |
| `9` | `9×6` | `54` | `428×290` | `1.476` | Intermediate | `35` | `16,956 B` | `32,184 B` |
| `10` | `10×6` | `60` | `474×290` | `1.634` | Intermediate | `37` | `18,840 B` | `35,760 B` |
| `11` | `11×7` | `77` | `520×336` | `1.548` | Intermediate | `48` | `24,178 B` | `45,892 B` |
| `12` | `13×8` | `104` | `612×382` | `1.602` | Yes ($F_7, F_6$) | `63` | `32,656 B` | `61,984 B` |
| `13` | `14×9` | `126` | `658×428` | `1.537` | Intermediate | `79` | `39,564 B` | `75,096 B` |
| `14` | `16×10` | `160` | `750×474` | `1.582` | Intermediate | `99` | `50,240 B` | `95,360 B` |
| `15` | `16×13` | `208` | `750×612` | `1.225` | Top Capacity | `129` | `65,312 B` | `123,968 B` |

*(Note: Capacities in the last two columns denote raw tile stream capacity $N_{\text{tiles}} \cdot S$ at zero outer parity tiles; in practice `chooseOpticalConfig` reserves $16\%\!-\!34\%$ Cauchy parity tiles for every multi-tile board $k \ge 2$, while `1×1` has $k=1$ and relies exclusively on inner `QC-LDPC`.)*

### 4.2 Archive Envelope & Outer Stream Framing (`core.js`, `codec.js`)

Given an input file of byte length $L_{\text{raw}} \le 24\;\text{MiB}$ (`25,165,824 B`) and UTF-8 filename `name` ($1 \le L_{\text{name}} \le 1024$):

```text
body   := [mode:1B][nameLen:2B BE][rawLen:4B BE][sha256(raw):32B][name:nameLen B][compressedPayload]
stream := [bodyLen:4B BE][body]
```

- **Compression `mode` (`0..8`):** `0` = uncompressed; `1` = `gzip`; `2` = `brotli` (WASM q11); `3, 4` = byte-plane transposed (`stride 4`) + `gzip`/`brotli`; `5, 6` = delta-coded + `gzip`/`brotli`; `7, 8` = lossless nested Deflate/ZIP container recompression (`nested.js`) + `gzip`/`brotli`. Upon recovery, decoders **MUST** verify `recovered.length == rawLen` and `SHA-256(recovered) == body[7..39]` byte-for-byte.
- **Archive Identifiers:** `id = SHA-256(body)[0..15]` (`16 B`), `shortId = (id[0] << 8) | id[1]` (`uint16` big-endian).

### 4.3 Extended Binary `Golay(24,12)` Format Strips (`ldpc.js`, `raster.js`)

1. **12-Bit Format Word:** For side `sideId ∈ {0: Top, 1: Right, 2: Bottom, 3: Left}`:
   ```math
   v_{12} = \big((\text{ver}\&3) \ll 10\big) \;\big|\; \big((\text{gridIdx}\&15) \ll 6\big) \;\big|\; \big((\text{colorMode}\&3) \ll 4\big) \;\big|\; \big((\text{ldpcRate}\&3) \ll 2\big) \;\big|\; (\text{sideId}\&3)
   ```
   with **`ver = 2`** in Core Profile v1.
2. **Systematic Generator Matrix:** The 24-bit codeword is `cw24 = (v12 << 12) | p12` ($d_{\min} = 8$), where the 12-bit parity `p12` is the $\mathbb{F}_2$ XOR of `GOLAY_B[i]` over all $i \in \{0..11\}$ with `(v12 >>> i) & 1 == 1`:
   ```text
   GOLAY_B[0..11] = [0xffe, 0xdc5, 0xb8b, 0x717, 0xe2d, 0xc5b, 0x8b7, 0x16f, 0x2dd, 0x5b9, 0xb71, 0x6e3]
   ```
3. **Clockwise Border Rendering:** Let $f_{\text{step}} = \min\!\big(2.0,\, (\min(w,h) - 16)/24\big)$, $f_{\text{span}} = 24\,f_{\text{step}}$, $x_0 = (w - f_{\text{span}})/2$, and $y_0 = (h - f_{\text{span}})/2$. Inside the format band $[4.3, 5.9)$ from each edge, bit $i \in \{0..23\}$ (`MSB = i=0`: `((cw24 >>> (23 - i)) & 1) ? 0 : 9`) is painted clockwise along Top ($x$ increasing from $x_0$), Right ($y$ increasing from $y_0$), Bottom ($x$ decreasing from $x_0 + f_{\text{span}}$), and Left ($y$ decreasing from $y_0 + f_{\text{span}}$).

### 4.4 Intra-Tile `46×46 = 2,116` Module Architecture (`getBoardTileMaps`)

Every tile $(tx, ty)$ ($0 \le tx < \text{cols},\, 0 \le ty < \text{rows}$) contains $46^2 = 2,116$ modules with `8.13%` total structural/calibration overhead and `91.87%` coded payload:

1. **Photogrammetric Saddle Crossings (`4` modules, `0.19%`, `kind = 0`):** Tile corners `(0,0)` and `(45,45)` are set to `0` (Obsidian); `(45,0)` and `(0,45)` are set to `7` (Ceramic Pearl). Combined with adjacent tiles and the border rail (`set(vx-1,vy-1,0); set(vx,vy-1,7); set(vx-1,vy,7); set(vx,vy,0)` at every lattice vertex $v_x = 7 + 46\,tx,\, v_y = 7 + 46\,ty$), every tile corner forms an exact $2 \times 2$ checkerboard saddle point (`■□ / □■`) invariant to monotonic brightness transforms.
2. **Eight `2×2` RGB Calibration Swatches (`32` modules, `1.51%`, `kind = 1`):** Placed at top-left coordinates `(u0, v0, rgbIdx)`:
   ```text
   TILE_SWATCHES = [[4,0,0], [0,4,7], [40,0,1], [44,4,6], [0,40,2], [4,44,5], [44,40,3], [40,44,4]]
   ```
   providing all 8 RGB cube corners per tile for local `3×4` affine color unmixing.
3. **Grand Fibonacci Spiral, Golden-Section Axes & Phyllotaxis Pilots (`136` modules, `6.43%`, `kind = 2`):**
   - Across the global interior domain $d_w = 46\,\text{cols},\, d_h = 46\,\text{rows}$, for `cols >= 2`, nested Golden-Section dividers are plotted at $x_1 = \text{round}(0.618034\,d_w)$, $y_1 = \text{round}(0.618034\,d_h)$, $x_2 = \text{round}(0.854102\,d_w)$, $y_2 = \text{round}(0.381966\,d_h)$ (plus $x_3, y_3$ when `cols >= 5`), and the continuous logarithmic Fibonacci spiral $r(\theta) = 1.35\,\varphi^{2\theta/\pi}$ ($\theta_i = 0.0045\,i$) radiates from the Golden Eye $(e_x, e_y) = (x_1 + 0.62(x_2 - x_1),\, y_2 + 0.42(y_1 - y_2))$ (or board center with $r_0 = 0.9$ when `cols == 1`).
   - Each tile allocates up to `120` of its `136` pilots from these priority-bucketed curve layers (`prio = 9..1`, distributing evenly across the lowest partially included priority bucket so curves never truncate abruptly), encoding role bits in `seed >> 4` (`1` $\to$ Ceramic Pearl `#F8FAFE`, `2` $\to$ Obsidian flank `#080C16`, `3` $\to$ Solar Gold `#FFD60A` at the Golden Eye).
   - Remaining pilot slots up to **`TILE_PILOTS = 136`** are filled via Golden-Angle phyllotaxis (`r = sqrt((k+0.5)/136) * (46*0.56)`, minimum separation $d^2 \ge 4$, LCG fallback seeded by `0x9e3779b9 ^ (tx*73 + ty*139)`) balancing all 4 `C4` indices (`>= ~24` pilots/color/tile).
4. **Outward Spiral Payload Ordering (`1,944` modules, `91.87%`, `kind = 3`):** All remaining `1,944` cells are sorted by `(floor(r / 2.2)*8 + sp*2, v, u)` outward from the board-wide Golden Eye $(e_x, e_y)$.

### 4.5 Striped `GF(256)` Cauchy MDS, 2D Golden-Stride Bijection & Tile Framing

1. **Galois Field $\mathbb{F}_{2^8}$:** Defined modulo primitive polynomial $p(x) = x^8 + x^4 + x^3 + x^2 + 1$ (`0x11d`, generator $\alpha = 2$).
2. **2D Coprime Golden-Stride Interleaver (`tileSlotAt`):** For $N_{\text{tiles}} = \text{cols} \cdot \text{rows}$, let $s = \text{goldenStride}(N_{\text{tiles}})$ be the integer closest to $\text{round}(N_{\text{tiles}}/\varphi)$ (tie-breaking to $s + d$ before $s - d$ for $d = 0, 1, \dots$) satisfying $\gcd(s, N_{\text{tiles}}) = 1$. Physical tile $(tx, ty)$ carries logical slot:
   ```math
   \text{slot}(tx, ty) = \big((ty \cdot \text{cols} + tx) \cdot s\big) \bmod N_{\text{tiles}}
   ```
3. **Striped Systematic Cauchy MDS (`G = 48`, `cauchySymbol`):** Let symbol payload size be $S = (c_m + 1)\cdot B_{\text{LDPC}}(r) - 10$ bytes (`TILE_HDR = 10`), $k = \lceil L_{\text{stream}} / S \rceil$, and stripe count $n_g = \lceil k / 48 \rceil$.
   - **Systematic slots ($\text{slot} < k$):** carry slice `stream[slot*S .. min(L_stream, (slot+1)*S)]` (zero-padded to $S$ bytes).
   - **Parity slots ($\text{slot} \ge k$):** belong to round-robin stripe $g = \text{slot} \bmod n_g$ of data length $n = \lceil (k - g)/n_g \rceil \le 48$, with Cauchy row parameter $\text{row} = 64 + \lfloor \text{slot}/n_g \rfloor - n$ (requiring $\text{row} < 256 \implies$ up to `192` parity symbols per stripe, well inside $\mathbb{F}_{256}$):
     ```math
     \mathbf{P}_{\text{slot}} = \bigoplus_{j=0}^{n-1} (j \oplus \text{row})^{-1} \otimes_{\mathbb{F}_{256}} \mathbf{D}_{g + j \cdot n_g}
     ```
     Because $\gcd(s, N_{\text{tiles}}) = 1$ and $g = \text{slot} \bmod n_g$, contiguous 2D erasures (horizontal glare bands, vertical tears, circular stains) disperse quasi-uniformly across all $n_g$ stripes.
4. **10-Byte Tile Header & Seeded `CRC-32` (`qlyphTileCrc`):** Each tile forms an information buffer `buf` of $(c_m + 1)\cdot B_{\text{LDPC}}(r)$ bytes:
   ```text
   buf[0..1] = shortId (uint16 BE)
   buf[2..3] = slot    (uint16 BE)
   buf[4..5] = k       (uint16 BE)
   buf[6..9] = crc32   (uint32 BE)
   buf[10..] = cauchySymbol(stream, k, S, slot) (S bytes)
   ```
   where `crc32` is standard reflected IEEE 802.3 `CRC-32` (polynomial `0xedb88320`) chained over `buf[0..5]` then `buf[10..end]` starting from mode-separated initial state `seed = ~(0x42430301 ^ (colorMode << 8) ^ (ldpcRate << 4))` — binding color mode and LDPC rate cryptographically into every tile's syndrome check.

### 4.6 Inner Quasi-Cyclic `QC-LDPC` ($N = 1944, Z = 81, n_b = 24$) & Lossless PNG Fast-Path

1. **Code Parameters (`ldpc.js`):** IEEE 802.11n/ac-class dual-diagonal quasi-cyclic base matrices `LDPC_BASES[0..3]` with lifting factor $Z = 81$, block columns $n_b = 24$ ($N = 1944$), girth $\ge 6$ (`0` four-cycles across all 4 rates), information block columns `LDPC_KB = [12, 16, 18, 20]` (rates `1/2, 2/3, 3/4, 5/6`), and byte capacities **`LDPC_INFO_BYTES = [121, 162, 182, 202]`** ($\lfloor k_b \cdot 81 / 8 \rfloor$; trailing $(k_b \cdot 81) \bmod 8 \in \{0, 2, 4\}$ bits in each codeword are zero-padded).
2. **Encoding, Coprime Permutation & Whitening (`ldpcEncode`):** `buf` is split into $n_{\text{cw}} = \text{colorMode} + 1$ equal slices of `LDPC_INFO_BYTES[ldpcRate]` bytes (unpacked LSB-first per byte). Dual-diagonal parity sub-blocks $p_0, \dots, p_{m_b-1}$ ($m_b = 24 - k_b$, bridge row $r_{\text{mid}} = \lfloor m_b / 2 \rfloor$) are computed in $O(N)$ XORs, then mapped to channel order via coprime affine permutation $\pi(i) = (733\,i + 137) \bmod 1944$ ($\gcd(733, 1944) = 1$) and XORed with the xorshift32 whitening mask seeded at `0x6b2f91d3`.
3. **Channel Modulation (`encodeModuleColor`):** Module $m \in \{0..1943\}$ maps to palette index:
   - `C2`: `cw[0][m] ? 7 : 0`
   - `C4`: `C4_COLORS[(cw[m & 1][m] << 1) | cw[(m + 1) & 1][m]]` (ping-pong codeword interleaving across bit planes)
   - `C8`: `(cw[r0][m] << 2) | (cw[(r0+1)%3][m] << 1) | cw[(r0+2)%3][m]` with $r_0 = m \bmod 3$.
4. **Indexed-PNG Lossless Container Profile (`optical.png` / `nativeRead`):** Reference PNGs encode as 4-bit indexed-color (`IHDR` `bitDepth = 4, colorType = 3`), with a 16-entry `PLTE` chunk (`48 B`): entries `0..9` hold `RGB8[0..9]`, entry `14` holds magic `[66, 67, 3]` (`"BC\x03"`), and entry `15` (` MACRO`) holds `[scale, gridIdx, (colorMode << 4) | ldpcRate]` (on `NANO`/`STRIP`, entry `14` holds `[66, 67, 4]` `"BC\x04"` and entry `15` holds `[scale, tierIdx, colorMode]`). Any re-saved, screenshotted, or photographed image simply bypasses `nativeRead` and enters the optical `scanPixels` pipeline.

---

## 5. Optional Optical Extension Profiles (Level 2)

1. **Hierarchical Cover Superposition (`superposition.js`):** Over interior payload modules (`kind == 3`) of a `C4` or `C8` `MACRO` board, adds an odd-parity fine tetrahedron perturbation $\Delta\mathbf{c} \in \pm 22 \cdot \{(-1,-1,-1), (+1,+1,-1), (+1,-1,+1), (-1,+1,+1)\}$ in truecolor `RGB8` (`FINE_DELTA_RGB = 22` vs `~200` base vertex separation), carrying an independent `C4`-framed `QC-LDPC` stream (`CRC-32` verified). Standard Level-1 readers decode the base layer transparently; superposition-capable readers subtract per-base-color empirical centroids (`extractFineTile`) plus sub-pixel `findShift` to recover both streams at close range.
2. **Zero-Swatch `v5` Tiles (`buildOpticalGridV5` / `decodeTileV5`) & `D6` Checkerboard Lattice (`lattice.js`):**
   - *Zero-Swatch:* omits the `32` swatch modules (`kind = 1`), calibrates the `3×4` affine unmix from the `136` balanced pilots + `4` corner anchors, and uses the freed `32` modules (`dataN = 1976`, `+1.65%`) for repetition bits `EXT_POS[j] = (61*j + 7) % 1944` on opposite constellation vertices (`0/3` in `C4`, `0/7` in `C2`/`C8`), soft-fused only when mean pilot variance `< 0.15`.
   - *`D6` Checkerboard Set-Partitioning:* pairs two `C8` modules into $\mathbb{R}^6$ and restricts to the 32-point even-parity sublattice $\text{popcount}(a) \equiv \text{popcount}(b) \pmod 2$ (`5 bits / 2 modules`, rate `5/6`, $d^2_{\min} = 8$, $+3.01\text{ dB}$ Euclidean distance gain).
3. **Rateless `Qlyph Stream` + 64-Phase Optical Vernier (`qstream.js`):** Replaces static Cauchy slots with rateless `GF(256)` random-linear frames (`frameIdx < k` systematic; `frameIdx >= k` pseudorandom xorshift32 linear combinations seeded by `imul(frameIdx + 1, 2654435761) >>> 0`), broadcasting identical tile codewords across a board for spatial diversity and rotating a `2×1` Solar Gold Vernier pip across `VERNIER_STEPS = 64` top-rail positions (`x = round(2 + ((frameIdx % 64)/64)*(w - 5)), y = 1`) for pre-LDPC rolling-shutter duplicate rejection.

---

## 6. Deterministic Conformance Vectors (`web/vectors.py`)

Running `python web/vectors.py` generates `dist/vectors/` (7 deterministic PNG fixtures, `.expected.bin` binary sidecars, and `manifest.json`) using a fixed LCG (`seed = 123456789`, zero cryptographic randomness) and verifies every fixture byte-for-byte through the full `scanFile` optical decoder before emission. All vectors pin `ransCorpusVersion = 1` and `ransCorpusSha256 = "0e72b7df159f17be9dbc1a362daf10c963a03e8095bab18d2009331081574cad"`:

| Vector ID | Profile | `ver` | Grid ($W_g \times H_g$) | Scale | Mode / Rate | Reference PNG `SHA-256` |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `strip-ean-bw` | Level 2 (`STRIP`) | `1` | `27×11` | `28` | `C2` · Polar `5/8` | `b5823384f0a35b8e7ca8239c6b0608162deb5f2d8002b3619f844cb8e24dd92c` |
| `nano-ean-bw` | **Core v1 (`NANO`)** | `1` | `17×17` | `28` | `C2` · Polar `5/8` | `08802c41dc0153ddd3f519ae8f6e1860fcb7ca995a54b89bdc812ddd7cd631d8` |
| `nano-url-c4` | **Core v1 (`NANO`)** | `1` | `17×17` | `28` | `C4` · Polar `5/8` + `rANS` | `fcee8270421501a1e691d582b66bb861572aeaf05a05dceb6154f49b1ba43710` |
| `nano-gs1` | **Core v1 (`NANO`)** | `1` | `17×17` | `28` | `C4` · Polar `5/8` + `0xC6` | `6a226081d27318da0d459f85d27ebf3dec28bb104f7d4f35c32e35f842ccb893` |
| `nano-json-c4` | **Core v1 (`NANO`)** | `1` | `17×17` | `28` | `C4` · Polar `5/8` + `rANS` | `c9a6b304eaa87a0f9240e07d08f648941dbac3b96092d3124245e04d5097d343` |
| `macro-demo-c4` | **Core v1 (`MACRO`)** | `2` | `152×106` (`3×2`) | `10` | `C4` · LDPC `2/3` | `e48d296dccbf4a562f3a806e3972679d086207dce08ee6b83faa81ffbb146847` |
| `macro-rand-c8` | **Core v1 (`MACRO`)** | `2` | `198×152` (`4×3`) | `8` | `C8` · LDPC `2/3` | `1c4d7d5a6ed25d200be0ad68555f940bb3008a7370aeadeaadbbb6169fbfd130` |

**Compliance Criterion:** An independent encoder conforms to **Qlyph Core Profile v1** iff, for identical inputs and deterministic layout parameters, its decoded payload and CRC/SHA-256 digests match `manifest.json`; an independent decoder conforms to **Qlyph Core Profile v1** iff it recovers the exact byte sequence (`expectedText` or `.expected.bin`) from all 6 Core Profile v1 PNGs (and all 7 when claiming `STRIP` extension support) using purely optical pixel sampling (ignoring `PLTE` entries `14..15`).
