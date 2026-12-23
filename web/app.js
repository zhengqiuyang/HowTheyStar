const $=id=>document.getElementById(id)
const {projects,dates,date,missing}=JSON.parse($('data').textContent)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num=n=>Number(n).toLocaleString('en-US')
const name=r=>esc(r.name.split('/')[1])
const repo=r=>'https://github.com/'+r.name.split('/').map(encodeURIComponent).join('/')
const time=t=>new Date(t*1000).toISOString().slice(5,16).replace('T',' ')
const series=r=>Object.entries(r.timeline?.milestones||{}).map(([n,d])=>[+n,Date.parse(d.replace(' ','T')+'Z')/1000]).sort((a,b)=>a[0]-b[0])
const f=[...projects].sort((a,b)=>series(b).length-series(a).length)[0]
function plot(r){
 const pts=series(r)
 if(pts.length<2) return ''
 const [max,end]=pts.at(-1), start=pts[0][1]
 const x=(t,i)=>48+502*(end===start?i/(pts.length-1):(t-start)/(end-start))
 const y=v=>196-151*v/max
 const path=pts.map(([v,t],i)=>x(t,i)+','+y(v)).join(' L')
 const post=r.posts?.find(p=>p.source!=='Release'&&p.time>=start&&p.time<=end)
 const px=post?x(post.time,0):0
 const key=$('hero').innerHTML?'modalPlot':'mainPlot'
 return `<div class="chartBox"><div class="chartTitle"><b>早期获星轨迹</b><small>★ 里程碑 · UTC</small></div>
 <svg viewBox="0 0 600 237" class="plot" role="img" aria-label="从首条记录到 ${max} 次获星">
 <defs><linearGradient id="${key}" x2="0" y2="1"><stop stop-color="#679dff" stop-opacity=".5"/><stop offset="1" stop-color="#7296ff" stop-opacity="0"/></linearGradient></defs>
 <g font-family="monospace" font-size="14" fill="#bbcff6">
 ${[0,.5,1].map(k=>`<path d="M48 ${y(k*max)}H550" stroke="#aecbff42" stroke-dasharray="4 5"/><text x="37" y="${y(k*max)+5}" text-anchor="end">${k*max}</text>`).join('')}
 <path d="M${path} L550 196H48Z" fill="url(#${key})"/>
 <path d="M${path}" fill="none" stroke="#8abaff" stroke-width="3"/>
 ${pts.map(([v,t],i)=>`<circle cx="${x(t,i)}" cy="${y(v)}" r="5" fill="#102850" stroke="#b9dbff" stroke-width="3"><title>${time(t)} · ${v} ★</title></circle>`).join('')}
 <circle cx="550" cy="45" r="15" fill="#b7deff33"/><text x="550" y="19" text-anchor="end" fill="white" font-size="18">${max} ★</text>
 ${post?`<path d="M${px} 60V196" stroke="#ffc065" stroke-dasharray="4 4"/><circle cx="${px}" cy="60" r="5" fill="#ffc065"/><text x="${px+(px>360?-12:12)}" text-anchor="${px>360?'end':'start'}" y="65" fill="#ffc065">${esc(post.source)} 发帖 · ${time(post.time)}</text>`:''}
 <text x="48" y="224">${time(start)}</text><text x="550" text-anchor="end" y="224">${time(end)}</text></g></svg>
 <div class="caption">${post?.metrics?.['24']!=null?`${esc(post.source)} 发帖后 24 小时观察到 <b>+${num(post.metrics['24'])}</b> 次获星 · 同期变化不代表归因`:`${esc(r.basis)} · 仅连接已知里程碑`}</div></div>`
}
function bars(){
 const rows=[...projects].sort((a,b)=>b.events-a.events).slice(0,5)
 return '<b>当日观察获星</b>'+rows.map(r=>`<div class="bar"><span>${name(r)}</span><i style="width:${100*r.events/Math.max(1,rows[0].events)}%"></i>+${r.events}</div>`).join('')
}
function meta(r){
 return `<div class="meta"><span><span class="gold">★</span> <b>${num(r.stars)}</b></span><span>${num(r.forks)} forks</span><span>${esc(r.language||'未标注')}</span></div>`
}
$('dates').innerHTML=dates.map(d=>`<option ${date===d?'selected':''}>${d}</option>`).join('')
$('dates').onchange=e=>location.href=e.target.value+'.html'
$('hero').innerHTML=`<div><div class="kicker">✦　${series(f).length>1?'增长聚焦':'项目聚焦'}　/　${date.replaceAll('-','.')}</div>
<h1>${name(f)}</h1><p class="lead">${esc(f.summary)}</p>${meta(f)}
<div class="actions"><button class="primary" id="explore">查看${f.timeline?'增长复盘':'项目详情'}　→</button><a href="${repo(f)}" target="_blank" rel="noopener">访问仓库 ↗</a></div></div><div>${plot(f)||bars()}</div>`
$('explore').onclick=()=>openProject(f)
$('foot').textContent=`${date} UTC · 已读取 ${24-missing.length}/24 个小时归档。观察获星不等于净增，历史记录可能不完整。${missing.length?'缺失小时 '+missing.join(', '):''}`
const filters=['全部项目','增长复盘','有传播记录','X / Reddit 线索']
let active=0
function draw(){
 const q=$('query').value.trim().toLowerCase(),key=$('sort').value
 const rows=projects.filter(r=>(active===0||active===1&&r.timeline||active===2&&r.posts?.some(p=>p.source!=='Release')||active===3&&(r.leads?.length||r.posts?.some(p=>['X','Reddit'].includes(p.source))))&&[r.name,r.summary,r.language].join(' ').toLowerCase().includes(q)).sort((a,b)=>b[key]-a[key])
 $('count').textContent=rows.length+' / '+projects.length
 $('filters').innerHTML=filters.map((v,i)=>`<button data-index="${i}" aria-pressed="${i===active}" class="${i===active?'chosen':''}">${v}</button>`).join('')
 $('list').innerHTML=`<div class="row head"><span>#</span><span>项目 / 简介</span><span class="lang">主要语言</span><span>获星</span><span class="total">总 Star</span><span>评分</span></div>`+rows.map((r,i)=>`<button class="row" data-id="${projects.indexOf(r)}"><span class="muted">${String(i+1).padStart(2,'0')}</span>
 <span class="repo"><span class="avatar">${esc(r.name.split('/')[1][0].toUpperCase())}</span><div><b>${name(r)}</b><small>${esc(r.summary)}</small></div></span>
 <span class="lang">${esc(r.language||'—')}</span><span class="gain">+${num(r.events)}</span><span class="total">${num(r.stars)}</span><span class="score">${r.score.toFixed(1)}</span><span class="arrow">↗</span></button>`).join('')+(rows.length?'':'<p style="text-align:center">没有匹配的项目，请更换关键词或筛选条件。</p>')
}
$('query').oninput=$('sort').onchange=draw
$('filters').onclick=e=>{if(e.target.dataset.index!=null){active=+e.target.dataset.index;draw()}}
$('list').onclick=e=>{const b=e.target.closest('button');if(b)openProject(projects[b.dataset.id])}
function show(body){
 $('content').innerHTML=body
 $('modal').showModal()
 $('modal').scrollTop=0
}
$('close').onclick=()=>$('modal').close()
$('modal').onclick=e=>{if(e.target===$('modal'))$('modal').close()}
function openProject(r){
 const t=r.timeline
 let body=`<h2>${esc(r.name)}</h2>${meta(r)}<p>${esc(r.summary)}</p><p><a href="${repo(r)}" target="_blank" rel="noopener">GitHub ↗</a>　许可 ${esc(r.license)} · 快照 ${esc(r.snapshot.slice(0,10))}</p>`
 if(r.ai)body+='<small class="label">Qwen3 · 自动摘要</small>'
 if(t){
 const first=r.posts.find(p=>p.source!=='Release')
 if(first)body+='<p class="label">最早检索到的外部帖子 · '+esc(first.source)+' · '+new Date(first.time*1000).toISOString().slice(0,10)+'</p>'
 body+=plot(r)+`<h3>增长线索</h3><p>${esc(r.analysis.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1'))}</p><small>${esc(r.basis)} · ${t.records} 条可见记录。${t.records<Math.min(1000,r.stars)?'覆盖不足。':''}${r.unavailable.length?'未取得 '+esc(r.unavailable.join(', '))+' 数据。':''}</small>`
 if(r.channels){
 body+='<h3>渠道覆盖</h3><div class="channels">'+Object.entries(r.channels).map(([k,v])=>'<small>'+esc(k)+' · '+esc(v)+'</small>').join('')+'</div><small>公开引用仅扫描 README 与 GitHub 议题，未搜索该平台全站。</small>'
 for(const c of r.leads||[]){
 if(/^https:\/\/(x\.com|www\.reddit\.com)\//.test(c.url))body+='<a class="post" target="_blank" rel="noopener" href="'+esc(c.url)+'">'+esc(c.source)+' · 待核实引用 ↗<small>'+(c.estimated_time?'按帖子 ID 推算 '+new Date(c.estimated_time*1000).toISOString().slice(0,16).replace('T',' ')+' UTC · ':'')+esc(c.via)+'</small></a>'
 }
 }
 body+='<h3>公开记录 · UTC</h3>'+(!r.posts.length?'本轮未检索到匹配记录。':'')
 for(const p of r.posts){
 if(!/^https:\/\/(github\.com|news\.ycombinator\.com|x\.com|www\.reddit\.com|bsky\.app)\//.test(p.url))continue
 const m=p.metrics||{}
 body+=`<a class="post" href="${esc(p.url)}" target="_blank" rel="noopener"><small>${new Date(p.time*1000).toISOString().slice(0,16).replace('T',' ')} · ${esc(p.source)} · ${esc(p.author)}</small>${esc(p.title)} ↗<small>${m.before==null?'':'发布前 '+m.before+' 次　'}${[6,24,72].filter(h=>h in m).map(h=>h+'h +'+m[h]).join('　')}</small></a>`
 }
 }else body+='<p>本期未对该项目做增长复盘。</p>'
 show(body)
}
$('guide').onclick=()=>show('<h2>数据说明</h2><h3>什么是观察获星？</h3><p>按 UTC 自然日统计 GH Archive 中的公开 WatchEvent。归档可能漏记，也不扣除取消 Star。总 Star 来自采集时的 GitHub 快照。</p><h3>综合评分</h3><p>当天获星量占 55 分，新仓热度占 25 分，过去七天的增长加速程度占 20 分。历史样本不足时不计加速分。</p><h3>如何阅读复盘？</h3><p>展示最多一千条可见记录的里程碑。外部帖子和 Release 是传播线索，不能确认全网首发或渠道实际转化。公开仓库的使用条件请参阅各自许可。</p><a href="https://github.com/zhengqiuyang/HowTheyStar/blob/main/GUIDE.md">完整方法 ↗</a>')
draw()
