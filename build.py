from datetime import date, timedelta
from hashlib import sha256
from html import escape
import json
from pathlib import Path


def collect(docs, cases):
    projects, weeks, copy = {}, {}, {}
    for doc in sorted(docs, key=lambda d: d["date"]):
        day = date.fromisoformat(doc["date"])
        monday = str(day - timedelta(days=day.weekday()))
        week = weeks.setdefault(monday, dict(days=[], partial=[], totals={}))
        week["days"].append(str(day))
        if doc["missing"]:
            week["partial"].append(str(day))
        for row in doc["projects"]:
            key = row["id"]
            track = projects.setdefault(key, dict(days=[], posts={}, leads={}))
            track["latest"] = row
            track["days"].append([str(day),row["events"],row["stars"]])
            if row.get("timeline"):
                track["study"] = row
                track["asof"] = str(day)
                if row["timeline"]["records"] > track.get("best",{}).get("timeline",{}).get("records",0):
                    track["best"] = row
            for post in row.get("posts",[]):
                track["posts"][post["url"]] = post
            for lead in row.get("leads",[]):
                track["leads"][lead["url"]] = lead
            item = week["totals"].setdefault(key, dict(id=key,name=row["name"],events=0,days=0,peak=0))
            item["events"] += row["events"]
            item["days"] += 1
            item["peak"] = max(item["peak"],row["events"])
    for case in cases:
        track = projects.setdefault(case["id"],dict(days=[],posts={},leads={},latest=case))
        track["best"] = case
        track.setdefault("study",case)
        for post in case["posts"]:
            track["posts"][post["url"]] = post
    reviews = []
    for key,track in projects.items():
        r = track["latest"]
        track["posts"] = sorted(track["posts"].values(),key=lambda p:p["time"])
        track["leads"] = list(track["leads"].values())
        for post in track["posts"]:
            if post.get("excerpt") or post["source"] not in ("Release","X","Reddit"):
                copy[(key,post["url"])] = dict(post,id=key,name=r["name"])
        best = track.pop("best",track.get("study"))
        if best:
            track["curve"] = dict(timeline=best["timeline"],basis=best["basis"],posts=best["posts"])
            reviews.append(dict(id=key,name=r["name"],summary=r["summary"],
                                milestones=best["timeline"]["milestones"]))
    return projects,weeks,list(copy.values()),reviews


def build():
    out = Path("_site")
    out.mkdir(exist_ok=True)
    template = Path("web/index.html").read_text(encoding="utf8")
    for asset in ["style.css","app.js","archive.js","insights.js"]:
        contents = Path("web",asset).read_bytes()
        (out/asset).write_bytes(contents)
        template = template.replace(asset,asset+"?v="+sha256(contents).hexdigest()[:10])
    docs = [json.loads(p.read_text(encoding="utf8")) for p in sorted(Path("data").glob("????-??-??.json"),reverse=True)]
    dates = [d["date"] for d in docs]
    assert dates and len(set(dates))==len(dates)
    def save(filename, data, title):
        raw = json.dumps(dict(data,dates=dates),ensure_ascii=False).replace("<",r"\u003c")
        page = template.replace("HowTheyStar · 开源增长观察",escape(title)+" · HowTheyStar").replace("REPORT_JSON",raw)
        (out/(filename+".html")).write_text(page,encoding="utf8")
    for doc in docs:
        assert doc["projects"]
        save(doc["date"],doc,doc["date"]+" 开源观察")
    save("index",docs[0],"每日开源观察")
    projects,weeks,posts,reviews=collect(docs,json.loads(Path("data/cases.json").read_text(encoding="utf8")))
    from signals import signals,feed
    state=json.loads(Path("data/state.json").read_text(encoding="utf8"))
    alerts=[]
    for doc in docs:
        alerts.extend(doc["alerts"] if "alerts" in doc else signals(doc,state))
    for a in alerts:
        a["known"]=a["id"] in projects
    feed(out,alerts)
    save("alerts",dict(view="alerts",alerts=alerts,gaps=[d["date"] for d in docs if d["missing"]]),"潜力预警")
    save("compare",dict(view="compare",reviews=[r for r in reviews if "1000" in r["milestones"]]),"增长曲线对比")
    samples=[dict(id=k,name=t["latest"]["name"],**p) for k,t in projects.items()
             for p in t["posts"] if p["source"]!="Release"]
    save("channels",dict(view="channels",posts=samples),"渠道观察")
    for key,track in projects.items():
        assert key.isdigit()
        save("project-"+key,dict(view="project",**track),track["latest"]["name"])
    save("weekly",dict(view="weekly",weeks=weeks),"每周榜单")
    save("posts",dict(view="posts",posts=posts),"宣传文案库")
    save("growth",dict(view="growth",reviews=reviews),"千星复盘")
    print(len(projects),"projects",len(weeks),"weeks",len(posts),"posts",len(reviews),"reviews")


if __name__ == "__main__":
    build()
