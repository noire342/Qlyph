# Static format 1.0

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
