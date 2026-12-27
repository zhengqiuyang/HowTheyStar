'use strict'
const $=id=>document.getElementById(id)
const payload=JSON.parse($('data').textContent)
const {projects=[],dates,date,view,stats}=payload
const page=document.querySelector('main')
const qs=new URLSearchParams(location.search)
let lang=qs.get('lang')
try{lang=lang||localStorage.getItem('lang')}catch{}
const en=lang==='en', L=(zh,english)=>en?english:zh
document.documentElement.lang=L('zh-CN','en')
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num=n=>Number(n).toLocaleString('en-US')
const name=r=>esc(r.name.split('/')[1])
const repo=r=>'https://github.com/'+r.name.split('/').map(encodeURIComponent).join('/')
const jump=r=>'project-'+r.id+'.html'
const intro=r=>esc(r.i18n?.[L('zh','en')]||r.summary)
const time=t=>new Date(t*1000).toISOString().slice(5,16).replace('T',' ')
const stamp=t=>new Date(t*1000).toISOString().slice(0,16).replace('T',' ')
const series=r=>Object.entries(r.timeline?.milestones||{}).map(([n,d])=>[+n,Date.parse(d.replace(' ','T')+'Z')/1000]).sort((a,b)=>a[0]-b[0])
function interval(m,n){
 if(!m[n]||!m[1])return '—'
 if(n===1)return L('首星','Start')
 const minutes=Math.round((Date.parse(m[n].replace(' ','T')+'Z')-Date.parse(m[1].replace(' ','T')+'Z'))/60000)
 const d=Math.floor(minutes/1440),h=Math.floor(minutes/60)%24
 return (d?d+L('天 ','d '):'')+(d||h?h+L('小时','h'):'')+(d?'':' '+minutes%60+L('分','m'))
}
const elapsed=m=>interval(m,1000)
const gh='https://github.com/zhengqiuyang/HowTheyStar'
const icons={
 home:'M3 4h7v7H3z M14 4h7v4h-7z M3 15h7v5H3z M14 12h7v8h-7z',
 weekly:'M4 20h16 M5 16V9h3v7z M11 16V4h3v12z M17 16v-5h3v5z',
 growth:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
 posts:'M5 4h14v16H5z M9 8h6 M9 12h6 M9 16h3',
 compare:'M3 3v17h18 M6 14l4-6 5 3 6-7 M6 9l5 5 4 2 6-4',
 alerts:'M4 17h16l-2-3V9a6 6 0 0 0-12 0v5z M10 20q2 3 4 0',
 channels:'M4 9h5l10-5v16L9 15H4z M7 15l2 6h3l-1-5 M21 9v6',
 experiment:'M8 3h8 M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3 M8 14h8',
 search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0 M16 16l5 5',
 calendar:'M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4',
 arrow:'M4 12h16m-6-6 6 6-6 6',menu:'M3 6h18 M3 12h18 M3 18h18',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M2 12h20 M12 2c6 5 6 15 0 20-6-5-6-15 0-20',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 11v6 M12 7v.5',
 rss:'M4 5a15 15 0 0 1 15 15M4 11a9 9 0 0 1 9 9 M4 18h2v2H4z'
}
function icon(id){return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[id]}"/></svg>`}
const nav=[
 ['index','home','每日发现','Discover'],['weekly','weekly','每周榜单','Weekly ranking'],['alerts','alerts','潜力预警','Watchlist'],
 ['growth','growth','千星案例','First 1,000'],['compare','compare','曲线对比','Compare'],['posts','posts','宣传文案库','Launch library'],['channels','channels','渠道统计','Channels'],
 ['match','search','找相似项目','Find peers'],['evidence','growth','传播证据','Evidence'],
 ['experiment','experiment','公开实验','Open experiment']]
const matchUrl=r=>'match.html?repo='+encodeURIComponent(r.name)
const current=nav.find(([key])=>key===(view||'index'))
const caption=current?L(current[2],current[3]):payload.latest.name
document.title=(view?caption:L('开源星图','Star atlas'))+' · HowTheyStar'
const navlink=(key,txt)=>{
 const item=nav.find(n=>n[0]===key)
 return `<a href="${key}.html" ${current?.[0]===key?'aria-current="page"':''}>${txt||L(item[2],item[3])}</a>`
}
const navgroup=(title,keys)=>`<details class="subnav"><summary ${keys.includes(view)?'class="active"':''}>${title}</summary><div>${keys.map(key=>navlink(key)).join('')}</div></details>`
if(!view)document.body.classList.add('home')
$('top').innerHTML=`<a class="brand" href="index.html"><img src="mark.svg" width="39" alt="">HowTheyStar</a>
<nav id="nav">${navlink('index',L('星图','Star atlas'))}<a href="index.html#today">${L('每日发现','Daily')}</a>${navlink('growth')}${navlink('match')}
${navgroup(L('传播研究','Launches'),['evidence','posts','channels'])}${navgroup(L('趋势','Trends'),['compare','weekly','alerts'])}${navlink('experiment')}</nav>
<div class="utility"><button class="search" id="search" aria-label="${L('搜索项目','Search projects')}" title="${L('搜索项目','Search')}  /">${icon('search')}</button><button id="lang">${icon('globe')} ${L('EN','中文')}</button>
<a class="github" href="${gh}" target="_blank" rel="noopener" aria-label="GitHub"><svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .7a11.5 11.5 0 0 0-3.64 22.41c.58.1.78-.25.78-.56v-2.13c-3.2.69-3.86-1.36-3.86-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.69 1.25 3.35.95.11-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.7 0-1.25.45-2.29 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.8 1.18 1.84 1.18 3.09 0 4.43-2.69 5.4-5.26 5.69.42.36.78 1.06.78 2.14v3.18c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .7"/></svg></a>
<button id="menu" aria-controls="nav" aria-expanded="false" aria-label="${L('导航','Navigation')}">${icon('menu')}</button></div>`
$('end').innerHTML=`<span>HowTheyStar　·　v0.8　·　${dates[0]} UTC</span><button id="guide">${L('数据说明','Methodology')}</button><a href="alerts.xml">${L('订阅预警','Alert feed')}</a><a href="${gh}/blob/main/GUIDE.md">${L('数据来源','Sources')} ↗</a>`
$('lang').onclick=()=>{const u=new URL(location.href);u.searchParams.set('lang',L('en','zh'));location.assign(u.href)}
try{localStorage.setItem('lang',L('zh','en'))}catch{}
function toggleMenu(show){
 document.body.classList.toggle('show',show)
 $('menu').setAttribute('aria-expanded',String(show))
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a')
 if(a&&en&&a.origin===location.origin&&a.pathname.endsWith('.html')){const u=new URL(a.href);u.searchParams.set('lang','en');a.href=u.href}
 if(a||!e.target.closest('#menu,#nav'))toggleMenu(false)
 document.querySelectorAll('.subnav').forEach(d=>{if(!d.contains(e.target))d.open=false})
})
$('menu').onclick=()=>toggleMenu(!document.body.classList.contains('show'))
function show(body){
 $('dialogBody').innerHTML=`<button class="close" onclick="this.closest('dialog').close()" aria-label="${L('关闭','Close')}">×</button>`+body
 $('dialog').showModal()
}
$('guide').onclick=()=>show(`<h2>${L('数据说明','Methodology')}</h2><p>${L('按 UTC 统计 GH Archive 的 WatchEvent。事件可能遗漏，取消 Star 不会被扣除。总星为 GitHub 采集快照。','We count public GH Archive WatchEvents in UTC. Missing events and unstars affect the totals. Star counts are GitHub snapshots.')}</p><p>${L('评分包括当日获星 55 分、新仓热度 25 分、增长加速 20 分。样本不足的项目不计加速分。','Scoring allocates 55 points to daily stars, 25 to new repository traction and 20 to acceleration if enough data exists.')}</p><p>${L('时间线只取最早可见的千条记录。帖子与增长同期出现无法证明渠道贡献。','Timelines show the first 1,000 visible events. Timing alone cannot establish attribution.')}</p><a class="tag" href="${gh}/blob/main/GUIDE.md">${L('查看方法与局限','Sources & limitations')} ↗</a>`)
$('search').onclick=()=>{
 show(`<h2>${L('搜索项目','Find a project')}</h2><input id="global" type="search" placeholder="${L('项目名或作者','Repository or owner')}" autofocus><div id="results"></div>`)
 const find=()=>{const term=$('global').value.trim().toLowerCase();const found=CATALOG.filter(r=>r.name.toLowerCase().includes(term)).slice(0,40)
 $('results').innerHTML=found.map(r=>`<a class="line" href="${jump(r)}">${esc(r.name)} ↗</a>`).join('')||L('没有匹配项','No results')}
 $('global').oninput=find;find();$('global').focus()
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){toggleMenu(false);document.querySelectorAll('.subnav').forEach(d=>d.open=false)}
 if(e.key==='/'&&!$('journey')?.open&&!e.target.closest('input,select,textarea')&&!$('dialog').open){e.preventDefault();$('search').click()}
})
function plot(r,hero=false){
 const pts=series(r)
 if(pts.length<2)return ''
 const [max,end]=pts.at(-1),start=pts[0][1]
 const x=(t,i)=>38+495*(end===start?i/(pts.length-1):(t-start)/(end-start))
 const y=n=>192-146*n/max
 const path=pts.map(([v,t],i)=>x(t,i)+','+y(v)).join(' L')
 const post=r.posts?.find(p=>p.source!=='Release'&&p.time>=start&&p.time<=end)
 const px=post?x(post.time,0):0
 return `<svg viewBox="0 0 590 234" class="plot" role="img" aria-label="${L('获星里程碑','Star milestones')}"><defs>
 <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffcf83" stop-opacity=".25"/><stop offset="1" stop-color="#9271ff" stop-opacity="0"/></linearGradient>
 <linearGradient id="track"><stop stop-color="#ffb956"/><stop offset="1" stop-color="#fff5cd"/></linearGradient>
 <radialGradient id="flare"><stop stop-color="#ffefaa"/><stop offset=".22" stop-color="#ffc36d" stop-opacity=".75"/><stop offset="1" stop-color="#ffad4b" stop-opacity="0"/></radialGradient></defs>
 ${[0,.25,.5,.75,1].map(k=>`<path d="M38 ${y(k*max)}H539" stroke="#d0ddff26" stroke-dasharray="3 6"/>`).join('')}
 <path d="M${path} L533 192H38Z" fill="url(#fill)"/>
 <path d="M${path}" stroke="url(#track)" stroke-linejoin="round" fill="none" stroke-width="2.6" class="star"/>
 ${pts.map(([v,t],i)=>`<circle tabindex="0" aria-label="${time(t)} · ${v} ★" cx="${x(t,i)}" cy="${y(v)}" r="4" fill="#fff4cf" stroke="#d78140" stroke-width="1.5" class="star"><title>${time(t)} · ${v} ★</title></circle>`).join('')}
 <g class="pulse"><circle cx="533" cy="46" r="52" fill="url(#flare)"/>
 <path d="M512 25L533 43L553 25L536 46L554 66L533 49L512 66L530 46Z" fill="#ffdb91" opacity=".8"/>
 <path d="M533 10C535 43 537 44 574 46C537 48 535 49 533 82C531 49 529 48 492 46C529 44 531 43 533 10" fill="#fffceb"/></g>
 <text x="505" y="27" text-anchor="end" fill="#ffebc1" font-size="22" font-weight="700">${num(max)} ★</text>
 ${pts.filter(([v])=>v===max/2).map(([v,t])=>`<text x="${Math.min(460,x(t,0)+6)}" y="${y(v)-14}" fill="#fff0cf" font-size="14">${v} ★</text>`).join('')}
 ${post?`<path d="M${px} 64V192" stroke="#91e3ff" stroke-dasharray="3 4"/><circle cx="${px}" cy="64" r="4" fill="#91e3ff"/><text x="${px+(px>330?-10:10)}" text-anchor="${px>330?'end':'start'}" y="69" fill="#bdeeff" font-size="14">${esc(post.source)} · ${time(post.time)}</text>`:''}
 <text x="38" y="219" fill="#e3e5fa" font-size="14">${hero?L('首星','First star'):time(start)}</text><text x="535" text-anchor="end" y="219" fill="#e3e5fa" font-size="14">${hero?L('千星','1,000 stars'):time(end)}</text></svg>`
}
const colors=['#b7a4ff','#86c7ff','#7cddcb','#f6a373','#ec91bb']
function emblem(r){
 const shade=colors[Number(r.id)%colors.length]
 return `<span class="avatar" style="--tint:${shade}">${esc(r.name.split('/')[1][0].toUpperCase())}</span>`
}
function paginate(rows,host,card,size=18){
 let current=0
 function render(){
 const pages=Math.ceil(rows.length/size)
 host.innerHTML=`<div class="grid">${rows.slice(current*size,(current+1)*size).map(card).join('')||L('没有匹配项','No results')}</div>${pages>1?`<div class="pager"><button id="prev" ${!current?'disabled':''}>← ${L('上一页','Previous')}</button><span>${current+1} / ${pages}</span><button id="next" ${current===pages-1?'disabled':''}>${L('下一页','Next')} →</button></div>`:''}`
 if(pages>1)for(const [id,n] of [['prev',-1],['next',1]])$(id).onclick=()=>{current+=n;render();host.scrollIntoView({block:'start'})}
 }
 render()
}
if(!view){
 page.innerHTML=`<section id="atlas"></section><div id="today" class="heading"><h1>${caption}</h1><label class="date">${icon('calendar')}<select id="dates" aria-label="${L('选择日期','Choose date')}">${dates.map(d=>`<option ${date===d?'selected':''}>${d}</option>`).join('')}</select></label></div>
 <div class="toolbar"><h2>${L('今日项目榜','Daily ranking')} <small id="count"></small></h2><select id="sort" aria-label="${L('排序','Sort')}"><option value="score">${L('综合评分','Score')} ↓</option><option value="events">${L('当日获星','Stars observed')} ↓</option><option value="stars">${L('总 Star','Total stars')} ↓</option></select></div>
 <div class="toolbar tools"><div id="filters"></div><input id="query" type="search" placeholder="${L('筛选今日项目','Filter daily projects')}" aria-label="${L('筛选','Filter')}"></div><div id="list"></div><p class="muted">${L('已读取','Read')} ${24-payload.missing.length}/24 ${L('个小时归档。总星为采集时的快照。','hourly archives. Totals are snapshots at collection.')} ${payload.missing.length?L('缺失小时','Missing hours')+' '+payload.missing.join(', '):''}</p>`
 $('dates').onchange=e=>location.href=e.target.value+'.html#today'
 let active=0
 const filters=[L('全部','All'),L('增长复盘','Case studies'),L('传播记录','With posts'),L('社交线索','Social leads')]
 function draw(){
 const q=$('query').value.trim().toLowerCase(),key=$('sort').value
 const rows=projects.filter(r=>(!active||active===1&&r.timeline||active===2&&r.posts?.some(p=>p.source!=='Release')||active===3&&r.leads?.length)&&[r.name,r.language,intro(r)].join(' ').toLowerCase().includes(q)).sort((a,b)=>b[key]-a[key])
 $('count').textContent=rows.length
 $('filters').innerHTML=filters.map((v,i)=>`<button data-index="${i}" aria-pressed="${i===active}">${v}</button>`).join('')
 $('list').innerHTML=`<div class="row head"><span>#</span><span>${L('项目','Repository')}</span><span class="lang">${L('语言','Language')}</span><span>${L('获星','Gained')}</span><span class="total">${L('总 Star','Stars')}</span><span>${L('评分','Score')}</span></div>`+rows.map((r,i)=>`<a href="${jump(r)}" class="row" data-id="${projects.indexOf(r)}"><span class="muted">${String(i+1).padStart(2,'0')}</span><div class="repo">${emblem(r)}<div><b>${name(r)}</b><span class="owner">${esc(r.name.split('/')[0])}</span><small>${intro(r)}</small></div></div>
 <span class="lang"><i style="background:${({Rust:'#bf724d',Python:'#5588bc',Swift:'#ef6737',JavaScript:'#ecca3c',TypeScript:'#3974cd',C:'#9296a2',Java:'#be6933',Go:'#04a6c4'})[r.language]||'#9882d6'}"></i>${esc(r.language||'—')}</span><span class="gain">+${num(r.events)}</span><span class="total">${num(r.stars)}</span><span class="score">${r.score.toFixed(1)}</span><span class="arrow">↗</span></a>`).join('')+(rows.length?'':`<p class="empty">${L('没有匹配项','No matches')}</p>`)
 }
 $('query').oninput=$('sort').onchange=draw
 $('filters').onclick=e=>{if(e.target.dataset.index!=null){active=+e.target.dataset.index;draw()}}
 draw()
 if(location.hash==='#today')requestAnimationFrame(()=>$('today').scrollIntoView())
}
