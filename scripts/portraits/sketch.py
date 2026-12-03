"""연필 소묘 변환 3판(디자인 리뷰 2026-12-03): 모든 초상을 같은 기준으로.
- 얼굴 중심 정사각 크롭: 얼굴(이마 위 머리선~턱) 높이가 원 지름의 FACE_RATIO가 되게(faces.json에 얼굴 위치).
- 배경은 종이색으로 평탄화(GrabCut으로 인물만 남김) → 글씨·검은 모서리·벽 무늬가 사라진다.
- 같은 잡티 제거·명암 정규화·소묘(color dodge)·선 굵기 파라미터로 일괄 처리(아래 P 한곳).
- 실루엣(쓸 수 있는 초상이 없는 사람)도 같은 연필 질감으로 그려 silhouette.webp로 낸다.

쓰는 법: python3 sketch.py <원본폴더> <출력폴더>        (원본은 fetch.py로 받는다)
         python3 sketch.py <원본폴더> <출력폴더> --preview  (크롭 위치 확인용 원본 크롭)
faces.json: {"id": [얼굴 중심 x, 얼굴 중심 y, 얼굴 높이]}  모두 원본 가로·세로에 대한 비율(높이는 세로 기준).
           원본이 흐리거나 결이 거친 사람만 {"face": [...], "tune": {P의 키: 값}}으로 일부 파라미터를 바꾼다(기본은 공통 P).
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageOps

HERE = Path(__file__).resolve().parent
_RAW = json.loads((HERE / "faces.json").read_text())
FACES = {k: (v["face"] if isinstance(v, dict) else v) for k, v in _RAW.items()}
TUNE = {k: v.get("tune", {}) for k, v in _RAW.items() if isinstance(v, dict)}

# ── 처리 파라미터(전원 공통) ─────────────────────────────
P = {
    "size": 256,  # 출력 한 변(px). 화면 최대 112px × 2배 + 여유
    "work": 512,  # 작업 해상도: 원본 해상도가 달라도 선 굵기가 같아지게 이 크기로 맞춘 뒤 처리
    "face_ratio": 0.58,  # 얼굴 높이 / 지름 (리뷰 기준 0.55~0.65)
    "face_y": 0.46,  # 얼굴 중심이 놓일 세로 위치(0=위, 1=아래): 어깨선이 조금 보이게
    "nlm_k": 2.4,  # 비국소 평균(NL-means) 잡티 제거 세기 = 측정한 잡티 크기 × 이 값(비단·프레스코 결은 세게, 깨끗한 사진은 약하게)
    "nlm_min": 6,
    "nlm_max": 14,  # 너무 세면 흐린 선까지 지워진다(장자)
    "denoise_d": 9,  # 양방향(bilateral) 필터 지름: 경계는 살리고 면은 매끈하게
    "denoise_sigma": 45,
    "clahe": 2.2,  # 국소 대비 정규화(어두운 사진·흐린 그림을 같은 명암으로)
    "dodge_blur": 9.0,  # 소묘 선 폭(클수록 굵고 진한 선)
    "paper_cut": 226,  # 이 값보다 밝으면 종이(흰색)로
    "ink_gamma": 1.35,  # 선 진하기(클수록 진함)
    "shade": 0.5,  # 명암(연필 면 칠) 세기: 0이면 선만. 작은 원(40px)에서 형체가 읽히게
    "shade_from": 205,  # 이보다 밝은 곳(대리석 흰 면, 피부 밝은 쪽)은 칠하지 않음
    "shade_blur": 2.5,
    "speck": 18,  # 이 면적(px, 작업 해상도)보다 작은 외딴 점은 지운다
    "bg_feather": 6,  # 배경 경계 부드럽게(px)
    "bust_w": 0.58,  # 흉상 영역 가로 반지름(얼굴 높이 배수). 이 밖은 언제나 배경
    "bg_grow": 7,  # 인물 마스크를 이만큼 넓힘(머리칼 끝이 잘리지 않게)
    "quality": 80,  # webp 품질
    "invert": 0,  # 탁본(검은 바탕 흰 선)만: 먼저 반전
    "unsharp": 0.0,  # 흐린 원본만: 소묘 전에 윤곽 선명하게(언샵 마스크 세기)
}
PAPER = (246, 243, 236)  # og·공유 이미지 바탕(#F6F3EC)과 같은 종이색
INK = (50, 50, 54)


def crop_box(w: int, h: int, pid: str):
    cx, cy, fh = FACES[pid]
    side = fh * h / P["face_ratio"]
    left = cx * w - side / 2
    top = cy * h - side * P["face_y"]
    return int(round(left)), int(round(top)), int(round(left + side)), int(round(top + side))


def framed(img: Image.Image, pid: str) -> Image.Image:
    """정사각 크롭(원본 밖은 가장자리 색을 늘려 채움 → 배경 평탄화에서 종이색이 된다)."""
    a = np.asarray(img)
    x0, y0, x1, y1 = crop_box(img.width, img.height, pid)
    pad = max(0, -x0, -y0, x1 - img.width, y1 - img.height)
    if pad:
        a = cv2.copyMakeBorder(a, pad, pad, pad, pad, cv2.BORDER_REPLICATE)
    a = a[y0 + pad : y1 + pad, x0 + pad : x1 + pad]
    return Image.fromarray(a).resize((P["work"], P["work"]), Image.LANCZOS)


def subject_mask(rgb: np.ndarray) -> np.ndarray:
    """GrabCut: 가장자리 띠 = 배경, 얼굴 타원 = 인물, 머리·상반신 = 아마 인물. 0~1 실수 마스크."""
    n = P["work"]
    m = np.full((n, n), cv2.GC_PR_BGD, np.uint8)
    fh = n * P["face_ratio"]
    fy = n * P["face_y"]
    cv2.ellipse(m, (n // 2, int(fy + fh * 0.1)), (int(fh * 0.62), int(fh * 0.78)), 0, 0, 360, cv2.GC_PR_FGD, -1)
    cv2.rectangle(m, (int(n * 0.12), int(fy + fh * 0.55)), (int(n * 0.88), n), cv2.GC_PR_FGD, -1)
    # 머리(머리칼 포함)는 반드시 인물: 배경과 색이 비슷한 회색 가발·흰머리가 지워지지 않게
    cv2.ellipse(m, (n // 2, int(fy - fh * 0.05)), (int(fh * 0.45), int(fh * 0.6)), 0, 0, 360, cv2.GC_FGD, -1)
    b = int(n * 0.03)
    m[:b, :] = m[:, :b] = m[:, -b:] = cv2.GC_BGD
    m[: int(n * 0.08), : int(n * 0.12)] = m[: int(n * 0.08), -int(n * 0.12) :] = cv2.GC_BGD
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(rgb, m, None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
    fg = np.isin(m, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
    # 가장 큰 덩어리만(떨어진 배경 조각 제거) + 구멍 메우기
    k, lab, stats, _ = cv2.connectedComponentsWithStats(fg)
    if k > 1:
        fg = (lab == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))).astype(np.uint8)
    fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    fg = cv2.dilate(fg, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (P["bg_grow"] * 2 + 1,) * 2))
    # 흉상 영역 밖(머리 옆 위쪽 모서리)은 언제나 배경: 벽 패널·뒤쪽 두상·종이 더미 같은 남은 조각을 지운다
    bust = np.zeros((n, n), np.uint8)
    cv2.ellipse(bust, (n // 2, int(fy - fh * 0.05)), (int(fh * P["bust_w"]), int(fh * 0.82)), 0, 0, 360, 1, -1)
    poly = [(n / 2 - fh * 0.5, fy + fh * 0.35), (n / 2 + fh * 0.5, fy + fh * 0.35), (n, fy + fh * 0.9), (n, n), (0, n), (0, fy + fh * 0.9)]
    cv2.fillPoly(bust, [np.array(poly, np.int32)], 1)
    fg = fg & bust
    f = P["bg_feather"] * 2 + 1
    return cv2.GaussianBlur(fg.astype(np.float32), (f, f), 0)


def noise_h(rgb: np.ndarray) -> float:
    """잡티 크기 측정: 흑백에서 3×3 중앙값을 뺀 나머지의 중앙 절대 편차. 결이 고운 원본일수록 큰 값."""
    g = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)
    r = np.abs(g - cv2.medianBlur(g.astype(np.uint8), 3).astype(np.float32))
    return float(np.clip(np.median(r) * 1.4826 * P["nlm_k"], P["nlm_min"], P["nlm_max"]))


def pencil(gray: np.ndarray) -> np.ndarray:
    """흑백 → 연필 선(0=진한 선, 255=종이)."""
    inv = 255 - gray
    blur = cv2.GaussianBlur(inv, (0, 0), P["dodge_blur"])
    dodge = np.clip(gray.astype(np.float32) * 255.0 / np.maximum(255.0 - blur, 1.0), 0, 255)
    dodge[dodge > P["paper_cut"]] = 255
    out = 255.0 * (dodge / 255.0) ** P["ink_gamma"]
    return out.astype(np.uint8)


def shaded(p: np.ndarray, gray: np.ndarray) -> np.ndarray:
    """선 위에 옅은 면 칠: 어두운 머리칼·옷·모자가 하얗게 비지 않게."""
    g = cv2.GaussianBlur(gray, (0, 0), P["shade_blur"]).astype(np.float32)
    tone = 255.0 - np.clip((P["shade_from"] - g) / P["shade_from"], 0, 1) * 255.0 * P["shade"]
    return (p.astype(np.float32) * tone / 255.0).astype(np.uint8)


def despeckle(p: np.ndarray) -> np.ndarray:
    dark = (p < 200).astype(np.uint8)
    k, lab, stats, _ = cv2.connectedComponentsWithStats(dark, connectivity=8)
    small = np.isin(lab, np.where(stats[:, cv2.CC_STAT_AREA] < P["speck"])[0][1:])
    p = p.copy()
    p[small] = 255
    return p


def to_color(p: np.ndarray) -> Image.Image:
    t = (p.astype(np.float32) / 255.0)[..., None]
    rgb = np.array(INK, np.float32) * (1 - t) + np.array(PAPER, np.float32) * t
    img = Image.fromarray(rgb.astype(np.uint8)).resize((P["size"], P["size"]), Image.LANCZOS)
    return img


def sketch(img: Image.Image, pid: str) -> Image.Image:
    base = dict(P)
    P.update(TUNE.get(pid, {}))
    try:
        return _sketch(img, pid)
    finally:
        P.clear()
        P.update(base)


def _sketch(img: Image.Image, pid: str) -> Image.Image:
    sq = framed(ImageOps.exif_transpose(img).convert("RGB"), pid)
    rgb = np.asarray(sq)
    if P["invert"]:
        rgb = 255 - rgb
    mask = subject_mask(rgb)
    h = noise_h(rgb)
    smooth = cv2.fastNlMeansDenoisingColored(rgb, None, h, h, 7, 21)
    smooth = cv2.bilateralFilter(smooth, P["denoise_d"], P["denoise_sigma"], P["denoise_d"])
    gray = cv2.cvtColor(smooth, cv2.COLOR_RGB2GRAY)
    gray = cv2.createCLAHE(clipLimit=P["clahe"], tileGridSize=(8, 8)).apply(gray)
    if P["unsharp"]:
        soft = cv2.GaussianBlur(gray, (0, 0), 3)
        gray = cv2.addWeighted(gray, 1 + P["unsharp"], soft, -P["unsharp"], 0)
    p = shaded(pencil(gray), gray)
    p = (p * mask + 255 * (1 - mask)).astype(np.uint8)
    return to_color(despeckle(p))


def silhouette() -> Image.Image:
    """연필 실루엣: 머리·목·어깨 모양을 사선 빗금(그림자 쪽은 겹빗금)으로 칠한다. 외부 이미지 없음, 시드 고정.
    얼굴 크기·위치는 초상과 같은 P(face_ratio, face_y)를 쓴다."""
    n = P["work"]
    rng = np.random.default_rng(7)
    fh = n * P["face_ratio"]
    fy = n * P["face_y"]
    cx = n / 2
    shape = np.zeros((n, n), np.uint8)
    cv2.ellipse(shape, (int(cx), int(fy - fh * 0.04)), (int(fh * 0.34), int(fh * 0.45)), 0, 0, 360, 255, -1)  # 머리
    neck_y = fy + fh * 0.3
    pts = [(cx - fh * 0.13, neck_y), (cx + fh * 0.13, neck_y)]
    # 어깨: 목 밑에서 승모근 곡선을 따라 원 밖으로(2차 베지어)
    for side in (1, -1):
        p0 = np.array([cx + side * fh * 0.15, fy + fh * 0.58])
        c = np.array([cx + side * fh * 0.8, fy + fh * 0.6])
        p1 = np.array([cx + side * n * 0.56, fy + fh * 1.15])
        curve = [(1 - t) ** 2 * p0 + 2 * (1 - t) * t * c + t * t * p1 for t in np.linspace(0, 1, 40)]
        pts += curve if side == 1 else curve
    right = pts[2:42]
    left = pts[42:]
    poly = [pts[0], pts[1]] + right + [(cx + n * 0.52, n + 5), (cx - n * 0.52, n + 5)] + left[::-1]
    cv2.fillPoly(shape, [np.array(poly, np.int32)], 255)
    shape = cv2.GaussianBlur(shape, (0, 0), 1.0)
    m = shape.astype(np.float32) / 255.0
    # 빗금: 45° 평행선(간격·진하기·길이에 흔들림), 오른쪽 아래(그림자)는 135° 겹빗금
    hatch = np.full((n, n), 255, np.float32)

    def strokes(angle, gap, lo, hi, region):
        a = np.deg2rad(angle)
        d = np.array([np.cos(a), -np.sin(a)])
        nrm = np.array([-d[1], d[0]])
        for off in np.arange(-n, n, gap):
            o = np.array([cx, n / 2]) + nrm * (off + rng.normal(0, 0.6))
            t = -n
            while t < n:
                L = rng.uniform(18, 60)
                p0, p1 = o + d * t, o + d * (t + L)
                mid = ((p0 + p1) / 2).astype(int)
                if 0 <= mid[0] < n and 0 <= mid[1] < n and region[mid[1], mid[0]] > 0.5:
                    cv2.line(hatch, tuple(p0.astype(int)), tuple(p1.astype(int)), float(rng.uniform(lo, hi)), 1, cv2.LINE_AA)
                t += L + rng.uniform(2, 9)

    strokes(45, 3.0, 85, 150, m)
    yy, xx = np.mgrid[0:n, 0:n]
    shadow = m * (((xx - cx) / n * 1.6 + (yy - fy) / n) > 0.05)
    strokes(-45, 3.6, 110, 175, shadow)
    gray = hatch * m + 255 * (1 - m)
    # 외곽선: 손으로 두 번 그은 듯 살짝 어긋난 선
    cnts, _ = cv2.findContours((shape > 127).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    for c in cnts:
        c = c[:, 0, :].astype(np.float32)
        for k in range(2):
            j = c + cv2.GaussianBlur(rng.normal(0, 2.0, c.shape).astype(np.float32), (1, 31), 0)
            cv2.polylines(gray, [j.astype(np.int32)], False, 95 + 35 * k, 1, cv2.LINE_AA)
    gray = cv2.GaussianBlur(gray, (0, 0), 0.5)
    return to_color(np.clip(gray, 0, 255).astype(np.uint8))


def main():
    src, dst = Path(sys.argv[1]), Path(sys.argv[2])
    preview = "--preview" in sys.argv
    dst.mkdir(parents=True, exist_ok=True)
    only = [a for a in sys.argv[3:] if not a.startswith("--")]
    for f in sorted([*src.glob("*.jpg"), *src.glob("*.png")]):
        pid = f.stem
        if only and pid not in only:
            continue
        if pid not in FACES:
            print("faces.json에 없음, 건너뜀:", pid)
            continue
        img = Image.open(f)
        if preview:
            framed(ImageOps.exif_transpose(img).convert("RGB"), pid).resize((256, 256)).save(dst / f"{pid}.png")
            continue
        print(pid, "잡티 세기", round(noise_h(np.asarray(framed(ImageOps.exif_transpose(img).convert("RGB"), pid))), 1))
        sketch(img, pid).save(dst / f"{pid}.webp", "WEBP", quality=P["quality"], method=6)
    if not preview:
        silhouette().save(dst / "silhouette.webp", "WEBP", quality=P["quality"], method=6)
    print(len(list(dst.glob("*.webp" if not preview else "*.png"))), "장 →", dst)


if __name__ == "__main__":
    main()
