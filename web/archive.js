const jump=r=>'project-'+r.id+'.html'
const safe=u=>/^https:\/\/(github\.com|news\.ycombinator\.com|www\.linkedin\.com|x\.com|www\.reddit\.com|bsky\.app)\//.test(u)?esc(u):'#'
const stamp=t=>new Date(t*1000).toISOString().slice(0,16).replace('T',' ')
const elapsed=m=>{
 if(!m['1000']||!m['1'])return '尚缺记录'
 let min=Math.round((Date.parse(m['1000'].replace(' ','T')+'Z')-Date.parse(m['1'].replace(' ','T')+'Z'))/60000)
 return (min>=1440?Math.floor(min/1440)+'天 ':'')+Math.floor(min%1440/60)+'小时 '+min%60+'分'
}
function interval(m,n){
 if(!m[n]||!m[1])return "—"
 if(n===1)return "起点"
 const mins=Math.round((Date.parse(m[n].replace(' ','T')+'Z')-Date.parse(m[1].replace(' ','T')+'Z'))/60000)
 return mins<60?mins+" 分":mins<1440?(mins/60).toFixed(1)+" 时":(mins/1440).toFixed(1)+" 天"
}
const page=document.querySelector('main')
const tabs=document.querySelectorAll('.tabs a')
if(view!=='project')tabs[['weekly','growth','posts','compare','alerts','channels'].includes(view)?['','weekly','growth','posts','compare','alerts','channels'].indexOf(view):0].classList.add('current')
function frame(label,title,desc){
 page.innerHTML=`<section class="night"><div class="wrap mast"><div class="kicker">✦　${label}</div><h1>${title}</h1><p>${desc}</p></div></section><section class="wrap library" id="library"></section>`
 return $('library')
}
function postCard(p){
 const m=p.metrics||{}
 const facts=[6,24,72].filter(h=>m[h]!=null).map(h=>h+'h +'+num(m[h]))
 return `<article class="paper"><div class="line"><b class="tag">${esc(p.source)}</b><small>${p.excerpt?"节选 · ID 推算 ":""}${stamp(p.time)} UTC</small></div>
 <h3><a href="${safe(p.url)}" target="_blank" rel="noopener">${esc(p.title)} ↗</a></h3>
 <small>${esc(p.author||'未标明作者')}${p.id?' · <a href="'+jump(p)+'">'+esc(p.name)+'</a>':''}</small>
 <div class="line"><span class="muted">${m.before!=null?'帖前 '+m.before+' 次　':''}${facts.join('　')}</span>
 ${p.excerpt||['HN','Bluesky'].includes(p.source)?'<button class="copy" data-text="'+esc(p.title)+'">复制文案</button>':''}</div></article>`
}
page.addEventListener('click',async e=>{
 const btn=e.target.closest('.copy')
 if(!btn)return
 try{await navigator.clipboard.writeText(btn.dataset.text);btn.textContent='已复制'}catch{btn.textContent='请手动选择文字'}
})
if(view==='weekly'){
 const root=frame('WEEKLY  /  UTC','每周爆火项目','按周一至周日汇总入选日报当天的观察获星。未入榜日不计入，数据可能低于实际获星。')
 const weeks=Object.keys(payload.weeks).sort().reverse()
 root.innerHTML=`<div class="line"><select id="week">${weeks.map(w=>'<option value="'+w+'">'+w+' 起</option>').join('')}</select><span id="coverage"></span></div><div id="ranking"></div>`
 function rank(){
 const w=payload.weeks[$('week').value],rows=Object.values(w.totals).sort((a,b)=>b.events-a.events||b.days-a.days)
 $('coverage').textContent=`覆盖 ${w.days.length}/7 天 · ${rows.length} 个项目 · ${w.partial.length} 天缺档`
 $('ranking').innerHTML=rows.map((r,i)=>`<a href="${jump(r)}" class="weekrow"><em>${String(i+1).padStart(2,'0')}</em><div><b>${esc(r.name)}</b><div class="rail"><i style="width:${r.events/Math.max(1,rows[0].events)*100}%"></i></div><small>上榜 ${r.days} 天　单日峰值 +${num(r.peak)}</small></div><strong>+${num(r.events)}</strong></a>`).join('')
 }
 $('week').onchange=rank;rank()
}
if(view==='growth'){
 const root=frame('FIRST 1,000  /  UTC','从首星到千星','按已记录的第 1 次到第 1,000 次获星计时。取消、漏记及仓库改名可能影响时间线。')
 const reviews=payload.reviews.sort((a,b)=>span(a)-span(b))
 function span(r){const m=r.milestones;return m['1000']?Date.parse(m['1000'].replace(' ','T')+'Z')-Date.parse(m['1'].replace(' ','T')+'Z'):Infinity}
 root.innerHTML=[true,false].map(ok=>`<h2>${ok?'已观察到千星':'历史记录不足'}</h2><div class="grid">${reviews.filter(r=>!!r.milestones['1000']===ok).map(r=>`<a class="paper case" href="${jump(r)}"><small>${esc(r.name)} ↗</small><h3>${elapsed(r.milestones)}</h3><p>${esc(r.summary)}</p><div class="steps">${[1,100,500,1000].map(n=>'<b class="'+(r.milestones[n]?'done':'')+'">'+n+' ★<small>'+interval(r.milestones,n)+'</small></b>').join('')}</div></a>`).join('')}</div>`).join('')
}
if(view==='posts'){
 const root=frame('LAUNCH LIBRARY  /  UTC','历史宣传文案库','收录带原始链接的帖子标题或短摘录，包括社区转发。相同项目与链接去重，未核实引用单列在项目页。')
 root.innerHTML=`<div class="toolbar"><input type="search" id="lookup" placeholder="搜索标题、项目、发布账号" aria-label="搜索宣传文案"><select id="channel"><option value="">全部渠道</option>${[...new Set(payload.posts.map(p=>p.source))].map(s=>'<option>'+esc(s)+'</option>').join('')}</select><select id="order"><option>最新发布</option><option>最早发布</option></select><small id="amount"></small></div><div class="grid" id="hits"></div>`
 function filter(){
 const rows=payload.posts.filter(p=>(!$('channel').value||p.source===$('channel').value)&&[p.title,p.author,p.name].join(' ').toLowerCase().includes($('lookup').value.trim().toLowerCase())).sort((a,b)=>($('order').selectedIndex?1:-1)*(a.time-b.time))
 $('amount').textContent=rows.length+' 条'
 $('hits').innerHTML=rows.map(postCard).join('')||'没有匹配的文案。'
 }
 $('lookup').oninput=$('channel').onchange=$('order').onchange=filter;filter()
}
if(view==='project'){
 $('dates').insertAdjacentHTML('afterbegin','<option disabled selected>查看日报</option>')
 const {latest:r,curve:c,posts,leads,study,days}=payload
 const root=frame(esc(r.name.split('/')[0])+'　/　项目档案',name(r),esc(r.summary))
 document.querySelector('.mast').insertAdjacentHTML('beforeend',`${r.stars!=null?meta(r):''}<a href="${repo(r)}" class="primary" target="_blank" rel="noopener">GitHub ↗</a>　<button class="copy" data-text="${esc(location.href)}">复制档案链接</button>`)
 const m=c?.timeline.milestones||{}
 const daily=Object.entries(c?.timeline.daily||{}).sort()
 const peak=Math.max(1,...daily.map(d=>d[1]))
 const distribution=daily.length?'<details><summary>逐日获星 · '+daily.length+' 个有记录的日期</summary>'+daily.map(([day,n])=>'<div class="daily"><span>'+esc(day)+'</span><div class="rail"><i style="width:'+n/peak*100+'%"></i></div><b>+'+num(n)+'</b></div>').join('')+'<small>只统计当前样本，终日可能截断。</small></details>':''
 const marks=[1,10,50,100,500,1000]
 const first=posts.find(p=>p.source!=='Release')
 root.innerHTML=`<div class="duo"><div><h2>0 → 1,000 Star</h2>
 <section class="paper">${c&&series(c).length>=2?'<div class="graph">'+plot(c)+'</div>':'暂无足够的获星时间戳，未绘制曲线。'}
 <div class="line"><strong>首星到千星</strong>${m[1000]?'<a class="tag" href="compare.html?id='+r.id+'">加入对比 ↗</a>':''}<b>${elapsed(m)}</b></div>
 ${marks.map(n=>`<div class="moment"><b>${n} ★</b><span>${m[n]||'暂无记录'}</span></div>`).join('')}
 ${distribution}<small>${esc(c?.basis||'暂未采集')} · UTC · 仅展示可见记录。0 为起点示意，不推算首次净星达标时间。</small></section></div>
 <div><h2>增长复盘</h2><section class="paper"><small>${esc(payload.asof||'历史案例')}　${study?.ai_reason?esc(study?.model||'Qwen3')+' 增长假设':''}</small>
 <p>${esc((study?.analysis||'尚未完成深度复盘。').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1'))}</p>
 ${first?`<a class="tag" href="${safe(first.url)}">最早收录${first.excerpt?"（ID 推算）":""} · ${esc(first.source)} · ${stamp(first.time)} ↗</a>`:''}
 <p class="muted">同期变化不能证明引流效果。首次收录的帖子可能由第三方发布。</p>
 ${Object.entries(study?.channels||{}).map(([k,v])=>`<small>${esc(k)} · ${esc(v)}　</small>`).join('')}
 ${leads.map(l=>`<a class="post" href="${safe(l.url)}">${esc(l.source)} 待核实引用 ↗<small>${l.estimated_time?'ID 推算 '+stamp(l.estimated_time)+' UTC · ':''}${esc(l.via)}</small></a>`).join('')}
 </section>${first?'<h2>最早收录的文案</h2>'+postCard(first):''}${days.length?'<h2>上榜记录</h2><div class="paper">'+days.slice().reverse().map(([d,n])=>'<a class="line" href="'+d+'.html">'+d+' ↗<b>+'+num(n)+'</b></a>').join('')+'</div>':''}</div></div>
 ${posts.some(p=>p!==first)?'<h2>其他传播与版本记录</h2><div class="grid">'+posts.filter(p=>p!==first).map(postCard).join('')+'</div>':''}`
}

