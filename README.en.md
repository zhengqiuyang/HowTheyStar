# HowTheyStar

[简体中文](README.md) · English

An open-source observatory for GitHub projects. Compare early star milestones with public posts to see when growth began and which explanations the evidence supports.

[Star atlas](https://zhengqiuyang.github.io/HowTheyStar/index.html?lang=en) · [Find peers](https://zhengqiuyang.github.io/HowTheyStar/match.html?lang=en) · [Evidence](https://zhengqiuyang.github.io/HowTheyStar/evidence.html?lang=en) · [First 1,000](https://zhengqiuyang.github.io/HowTheyStar/growth.html?lang=en) · [Compare](https://zhengqiuyang.github.io/HowTheyStar/compare.html?lang=en) · [Posts](https://zhengqiuyang.github.io/HowTheyStar/posts.html?lang=en) · [Channels](https://zhengqiuyang.github.io/HowTheyStar/channels.html?lang=en) · [Weekly](https://zhengqiuyang.github.io/HowTheyStar/weekly.html?lang=en) · [Alerts](https://zhengqiuyang.github.io/HowTheyStar/alerts.html?lang=en)

Describe a project or enter an indexed repository to find peers, compare early posts and export a 30-day experiment plan. Matching runs in your browser. Only an explicit lookup requests public GitHub metadata.

Explore the atlas by repository creation, 1,000th star or early coverage. Pick a star for its story. Click the count below the map to browse the selected year’s visible projects by quarter (UTC).

Drag to orbit, then scroll or pinch to zoom. Select a star to follow its path to 1,000. Press Esc or choose “Back to sky” to return to your previous view. Position and brightness do not indicate popularity.

[![2025 star atlas](preview/atlas-en.jpg)](https://zhengqiuyang.github.io/HowTheyStar/index.html?year=2025&sky=stars&lang=en)

**798 project profiles · 746 first-1,000 cases · 568 launch posts**

## Latest digest · 2026-12-28 UTC

Read 24/24 hourly files from GH Archive. [Web edition](https://zhengqiuyang.github.io/HowTheyStar/2026-12-28.html?lang=en#today) · [Full report in Chinese](reports/2026-12-28.md) · [Data](data/2026-12-28.json)

| Project | Score | Stars observed | Total at snapshot | Overview |
|---|---:|---:|---:|---|
| [anomalyco/bloodshot](https://github.com/anomalyco/bloodshot) | 57.02 | 13 | 6,352 | A code-driven filmmaking tool written in Blood. |
| [21ar/open-ui](https://github.com/21ar/open-ui) | 47.52 | 5 | 6,215 | A collection of real-world UI interactions, motion patterns and design guides for designers and developers. |
| [LiteLoaderCC/LiteloaderCC](https://github.com/LiteLoaderCC/LiteloaderCC) | 46.21 | 10 | 2,823 | 轻量简洁的Claude Code桌面端插件框架，内置反检测插件。Fuck Claude! (╬▔皿▔)╯ |
| [zhinea/tinydroid](https://github.com/zhinea/tinydroid) | 43.40 | 7 | 1,142 | An entire Android emulator in 50 MB of RAM. Runs Android 11 apps in one process, without a virtual machine, on Windows, Linux and in the browser. |
| [fursonek/smooth](https://github.com/fursonek/smooth) | 43.26 | 6 | 11,284 | A Windows 11 bar, home panel, Start menu and window switcher built in Rust. |
| [context-dot-dev/blood-browser](https://github.com/context-dot-dev/blood-browser) | 43.07 | 5 | 4,540 | A single-file headless browser built in Blood with screenshots and automation interfaces. |
| [AgentlyLabs/OpenFactory](https://github.com/AgentlyLabs/OpenFactory) | 40.84 | 5 | 997 | The open standard for AI factories, running on the AI plans you already pay for. Connect Claude Code, Codex, Grok and more in one terminal: one AI builds, another reviews, and you make the decisions. |
| [yetone/alma](https://github.com/yetone/alma) | 40.76 | 4 | 7,908 | An AI agent runtime and graphical client for herdr on desktop and mobile. |
| [sherwinvishesh/bungee](https://github.com/sherwinvishesh/bungee) | 39.55 | 5 | 698 | The open-source desktop agent you can rewind. Say the job, watch it done in your apps, snap it back. |
| [canaone-ca/canada-one](https://github.com/canaone-ca/canada-one) | 39.24 | 4 | 1,958 | Explore nine mini apps for life in Canada, with English and Russian guides to transit, weather and local services. |

## Reading the numbers

Daily counts use public WatchEvents in UTC. Repository star totals are snapshots. Unstars, renames and missing archives can affect the record. Time to 1,000 starts with the first visible event. Growth after a post does not establish attribution.

[Methods and setup in Chinese](GUIDE.md) · [RSS](https://zhengqiuyang.github.io/HowTheyStar/alerts.xml)

## [Open growth experiment](https://zhengqiuyang.github.io/HowTheyStar/experiment.html?lang=en)

We track HowTheyStar itself. The first observation on 2026-12-27 recorded 0 stars. At 2026-12-29T09:45:45Z the repository had 0 stars and 0 forks.

[Protocol](EXPERIMENT.md) · [Snapshots and builds](data/experiment.json)

## Preview locally

Run these commands at the repository root with Python 3.12, then open the [local site](http://localhost:8000/?lang=en).

```sh
python build.py
python -m http.server 8000 --bind 127.0.0.1 --directory _site
```
