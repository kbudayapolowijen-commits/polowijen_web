"""Extract, stitch facing-page spreads, and enhance HD WebP assets from public/images/Tanpa judul.pdf."""

from io import BytesIO
from pathlib import Path
import pymupdf
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

PDF_PATH = Path("public/images/Tanpa judul.pdf")
OUT_DIR = Path("public/images")


def trim_white_bars(im: Image.Image, threshold: int = 246) -> Image.Image:
    """Trim uniform near-white letterbox strips (top/bottom/left/right) from source booklet frames."""
    w, h = im.size
    px = im.load()

    def is_white_row(y: int) -> bool:
        step = max(1, w // 40)
        samples = [px[x, y] for x in range(0, w, step)]
        return sum(1 for r, g, b in samples if r >= threshold and g >= threshold and b >= threshold) >= len(samples) * 0.92

    def is_white_col(x: int, y0: int, y1: int) -> bool:
        step = max(1, (y1 - y0) // 40)
        samples = [px[x, y] for y in range(y0, y1, step)]
        return sum(1 for r, g, b in samples if r >= threshold and g >= threshold and b >= threshold) >= len(samples) * 0.92

    top = 0
    while top < h // 4 and is_white_row(top):
        top += 1
    bottom = h
    while bottom > (h * 3) // 4 and is_white_row(bottom - 1):
        bottom -= 1

    left = 0
    while left < w // 6 and is_white_col(left, top, bottom):
        left += 1
    right = w
    while right > (w * 5) // 6 and is_white_col(right - 1, top, bottom):
        right -= 1

    if top > 0 or bottom < h or left > 0 or right < w:
        return im.crop((left, top, right, bottom))
    return im


def load_xref(doc: pymupdf.Document, xref: int) -> Image.Image:
    raw = doc.extract_image(xref)["image"]
    im = Image.open(BytesIO(raw))
    im = ImageOps.exif_transpose(im)
    return trim_white_bars(im.convert("RGB"))


def stitch_horizontal(left: Image.Image, right: Image.Image) -> Image.Image:
    if left.height != right.height:
        target_h = max(left.height, right.height)
        if left.height != target_h:
            left = left.resize((round(left.width * target_h / left.height), target_h), Image.Resampling.LANCZOS)
        if right.height != target_h:
            right = right.resize((round(right.width * target_h / right.height), target_h), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (left.width + right.width, left.height))
    canvas.paste(left, (0, 0))
    canvas.paste(right, (left.width, 0))
    return canvas


def to_hd_webp(im: Image.Image, target_long_or_width: int, out_name: str, is_portrait: bool = False) -> tuple[int, int, int]:
    orig_w, orig_h = im.size
    if is_portrait:
        scale = target_long_or_width / orig_h if orig_h < target_long_or_width else min(1.0, target_long_or_width / orig_h)
        # Keep minimum width 1200 for crisp retina cards
        if orig_w * scale < 1200:
            scale = 1200 / orig_w
    else:
        scale = target_long_or_width / orig_w

    new_w = max(1, round(orig_w * scale))
    new_h = max(1, round(orig_h * scale))
    upscaled = new_w > orig_w or new_h > orig_h

    resized = im.resize((new_w, new_h), Image.Resampling.LANCZOS)

    # Gentle enhancement for upscaled booklet images without oversharpening
    if upscaled:
        resized = ImageEnhance.Contrast(resized).enhance(1.03)
        resized = ImageEnhance.Color(resized).enhance(1.04)
        resized = resized.filter(ImageFilter.UnsharpMask(radius=1.15, percent=60, threshold=3))
    else:
        resized = resized.filter(ImageFilter.UnsharpMask(radius=0.8, percent=30, threshold=4))

    out_path = OUT_DIR / out_name
    resized.save(out_path, "WEBP", quality=90, method=6)
    return new_w, new_h, out_path.stat().st_size


def main() -> None:
    if not PDF_PATH.exists():
        raise FileNotFoundError(f"PDF tidak ditemukan: {PDF_PATH}")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    doc = pymupdf.open(PDF_PATH)

    # 1. Stitched 2-page spreads
    spread_hero = stitch_horizontal(load_xref(doc, 185), load_xref(doc, 189))          # p48+p49 (4563x2268)
    spread_pendopo = stitch_horizontal(load_xref(doc, 19), load_xref(doc, 23))        # p08+p09 (3525x2224)
    spread_jamasan = stitch_horizontal(load_xref(doc, 201), load_xref(doc, 205))      # p52+p53 (2444x1707)
    spread_lorong = stitch_horizontal(load_xref(doc, 266), load_xref(doc, 270))       # p68+p69 (3373x1995)
    spread_mocopat = stitch_horizontal(load_xref(doc, 65), load_xref(doc, 69))        # p20+p21 (3085x1360)

    jobs: list[tuple[str, Image.Image, int, bool]] = [
        # Hero & full-bleed sections (1920px HD)
        ("pendopo-topeng.webp", spread_hero, 1920, False),
        ("hero.webp", spread_hero, 1920, False),
        ("selamatan-metri.webp", spread_jamasan, 1920, False),
        ("paket-edukasi.webp", spread_lorong, 1920, False),
        ("arsip-galeri.webp", load_xref(doc, 34), 1920, False),                        # p12 Peresmian & Tari Topeng
        ("arsip-wayang.webp", load_xref(doc, 140), 1920, False),                       # p37 Tari Topeng malam merah-emas
        ("kbp-mocopat.webp", spread_mocopat, 1920, False),

        # Narrative, Story & Packages (1200-1400px HD)
        ("kbp-pendopo-bambu.webp", spread_pendopo, 1400, False),
        ("arsip-topeng.webp", load_xref(doc, 224), 1400, False),                       # p57 Koleksi Topeng Malangan
        ("arsip-tari.webp", load_xref(doc, 58), 1400, True),                           # p18 Membatik Polowijen (portrait 4:5)
        ("sambung-kampung.webp", load_xref(doc, 249), 1400, False),                    # p64 Kunjungan workshop kendil
        ("sobo-pawon.webp", load_xref(doc, 130), 1280, False),                         # p35 Sajian pawon & sego berkat
        ("medoyoh.webp", load_xref(doc, 89), 1400, False),                             # p26 Medayoh di gazebo bambu
        ("hasta-karya.webp", load_xref(doc, 53), 1400, True),                          # p17 Melukis topeng (portrait 4:5)

        # Additional authentic Polowijen gallery/marquee/orbit assets
        ("kbp-kriya-pahat.webp", load_xref(doc, 50), 1400, False),                     # p16 Topeng kayu sengon mentah
        ("kbp-kunjungan-kampus.webp", load_xref(doc, 255), 1400, False),               # p65 Outing Class mahasiswa
        ("kbp-sarasehan-gazebo.webp", load_xref(doc, 236), 1400, False),               # p60 Liputan & sarasehan gazebo
        ("kbp-gladhi-tari.webp", load_xref(doc, 207), 1400, False),                    # p53 Gladhi Tari Topeng
        ("kbp-pasar-jajanan.webp", load_xref(doc, 127), 1280, False),                  # p34 Ibu-ibu penjual jajanan
        ("kbp-galeri-bambu.webp", load_xref(doc, 220), 1280, False),                   # p56 Dinding galeri foto bambu
        ("kbp-dolanan-tradisi.webp", load_xref(doc, 81), 1200, False),                 # p24 Permainan tradisional
        ("kbp-musik-kothekan.webp", load_xref(doc, 85), 1200, False),                  # p25 Musik kothekan anak
        ("kbp-wayang-topeng.webp", load_xref(doc, 165), 1280, True),                   # p43 Gebyak Wayang Topeng
    ]

    for filename, img, target_dim, is_portrait in jobs:
        w, h, size_b = to_hd_webp(img, target_dim, filename, is_portrait=is_portrait)
        print(f"{filename:28s} -> {w}x{h} ({size_b / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
