// Project points orbit their anchors in local 3D space. A single projection
// drives both interactive HTML stars and the SVG paths through their centers.
function driftingSky(atlas) {
 const field = $('constellations')
 const backdrop = atlas.querySelector('.space')
 const motion = $('motion')
 const reduce = matchMedia('(prefers-reduced-motion: reduce)')
 let paused = reduce.matches, visible = true, clusters = []
 let clock = 0, last = 0, frame = 0
 let aimX = 0, aimY = 0, panX = 0, panY = 0
 let hover = null, focus = null
 try { paused ||= localStorage.getItem('skyPaused') === '1' } catch {}

 // Stable phases preserve each project's motion during monthly playback.
 function particle(button, [u,v]) {
  let seed = Number(button.dataset.pick) >>> 0
  const random = () => (seed = (Math.imul(1664525,seed)+1013904223)>>>0) / 4294967296
  const major = button.classList.contains('major')
  return {button, u:(u-50)/110, v:(v-43)/92, major, x:0, y:0, scale:1,
   depth:major ? .14+random()*.12 : (random()-.56)*.52,
   phase:random()*Math.PI*2, tilt:random()*Math.PI*2,
   speed:.37+random()*.38, radius:.022+random()*.019}
 }
 function keepApart(stars, w, h) {
  const gap = w<210 ? 16 : 21
  for(let pass=0;pass<2;pass++) {
   for(let i=0;i<stars.length;i++) {
    const a=stars[i]
    for(let j=0;j<i;j++) {
     const b=stars[j], dx=a.x-b.x, dy=a.y-b.y
     const min=gap+(a.major||b.major ? 4 : 0)
     if(Math.abs(dx)>=min||Math.abs(dy)>=min)continue
     const dist=Math.hypot(dx,dy)
     if(dist>=min||!dist)continue
     const shift=(min-dist)/dist
     const pushA=b.locked?shift:shift*.5, pushB=a.locked?shift:shift*.5
     if(!a.locked){a.x+=dx*pushA;a.y+=dy*pushA}
     if(!b.locked){b.x-=dx*pushB;b.y-=dy*pushB}
    }
    if(!a.locked){
     a.x=Math.max(10,Math.min(w-10,a.x))
     a.y=Math.max(12,Math.min(h-12,a.y))
    }
   }
  }
 }
 function draw(dt) {
  const ease = dt ? 1-Math.exp(-dt*7) : 1
  panX+=(aimX-panX)*ease
  panY+=(aimY-panY)*ease
  const yaw=.16*panX+.056*Math.sin(clock*.24)
  const pitch=-.12*panY+.04*Math.sin(clock*.19)
  const cy=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch)
  backdrop.style.transform=`translate3d(${-panX*4}px,${-panY*3}px,0)`
  for(const {stars,w,h,path,line} of clusters) {
   const unit=Math.min(w,h,385), lens=unit*2.35
   if(!unit)continue
   for(const p of stars) {
    p.locked=dt>0&&(p.button===hover||p.button===focus)
    if(p.locked)continue
    const t=clock*p.speed+p.phase
    const x=p.u*w+unit*p.radius*Math.cos(t)
    const y=p.v*h+unit*p.radius*1.18*Math.sin(.87*t+p.tilt)
    const z=unit*(p.depth+.07*Math.sin(.66*t+p.tilt))
    const turnedZ=z*cy-x*sy
    const scale=lens/(lens-turnedZ*cp-y*sp)
    p.x+=(w/2+(x*cy+z*sy)*scale-p.x)*ease
    p.y+=(h/2+(y*cp-turnedZ*sp)*scale-p.y)*ease
    p.scale=scale
   }
   keepApart(stars,w,h)
   for(const p of stars){
    p.button.style.transform=`translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,0) translate(-50%,-50%) scale(${p.scale.toFixed(3)})`
   }
   path.setAttribute('points',line.map(i=>stars[i].x.toFixed(2)+','+stars[i].y.toFixed(2)).join(' '))
  }
 }
 function resize(){
  for(const group of clusters){
   const {width,height}=group.el.getBoundingClientRect()
   group.w=width
   group.h=height
   group.path.ownerSVGElement.setAttribute('viewBox',`0 0 ${width} ${height}`)
  }
  draw(0)
 }
 function animate(now){
  frame=requestAnimationFrame(animate)
  if(!last)last=now
  if(now-last<30)return
  const dt=Math.min((now-last)/1000,.07)
  last=now
  clock+=dt
  draw(dt)
 }
 function sync(){
  const run=!paused&&visible&&!document.hidden&&!$('dialog').open
  atlas.classList.toggle('still',!run)
  if(!run){cancelAnimationFrame(frame);frame=0;last=0}
  else if(!frame)frame=requestAnimationFrame(animate)
  const label=paused?L('开启星点浮动','Start star motion'):L('暂停星点浮动','Pause star motion')
  motion.title=label
  motion.setAttribute('aria-label',label)
  motion.setAttribute('aria-pressed',String(!paused))
 }
 motion.onclick=()=>{
  paused=!paused
  try{localStorage.setItem('skyPaused',paused?'1':'0')}catch{}
  sync()
 }
 reduce.addEventListener('change',e=>{paused=e.matches;sync()})
 atlas.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||paused)return
  const r=atlas.getBoundingClientRect()
  aimX=2*(e.clientX-r.left)/r.width-1
  aimY=2*(e.clientY-r.top)/r.height-1
 })
 atlas.addEventListener('pointerleave',()=>{aimX=aimY=0;hover=null})
 field.addEventListener('pointerover',e=>{hover=e.target.closest('.starpoint')})
 field.addEventListener('pointerout',()=>{hover=null})
 field.addEventListener('focusin',e=>{focus=e.target.closest('.starpoint')})
 field.addEventListener('focusout',()=>{focus=null})
 document.addEventListener('visibilitychange',sync)
 new MutationObserver(sync).observe($('dialog'),{attributes:true,attributeFilter:['open']})
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(field)
 new ResizeObserver(resize).observe(field)
 sync()
 return layouts=>{
  hover=focus=null
  clusters=Array.from(field.children,(el,q)=>{
   const {points,line}=layouts[q]
   const stars=Array.from(el.querySelectorAll('.starpoint'),(button,i)=>particle(button,points[i]))
   return {el,stars,line:line.slice(0,stars.length),path:el.querySelector('polyline')}
  })
  resize()
 }
}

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
 <p>${L('点选星辰，回溯 '+stats.cases+' 个项目的千星之路','Pick a star to explore '+stats.cases+' journeys to 1,000')}</p></div>
 <div id="modes">${modes.map((m,i)=>`<button data-mode="${i}">${m}</button>`).join('')}</div>
 <div id="constellations"></div>
 <div class="telescope">
 <div class="phase"><button id="play" aria-live="polite"></button><button id="legend" aria-haspopup="dialog"></button>
 <button id="motion"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.3"/><path class="pause" d="M9 8v8m6-8v8"/><path class="resume" d="M10 8l6 4-6 4Z"/></svg></button><button id="explain" aria-label="${L('如何阅读星图','About the atlas')}">${icon('info')}</button></div>
 <div id="years"></div>
 <a class="below" href="#today">${L('每日发现','Discover today')}　↓</a>
 </div>`
 const moveStars=driftingSky(atlas)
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
  return `<div class="sign sign${q}" ${items.length?'':'hidden'}><svg preserveAspectRatio="none" class="connect" aria-hidden="true"><polyline vector-effect="non-scaling-stroke"/></svg>
  ${visibleItems(items).map(({r,date},i)=>{
   const [x]=points[i],big=i===0||i===4,mid=i<line.length
   return `<button class="starpoint ${big?'major':mid?'middle':''} ${x>65?'leftward':''}" style="--delay:-${i%7*.57}s" aria-label="${esc(r.name+' · '+date)}" data-pick="${r.id}">${glint(r.id,big,mid)}<span>${name(r)}</span></button>`
  }).join('')}</div>`
 }
 function updatePlay(){
  $('play').textContent=timer?'Ⅱ　'+year+'.'+String(month).padStart(2,'0'):'▷　'+(month===12?L('按月回放','Replay'):L('继续回放','Resume'))
  $('play').setAttribute('aria-label',timer?L('暂停回放','Pause'):L('按月回放','Replay by month'))
 }
 function render(){
  $('constellations').innerHTML=groups.map(renderGroup).join('')
  moveStars(layouts)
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
 $('explain').onclick=()=>show(`<h2>${L('如何读星图','Reading the sky')}</h2><p>${L('每个可选星点代表一个项目。项目按 UTC 日期归组，位置、亮度和远近只用于展示。点选星点查看复盘，点项目数量浏览清单。','Each selectable star represents a project, grouped by UTC date. Position, brightness and depth are illustrative. Select a star to explore it or the project count for a list.')}</p><p>${L('诞生取 GitHub 建仓日。千星取第千次可见获星事件，可能受取消、改名与缺档影响。早期传播只包含千星前可核对的最早外部帖子，无法证明首发或因果。','Creation uses GitHub repository dates. The 1,000th visible event may be affected by unstars, renames and missing data. Early posts show the earliest indexed external mention before 1,000. Timing alone cannot prove attribution.')}</p>`)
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
   focusStar(SKY.find(r=>r.id===pick))
  }
 })
 if(!SKY.some(r=>byDate[mode](r)?.startsWith(year)))reset()
 else loadGroups()
}
