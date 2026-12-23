"""Build one self-contained data snapshot per day, with shared versioned assets."""
from pathlib import Path
import json
from hashlib import sha256


def build():
    out = Path("_site")
    out.mkdir(exist_ok=True)
    template = Path("web/index.html").read_text(encoding="utf8")
    for asset in ["style.css","app.js"]:
        contents = Path("web",asset).read_bytes()
        (out/asset).write_bytes(contents)
        template = template.replace(asset, asset+"?v="+sha256(contents).hexdigest()[:10])
    dates = sorted([p.stem for p in Path("data").glob("????-??-??.json")], reverse=True)
    if not dates:
        raise ValueError("Missing reports")
    for day in dates:
        doc = json.loads(Path("data",day+".json").read_text(encoding="utf8"))
        assert doc["date"] == day and doc["projects"]
        raw = json.dumps(dict(doc,dates=dates), ensure_ascii=False).replace("<",r"\u003c")
        page = template.replace("REPORT_JSON",raw)
        (out/(day+".html")).write_text(page,encoding="utf8")
        if day == dates[0]:
            (out/"index.html").write_text(page,encoding="utf8")
    print("Built",len(dates),"editions")


if __name__ == "__main__":
    build()
