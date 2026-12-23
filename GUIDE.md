# HowTheyStar · 开发与运行

每天追踪公开仓库的获星事件，把项目介绍、原帖、发布记录和增长拐点放在同一份日报中。Python 3.12 标准库即可运行，无需数据库服务、付费搜索服务或第三方包。

## 本地

在仓库根目录运行以下命令。首次运行会下载一天的 24 个压缩归档，流式处理后只在 .cache 中缓存按仓库聚合的小时计数。

~~~powershell
python -m unittest -v
python howtheystar.py --repair
python howtheystar.py --date 2026-12-22 --limit 10 --deep 3
~~~

默认统计昨天的 UTC 自然日。指定日期重跑会重新获取当前仓库元数据与搜索结果，不能还原当年的总 Star 或完整历史榜单。回填较早日期不会覆盖最新 README。每天生成 reports/YYYY-MM-DD.md 和 data/YYYY-MM-DD.json。data/state.json 存最近 31 个日期的候选观察历史和摘要缓存。已完成的小时不会重复累计。

## GitHub Actions

将含 .github/workflows/daily.yml 的仓库推送到 GitHub 默认分支后，在 Actions → HowTheyStar → Run workflow 可以立即试跑。定时为 UTC 02:17，北京时间 10:17。需允许 Actions 运行并向默认分支写入，保护规则禁止直接推送时发布步骤会失败。使用内置 GITHUB_TOKEN，无需配置个人令牌。按账号及仓库类型检查 Actions 额度，定时运行可能延迟。

默认关闭模型调用，保留项目原文。若账号已允许使用 GitHub Models 并接受相应配额，在仓库 Settings → Secrets and variables → Actions → Variables 设置 ENABLE_AI=true。可设 MODEL 指定可用模型，默认 openai/gpt-4o-mini。该选项向 GitHub Models 发送公开简介及 README 前 5000 字符。失败回退到摘要模板。无自动付费切换。手动精选的中文样例仅用于初始日报，重跑后以实际输出为准。

本地可设置 GH_TOKEN 提高 API 可用性，使用 --ai 启用相同功能。不要将凭证写入仓库。模型只撰写介绍，增长分析采用明确规则。

## 数据口径

- [GH Archive](https://www.gharchive.org/) 按小时下载。以事件 ID 在小时内去重，按仓库 ID 合并名称。归档中的时间与文件小时不一致的事件会被过滤。24/24 仅表示文件可读取，归档可能漏记。观察数非净增，不外推全站。
- 候选为观察次数前 25 名与 [GitHub Search](https://docs.github.com/en/rest/search/search) 最近 8 个 UTC 日期新建、至少 10 星的前 100 个项目并集。过滤 Fork、归档仓库。公开仓库可能没有明确开源许可，NOASSERTION 表示未能识别，使用前核对原始许可。
- 分数最高 100。当天观察量按 log(1+n)/log(501) 计最多 55 分，新仓搜索命中项按总星 log(1+n)/log(1001) 计最多 25 分。过去 7 天至少有 3 次完整候选观察时，按当日相对中位数的加速程度计最多 20 分。冷启动与缺失样本不得分。
- [ClickHouse](https://play.clickhouse.com/) 以当前路径取最早可见的 1000 条 WatchEvent，排除仓库创建前记录。改名会漏记，历史上相同路径也可能误配。缺失时尝试 [GitHub Stargazers](https://docs.github.com/en/rest/activity/starring)，匿名最多 200 条，有令牌最多 1000 条。选较长的一组并注明来源，不相加。时间线并非首次净星达标证明。
- [HN 搜索](https://hn.algolia.com/api) 按最多 3 个已知路径各取最近 100 个候选，核对目标仓库路径，保留其中最早 5 条。GitHub Releases 取最近 100 条中的最早 3 条。无法确认作者身份，尚未接入 X、Reddit、全网搜索。按发帖时刻计算 6/24/72 小时增量，超过最后记录的窗口留空。即使完整窗口也可能漏记。
- 首个单日记录 ≥30 且达到过去 7 日中位数 5 倍的日期作为异常线索。此前 72 小时和当日的帖文仅供核查。未观测日按零计算会影响判断。项目简介关键词用于提出可能的用户动机。增量不等于渠道转化。
- 每小时失败后立即重试一次。--repair 补查前 2 至 7 天已有报告的缺失小时，保留原榜单与分数。整天工作流没有执行时需手动补跑指定日期。查看 data 中的 missing、unavailable、basis、snapshot 和 posts 字段排查缺口。原始帖子与代码版权归原作者。
