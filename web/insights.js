const param=new URLSearchParams(location.search)
function median(list){
 const a=[...list].sort((a,b)=>a-b)
 return a.length?(a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2:null
}
if(view==='compare'){
 const root=frame('GROWTH LAB  /  01','增长曲线对比','从首条获星记录对齐，比较到达同一里程碑的时间。线段连接观察点，悬停或聚焦节点查看详情。')
 const items=payload.reviews.sort((a,b)=>a.name.localeCompare(b.name))
 const chosen=[...new Set([...(param.get('id')||'').split(','),'881458615','699532645','658928958',...items.map(r=>r.id)])].filter(id=>items.some(r=>r.id===id))
 const count=param.get('n')?Math.min(4,Number(param.get('n'))||3):3
 const colors=['#7fc9ff','#ffc467','#64e5bc','#e59bff']
 root.innerHTML=`<div class="line"><h2>对比项目</h2><button class="copy" id="permalink">复制对比链接</button></div><div class="picks">${colors.map((color,i)=>`<label style="--swatch:${color}"><select aria-label="项目 ${i+1}"><option value="">＋ 添加项目</option>${items.map(r=>`<option value="${r.id}" ${i<count&&r.id===chosen[i]?'selected':''}>${esc(r.name)}</option>`).join('')}</select></label>`).join('')}</div>
 <section class="graph"><div class="line"><strong>累计获星 / ★</strong><select id="scale" aria-label="时间坐标"><option value="log">对数时间</option><option value="linear">线性时间</option></select></div><div id="viz"></div><div id="hint" aria-live="polite"></div></section><h2>各阶段累计耗时</h2><div class="paper" id="stages"></div>`
 const picks=[...root.querySelectorAll('.picks select')]
 function compare(){
 $('permalink').disabled=!picks.some(p=>p.value)
 const selected=picks.map((p,i)=>({r:items.find(r=>r.id===p.value),color:colors[i]})).filter(x=>x.r)
 for(const p of picks)for(const option of p.options)option.disabled=!!option.value&&option.value!==p.value&&picks.some(x=>x.value===option.value)
 $('permalink').dataset.text=location.href.split('?')[0]+'?n='+selected.length+'&id='+selected.map(s=>s.r.id).join(',')
 $('permalink').textContent='复制对比链接'
 if(!selected.length){$('viz').textContent='请选择项目';$('hint').textContent=$('stages').textContent='';return}
 const curves=selected.map(({r})=>{const pts=series({timeline:r});return pts.map(([n,t])=>[n,(t-pts[0][1])/3600])})
 const max=Math.max(1,...curves.map(c=>c.at(-1)[1]))
 const log=$('scale').value==='log'
 const W=innerWidth<650?420:940
 const x=h=>50+(W-82)*(log?Math.log1p(h)/Math.log1p(max):h/max)
 const y=n=>270-n*.245
 let ticks=log?[0,1,3,6,12,24,48,96,240,720,1440,2880].filter(t=>t<max):[0,max/4,max/2,max*.75]
 let prev=-99
 ticks=ticks.filter(t=>{if(x(t)-prev<52||x(max)-x(t)<52)return false;prev=x(t);return true})
 ticks.push(max)
 $('viz').innerHTML=`<svg viewBox="0 0 ${W} 314" aria-label="以首条事件为零时的累计获星曲线">
 ${[0,250,500,750,1000].map(n=>`<text x="41" y="${y(n)+5}" text-anchor="end">${n}</text><path d="M50 ${y(n)}H${W-32}" stroke="#ffffff32" stroke-dasharray="5 5"/>`).join('')}
 ${ticks.map(t=>`<text x="${x(t)}" y="297" text-anchor="middle">${+(t>=48?t/24:t).toFixed(1)}${t>=48?'天':'h'}</text>`).join('')}
 ${curves.map((c,i)=>`<polyline fill="none" stroke="${selected[i].color}" stroke-width="3" points="${c.map(([n,h])=>x(h)+','+y(n)).join(' ')}"/>${c.map(([n,h])=>`<circle tabindex="0" data-hint="${esc(selected[i].r.name)} · ${n} ★ · ${h.toFixed(2)} 小时" fill="#102040" stroke="${selected[i].color}" stroke-width="2.5" cx="${x(h)}" cy="${y(n)}" r="4"/>`).join('')}`).join('')}</svg>`
 $('hint').textContent=log?'横轴按 log(1 + 小时) 缩放，便于比较早期增长。':'横轴为实际经过的时间。'
 $('viz').querySelectorAll('circle').forEach(el=>{el.onpointerenter=el.onfocus=el.onclick=()=>$('hint').textContent=el.dataset.hint})
 $('stages').innerHTML=selected.map(({r,color})=>`<a href="${jump(r)}" style="--swatch:${color}" class="stage"><b>${esc(r.name)} ↗</b>${[100,500,1000].map(n=>`<span><small>${n} ★</small>${n===1000?elapsed(r.milestones):interval(r.milestones,n)}</span>`).join('')}</a>`).join('')
 }
 root.onchange=compare;window.addEventListener('resize',compare);compare()
}
if(view==='alerts'){
 const root=frame('SIGNAL WATCH  /  UTC','潜力预警','从每天候选项目中寻找千星前的新项目和突然加速的仓库。信号仅用于观察，不预测未来增长。')
 const days=payload.dates
 root.innerHTML=`<div class="toolbar"><select id="day" aria-label="预警日期">${days.map(d=>'<option>'+d+'</option>').join('')}</select><select id="kind" aria-label="预警类型"><option value="">全部预警</option><option>千星前新秀</option><option>增速异常</option></select><a class="tag" href="alerts.xml">订阅 RSS ↗</a></div>
 <details><summary>触发条件与覆盖说明</summary>千星前新秀：最近 8 个 UTC 日期创建、总星 10–999、当日观察获星至少 5 次。增速异常：过去 7 天至少有 3 个完整候选日，今日获星 ≥ 10 且至少达到历史中位数的 3 倍（基数下限 1）。小时缺档日暂停。旧版日报仅回算当日精选项目。</details><p id="result"></p><div class="grid" id="signals"></div>`
 function refresh(){
 const arr=payload.alerts.filter(r=>r.date===$('day').value&&(!$('kind').value||r.tags.includes($('kind').value)))
 $('result').textContent=payload.gaps.includes($('day').value)?'归档不完整，暂停预警。':arr.length+' 个项目触发预警'
 $('signals').innerHTML=arr.map(r=>`<a class="paper case" href="${r.known?jump(r):repo(r)}"><small>${esc(r.name)} ↗</small><h3>+${r.events} <small>当日观察获星</small></h3><p>总 Star ${r.stars==null?'未知':num(r.stars)}　·　${r.base==null?'尚无充足历史样本':'近 7 日中位数 '+r.base+'（'+r.samples+' 天）'}</p><div>${r.tags.map(t=>'<b class="tag">'+esc(t)+'</b>').join(' ')}</div></a>`).join('')
 }
 root.onchange=refresh;refresh()
}
if(view==='channels'){
 const root=frame('DISTRIBUTION  /  UTC','宣传渠道统计','按外部帖子发布时间对齐获星记录。观察窗口可能重叠，结果不能视为渠道转化量或投资回报。')
 root.innerHTML=`<div class="toolbar"><select id="period" aria-label="观察窗口"><option value="6">发帖后 6 小时</option><option selected value="24">发帖后 24 小时</option><option value="72">发帖后 72 小时</option></select><select id="unit" aria-label="统计范围"><option>每个项目每渠道最早一帖</option><option>全部收录帖子</option></select></div><div id="stats" class="paper"></div><p class="muted">仅统计记录覆盖到窗口结束的帖子。样本在千星处截断，快速破千的项目可能被排除。未取得的增量不按 0 计算。点击渠道查看样本。</p><h2 id="title"></h2><div class="grid" id="samples"></div>`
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
 return `<button class="channel ${key===focus?'chosen':''}" data-source="${esc(key)}"><b>${esc(key)}</b><span>可用 ${a.length} / ${g.length} 帖 ${a.length<3?"<small>样本少</small>":""}</span><span>${new Set(g.map(p=>p.id)).size} 个项目</span><strong>中位数 ${med==null?'—':'+'+med}</strong></button>`
 }).join('')
 $('title').textContent=(focus||'')+' · 帖子明细'
 $('samples').innerHTML=(groups.get(focus)||[]).map(p=>`<div><span class="tag">${h}h · ${p.metrics?.[h]==null?'窗口不足':'+'+p.metrics[h]}</span>${postCard(p)}</div>`).join('')
 }
 $('stats').onclick=e=>{const b=e.target.closest('button');if(b){focus=b.dataset.source;redraw()}}
 root.onchange=redraw;redraw()
}
