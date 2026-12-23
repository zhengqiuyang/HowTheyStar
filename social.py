"""Only direct, dated links can enter the growth timeline."""
import json
import os
import re
import urllib.parse as url
import urllib.request as http
from datetime import datetime


def social_links(text):
    for m in re.finditer(r'https://(?:www\.)?(?:x\.com|twitter\.com)/(\w{1,15})/status/(\d{12,21})\b', text, re.I):
        yield "X", f"https://x.com/{m[1]}/status/{m[2]}"
    for m in re.finditer(r'https://(?:(?:www\.|old\.)?reddit\.com/(?:r/\w+/)?comments/|redd\.it/)([a-z0-9]+)\b', text, re.I):
        yield "Reddit", f"https://www.reddit.com/comments/{m[1].lower()}/"


def direct(text, row):
    return any(re.search(r'https?://(?:www\.)?github\.com/'+re.escape(name)+r'(?:\.git)?(?=[/?#\s)\],]|$)',text,re.I)
               for name in row["aliases"])


def native(endpoint, params, token):
    req = http.Request(endpoint+"?"+url.urlencode(params),headers={
        "User-Agent":"linux:HowTheyStar:0.4 (by zhengqiuyang)",
        "Authorization":"Bearer "+token})
    with http.urlopen(req,timeout=15) as res:
        return json.load(res)


def reddit(row):
    results = native("https://oauth.reddit.com/search",dict(
        q='"github.com/'+row["name"]+'"',sort="new",limit=100,type="link"),
        os.environ["REDDIT_ACCESS_TOKEN"])
    for child in results["data"]["children"]:
        item = child["data"]
        if (direct(item.get("url","")+" "+item.get("selftext",""),row)
                and re.fullmatch("[a-z0-9]+",item["id"])):
            yield dict(source="Reddit",time=int(item["created_utc"]),
                       title="Reddit · 仓库直链",author="",
                       url="https://www.reddit.com/comments/"+item["id"]+"/")


def twitter(row):
    results = native("https://api.x.com/2/tweets/search/recent",{
        "query":'url:"github.com/'+row["name"]+'" -is:retweet',
        "tweet.fields":"created_at,entities","max_results":50},os.environ["X_BEARER_TOKEN"])
    if "errors" in results and "data" not in results:
        raise ValueError("X search failed")
    for item in results.get("data",[]):
        links=" ".join(x.get("expanded_url","") for x in item.get("entities",{}).get("urls",[]))
        if direct(links,row) and item["id"].isdigit():
            yield dict(source="X",time=int(datetime.fromisoformat(item["created_at"]).timestamp()),
                       title="X · 仓库直链",author="",url="https://x.com/i/status/"+item["id"])


def dated_leads(leads):
    for item in leads:
        if item["source"]=="X":
            t=((int(item["url"].split("/")[-1]) >> 22)+1288834974657)//1000
            if 1288834974 <= t <= datetime.now().timestamp():
                item["estimated_time"]=t
    return sorted(leads,key=lambda x:x.get("estimated_time",float("inf")))[:12]


def trace(row, github, fetch):
    name=row["name"]
    leads,posts,status={},{},{}
    def add(text,via):
        for channel,link in social_links(text):
            leads.setdefault(link,dict(source=channel,url=link,via=via))
    add(row.get("_readme",""),"README")
    try:
        q=f'repo:{name} in:body "x.com" OR "twitter.com" OR "reddit.com"'
        items=github("/search/issues?"+url.urlencode(dict(q=q,sort="created",order="asc",per_page=50)))["items"]
        for issue in items:
            if issue["html_url"].startswith("https://github.com/"+name+"/"):
                add(issue["body"] or "",issue["html_url"])
        status["GitHub"]="完成"
    except Exception:
        status["GitHub"]="请求失败"
    try:
        data=fetch("https://public.api.bsky.app/xrpc/app.bsky.feed.searchPosts?"+url.urlencode(
            dict(q='"github.com/'+name+'"',limit=50,sort="latest")), timeout=12)
        for p in data["posts"]:
            rec=p["record"]
            links=[f.get("uri","") for facet in rec.get("facets",[]) for f in facet["features"]]
            links.append(rec.get("embed",{}).get("external",{}).get("uri",""))
            if not direct(" ".join(links),row):
                continue
            did=p["author"]["did"]
            key=p["uri"].split("/")[-1]
            if not re.fullmatch(r"did:[\w:.-]+",did) or not key.isalnum():
                continue
            link=f"https://bsky.app/profile/{did}/post/{key}"
            posts[link]=dict(source="Bluesky",time=int(datetime.fromisoformat(rec["createdAt"]).timestamp()),
                             url=link,title=rec["text"][:110],author=p["author"]["handle"])
        status["Bluesky"]="完成"
    except Exception:
        status["Bluesky"]="请求失败"
    for channel,fn,token in [("Reddit",reddit,"REDDIT_ACCESS_TOKEN"),("X",twitter,"X_BEARER_TOKEN")]:
        status[channel]="公开引用"
        if os.getenv(token) and (channel!="X" or os.getenv("ALLOW_X_API")=="true"):
            try:
                for p in fn(row):
                    posts[p["url"]]=p
                status[channel]="近期搜索"
            except Exception:
                status[channel]="请求失败"
    start=int(datetime.fromisoformat(row["created"]).timestamp())
    row["channels"]=status
    row["leads"]=dated_leads([v for k,v in leads.items() if k not in posts])
    return sorted([p for p in posts.values() if start<=p["time"]<=datetime.now().timestamp()],
                  key=lambda p:p["time"])[:15]
