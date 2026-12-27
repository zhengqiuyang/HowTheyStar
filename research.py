"""Reproducible bilingual study notes. Counts always refer to the chosen curve."""
import re
from bisect import bisect_left
from collections import Counter
from math import isfinite
from statistics import median
from datetime import UTC, datetime


def _stamp(raw):
    if isinstance(raw, (float, int)):
        return raw
    value = datetime.fromisoformat(raw)
    if value.tzinfo is None:
        value = value.replace(tzinfo=UTC)
    return value.timestamp()


def _display(t):
    return datetime.fromtimestamp(t, UTC).strftime("%Y-%m-%d %H:%M")


def _pace(marks):
    """Compare disjoint intervals by rate. The starting event isn't another gain."""
    bounds = [n for n in (1, 100, 500, 1000) if n in marks]
    if len(bounds) < 2:
        bounds = sorted(marks)
    parts = []
    for a, b in zip(bounds, bounds[1:]):
        seconds = marks[b] - marks[a]
        if seconds <= 0:
            return None
        parts.append((f"{a}→{b}", (b-a)*3600/seconds))
    if not parts:
        return None
    unit = 24 if min(v for _, v in parts) < 1 else 1
    period_zh, period_en = ("小时", "hour") if unit == 1 else ("天", "day")
    zh = "，".join(f"{s} 星阶段平均每{period_zh}新增 {v*unit:,.2f} 星" for s,v in parts) + "。"
    en = " ".join(f"The {s} interval averaged {v*unit:,.2f} stars per {period_en}." for s,v in parts)
    if len(parts) >= 2:
        ratio = parts[-1][1]/parts[-2][1]
        if ratio >= 1.2:
            zh += f"末段增速为上一段的 {ratio:.2f} 倍。"
            en += f" The final interval ran at {ratio:.2f}× the previous rate."
        elif ratio <= 0.8:
            zh += f"末段增速比上一段下降 {(1-ratio)*100:.1f}%。"
            en += f" The final interval slowed by {(1-ratio)*100:.1f}%."
    return zh, en


def _rise(curve, marks):
    # Exclude the truncated boundary dates and never zero-fill missing days.
    if len(marks) < 2:
        return None
    first = int(min(marks.values())//86400)
    last = int(max(marks.values())//86400)
    daily = {int(_stamp(k)//86400):v for k,v in curve.get("daily",{}).items()}
    increases = [(daily[d]-daily[d-1], -d) for d in daily
                 if first < d-1 and d < last and d-1 in daily and daily[d] > daily[d-1]]
    if not increases:
        return None
    diff, neg = max(increases)
    day = -neg
    label = _display(day*86400)[:10]
    return label, (
        f"{label} UTC 观察到 {daily[day]} 次获星，比前一天的 {daily[day-1]} 次多 {diff} 次。"
        "这是排除首尾日后，有连续记录的相邻两天中最大的增量。",
        f"On {label} UTC, {daily[day]} events followed {daily[day-1]} the day before. "
        f"This rise of {diff} was the largest across adjacent recorded dates, excluding the first and last dates."
    )


def _evidence(post, marks, posts):
    """The earliest external post anchors the analysis, even if its window is incomplete."""
    channel = post["source"]
    t = post["time"]
    label = _display(t)
    zh = f"最早收录的 {channel} 帖子发表于 {label} UTC。"
    en = f"The earliest indexed external post was on {channel} at {label} UTC."
    if post.get("excerpt"):
        zh, en = f"{channel} 帖子时间由 ID 推算，约为 {label} UTC。", f"The {channel} post ID suggests {label} UTC."
    if 1000 in marks and t > marks[1000]:
        return (zh+"当时已观察到千次获星，不能用这条帖子解释此前增长。",
                en+" The sample had already reached 1,000 events, so this post cannot explain that growth.")
    m = post.get("metrics") or {}
    if "before" not in m:
        return (zh+"缺少同期获星记录，无法衡量发布前后的变化。",
                en+" There are no aligned counts for a before-and-after comparison.")
    zh += f"帖前累计 {m['before']} 次。"
    en += f" The sample contains {m['before']} earlier events."
    if "6" not in m:
        return (zh+"没有可核对的完整 6 小时窗口，不能估算增量。",
                en+" The first six hours lack a complete window for measuring gains.")
    if "before_6" in m and m["before_6"] is not None:
        zh += f"发布前后各 6 小时分别记录 {m['before_6']} 和 {m['6']} 次。"
        en += f" The six hours before and after contained {m['before_6']} and {m['6']} events respectively."
    else:
        zh += f"发帖后 6 小时新增 {m['6']} 次。"
        en += f" The first six hours added {m['6']} events."
    if "24" in m:
        zh += f"随后 18 小时再增 {m['24']-m['6']} 次。"
        en += f" The next 18 hours added {m['24']-m['6']} more."
    hours = 24 if "24" in m else 6
    overlaps = [p for p in posts if p is not post and t <= p["time"] < t+hours*3600]
    if overlaps:
        zh += f"这 {hours} 小时内另有 {len(overlaps)} 条帖子或版本记录，无法单独归因。"
        en += f" {len(overlaps)} other posts or releases overlap this window, so attribution is unclear."
    else:
        zh += "缺乏来源转化数据，无法归因。"
        en += " Referral conversions are unknown."
    return zh, en


def _search_window(marks, rise):
    """Bound the search for unindexed coverage by the observed milestone cluster."""
    if all(n in marks for n in (1,100,500,1000)):
        first, hundred, half, end = [marks[k] for k in (1,100,500,1000)]
        if 0 < end - first <= 24*3600:
            return (
                f"从首条记录到千星未超过一天。按小时核对 {_display(first)} UTC 前后的演示、发布日志和转发，避免把同日的后续报道当作起点。",
                f"The sample reached 1,000 within a day. Check demos, releases and reposts by hour around {_display(first)} UTC to distinguish early exposure from later coverage."
            )
        if 0 < end-half < (half-first)/2:
            return (
                f"优先调查第 500 星附近的曝光。对照 {_display(half)} UTC 前后各 6 小时的转发记录与试用次数，检查后半程提速是否伴随真实使用。",
                f"Check the six hours on either side of {_display(half)} UTC, the 500th event. Compare reposts with trials to see whether faster growth coincided with more users."
            )
        if end-half > 2*(half-first) > 0:
            return (
                f"后半程放缓。以 {_display(half)} UTC 为界，分别比较两阶段访问者运行首个示例的比例，排查流量减少还是上手困难。",
                f"Growth slowed after {_display(half)} UTC, the 500th event. Compare visitors and the share who ran a first example in each half to separate traffic loss from setup friction."
            )
        if hundred-first > (end-first)/2 > 0:
            return (
                f"前 100 星占了过半时间。对比 {_display(hundred)} UTC 前后的 README 和首屏演示，核对是否在接近百星时改变了项目介绍。",
                f"The first 100 took over half the elapsed time. Compare README and demo revisions on either side of {_display(hundred)} UTC to check for a change in positioning."
            )
    if rise:
        return (
            f"先查 {rise[0]} 前两天的版本更新和外部引用，再对照同期访问来源。只发现事后报道时，保留首发未知的结论。",
            f"Check releases and mentions in the two days before {rise[0]} against referral logs. Leave the original launch unassigned if all evidence came later."
        )
    return ("公开发布时记录第一个外链和 UTC 时间，再保存前后各 6 小时的获星与安装次数，方便下次比较。",
            "Log the first public link and its UTC timestamp. Save star and install counts for six hours on either side for a later comparison.")


def _experiment(post, marks, rise):
    """Choose a test for the launch, never assign an unobserved cause."""
    if not post or (1000 in marks and post["time"] > marks[1000]):
        return _search_window(marks, rise)
    title = post.get("title","")
    if re.search(r"\balternative\b|\breplacement\b",title,re.I):
        return ("这条标题借用了已有产品的认知。试着用同一个真实任务展示迁移前后的操作步骤，比较两版介绍带来的试用完成率。",
                "The headline references an existing product. Show one task before and after migration, then compare trial completion across both versions of the introduction.")
    if re.search(r"\$\d|\d+%|\b\d+(?:\.\d+)?[x×]",title,re.I):
        return ("标题里的数字可以转成可复现实验。公开样例输入、预算和测试命令，观察有多少读者真正运行了示例。",
                "Turn the numerical claim into a reproducible example. Publish its inputs, budget and test command, then track how many visitors run it.")
    if re.search(r"\blocal(?:ly)?\b|\boffline\b|\bprivate\b|\bon.device\b",title,re.I):
        return ("演示一个可离线完成的任务，标明首次下载和设备要求。比较加入这些信息前后的首次运行成功率。",
                "Show an offline task and document the initial download and hardware requirements. Compare first-run success before and after adding that guidance.")
    m = post.get("metrics") or {}
    if m.get("before",0) >= 500:
        return ("这条帖子出现时已有至少 500 次获星。把首发与后续推广分开记录，先回溯前百星期间的公开链接。",
                "At least 500 events preceded this post. Track launch and follow-up coverage separately, starting with links shared before the first 100 stars.")
    if m.get("24",0) and m.get("6",0)*4 < m["24"]:
        return ("首日后 18 小时的平均增速更快。检查是否出现二次分享，对照各来源的访问与首次运行数据。",
                "The next 18 hours were faster per hour. Check for secondary shares and compare referrals with first runs by source.")
    return ("保留原帖标题作为对照，另一版用一个具体输入和结果介绍项目。在同一渠道比较首次运行率，记录同期版本变化。",
            "Keep the original headline as a baseline. Test one concrete input and result in the same channel. Compare first-run rates and log any concurrent releases.")


def _marks(raw):
    if not isinstance(raw, dict):
        return {}
    try:
        values = {int(n): _stamp(t) for n,t in raw.items() if t is not None and t != ""}
        ordered = [values[n] for n in sorted(values)]
        if any(not isfinite(t) or not 0 <= t < 253402300800 for t in ordered):
            return {}
        return values if ordered == sorted(ordered) else {}
    except (ValueError, TypeError, OverflowError, OSError):
        return {}


def benchmark(full):
    """Rank valid projects once, using shared competition ranks (1, 1, 3)."""
    durations = {}
    for item in full or ():
        if not isinstance(item, dict):
            continue
        key = item.get("id")
        marks = _marks(item.get("milestones"))
        if not key or 1 not in marks or 1000 not in marks:
            continue
        seconds = marks[1000] - marks[1]
        if seconds > 0:
            durations.setdefault(str(key), seconds)
    if not durations:
        return {}
    ordered = sorted(durations.values())
    midpoint = median(ordered)
    ties = Counter(ordered)
    return {key: (1+bisect_left(ordered, t), len(ordered), midpoint, t, ties[t]>1)
            for key, t in durations.items()}


def _comparison(entry, marks):
    if not entry or 1 not in marks or 1000 not in marks:
        return None
    rank, total, mid, seconds, tied = entry
    if total < 2 or seconds != marks[1000]-marks[1]:
        return None
    if mid >= 3600:
        zh_time, en_time = f"{mid/3600:,.2f} 小时", f"{mid/3600:,.2f} hours"
    else:
        zh_time, en_time = f"{mid:g} 秒", f"{mid:g} seconds"
    delta = abs(mid-seconds)/mid*100
    if delta < 0.05:
        zh_diff, en_diff = "与中位数相当", "about the median"
    elif seconds < mid:
        zh_diff, en_diff = f"比中位数短 {delta:.1f}%", f"{delta:.1f}% shorter than the median"
    else:
        zh_diff, en_diff = f"比中位数长 {delta:.1f}%", f"{delta:.1f}% longer than the median"
    zh_rank = "并列第" if tied else "第"
    en_rank = "tied for" if tied else "ranked"
    return (f"按首星到千星用时从短到长，在本库 {total} 个样本中{zh_rank} {rank}。样本中位数为 {zh_time}，本项目用时{zh_diff}。仅反映本库样本，不能代表 GitHub 全站。",
            f"This project {en_rank} #{rank} of {total} by shortest time from star 1 to 1,000. "
            f"Its time was {en_diff} of {en_time}. The ranking covers this sample only and does not represent all of GitHub.")


def analyze(track, cohort=None):
    """Use one consistent sample for milestones and post counts across renamed repos."""
    result={"zh":[], "en":[]}
    def add(zh, en, pair):
        if pair:
            for lang,title,text in zip(("zh","en"),(zh,en),pair):
                result[lang].append(dict(title=title,body=text))

    source = track.get("curve") or {}
    curve = source.get("timeline",{})
    marks = _marks(curve.get("milestones"))
    key = str((track.get("latest") or {}).get("id",""))
    add("千星速度排名","Time to 1,000",_comparison((cohort or {}).get(key), marks))
    if source.get("created") and 1 in marks:
        lag = (marks[1]-_stamp(source["created"]))/86400
        if lag > 30:
            add("建仓与首星间隔","Gap before the first star",(
                f"建仓与首条可见获星记录相隔 {lag:.1f} 天。此前的公开状态与获星情况未知，千星计时从首条可见记录开始。",
                f"The first observed star came {lag:.1f} days after repository creation. Visibility and earlier activity are unknown. The clock starts at that first observation."))
    count = curve.get("records",max(marks,default=0))
    posts = source.get("posts",[])
    post = min((p for p in posts if p["source"]!="Release"),key=lambda p:p["time"],default=None)
    if 1000 not in marks:
        add("时间线覆盖","Timeline coverage",(
            f"只有 {count} 条历史获星记录，千星耗时未知。仓库当前总星无法补出早期时间线。",
            f"The sample contains {count} events. The current star total cannot recover the missing time to 1,000."))
    add("阶段增速","Milestone pace",_pace(marks))
    rise=_rise(curve,marks)
    add("单日提速","Daily acceleration",rise and rise[1])
    if post:
        add("传播证据","Launch evidence",_evidence(post,marks,posts))
    elif count:
        first_release = min(posts, key=lambda p:p["time"], default=None)
        if first_release and first_release["time"] > marks.get(1000,float("inf")):
            label = _display(first_release["time"])
            pair = (f"最早收录的版本发布于 {label} UTC，晚于千星。样本中没有可核对的外部原帖。",
                    f"The earliest indexed release is dated {label} UTC, after the 1,000th event. No external post is linked to this sample.")
        elif first_release and "before" in (first_release.get("metrics") or {}):
            earlier = first_release["metrics"]["before"]
            label = _display(first_release["time"])
            pair = (f"最早收录的版本发布于 {label} UTC，此前已记录 {earlier} 次获星。缺少外部原帖，无法判断引流渠道。",
                    f"The earliest indexed release at {label} UTC follows {earlier} recorded stars. Without a matching post, the channel remains unknown.")
        else:
            pair = ("这组记录缺少外部原帖，无法判断传播渠道。增长曲线只能定位值得调查的时段。",
                    "The sample has no linked external post. The curve can narrow the search window but cannot identify a channel.")
        add("传播证据","Launch evidence",pair)
    if count or post:
        add("可验证的下一步","A test to run",_experiment(post,marks,rise))
    return result
