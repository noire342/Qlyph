# Static format 1.0 and Dual 2.0 beta

This document describes the files produced by this reference implementation.
The byte order is big-endian unless a specific transform defines otherwise.
A reader should check all sizes before allocating and return bytes only after
the final checksum passes.

## Envelope

| Offset | Bytes | Value |
| --- | ---: | --- |
| 0 | 1 | Compression mode |
| 1 | 2 | UTF-8 filename length, 1 to 1024 |
| 3 | 4 | Length of the original file |
| 7 | 32 | SHA-256 of the original file |
| 39 | variable | UTF-8 display name, never a path |
| following | variable | Stored or reversibly compressed bytes |

The first 16 bytes of the SHA-256 of this entire envelope identify the block
set. The application must validate the recovered file separately. Neither
digest proves the identity of the sender.

| Mode | Transform |
| --- | --- |
| 0 | Stored bytes |
| 1 | Gzip |
| 2 | Brotli |
| 3 | Reordered Protobuf fields, then Brotli |
| 4 | Raw Deflate |
| 5 | Independent sections of up to 8 MiB with a one-byte mode (0, 2 or 4), four-byte stored length and bytes |
| 6 | Reproducible Gzip stream with a preserved header and trailer |
| 7 | Reversible transformation of nested compressed records, then Brotli |
| 8 | Protobuf delta transform and Brotli |

The reference transforms are in `codec.js`, `nested.js` and `dp.js`. An
encoder can always emit mode 0. Compression candidates must reconstruct the
original file byte for byte. Compressed or encrypted inputs may not shrink.

## Erasure recovery

The envelope is split into 320-byte source symbols. Pad the final symbol with
zeros. With k source symbols, distribute them cyclically across ceil(k / 48)
groups. Keep the systematic symbols and add Cauchy parity rows in GF(256),
using polynomial 0x11d. For column i and parity index j in one group, the
coefficient is the field inverse of (64 + j) XOR i. A group without enough
independent rows cannot be recovered. The two hashes are checked after
reconstruction and expansion.

## Digital carrier

The raster is an uninterlaced, unfiltered RGB PNG. Each tile has 320 data
bytes and a four-byte CRC bound to its slot. Header tiles repeat the block
set ID, length, tile count and a local CRC. These tiles are spread across the
image. One IDAT per strip and stored Deflate blocks make subsequent strips
addressable even if a damaged strip breaks the enclosing PNG checksum.
Preserve the exact original file including its container layout.

- RGB8 uses 18 by 12 pixels per tile, four low bits per colour component.
  A small native fallback uses an 11 by 17 tile canvas with extra parity.
- RGB16 uses 13 by 5 pixels per tile, with 13 low bits per channel and one
  bit carried by the joint parity of high colour levels. Each pixel encodes
  five bytes. The last byte of the tile is padding.
- The encoder chooses nearby display colours. The visible high bits of a
  pixel influence the mask of the next pixel. The mask resets at each tile.
  The decoder derives those levels from the image. No external image key
  is required.
- The current reader also accepts earlier 9 by 8 RGB16 tiles. Old browser
  variants have compatibility paths in `dense.js`.

## Optical carrier

The artwork supplies local colour choices. Light and dark pairs retain
luminance separation. Corner marks, smaller landmarks and redundant edge
data support alignment. The camera path estimates geometry from the captured
image, resamples the projected grid, checks symbols and combines surviving
blocks. The original palette PNG can take a direct path. See `raster.js`,
`vision.js` and `core.js` for the sampling, error correction and geometry.

Image quality, focus, display resolution, glare and how much of the frame
is occupied by the code all affect recovery. Dense digital exports use more
bits per pixel than the optical path can distinguish.

## Dual composition

Dual combines two existing envelopes within a single RGB PNG. The full
envelope uses the dense carrier. An independent optical envelope occupies
the visible luminance pattern of that same raster. There is no extra PNG
chunk, remote reference, lookup table of user data or second required file.

The browser first generates the optical grid from the partial archive and
the artwork. It aligns whole modules when practical and extends edge pixels
to the nearest strip boundary to limit spatial jitter. The optical landmarks
replace the digital artwork markers. The dense encoder then chooses nearby
RGB channel values to encode the full envelope, including at the landmarks.
RGB8 is preferred for small and medium archives. Larger inputs use the
streaming RGB16 path. A Dual PNG can be larger than a plain digital export.

The optical layer uses the same inner Reed–Solomon code and independent
interleaved erasure groups as the standalone optical carrier. It targets
50% extra blocks up to 24 source blocks and 25% above that, with the final
grid rounded up to a square. Enlarging each module can improve a blurred
capture more than adding another row of smaller modules.

The studio reconstructs a reduced gzip Protobuf using a field allowlist.
It tries to keep all anime and manga titles, their source IDs, URLs,
categories and marked episodes or chapters within an 8 or 24 KiB gzip
budget. If the selected tier is too large it tries representative progress
per title, then the latest positions that fit. The reduction can drop
categories. Inputs containing novels or unrepresentable title identifiers
are ineligible. URLs and titles may still contain sensitive information.

The emergency file name is `Nyanime-PARZIALE-<sha256>.nyabk`, with the
64 hexadecimal digits of the full file digest. This association is covered
by the optical envelope ID. The optical payload has its own SHA-256. These
checks detect accidental changes and do not authenticate the creator.
Decoders must keep block sets separate. A native PNG read takes precedence
over optical recovery. Never interpret a partial result as full recovery.
The original PNG and every simulated photo are checked against their own
payload bytes in the offline integration tests.
