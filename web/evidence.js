if(view==='evidence'){
 const host=frame(L('传播研究  /  证据库','LAUNCH RESEARCH  /  EVIDENCE'),L('千星之前，谁提到了它？','Who shared it before 1,000 stars?'),
  L('查看每个项目最早找到的站外帖子，对照发帖前后各 6 小时的新增 Star。同期变化不能证明帖子带来了增长。','See the earliest external post we found for each project and compare stars gained in the six hours before and after it. A change does not establish cause.'))
 host.classList.add('ev')
 const unknown=L('未标明','Unknown'), size=12
 const coverage={early:L('千星前有帖','Before 1k'),late:L('千星时或之后','At or after 1k'),none:L('未找到帖子','No post found')}
 const changes={paired:L('前后可比','Both windows'),up:L('上升','Higher'),down:L('下降','Lower'),flat:L('持平','Unchanged'),missing:L('窗口不全','Incomplete windows')}
 // The two six-hour counts may be zero. The cumulative "before" field is not a window.
 const count=x=>Number.isSafeInteger(x)&&x>=0?x:null
 const rows=payload.rows.map(r=>{
  const milestone=r.milestones[1000], end=Date.parse(milestone.replace(' ','T')+'Z')/1000
  const p=r.posts?.find(p=>p.source!=='Release'&&Number.isFinite(p.time))
  const status=!p?'none':p.time<end?'early':'late'
  const m=status==='early'?p.metrics:null, before=count(m?.before_6), after=count(m?.[6])
  const delta=before==null||after==null?null:after-before
  const change=status!=='early'?'':delta==null?'missing':delta>0?'up':delta<0?'down':'flat'
  const language=r.language||'', channel=p?.source||''
  const text=[r.name,r.i18n?.zh,r.i18n?.en,language,p?.title,p?.author,channel].join(' ').toLowerCase()
  const rank=delta!=null?0:status==='early'?1:p?2:3
  return {r,end,year:milestone.slice(0,4),language,channel,p,status,before,after,delta,change,text,rank}
 }).sort((a,b)=>a.rank-b.rank||b.end-a.end)
 const options=key=>[...new Set(rows.map(x=>x[key]).filter(Boolean))].sort().map(x=>[x,x])
 const fields=[
  ['Year',L('千星年份','Year at 1k'),options('year').reverse()],
  ['Language',L('编程语言','Language'),[...options('language'),['-',unknown]]],
  ['Channel',L('首帖渠道','Source'),options('channel')],
  ['Coverage',L('首帖时间','First post'),Object.entries(coverage)],
  ['Change',L('前后 6 小时','6h change'),Object.entries(changes)]
 ]
 const select=([id,label,items])=>`<label>${label}<select id="ev${id}"><option value="">${L('全部','All')}</option>${items.map(([k,v])=>`<option value="${esc(k)}">${esc(v)}</option>`).join('')}</select></label>`
 const sub=L('可比案例优先，同类按千星时间倒序 · UTC','Comparable cases first, then latest to 1k · UTC')
 host.innerHTML=`<div id="evSummary"></div>
  <div id="evFilters">
   <label>${L('搜索','Search')}<input type="search" id="evSearch" placeholder="${L('项目、作者或原帖','Project, author or post')}"></label>
   ${fields.map(select).join('')}
  </div>
  <div class="evTools">
   <span id="evCount" role="status"></span>
   <button id="evReset">${L('重置','Reset')}</button>
   <button id="evExport"><svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>${L('导出 CSV','Export CSV')}</button>
  </div>
  <div class="evTable">
   <div class="evRow evHead" aria-hidden="true"><span>${L('项目 / 千星日期','Repository / Date at 1k')}</span><span>${L('最早找到的外部帖子','Earliest external post found')}</span><span>${L('前 6h → 后 6h · 新增 Star','Stars gained · 6h before → after')}</span><span>${L('相似项目','Similar cases')}</span></div>
   <div id="evResults"></div>
  </div>
  <div class="pager"><button id="evPrev">← ${L('上一页','Previous')}</button><span id="evPage"></span><button id="evNext">${L('下一页','Next')} →</button></div>
  <details class="evNotes"><summary>${L('统计口径与限制','How to read these numbers')}</summary>
   <p>${L('只收录达到千星的项目，按第 1,000 颗 Star 的 UTC 时间分年。首帖指我们能查到的最早站外帖子，排除 GitHub Releases，可能由第三方发布。未找到帖子也可能是渠道覆盖有限。','Only projects reaching 1,000 stars are included. Years use the UTC date of the 1,000th star. We take the earliest indexed external post, excluding GitHub Releases. It can come from a third party. Coverage varies by platform.')}</p>
   <p>${L('首帖须早于第 1,000 颗 Star。可比率与 Hacker News 占比均以千星前有帖的项目为分母。仅当两个窗口都有记录时计算差值（后 6 小时减前 6 小时）。破折号表示缺测。','Only posts strictly before the 1,000th star count toward coverage. Comparability and Hacker News shares use this subset. We subtract stars gained in the six hours before a post from those in the six hours after, only when both counts are known. A dash indicates missing data.')}</p>
  </details>`

 function summary(list){
  const early=list.filter(x=>x.status==='early'), paired=early.filter(x=>x.delta!=null)
  const hn=early.filter(x=>x.channel==='HN').length
  const ratio=(title,n,total)=>`<div class="evStat"><span>${title}</span><div><strong>${total?(100*n/total).toFixed(1)+'%':'—'}</strong> <small>${num(n)} / ${num(total)}</small></div>
   <div class="evRail"><i style="width:${total?100*n/total:0}%"></i></div></div>`
  const parts=['up','flat','down'].map(key=>[key,paired.filter(x=>x.change===key).length])
  $('evSummary').innerHTML=
   ratio(L('千星前首帖覆盖率','Posts before 1k'),early.length,list.length)+
   ratio(L('其中前后 6h 可比','With both 6h windows'),paired.length,early.length)+
   ratio(L('其中 Hacker News 占比','Share on Hacker News'),hn,early.length)+
   `<div class="evStat evSplit"><span>${L('可比项目的新增 Star 变化','Change in stars gained')}</span>
   <div>${parts.map(([k,n])=>`<span class="ev-${k}">${changes[k]} <b>${n}</b></span>`).join('')}</div>
   <div class="evRail">${parts.map(([k,n])=>`<i class="ev-${k}" style="flex:${n}"></i>`).join('')}</div></div>`
 }

 const original=p=>safe(p.url)==='#'?esc(p.title):`<a href="${safe(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.title||L('查看原帖','Open post'))} ↗</a>`
 function renderRow({r,p,language,channel,status,before,after,delta,change}){
  const url='match.html?repo='+r.name.split('/').map(encodeURIComponent).join('/')
  const title=r.i18n?.[L('zh','en')]||''
  return `<article class="evRow">
   <div><h3><a href="${esc(jump(r))}">${esc(r.name)}</a></h3>
    <small>${language?esc(language)+' · ':''}${L('千星 ','1k ')}${esc(r.milestones[1000].slice(0,10))} · ${interval(r.milestones,1000)}</small>
    ${title?`<p title="${esc(title)}">${esc(title)}</p>`:''}</div>
   <div class="evPost">${p?`<small><b>${esc(channel||unknown)}</b> · ${p.author?esc(p.author)+' · ':''}${stamp(p.time)}${p.excerpt?L('（估算）',' (est.)'):''}${status==='late'?' · '+coverage.late:''}</small>
     ${original(p)}`:`<small>${coverage.none}</small>`}</div>
   <div class="evCounts">${status==='early'?`<div><span class="evMobile">${L('前 6h → 后 6h','6h before → after')}</span>
    <b>${before??'—'} <i>→</i> ${after??'—'}</b>
    <span class="ev-${change}">${delta==null?changes.missing:(delta>0?'+':'')+delta+' ★'}</span></div>`:`<small>${L('无千星前首帖','No post before 1k')}</small>`}</div>
   <a class="evMatch" href="${esc(url)}">${L('匹配案例','Find matches')} →</a>
  </article>`
 }
 const controls=['Search',...fields.map(x=>x[0])].map(id=>$('ev'+id))
 for(const el of controls){
  const value=qs.get(el.id.slice(2).toLowerCase())
  if(value&&(el.tagName==='INPUT'||[...el.options].some(opt=>opt.value===value)))el.value=value
 }
 let filtered=[], index=Math.max(0,(parseInt(qs.get('page'),10)||1)-1)
 function render(){
  const pages=Math.ceil(filtered.length/size)
  index=Math.max(0,Math.min(index,pages-1))
  $('evCount').innerHTML=`<b>${num(filtered.length)} ${L('个项目','projects')}</b> <small>${sub}</small>`
  $('evExport').disabled=!filtered.length
  $('evResults').innerHTML=filtered.slice(index*size,(index+1)*size).map(renderRow).join('')||
   `<p class="evEmpty">${L('没有匹配项目，请调整筛选条件。','No matches. Try changing the filters.')}</p>`
  $('evPrev').disabled=!index
  $('evNext').disabled=index+1>=pages
  $('evPage').textContent=`${pages?index+1:0} / ${pages}`
  const url=new URL(location.href)
  for(const el of controls){
   const key=el.id.slice(2).toLowerCase()
   if(el.value)url.searchParams.set(key,el.value)
   else url.searchParams.delete(key)
  }
  if(index)url.searchParams.set('page',index+1)
  else url.searchParams.delete('page')
  if(url.href!==location.href)history.replaceState(null,'',url)
 }
 function filter(){
  const [query,year,language,channel,status,change]=controls.map(el=>el.value.trim())
  filtered=rows.filter(x=>(!year||x.year===year)&&(!language||(x.language||'-')===language)&&
   (!channel||x.channel===channel)&&(!status||x.status===status)&&
   (!change||(change==='paired'?x.delta!=null:x.change===change))&&x.text.includes(query.toLowerCase()))
  summary(filtered)
  render()
 }
 for(const el of controls)el.addEventListener(el.id==='evSearch'?'input':'change',()=>{index=0;filter()})
 $('evReset').onclick=()=>{controls.forEach(el=>el.value='');index=0;filter()}
 for(const [id,step] of [['evPrev',-1],['evNext',1]])$(id).onclick=()=>{
  index+=step
  render()
  $('evCount').scrollIntoView({block:'start'})
 }

 // Quote every field and neutralize spreadsheet formulas in external text.
 function csvCell(value){
  let v=String(value??'').replace(/[\u0000-\u001f]/g,' ')
  if(typeof value==='string'&&/^\s*[=+\-@＝＋－＠]/u.test(v))v="'"+v
  return '"'+v.replaceAll('"','""')+'"'
 }
 $('evExport').onclick=()=>{
  const fields=['repo','language','first_star_utc','star_1000_utc','post_status','source','post_utc','estimated','match_basis','author','title','url','linked_url','before_6h','after_6h','delta_6h']
  const lines=filtered.map(({r,p,language,status,channel,before,after,delta})=>[
   r.name,language,r.milestones[1],r.milestones[1000],status,channel,p?new Date(p.time*1000).toISOString():'',
   p?!!p.excerpt:'',p?.match_basis,p?.author,p?.title,p&&safe(p.url)!=='#'?p.url:'',p?.linked_url,before,after,delta])
  const csv=[fields,...lines].map(line=>line.map(csvCell).join(',')).join('\r\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}))
  a.download='HowTheyStar-evidence.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 filter()
}
