// The whole sky shares a camera. Quarterly groups supply the initial layout
// only. Project the points and the lines from the same XYZ coordinates.
function skyCamera(atlas, beforeGesture) {
 const field=$('constellations'), background=atlas.querySelector('.space')
 const motion=$('motion'), journey=$('journey'), reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const clamp=(x,low,high)=>Math.min(high,Math.max(low,x))
 const origin=()=>({yaw:0,pitch:0,zoom:1,dx:0,dy:0})
 const camera=origin(), target=origin(), pointers=new Map()
 let paused=reduce.matches, visible=true, groups=[], stars=[]
 let w=1,h=1,clock=0,last=0,frame=0
 let hover=null, focus=null, aimX=0, aimY=0, panX=0, panY=0
 let dragged=false, start=null, flight=null, progress=0, leaving=false
 try{paused||=localStorage.getItem('skyPaused')==='1'}catch{}
 function particle(button,[u,v]){
  let seed=Number(button.dataset.pick)>>>0
  const random=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
  const major=button.classList.contains('major')
  return {button,major,u:.5+(u-50)/112,v:.5+(v-43)/96,
   depth:major ? .12+.16*random():(random()-.55)*.76,
   phase:random()*Math.PI*2,tilt:random()*Math.PI*2,
   speed:.37+random()*.38,radius:.019+random()*.016}
 }
 // Spread coincident targets in screen space. Do not clamp hidden objects
 // against the viewport edge during zoom or rotation.
 function separate(){
  const gap=w<640?17:20
  const passes=w<640?7:3
  for(let pass=0;pass<passes;pass++){
   for(let i=0;i<stars.length;i++){
    const a=stars[i]
    for(let j=0;j<i;j++){
     const b=stars[j], dx=a.x-b.x, dy=a.y-b.y
     const min=gap+(a.major||b.major?5:0)
     if(Math.abs(dx)>=min||Math.abs(dy)>=min)continue
     const dist=Math.hypot(dx,dy)
     if(dist>=min||!dist)continue
     const shift=(min-dist)/dist
     const pushA=b.locked?shift:shift*.5, pushB=a.locked?shift:shift*.5
     if(!a.locked){a.x+=dx*pushA;a.y+=dy*pushA}
     if(!b.locked){b.x-=dx*pushB;b.y-=dy*pushB}
    }
   }
  }
 }
 function project(dt){
  const damping=dt?1-Math.exp(-dt*7):1
  panX+=(aimX-panX)*damping
  panY+=(aimY-panY)*damping
  const yaw=camera.yaw+.048*panX+.014*Math.sin(clock*.24)
  const pitch=camera.pitch-.065*panY+.022*Math.sin(clock*.19)
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
  const lens=2.25, unit=Math.min(w,h,376)
  for(const p of stars){
   p.locked=dt>0&&!dragged&&(p.button===hover||p.button===focus)
   if(p.locked)continue
   const t=clock*p.speed+p.phase
   const driftX=unit*p.radius*Math.cos(t)/w, driftY=unit*p.radius*Math.sin(.87*t+p.tilt)/h
   // Back-project the anchors so the neutral view fits on any aspect ratio.
   const z=p.depth+.047*Math.sin(.66*t+p.tilt)
   const x=(p.baseX+driftX)*(1-p.depth/lens)
   const y=(p.baseY+driftY)*(1-p.depth/lens)
   const rotated=z*cy-x*sy
   p.z=rotated*cp+y*sp
   const scale=lens/(lens-p.z)
   const px=(.5+camera.dx+(x*cy+z*sy)*scale*camera.zoom)*w
   const py=(.5+camera.dy+(y*cp-rotated*sp)*scale*camera.zoom)*h
   const blend=dt?1-Math.exp(-dt*18):1
   p.x=dt?p.x+(px-p.x)*blend:px
   p.y=dt?p.y+(py-p.y)*blend:py
   p.size=clamp((1+p.z*.58)*Math.pow(camera.zoom,.28),.72,1.72)
  }
  separate()
 }
 function paint(){
  const f=progress*progress*(3-2*progress)
  const anchor=flight?.star
  // The camera travels along the viewing ray. Different distances change
  // by different amounts so foreground stars pass faster than distant ones.
  const centerX=anchor?anchor.x+(flight.destX-anchor.x)*f:0
  const centerY=anchor?anchor.y+(flight.destY-anchor.y)*f:0
  const tx=-panX*4-Math.sin(camera.yaw)*16-camera.dx*20
  const ty=-panY*3-Math.sin(camera.pitch)*9-camera.dy*10
  const backdropScale=1.025+Math.max(0,camera.zoom-1)*.045+f*.44
  background.style.transform=`translate3d(${tx}px,${ty}px,0) scale(${backdropScale})`
  for(const p of stars){
   const distance=1.75-p.z*.75
   const magnify=anchor?distance/Math.max(.14,distance-f*1.38):1
   p.px=anchor?centerX+(p.x-anchor.x)*magnify:p.x
   p.py=anchor?centerY+(p.y-anchor.y)*magnify:p.y
   const outside=!anchor&&(p.px<0||p.px>w||p.py<0||p.py>h)
   if(outside!==p.outside){
    p.button.style.visibility=outside?'hidden':''
    p.outside=outside
   }
   const el=p.button
   const size=p.size*(p===anchor?1+1.8*f:Math.min(2.1,Math.sqrt(magnify)))
   el.style.transform=`translate3d(${(p.px-p.group.left).toFixed(2)}px,${(p.py-p.group.top).toFixed(2)}px,0) translate(-50%,-50%) scale(${size.toFixed(3)})`
   el.classList.toggle('edgeLeft',p.px<w*.15)
   el.classList.toggle('edgeRight',p.px>w*.85)
   el.classList.toggle('above',p.py>h-44)
   el.classList.toggle('belowLabel',p.py<44)
   el.style.setProperty('--layer',Math.round(100+p.z*100))
   el.style.opacity=String(p===anchor?1:clamp(.9+p.z*.62,.52,1)*(1-f*.92))
  }
  for(const g of groups){
   g.path.setAttribute('points',g.line.map(i=>{
    const p=g.stars[i]
    return (p.px-g.left).toFixed(2)+','+(p.py-g.top).toFixed(2)
   }).join(' '))
  }
  if(flight)journey.style.setProperty('--approach',String(f))
 }
 function resize(){
  const area=field.getBoundingClientRect()
  w=area.width||1;h=area.height||1
  for(const g of groups){
   const box=g.el.getBoundingClientRect()
   g.left=box.left-area.left;g.top=box.top-area.top
   g.path.ownerSVGElement.setAttribute('viewBox',`0 0 ${box.width||1} ${box.height||1}`)
   for(const p of g.stars){
    p.baseX=(g.left+p.u*box.width)/w-.5
    p.baseY=(g.top+p.v*box.height)/h-.5
   }
  }
  if(flight)destination()
  project(0);paint()
 }
 function live(){return !paused&&visible&&!document.hidden&&!$('dialog').open}
 function moving(){return Object.keys(camera).some(k=>camera[k]!==target[k])}
 function sync(){
  const run=flight?(leaving||progress<1):live()||moving()
  atlas.classList.toggle('still',!live()||!!flight)
  if(!run){cancelAnimationFrame(frame);frame=last=0}
  else if(!frame)frame=requestAnimationFrame(animate)
  const label=paused?L('开启星点浮动','Start star motion'):L('暂停星点浮动','Pause star motion')
  motion.title=label
  motion.setAttribute('aria-label',label)
  motion.setAttribute('aria-pressed',String(!paused))
 }
 function animate(now){
  frame=requestAnimationFrame(animate)
  if(last&&now-last<29&&!flight&&!moving())return
  const dt=last?Math.min((now-last)/1000,.07):1/60
  last=now
  if(flight){
   progress=clamp(progress+(leaving?-dt/.52:dt/.98),0,1)
   paint()
   if(progress===1||progress===0)finishFlight()
   return
  }
  const shifting=moving()
  if(shifting){
   const blend=reduce.matches||pointers.size?1:1-Math.exp(-dt*15)
   for(const k of Object.keys(camera)){
    camera[k]+=(target[k]-camera[k])*blend
    if(Math.abs(target[k]-camera[k])<.0002)camera[k]=target[k]
   }
  }
  if(live())clock+=dt
  project(shifting?0:dt)
  paint()
  if(!live()&&!moving())sync()
 }
 function change(){
  hover=focus=null
  $('zoomLevel').textContent=Math.round(target.zoom*100)+'%'
  $('zoomIn').disabled=target.zoom>=3.5
  $('zoomOut').disabled=target.zoom<=.65
  field.classList.toggle('distant',target.zoom<.86)
  field.classList.toggle('near',target.zoom>1.6)
  if(reduce.matches||pointers.size){
   Object.assign(camera,target);project(0);paint()
  }
  sync()
 }
 function home(){
  if(flight)return
  Object.assign(target,origin())
  // Return along the shortest arc, even after several full turns.
  camera.yaw=Math.atan2(Math.sin(camera.yaw),Math.cos(camera.yaw))
  aimX=aimY=panX=panY=0
  change()
 }
 function zoom(factor,clientX,clientY){
  const box=field.getBoundingClientRect()
  const x=clientX==null?0:(clientX-box.left)/w-.5
  const y=clientY==null?0:(clientY-box.top)/h-.5
  const next=clamp(target.zoom*factor,.65,3.5), ratio=next/target.zoom
  const bound=Math.max(0,(next-1)*.44)
  target.dx=clamp(x+(target.dx-x)*ratio,-bound,bound)
  target.dy=clamp(y+(target.dy-y)*ratio,-bound,bound)
  target.zoom=next
  change()
 }
 function rotate(dx,dy){
  target.yaw+=dx/Math.max(300,w)*Math.PI*1.5
  target.pitch=clamp(target.pitch-dy/Math.max(290,h)*Math.PI*.92,-1.38,1.38)
  change()
 }
 function distance(){
  const [a,b]=pointers.values()
  return Math.hypot(a.x-b.x,a.y-b.y)
 }
 field.addEventListener('pointerdown',e=>{
  if(e.button!==0||flight)return
  beforeGesture()
  if(!pointers.size){dragged=false;start={x:e.clientX,y:e.clientY}}
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  e.target.setPointerCapture(e.pointerId)
  if(pointers.size>1)dragged=true
  field.classList.add('grabbing')
 })
 field.addEventListener('pointermove',e=>{
  const prior=pointers.get(e.pointerId)
  if(!prior)return
  const x=e.clientX,y=e.clientY
  if(!dragged&&Math.hypot(x-start.x,y-start.y)<5)return
  dragged=true
  const span=pointers.size===2?distance():0
  pointers.set(e.pointerId,{x,y})
  if(span>0){
   const [a,b]=pointers.values()
   zoom(distance()/span,(a.x+b.x)/2,(a.y+b.y)/2)
  }else if(pointers.size===1)rotate(x-prior.x,y-prior.y)
 })
 function release(e){
  if(!pointers.delete(e.pointerId)||pointers.size)return
  field.classList.remove('grabbing')
  if(dragged)window.setTimeout(()=>{if(!pointers.size)dragged=false},120)
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])field.addEventListener(type,release)
 field.addEventListener('click',e=>{
  if(dragged&&e.detail!==0){e.stopPropagation();e.preventDefault()}
 },true)
 field.addEventListener('wheel',e=>{
  if(flight||e.ctrlKey||e.metaKey||!e.deltaY)return
  const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?h:1)
  if((target.zoom===.65&&pixels>0)||(target.zoom===3.5&&pixels<0))return
  e.preventDefault();beforeGesture()
  zoom(Math.exp(-clamp(pixels,-235,235)*.0021),e.clientX,e.clientY)
 },{passive:false})
 field.addEventListener('dblclick',e=>{if(e.target.closest('.starpoint')==null)home()})
 field.addEventListener('keydown',e=>{
  const action={ArrowLeft:()=>rotate(-50,0),ArrowRight:()=>rotate(50,0),
   ArrowUp:()=>rotate(0,-28),ArrowDown:()=>rotate(0,28),Home:home,
   '+':()=>zoom(1.25),'=':()=>zoom(1.25),'-':()=>zoom(.8)}[e.key]
  if(action&&!e.metaKey&&!e.ctrlKey){e.preventDefault();action()}
 })
 $('zoomIn').onclick=()=>zoom(1.25)
 $('zoomOut').onclick=()=>zoom(.8)
 $('resetView').onclick=home
 function destination(){
  const first=journey.querySelector('.plot circle.star').getBoundingClientRect()
  const area=field.getBoundingClientRect()
  flight.destX=first.x+first.width/2-area.x
  flight.destY=first.y+first.height/2-area.y
 }
 function approach(button){
  const star=stars.find(p=>p.button===button)
  if(!star||flight)return
  Object.assign(target,camera)
  $('zoomLevel').textContent=Math.round(camera.zoom*100)+'%'
  progress=0;leaving=false
  flight={star}
  button.classList.add('destination')
  atlas.classList.add('flying')
  journey.style.setProperty('--approach','0')
  journey.showModal()
  journey.scrollTop=0
  destination()
  if(reduce.matches){progress=1;paint();finishFlight()}
  else sync()
 }
 function finishFlight(){
  if(leaving){
   const source=flight.star.button
   flight=null
   source.classList.remove('destination')
   atlas.classList.remove('flying')
   journey.close()
   source.focus({preventScroll:true})
   paint()
  }else{
   journey.classList.add('arrived')
   journey.querySelector('.route').inert=false
  }
  sync()
 }
 function back(){
  if(!flight||leaving)return
  leaving=true
  journey.classList.remove('arrived')
  journey.querySelector('.route').inert=true
  if(reduce.matches||progress===0){progress=0;finishFlight()}
  else sync()
 }
 journey.addEventListener('cancel',e=>{e.preventDefault();back()})
 journey.addEventListener('click',e=>{if(e.target.closest('#backToSky'))back()})
 motion.onclick=()=>{
  paused=!paused
  if(paused){aimX=aimY=panX=panY=0;project(0);paint()}
  try{localStorage.setItem('skyPaused',paused?'1':'0')}catch{}
  sync()
 }
 reduce.addEventListener('change',e=>{paused=e.matches;sync()})
 atlas.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||paused||flight||pointers.size)return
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
 function mount(layouts){
  hover=focus=null
  groups=Array.from(field.children,(el,q)=>{
   const {points,line}=layouts[q]
   const group={el,path:el.querySelector('polyline')}
   group.stars=Array.from(el.querySelectorAll('.starpoint'),(button,i)=>({...particle(button,points[i]),group}))
   group.line=line.slice(0,group.stars.length)
   return group
  })
  stars=groups.flatMap(g=>g.stars)
  resize()
 }
 return {mount,home,approach}
}
