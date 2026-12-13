# Beyond Code

Beyond Code stores a file in the pixels of a single illustrated PNG. A reader can
recover the bytes offline without the original painting, an account, a link or
a second copy of the input file.

**Always keep the original PNG.** A photograph loses the precision required
to reconstruct the digital payload. Dual adds a separate, smaller optical
archive to the same pixels. Both layers are unencrypted. Treat screenshots
and photos as personal data too.

## Dual 2.0 beta for Nyanime

Download the [offline studio](https://github.com/noire342/beyond-code/releases/download/v2.0.0-beta.1/Beyond-Code.html)
and open the saved HTML in Edge or Chrome. The optional Dual encoder is
available in the browser edition. The Android library keeps its existing
encoder and includes a camera reader improvement for tilted grids.

1. Try **Esempio Dual** with synthetic data, or open a compatible `.nyabk`.
   For a previous Beyond Code PNG, use **Ripristina** and then **Crea un
   nuovo Static**. A photo of an old digital image cannot be upgraded.
2. Choose **Libreria** for larger symbols or **Più progressi** for a higher
   optical budget. Check the summary of titles, categories and progress.
   **Solo PNG** keeps the smaller digital export without the optical copy.
3. Save the PNG and keep a separate verified backup while testing. To try a
   photo, display the image large, include the four corners, avoid glare
   and upload the actual shot to **Ripristina**. **Prova** can simulate two
   successive photographs and compare the resulting bytes independently.
4. The original PNG recovers the entire input file. A readable photo of
   Dual recovers a **partial emergency library** named `Nyanime-PARZIALE-…`.
   It omits APKs, settings, notes and most metadata. Reinstall extensions.
   Import that file only into an empty profile to avoid overwriting existing
   values. Older apps may not identify the partial archive. Check it in
   the studio first. Never import the synthetic demo into a real library.

The studio keeps smaller files in the existing full optical format. Dual
reduction requires a supported anime/manga library within 64 MiB before
and after gzip expansion. If all titles cannot fit, it declines the optical
copy. Digital encoding remains available within the usual memory limits.

| Optical | Digital |
| --- | --- |
| Up to 100 blocks of 320 bytes, including the envelope | Larger files, or a native-only export |
| Contrast pairs, alignment marks, inner error correction and interleaved redundancy | RGB8 or RGB16 pixels, block checksums and interleaved erasure recovery |
| Original PNG recommended. A sharp, well-framed photo can work. | Keep the exact PNG. Avoid resaving, colour conversion and photo messaging. |

## Run the offline browser edition

With Python 3.10 or later, run `python web/build.py` and open
`dist/Beyond-Code.html` in a recent Edge or Chromium browser. The HTML embeds
the codec, artwork and third-party notices. The optional studio has an Italian
interface with export, import and simulated camera tests.

The browser accepts up to 500 MiB subject to available memory. This is a file
size ceiling, not a promise of capacity on every device. The optical threshold
is based on **compressed** bytes, not on the original file size.

## Use the Android library

Build with JDK 21, the Android SDK 37 platform and the included Gradle wrapper.
The library targets Java 17 and requires Android API 26 or higher.

```sh
./gradlew :android:testDebugUnitTest :android:assembleRelease
```

Include the `android` Gradle module as a project dependency. When consuming
the standalone AAR directly, also include `org.brotli:dec:0.1.2`, which Gradle
would otherwise resolve from the project. Call both operations off the main
thread. The caller opens and closes the streams.

```kotlin
val optical = BeyondCode.encode(context, bytes, BeyondCode.TREE_OF_LIFE, output)
val restored = BeyondCode.decode(context, input)
check(bytes.contentEquals(restored))
```

Use `BeyondCode.randomArtwork()` for automatic variation. Use
`nativeOnly = true` for a stored digital PNG with no WebView dependency.
The default encoder evaluates extra compression on small inputs. It uses
a local, in-memory Android System WebView for shared transforms and optical
processing. The WebView is never attached to a window. Network loads, local
file access and persistent DOM storage are disabled. The browser studio,
demo and simulation controls are outside the Android module.

Android caps each payload at the smaller of 500 MiB and one third of the
application's maximum heap. The calling app must budget separately for
parsing its own data. Verify the destination after writing and confirm the
data type before importing it. Use private storage for personal files.

## Verification

- `python web/check.py` runs synthetic round trips in an installed Chromium
  browser. Use `--browser PATH` for a nonstandard installation.
- `python web/check.py --full` runs 14 optical originals, 98 double-photo
  simulations across the gallery and two dense digital PNGs. The photos
  are simulated. No capture is guaranteed under arbitrary real conditions.
- `node --test web/essentials.test.cjs` checks selection, 64-bit IDs, field
  filtering, legacy conversion, malformed archives and size limits.
- `python web/check_dual.py --full --ui` verifies 16 full PNG reads and 30
  reduced reads from double JPEG simulations across 14 paintings, checks
  an image without optical data and exercises both studio restore paths.
  The simulations use 2,160 px, 4° rotation, 0.7 px blur and an 8% crop
  on the first pass. All test fixtures are synthetic.
- The Android tests cover exact recovery, colour-dependent encoding,
  bounded expansion, damaged blocks, corrupted files and incomplete groups.

See [the format notes](FORMAT.md) for the binary layout and failure modes.

## Attribution

Beyond Code is by **noire342**. The software is licensed under
[Apache-2.0](LICENSE). Keep the applicable [NOTICE](NOTICE) and license
with redistributions and mark your changes. Nyanime is authorized to
integrate and distribute the library under these terms. No credit banner
is required in the backup screen.

The fourteen illustrations are available under the artwork terms in
[NOTICE](NOTICE), including a separate permission for individual encoded
images. The archive inside an image remains its owner's responsibility.
