# -*- coding: utf-8 -*-
"""从角色群像中切出六个头像（脸部特写），输出 WebP + 预览拼图。"""
from PIL import Image, ImageDraw
import os

SRC = r"E:\dsh-workspace\hospital-tycoon\art\04-characters.jpg"
OUT = r"E:\dsh-workspace\hospital-tycoon\assets\portraits"
os.makedirs(OUT, exist_ok=True)

img = Image.open(SRC).convert("RGB")
W, H = img.size

# (中心x, 半宽, 顶部y)
specs = [
    (205, 92, 110),
    (445, 92, 100),
    (680, 92, 105),
    (930, 92, 105),
    (1182, 60, 120),   # 医保办主任，右侧紧邻患者，裁窄
    (1390, 92, 115),
]

preview = Image.new("RGB", (6 * 256, 256), (244, 241, 234))
for i, (cx, half, top) in enumerate(specs):
    box = (max(0, cx - half), top, min(W, cx + half), top + half * 2)
    crop = img.crop(box).resize((256, 256), Image.LANCZOS)
    crop.save(os.path.join(OUT, f"p{i+1}.webp"), "WEBP", quality=88, method=6)
    preview.paste(crop, (i * 256, 0))
    d = ImageDraw.Draw(preview)
    d.text((i * 256 + 8, 8), f"p{i+1}", fill=(200, 40, 40))

preview.save(os.path.join(OUT, "_preview.png"))
print("done")
