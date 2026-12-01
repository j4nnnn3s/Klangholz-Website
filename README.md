# Klangholz KH-01

Statische Produktseite für das Einzelstück KH-01: JBL Charge 2+ in massiver Buche, fünf Aluminiumtasten, oben Platz für eine Tasse Tee.

Live: [klangholz.jaygrey.xyz](https://klangholz.jaygrey.xyz/)

Reines HTML, CSS und ein wenig JavaScript. Kein Build, kein Tracking.

## Lokal ansehen

```bash
python3 -m http.server 8765
```

Dann [http://127.0.0.1:8765/](http://127.0.0.1:8765/) öffnen.

## Bilder

Originale liegen in `img/` (`hero.jpg`, `tee_steam.jpg`, `buttons.jpg`, `detail.jpg`, `top-down.jpg`). Die zugeschnittenen Web-Größen erzeugt:

```bash
python3 scripts/generate-images.py
```

Dafür wird Pillow gebraucht (`pip install pillow`). Das Skript schreibt je Motiv JPG und WebP in 800 und 1600 Pixel nach `img/`.
