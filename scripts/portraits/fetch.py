"""content/portraits.json에 적힌 원본(위키미디어 공용)을 그대로 다시 내려받는다(새 원본을 찾지 않는다).
쓰는 법: python3 fetch.py <원본폴더>  → <원본폴더>/<철학자 id>.jpg|png (가로 2400px 썸네일)"""
import json
import subprocess
import sys
import time
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
UA = "portrait-study-script/0.2 (personal non-commercial project)"
manifest = json.loads((ROOT / "content/portraits.json").read_text())


def get(url: str) -> bytes:
    for wait in (1.5, 5, 15, 30):  # 공용 서버가 잠시 막으면 기다렸다 다시
        time.sleep(wait)
        data = subprocess.run(["curl", "-s", "-L", "-A", UA, url], capture_output=True).stdout
        if len(data) > 200 and not data.lstrip().startswith(b"<"):
            return data
    raise SystemExit(f"내려받기 실패: {url}")


for pid, meta in manifest.items():
    if any(out.glob(f"{pid}.*")):
        continue
    api = (
        "https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url&iiurlwidth=2400&format=json&titles="
        + urllib.parse.quote(f"File:{meta['file']}")
    )
    page = next(iter(json.loads(get(api))["query"]["pages"].values()))
    ii = page["imageinfo"][0]
    url = ii.get("thumburl") or ii["url"]
    ext = "png" if url.lower().endswith(".png") else "jpg"
    data = get(url)
    (out / f"{pid}.{ext}").write_bytes(data)
    print(pid, len(data) // 1024, "KB")
