# HowTheyStar

[简体中文](README.md) · English

An open-source observatory for GitHub projects. Compare early star milestones with public posts to see when growth began and which explanations the evidence supports.

[Star atlas](https://zhengqiuyang.github.io/HowTheyStar/index.html?lang=en) · [Find peers](https://zhengqiuyang.github.io/HowTheyStar/match.html?lang=en) · [Evidence](https://zhengqiuyang.github.io/HowTheyStar/evidence.html?lang=en) · [First 1,000](https://zhengqiuyang.github.io/HowTheyStar/growth.html?lang=en) · [Compare](https://zhengqiuyang.github.io/HowTheyStar/compare.html?lang=en) · [Posts](https://zhengqiuyang.github.io/HowTheyStar/posts.html?lang=en) · [Channels](https://zhengqiuyang.github.io/HowTheyStar/channels.html?lang=en) · [Weekly](https://zhengqiuyang.github.io/HowTheyStar/weekly.html?lang=en) · [Alerts](https://zhengqiuyang.github.io/HowTheyStar/alerts.html?lang=en)

Describe a project or enter an indexed repository to find peers, compare early posts and export a 30-day experiment plan. Matching runs in your browser. Only an explicit lookup requests public GitHub metadata.

Explore the atlas by repository creation, 1,000th star or early coverage. Pick a star for its story. Click the count below the map to browse the selected year’s visible projects by quarter (UTC).

Drag to orbit, then scroll or pinch to zoom. Select a star to follow its path to 1,000. Press Esc or choose “Back to sky” to return to your previous view. Position and brightness do not indicate popularity.

[![2025 star atlas](preview/atlas-en.jpg)](https://zhengqiuyang.github.io/HowTheyStar/index.html?year=2025&sky=stars&lang=en)

**790 project profiles · 743 first-1,000 cases · 567 launch posts**

## Latest digest · 2026-12-26 UTC

Read 24/24 hourly files from GH Archive. [Web edition](https://zhengqiuyang.github.io/HowTheyStar/2026-12-26.html?lang=en#today) · [Full report in Chinese](reports/2026-12-26.md) · [Data](data/2026-12-26.json)

| Project | Score | Stars observed | Total at snapshot | Overview |
|---|---:|---:|---:|---|
| [fursonek/smooth](https://github.com/fursonek/smooth) | 53.12 | 23 | 7,072 | A Windows 11 bar, home panel, Start menu and window switcher built in Rust. |
| [anomalyco/bloodshot](https://github.com/anomalyco/bloodshot) | 51.05 | 18 | 3,493 | A code-driven filmmaking tool written in Blood. |
| [yetone/alma](https://github.com/yetone/alma) | 47.69 | 12 | 6,380 | An AI agent runtime and graphical client for herdr on desktop and mobile. |
| [arezoumarita2-spec/ai-image-video-generators-no-filter](https://github.com/arezoumarita2-spec/ai-image-video-generators-no-filter) | 47.69 | 12 | 2,419 | Compare AI image and video generators by output quality, consistency and cost. |
| [pingdotgg/t3os](https://github.com/pingdotgg/t3os) | 45.37 | 9 | 1,477 | An operating system for agents in early alpha. |
| [context-dot-dev/blood-browser](https://github.com/context-dot-dev/blood-browser) | 45.37 | 9 | 2,495 | A single-file headless browser built in Blood with screenshots and automation interfaces. |
| [User-fpj/-NSFW-AI-Image-Video-Generator](https://github.com/User-fpj/-NSFW-AI-Image-Video-Generator) | 45.37 | 9 | 1,860 | A comparison of AI companion and media generation services by price, features and privacy settings. |
| [everettjf/PocketNT](https://github.com/everettjf/PocketNT) | 43.77 | 8 | 831 | A user-mode NT kernel for running Windows ARM64 applications on Android. |
| [rysana-os/ftlc](https://github.com/rysana-os/ftlc) | 42.22 | 6 | 1,180 | A compiler for C and C++. |
| [brocketdesign/cat-cursor](https://github.com/brocketdesign/cat-cursor) | 42.04 | 6 | 952 | Replace the Mac pointer with a customizable animated cat, fox or rabbit. |

## Reading the numbers

Daily counts use public WatchEvents in UTC. Repository star totals are snapshots. Unstars, renames and missing archives can affect the record. Time to 1,000 starts with the first visible event. Growth after a post does not establish attribution.

[Methods and setup in Chinese](GUIDE.md) · [RSS](https://zhengqiuyang.github.io/HowTheyStar/alerts.xml)

## [Open growth experiment](https://zhengqiuyang.github.io/HowTheyStar/experiment.html?lang=en)

We track HowTheyStar itself. The first observation on 2026-12-27 recorded 0 stars. At 2026-12-27T17:09:20Z the repository had 0 stars and 0 forks.

[Protocol](EXPERIMENT.md) · [Snapshots and builds](data/experiment.json)

## Preview locally

Run these commands at the repository root with Python 3.12, then open the [local site](http://localhost:8000/?lang=en).

```sh
python build.py
python -m http.server 8000 --bind 127.0.0.1 --directory _site
```
