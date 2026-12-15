# Qlyph v4 Technical Format Specification

**Qlyph v4** defines three optical symbol tiers (`STRIP`, `NANO`, `MACRO`) sharing a Chiral $D_4$ frame, capacity-approaching soft-decision FEC, and optional WebCrypto authentication, plus a separate lossless digital PNG container (`Dense` / `Dual`).

---

## 1. Visual Geometry, Quiet Zone & Chiral $D_4$ Orientation / Mirroring

- **Data Grid Alignment:** All interior data, pilot, swatch, and saddle-crossing modules sit on a **strictly integer-aligned orthogonal square grid** (100% solid fill, zero white corner cutouts).
- **Outer Frame & Quiet-Zone Geometry:**
  - `NANO` / `STRIP`: outer quiet margin `[0.0 .. 0.76]` mod, obsidian rail `[0.76 .. 1.48]` mod (`FC = 1.12`), inner white moat `[1.48 .. 2.0]` mod (`0.52` mod). At low print scales (`203 dpi`, `2–3 dots/mod`), sub-module frame edges quantize to integer printer dots; adding `2–4` mod external white margin on busy packaging is recommended.
  - `MACRO`: `BOARD_BORDER = 7` mod — outer quiet margin `[0.0 .. 1.0]` mod, obsidian rail `[1.0 .. 2.7]` mod (`FC = 1.85`), inner white moat `[2.7 .. 4.3]` mod (`1.6` mod), Golay strips `[4.3 .. 5.9]` mod, inner gap `[5.9 .. 7.0]` mod.
- **Chiral $D_4$ Corner Signature** (breaks all 8 symmetries of $D_4$: 4 rotations × 2 mirror/selfie reflections even in B&W and with 1 corner torn off):
  - **TL:** Solar Gold (`#FFD010` in color, Obsidian in B&W) outer L-bracket (`1.35×` arm).
  - **TR:** Medium Obsidian outer wing (`0.85×` arm).
  - **BR:** Solar Gold orientation square tucked at outer corner.
  - **BL:** Flush 90° corner.
- **Decoder $D_4$ Verification (`vision.js`, `nano.js`):** Evaluates all 8 symmetries (`orient = 0..7`), uniquely disambiguated by clockwise `sideId = 0,1,2,3` `Golay(24,12)` strips (MACRO) or clockwise `RM(16,5)` + CRC-16 Polar code (NANO/STRIP).

---

## 2. `Qlyph STRIP` & `Qlyph NANO` (Short Blocklengths: `N = 128..2048`)

- **Geometries (`Gw × Gh`, incl. built-in frame & `0.76`-mod outer quiet margin):**
  - `STRIP-1`: `27×11` (`23×7` interior, `128` data mods → `8 B` B&W, `18 B` C4, `24 B` C8)
  - `STRIP-2`: `47×11` (`43×7` interior, `256` data mods → `18 B` B&W, `38 B` C4, `54 B` C8)
  - `NANO-1`: `17×17` (`13×13` interior, `128` data mods → `8 B` B&W, `18 B` C4, `24 B` C8)
  - `NANO-2`: `21×21` (`17×17` interior, `256` data mods → `18 B` B&W, `38 B` C4, `54 B` C8)
  - `NANO-3`: `29×29` (`25×25` interior, `512` data mods → `38 B` B&W, `78 B` C4, `114 B` C8)
  - `NANO-4`: `37×37` (`33×33` interior, `1024` data mods → `78 B` B&W, `158 B` C4, `234 B` C8)
- **Format Metadata:** Balanced **Walsh–Hadamard `RM(16,5)`** (`d_min = 8`, exact 8-black/8-white codewords, `v5 ∈ [1..15, 17..19]`).
- **FEC & Polar Code Rates:** **CRC-16-CCITT Aided Successive Cancellation List (`CA-SCL`, `L = 8`) Polar Codes** (`polar.js`, 3GPP-style reliability up to `N = 1024`, PW extension for `N = 2048`), with **Variance-Weighted Soft-LLR Combining** across multiple shots (each shot's LLRs are scaled by $2/\sigma^2$ from measured pilot variance before summation):
  - **Code Rate (`K/N = 5/8 = 0.625` exact across all 6 tiers!):** `K = cwBytes × 8 + 16` (including 16-bit CRC-16). `C2` (1 codeword of length `N = dataMods`), `C4` (1 joint codeword of length `2N`, sharing one CRC-16 → `+2 B` bonus over `2×cwBytes`), `C8` (3 independent codewords of length `N` → `3 × cwBytes`, costing `4 B` of extra CRC-16 overhead vs a single joint codeword in exchange for independent channel-level decoding).
- **Binary Framing & Raw Binary Escape (Unambiguous Tag Dispatch):**
  - `0x00`: **Raw binary file envelope escape** (`[0x00][bodyLen:LEB128 varint][fileEnvelope...]`) — EVERY non-text binary file is wrapped in `0x00` by `chooseNanoLayout()`, so raw payloads starting with any byte (`0xC3`, `0xE2`, etc.) have zero parsing ambiguity and no 255-byte length limit.
  - `0x01` / `0x80..0xBF`: Base-10 `BigInt` numeric packing (`3.322 bits/digit`, 13 digits in `7 B`).
  - `0x02` / `0x40..0x7F`: UTF-8 text; `0x03`: raw-Deflate UTF-8.
  - `0xC0..0xC8`: 1-byte URI/JSON prefix dictionary (`https://`, `http://`, `https://www.`, `WIFI:T:WPA;S:`, `mailto:`, `tel:`, `https://id.gs1.org/01/`, `{"t":"`, `urn:uuid:`).

### Native Anti-Forgery & Anti-Replay Envelopes (`Qlyph-AUTH`)
- **Explicit `flags` bitmask (`1 B`):** `bit 0 (0x01) = HAS_EXP` (`4 B` uint32 Unix expiration timestamp), `bit 1 (0x02) = HAS_NONCE` (`4 B` uint32 monotonic anti-replay counter — independently combinable with `HAS_EXP`!).
- **`0xE1` Qlyph-MAC (`HMAC-SHA256`, `2-byte keyId`, closed single-verifier systems only):**
  `[0xE1][flags:1B][keyId:2B][exp?:4B][nonce?:4B][len:LEB128 varint][mac8:8B][inner:len B]`
  MAC covers `"QLYPH-MAC-V2\0" || meta || inner` (where `meta = flags || keyId || exp? || nonce?`).
- **`0xE2` Qlyph-SIG (`ECDSA P-256`, `4-byte keyId`, public verification & distributed fleets):**
  `[0xE2][flags:1B][keyId:4B][exp?:4B][nonce?:4B][len:LEB128 varint][sig:64B IEEE-P1363][inner:len B]`
  Signature covers `"QLYPH-SIG-V2\0" || meta || inner`.
- **Replay, Expiry & Threat-Model Scope:** `HAS_EXP` marks expired tokens (`status = 'expired'` when `exp < Date.now()/1000`, subject to offline device clock integrity; does NOT prevent replay inside the validity window). `HAS_NONCE` enables strict stateful anti-replay (`nonce > lastSeen`). Key distribution, trust roots, and revocation (CRL/OCSP) are external to the symbol format; preventing physical sticker cloning requires online serial tracking or challenge-response.

---

## 3. `Qlyph MACRO` (Rectangular Boards with Zero-Cost Fibonacci Spiral Pilots)

- **16 Grid Tiers (`MACRO_GRIDS[0..15]`, encoded in 4-bit `gridIdx`):**
  - Exact Fibonacci pairs: **`1×1, 2×1, 3×2, 5×3, 8×5, 13×8`** (`aspect ≈ 1.44–1.64`, `+4.8%` linear on 4:3 phone sensors, `+27.2%` linear on 16:9).
  - Intermediate capacity tiers: `4×2, 4×3, 6×4, 7×4, 9×6, 10×6, 11×7, 14×9, 16×10, 16×13`.
- **Format Strips:** 4 redundant clockwise **Extended Binary Golay(24,12)** (`d_min = 8`) strips encoding `[ver=2 (2b)][gridIdx (4b)][colorMode (2b)][ldpcRate (2b)][sideId (2b)]`.
- **Intra-Tile Budget (`46×46 = 2,116` modules/tile = `8.13%` overhead):**
  - `4` modules (`0.19%`): `2×2` photogrammetric checkerboard saddle crossings (`■□/□■`) at tile vertices.
  - `32` modules (`1.51%`): `8 × (2×2)` RGB calibration swatches (`C8` corners) for per-tile `3×4` affine unmixing.
  - `136` modules (`6.43%`): **Zero-Cost Visible Fibonacci Golden Spiral + per-tile micro-spirals + Vogel phyllotaxis pilots** (used by Huber-IRLS noise estimation & 2D Wiener MMSE equalization; `0.00%` extra overhead!).
  - `1,944` modules (`91.87%`): exact `LDPC_N = 1944` coded data modules.
- **Color Constellations:**
  - `C2` (`0`): B&W (`#080C16`, `#F8FAFE`), `1 bit/mod`.
  - `C4` (`1`): **Quantum-Gold Gray-Coded 3D Simplex** `[0 Obsidian #080C16, 1 Quantum Indigo #5C2EFF, 6 Solar Gold #FFD010, 3 Electric Cyan #00E8FC]` (`|\det| = 1`, exact Log-Sum-Exp MAP demapping, `2 bits/mod`).
  - `C8` (`2`): 8 calibrated RGB cube corners (`3 bits/mod`, requires `≥ 4–5 px/mod` under JPEG 4:2:0).
- **Concatenated Soft FEC, `G = 48` Cauchy MDS Striping & Genuine 2D Golden-Stride Mapping:**
  - Inner: **IEEE 802.11n/ac-class QC-LDPC (`N = 1944, Z = 81, nb = 24`, girth ≥ 6 with `0` four-cycles verified, rates `1/2, 2/3, 3/4, 5/6`)** with zero-allocation pooled Layered Normalized Min-Sum BP + Turbo Soft-ISI Cancellation. *(Note: single-tile `1×1` boards have `k = 1` and rely solely on inner QC-LDPC with zero outer MDS redundancy.)*
  - Outer: Systematic **Cauchy MDS Erasure Code over `GF(256)`**, striped into `ng = ceil(k / 48)` independent groups (`G = 48` max data symbols + `≤ 192` parity symbols → `≤ 240 < 255` per `GF(256)` stripe).
  - **Exact 2D Tile-to-Slot & Stripe Mapping (`raster.js`, `core.js`):** Physical tile `(tx, ty)` maps via the **2D coprime Golden-Stride bijection** `slot = ((ty*cols + tx) * stride) mod (cols*rows)` where `stride` is the nearest integer to `N/φ` with `gcd(stride, N) = 1` (e.g. `stride = 129` for `16×13 = 208`), and each slot assigns round-robin to `stripe = slot % ng`. This disperses horizontal bands, vertical tears, and compact circular stains evenly across all stripes!

---

## 4. Separate Digital Container Mode: `Qlyph Dense PNG` & `Dual` (NOT Optical!)

- **Streaming Architecture (`dense.js`):** Encodes directly into chunked PNG `IDAT` blobs without allocating a full-resolution browser `<canvas>` (Studio preview canvas is capped at `1860 px`), using `G = 48` `GF(256)` Cauchy MDS striping. Automated CI verifies end-to-end round-trips up to `1 MiB`.
- **Standard 24-bit RGB8 PNG (`12 payload bits/px`):** 4 LSBs per R, G, B channel (`18×12` pixel tile = `320 B` data/Cauchy + `4 B` CRC-32); 4 MSBs carry the visual carrier (`94.1%` Michelson contrast in Dual mode).
- **Standard 48-bit RGB16 PNG (`40 payload bits/px`, `write40`/`read40`):**
  - `39` direct payload bits in `13 LSBs` of R, G, B (`u, v, w ∈ [0..8191]`),
  - `+ 1` payload bit in the XOR parity of the 3 MSBs `(x ⊕ y ⊕ z) & 1`,
  - `= 8` effective visual carrier bits/px rendering the $O(1)$ analytical Fibonacci Golden Spiral *(note: the parity constraint forces a payload-dependent `±1` MSB step = `12.5%` full-scale dither on one channel)*,
  - Block integrity/FEC: `13×5` pixel tile (`320 B` data/Cauchy + `4 B` CRC-32 + `1 B` pad).
- **Critical Integrity Warning:** Dense PNG is a **lossless digital file container**, not a printable optical code. Re-saving or transcoding a Dense RGB16 PNG in any 8-bit editor/messenger **silently strips the 13 LSBs and destroys all embedded data**.
