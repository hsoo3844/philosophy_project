"""연필 소묘 변환 2판(사용자 2026-12-02: 실사 기반 소묘법): 얼굴 중심으로 더 바짝 자르고, 배경 잡티를 줄여 깨끗한 종이 위 연필선만 남긴다.
쓰는 법: python3 sketch2.py <원본폴더> <출력폴더> [crops.json]
crops.json: {"이름": [x0, y0, x1, y1]} 비율로 직접 자를 영역(전신 그림처럼 얼굴이 작은 경우)."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageFilter, ImageOps

src, dst = Path(sys.argv[1]), Path(sys.argv[2])
crops = json.loads(Path(sys.argv[3]).read_text()) if len(sys.argv) > 3 else {}
dst.mkdir(parents=True, exist_ok=True)
PAPER = (246, 243, 236)


def frame(img: Image.Image, name: str) -> Image.Image:
    w, h = img.size
    if name in crops:
        a, b, c, d = crops[name]
        box = (int(a * w), int(b * h), int(c * w), int(d * h))
    else:
        # 초상은 대개 얼굴이 위쪽 가운데: 짧은 변의 85% 정사각형을 가운데·위쪽(5%)에서 자른다
        side = int(min(w, h) * 0.85)
        left = (w - side) // 2
        top = int(h * 0.05) if h > w else (h - side) // 2
        box = (left, top, left + side, top + side)
    img = img.crop(box)
    side = min(img.size)
    return ImageOps.fit(img, (side, side), centering=(0.5, 0.35))


def sketch(img: Image.Image, name: str, size=256) -> Image.Image:
    img = frame(ImageOps.exif_transpose(img).convert("RGB"), name).resize((size * 2, size * 2), Image.LANCZOS)
    gray = ImageOps.autocontrast(ImageOps.grayscale(img).filter(ImageFilter.MedianFilter(3)), cutoff=1)
    inv = ImageOps.invert(gray).filter(ImageFilter.GaussianBlur(radius=12))
    g = np.asarray(gray, dtype=np.float32)
    b = np.asarray(inv, dtype=np.float32)
    dodge = np.clip(g * 255.0 / np.maximum(255.0 - b, 1.0), 0, 255)
    # 옅은 배경 결은 깨끗한 종이로: 밝은 값은 흰색으로 밀고, 선은 조금 더 진하게
    dodge = np.where(dodge > 222, 255, dodge * 0.92)
    pencil = ImageOps.autocontrast(Image.fromarray(dodge.astype(np.uint8)), cutoff=0.5)
    edges = gray.filter(ImageFilter.FIND_EDGES).filter(ImageFilter.GaussianBlur(0.7))
    edges = ImageOps.invert(ImageOps.autocontrast(edges, cutoff=3)).point(lambda v: 255 - (255 - v) // 4)
    pencil = ImageChops.multiply(pencil, edges).resize((size, size), Image.LANCZOS)
    # 원본이 흐려 선이 거의 없으면(어두운 점 4% 미만) 선을 진하게
    if (np.asarray(pencil) < 180).mean() < 0.04:
        pencil = pencil.point(lambda v: int(255 * (v / 255) ** 2.6))
    return Image.composite(Image.new("RGB", (size, size), PAPER), Image.new("RGB", (size, size), (50, 50, 54)), pencil)


for f in sorted([*src.glob("*.jpg"), *src.glob("*.png")]):
    name = f.stem
    sketch(Image.open(f), name).save(dst / f"{name}.jpg", "JPEG", quality=72, optimize=True)
print(len(list(dst.glob("*.jpg"))), "장 →", dst)
