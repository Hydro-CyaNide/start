# -*- coding: utf-8 -*-
"""把六张独立头像处理成 256 WebP。"""
from PIL import Image, ImageDraw
import os

SRC = r"E:\dsh-workspace\generated-images"
OUT = r"E:\dsh-workspace\hospital-tycoon\assets\portraits"
files = [
    "seedream-2026-12-07T12-13-51-984Z-1.jpg",
    "seedream-2026-12-07T12-14-41-160Z-1.jpg",
    "seedream-2026-12-07T12-15-25-119Z-1.jpg",
    "seedream-2026-12-07T12-15-58-027Z-1.jpg",
    "seedream-2026-12-07T12-16-34-007Z-1.jpg",
    "seedream-2026-12-07T12-17-22-307Z-1.jpg",
]

preview = Image.new("RGB", (6 * 256, 256), (244, 241, 234))
for i, f in enumerate(files):
    img = Image.open(os.path.join(SRC, f)).convert("RGB")
    w, h = img.size
    # 取头肩：中间 78% 宽，上方 82% 高
    side = int(w * 0.78)
    left = (w - side) // 2
    top = int(h * 0.04)
    crop = img.crop((left, top, left + side, top + side)).resize((256, 256), Image.LANCZOS)
    crop.save(os.path.join(OUT, f"p{i+1}.webp"), "WEBP", quality=88, method=6)
    preview.paste(crop, (i * 256, 0))

preview.save(os.path.join(OUT, "_preview.png"))
print("done")
