"""Reproducible cohort ingestion: input GitHub metadata, keep only complete thousand-event samples."""
from collections import defaultdict
import json
import argparse
from datetime import date
from urllib.parse import quote, urlencode
import howtheystar as h


def query(sql):
    with h.request(h.CH+quote(sql),timeout=65) as res:
        return [json.loads(s) for s in res]


def fetch_times(rows):
    names=','.join("'"+r['name']+"'" for r in rows if h.NAME.fullmatch(r['name']))
    times=defaultdict(list)
    sql=("SELECT repo_name,toUnixTimestamp(created_at) FROM github_events "
         f"WHERE event_type='WatchEvent' AND repo_name IN ({names}) "
         "ORDER BY repo_name,created_at LIMIT 1000 BY repo_name FORMAT JSONCompactEachRow")
    for name,t in query(sql):
        times[name].append(int(t))
    return times


def verified(r,t):
    start=h.epoch(r["created"])
    return (len(t)==1000 and t==sorted(t) and start<=t[0]<=start+30*86400
            and 0<t[-1]-t[0]<=180*86400)


def stories(rows):
    names={r["name"].lower():r for r in rows if h.NAME.fullmatch(r["name"])}
    paths=",".join("'github.com/"+n+"'" for n in names)
    sql=("SELECT id,title,by,toUnixTimestamp(time),url FROM hackernews WHERE type='story' "
         f"AND lower(concat(domain(url),path(url))) IN ({paths}) "
         "ORDER BY time FORMAT JSONCompactEachRow")
    result=defaultdict(list)
    for key,title,author,t,link in query(sql):
        path=h.url.urlsplit(link).path.strip("/").lower()
        r=names.get(path)
        if not r or not h.match_repo(link,[r['name']]) or int(t)<h.epoch(r['created']) or not title:
            continue
        if len(result[path])<5:
            result[path].append(dict(source="HN",title=title[:160],author=author,time=int(t),
                                     linked_url=link,match_basis="github_repo",
                                     url="https://news.ycombinator.com/item?id="+str(int(key))))
    return result


def assemble(rows):
    """Process one batch in memory. Never infer or pad missing events."""
    times = fetch_times(rows)
    accepted = [r for r in rows if verified(r, times[r["name"]])]
    matched = stories(accepted) if accepted else {}
    for r in accepted:
        sample = times[r["name"]]
        posts = matched[r["name"].lower()]
        for post in posts:
            post["metrics"] = h.measure(sample, post["time"])
        yield dict(r, timeline=h.timeline(sample), posts=posts, basis="ClickHouse · "+r["name"],
                   analysis=f"首条至第千条获星间隔 {(sample[-1]-sample[0])/3600:.1f} 小时。")


def ingest(start, end):
    path = h.DATA/"cases.json"
    cases = h.load(path, [])
    known = {r["id"] for r in cases}
    seen = {r["name"].lower() for r in cases}
    q = f"created:{start}..{end} stars:>3000 fork:false archived:false"
    items = h.github("/search/repositories?" + urlencode(dict(q=q, per_page=100, sort="stars")))["items"]
    rows = []
    for item in items:
        key, name = str(item["id"]), item["full_name"]
        if key in known or name.lower() in seen or not h.NAME.fullmatch(name):
            continue
        known.add(key)
        seen.add(name.lower())
        rows.append(dict(id=key, name=name, created=item["created_at"],
                         summary=(item["description"] or name)[:260], language=item["language"],
                         license=(item["license"] or {}).get("spdx_id")))
    for index in range(0, len(rows), 32):
        cases.extend(assemble(rows[index:index+32]))
        h.write(path, cases)
        print("Total cases", len(cases), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Append verified cases for a range of GitHub creation dates")
    parser.add_argument("start", type=date.fromisoformat)
    parser.add_argument("end", type=date.fromisoformat)
    args = parser.parse_args()
    if args.end < args.start:
        parser.error("End must be on or after start")
    ingest(args.start, args.end)
