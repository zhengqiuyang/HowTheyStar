'use strict'
if(view==='match'){
 const root=frame(L('增长研究   /   项目匹配','GROWTH RESEARCH   /   PEERS'),
  L('找相似项目','Find similar projects'),
  L(`从 ${num(payload.rows.length)} 个千星案例里找到同类项目，看看他们在什么阶段被提起，再为自己的项目安排一次发布。`,
    `Explore ${num(payload.rows.length)} journeys to 1,000 stars. See when similar projects were mentioned and plan your own launch.`))
 root.classList.add('bench')
 const own={name:'zhengqiuyang/HowTheyStar',language:'Python',i18n:{
  zh:'GitHub 开源项目发现与趋势分析，追踪 Star 历史和开发者社区的传播记录',
  en:'Discover open source projects, analyze GitHub trends, and track star history and developer community posts.'}}
 const catalog=new Map([...payload.rows,...payload.other,own].map(r=>[r.name.toLowerCase(),r]))
 const examples=[own.name,'browser-use/browser-use','openai/whisper','logseq/logseq'].filter(n=>catalog.has(n.toLowerCase()))
 const languages=[...new Set([...catalog.values()].map(r=>r.language).filter(Boolean))].sort()
 const stages=[L('准备首发','Before launch'),L('刚刚发布','Just launched'),L('已有用户','Growing a user base')]
 const early=r=>r.posts?.find(p=>p.source!=='Release'&&p.time<series({timeline:r}).at(-1)[1])
 root.innerHTML=`<form id="peerForm" autocomplete="off">
  <div class="wbExamples"><button id="startFresh" type="button">${L('＋ 我的项目','＋ My project')}</button><span>${L('试试这些项目','Try a project')}</span>${examples.map(n=>`<button type="button" data-example="${esc(n)}">${esc(n.split('/')[1])}</button>`).join('')}</div>
  <div class="wbInput"><div><label for="projectInput">${L('公开仓库 · 可选','Public repository · optional')}</label>
  <div class="wbRepo"><input id="projectInput" placeholder="owner/repo" maxlength="220" spellcheck="false"><button id="fetchRepo" type="button">${L('读取公开仓库','Fetch public repo')} ↗</button></div></div>
  <label>${L('编程语言','Language')}<select id="peerLang"><option value="">${L('自动识别','Automatic')}</option>${languages.map(x=>`<option>${esc(x)}</option>`).join('')}</select></label>
  <label>${L('项目阶段','Stage')}<select id="peerStage">${stages.map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select></label></div>
  <label>${L('项目简介或关键词','Description or keywords')}<textarea id="projectDescription" rows="2" maxlength="350" placeholder="${L('例如，用自然语言控制浏览器，自动完成网页测试','For example, automate browser testing with natural language')}"></textarea></label>
  <div class="wbFoot"><label><input type="checkbox" id="withPosts">${L('只看千星前有站外帖的案例','Only cases with external posts before 1k')}</label>
  <button id="doMatch" class="primary">${icon('search')} ${L('匹配并生成计划','Find peers & build plan')}</button></div>
  <small>${L('在浏览器内完成匹配。仅点击「读取公开仓库」会把仓库名发给 GitHub。简介和计划留在本页。','Matching runs here in your browser. Only “Fetch public repo” sends the repository name to GitHub. Your notes and plan stay on this page.')}</small>
  <p id="peerStatus" aria-live="polite"></p>
 </form><section id="peerResults"></section>`
 const input=$('projectInput'),description=$('projectDescription'),langField=$('peerLang')
 const status=$('peerStatus'),results=$('peerResults'),button=$('fetchRepo')
 let initialDescription='',fetched=null,sourceName='',planText=''
 function readLocal(name){
  const key=name?.toLowerCase()
  return key&&fetched?.name.toLowerCase()===key?fetched:catalog.get(key)
 }
 function useProject(row){
  sourceName=row.name
  input.value=row.name
  description.value=(row.description||row.i18n?.[en?'en':'zh']||row.summary||'').slice(0,350)
  initialDescription=description.value
  langField.value=languages.includes(row.language)?row.language:''
 }
 function clearResults(){
  results.replaceChildren()
  status.textContent=''
  planText=''
 }
 $('startFresh').onclick=()=>{
  sourceName=initialDescription=input.value=description.value=langField.value=''
  fetched=null
  $('withPosts').checked=false
  $('peerStage').value='0'
  clearResults()
  description.focus()
 }
 input.addEventListener('input',()=>{
  if(sourceName&&input.value.trim().toLowerCase()!==sourceName.toLowerCase()){
   if(description.value===initialDescription)description.value=''
   langField.value=''
   sourceName=''
  }
  clearResults()
 })
 description.addEventListener('input',clearResults)
 langField.addEventListener('change',clearResults)
 for(const field of ['withPosts','peerStage'])$(field).addEventListener('change',()=>{if(results.childElementCount)match()})
 $('peerForm').addEventListener('click',e=>{
  if(!e.target.dataset.example)return
  useProject(readLocal(e.target.dataset.example))
  $('peerStage').value='1'
  match()
 })
 $('peerForm').addEventListener('submit',e=>{e.preventDefault(); match()})
 const badName=L('请输入 owner/repo 或 GitHub 仓库网址，也可以清空仓库名，只填写简介。','Enter owner/repo or a GitHub repository URL, or clear this field and use a description.')
 button.addEventListener('click',async()=>{
  const key=Similarity.parseRepo(input.value.trim())
  if(!key){status.textContent=badName;return}
  const previous=[input.value,description.value,langField.value]
  const changed=()=>previous.some((v,i)=>v!==[input,description,langField][i].value)
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),9000)
  button.disabled=true
  status.textContent=L('正在读取公开元数据…','Fetching public metadata…')
  try{
   const res=await fetch('https://api.github.com/repos/'+key.split('/').map(encodeURIComponent).join('/'),
    {credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,redirect:'error'})
   if(!res.ok)throw Error(res.status)
   const data=await res.json()
   if(changed())return
   if(data.private!==false||data.full_name?.toLowerCase()!==key.toLowerCase())throw Error()
   const known=catalog.get(key.toLowerCase())
   const custom=description.value!==initialDescription?description.value.trim():''
   fetched={name:data.full_name,id:String(data.id),description:data.description||'',language:data.language,
     i18n:known?.id&&String(known.id)!==String(data.id)?undefined:known?.i18n,
     topics:Array.isArray(data.topics)?data.topics:[]}
   useProject(fetched)
   if(custom)description.value=custom
   match()
  }catch(err){
   if(!changed())status.textContent=(['403','429'].includes(err.message)?L('GitHub 暂时限流。','GitHub rate limited this request. '):L('没有读到公开仓库。','Could not load this public repository. '))+L('可直接填写简介在本地匹配。','You can still match locally using a description.')
  }finally{clearTimeout(timeout);button.disabled=false}
 })
 function peerCard({row:r,terms,sameLanguage},i){
  const p=early(r),m=p?.metrics||{}
  const tags=[...terms,...(sameLanguage&&r.language?[r.language]:[])]
  const windowText=m.before_6!=null&&m[6]!=null?L('前后各 6h 新增 ','Stars in 6h before / after ')+`+${num(m.before_6)} → +${num(m[6])}`:L('6 小时对照不全','Incomplete 6h windows')
  return `<article class="wbPeer">
    <header><span>0${i+1}</span><a href="${jump(r)}">${esc(r.name)} ↗</a><b>★ 1 → 1k · ${elapsed(r.milestones)}</b></header>
    <p>${intro(r)}</p><div class="wbTags">${tags.map(t=>`<span>${esc(t)}</span>`).join('')}</div>
    ${p?`<aside><a href="${safe(p.url)}" target="_blank" rel="noopener">${esc(p.source)} · ${esc(p.title)} ↗</a>
    <small>${stamp(p.time)} UTC · ${m.before!=null?L('帖前累计 ','Stars before ')+num(m.before)+' ★ · ':''}${windowText}</small></aside>`:`<aside><small>${r.posts?.length?L('最早找到的帖子在千星时或之后','First known post at or after 1k'):L('尚未找到站外帖','No external post found yet')}</small></aside>`}
  </article>`
 }
 function plan(target,matches){
  const stage=+$('peerStage').value
  const refs=matches.slice(0,3).map(x=>x.row),a=refs[0]
  const source=matches.map(x=>early(x.row)).find(Boolean)
  const theme=matches[0].terms.slice(0,2).join(' / ')||target.language||L('核心功能','the core feature')
  const study=source?L(`拆解 ${source.source} 中的「${source.title}」，标出问题、演示和使用门槛。为自己的项目重写一句，不套用作者身份或数据。`,
    `Read “${source.title}” on ${source.source}. Identify the problem, demo and setup cost. Draft a line in your own words, using only your own results.`):
    L('同类样本里暂未找到千星前帖子。写一行包含目标用户、具体任务和结果的简介，保留可验证的示例。','No early post found in this set. Write one line naming a user, task and outcome, with a reproducible example.')
  const tasks=[
   ['01–03',[L(`为「${theme}」挑一个最小任务。用全新环境照着 README 运行，记录从安装到第一次成功的时间。`,`Pick a minimal task around ${theme}. Follow the README in a clean environment and time the first successful run.`),
    L('记录发布时的 Star、版本和公开链接。重新跑一次快速开始，优先修复首个阻塞点。','Record the launch star count, version and public links. Retry the quick start and fix the first blocker.'),
    L('取过去 7 天的每日净增 Star 作基线，在已有公开反馈中找一个重复出现的问题。','Record daily net stars over the last week. Identify one recurring problem in existing public feedback.')][stage]],
   ['04–07',L(`对照 ${a.name} 的 README，给自己的「${theme}」示例补上输入、可复制的命令和预期输出。`,`Review the README for ${a.name}. Show input, a copyable command and the expected output for your ${theme} example.`)],
   ['08–14',study],
   ['15–21',[L('在自己的仓库准备首版发布说明和可运行样例，记录版本与 UTC 时间。','Prepare first release notes and a working example in your repository. Record the version and UTC time.'),
    L('只改一次项目首页的演示，保留前后两版和 UTC 时间，避免同时调整多个变量。','Change just the landing demo. Save both versions and the UTC timestamp to keep other variables steady.'),
    L('为已有用户准备更新说明，写明旧版和新版差异、升级步骤与可复现的结果。记录 UTC 时间。','Prepare a changelog for current users with differences, migration steps and reproducible results. Record the UTC time.')][stage]],
   ['22–30',L('整理四次记录的 Star 总数。比较前后净增，列出同期事件和缺失记录，只选一个问题进入下一轮。','Review the four star counts. Compare net changes, record other events and missing data, and choose one question for the next cycle.')]
  ]
  tasks[3][1]+=L('提前安排四次记录，分别在改动前 6 小时、改动时、改动后 6 小时和 24 小时。',' Schedule observations for 6h before the change, at the change, and 6h and 24h later.')
  const title=L('30 天发布计划','30-day launch plan'),who=target.name||target.description.slice(0,80)
  const note=L('以上是基于相似案例的建议，需要自行执行和记录。前后变化不能证明因果，也不能预测获星数量。','These are suggestions based on peers. Run and log the steps yourself. Timing does not establish causation or predict future stars.')
  const references=refs.map(r=>{
   const p=early(r),m=p?.metrics||{}
   const pair=m.before_6!=null&&m[6]!=null?L('前后各 6h 新增 ','Stars in 6h before / after ')+`+${m.before_6} → +${m[6]}`:''
   return [r.name,elapsed(r.milestones),repo(r),p?.url,pair].filter(Boolean).join(' · ')
  })
  if(source&&!refs.some(r=>early(r)===source))references.push(source.url)
  planText=[`HowTheyStar  /  ${title}`,who,stages[stage],target.description, ...tasks.map(([day,text])=>`\n${day}   ${text}`),
    '\n'+L('记录表 · 自行填写','Log · fill in manually'),'UTC  |  URL  |  -6h ★  |  0h ★  |  +6h ★  |  +24h ★','',L('参考项目 · 首星到千星用时 · 原帖','References · Time to 1k · Posts'),...references,'',note].join('\n')
  return `<section class="wbPlan" id="launchPlan"><div class="wbLine"><h2>${title}</h2><div><button id="copyPlan">${L('复制计划','Copy plan')}</button> <button id="savePlan">${L('下载','Download')} .txt ↓</button></div></div>
   <p>${esc(who)}　·　${stages[stage]}</p>
   ${tasks.map(([day,text])=>`<div class="wbTask"><b>${day}</b><div>${esc(text)}</div></div>`).join('')}
   <small>${note}</small></section>`
 }
 function match(){
  clearResults()
  const raw=input.value.trim(),key=Similarity.parseRepo(raw)
  if(raw&&!key){status.textContent=badName;return}
  const local=readLocal(key)
  if(local&&!description.value.trim()&&!langField.value)useProject(local)
  const text=description.value.trim()
  if(!local&&!text){
   status.textContent=L('写一句简介，或点击「读取公开仓库」获取资料。','Enter a description or use “Fetch public repo” to load metadata.')
   return
  }
  const target={name:key||'',id:local?.id,language:langField.value||local?.language||'',description:text,
   i18n:description.value===initialDescription?local?.i18n:undefined,topics:local?.topics}
  const rows=$('withPosts').checked?payload.rows.filter(early):payload.rows
  const matches=Similarity.rank(target,rows,6)
  if(!matches.length){
   status.textContent=L('暂时没有贴近的案例。试试更具体的用途或英文关键词，或取消站外帖筛选。','No close matches. Try a specific use case, English keywords, or clear the post filter.')
   return
  }
  const ids=matches.slice(0,3).map(x=>x.row.id)
  const paired=matches.filter(x=>early(x.row)).length
  status.textContent=L(`匹配到 ${matches.length} 个参考项目，其中 ${paired} 个有千星前的站外帖。`,`Showing ${matches.length} matches. With posts before 1k · ${paired}.`)
  results.innerHTML=`<div class="wbLine"><h2>${L('相似项目','Similar projects')}</h2>
   ${ids.length<2?'':`<a href="compare.html?id=${ids.join(',')}&amp;n=${ids.length}&amp;lang=${en?'en':'zh'}">${L(`对比前 ${ids.length} 条曲线`,`Compare top ${ids.length} curves`)} ↗</a>`}</div>
   <p class="wbHint">${L('按功能关键词和编程语言匹配。仅列已观察到千星的项目，样本偏向成功案例。最早收录的帖子可能来自第三方，前后变化不能证明因果。','Matched on keywords and language. This sample only covers projects observed reaching 1k. The earliest post may be third-party. Timing alone cannot prove causation.')}</p>
   <div class="wbGrid">${matches.map(peerCard).join('')}</div>${plan(target,matches)}`
  const planLink=document.createElement('a')
  planLink.href='#launchPlan'
  planLink.textContent=L('跳到 30 天计划 ↓','Jump to plan ↓')
  status.append(' ',planLink)
  $('savePlan').onclick=()=>{
   const link=document.createElement('a')
   link.href=URL.createObjectURL(new Blob([planText],{type:'text/plain;charset=utf-8'}))
   link.download='HowTheyStar-30d.txt'
   link.click()
   setTimeout(()=>URL.revokeObjectURL(link.href),3000)
  }
  $('copyPlan').onclick=async e=>{
   const btn=e.currentTarget
   try{await navigator.clipboard.writeText(planText);btn.textContent=L('已复制','Copied')}
   catch{btn.textContent=L('请下载文本','Download instead')}
  }
 }
 const requested=qs.get('repo')
 if(requested)input.value=requested.slice(0,220)
 else useProject(own)
 if(readLocal(Similarity.parseRepo(input.value)))$('peerStage').value='1'
 match()
}
