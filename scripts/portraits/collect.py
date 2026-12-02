"""61명 초상 모으기: 영어 위키백과 대표 이미지 → 위키미디어 공용 라이선스 확인 → 허용(PD·CC0·CC BY·CC BY-SA)만 내려받기.
결과: portraits/<id>.<ext> 와 manifest.json(파일·작가·라이선스·출처)."""
import json
import time
import re
import subprocess
import sys
import urllib.parse
from pathlib import Path

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
TITLES = {
    "schopenhauer": "Arthur_Schopenhauer", "aristotle": "Aristotle", "epicurus": "Epicurus", "buddha": "The_Buddha",
    "nietzsche": "Friedrich_Nietzsche", "zhuangzi": "Zhuangzi_(philosopher)", "epictetus": "Epictetus", "marx": "Karl_Marx",
    "mill": "John_Stuart_Mill", "kierkegaard": "Søren_Kierkegaard", "fromm": "Erich_Fromm", "socrates": "Socrates",
    "plato": "Plato", "seneca": "Seneca_the_Younger", "marcus-aurelius": "Marcus_Aurelius", "diogenes": "Diogenes",
    "lucretius": "Lucretius", "pyrrho": "Pyrrho", "aristippus": "Aristippus", "augustine": "Augustine_of_Hippo",
    "boethius": "Boethius", "aquinas": "Thomas_Aquinas", "montaigne": "Michel_de_Montaigne", "spinoza": "Baruch_Spinoza",
    "pascal": "Blaise_Pascal", "hume": "David_Hume", "rousseau": "Jean-Jacques_Rousseau", "wollstonecraft": "Mary_Wollstonecraft",
    "kant": "Immanuel_Kant", "hegel": "Georg_Wilhelm_Friedrich_Hegel", "leopardi": "Giacomo_Leopardi",
    "emerson": "Ralph_Waldo_Emerson", "thoreau": "Henry_David_Thoreau", "william-james": "William_James",
    "alain": "Alain_(philosopher)", "russell": "Bertrand_Russell", "heidegger": "Martin_Heidegger", "sartre": "Jean-Paul_Sartre",
    "frankl": "Viktor_Frankl", "arendt": "Hannah_Arendt", "beauvoir": "Simone_de_Beauvoir", "simone-weil": "Simone_Weil",
    "cioran": "Emil_Cioran", "murdoch": "Iris_Murdoch", "byung-chul-han": "Byung-Chul_Han", "confucius": "Confucius",
    "mencius": "Mencius", "xunzi": "Xunzi_(philosopher)", "mozi": "Mozi", "laozi": "Laozi", "tao-yuanming": "Tao_Yuanming",
    "zhu-xi": "Zhu_Xi", "wang-yangming": "Wang_Yangming", "nagarjuna": "Nagarjuna", "shantideva": "Shantideva",
    "huineng": "Huineng", "dogen": "Dōgen", "wonhyo": "Wonhyo", "yi-hwang": "Yi_Hwang", "yi-i": "Yi_I",
    "jeong-yakyong": "Jeong_Yak-yong",
}
UA = "philosophy-portraits/0.1 (personal study project)"
ALLOW = re.compile(r"^(public domain|pd|cc0|cc by(-sa)? [\d.]+|cc by(-sa)?)", re.I)


def get(url):
    time.sleep(1.8)
    return subprocess.run(["curl", "-s", "-L", "-A", UA, url], capture_output=True).stdout


def get_json(url):
    for _ in range(3):
        try:
            return json.loads(get(url))
        except Exception:
            time.sleep(3)
    return {}


mpath = out / "manifest.json"
manifest = json.loads(mpath.read_text()) if mpath.exists() else {}
for pid, title in TITLES.items():
    if pid in manifest:
        continue
    try:
        summary = get_json(f"https://en.wikipedia.org/api/rest_v1/page/summary/{urllib.parse.quote(title)}")
        src = (summary.get("originalimage") or summary.get("thumbnail") or {}).get("source", "")
    except Exception:
        src = ""
    src = src.split("?")[0]
    if "/wikipedia/commons/" not in src:
        print(f"{pid:16} 실루엣 (자유 이미지 없음)")
        continue
    fname = urllib.parse.unquote(src.rsplit("/", 1)[1])
    info = get_json(
        "https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=extmetadata|url&iiurlwidth=640&format=json&titles="
        + urllib.parse.quote(f"File:{fname}")
    )
    if not info.get("query"):
        print(f"{pid:16} 실루엣 (정보 조회 실패)")
        continue
    page = list(info["query"]["pages"].values())[0]
    ii = page.get("imageinfo", [{}])[0]
    m = ii.get("extmetadata", {})
    clean = lambda k: re.sub(r"<[^>]+>", "", m.get(k, {}).get("value", "")).strip()
    lic = clean("LicenseShortName")
    if not ALLOW.match(lic):
        print(f"{pid:16} 실루엣 (라이선스: {lic or '?'})")
        continue
    thumb = ii.get("thumburl") or src
    ext = thumb.rsplit(".", 1)[-1].lower()
    ext = "png" if ext == "png" else "jpg"
    data = get(thumb)
    if len(data) < 2000:
        print(f"{pid:16} 실루엣 (내려받기 실패)")
        continue
    (out / f"{pid}.{ext}").write_bytes(data)
    manifest[pid] = {"file": fname, "artist": clean("Artist")[:120], "license": lic,
                     "source": f"https://commons.wikimedia.org/wiki/File:{urllib.parse.quote(fname.replace(' ', '_'))}"}
    print(f"{pid:16} 실사 ({lic})")

(out / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2))
print(f"\n실사 {len(manifest)}명 / 실루엣 {len(TITLES) - len(manifest)}명")
