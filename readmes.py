"""Build Chinese and English repository landing pages from the latest UTC digest."""
from pathlib import Path
import re

from build import collect
from howtheystar import clean, load, write

SITE = "https://zhengqiuyang.github.io/HowTheyStar/"


def render(doc, stats, locales, experiment, language):
    def tr(zh, en):
        return zh if language == "zh" else en

    def link(path, zh, en, fragment=""):
        return f"[{tr(zh, en)}]({SITE}{path}?lang={language}{fragment})"

    day = doc["date"]
    counts = [f"{n:,} {tr(*label)}" for n, label in zip(stats, (
        ("个项目档案", "project profiles"),
        ("个千星案例", "first-1,000 cases"),
        ("条传播文案", "launch posts"),
    ))]
    nav = [link(*entry) for entry in (
        ("index.html", "开源星图", "Star atlas"),
        ("match.html", "找相似项目", "Find peers"),
        ("evidence.html", "传播证据", "Evidence"),
        ("growth.html", "千星复盘", "First 1,000"),
        ("compare.html", "曲线对比", "Compare"),
        ("posts.html", "文案库", "Posts"),
        ("channels.html", "渠道统计", "Channels"),
        ("weekly.html", "周榜", "Weekly"),
        ("alerts.html", "潜力预警", "Alerts"),
    )]
    hours = 24 - len(doc["missing"])
    lines = [
        "# HowTheyStar",
        tr("简体中文 · [English](README.en.md)", "[简体中文](README.md) · English"),
        tr("一个开源的 GitHub 增长观察站。对照项目早期获星记录与公开发布帖，看看增长从什么时候开始，哪些解释有证据支持。",
           "An open-source observatory for GitHub projects. Compare early star milestones with public posts to see when growth began and which explanations the evidence supports."),
        " · ".join(nav),
        tr("输入项目用途或已收录的仓库地址，比较相似项目、早期帖子和获星节奏，导出 30 天试验计划。匹配在浏览器内完成，只有主动读取新仓库时才会请求 GitHub 的公开资料。",
           "Describe a project or enter an indexed repository to find peers, compare early posts and export a 30-day experiment plan. Matching runs in your browser. Only an explicit lookup requests public GitHub metadata."),
        tr("按建仓、千星或早期传播时间浏览星图。点星读复盘，点底部项目数查看所选年份已显示的项目，清单按 UTC 季度分组。",
           "Explore the atlas by repository creation, 1,000th star or early coverage. Pick a star for its story. Click the count below the map to browse the selected year’s visible projects by quarter (UTC)."),
        tr("拖动旋转星图，用滚轮或双指缩放。点击项目星，跟随镜头查看从首星到千星的增长轨迹。按 Esc 或点击「返回星图」回到刚才的视角。星位和明暗与热度无关。",
           "Drag to orbit, then scroll or pinch to zoom. Select a star to follow its path to 1,000. Press Esc or choose “Back to sky” to return to your previous view. Position and brightness do not indicate popularity."),
        f"[![{tr('2025 千星星图', '2025 star atlas')}](preview/atlas-{language}.jpg)]"
        f"({SITE}index.html?year=2025&sky=stars&lang={language})",
        "**" + " · ".join(counts) + "**",
        "## " + tr("最新日报", "Latest digest") + f" · {day} UTC",
        tr(f"已读取 GH Archive 的 {hours}/24 个小时文件。", f"Read {hours}/24 hourly files from GH Archive.") +
        " " + link(day + ".html", "在线阅读", "Web edition", "#today") +
        f" · [{tr('完整日报', 'Full report in Chinese')}](reports/{day}.md)" +
        f" · [{tr('原始数据', 'Data')}](data/{day}.json)",
    ]
    rows = [tr("| 项目 | 评分 | 观察获星 | 总星快照 | 简介 |",
               "| Project | Score | Stars observed | Total at snapshot | Overview |"),
            "|---|---:|---:|---:|---|"]
    for row in doc["projects"]:
        key = str(row["id"])
        if not key.isdigit() or not re.fullmatch(r"[\w.-]+/[\w.-]+", row["name"], re.ASCII):
            raise ValueError("Invalid project identity")
        name = clean(row["name"])
        summary = (locales.get(key) or {}).get(language)
        if not summary:
            summary = tr(row.get("summary"), row.get("description")) or row.get("description") or "—"
        rows.append(f"| [{name}](https://github.com/{row['name']}) | {row['score']:.2f} | "
                    f"{row['events']:,} | {row['stars']:,} | {clean(summary)} |")
    lines.extend([
        "\n".join(rows),
        "## " + tr("如何读这些数据", "Reading the numbers"),
        tr("按 UTC 日期统计公开 WatchEvent。总星取自采集时的仓库快照，取消 Star、改名或归档缺口可能影响历史记录。千星用时从首条可见记录算至第 1,000 条，发帖后同期增长不能证明引流效果。",
           "Daily counts use public WatchEvents in UTC. Repository star totals are snapshots. Unstars, renames and missing archives can affect the record. Time to 1,000 starts with the first visible event. Growth after a post does not establish attribution."),
        f"[{tr('数据口径与运行指南', 'Methods and setup in Chinese')}](GUIDE.md) · [RSS]({SITE}alerts.xml)",
        "## " + link("experiment.html", "公开增长实验", "Open growth experiment"),
    ])
    snapshots = experiment.get("snapshots", [])
    if snapshots:
        first, latest = snapshots[0], snapshots[-1]
        lines.append(tr(
            f"我们也追踪 HowTheyStar 自身。{first['date']} 的首次观测为 {first['stars']:,} Star。"
            f"截至 {latest['observed_at']}，共有 {latest['stars']:,} Star 和 {latest['forks']:,} Fork。",
            f"We track HowTheyStar itself. The first observation on {first['date']} recorded {first['stars']:,} stars. "
            f"At {latest['observed_at']} the repository had {latest['stars']:,} stars and {latest['forks']:,} forks."))
    lines.extend([
        f"[{tr('实验方法', 'Protocol')}](EXPERIMENT.md) · [{tr('快照与发布记录', 'Snapshots and builds')}](data/experiment.json)",
        "## " + tr("本地预览", "Preview locally"),
        tr("在仓库根目录使用 Python 3.12 构建已有数据，再打开 [本地网站](http://localhost:8000/)。",
           "Run these commands at the repository root with Python 3.12, then open the [local site](http://localhost:8000/?lang=en)."),
        "```sh\npython build.py\npython -m http.server 8000 --bind 127.0.0.1 --directory _site\n```",
    ])
    return "\n\n".join(lines) + "\n"


def generate(root=Path(".")):
    data = root/"data"
    docs = [load(p, {}) for p in sorted(data.glob("????-??-??.json"))]
    latest = max(docs, key=lambda doc: doc["date"])
    projects, _, posts, reviews = collect(docs, load(data/"cases.json", []))
    counts = len(projects), sum("1000" in r["milestones"] for r in reviews), len(posts)
    locales = load(data/"locales.json", {})
    experiment = load(data/"experiment.json", {})
    for lang, name in (("zh", "README.md"), ("en", "README.en.md")):
        write(root/name, render(latest, counts, locales, experiment, lang))
    print("READMEs", latest["date"], counts)


if __name__ == "__main__":
    generate()
