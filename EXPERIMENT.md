# HowTheyStar 公开增长实验 / Open growth log

[公开观测数据 / Observations](data/experiment.json) · [GitHub 仓库 / Repository](https://github.com/zhengqiuyang/HowTheyStar) · [观测脚本 / Collector](experiment.py)

## 中文

**问题**　持续公开增长案例、项目档案和更新记录后，HowTheyStar 自身获得了多少关注？用第一份真实快照作为基线，跟踪 7 天、30 天的 Star 净变化和首个 1、10、50、100、500、1,000 星里程碑。Fork 数是辅助指标。

**观察方法**　每天读取一次公开仓库统计。净变化等于终点快照的总星数减去起点总星数，可以为负。第 7 天或第 30 天缺少快照时，不报告对应结果。里程碑代表首次观察到达到该阈值的时刻，可能晚于真实达到时刻。建仓日到基线之前没有连续快照，不能推断那几天的增长。

**事件证据**　时间统一为 UTC。版本节点取默认分支推送后首次记录到的成功工作流更新时间，附 GitHub Actions 原始链接。早期 V0.3、V0.4 通过已知提交识别。此后识别以 Ship V 或 Release V 开头并注明版本号的提交。一次更新后的增长可能受多个因素影响。没有随机对照或精确的访问归因，无法确定某次发布带来了多少 Star。

**复现**　运行 `python experiment.py` 可读取公开数据并更新本地快照。可选环境变量 `GH_TOKEN` 仅用于 GitHub 读取请求。脚本只保留公开汇总指标与部署记录，不保存用户列表，不向任何社区发帖。

## English

**Question**　How does public interest in HowTheyStar change as we publish project studies and update the site? Measure the net change in stars 7 and 30 days after the first observed baseline, plus the first observations at 1, 10, 50, 100, 500 and 1,000 stars. Track forks as a secondary measure.

**Measurement**　Collect public repository totals daily in UTC. Subtract the baseline total from the total on the target date. Changes may be negative. Leave the result unreported if that date has no sample. A milestone is the first observation at or above a threshold. The crossing may have happened earlier. The interval before our first snapshot is unobserved.

**Evidence**　Each version links to the first recorded successful push workflow for that version and shows its GitHub update time. V0.3 and V0.4 are identified by their known commits. Later versions follow the Ship V or Release V subject convention with a version number. This observational log cannot isolate a release's effect from other sources of traffic.

**Reproduction**　Run `python experiment.py` to update local observations. An optional `GH_TOKEN` enables authenticated read requests. The collector only stores public aggregates and workflow evidence. It never publishes to social platforms or collects lists of users.
