"""Make the small WebP copy the page loads for each outfit PNG.

    python3 outfits/tools/make_webp.py

Needs Pillow. The page falls back to the PNG when a WebP is missing.
"""
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parent.parent
for folder in ("shirts", "pants", "shoes", "belts"):
    for png in sorted((root / folder).glob("*.png")):
        webp = png.with_suffix(".webp")
        if webp.exists() and webp.stat().st_mtime >= png.stat().st_mtime:
            continue
        Image.open(png).convert("RGBA").save(webp, quality=88, method=6)
        print(f"{webp.relative_to(root)}: {png.stat().st_size // 1024} KB -> {webp.stat().st_size // 1024} KB")
