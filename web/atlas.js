// Four seasonal constellations. The grouping encodes dates; positions are illustrative.
if(!view){
 const signs=[L('青龙','Azure Dragon'),L('朱雀','Vermilion Bird'),L('白虎','White Tiger'),L('玄武','Black Tortoise')]
 const ranges=['01 – 03','04 – 06','07 – 09','10 – 12']
 const drawings=[
  [[8,60],[24,38],[36,49],[55,26],[75,20],[91,38],[74,46],[54,64],[39,73]],
  [[7,26],[28,30],[48,48],[69,22],[91,13],[78,35],[55,56],[72,74],[43,63],[23,48]],
  [[9,32],[26,51],[41,41],[54,46],[72,27],[90,45],[81,69],[58,76],[54,46],[31,69]],
  [[8,55],[26,33],[47,20],[67,32],[83,58],[58,68],[38,54],[26,33],[13,17]]
 ]
 const byDate=[
  r=>r.created?.slice(0,10),
  r=>r.milestones[1000].slice(0,10),
  r=>{const p=r.posts[0];return p&&p.time<series({timeline:r}).at(-1)[1]?stamp(p.time).slice(0,10):null}
 ]
 const modes=[L('项目诞生','Creation'),L('千星爆发','1,000 stars'),L('早期传播','Early posts')]
 const definitions=[L('按 GitHub 建仓日期','GitHub creation date'),L('按第 1,000 次可见获星日期','1,000th observed star'),L('按千星前最早收录的外部原帖日期','Earliest indexed post before 1,000')]
 const atlas=$('atlas')
 const years=[...new Set(SKY.flatMap(r=>byDate.map(fn=>fn(r)?.slice(0,4))).filter(Boolean))].sort()
 let mode=Math.max(0,['born','stars','posts'].indexOf(qs.get('sky')||'stars'))
 let year=years.includes(qs.get('year'))?qs.get('year'):years.filter(y=>+y<+dates[0].slice(0,4)).at(-1)||years.at(-1)
 let month=12, groups=[],timer=null
 atlas.innerHTML=`<div class="space"></div>
 <div class="atlasTitle"><div class="atlasKicker"><i></i> ✦　HOW THEY STAR　✦ <i></i></div>
 <h1>${L('开源星图','The Open Source Sky')}</h1>
 <p>${L('点选星辰，回溯 '+stats.cases+' 个项目的千星之路','Pick a star to explore '+stats.cases+' journeys to 1,000')}</p></div>
 <div id="modes">${modes.map((m,i)=>`<button data-mode="${i}">${m}</button>`).join('')}</div>
 <div id="constellations"></div>
 <div class="telescope">
 <div class="phase"><button id="play" aria-live="polite"></button><span id="legend"></span><button id="explain" aria-label="${L('如何阅读星图','About the atlas')}">${icon('info')}</button></div>
 <div id="years"></div>
 <a class="below" href="#today">${L('每日发现','Discover today')}　↓</a>
 </div>`
 const star='<svg aria-hidden="true" viewBox="-24 -24 48 48"><path d="M-13 -13L0 -2L13 -13L2 0L13 13L0 2L-13 13L-2 0Z" fill="currentColor" opacity=".45"/><path d="M0 -24Q1 -1 24 0Q1 1 0 24Q-1 1 -24 0Q-1 -1 0 -24" fill="currentColor"/><circle r="3.25" fill="#fff"/></svg>'
 function shape(items,q){
  // Stable spacing for each group, so a replay reveals the same sky month by month.
  const points=[]
  const fixed=drawings[q],occupied=new Set()
  for(let i=0;i<items.length;i++){
   const ready=fixed[i]
   let p=ready
   if(!p||occupied.has(p.join())){
    let score=-1
    for(let j=0;j<180;j++){
     const x=6+((i*3571+j*53+q*9)%89),y=10+(i*29+j*317+q*27)%66
     const distance=Math.min(...points.map(([u,v])=>(u-x)**2+(v-y)**2))
     if(distance>score){score=distance;p=[x,y]}
    }
   }
   points.push(p);occupied.add(p.join())
  }
  const line=points.slice(0,fixed.length).map((p,i)=>fixed.findIndex(t=>t.join()===fixed[i].join()))
  return {points,line}
 }
 function renderGroup(items,q){
  const {points,line}=shape(items,q)
  const shown=items.filter(t=>+t.date.slice(5,7)<=month)
  const link=line.slice(0,shown.length).map(i=>points[i].join(',')).join(' ')
  return `<section class="sign sign${q}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" class="connect" aria-hidden="true"><polyline vector-effect="non-scaling-stroke" points="${link}"/></svg>
  ${shown.map(({r,date},i)=>{
   const [x,y]=points[i],big=i===0||i===4,mid=i<line.length
   const label=r.name+' · '+date
   return `<button class="starpoint ${big?'major':mid?'middle':''} ${x>65?'leftward':''}" style="left:${x}%;top:${y}%;--delay:-${i%7*.57}s" aria-label="${esc(label)}" data-pick="${r.id}">${star}<span>${name(r)}</span></button>`
  }).join('')}
  <button class="signName" data-quarter="${q}" ${!shown.length?'disabled':''}><strong>${signs[q]}</strong> <small>${ranges[q]}${L(' 月','')}　·　${shown.length} ★</small></button>
  </section>`
 }
 function render(){
  const rows=SKY.map(r=>({r,date:byDate[mode](r)})).filter(t=>t.date?.startsWith(year)).sort((a,b)=>a.date.localeCompare(b.date))
  groups=Array.from({length:4},(_,q)=>rows.filter(t=>Math.floor((Number(t.date.slice(5,7))-1)/3)===q))
  $('constellations').innerHTML=groups.map(renderGroup).join('')
  $('legend').textContent=definitions[mode]+'　·　'+rows.filter(t=>+t.date.slice(5,7)<=month).length+L(' 个项目',' projects')
  $('play').textContent=timer?'Ⅱ　'+year+'.'+String(month).padStart(2,'0'):'▷　'+(month===12?L('按月回放','Replay'):L('继续回放','Resume'))
  $('play').setAttribute('aria-label',timer?L('暂停回放','Pause'):L('按月回放','Replay by month'))
  $('years').innerHTML=years.map(y=>`<button data-year="${y}" aria-pressed="${year===y}" ${SKY.some(r=>byDate[mode](r)?.startsWith(y))?'':'disabled'}>${y}</button>`).join('')
  $('modes').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===mode))
 }
 function stop(){clearInterval(timer);timer=null}
 function reset(){
  stop();month=12
  if(!SKY.some(r=>byDate[mode](r)?.startsWith(year)))year=years.filter(y=>SKY.some(r=>byDate[mode](r)?.startsWith(y))).at(-1)
  const u=new URL(location.href)
  u.searchParams.set('year',year);u.searchParams.set('sky',['born','stars','posts'][mode])
  try{history.replaceState(null,'',u)}catch{}
  render()
 }
 function focusStar(r){
  const post=r.posts[0]
  show(`<div class="eyebrow">${esc(r.name.split('/')[0])}　·　${elapsed(r.milestones)} → 1,000 ★</div>
  <h2 class="starTitle">${name(r)}</h2><p>${intro(r)}</p>
  <div class="graph dark">${plot({timeline:r,posts:r.posts},true)}</div>
  <div class="moment">${modes[0]}<b>${r.created?.slice(0,10)||'—'}</b></div>
  <div class="moment">${modes[1]}<b>${byDate[1](r)}</b></div>
  ${post?`<a class="moment" href="${safe(post.url)}" target="_blank" rel="noopener">${L('最早收录','First indexed')} · ${esc(post.source)} ↗<b>${stamp(post.time).slice(0,10)}</b></a>`:''}
  <div class="actions detailActions"><a class="primary" id="explore" href="${jump(r)}">${L('阅读增长复盘','Read case study')} ${icon('arrow')}</a><a href="compare.html?id=${r.id}">${L('曲线对比','Compare')} ↗</a></div>`)
 }
 $('play').onclick=()=>{
  if(timer){stop();render();return}
  month=month===12?1:month
  timer=setInterval(()=>{month++;if(month===12)stop();render()},1000)
  render()
 }
 $('explain').onclick=()=>show(`<h2>${L('如何读星图','Reading the sky')}</h2><p>${L('每个可选星点代表一个项目。四象依次对应四个自然季度，按 UTC 时间归组。星位是示意布局，连线按时间顺序连接部分项目，亮度不代表排名。点击星点查看项目，点击星宿名浏览本季全部案例。','Each selectable star represents one project. The four constellations represent calendar quarters in UTC. Positions are illustrative. Lines connect selected projects by date. Brightness is decorative. Choose a star for its story or a constellation for all projects in a quarter.')}</p><p>${L('诞生取 GitHub 建仓日。千星取首次可见的第千次获星事件，可能受取消、改名与缺档影响。传播只包含千星前可核对的最早外部帖子，无法证明首发或因果。','Creation uses GitHub repository dates. The 1,000th visible event may be affected by unstars, renames and missing data. Early posts show the earliest indexed external mention before 1,000. Timing alone cannot prove attribution.')}</p>`)
 atlas.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  const {mode:m,year:y,pick,quarter}=b.dataset
  if(m!=null||y){if(y)year=y;else mode=+m;reset()}
  if(pick||quarter!=null){
   if(timer){stop();render()}
   if(pick)focusStar(SKY.find(r=>r.id===pick))
   else show(`<h2>${signs[quarter]} · ${year} Q${+quarter+1}</h2><p>${definitions[mode]} · UTC</p>${groups[quarter].filter(t=>+t.date.slice(5,7)<=month).map(t=>`<a class="moment" href="${jump(t.r)}">${esc(t.r.name)}<b>${t.date.slice(5)} ↗</b></a>`).join('')}`)
  }
 })
 render()
}
