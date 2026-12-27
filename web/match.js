'use strict'

const Similarity = (() => {
  function parseRepo(raw) {
    if (typeof raw !== 'string') return null
    // Match the original path, before a URL parser can normalize traversal or backslashes.
    const parts = /^(?:https:\/\/github\.com\/)?([a-z\d]+(?:-[a-z\d]+)*)\/([a-z\d._-]+)\/?$/i.exec(raw.trim())
    if (!parts) return null
    const owner = parts[1], repo = parts[2].replace(/\.git$/i, '')
    if (owner.length > 39 || repo.length > 100 || !/[^.]/.test(repo) || /\.git$/i.test(repo)) return null
    return owner + '/' + repo
  }

  // The first word in each group is the label shown to readers. Unlisted
  // keywords can still match exactly. Repeating a translation adds no weight.
  const aliases = new Map()
  for (const line of [
    'Agent agents agentic 智能体 代理程序', 'Assistant assistants 助手 助理',
    'LLM llms 大模型 语言模型 大语言模型', 'Coding programming 编程 程序设计',
    'Automation automate automates automated 自动化 自动操作 自动执行',
    'Browser browsers 浏览器', 'Chrome chromium 谷歌浏览器', 'Playwright',
    'Scraping scrape scraper crawling crawler 爬虫 爬取 抓取 网页采集',
    'CLI terminal terminals shell 命令行 终端', 'Chat chatbot chatbots 聊天 对话',
    'Skills skill 技能', 'MCP 模型上下文协议', 'Memory 记忆', 'Privacy 隐私', 'Collaboration collaborative 协作', 'Context 上下文',
    'Prompt prompts 提示词', 'Workflow workflows 工作流', 'Orchestration orchestrate 编排',
    'RAG 检索增强 检索增强生成', 'Search searching retrieval 搜索 检索',
    'Embeddings embedding 向量嵌入', 'Vector vectors 向量', 'Database databases 数据库',
    'Knowledge 知识库 知识管理', 'Notes note 笔记', 'Notebook notebooks 笔记本',
    'Documents document 文档', 'PDF pdfs', 'Markdown', 'OCR 文字识别 文本识别 光学字符识别',
    'Conversion convert converting converts converter 转换 转化', 'Extraction extract extracting 提取 抽取',
    'Voice voices speech 语音 声音', 'TTS 语音合成 文本转语音 文字转语音 文生语音 朗读',
    'ASR transcription transcribe transcribing 语音识别 语音转文字 语音转文本 转录 转写',
    'Cloning clone clones 克隆', 'Audio 音频', 'Music 音乐', 'Whisper whisperx',
    'Video videos 视频', 'Image images photo photos 图像 图片 照片', 'Generation generate generating generates generator 生成',
    'Editing edit editor 编辑 剪辑', 'Animation animated animate 动画 动效', '3D 三维',
    'Diffusion 扩散', 'Segmentation 分割', 'Detection 检测', 'Depth 深度估计',
    'Translation translate translator 翻译', 'Subtitles captions 字幕', 'Recording recorder 录屏 录制',
    'Slides ppt pptx presentations presentation 幻灯片 演示文稿', 'Diagram diagrams 图表 流程图',
    'Design 设计', 'UI 界面', 'Components component 组件', 'Frontend 前端', 'Icons icon 图标',
    'Finance financial 金融 财务 理财', 'Trading trade trader investment 投资 交易 量化交易',
    'Stocks stock equities 股票 股市', 'Monitoring monitor monitors 监控 监测', 'Alerts alert 预警 告警',
    'Analytics analyze analysis stats statistics 分析 统计', 'Trends trend trending 趋势 热门 热点', 'Stars stargazers 获星 星标 涨星',
    'Growth 增长 增速 暴涨 爆火', 'Marketing 营销 推广 宣传', 'RSS 订阅源', 'Dashboard dashboards 仪表盘 看板',
    'Codebase codebases 代码库', 'Review reviews reviewing 审查 评审', 'Security cybersecurity 安全',
    'Testing tests test 测试', 'Tracking track tracks 追踪', 'Debugging debugger debug 调试', 'Containers container containerization 容器',
    'Cloud 云端 云服务', 'Deployment deploy 部署', 'Network networking 网络', 'Proxy proxies 代理',
    'Local locally offline 本地 离线 本地化部署', 'Inference 推理', 'Training train 训练', 'Quantization quantized 量化',
    'Fine-tuning finetuning finetune 微调', 'Tokenizer tokenization 分词 分词器', 'Research 研究 科研 调研',
    'Courses course tutorial tutorials 教程 课程', 'Algorithms algorithm 算法', 'LeetCode 力扣 刷题',
    'Files file 文件', 'Sharing share transfer 共享 传输 分享', 'Storage 存储 网盘',
    'Game games gaming 游戏', 'Fitness workout workouts 健身', 'Android 安卓', 'macOS mac 苹果电脑',
    'GitHub', 'README readmes', 'Python', 'Rust', 'React', 'Linux',
    'Docker', 'Windows', 'Claude', 'Codex', 'OpenClaw',
    'Xiaohongshu rednote xhs 小红书', 'Xianyu 闲鱼', 'WeChat 微信', 'Douyin 抖音', 'Lark 飞书'
  ]) {
    const words = line.split(' ')
    for (const word of words) aliases.set(word.toLowerCase(), words[0])
  }

  const han = /[\u3400-\u9fff]/
  const chinese = new RegExp([...aliases.keys()].filter(w => han.test(w)).sort((a,b) => b.length-a.length).join('|'), 'g')
  const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('zh', {granularity:'word'}) : null
  const stop = new Set((
    'a the an for by is that lets let use using uses used from at its into more can with based this your any you and or via to in on of as ' +
    'how they star discover natural community history post posts multilingual focused first interact operations computer package install add quick quality various provides ' +
    'through about across made written bring text recognition efficient request read advanced scalable ' +
    'online command line control personal alternative popular directly features native including main ' +
    'open source opensource free lightweight fast high modern simple easy powerful custom new real time built powered supporting supports support ' +
    'ai ml gpt model models language languages large artificial intelligence machine learning deep data tool tools toolkit kit library libraries ' +
    'app apps application applications project projects developer developers dev development develop building build create creating software ' +
    'framework platform system service solution code repo repository repositories api sdk web website websites server client interface ' +
    'awesome collection list resource resources examples example run running runs manage management manager make work all other multiple ' +
    '发现 自然 社区 历史 记录 注重 个人 电脑 可在 控制 自动 完成 操作 编写 允许 跨平台 高效 引擎 面向 同时 相关 运行 不同 开源 免费 用户 使用 项目 提供 可以 用于 通过 支持 开发 构建 工具 系统 平台 框架 模型 人工智能 智能 数据 进行 以及 实现 帮助 快速 ' +
    '管理 基于 代码 一个 一款 多个 各种 应用 软件 开发者 轻量 轻量级 服务 接口 客户端 服务器 网站 网页 通用 语言 学习 大型 处理 自动'
  ).split(' '))
  // A single generic category or implementation technology is not a useful peer.
  const incidental = new Set((
    'Agent Assistant LLM Privacy GitHub Local Python Rust React Linux Windows Android macOS ' +
    'javascript typescript java golang lua swift html css json gpu cpp node'
  ).split(' '))
  const broad = new Set([...incidental, ...(
    'Coding Automation CLI Chat Browser Context Workflow Search Documents Conversion Extraction Voice Audio Video Image ' +
    'Generation Editing Design UI Detection Analytics Review Security Testing Deployment Network Cloud Training Research Courses Files Sharing ' +
    'NLP OSS Stars Collaboration Tracking Trends Growth'
  ).split(' ')])
  const phrases = [
    [/\btext to speech\b/, 'TTS'], [/\bspeech (?:recognition|to text)\b/, 'ASR'],
    [/\boptical character recognition\b/, 'OCR'], [/\bretrieval augmented\b/, 'RAG'],
    [/\b(?:large )?language models?\b/, 'LLM'], [/\bmodel context protocol\b/, 'MCP'],
    [/\bfine tun(?:e|ed|ing)\b/, 'Fine-tuning'], [/\bcommand line\b/, 'CLI'],
    [/\bknowledge (?:base|management)\b/, 'Knowledge'], [/\bmachine learning\b|机器学习/, 'ML'],
    [/\bdeep learning\b|深度学习/, 'DL'], [/\bcode reviews?\b|代码审查|代码评审/, 'Code review'],
    [/\b(?:web|browser) automation\b|\bautomate (?:web|browser)\b|网页自动化|浏览器自动化|控制浏览器|自动操作浏览器/, 'Web automation'],
    [/\bvoice clon(?:e|ing)\b|声音克隆|语音克隆/, 'Voice cloning'],
    [/\bobject detection\b|目标检测/, 'Object detection'], [/\bdepth estimation\b/, 'Depth'],
    [/\bstar (?:history|growth|tracking|count|analytics)\b|star\s*(?:历史|增长|趋势)/, 'Stars'],
    [/\bnatural language\b|自然语言/, 'NLP'], [/\bopen source projects?\b|开源项目/, 'OSS'],
    [/\bspeech synthesis\b/, 'TTS'], [/\bvector (?:search|database)\b|向量检索|向量搜索|向量数据库/, 'Vector search'],
    [/\bvideo (?:editor|editing)\b|视频编辑|视频剪辑/, 'Video editing']
  ]

  const concepts = new Set([...aliases.values(), ...phrases.map(pair => pair[1]), 'GitHub stats'])

  function features(row) {
    const terms = new Map()
    function read(raw, weight) {
      if (typeof raw !== 'string' || !raw) return
      const text = raw.slice(0,1500).replace(/https?:\/\/\S+/gi,' ')
        .replace(/GitHub|OpenClaw|LeetCode|macOS|WeChat|XiaoHongShu|DouYin|TypeScript|JavaScript/gi, s => s.toLowerCase())
        .replace(/([a-z])([A-Z])/g,'$1 $2').replace(/面向/g, ' ')
        .toLowerCase().replace(/[-_./]+/g,' ')
      function add(key) {
        terms.set(key, Math.max(terms.get(key) || 0, weight))
      }
      for (const [pattern,key] of phrases) if (pattern.test(text)) add(key)
      for (const word of text.match(/[a-z\d]+/g) || []) {
        const alias = aliases.get(word)
        if (alias) add(alias)
        else if (word.length >= 3 && word.length <= 24 && !stop.has(word) && !/^(v?\d+|\d+[a-z])$/.test(word)) add(word)
      }
      if (!han.test(text)) return
      const remaining = text.replace(chinese, word => {
        add(aliases.get(word))
        return ' '
      })
      if (segmenter) for (const run of remaining.match(/[\u3400-\u9fff]{2,}/g) || []) {
        for (const {segment} of segmenter.segment(run)) {
          if (segment.length > 1 && !stop.has(segment)) add(segment)
        }
      }
    }
    // Owners often publish unrelated software. Only index the project slug.
    read(row.name?.split('/').pop(), 1.2)
    for (const field of new Set([row.description, row.summary])) read(field, 0.95)
    for (const field of new Set([row.i18n?.zh, row.i18n?.en])) read(field, 1.1)
    if (Array.isArray(row.topics)) for (const topic of row.topics) read(topic, 1.35)
    if (terms.has('GitHub') && terms.has('Analytics')) terms.set('GitHub stats', 1)
    return terms
  }

  function rank(target, pool, limit = 6) {
    if (!target || !Array.isArray(pool) || !Number.isFinite(limit) || limit < 1) return []
    const query = features(target)
    if (!query.size) return []
    const language = target.language?.trim().toLowerCase()
    const name = row => (parseRepo(row.name) || row.name || '').toLowerCase()
    const self = name(target), matches = [], counts = new Map()
    for (const row of pool) {
      if (!row || row === target || (target.id != null && String(target.id) === String(row.id)) || (self && self === name(row))) continue
      const terms = features(row)
      const shared = [...query.keys()].filter(k => terms.has(k))
      if (!shared.length) continue
      for (const key of shared) counts.set(key, (counts.get(key) || 0) + 1)
      matches.push({row,terms,shared})
    }
    const results = []
    for (const {row,terms,shared} of matches) {
      if (shared.every(key => incidental.has(key))) continue
      if (shared.length === 1) {
        const key = shared[0]
        if (broad.has(key)) continue
        // One incidental word in two long descriptions is weak evidence.
        if (query.size > 3 && !concepts.has(key) && Math.max(query.get(key), terms.get(key)) < 1.2) continue
      }
      // Smoothed IDF rewards specific overlaps. A mild length penalty favors
      // focused descriptions over directories mentioning dozens of topics.
      const weight = key => (1 + Math.log((pool.length+1)/(counts.get(key)+1))) *
        Math.sqrt(query.get(key)*terms.get(key)) * (broad.has(key) ? 0.45 : concepts.has(key) ? 1 : 0.6)
      shared.sort((a,b) => weight(b) - weight(a))
      const sameLanguage = !!language && language === row.language?.trim().toLowerCase()
      const total = shared.reduce((sum,key) => sum + weight(key), 0)
      const score = total / Math.sqrt(1 + 0.06*(terms.size-shared.length)) * (sameLanguage ? 1.08 : 1)
      results.push({row,terms:shared.slice(0,4),sameLanguage,score})
    }
    const seen = new Set()
    return results.sort((a,b) => b.score - a.score).filter(({row}) => {
      const key = row.id != null ? 'id:' + row.id : name(row) || row
      if (seen.has(key)) return false
      seen.add(key)
      return true
    }).slice(0,limit)
  }

  return {rank, parseRepo}
})()

if (typeof module !== 'undefined' && module.exports) module.exports = Similarity
