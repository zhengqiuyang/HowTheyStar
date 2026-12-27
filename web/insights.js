const param = new URLSearchParams(location.search)

function median(list){
 const a = [...list].sort((a,b)=>a-b)
 return a.length ? (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2 : null
}

if(view==='compare'){
 const root = frame(L('增长研究  /  01','GROWTH LAB  /  01'),L('增长曲线对比','Compare growth'),
  L('从各项目的首条获星记录起算。折线连接已知里程碑，点选节点查看耗时。',
    'Each line starts at the first recorded star and connects observed milestones. Select a point to see elapsed time.'))
 const items = payload.reviews.sort((a,b)=>a.name.localeCompare(b.name))
 const chosen = [...new Set([...(param.get('id')||'').split(','),'881458615','699532645','658928958',...items.map(r=>r.id)])]
  .filter(id=>items.some(r=>r.id===id))
 const count = Math.min(4,Math.max(1,Number(param.get('n'))||3))
 const colors = ['#ffce80','#9c96ff','#57dfca','#ed87bd']
 const copyText = L('复制对比链接','Copy comparison link')
 root.innerHTML = `<div class="line">
  <h2>${L('对比项目','Projects')}</h2>
  <button class="copy" id="permalink">${copyText}</button>
 </div>
 <div class="picks">${colors.map((color,i)=>`<label style="--swatch:${color}">
  <select aria-label="${L('项目','Project')} ${i+1}">
   <option value="">＋ ${L('添加项目','Add project')}</option>
   ${items.map(r=>`<option value="${esc(r.id)}" ${i<count&&r.id===chosen[i]?'selected':''}>${esc(r.name)}</option>`).join('')}
  </select>
 </label>`).join('')}</div>
 <section class="graph">
  <div class="line">
   <strong>${L('累计获星','Cumulative stars')} / ★</strong>
   <select id="scale" aria-label="${L('时间坐标','Time scale')}">
    <option value="log">${L('对数时间','Log time')}</option>
    <option value="linear">${L('线性时间','Linear time')}</option>
   </select>
  </div>
  <div id="viz"></div><div id="hint" aria-live="polite"></div>
 </section>
 <h2>${L('各阶段累计耗时','Time to each milestone')}</h2>
 <div class="paper" id="stages"></div>`
 const picks = [...root.querySelectorAll('.picks select')]
 function compare(){
  const selected = picks.map((p,i)=>({r:items.find(r=>r.id===p.value),color:colors[i]})).filter(x=>x.r)
  for(const p of picks){
   for(const option of p.options){
    option.disabled = !!option.value && option.value!==p.value && picks.some(x=>x.value===option.value)
   }
  }
  const share = new URL(location.href)
  share.searchParams.set('n',selected.length)
  share.searchParams.set('id',selected.map(s=>s.r.id).join(','))
  share.searchParams.set('lang',en?'en':'zh')
  share.searchParams.set('scale',$('scale').value)
  $('permalink').disabled = selected.length===0
  $('permalink').dataset.text = share.href
  $('permalink').textContent = copyText
  if(!selected.length){
   $('viz').textContent = L('请选择项目','Select a project to begin.')
   $('hint').textContent = $('stages').textContent = ''
   return
  }
  const curves = selected.map(({r})=>{
   const pts = series({timeline:r})
   return pts.map(([n,t])=>[n,(t-pts[0][1])/3600])
  })
  const max = Math.max(1,...curves.map(c=>c.at(-1)[1]))
  const log = $('scale').value==='log'
  const W = innerWidth<650?420:940
  const x = h=>50+(W-82)*(log?Math.log1p(h)/Math.log1p(max):h/max)
  const y = n=>270-n*.245
  let ticks = log?[0,1,3,6,12,24,48,96,240,720,1440,2880].filter(t=>t<max):[0,max/4,max/2,max*.75]
  let prev = -99
  ticks = ticks.filter(t=>{
   if(x(t)-prev<52 || x(max)-x(t)<52)return false
   prev=x(t)
   return true
  })
  ticks.push(max)
  $('viz').innerHTML = `<svg viewBox="0 0 ${W} 314" aria-label="${L('以首条记录为起点的累计获星曲线','Cumulative stars since the first observed event')}">
   ${[0,250,500,750,1000].map(n=>`<text x="41" y="${y(n)+5}" text-anchor="end">${n}</text><path d="M50 ${y(n)}H${W-32}" stroke="#35384f" stroke-dasharray="5 5"/>`).join('')}
   ${ticks.map(t=>`<text x="${x(t)}" y="297" text-anchor="middle">${+(t>=48?t/24:t).toFixed(1)}${t>=48?L('天','d'):L('时','h')}</text>`).join('')}
   ${curves.map((c,i)=>`<polyline fill="none" stroke="${selected[i].color}" stroke-width="3" points="${c.map(([n,h])=>x(h)+','+y(n)).join(' ')}"/>
    ${c.map(([n,h])=>{
     const hint = `${esc(selected[i].r.name)} · ${n} ★ · ${h.toFixed(2)} ${L('小时','h')}`
     return `<circle tabindex="0" aria-label="${hint}" data-hint="${hint}" fill="#121422" stroke="${selected[i].color}" stroke-width="2.5" cx="${x(h)}" cy="${y(n)}" r="4"/>`
    }).join('')}`).join('')}</svg>`
  $('hint').textContent = log
   ? L('横轴按 log(1 + 小时) 缩放，便于比较早期增长。','The log(1 + hours) scale gives more space to early growth.')
   : L('横轴为实际经过的时间。','Equal distances represent equal periods of time.')
  $('viz').querySelectorAll('circle').forEach(el=>{
   el.onpointerenter=el.onfocus=el.onclick=()=>$('hint').textContent=el.dataset.hint
  })
  $('stages').innerHTML = selected.map(({r,color})=>`<a href="${jump(r)}" style="--swatch:${color}" class="stage">
    <b>${esc(r.name)} ↗</b>
    ${[100,500,1000].map(n=>`<span><small>${n} ★</small>${n===1000?elapsed(r.milestones):interval(r.milestones,n)}</span>`).join('')}
  </a>`).join('')
 }
 if(param.get('scale')==='linear')$('scale').value='linear'
 root.onchange=compare
 window.addEventListener('resize',compare)
 compare()
}

if(view==='alerts'){
 const root = frame(L('每日信号  /  UTC','SIGNAL WATCH  /  UTC'),L('潜力预警','Growth alerts'),
  L('追踪未满千星的新项目和增速突变的仓库。每日信号只反映历史记录，无法预测未来增长。',
    'Follow new projects under 1,000 stars and sudden jumps in activity. These daily signals cannot predict future growth.'))
 const tags = new Map([['千星前新秀',L('千星前新秀','Rising under 1k')],['增速异常',L('增速异常','Growth spike')]])
 root.innerHTML = `<div class="toolbar">
  <select id="day" aria-label="${L('预警日期','Alert date')}">${payload.dates.map(d=>'<option>'+esc(d)+'</option>').join('')}</select>
  <select id="kind" aria-label="${L('预警类型','Alert type')}">
   <option value="">${L('全部预警','All alerts')}</option>
   ${[...tags].map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}
  </select>
  <a class="tag" href="alerts.xml">${L('订阅 RSS','Subscribe via RSS')} ↗</a>
 </div>
 <details>
  <summary>${L('触发条件与覆盖说明','How alerts work')}</summary>
  <p>${L('千星前新秀须在最近 8 个 UTC 日期内创建，总星数为 10–999，且当日观察到至少 5 次获星。',
    'Rising under 1k covers projects created in the last eight UTC calendar days with 10–999 total stars and at least five observed stars that day.')}</p>
  <p>${L('增速异常要求前 7 天有至少 3 个完整候选日，当日获星至少 10 次且达到历史中位数的 3 倍，中位数不足 1 时按 1 计算。',
    'A growth spike requires at least three complete candidate days in the previous week. The daily count must reach 10 and triple the median of those days. Medians below one are rounded up to one.')}</p>
  <p>${L('缺少小时归档时暂停预警。旧版日报只回算当日精选项目。',
    'Alerts pause when hourly archives are missing. For older reports only featured projects were assessed.')}</p>
 </details><p id="result" aria-live="polite"></p><div class="grid" id="signals"></div>`
 function refresh(){
  const arr = payload.alerts.filter(r=>r.date===$('day').value&&(!$('kind').value||r.tags.includes($('kind').value)))
  $('result').textContent = payload.gaps.includes($('day').value)
   ? L('归档不完整，暂停预警。','Alerts paused for this date due to missing archives.')
   : L(arr.length+' 个项目触发预警',arr.length===1?'1 project flagged':arr.length+' projects flagged')
  $('signals').innerHTML = arr.map(r=>`<a class="paper case" href="${r.known?jump(r):repo(r)}">
   <small>${esc(r.name)} ↗</small>
   <h3>+${num(r.events)} <small>${L('当日观察获星','observed that day')}</small></h3>
   <p>${L('总星数','Total stars')} ${r.stars==null?L('未知','unknown'):num(r.stars)} · ${r.base==null
    ? L('历史样本不足','Insufficient history')
    : L('近 7 日中位数 '+r.base+'（'+r.samples+' 天）','7-day median '+r.base+' ('+r.samples+' days)')}</p>
   <div>${r.tags.map(t=>'<b class="tag">'+esc(tags.get(t)||t)+'</b>').join(' ')}</div></a>`).join('')
 }
 root.onchange=refresh
 refresh()
}

if(view==='channels'){
 const root = frame(L('传播观察  /  UTC','DISTRIBUTION  /  UTC'),L('宣传渠道统计','Channel activity'),
  L('从帖文发布时间开始统计获星。多个帖子的观察期可能重叠，无法由此推算转化量或投资回报。',
   'Compare stars recorded after publication. Overlapping time windows prevent attribution of conversions or financial returns.'))
 root.innerHTML = `<div class="toolbar">
  <a href="evidence.html" class="tag">${L('对照帖前帖后 6 小时','Compare before and after')} ↗</a>
  <select id="period" aria-label="${L('观察窗口','Observation window')}">
   ${[6,24,72].map(h=>`<option value="${h}" ${h===24?'selected':''}>${L('发帖后 '+h+' 小时',h+' hours after posting')}</option>`).join('')}
  </select>
  <select id="unit" aria-label="${L('统计范围','Post selection')}">
   <option>${L('每个项目每渠道最早一帖','First post per project on each channel')}</option>
   <option>${L('全部收录帖子','All indexed posts')}</option>
  </select>
 </div><div id="stats" class="paper"></div>
 <p class="muted">${L('中位数仅包含记录覆盖至窗口结束的帖子。千星截断可能排除快速破千的项目，缺失增量不按零计算。选择渠道查看样本。',
 'Medians include only posts with data through the end of the window. The 1,000-star cutoff can exclude fast-growing projects. Missing counts are omitted. Select a channel to inspect the posts.')}</p>
 <h2 id="title"></h2><div class="grid" id="samples"></div>`
 let focus='HN'
 function redraw(){
  const groups=new Map(),h=$('period').value
  for(const p of [...payload.posts].sort((a,b)=>a.time-b.time)){
   if(!groups.has(p.source))groups.set(p.source,[])
   const g=groups.get(p.source)
   if($('unit').selectedIndex===0&&g.some(v=>v.id===p.id))continue
   g.push(p)
  }
  if(!groups.has(focus))focus=groups.keys().next().value
  $('stats').innerHTML=[...groups].map(([key,g])=>{
   const a=g.map(p=>p.metrics?.[h]).filter(Number.isFinite)
   const med=median(a)
   const size=new Set(g.map(p=>p.id)).size
   return `<button class="channel ${key===focus?'chosen':''}" aria-pressed="${key===focus}" data-source="${esc(key)}">
    <b>${esc(key)}</b>
    <span>${L('可用 '+a.length+' / '+g.length+' 帖',a.length+' / '+g.length+' usable')} ${a.length<3?'<small>'+L('样本少','Small sample')+'</small>':''}</span>
    <span>${L(size+' 个项目',size===1?'1 project':size+' projects')}</span>
    <strong>${L('中位数','Median')} ${med==null?'—':'+'+med}</strong></button>`
  }).join('')
  $('title').textContent=focus?focus+L(' · 帖子明细',' · Posts'):L('暂无匹配的帖子','No matching posts')
  $('samples').innerHTML=(groups.get(focus)||[]).map(p=>`<div>
   <span class="tag">${h}${L(' 小时','h')} · ${p.metrics?.[h]==null?L('窗口不足','Incomplete window'):'+'+p.metrics[h]}</span>
   ${postCard(p)}</div>`).join('')
 }
 $('stats').onclick=e=>{
  const b=e.target.closest('button')
  if(b){focus=b.dataset.source;redraw()}
 }
 root.onchange=redraw
 redraw()
}
