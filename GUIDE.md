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

## V0.5 中文推理与传播追踪

GitHub Models 已退役。定时和手动任务默认在 GitHub 托管的 Ubuntu runner 下载固定版本 llama.cpp 与 Qwen3-4B Q4_K_M，校验 SHA-256 后只监听 127.0.0.1:8091。无需在线推理密钥。模型约 2.5 GB，缓存命中可以跳过下载。模型下载或推理失败时自动退回项目原文与规则分析。运行时间和缓存占用 Actions 配额。仓库变量 ENABLE_AI=false 可关闭。使用本地 --ai 时需自行在该端口启动兼容的模型服务。

项目简介、README 节选与增长特征用于推理。模型解释产品可能吸引用户的原因，存在误判风险。时间和宣传链接由程序产生。历史日报不追溯改写。前端按数据是否包含模型结果显示标识。

深度研究默认包含 HN、GitHub Release、Bluesky 公开搜索和项目 README、议题里的 X/Twitter 与 Reddit 引用。后两者默认只发现候选 URL，不判断其为首发，不参与增量计算。Bluesky 最多检索 50 条。公开搜索可能限流或不可用。API 命中必须指向同一仓库，按时间升序保留有限样本，最早记录不保证是作者首发。

可选接入均使用仓库 Secrets，不要写入源码或日志。

- 经 Reddit 批准后可设置 REDDIT_ACCESS_TOKEN 调用 OAuth 搜索，最多取 100 条近期帖子。短期令牌需续期，否则显示请求失败。
- X 近期搜索最多 50 条，可能收费。仅在同时设置 X_BEARER_TOKEN 和变量 ALLOW_X_API=true 时运行。默认不调用。
- 本地检查 python -m unittest，构建 python build.py。推送 main 只构建并发布已有数据。手动或定时调度还会采集和推理。

## 数据口径

- [GH Archive](https://www.gharchive.org/) 按小时下载。以事件 ID 在小时内去重，按仓库 ID 合并名称。归档中的时间与文件小时不一致的事件会被过滤。24/24 仅表示文件可读取，归档可能漏记。观察数非净增，不外推全站。
- 候选为观察次数前 25 名与 [GitHub Search](https://docs.github.com/en/rest/search/search) 最近 8 个 UTC 日期新建、至少 10 星的前 100 个项目并集。过滤 Fork、归档仓库。公开仓库可能没有明确开源许可，NOASSERTION 表示未能识别，使用前核对原始许可。
- 分数最高 100。当天观察量按 log(1+n)/log(501) 计最多 55 分，新仓搜索命中项按总星 log(1+n)/log(1001) 计最多 25 分。过去 7 天至少有 3 次完整候选观察时，按当日相对中位数的加速程度计最多 20 分。冷启动与缺失样本不得分。
- [ClickHouse](https://play.clickhouse.com/) 以当前路径取最早可见的 1000 条 WatchEvent，排除仓库创建前记录。改名会漏记，历史上相同路径也可能误配。缺失时尝试 [GitHub Stargazers](https://docs.github.com/en/rest/activity/starring)，匿名最多 200 条，有令牌最多 1000 条。选较长的一组并注明来源，不相加。时间线并非首次净星达标证明。
- [HN 搜索](https://hn.algolia.com/api) 按最多 3 个已知路径各取最近 100 个候选，核对目标仓库路径，保留其中最早 5 条。GitHub Releases 取最近 100 条中的最早 3 条。无法确认作者身份，未覆盖全网搜索。按发帖时刻计算 6/24/72 小时增量，超过最后记录的窗口留空。即使完整窗口也可能漏记。
- 首个单日记录 ≥30 且达到过去 7 日中位数 5 倍的日期作为异常线索。此前 72 小时和当日的帖文仅供核查。未观测日按零计算会影响判断。项目简介关键词用于提出可能的用户动机。增量不等于渠道转化。
- 每小时失败后立即重试一次。--repair 补查前 2 至 7 天已有报告的缺失小时，保留原榜单与分数。整天工作流没有执行时需手动补跑指定日期。查看 data 中的 missing、unavailable、basis、snapshot 和 posts 字段排查缺口。原始帖子与代码版权归原作者。

## V0.5 研究档案

- 运行 python build.py 生成独立的 project-仓库ID.html、weekly.html、growth.html 和 posts.html。按仓库 ID 关联日报，保留最长的历史样本和最新的分析。日报记录不变，进入项目档案后看到的是跨期汇总。
- 周榜按 UTC 周一分组，只合计项目入选日报当天的 WatchEvent。上榜天数、已覆盖日期和数据不完整的天数分别显示。周榜无法用于估计全站净增。
- 千星复盘从第一条记录计时，里程碑连线不代表连续采样。补充历史案例见 data/cases.json，来自此前按历史仓库路径查询的 ClickHouse github_events，按时间升序取前千条 WatchEvent，再按 UTC 聚合。来源可能缺失或存在重复获星。
- 宣传文案按项目 ID 和帖子 URL 去重，仅收录有标题或可引用短摘录的公开帖子。X、LinkedIn 人工核实案例的时间从原帖 ID 推算。Release 与缺少文案的记录保留在档案页，未确认的社交链接不作为首发。文字版权归原作者。
- 4B 为更大参数量的本地模型，无外部推理账单。摘要和增长假设仍需人工核验，尤其是性能、许可与用户需求。
