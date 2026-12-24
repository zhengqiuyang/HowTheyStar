"""Daily candidate signals and RSS. No credential or user data is published."""
from datetime import date, timedelta
from statistics import median
from xml.etree import ElementTree as ET


def signals(doc, state):
    if doc["missing"]:
        return []
    day=date.fromisoformat(doc["date"])
    rows=[]
    for r in doc.get("watch",doc["projects"]):
        n=r["events"]
        hist=state.get(r["id"],{}).get("history",{})
        prev=[hist.get(str(day-timedelta(days=i))) for i in range(1,8)]
        base=[d["events"] for d in prev if d and d.get("complete")]
        typical=median(base) if len(base)>=3 else None
        tags=[]
        if typical is not None and n>=max(10,3*max(1,typical)):
            tags.append("增速异常")
        if r.get("new_search") and r.get("stars") is not None and 10<=r["stars"]<1000 and n>=5:
            tags.append("千星前新秀")
        if tags:
            rows.append(dict(id=r["id"],name=r["name"],stars=r.get("stars"),events=n,
                             tags=tags,base=typical,samples=len(base),date=str(day)))
    return sorted(rows,key=lambda r:-r["events"])


def feed(out, alerts):
    root=ET.Element("rss",version="2.0")
    channel=ET.SubElement(root,"channel")
    ET.SubElement(channel,"title").text="HowTheyStar · 潜力预警"
    ET.SubElement(channel,"link").text="https://zhengqiuyang.github.io/HowTheyStar/alerts.html"
    ET.SubElement(channel,"description").text="每日公开获星事件观察"
    for row in alerts[:100]:
        entry=ET.SubElement(channel,"item")
        ET.SubElement(entry,"title").text=f"{row['date']} · {row['name']} +{row['events']}"
        ET.SubElement(entry,"link").text="https://github.com/"+row["name"]
        ET.SubElement(entry,"guid",isPermaLink="false").text=row["date"]+"-"+row["id"]
        ET.SubElement(entry,"description").text="、".join(row["tags"])
    ET.ElementTree(root).write(out/"alerts.xml",encoding="utf-8",xml_declaration=True)
