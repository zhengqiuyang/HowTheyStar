# HowTheyStar

[简体中文](README.md) · English

An open-source observatory for GitHub projects. Compare early star milestones with public posts to see when growth began and which explanations the evidence supports.

[Star atlas](https://zhengqiuyang.github.io/HowTheyStar/index.html?lang=en) · [Find peers](https://zhengqiuyang.github.io/HowTheyStar/match.html?lang=en) · [Evidence](https://zhengqiuyang.github.io/HowTheyStar/evidence.html?lang=en) · [First 1,000](https://zhengqiuyang.github.io/HowTheyStar/growth.html?lang=en) · [Compare](https://zhengqiuyang.github.io/HowTheyStar/compare.html?lang=en) · [Posts](https://zhengqiuyang.github.io/HowTheyStar/posts.html?lang=en) · [Channels](https://zhengqiuyang.github.io/HowTheyStar/channels.html?lang=en) · [Weekly](https://zhengqiuyang.github.io/HowTheyStar/weekly.html?lang=en) · [Alerts](https://zhengqiuyang.github.io/HowTheyStar/alerts.html?lang=en)

Describe a project or enter an indexed repository to find peers, compare early posts and export a 30-day experiment plan. Matching runs in your browser. Only an explicit lookup requests public GitHub metadata.

Explore the atlas by repository creation, 1,000th star or early coverage. Pick a star for its story. Click the count below the map to browse the selected year’s visible projects by quarter (UTC).

Drag to orbit, then scroll or pinch to zoom. Select a star to follow its path to 1,000. Press Esc or choose “Back to sky” to return to your previous view. Position and brightness do not indicate popularity.

[![2025 star atlas](preview/atlas-en.jpg)](https://zhengqiuyang.github.io/HowTheyStar/index.html?year=2025&sky=stars&lang=en)

**814 project profiles · 753 first-1,000 cases · 576 launch posts**

## Latest digest · 2026-12-31 UTC

Read 24/24 hourly files from GH Archive. [Web edition](https://zhengqiuyang.github.io/HowTheyStar/2026-12-31.html?lang=en#today) · [Full report in Chinese](reports/2026-12-31.md) · [Data](data/2026-12-31.json)

| Project | Score | Stars observed | Total at snapshot | Overview |
|---|---:|---:|---:|---|
| [DeadInternetStudios/wet-pixels](https://github.com/DeadInternetStudios/wet-pixels) | 52.35 | 21 | 4,448 | Pixel art, solved. With dynamic lighting. An AI agent skill and Python toolkit for any game engine, with real-time 3D lighting and weather in Godot. |
| [fursonek/smooth](https://github.com/fursonek/smooth) | 51.69 | 12 | 14,472 | A Windows 11 bar, home panel, Start menu and window switcher built in Rust. |
| [farrashaykar/not-just-x](https://github.com/farrashaykar/not-just-x) | 50.85 | 5 | 1,185 | Anti-slop and humanizer skill for every medium: English and Indonesian, with beta Mandarin, Japanese, Korean and French. Detects machine-made habits, keeps facts and voice. No frontier model required. |
| [everettjf/PocketNT](https://github.com/everettjf/PocketNT) | 50.40 | 7 | 4,728 | A user-mode NT kernel for running Windows ARM64 applications on Android. |
| [anomalyco/bloodshot](https://github.com/anomalyco/bloodshot) | 49.61 | 9 | 8,655 | A code-driven filmmaking tool written in Blood. |
| [indahcajames65/wan-video-cost-comparison](https://github.com/indahcajames65/wan-video-cost-comparison) | 47.82 | 13 | 863 | Explore AI video tools and reviews at https://aicompanionexplorer.com . Compare Wan 2.2 text-to-video and image-to-video runs by cost per usable second. |
| [zhinea/tinydroid](https://github.com/zhinea/tinydroid) | 47.40 | 7 | 4,731 | An entire Android emulator in 50 MB of RAM. Runs Android 11 apps in one process, without a virtual machine, on Windows, Linux and in the browser. |
| [colombo-77/Trapman](https://github.com/colombo-77/Trapman) | 46.98 | 11 | 1,613 | Endless honeypot maze for AI attack agents |
| [mino-minomushi/NatuPy](https://github.com/mino-minomushi/NatuPy) | 43.40 | 7 | 1,949 | Study natural breast motion with physics in Python. |
| [Angelydapeely56/Mystify](https://github.com/Angelydapeely56/Mystify) | 42.79 | 3 | 876 | Mystify is an independent Spotify desktop client for Windows, built in Rust. Customize the sidebar, create themes, follow synced lyrics, and manage your queue with undo. |

## Reading the numbers

Daily counts use public WatchEvents in UTC. Repository star totals are snapshots. Unstars, renames and missing archives can affect the record. Time to 1,000 starts with the first visible event. Growth after a post does not establish attribution.

[Methods and setup in Chinese](GUIDE.md) · [RSS](https://zhengqiuyang.github.io/HowTheyStar/alerts.xml)

## [Open growth experiment](https://zhengqiuyang.github.io/HowTheyStar/experiment.html?lang=en)

We track HowTheyStar itself. The first observation on 2026-12-27 recorded 0 stars. At 2027-01-01T09:56:40Z the repository had 0 stars and 0 forks.

[Protocol](EXPERIMENT.md) · [Snapshots and builds](data/experiment.json)

## Preview locally

Run these commands at the repository root with Python 3.12, then open the [local site](http://localhost:8000/?lang=en).

```sh
python build.py
python -m http.server 8000 --bind 127.0.0.1 --directory _site
```
