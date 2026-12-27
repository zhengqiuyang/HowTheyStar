from datetime import date, timedelta
from hashlib import sha256
from html import escape
from research import analyze, benchmark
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
            track["curve"] = dict(timeline=best["timeline"],basis=best["basis"],posts=best["posts"],created=best.get("created"))
            reviews.append(dict(id=key,name=r["name"],summary=r["summary"],i18n=r.get("i18n"),language=r.get("language"),
                                created=best.get("created") or r.get("created"),milestones=best["timeline"]["milestones"]))
    return projects,weeks,list(copy.values()),reviews


def build():
    out = Path("_site")
    out.mkdir(exist_ok=True)
    for filename in ["mark.svg","sky.svg","galaxy.webp","horizon.webp"]:
        (out/filename).write_bytes(Path("web",filename).read_bytes())
    template = Path("web/index.html").read_text(encoding="utf8")
    extras = {
        "match": ("workbench.css", "match.js", "workbench.js"),
        "evidence": ("evidence.css", "evidence.js"),
        "project": ("poster.js",),
    }
    assets = {}
    for asset in ["style.css","atlas.css","app.js","archive.js","insights.js","atlas.js","camera.js",
                  *(name for bundle in extras.values() for name in bundle)]:

        contents = Path("web",asset).read_bytes()
        (out/asset).write_bytes(contents)
        assets[asset] = asset+"?v="+sha256(contents).hexdigest()[:10]
        template = template.replace(asset, assets[asset])
    docs = [json.loads(p.read_text(encoding="utf8")) for p in sorted(Path("data").glob("????-??-??.json"),reverse=True)]
    dates = [d["date"] for d in docs]
    assert dates and len(set(dates))==len(dates)
    local=json.loads(Path("data/locales.json").read_text(encoding="utf8"))
    cases=json.loads(Path("data/cases.json").read_text(encoding="utf8"))
    for row in cases + [r for doc in docs for r in doc["projects"]]:
        row["i18n"]=local.get(row["id"]) or dict(zh=row["summary"], en=row.get("description") or row["summary"])
    projects,weeks,posts,reviews=collect(docs,cases)
    full=[r for r in reviews if "1000" in r["milestones"]]
    cohort=benchmark(full)
    stats=dict(cases=len(full),projects=len(projects),posts=len(posts))
    atlas = []
    for row in full:
        events = projects[row["id"]]["curve"]["posts"]
        first = min((p for p in events if p["source"] != "Release"), key=lambda p:p["time"], default=None)
        atlas.append(dict(row, posts=[first] if first else []))
    atlas_js = "const SKY=" + json.dumps(atlas,ensure_ascii=False) + ";"
    (out/"skydata.js").write_text(atlas_js,encoding="utf8")
    atlas_tag = '<script src="skydata.js?v='+sha256(atlas_js.encode()).hexdigest()[:10]+'"></script>'
    catalog=[dict(id=k,name=t["latest"]["name"]) for k,t in projects.items()]
    catalog_js="const CATALOG="+json.dumps(catalog,ensure_ascii=True)+";"
    (out/"catalog.js").write_text(catalog_js,encoding="utf8")
    template=template.replace("catalog.js","catalog.js?v="+sha256(catalog_js.encode()).hexdigest()[:10])
    def save(filename, data, title):
        raw = json.dumps(dict(data,dates=dates,stats=stats),ensure_ascii=False).replace("<",r"\u003c")
        view=data.get("view")
        source = atlas_tag if view is None else ""
        if view in ("match", "evidence"):
            source = atlas_tag+'<script>payload.rows=SKY</script>'
        css = "".join(f'<link rel="stylesheet" href="{assets[f]}">' for f in extras.get(view,()) if f.endswith(".css"))
        scripts = "".join(f'<script src="{assets[f]}"></script>' for f in extras.get(view,()) if f.endswith(".js"))
        page = template.replace("SKY_DATA",source).replace("PAGE_STYLE",css).replace("PAGE_SCRIPT",scripts)
        page = page.replace("HowTheyStar · 开源增长观察",escape(title)+" · HowTheyStar").replace("REPORT_JSON",raw)
        (out/(filename+".html")).write_text(page,encoding="utf8")
    for doc in docs:
        assert doc["projects"]
        save(doc["date"],doc,doc["date"]+" 开源观察")
    save("index",docs[0],"开源星图")
    experiment=json.loads(Path("data/experiment.json").read_text(encoding="utf8"))
    save("experiment",dict(view="experiment",experiment=experiment),"公开实验")
    (out/"experiment.json").write_text(json.dumps(experiment,indent=2),encoding="utf8")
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
        track["research"]=analyze(track,cohort)
        save("project-"+key,dict(view="project",**track),track["latest"]["name"])
    complete_ids = {r["id"] for r in full}
    others = [dict(id=key, name=t["latest"]["name"], i18n=t["latest"]["i18n"],
                   language=t["latest"].get("language")) for key,t in projects.items() if key not in complete_ids]
    save("match",dict(view="match",other=others),"找相似项目")
    save("evidence",dict(view="evidence"),"传播证据")
    save("weekly",dict(view="weekly",weeks=weeks),"每周榜单")
    save("posts",dict(view="posts",posts=posts),"宣传文案库")
    save("growth",dict(view="growth",reviews=reviews),"千星复盘")
    print(len(projects),"projects",len(weeks),"weeks",len(posts),"posts",len(reviews),"reviews")


if __name__ == "__main__":
    build()
