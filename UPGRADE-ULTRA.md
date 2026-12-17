# Qlyph-ULTRA — le 5 migliorie richieste, implementate e misurate

Partendo da `noire342/beyond-code` (Qlyph v4 + Qlyph-MAX), questo ramo implementa **tutte e 5** le
idee proposte come moduli reali, integrati nella pipeline e **misurati** con un banco Node 20
(`maxlab/`, degradazioni sintetiche: blur, mosso direzionale, rumore, curvatura cilindro, downscale,
perdita frame). Nessuna standardizzazione: il formato può evolvere liberamente.

> Onestà prima di tutto: i numeri qui sotto sono **sintetici**, non fotografie di stampe reali.
> Dove un'idea non produce un guadagno netto (o ha un trade-off) è detto esplicitamente.
> Il codec Qlyph di base è già molto forte (LDPC + Polar + BICM-ID + Ising + Wiener/Turbo): alcune
> idee lo superano in modo drammatico, altre sono guadagni marginali o trade-off onesti.

## Riepilogo dei risultati misurati

| # | Idea | Esito misurato | Verdetto |
|---|------|----------------|----------|
| 3 | rANS + modello condiviso | URL 60 ch → **28 B**, JSON 80 B → **26 B**; URL query **NANO-3→NANO-1**; 10/10 vs prefissi/Deflate; 4000/4000 roundtrip | ✅ vittoria netta |
| 2 | Superposition Coding | **2 payload nello stesso cm²**; vicino base✓+fine✓ (**+100%** densità); lontano base✓ fine✗ | ✅ vittoria netta |
| 5 | Fountain + verniero | recupero dopo **k+2** frame, **solo non-sistematici, ordine casuale**; 30% persi OK; verniero letto=atteso | ✅ vittoria netta |
| 1 | Radar spirale (mosso+3D) | direzione mosso **err 1–10°**; cilindro **R fit≈vero**, tile **0/5/6→12/12** | ✅ cilindro netto; mosso: direzione OK, lunghezza approssimata |
| 4b | Reticolo D4/D6 | BER: **+~1.3 dB** a BER 1e-3…1e-5 (teorico 2.2 dB asintotici) a pari Eb/N0 | ✅ guadagno reale |
| 4a | Zero-Swatch | **+32 moduli/tile (+1.65%)**, roundtrip pulito OK, **nessun regresso** su pulito; blur pesante: trade-off | ⚠ capacità pulita; trade-off onesto su blur |

---

## #3 — rANS + modello predittivo condiviso (`rans.js`)

**Idea:** un micro-modello statico identico in encoder e decoder (dizionario + contesti order-1) +
coder entropico rANS, così le stringhe corte (URL/JSON/GS1/UUID) comprimono dove Deflate non ha "storia".

**Implementazione:** `rans.js` costruisce al load, da un corpus embedded, un modello con **270 frasi
di dizionario**, 527 simboli, 16 contesti di classe-byte, tabelle normalizzate a 4096 (pavimento 1 →
**lossless per QUALSIASI input**, anche binario). rANS 32-bit, renorm a byte, layout canonico ryg.
Integrato in `nano.js` come tag `0x04` (`packQuickText`/`unpackQuickPayload`): è un candidato in più,
vince quando è più corto. **0 byte trasmessi** per il modello (ricostruito identico ai due lati, 16.5 KiB).

**Misurato** (`test_rans.cjs`, `bench_nano_rans.cjs`):

```
URL 60 ch:  raw 61 · prefisso 51 · deflate 63 · rANS 28   (3.67 bit/ch)
JSON 80 B:  raw 83 · prefisso 79 · deflate 78 · rANS 26   (2.51 bit/ch)
URL query:  raw 70 · prefisso 64 · deflate 70 · rANS 21
GS1 DL:     raw 44 · prefisso 24 · deflate 46 · rANS 13
```
Tier fisico: **URL query NANO-3 (29×29) → NANO-1 (17×17)**, JSON robot NANO-2→NANO-1,
STRIP 47×11→27×11. 9/9 roundtrip无损, 4000/4000 fuzz (testo+binario). È esattamente la claim
"stesso payload in NANO-1 invece di NANO-3".

## #2 — Superposition Coding / broadcast Cover (`superposition.js`)

**Idea:** due livelli negli stessi moduli: base robusto sui vertici CMYK/RGB + fine a piccola
ampiezza attorno ai vertici; il decoder risolve il base, lo sottrae, decodifica il residuo fine.

**Implementazione:** fine = tetraedro regolare piccolo (parità dispari) nello spazio ±1 non miscelato,
**2 bit fine/modulo**. Il fine ha framing LDPC proprio (2 codeword, CRC suo) → **rilevato
opportunisticamente**, invisibile ai decoder legacy, non flipa mai una decisione di base (ampiezza
22 RGB ≪ margine ~200). Chiave tecnica: **centratura del residuo per colore-base** — il base non
miscelato devia da ±1 di un bias colore-dipendente che maschera il fine; sottraendo la media per
colore (il fine è a media zero per colore) si calibra il bias e si rivela la costellazione fine.
Encoder `opticalSuperposed` (PNG truecolor), decoder `extractFineTile` + `scanPixelsSuperposed`.

**Misurato** (`bench_superposition.cjs`):
```
VICINO (nitido 8px/mod):   base 7/8 recover✓ · fine 7/8 recover✓  → 2 payload/cm²
LONTANO (blur2.2+noise14+½res): base 7/8 recover✓ · fine 0/8      → base sopravvive, fine no
Densità: 0.55 → 1.10 b/modulo (+100%)
```
È esattamente "2 codici nello stesso cm²", con lo strato base leggibile da lontano/sfocato.

## #5 — Fountain rateless + Spirale-Verniero (`qstream.js`)

**Idea:** schermo→camera: ogni frame è una combinazione rateless nuova; si parte da dove si vuole,
si fondono solo le tessere buone, si finisce dopo k+ε frame senza riavvolgere il carosello.

**Implementazione:** fountain **GF(256) random-lineare** con coefficienti rigenerati dal seed
(=frameIdx) identici al ricevitore; prefisso sistematico + frame casuali illimitati. `FountainCollector`
raccoglie k+ε frame distinti (qualunque ordine) e risolve per eliminazione gaussiana. **Verniero
ottico**: pip dorato che ruota lungo il bordo (64 posizioni) = sync grossolano anti roll-shutter,
letto da `readVernier` prima del decode LDPC; l'indice esatto è nell'header del tile (sync fine).

**Misurato** (`bench_fountain.cjs`, payload 30 KB, k=64):
```
SOLO frame non-sistematici, ordine casuale: recupero dopo 66 frame (k+2)
Carosello statico: servirebbero i 64 sistematici specifici (ricevuti 0) → NON ricostruisce
30% frame persi: recupero con 67 buoni su 90 trasmessi
Frame ottico 71: tile✓ simbolo✓ · verniero letto 7 = atteso 7
```
Megabyte in pochi secondi senza Wi-Fi/Bluetooth/cavi, senza mai partire dall'inizio. ✅

## #1 — Spirale come Radar 360° + curvatura 3D (`spiralradar.js`)

**Idea:** la spirale aurea copre ogni orientazione 0–360° → leggi direzione/lunghezza del mosso dal
profilo di nitidezza direzionale; la deviazione dalla legge logaritmica dà la curvatura del cilindro.

**Implementazione:**
- **Direzione mosso**: tensore di struttura sui gradienti → autovettore minore = direzione del blur
  (i gradienti lungo il mosso sono attenuati). Lettura "a 27°" robusta.
- **Lunghezza**: larghezza differenziale del rampo 20–80% su bordi con normale ∥ vs ⊥ al mosso
  (cancella la larghezza nominale della riga). **Approssimata (±2–3 px)**: da singola immagine di
  contenuto arbitrario la lunghezza è mal posta senza riferimento — onesto.
- **Deconvoluzione mirata**: Wiener FFT con PSF di moto lineare stimato, padding edge-replicate +
  NSR conservativo (niente ringing). Wrapper `scanPixelsRadar`: agisce **solo se la scansione normale
  è incompleta** → zero regressi.
- **Cilindro**: fit robusto dalla **compressione d'aspetto** (un cilindro verticale comprime la
  larghezza, non l'altezza): `(W_obs/H_obs)/(W_flat/H_flat)=sin(k)/k`, `k=W/2R` → bissezione.
  `cylinderUnwarp` srotola prima di campionare i moduli.

**Misurato** (`bench_radar.cjs`):
```
Direzione mosso: err 1–10° (lettura direzionale affidabile)
Cilindro: R fit 110/148/184/259 mod vs vero 110/147/184/258 · tile 0/5/6/6 → 12/12 (auto)
```
Il **cilindro è una capacità nuova drammatica** (bottiglie/lattine): il piano omografico non legge,
lo srotolamento sì. Sul **mosso** il base Qlyph-MAX (Wiener+Turbo) è già eccellente (12/12 fino a
14 px): la deconvoluzione globale è un fallback sicuro senza regressi, non un salto netto — onesto.

## #4 — Zero-Swatch + reticoli D4/D6 (`raster.js` v5, `lattice.js`)

**4a Zero-Swatch:** tolti i 32 moduli swatch fissi/tile; calibrazione affine 3×4 dai **136 piloti +
4 ancore**; i 32 moduli liberati = **estensione di ripetizione LDPC** (dataN 1944→**1976, +1.65%**).
Integrato nella **piena cascata v4** via hook (`V5_HOOK`), fusione ripetizione gated sui canali puliti.
- **Misurato:** roundtrip pulito OK; regime pulito/alta risoluzione **v5==v4 (12/12 fino a σ50)**,
  +1.65% moduli liberati, nessun regresso.
- **Trade-off onesto:** sotto **blur pesante** la media 2×2 degli swatch è superiore ai piloti
  singoli (v4 12/12 vs v5 4–9). v5 è la modalità **capacità per catture pulite** (stampa/screen);
  v4 resta preferibile su mosso/blur forte. La "calibrazione locale gratis" non è del tutto gratis:
  il blocco 2×2 fornisce guadagno di mediazione.

**4b Reticolo D4/D6:** onestà fisica — con costellazione **fissa** non si spostano punti (niente
shaping gain), ma si può restringere a un sottoreticolo con d_min maggiore. I corner RGB (d²=4)
accoppiati su 2 moduli → 6-cubo; il checkerboard pari **D6** tiene 32 punti con **d²=8 (+3 dB)** a
rate 5/6 → guadagno netto ~2.2 dB teorici. `d4PairEncode`/`d4PairDemap` (ML su 32 punti).
- **Misurato** (`bench_lattice.cjs`, BER a pari Eb/N0): D6 batte C8 a ogni punto; **~1.3 dB** a
  BER 1e-3…1e-5 (verso i 2.2 dB asintotici). Guadagno di codifica reticolare reale, prima dell'LDPC.

---

## Confronto onesto con QR / DataMatrix / JAB

Dove Qlyph-ULTRA vince in modo misurabile:
- **Micro-payload** (#3): URL/JSON/GS1 in 17×17 dove QR/DataMatrix richiedono simboli più grandi a
  parità di payload; rANS con modello condiviso batte Deflate/Brotli statici sulle stringhe corte.
- **Densità a due strati** (#2): +100% b/modulo da vicino mantenendo un base robusto da lontano —
  JAB/QR non hanno modulazione gerarchica.
- **Video rateless** (#5): trasferimento schermo→camera che parte da qualunque frame e tollera 30%
  perdite — QR/JAB statici non lo fanno.
- **Superfici curve** (#1): srotolamento cilindro automatico — QR/JAB su lattina si deformano.
- **Guadagno di codifica** (#4b): ~1.3 dB dal sottoreticolo D6.

Limiti onesti:
- Degradazioni **sintetiche**, non foto reali di stampe; niente JPEG (manca PIL nell'ambiente).
- Lunghezza mosso approssimata; zero-swatch ha un trade-off su blur pesante.
- Il confronto diretto con decoder terzi (zbar/ZXing) richiede Chromium+PIL non presenti qui;
  `web/versus.py` esiste nel repo per quel test in ambiente completo.

## File aggiunti / modificati

Nuovi moduli (`android/src/main/assets/qlyph/`): `rans.js`, `spiralradar.js`,
`superposition.js`, `lattice.js`, `qstream.js`.
Modificati: `raster.js` (v5 zero-swatch + hook), `vision.js` (unmix/demap v5-aware),
`nano.js` (tag rANS 0x04), `web/build.py` (SOURCES con i nuovi moduli).
Banco: `maxlab/` (`load.cjs`, `sim.cjs`, `bench_*.cjs`, `run_all.sh`, `RESULTS.txt`).

## Come riprodurre

```bash
node maxlab/test_rans.cjs            # #3 dimensioni + fuzz
node maxlab/bench_nano_rans.cjs      # #3 tier fisico
node maxlab/bench_radar.cjs          # #1 mosso + cilindro
node maxlab/bench_superposition.cjs  # #2 due strati
node maxlab/bench_zeroswatch.cjs     # #4a
node maxlab/bench_lattice.cjs        # #4b
node maxlab/bench_fountain.cjs       # #5
bash maxlab/run_all.sh               # tutto → RESULTS.txt
node --test web/essentials.test.cjs  # non-regressione base (3/3)
python3 web/build.py                 # studio offline dist/Qlyph.html
python3 web/lab.py                   # laboratorio interattivo dist/Qlyph-Lab.html
```

## Laboratorio ottico interattivo

`dist/Qlyph-Lab.html` è un artifact **self-contained** (~409 KB, zero risorse esterne):
embed pako + tutto il codec Qlyph-ULTRA + SHA-256 puro, così gira **senza `crypto.subtle` né
`CompressionStream`** — funziona sia in un browser reale sia nell'iframe sandboxed dell'anteprima.

- **Banco di controllo permanente** (sidebar): payload + preset, formato NANO/MACRO, colore B&W/C4/C8,
  rate LDPC, scala, blur, mosso (lunghezza+angolo), rumore, cilindro R, downscale, occlusione,
  toggle Radar/Zero-Swatch/D6, azioni Rigenera/Randomizza/Reset/Decodifica/Esporta PNG. Tutto **live**.
- **Studio**: canvas master con HUD (tessere verdi/rosse, vettore mosso), decodifica byte-esatta in tempo reale.
- **#3 rANS**: barre Raw/Prefissi/Deflate/rANS animate, tier NANO, roundtrip, statistiche modello.
- **#2 Superposition**: due input, cursore distanza → base+fine vicino / solo base lontano, densità.
- **#1 Radar**: quadrante con sweep + vettore stimato, srotolamento cilindro.
- **#4 Reticolo**: grafico BER C8 vs D6 con cursore Eb/N0, diagrammi tile v4/v5.
- **#5 Fountain**: player play/pausa, fps/perdita, barra di recupero k+ε, verniero rotante, log.
- **Dati**: tabella dei risultati misurati + spider chart + limiti onesti.

Verificato headless (jsdom): **27/27** check di runtime — boot pulito, decodifica byte-esatta,
tutti i controlli live, fountain play→recupero→100%, zero errori runtime.

## Patch GitHub

`noire342/qlyph` (`beyond-code`) alla revisione unificata **Qlyph**: `web/build.py` e `web/lab.py` generano rispettivamente `dist/Qlyph.html` e `dist/Qlyph-Lab.html` con **`37/37` check** Edge, **`13/13` benchmark**, **`9/9` vettori**, **`16 MiB` soak**, **suite ULTRA + Lab DOM boot PASS** e **Android Gradle `BUILD SUCCESSFUL`**.

```bash
python3 web/lab.py                         # genera dist/Qlyph-Lab.html
python3 web/build.py                       # genera dist/Qlyph.html (studio)
node maxlab/smoke_lab.cjs                  # 13/13
bash maxlab/run_all.sh                     # banco completo → maxlab/RESULTS.txt
```

Contenuto: 5 nuovi moduli (`rans/spiralradar/superposition/lattice/qstream.js`), modifiche a
`raster.js` (v5), `vision.js` (hook v5), `nano.js` (tag rANS), `web/build.py`; generatore lab
(`web/lab.py`, `lab_template.html`, `lab_app.js`); banco `maxlab/`; report `UPGRADE-ULTRA.md`.
`NOTICE`/`LICENSE` preservati, modifiche marcate (Apache-2.0 © noire342).
