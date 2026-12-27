'use strict'
const assert = require('node:assert/strict')
const {rank, parseRepo} = require('./web/match.js')

for (const raw of ['My-Org/Graph.Tools_1', '  My-Org/Graph.Tools_1.git/ ', 'HTTPS://GITHUB.COM/My-Org/Graph.Tools_1/']) {
  assert.equal(parseRepo(raw), 'My-Org/Graph.Tools_1')
}
assert.equal(parseRepo('github/.github'), 'github/.github')
for (const raw of [
  undefined, null, 42, '', 'org', './repo', 'org/..', 'org/.git', 'org/a#section', 'org/repo?tab=readme',
  '/org/repo', 'org/repo/issues', 'org/a//', 'org/%2E%2E', 'org/./repo', 'org/../repo', 'org/re po',
  '-org/repo', 'org-/repo', 'a--b/repo', 'x'.repeat(40)+'/repo', 'org/'+'x'.repeat(101),
  'http://github.com/a/b', 'https://github.com.fake.org/a/b', 'https://fakegithub.com/a/b',
  'https://github.com@fake.org/a/b', 'https://github.com:443/a/b', 'https://github.com/a/b/../c',
  'https://github.com/a/b.git/extra', 'https://github.com/a\\b', 'https://github.com/a/%2Fb'
]) assert.equal(parseRepo(raw), null, String(raw))

const target = Object.freeze({id:'1', name:'org/MyScraper', language:'Python', description:'浏览器自动化爬虫'})
const direct = Object.freeze({name:'labs/other', language:'python', topics:['browser-automation','scraping']})
const related = Object.freeze({name:'other/browser', language:'Go', i18n:{en:'A browser automation tool'}})
const pool = Object.freeze([
  {id:1, name:'new/alias', summary:target.description},
  {name:'ORG/myscraper.git', summary:target.description},
  {language:'Python', summary:'A Python CLI for rendering PDF documents'},
  {name:'org/web', description:'A browser interface for local models'},
  related, direct, direct
])
const found = rank(target, pool)
assert.deepEqual(found.map(x => x.row), [direct, related])
assert.deepEqual(found.map(x => x.sameLanguage), [true, false])
assert.ok(found[0].terms.includes('Scraping'))
assert.ok(found[0].score > found[1].score && found[1].score > 0)
assert.deepEqual(rank(target, pool, 1), found.slice(0,1))
assert.deepEqual(rank(target, pool, 0), [])
assert.deepEqual(rank({}, pool), [])
assert.deepEqual(rank({description:'AI open source tools', language:'Go'}, pool), [])
assert.deepEqual(rank({description:'GitHub AI agent'}, [{name:'org/github-agent'}]), [])
assert.deepEqual(rank({description:'向量搜索'}, [{description:'面向量化大模型的工具'}]), [])
assert.deepEqual(rank({description:'文字转语音'}, [{description:'speech recognition'}]), [])
assert.equal(rank({name:'labs/TTS'}, [{i18n:{zh:'语音合成'}}])[0].terms[0], 'TTS')
assert.equal(rank({summary:'Retrieval-augmented generation'}, [{description:'检索增强生成'}])[0].terms[0], 'RAG')
assert.equal(rank({name:'org/skia'}, [{topics:['skia']}])[0].terms[0], 'skia')
assert.equal(rank({language:'Python'}, [{language:'Python'}]).length, 0)
assert.equal(rank({topics:['OCR']}, Array.from({length:10}, (_,id) => ({id, summary:'文字识别'}))).length, 6)

// Check retrieval on a fixed group so new daily cases can enter the top six without breaking publication.
const locales = require('./data/locales.json')
const cases = require('./data/cases.json').map(r => ({...r, i18n:locales[r.id]}))
const fixtures = new Set([
  'browser-use/browser-use','openai/whisper','PaddlePaddle/PaddleOCR','logseq/logseq',
  'siyuan-note/siyuan','anuraghazra/github-readme-stats','StarRocks/starrocks'
])
const benchmark = cases.filter(r => fixtures.has(r.name))
for (const [description, repo] of [
  ['浏览器自动化智能体', 'browser-use/browser-use'],
  ['语音识别', 'openai/whisper'],
  ['optical character recognition', 'PaddlePaddle/PaddleOCR']
]) {
  const peers = rank({description}, cases)
  assert.ok(rank({description}, benchmark).some(({row}) => row.name === repo), description)
  const eligible = rank({description}, cases, cases.length)
  assert.ok(eligible.some(({row}) => row.name === repo))
  assert.deepEqual(peers, eligible.slice(0, 6))
  assert.equal(new Set(peers.map(x => x.row.id)).size, peers.length)
  assert.ok(peers.every(x => x.terms.length > 0 && x.score > 0 && !x.sameLanguage))
}
const local = cases.find(r => r.name === 'logseq/logseq')
assert.ok(rank(local,benchmark).slice(0,2).some(x => x.row.name === 'siyuan-note/siyuan'))
const similar = rank({description:'GitHub 开源项目发现与趋势分析，追踪 Star 历史和开发者社区的传播记录'}, benchmark)
assert.ok(similar.some(x => x.row.name === 'anuraghazra/github-readme-stats'))
assert.ok(!similar.some(x => x.row.name === 'StarRocks/starrocks'))
const pulled = rank({name:'zhengqiuyang/HowTheyStar', language:'Python',
  description:'Daily open-source discovery and evidence-based GitHub growth timelines',
  i18n:{zh:'GitHub 开源项目发现与趋势分析，追踪 Star 历史和开发者社区的传播记录'}}, cases)
assert.equal(pulled.length, 6)
console.log('Similarity tests passed against ' + cases.length + ' catalog entries.')
