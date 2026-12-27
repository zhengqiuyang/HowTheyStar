'use strict'
if(view==='project'&&payload.curve?.timeline?.milestones?.[1000]){
 const save=document.createElement('button')
 save.id='savePoster'
 save.className='tag'
 save.textContent=L('下载千星图','Save chart')+' ↓ PNG'
 const actions=document.querySelector('.mast .actions')
 actions.insertBefore(save,actions.querySelector('small'))
 function renderChart(){
  const {latest:r,curve}=payload
  const data=series(curve),first=data[0][1],last=data.at(-1)[1]
  const canvas=document.createElement('canvas')
  canvas.width=1200;canvas.height=630
  const c=canvas.getContext('2d'),gold='#ffda96',silver='#b3bfd9'
  function glow(x,y,radius,fill){
   const g=c.createRadialGradient(x,y,0,x,y,radius)
   g.addColorStop(0,fill);g.addColorStop(1,'transparent')
   c.fillStyle=g;c.fillRect(x-radius,y-radius,radius*2,radius*2)
  }
  function star(x,y,size,fill){
   c.fillStyle=fill;c.beginPath()
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4,rad=i%2?size/4:size
    c.lineTo(x+Math.sin(a)*rad,y+Math.cos(a)*rad)
   }
   c.closePath();c.fill()
  }
  function text(str,x,y,size,color,align='left',max=1060,family='Arial',weight=400){
   c.textAlign=align;c.fillStyle=color
   let s=size
   do{c.font=weight+' '+s+'px '+family+', "Microsoft YaHei", sans-serif';s--}while(s>=19&&c.measureText(str).width>max)
   if(c.measureText(str).width>max){
    while(str.length&&c.measureText(str+'…').width>max)str=str.slice(0,-1)
    str+='…'
   }
   c.fillText(str,x,y)
  }
  function line(x1,y1,x2,y2,stroke){
   c.strokeStyle=stroke;c.lineWidth=1;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()
  }
  c.fillStyle='#090c18';c.fillRect(0,0,1200,630)
  glow(942,280,590,'#38437699');glow(235,616,460,'#41314780')
  let seed=Number(r.id)>>>0
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  for(let i=0;i<1150;i++){
   const x=random()*1200,y=random()*630,z=random()
   if(z>.994)star(x,y,4,'#ffedbc99')
   else{c.fillStyle='rgba(230,239,255,'+(random()*.46)+')';c.fillRect(x,y,z*1.8,z*1.8)}
  }
  star(79,55,17,gold)
  text('HowTheyStar',109,63,25,'#fff5df','left',300,'Georgia',600)
  text('01   /   FIRST 1,000 STARS',1132,62,17,gold,'right',440,'Consolas')
  text(r.name,64,150,56,'#f5f6ff','left',710,'Arial',600)
  text(L('从首星到千星','Time from 1 to 1,000 stars'),1130,110,17,silver,'right')
  text(elapsed(curve.timeline.milestones).trim(),1132,157,39,gold,'right',340,'Georgia')
  const x=t=>108+1004*(t-first)/Math.max(1,last-first),y=n=>465-247*(n-1)/999
  for(const n of [1,250,500,750,1000]){
   text(num(n),88,y(n)+6,17,silver,'right',90,'Consolas')
   line(107,y(n),1113,y(n),'#c4d0ff2a')
  }
  const post=(curve.posts||[]).filter(p=>p.source!=='Release'&&p.time>=first&&p.time<last).sort((a,b)=>a.time-b.time)[0]
  if(post){
   const xp=x(post.time)
   c.setLineDash([5,5]);line(xp,203,xp,465,'#93eddf90');c.setLineDash([])
   star(xp,203,6,'#93eddf')
  }
  c.beginPath()
  data.forEach(([n,t])=>c.lineTo(x(t),y(n)))
  c.lineWidth=3;c.strokeStyle=gold;c.stroke()
  const area=c.createLinearGradient(0,210,0,470)
  area.addColorStop(0,'#ffc76e47');area.addColorStop(1,'#ffc76e02')
  c.lineTo(x(last),465);c.closePath();c.fillStyle=area;c.fill()
  for(const [n,t] of data){
   glow(x(t),y(n),n===1000?74:22,'#fbcc6666')
   c.beginPath();c.arc(x(t),y(n),4,0,7);c.fillStyle='#fff1c4';c.fill()
   if(n===1||n===1000)star(x(t),y(n),20,'#fff4ce')
  }
  text(stamp(first),108,501,17,silver,'left',340,'Consolas')
  text(stamp(last),1112,501,17,silver,'right',340,'Consolas')
  if(post)text('✦  '+post.source+'  ·  '+stamp(post.time),610,501,17,'#93eddf','center',375,'Consolas')
  line(66,540,1132,540,'#ffffff26')
  text(L('观测到的获星里程碑 · 连线为示意 · UTC','Observed star milestones · Lines connect samples · UTC'),66,588,17,silver)
  text('zhengqiuyang.github.io/HowTheyStar',1132,588,17,gold,'right',455,'Consolas')
  return canvas
 }
 save.onclick=()=>{
  renderChart().toBlob(blob=>{
   if(!blob){save.textContent=L('生成失败，重试','Retry chart');return}
   const link=document.createElement('a')
   link.href=URL.createObjectURL(blob)
   link.download='HowTheyStar-'+payload.latest.name.replace('/','-')+'-1000.png'
   link.click()
   setTimeout(()=>URL.revokeObjectURL(link.href),3000)
  },'image/png')
 }
}
