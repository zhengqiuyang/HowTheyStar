if(!view){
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
 let month=12, groups=[], layouts=[], timer=null
 atlas.innerHTML=`<div class="space"></div>
 <div class="atlasTitle"><div class="atlasKicker"><i></i> ✦　HOW THEY STAR　✦ <i></i></div>
 <h1>${L('开源星图','The Open Source Sky')}</h1>
 <p>${L('拖动旋转，','Drag to rotate, ')}<span class="desktopHint">${L('滚轮','scroll')}</span><span class="touchHint">${L('双指','pinch')}</span>${L('缩放，点星探索 '+stats.cases+' 个项目的千星之路',' to zoom. Explore '+stats.cases+' journeys to 1,000.')}</p></div>
 <div id="modes">${modes.map((m,i)=>`<button data-mode="${i}">${m}</button>`).join('')}</div>
 <div id="constellations" tabindex="0" role="group" aria-label="${L('星图，方向键旋转，加减键缩放，Home 复位','Star map. Arrow keys to rotate, plus and minus to zoom, Home to reset')}"></div>
 <div class="lensBar">
  <button id="zoomOut" aria-label="${L('缩小','Zoom out')}">−</button>
  <output id="zoomLevel">100%</output>
  <button id="zoomIn" aria-label="${L('放大','Zoom in')}">+</button>
  <button id="resetView" title="${L('视角复位','Reset view')}" aria-label="${L('视角复位','Reset view')}"><svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="M4 10a8.25 8.25 0 1 1 1 7M4 4v6h6"/></svg></button>
 </div>
 <div class="telescope">
 <div class="phase"><button id="play" aria-live="polite"></button><button id="legend" aria-haspopup="dialog"></button>
 <button id="motion"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.3"/><path class="pause" d="M9 8v8m6-8v8"/><path class="resume" d="M10 8l6 4-6 4Z"/></svg></button><button id="explain" aria-label="${L('如何阅读星图','About the atlas')}">${icon('info')}</button></div>
 <div id="years"></div>
 <a class="below" href="#today">${L('每日发现','Discover today')}　↓</a>
 </div>`
 document.body.insertAdjacentHTML('beforeend','<dialog id="journey" aria-labelledby="journeyName"></dialog>')
 const camera=skyCamera(atlas,()=>{if(timer){stop();updatePlay()}})
 // The luminous center stays crisp at small sizes. Only nearby stars show
 // the longer diffraction rays. Reuse the same gradients across the sky.
 atlas.insertAdjacentHTML('afterbegin',`<svg class="optics" width="0" height="0" aria-hidden="true"><defs>
  ${[['amber','#fff5c3','#ffbb50','#ff8e3b'],['ice','#eeffff','#8ec4ff','#657bff'],['pearl','#fff7ff','#c3beff','#9281ff']].map(([id,inside,mid,outside])=>`
   <radialGradient id="glow-${id}">
    <stop stop-color="#fff"/><stop offset=".07" stop-color="${inside}"/>
    <stop offset=".15" stop-color="${mid}" stop-opacity=".85"/>
    <stop offset=".29" stop-color="${mid}" stop-opacity=".40"/>
    <stop offset=".58" stop-color="${outside}" stop-opacity=".15"/>
    <stop offset="1" stop-color="${outside}" stop-opacity="0"/>
   </radialGradient>`).join('')}
  <path id="ray" d="M0 -29 L1.4 -6 Q1.8 -2 5 -1.4 L35 0 L5 1.4 Q1.8 2 1.4 6 L0 29 L-1.4 6 Q-1.8 2 -5 1.4 L-35 0 L-5 -1.4 Q-1.8 -2 -1.4 -6Z"/>
 </defs></svg>`)
 function glint(id,big,mid){
  const tone=big?'amber':Number(id)%3?'ice':'pearl'
  const angle=(Number(id)%11)-5
  const size=(big?76:mid?38:18)+(Number(id)%7-3)*(big?3:mid?2:1.5)
  return `<svg class="light" style="--diameter:${size}px" viewBox="-50 -50 100 100" aria-hidden="true">
   <circle r="50" fill="url(#glow-${tone})"/>
   <g transform="rotate(${angle})">
    ${big?`<path d="M-65 0L0 -1L65 0L0 1Z" fill="#ffda95" opacity=".46"/>
    <use href="#ray" transform="rotate(45) scale(.66)" fill="#ffefb2" opacity=".72"/>`:''}
    ${mid||big?'<use href="#ray" fill="#fffdf4"/>':''}
    <circle r="${big?5.3:mid?6.3:7}" fill="#fff"/>
   </g>
  </svg>`
 }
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
 function visibleItems(items){return items.filter(t=>+t.date.slice(5,7)<=month)}
 function renderGroup(items,q){
  const {points,line}=layouts[q]
  // Prefer a short secondary label when the fourth segment has a long name.
  const length=i=>items[i].r.name.split('/')[1].length
  let highlight=4
  if(items[4]&&length(4)>17){
   for(let i=5;i<line.length;i++)if(length(i)<length(highlight))highlight=i
  }
  return `<div class="sign sign${q}" ${items.length?'':'hidden'}><svg preserveAspectRatio="none" class="connect" aria-hidden="true"><polyline vector-effect="non-scaling-stroke"/></svg>
  ${visibleItems(items).map(({r,date},i)=>{
   const [x]=points[i],big=i===0||i===highlight,mid=i<line.length
   return `<button class="starpoint ${big?'major':mid?'middle':''} ${x>65?'leftward':''}" style="--delay:-${i%7*.57}s" aria-label="${esc(r.name+' · '+date)}" data-pick="${r.id}">${glint(r.id,big,mid)}<span>${name(r)}</span></button>`
  }).join('')}</div>`
 }
 function updatePlay(){
  $('play').textContent=timer?'Ⅱ　'+year+'.'+String(month).padStart(2,'0'):'▷　'+(month===12?L('按月回放','Replay'):L('继续回放','Resume'))
  $('play').setAttribute('aria-label',timer?L('暂停回放','Pause'):L('按月回放','Replay by month'))
 }
 function render(){
  $('constellations').innerHTML=groups.map(renderGroup).join('')
  camera.mount(layouts)
  const count=groups.reduce((n,items)=>n+visibleItems(items).length,0)
  $('legend').textContent=definitions[mode]+'　·　'+count+L(' 个项目',' projects')
  $('legend').title=L('浏览项目清单','Browse project list')
  $('legend').disabled=!count
  updatePlay()
 }
 function loadGroups(){
  const rows=SKY.map(r=>({r,date:byDate[mode](r)})).filter(t=>t.date?.startsWith(year)).sort((a,b)=>a.date.localeCompare(b.date))
  groups=Array.from({length:4},(_,q)=>rows.filter(t=>Math.floor((Number(t.date.slice(5,7))-1)/3)===q))
  layouts=groups.map(shape)
  camera.home()
  const nonempty=groups.filter(g=>g.length).length
  $('constellations').dataset.groups=nonempty
  render()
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
  loadGroups()
 }
 function focusStar(r,button){
  const post=r.posts[0], journey=$('journey')
  const points=series({timeline:r})
  const milestones=points.map(([n,t])=>`<button type="button" data-step="${n}" aria-pressed="false">
    <b>${num(n)} <span>★</span></b><small>${interval(r.milestones,n)}</small></button>`).join('')
  const chart=plot({timeline:r,posts:r.posts},true)
  journey.innerHTML=`<div class="flightPage">
    <button type="button" id="backToSky" autofocus><span>←</span> ${L('返回星图','Back to sky')}</button>
    <div class="route" inert>
     <header class="journeyTitle">
      <div class="eyebrow">${esc(r.name.split('/')[0])}　 /　${L('首星到千星','First star to 1,000')}</div>
      <h2 id="journeyName">${name(r)}</h2>
      <p>${intro(r)}</p>
     </header>
     <div class="orbitPlot">${chart}</div>
     <div class="milestoneStrip">${milestones}</div>
     <div class="stepDate" aria-live="polite"></div>
     ${post?`<a class="sourceLink" href="${safe(post.url)}" target="_blank" rel="noopener">
       <span>${esc(post.source)} · ${L('最早收录','First indexed')} ↗</span> ${stamp(post.time)} UTC</a>`:''}
     <div class="actions detailActions"><a class="primary" id="explore" href="${jump(r)}">${L('阅读增长复盘','Read case study')} ${icon('arrow')}</a><a href="${matchUrl(r)}">${L('找相似项目','Find peers')} ↗</a><a href="compare.html?id=${r.id}">${L('曲线对比','Compare')} ↗</a></div>
    </div></div>`
  const dots=journey.querySelectorAll('.plot circle.star')
  const steps=journey.querySelectorAll('[data-step]')
  const stroke=journey.querySelector('.plot path.star')
  stroke.setAttribute('pathLength','1')
  const lengths=[0]
  for(let i=1;i<dots.length;i++){
   const a=dots[i-1],b=dots[i]
   lengths.push(lengths[i-1]+Math.hypot(b.cx.baseVal.value-a.cx.baseVal.value,b.cy.baseVal.value-a.cy.baseVal.value))
  }
  function select(i){
   const [n,t]=points[i]
   steps.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
   dots.forEach((el,j)=>el.classList.toggle('lit',i===j))
   journey.querySelector('.stepDate').textContent=num(n)+' ★　·　'+stamp(t)+' UTC'
  }
  steps.forEach((el,i)=>{
   const when=(1.35*lengths[i]/lengths.at(-1))+'s'
   el.style.setProperty('--when',when)
   dots[i].style.setProperty('--when',when)
   el.onclick=()=>select(i)
   dots[i].onfocus=dots[i].onclick=()=>select(i)
   dots[i].onpointerenter=()=>select(i)
  })
  select(points.length-1)
  camera.approach(button)
 }
 $('play').onclick=()=>{
  if(timer){stop();render();return}
  month=month===12?1:month
  timer=setInterval(()=>{month++;if(month===12)stop();render()},1000)
  render()
 }
 $('explain').onclick=()=>show(`<h2>${L('如何读星图','Reading the sky')}</h2><p>${L('每个可选星点代表一个项目。项目按 UTC 日期归组，位置、亮度和远近只用于展示。拖动旋转，滚轮或双指缩放。点星查看轨迹，按 Esc 返回。点项目数量浏览清单。','Each selectable star represents a project, grouped by UTC date. Position, brightness and depth are illustrative. Drag to orbit, scroll or pinch to zoom. Select a star to explore it, press Escape to return or select the project count for a list.')}</p><p>${L('诞生取 GitHub 建仓日。千星取第千次可见获星事件，可能受取消、改名与缺档影响。早期传播只包含千星前可核对的最早外部帖子，无法证明首发或因果。','Creation uses GitHub repository dates. The 1,000th visible event may be affected by unstars, renames and missing data. Early posts show the earliest indexed external mention before 1,000. Timing alone cannot prove attribution.')}</p>`)
 $('legend').onclick=()=>{
  if(timer){stop();updatePlay()}
  show(`<h2>${year} · ${modes[mode]}</h2><p>${definitions[mode]} · UTC</p>${groups.map((items,q)=>{
   const rows=visibleItems(items)
   if(!rows.length)return ''
   return `<h3 class="quarter">${L('第'+(q+1)+'季度','Q'+(q+1))} · ${rows.length}</h3>${rows.map(({r,date})=>`<a class="moment" href="${jump(r)}">${esc(r.name)}<b>${date.slice(5)} ↗</b></a>`).join('')}`
  }).join('')}`)
 }
 atlas.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  const {mode:m,year:y,pick}=b.dataset
  if(m!=null||y){if(y)year=y;else mode=+m;reset()}
  if(pick){
   if(timer){stop();updatePlay()}
   focusStar(SKY.find(r=>r.id===pick),b)
  }
 })
 if(!SKY.some(r=>byDate[mode](r)?.startsWith(year)))reset()
 else loadGroups()
}
