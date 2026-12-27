const safe=u=>/^https:\/\/(github\.com|openai\.com|news\.ycombinator\.com|www\.linkedin\.com|x\.com|www\.reddit\.com|bsky\.app)\//.test(u)?esc(u):'#'
function frame(label,title,desc){
 page.innerHTML=`<section class="mast"><div class="eyebrow">${label}</div><h1>${title}</h1><p>${desc}</p></section><section class="library" id="library"></section>`
 return $('library')
}
function postCard(p){
 const m=p.metrics||{}
 const basis={
  github_repo:L('仓库链接','Repository URL'),github_subpath:L('仓库子路径','Repository subpage'),
  github_alias:L('历史仓库地址','Former repository URL'),github_pages:L('项目页面','Project page'),
  project_site:L('项目官网','Project website')
 }
 const attribution=p.announcement?L('官方公告链接','Announcement link'):basis[p.match_basis]
 const note=p.source==='Release'?L('版本公告','Release'):attribution||L('公开记录','Public record')
 const facts=[6,24,72].filter(h=>m[h]!=null).map(h=>h+'h +'+num(m[h]))
 return `<article class="paper post"><div class="line"><b class="tag">${esc(p.source)}</b><small>${p.excerpt?L('节选 · ID 推算 ','Excerpt · estimated '):''}${stamp(p.time)} UTC</small></div>
 <small>${esc(note)}${p.source!=='Release'?L(' · 未确认作者首发',' · Author launch unconfirmed'):''}</small>
 <h3><a href="${safe(p.url)}" target="_blank" rel="noopener">${esc(p.title)} ↗</a></h3>
 <small>${esc(p.author||L('未标明作者','Unknown author'))}${p.id?' · <a href="'+jump(p)+'">'+esc(p.name)+'</a>':''}</small>
 ${p.linked_url&&safe(p.linked_url)!=='#'?`<small><a href="${safe(p.linked_url)}" target="_blank" rel="noopener noreferrer">${L('原帖指向的 GitHub 页面','GitHub page linked in the post')} ↗</a></small>`:''}
 ${p.announcement?`<small><a href="${safe(p.announcement)}" target="_blank" rel="noopener">${L('原帖引用的官方公告','Official announcement linked in the post')} ↗</a></small>`:''}
 <div class="line"><span class="muted">${m.before!=null?L('帖前 ','Before ')+m.before+' ★　':''}${facts.join('　')}</span>
 ${p.excerpt||['HN','Bluesky'].includes(p.source)?'<button class="copy" data-text="'+esc(p.title)+'">'+L('复制文案','Copy text')+'</button>':''}</div></article>`
}
page.addEventListener('click',async e=>{
 const btn=e.target.closest('.copy')
 if(!btn)return
 const label=btn.textContent
 try{await navigator.clipboard.writeText(btn.dataset.text);btn.textContent=L('已复制','Copied')}catch{btn.textContent=L('请手动复制','Copy manually')}
 setTimeout(()=>btn.textContent=label,1700)
})
if(view==='weekly'){
 const root=frame(L('发现 / 周一至周日','EXPLORE / MON–SUN'),caption,L('仅合计入选日报当天的观察获星。未入榜日不计入。','Counts include only the days each project appeared in our daily picks.'))
 const weeks=Object.keys(payload.weeks).sort().reverse()
 root.innerHTML=`<div class="line"><select id="week" aria-label="${L('周','Week')}">${weeks.map(w=>'<option value="'+w+'">'+w+' →</option>').join('')}</select><span id="coverage"></span></div><div id="ranking"></div>`
 function rank(){
 const w=payload.weeks[$('week').value],rows=Object.values(w.totals).sort((a,b)=>b.events-a.events||b.days-a.days)
 $('coverage').textContent=`${w.days.length}/7 ${L('天','days')} · ${rows.length} ${L('个项目','projects')} · ${w.partial.length} ${L('天缺档','incomplete days')}`
 $('ranking').innerHTML=rows.map((r,i)=>`<a href="${jump(r)}" class="weekrow"><em>${String(i+1).padStart(2,'0')}</em><div><b>${esc(r.name)}</b><div class="rail"><i style="width:${r.events/Math.max(1,rows[0].events)*100}%"></i></div><small>${r.days} ${L('天上榜　单日峰值','appearances · Daily peak')} +${num(r.peak)}</small></div><strong>+${num(r.events)}</strong></a>`).join('')
 }
 $('week').onchange=rank;rank()
}
if(view==='growth'){
 const root=frame(L('增长研究 / 案例档案','RESEARCH / ARCHIVE'),L('从首星到千星','The first 1,000 stars'),L('以第一条可见记录为起点，比较不同项目跨越里程碑的节奏。改名、取消和缺档会影响结果。','Explore the pace from the first observed star to the thousandth. Renames, unstars and archive gaps can affect timing.'))
 document.querySelector('.mast').insertAdjacentHTML('beforeend',`<div class="actions"><a class="tag" href="evidence.html">${L('核对传播证据','Review evidence')} ↗</a><a href="compare.html">${L('曲线对比','Compare')} ↗</a></div>`)
 const reviews=payload.reviews
 function span(r){const m=r.milestones;return m['1000']?Date.parse(m['1000'].replace(' ','T')+'Z')-Date.parse(m['1'].replace(' ','T')+'Z'):Infinity}
 root.innerHTML=`<div class="toolbar"><input type="search" id="caseInput" placeholder="${L('搜索名称、作者、用途','Name, author or use case')}"><select id="scope" aria-label="${L('覆盖','Coverage')}"><option>${L('千星案例','Complete')} (${stats.cases})</option><option>${L('历史不足','Partial')} (${reviews.length-stats.cases})</option></select><select id="pace" aria-label="${L('排序','Order')}"><option>${L('最快破千','Fastest')}</option><option>${L('最近破千','Most recent')}</option><option>A – Z</option></select></div><div id="cases"></div>`
 function browse(){
 const rows=reviews.filter(r=>Boolean(r.milestones[1000])===!$('scope').selectedIndex&&(r.name+' '+intro(r)).toLowerCase().includes($('caseInput').value.trim().toLowerCase()))
 const order=$('pace').selectedIndex
 rows.sort((a,b)=>order===0?span(a)-span(b):order===1?(b.milestones[1000]||'').localeCompare(a.milestones[1000]||''):a.name.localeCompare(b.name))
 paginate(rows,$('cases'),r=>`<a class="paper case" href="${jump(r)}"><div class="line"><b>${esc(r.name)} ↗</b><small>${r.milestones[1000]?.slice(0,10)||''}</small></div><h3>${r.milestones[1000]?elapsed(r.milestones):L('记录不足','Partial records')}</h3><p>${intro(r)}</p><div class="steps">${[1,100,500,1000].map(n=>'<b class="'+(r.milestones[n]?'done':'')+'">'+n+' ★<small>'+interval(r.milestones,n)+'</small></b>').join('')}</div></a>`)
 }
 $('caseInput').oninput=$('scope').onchange=$('pace').onchange=browse;browse()
}
if(view==='posts'){
 const root=frame(L('增长研究 / 原帖档案','RESEARCH / SOURCE MATERIAL'),caption,L('按项目和链接去重，保留原帖语言。这里也包含社区转发，不能据此确认作者首发。','Original titles and excerpts, deduplicated per repository and URL. Community shares are included.'))
 root.innerHTML=`<div class="toolbar"><input type="search" id="lookup" placeholder="${L('搜索标题、项目、发布账号','Title, project or author')}"><select id="channel" aria-label="${L('渠道','Channel')}"><option value="">${L('全部渠道','All channels')}</option>${[...new Set(payload.posts.map(p=>p.source))].map(s=>'<option>'+esc(s)+'</option>').join('')}</select><select id="order" aria-label="${L('排序','Order')}"><option>${L('最新发布','Newest')}</option><option>${L('最早发布','Oldest')}</option></select><small id="amount"></small></div><div id="hits"></div>`
 function filter(){
 const rows=payload.posts.filter(p=>(!$('channel').value||p.source===$('channel').value)&&[p.title,p.author,p.name].join(' ').toLowerCase().includes($('lookup').value.trim().toLowerCase())).sort((a,b)=>($('order').selectedIndex?1:-1)*(a.time-b.time))
 $('amount').textContent=rows.length+L(' 条',' results')
 paginate(rows,$('hits'),postCard)
 }
 $('lookup').oninput=$('channel').onchange=$('order').onchange=filter;filter()
}
if(view==='project'){
 const {latest:r,curve:c,posts,leads,study,days,research}=payload
 const root=frame(esc(r.name.split('/')[0])+' / '+L('项目档案','PROFILE'),name(r),intro(r))
 document.querySelector('.mast').insertAdjacentHTML('beforeend',`<div class="actions"><a href="${matchUrl(r)}" class="primary">${L('找相似项目','Find peers')} ${icon('arrow')}</a><a href="${repo(r)}" target="_blank" rel="noopener">GitHub ↗</a><button class="copy" data-text="${esc(location.href)}">${L('复制档案链接','Copy profile link')}</button>${r.stars!=null?`<small>★ ${num(r.stars)} · ${num(r.forks)} forks · ${esc(r.snapshot?.slice(0,10))}</small>`:''}<small>${esc(r.language||'')} ${esc(r.license==='未确认'?'':r.license)}</small></div>`)
 const m=c?.timeline.milestones||{}
 const daily=Object.entries(c?.timeline.daily||{}).sort()
 const peak=Math.max(1,...daily.map(d=>d[1]))
 const distribution=daily.length?'<details><summary>'+L('逐日获星','Daily breakdown')+' · '+daily.length+L(' 天',' days')+'</summary>'+daily.map(([d,n])=>'<div class="daily"><span>'+esc(d)+'</span><div class="rail"><i style="width:'+n/peak*100+'%"></i></div><b>+'+num(n)+'</b></div>').join('')+'<small>'+L('仅含有记录的日期，末日可能截断。','Only days with events are shown. The last day may be partial.')+'</small></details>':''
 const first=posts.find(p=>p.source!=='Release')
 const status={'请求失败':'Failed','公开引用':'References only','完成':'Checked','近期搜索':'Recent search'}
 const notes=research[L('zh','en')]
 root.innerHTML=`<div class="duo"><section><h2>${L('千星时间线','Star timeline')}</h2>
 <div class="paper">${c&&series(c).length>=2?'<div class="graph dark">'+plot(c)+'</div>':L('暂无足够的获星时间戳。','Too few timestamped observations.')}
 <div class="line"><strong>${L('首星到千星','Time to 1k')}</strong>${m[1000]?'<a class="tag" href="compare.html?id='+r.id+'">'+L('加入对比','Compare')+' ↗</a>':''}<b>${elapsed(m)}</b></div>
 ${[1,10,50,100,500,1000].map(n=>`<div class="moment"><b>${n} ★</b><span>${m[n]||'—'}</span></div>`).join('')}
 ${distribution}<small>${esc((c?.basis||'—').replace('公开获星事件',L('公开获星事件','WatchEvents')).replace('仍保留的 Star 时间戳',L('仍保留的 Star 时间戳','surviving stars')))} · UTC · ${L('可见样本，非净星里程碑','Observed events, not net stars')}</small></div>
 ${days.length?'<h2>'+L('上榜记录','Daily appearances')+'</h2><div class="paper">'+days.slice().reverse().map(([d,n])=>'<a class="line" href="'+d+'.html#today">'+d+' ↗<b>+'+num(n)+'</b></a>').join('')+'</div>':''}</section>
 <section><h2>${L('增长复盘','Growth analysis')}</h2><div class="paper notes">${notes.map(n=>`<h3>${esc(n.title)}</h3><p>${esc(n.body)}</p>`).join('')}
 ${!en&&study?.ai_reason?`<h3>${esc(study.model||'Qwen3')} · 模型推测</h3><p>${esc(study.ai_reason)}</p>`:''}
 ${Object.entries(study?.channels||{}).map(([k,v])=>`<small>${esc(k)} · ${esc(en?status[v]||v:v)}　</small>`).join('')}
 ${leads.map(l=>`<a class="post" href="${safe(l.url)}">${esc(l.source)} ${L('待核实引用','Unverified reference')} ↗<small>${l.estimated_time?L('ID 推算 ','Estimated ')+stamp(l.estimated_time)+' UTC · ':''}${esc(l.via)}</small></a>`).join('')}</div>
 ${first?'<h2>'+L('最早收录的文案','Earliest indexed post')+'</h2>'+postCard(first):''}</section></div>
 ${posts.some(p=>p!==first)?'<h2>'+L('其他传播与版本记录','Other posts & releases')+'</h2><div class="grid">'+posts.filter(p=>p!==first).map(postCard).join('')+'</div>':''}`
}
if(view==='experiment'){
 const e=payload.experiment,first=e.snapshots[0],last=e.snapshots.at(-1)
 const root=frame(L('实验室 / 自我追踪','LAB / SELF-TRACKING'),L('HowTheyStar 公开实验','HowTheyStar in public'),L('我们也追踪自己。以第一次真实快照为基线，观察发布后 7 天和 30 天的净变化。缺失日期不补零。','We track our own repository from its first real snapshot. The 7-day and 30-day checkpoints measure net growth. Missing dates stay blank.'))
 root.innerHTML=`<section class="experiment dark"><div class="eyebrow">${esc(e.repo)}　/　${last.date} UTC</div>
 <div class="counters">${[[last.stars,'Star'],[last.forks,'Fork'],[last.stars-first.stars,L('净增 Star','Net stars')],[e.events.length,L('版本记录','Tracked versions')]].map(([n,k])=>`<div><b>${num(n)}</b>${k}</div>`).join('')}</div>
 <div class="actions"><a class="primary" href="${gh}">GitHub ↗</a><a href="${gh}/blob/main/EXPERIMENT.md">${L('实验协议','Protocol')} ↗</a><a href="experiment.json">JSON ↗</a></div></section>
 <div class="duo"><section><h2>${L('观测计划','Checkpoints')}</h2><div class="paper"><div class="moment">${first.date} · ${L('基线','Baseline')}<b>${first.stars} ★</b></div>${e.checkpoints.map(c=>`<div class="moment">${c.date} · D+${c.days}<b>${c.net_stars??(c.status==='pending'?L('等待观测','Pending'):L('缺测','Missing'))}</b></div>`).join('')}<p>${L('没有记录到宣传来源时，不将新增 Star 归给某次部署。','A deployment alone does not establish where new stars came from.')}</p></div>
 <h2>${L('Star 快照','Star snapshots')}</h2><div class="paper">${e.snapshots.slice().reverse().map(s=>`<div class="moment">${esc(s.observed_at.replace('T',' ').slice(0,16))} UTC<b>${num(s.stars)} ★</b></div>`).join('')}</div></section>
 <section><h2>${L('已验证部署','Verified deployments')}</h2><div class="paper">${e.events.slice().reverse().map(r=>`<a href="${safe(r.url)}" class="moment">${esc(r.date)}<b>${esc(r.version)} ↗</b></a>`).join('')}</div>
 <h2>${L('首次观察到的里程碑','First observed milestones')}</h2><div class="paper">${[1,10,50,100,500,1000].map(n=>`<div class="moment"><b>${n} ★</b>${e.milestones.find(m=>m.stars===n)?.observed_at?.slice(0,10)||'—'}</div>`).join('')}</div></section></div>`
}
