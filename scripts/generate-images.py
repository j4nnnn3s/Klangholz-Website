#!/usr/bin/env python3
"""Erzeugt die Web-Bilder für die Klangholz-Landingpage.

Originale nach img/src legen — oder unter den Originalnamen direkt in img/:
hero, tee_steam, buttons, detail, top-down (und optional front/tasten/…).
Das Skript schreibt nach img/ je Motiv zwei Breiten (800 und 1600) als
JPG und WebP. tee wird zusätzlich mittig auf 4:5 und 16:9 beschnitten.

Fehlt ein Original, entsteht ein Platzhalter #E6DED2 mit Dateinamen.

    python3 scripts/generate-images.py

Abhängigkeit: Pillow (pip install pillow)
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "img" / "src"
OUT = ROOT / "img"
WIDTHS = (800, 1600)
PAPER = (0xE6, 0xDE, 0xD2)
INK = (0x24, 0x21, 0x1E)
EXTS = (".jpg", ".jpeg", ".png", ".webp", ".JPG", ".JPEG", ".PNG", ".WEBP")

# out: Dateistamm · src: kanonischer Name · also: Alternativnamen · ratio
IMAGES = [
    {"out": "hero", "src": "hero", "also": [], "ratio": (3, 2)},
    {"out": "front", "src": "front", "also": ["hero"], "ratio": (4, 3)},
    {"out": "tee", "src": "tee", "also": ["tee_steam"], "ratio": (4, 5)},
    {"out": "tee-wide", "src": "tee", "also": ["tee_steam"], "ratio": (16, 9)},
    {"out": "tasten", "src": "tasten", "also": ["buttons"], "ratio": (16, 9)},
    {"out": "taste-makro", "src": "taste-makro", "also": ["top-down"], "ratio": (1, 1)},
    {"out": "kante", "src": "kante", "also": ["detail"], "ratio": (1, 1)},
]

FONT_CANDIDATES = [
    Path("/usr/share/fonts/liberation/LiberationMono-Regular.ttf"),
    Path("/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf"),
    Path("/usr/share/fonts/noto/NotoSansMono-Regular.ttf"),
    Path("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"),
]


def font_at(size: int) -> ImageFont.ImageFont:
    for path in FONT_CANDIDATES:
        if path.exists():
            return ImageFont.truetype(str(path), size=size)
    return ImageFont.load_default()


def find_named(name: str) -> Path | None:
    for folder in (SRC, OUT):
        for ext in EXTS:
            path = folder / f"{name}{ext}"
            if path.exists() and path.is_file():
                # skip already-exported sizes like hero-800.jpg
                if "-" in path.stem and path.stem.rsplit("-", 1)[-1].isdigit():
                    continue
                return path
    return None


def find_source(name: str, also: list[str] | None = None) -> Path | None:
    for candidate in [name, *(also or [])]:
        found = find_named(candidate)
        if found is not None:
            return found
    return None


def target_size(ratio: tuple[int, int], width: int) -> tuple[int, int]:
    return width, round(width * ratio[1] / ratio[0])


def to_rgb(image: Image.Image) -> Image.Image:
    image = ImageOps.exif_transpose(image)
    if image.mode == "RGB":
        return image
    background = Image.new("RGB", image.size, (0xF5, 0xF1, 0xEA))
    if image.mode in ("RGBA", "LA") or (image.mode == "P" and "transparency" in image.info):
        rgba = image.convert("RGBA")
        background.paste(rgba, mask=rgba.getchannel("A"))
        return background
    return image.convert("RGB")


def cover(image: Image.Image, width: int, height: int) -> Image.Image:
    image = to_rgb(image)
    scale = max(width / image.width, height / image.height)
    resized = image.resize(
        (max(width, round(image.width * scale)), max(height, round(image.height * scale))),
        Image.Resampling.LANCZOS,
    )
    left = (resized.width - width) // 2
    top = (resized.height - height) // 2
    return resized.crop((left, top, left + width, top + height))


def placeholder(width: int, height: int, label: str) -> Image.Image:
    image = Image.new("RGB", (width, height), PAPER)
    draw = ImageDraw.Draw(image)
    font = font_at(max(18, width // 26))
    bbox = draw.textbbox((0, 0), label, font=font)
    text_w = bbox[2] - bbox[0]
    text_h = bbox[3] - bbox[1]
    x = (width - text_w) / 2 - bbox[0]
    y = (height - text_h) / 2 - bbox[1]
    draw.text((x, y), label, font=font, fill=INK)
    return image


def save_pair(image: Image.Image, stem: Path) -> None:
    image.save(stem.with_suffix(".jpg"), "JPEG", quality=88, optimize=True, progressive=True)
    image.save(stem.with_suffix(".webp"), "WEBP", quality=84, method=6)


def main() -> None:
    SRC.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    opened: dict[str, Image.Image | None] = {}

    for job in IMAGES:
        path = find_source(job["src"], job.get("also"))
        key = str(path) if path else f"missing:{job['out']}"
        if key not in opened:
            opened[key] = Image.open(path) if path else None
            print(f"{job['out']}: {path.name if path else 'Platzhalter'}")

        source = opened[key]
        label = f"{job['src']}.jpg"
        for width in WIDTHS:
            w, h = target_size(job["ratio"], width)
            image = cover(source, w, h) if source is not None else placeholder(w, h, label)
            save_pair(image, OUT / f"{job['out']}-{width}")

    print(f"Fertig. Dateien liegen in {OUT}")


if __name__ == "__main__":
    main()
