# Beyond Code

Beyond Code stores a file in the pixels of a single illustrated PNG. A reader can
recover the bytes offline without the original painting, an account, a link or
a second copy of the input file.

**Always keep the original PNG.** The optical profile can also recover some small
payloads from photographs. A screenshot or a photograph of a dense digital PNG
cannot preserve its data. Anyone with a readable image can recover the contents.
Compression, colour modulation and checksums provide no confidentiality.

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
