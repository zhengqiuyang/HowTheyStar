# HowTheyStar

[简体中文](README.md) · English

An open-source observatory for GitHub projects. Compare early star milestones with public posts to see when growth began and which explanations the evidence supports.

[Star atlas](https://zhengqiuyang.github.io/HowTheyStar/index.html?lang=en) · [Find peers](https://zhengqiuyang.github.io/HowTheyStar/match.html?lang=en) · [Evidence](https://zhengqiuyang.github.io/HowTheyStar/evidence.html?lang=en) · [First 1,000](https://zhengqiuyang.github.io/HowTheyStar/growth.html?lang=en) · [Compare](https://zhengqiuyang.github.io/HowTheyStar/compare.html?lang=en) · [Posts](https://zhengqiuyang.github.io/HowTheyStar/posts.html?lang=en) · [Channels](https://zhengqiuyang.github.io/HowTheyStar/channels.html?lang=en) · [Weekly](https://zhengqiuyang.github.io/HowTheyStar/weekly.html?lang=en) · [Alerts](https://zhengqiuyang.github.io/HowTheyStar/alerts.html?lang=en)

Describe a project or enter an indexed repository to find peers, compare early posts and export a 30-day experiment plan. Matching runs in your browser. Only an explicit lookup requests public GitHub metadata.

Explore the atlas by repository creation, 1,000th star or early coverage. Pick a star for its story. Click the count below the map to browse the selected year’s visible projects by quarter (UTC).

Drag to orbit, then scroll or pinch to zoom. Select a star to follow its path to 1,000. Press Esc or choose “Back to sky” to return to your previous view. Position and brightness do not indicate popularity.

[![2025 star atlas](preview/atlas-en.jpg)](https://zhengqiuyang.github.io/HowTheyStar/index.html?year=2025&sky=stars&lang=en)

**818 project profiles · 754 first-1,000 cases · 577 launch posts**

## Latest digest · 2027-01-01 UTC

Read 24/24 hourly files from GH Archive. [Web edition](https://zhengqiuyang.github.io/HowTheyStar/2027-01-01.html?lang=en#today) · [Full report in Chinese](reports/2027-01-01.md) · [Data](data/2027-01-01.json)

| Project | Score | Stars observed | Total at snapshot | Overview |
|---|---:|---:|---:|---|
| [everettjf/PocketNT](https://github.com/everettjf/PocketNT) | 59.14 | 14 | 5,578 | A user-mode NT kernel for running Windows ARM64 applications on Android. |
| [NarYuki/Droidmony](https://github.com/NarYuki/Droidmony) | 52.73 | 7 | 3,735 | HarmonyOS as an ordinary app on arm64 Android phones: no VM, no root |
| [iagoesteevezz/toysRust](https://github.com/iagoesteevezz/toysRust) | 50.07 | 16 | 1,401 | A lightweight, drop-in replacement for Microsoft PowerToys, written in Rust: 42 Windows utilities in one tiny process. |
| [anomalyco/bleed](https://github.com/anomalyco/bleed) | 50.07 | 16 | 2,335 | A design tool in your browser. Layout, photo editing, live shaders, and code on one canvas, for people and agents. Free, no account. |
| [DeadInternetStudios/wet-pixels](https://github.com/DeadInternetStudios/wet-pixels) | 49.53 | 15 | 5,664 | Pixel art, solved. With dynamic lighting. An AI agent skill and Python toolkit for any game engine, with real-time 3D lighting and weather in Godot. |
| [anomalyco/bloodshot](https://github.com/anomalyco/bloodshot) | 49.37 | 9 | 9,335 | A code-driven filmmaking tool written in Blood. |
| [mino-minomushi/NatuPy](https://github.com/mino-minomushi/NatuPy) | 47.69 | 12 | 2,796 | Study natural breast motion with physics in Python. |
| [achimala/superdream](https://github.com/achimala/superdream) | 46.21 | 10 | 1,028 | An iOS emulator that gives classic games modern graphics. |
| [destacalestari56/wan-motion-review](https://github.com/destacalestari56/wan-motion-review) | 46.14 | 10 | 979 | Best Free AI Image And Realistic Video Generation Tools: https://pornsamurai.com/ |
| [colombo-77/Trapman](https://github.com/colombo-77/Trapman) | 45.37 | 9 | 2,758 | Endless honeypot maze for AI attack agents |

## Reading the numbers

Daily counts use public WatchEvents in UTC. Repository star totals are snapshots. Unstars, renames and missing archives can affect the record. Time to 1,000 starts with the first visible event. Growth after a post does not establish attribution.

[Methods and setup in Chinese](GUIDE.md) · [RSS](https://zhengqiuyang.github.io/HowTheyStar/alerts.xml)

## [Open growth experiment](https://zhengqiuyang.github.io/HowTheyStar/experiment.html?lang=en)

We track HowTheyStar itself. The first observation on 2026-12-27 recorded 0 stars. At 2027-01-02T09:20:55Z the repository had 0 stars and 0 forks.

[Protocol](EXPERIMENT.md) · [Snapshots and builds](data/experiment.json)

## Preview locally

Run these commands at the repository root with Python 3.12, then open the [local site](http://localhost:8000/?lang=en).

```sh
python build.py
python -m http.server 8000 --bind 127.0.0.1 --directory _site
```
