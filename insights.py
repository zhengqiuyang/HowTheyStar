"""Bounded automatic expansion of the historical library."""
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
import argparse

import urllib.parse
import howtheystar as h
from cohort import verified


def candidate(name):
    info=h.github("/repos/"+name)
    name=info["full_name"]
    row=dict(id=str(info["id"]),name=name,aliases=[name],created=info["created_at"])
    times=h.history(row)
    if not verified(row,times):
        return None
    posts=[]
    for fn in [h.hn,h.releases]:
        try:
            posts.extend(fn(row))
        except Exception as exc:
            h.warn(fn.__name__,exc)
    for p in posts:
        p["metrics"]=h.measure(times,p["time"])
    curve=h.timeline(times)
    peak=max(curve["daily"],key=curve["daily"].get)
    early=sum(p["source"]!="Release" and p["time"]<=times[-1] for p in posts)
    elapsed=(times[-1]-times[0])/3600
    desc=info["description"] or name
    row.update(summary=desc[:230],timeline=curve,basis="ClickHouse · "+name,
               posts=sorted(posts,key=lambda p:p["time"]),
               analysis=f"当前路径下从首条到千次获星用时 {elapsed:.1f} 小时。样本内 {peak} 的记录最多，共 {curve['daily'][peak]} 次。千星前检索到 {early} 条 HN 帖。首尾两日可能不完整。")
    return row


def archive(names):
    path=h.DATA/"cases.json"
    cases=h.load(path,[])
    known={r["id"] for r in cases}
    seen={r["name"].lower() for r in cases}
    def pull(n):
        try:
            return candidate(n)
        except Exception as exc:
            h.warn(n,exc)
    with ThreadPoolExecutor(3) as pool:
        for r in pool.map(pull,[n for n in names if n.lower() not in seen and h.NAME.fullmatch(n)]):
            if r and r["id"] not in known and r["name"].lower() not in seen:
                seen.add(r["name"].lower())
                known.add(r["id"])
                cases.append(r)
                print(r["name"],len(r["posts"]),flush=True)
    h.write(path,cases)
    print("Total cases",len(cases))


def discover(day):
    # Rotate the historical window daily; avoid repeatedly querying only the largest projects.
    start=date(2020,1,1)+timedelta(days=(day.toordinal()*31)%max(1,(day-date(2020,1,1)).days-150))
    q=f"created:{start}..{start+timedelta(days=30)} stars:>=2000 fork:false"
    items=h.github("/search/repositories?"+urllib.parse.urlencode(dict(q=q,sort="stars",per_page=40)))["items"]
    existing={r["name"].lower() for r in h.load(h.DATA/"cases.json",[])}
    return [x["full_name"] for x in items if x["full_name"].lower() not in existing][:4]


if __name__=="__main__":
    cli=argparse.ArgumentParser()
    cli.add_argument("names",nargs="*")
    args=cli.parse_args()
    if args.names:
        archive(args.names)
    else:
        known={r["name"].lower() for r in h.load(h.DATA/"cases.json",[])}
        backlog="deepseek-ai/DeepSeek-V2 huggingface/smolagents karpathy/llm.c karpathy/nanoGPT karpathy/micrograd AUTOMATIC1111/stable-diffusion-webui".split()
        pending=[n for n in backlog if n.lower() not in known]
        if pending:
            archive(pending)
        archive(discover(date.today()))
