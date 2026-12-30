# HowTheyStar

[简体中文](README.md) · English

An open-source observatory for GitHub projects. Compare early star milestones with public posts to see when growth began and which explanations the evidence supports.

[Star atlas](https://zhengqiuyang.github.io/HowTheyStar/index.html?lang=en) · [Find peers](https://zhengqiuyang.github.io/HowTheyStar/match.html?lang=en) · [Evidence](https://zhengqiuyang.github.io/HowTheyStar/evidence.html?lang=en) · [First 1,000](https://zhengqiuyang.github.io/HowTheyStar/growth.html?lang=en) · [Compare](https://zhengqiuyang.github.io/HowTheyStar/compare.html?lang=en) · [Posts](https://zhengqiuyang.github.io/HowTheyStar/posts.html?lang=en) · [Channels](https://zhengqiuyang.github.io/HowTheyStar/channels.html?lang=en) · [Weekly](https://zhengqiuyang.github.io/HowTheyStar/weekly.html?lang=en) · [Alerts](https://zhengqiuyang.github.io/HowTheyStar/alerts.html?lang=en)

Describe a project or enter an indexed repository to find peers, compare early posts and export a 30-day experiment plan. Matching runs in your browser. Only an explicit lookup requests public GitHub metadata.

Explore the atlas by repository creation, 1,000th star or early coverage. Pick a star for its story. Click the count below the map to browse the selected year’s visible projects by quarter (UTC).

Drag to orbit, then scroll or pinch to zoom. Select a star to follow its path to 1,000. Press Esc or choose “Back to sky” to return to your previous view. Position and brightness do not indicate popularity.

[![2025 star atlas](preview/atlas-en.jpg)](https://zhengqiuyang.github.io/HowTheyStar/index.html?year=2025&sky=stars&lang=en)

**805 project profiles · 749 first-1,000 cases · 575 launch posts**

## Latest digest · 2026-12-29 UTC

Read 24/24 hourly files from GH Archive. [Web edition](https://zhengqiuyang.github.io/HowTheyStar/2026-12-29.html?lang=en#today) · [Full report in Chinese](reports/2026-12-29.md) · [Data](data/2026-12-29.json)

| Project | Score | Stars observed | Total at snapshot | Overview |
|---|---:|---:|---:|---|
| [fursonek/smooth](https://github.com/fursonek/smooth) | 52.35 | 14 | 12,588 | A Windows 11 bar, home panel, Start menu and window switcher built in Rust. |
| [anomalyco/bloodshot](https://github.com/anomalyco/bloodshot) | 50.43 | 10 | 7,209 | A code-driven filmmaking tool written in Blood. |
| [constantterm/gln](https://github.com/constantterm/gln) | 47.69 | 12 | 1,895 | — |
| [context-dot-dev/blood-browser](https://github.com/context-dot-dev/blood-browser) | 47.40 | 7 | 5,163 | A single-file headless browser built in Blood with screenshots and automation interfaces. |
| [WindySha/WinDroid](https://github.com/WindySha/WinDroid) | 46.79 | 12 | 778 | Run unmodified Windows 10 Mobile (ARM64) natively on Android, inside an ordinary app. No root, no virtual machine. |
| [zhinea/tinydroid](https://github.com/zhinea/tinydroid) | 46.21 | 10 | 2,933 | An entire Android emulator in 50 MB of RAM. Runs Android 11 apps in one process, without a virtual machine, on Windows, Linux and in the browser. |
| [andrew-babo/gflow4ai](https://github.com/andrew-babo/gflow4ai) | 46.21 | 10 | 2,118 | GFlow for AI Agents — a free, open-source Windows studio that lets Claude, ChatGPT, Cursor or any MCP/REST agent create images and videos with your own Google Flow accounts. |
| [Hyori14/Test](https://github.com/Hyori14/Test) | 45.04 | 10 | 722 | Hyori14/Test is a test case used to verify system functionality. |
| [kklemon/gpucc](https://github.com/kklemon/gpucc) | 44.60 | 9 | 807 | An experimental fully GPU-based C compiler |
| [facebookresearch/stem-fission](https://github.com/facebookresearch/stem-fission) | 40.49 | 6 | 620 | Stem Fission is a state of the art audio source separation model. It takes a song as input, and splits it into vocals, bass, drums, and other instruments. |

## Reading the numbers

Daily counts use public WatchEvents in UTC. Repository star totals are snapshots. Unstars, renames and missing archives can affect the record. Time to 1,000 starts with the first visible event. Growth after a post does not establish attribution.

[Methods and setup in Chinese](GUIDE.md) · [RSS](https://zhengqiuyang.github.io/HowTheyStar/alerts.xml)

## [Open growth experiment](https://zhengqiuyang.github.io/HowTheyStar/experiment.html?lang=en)

We track HowTheyStar itself. The first observation on 2026-12-27 recorded 0 stars. At 2026-12-30T09:32:53Z the repository had 0 stars and 0 forks.

[Protocol](EXPERIMENT.md) · [Snapshots and builds](data/experiment.json)

## Preview locally

Run these commands at the repository root with Python 3.12, then open the [local site](http://localhost:8000/?lang=en).

```sh
python build.py
python -m http.server 8000 --bind 127.0.0.1 --directory _site
```
