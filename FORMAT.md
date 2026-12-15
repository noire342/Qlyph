# Qlyph (`BC03` · `FRAME + Chevron`) Binary & Optical Specification

This document specifies the **Qlyph** optical (`STRIP`, `NANO`, `MACRO`) and digital (`Dense PNG`, `High-Contrast Dual`) formats implemented in this repository. All multi-byte integers are big-endian unless stated otherwise. A reader validates all bounds and checksums before allocating and returns recovered bytes only after full cryptographic/CRC verification passes.

## 1. File Envelope (MACRO, Dense, and Nano File Mode)

| Offset | Bytes | Value |
| --- | ---: | --- |
| 0 | 1 | Compression mode (`0`–`8`: stored, gzip, Brotli, Protobuf lanes+Brotli, deflate, chunked, reversible gzip, nested ZIP+Brotli, Protobuf delta+Brotli) |
| 1 | 2 | UTF-8 display filename length (`1..1024`) |
| 3 | 4 | Original uncompressed file length |
| 7 | 32 | SHA-256 of the original file |
| 39 | variable | UTF-8 filename (never a path) |
| following | variable | Stored or reversibly compressed payload |

For optical (`MACRO`) encoding, `stream = uint32(body.length) || body`, archive ID `id = SHA-256(body)[0..15]`, and optical tile headers carry `shortId = id[0..1]`.

## 2. Self-Adapting Micro-Glyphs (`Qlyph STRIP` & `Qlyph NANO`)

Short payloads (retail numbers, GS1 Digital Link, URLs, Wi-Fi, Robot/AI JSON, vCards, or file envelopes ≤ 232 B) automatically scale to 6 razor-thin **Frame + Chevron** geometries (`Gw = Sw + 4`, `Gh = Sh + 4`; outer white quiet zone `[0..0.78]`, obsidian frame rail `[0.78..1.46]` with centerline `FC = 1.12` and corner chevrons `[0.58..1.46]`, inner white isolation moat `[1.46..2.0]`, interior data `[2..G-2]`):

| Tier | Total Grid (`Gw × Gh`, incl. quiet zone) | Interior (`Sw × Sh`) | Polar Data Modules `N` | Capacity (`B&W` / `C4` / `C8`) |
| --- | --- | --- | ---: | --- |
| `STRIP-1` | **`27 × 11`** (297 mod) | `23 × 7` | `128` | `8 B` / `18 B` / `24 B` |
| `STRIP-2` | **`47 × 11`** (517 mod) | `43 × 7` | `256` | `18 B` / `38 B` / `54 B` |
| `NANO-17` | **`17 × 17`** (289 mod) | `13 × 13` | `128` | `8 B` / `18 B` / `24 B` |
| `NANO-21` | **`21 × 21`** (441 mod) | `17 × 17` | `256` | `18 B` / `38 B` / `54 B` |
| `NANO-29` | **`29 × 29`** (841 mod) | `25 × 25` | `512` | `38 B` / `78 B` / `114 B` |
| `NANO-37` | **`37 × 37`** (1,369 mod) | `33 × 33` | `1,024` | `78 B` / `158 B` / `234 B` |

- **Polar Codes (`polar.js`):** CRC-16-CCITT Aided Successive Cancellation List (`CA-SCL`, `L = 8`) over `N ∈ {128, 256, 512, 1024, 2048}` (3GPP-style reliability ordering up to `N = 1024` + custom Polarization-Weight extension for `N = 2048`). `C2` uses `1 × Polar(N)`, `C4` uses `1 × Polar(2N)` (higher blocklength gain), `C8` uses `3 × Polar(N)` with cyclic channel rotation.
- **Balanced Walsh–Hadamard `RM(16,5)` (`d_min = 8`):** maps 18 `(tierIdx, colorMode)` states to balanced 8-black / 8-white codewords (`v5 ∈ [1..15, 17..19]`, avoiding all-0 and all-1) along the interior perimeter directly bordering the pure white moat for shadow-immune local normalization.
- **Semantic Micro-Packer (`nano.js`):**
  - `0x80..0xBF` (1-byte header) / `0x01` (2-byte): **Shannon-optimal `BigInt` base-10 binary packing** (`ceil(n · log₂(10) / 8)` bytes ≈ **3.322 bits/digit** — 13 digits = 6 B + 1 B header = 7 B).
  - `0x40..0x7F` (1-byte header) / `0x02`: compact UTF-8.
  - `0xC0..0xC8`: 1-byte URI/GS1/Robot-JSON/Wi-Fi/UUID prefix dictionary (`https://`, `http://`, `https://www.`, `WIFI:T:WPA;S:`, `mailto:`, `tel:`, `https://id.gs1.org/01/`, `{"t":"`, `urn:uuid:`).
  - `0x03`: raw Deflate. `0x00`: full SHA-256 file envelope (≤ 232 B).
- **Coherent Multi-Shot Soft-LLR Fusion (MRC):** if multiple noisy/occluded Nano/Strip photos fail single-shot decoding, `Collector` coherently sums their soft channel LLRs (`LLR_total = Σ LLR_shot`, up to +3 dB SNR gain per independent noisy shot) before Polar `CA-SCL (L=8)`.

## 3. Macro Optical Carrier (`Qlyph MACRO`)

- **Tile grid:** `cols × rows` square lattice (`1×1` up to `16×16`), pitch **`46 × 46 = 2,116`** modules/tile.
- **Razor-thin border (`BC03_BORDER = 9` modules/side, `W = cols × 46 + 18`):**
  - Outer white quiet zone `[0..1.1]`, continuous obsidian Frame `[1.1..2.9]` (centerline `FC = 2.0`, subtle corner chevrons `[0.75..2.9]` + BR cyan orientation pip), inner white isolation moat `[2.9..5.0]`, 4 redundant `2×2`-bar **Extended Binary Golay(24,12)** format strips on `[5..6]`, inner white moat `[7..8]`.
- **Tile interior (`46 × 46 = 2,116` modules — only `8.1%` intra-tile overhead):**
  - **`4` modules (0.19%):** four `1×1` corner pixels forming invisible **`2×2` photogrammetric checkerboard saddle crossings (`■□ / □■`)** at every tile vertex (`-89%` anchor overhead vs `6×6` bullseyes).
  - **`32` modules (1.51%):** 8 `2×2` RGB cube calibration swatches for per-tile `3×4` affine color/lighting unmixing.
  - **`136` modules (6.43%):** `1×1` **Golden-Angle Fibonacci Phyllotaxis Pilots** (`θ_k = k · 2π/φ²`, blue-noise spectrum attenuating periodic moiré/4:2:0 aliasing).
  - **`1,944` data modules (91.87%):** exact `LDPC_N` codeword length.
- **Unified RGB Cube Constellations:** `C8` (3 b/m, `[3,3,1]`), `C4` even-parity RGB tetrahedron `{K(000), C(011), M(101), Y(110)}` (`R⊕G⊕B = 0`, 2 b/m, `[3,2,2]`, Log-Sum-Exp MAP demapping), `C2` pure B&W (1 b/m, `[3,1,3]`).
- **Two-Stage FEC:** inner dual-diagonal **QC-LDPC (`N = 1,944, Z = 81, nb = 24`, girth ≥ 6, rates `1/2, 2/3, 3/4, 5/6`)** with Layered Normalized Min-Sum BP + compact 10-byte tile header (`shortId | slot | k | CRC-32`) + outer **Systematic Cauchy Erasure (`GF(256)`, `0x11d`)**.
- **Vision Pipeline (`vision.js`):** percentile luminance stretch → Dual-Topology `O(W·H)` adaptive integral binarization (dark frame loop + bright inner moat loop) → convex hull 4-gon & 5-gon (torn-corner exact 3D projective intersection) → blur-invariant dark-valley centerline line-fitting → `2×2` saddle-crossing sub-pixel lattice snapping → per-tile `3×4` unmixing → semi-blind `3×3` / `5×5` spatial+chromatic+2D-gradient `(∂I/∂u, ∂I/∂v)` Wiener MMSE → **Turbo Soft-ISI Cancellation (MMSE-PIC ↔ QC-LDPC)**.

## 4. Digital Dense PNG & High-Contrast Dual (Up to 500 MiB)

- **Dense PNG (`dense.js`, `DensePng.kt`):** standard unfiltered **24-bit RGB8** (`18×12` tiles, **12 payload bits/pixel**) or **48-bit RGB16** (`13×5` tiles, **40 payload bits/pixel**) PNG container with 320-byte Cauchy symbols, per-block CRC-32, and stored Deflate strips, rendered over a procedural Qlyph Frame + Chevron micro-grain carrier (zero external artwork).
- **High-Contrast Dual (`dual.js`):** embeds a scannable `Qlyph MACRO` optical archive (16–48 KiB) in the 4 MSBs of standard 24-bit RGB8 (`0..15` dark vs `240..255` bright → **94.1% Michelson contrast**, Δ ≈ 240/255) while the 4 LSBs per channel (12 payload bits/pixel) carry the complete lossless archive up to 500 MiB.
