# Gletscherlabor Hintereisferner

Interaktives 3D-Modell des **Hintereisferners** (Ötztaler Alpen, Tirol) für den Geographieunterricht.
Es rechnet Schneefall, Schmelze, Firn, Eisfluss und Moränen direkt im Browser und zeigt,
wie Temperatur und Niederschlag die Schneegrenze, die Gleichgewichtslinie (ELA) und den Gletscher verändern.

**Starten:** `index.html` öffnen oder <https://mueller-max-geo.github.io/GEO-LABS/gletscherlabor/>.
Die Seite ist eine einzige Datei (rund 7 MB) und läuft auch ohne Internet. Nötig ist ein aktueller Browser mit WebGL 2.

## Funktionen

- **Zeitraffer 1850–2025** mit gemessenem Klima, vor und zurück verschiebbar. Die Zeitleiste zeigt zugleich die ELA jedes Jahres, die weißen Punkte sind Messwerte.
- **Jahreslauf:** ein Haushaltsjahr (Oktober bis September) durchgehen. Die Schneegrenze (blau) steigt im Sommer zur ELA (rot) auf.
- **Schneefall:** Im Jahreslauf fallen Flocken oberhalb der jeweiligen Schneefallgrenze, und die Schneedecke wächst auf Gelände und Gletscher von oben nach unten (eine Schneefallperiode je Halbmonat, Mengen aus den Monatswerten).
- **Eigenes Klima:** Regler für Temperatur und Niederschlag, ab jedem Jahr.
- **Ansichten:** natürlich, Eisdicke, Fließbewegung, Massenbilanz, Nähr- und Zehrgebiet.
- **Modell:** Längsschnitt, Querschnitt, Gletscher vom Felsbett abheben, Längsprofil, Fachbegriffe zum Anklicken. Ein Klick auf das Gelände zeigt Höhe, Eisdicke und Bewegung an dieser Stelle.

**Tasten:** Leertaste abspielen · Pfeile Zeit · 1–4 Ansicht · L Längsschnitt · Q Querschnitt · G anheben · R Übersicht · F Vollbild · H Bedienung ausblenden

## Wie das Modell rechnet

| Teil | Umsetzung |
|---|---|
| Gelände | 10-m-Höhenmodell aus AWS Terrain Tiles und Geländemodell Südtirol; Luftbilder basemap.at und Südtirol 2020 |
| Massenbilanz | Temperatur-Index-Modell mit potentieller Direktstrahlung und Geländeschatten (Hock 1999), Halbmonatsschritte, Schnee / Firn / Eis, Lawinenschnee |
| Eisfluss | 2D-Flachschichtnäherung (Glen, n = 3) mit Gleiten, 75-m-Gitter, massenerhaltend; C-Code, als WebAssembly im Browser |
| Felsbett | Inversion: so angepasst, dass das Modell die vermessene Oberfläche trifft |
| Spalten | quer zur größten berechneten Dehnung; Größe überzeichnet |
| Schatten | vorberechnet, Sonnenstand fest |

## Vergleich mit Messungen

| | Modell | Messung |
|---|---|---|
| Mittlere Jahresbilanz 1953–2011 | −0,54 m | −0,53 m |
| Mittlere ELA 1953–2011 | 3054 m | 3038 m |
| Fläche 1953 / 2011 / 2022 | 10,1 / 7,1 / 5,0 km² | 9,8 / 6,9 / 5,2 km² |
| Jahresbilanz 2022 | −2,71 m | −3,32 m |
| Größte Eisdicke 2023 | 136 m | etwa 162 m |
| ELA je +1 °C | +126 m | +125 bis +137 m (Literatur) |

Schmelzfaktoren und Niederschlag sind an die Jahreswerte 1953–2011 und das Höhenprofil 2018 angepasst; Flächen, Eisdicke und das Jahr 2022 wurden dafür nicht verwendet.

**Grenzen:** Bis 1855 ist das Klima um 1,6 °C kühler angesetzt, als die Klimareihe angibt (bis 1885 auslaufend), sonst erreicht der Modellgletscher seine damalige Größe nicht. Die Zunge zieht sich im Modell bis 1987 nur rund 1,7 km zurück, gemessen sind 2,95 km. Ein eigenes Klima gilt sofort und bleibt gleich: ein Gedankenversuch, keine Vorhersage. Einzelne Jahre weichen um einige Dezimeter und rund 70 Höhenmeter ab.

## Daten

- Luftbild Tirol: [basemap.at](https://basemap.at), CC BY 4.0 · Luftbild 2020 und Geländemodell: Autonome Provinz Bozen – Südtirol
- Gelände: AWS Terrain Tiles · Umriss: Randolph Glacier Inventory
- Massenbilanz 1953–2011: Fischer, Markl und Kuhn (2013), PANGAEA 818774–818832, CC BY · danach Universität Innsbruck und WGMS
- Klima: HISTALP bis 2003, danach daran angepasste ERA5-Daten (Copernicus, über Open-Meteo)
- Eisdicke 2023: Švinka u. a. (2026), The Cryosphere 20, 5025

## Ordner und Neubau

`src/sim.c` Rechenkern · `src/app/` Seite (Worker, Shader, Darstellung, Bedienung, `build.py`) · `src/*.py` Aufbereitung und Eichung · `tests/shot.mjs` Bildschirmfotos ohne Grafikkarte

Reihenfolge in `src/` (Eingangsdaten in `src/data/`, sie liegen nicht im Repository): `p1_terrain.py`, `p1b.py`, `p2_merge.py`, `p3_prep.py`, `t2_tex.py`, `cal3.py`, `run_inv.py`, `line.py`, `final.py`, `app/build.py`.

```bash
gcc -O3 -march=native -ffast-math -shared -fPIC -o sim.so sim.c -lm
python3 -m ziglang cc -target wasm32-freestanding -O3 -msimd128 -ffast-math -nostdlib -Wl,--no-entry -Wl,--export-memory -o sim.wasm sim.c
# Ersatz für Umgebungen ohne WebAssembly (npm-Paket binaryen)
python3 -m ziglang cc -target wasm32-freestanding -mcpu=mvp -O3 -ffast-math -nostdlib -Wl,--no-entry -Wl,--export-memory -o simjs.wasm sim.c
wasm2js -O3 simjs.wasm -o simjs.js
```
