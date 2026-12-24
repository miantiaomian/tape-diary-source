// 取出后停在合盖状态。只有按下和松开都在盒上且没有拖动时才打开。
function closedCase(){
 let waiting=false,gesture=null,frame=0,busy=false
 const stop=()=>{clearTimeout(wake);cancelAnimationFrame(frame);frame=0}
 function leave(){
  stop();waiting=busy=false;gesture=null
  stage.classList.remove('closed')
  canvas.removeAttribute('title')
  canvas.setAttribute('aria-label','打开的磁带盒和地图')
 }
 function hold(){
  waiting=true
  stage.classList.add('closed')
  stage.scrollTop=0
  canvas.setAttribute('aria-label','闭合的磁带盒。拖动旋转，点击或按回车打开。')
  draw(performance.now(),flat);drift()
 }
 function release(then){
  if(busy||!waiting)return
  stop();busy=true;gesture=null
  const begin=performance.now(),reset=view.straighten()
  const duration=reduced?0:Math.min(395,reset.angle*172)
  function align(now){
   const t=duration?smooth(now-begin,0,duration):1
   reset.pose(t)
   if(t<1){frame=requestAnimationFrame(align);return}
   leave();then(now)
  }
  frame=requestAnimationFrame(align)
 }
 function open(){
  release(now=>{start=now-flat*openingMs;draw(now);foley.opened()})
 }
 // 释放后先沿最后的拖动方向滑行，速度按真实时间衰减。
 // 静止片刻，再逐渐过渡到一圈 42 秒的匀速转动。
 let wake=0
 function drift(x=0,y=0){
  stop()
  if(!waiting||busy||gesture||reduced||document.hidden||document.querySelector('dialog[open]'))return
  let last=performance.now(),elapsed=0
  const decay=415,delay=1800,turn=Math.PI*2/42000
  function advance(now){
   if(!waiting||busy||gesture||document.hidden||document.querySelector('dialog[open]'))return
   const dt=Math.min(72,Math.max(0,now-last));last=now;elapsed+=dt
   const k=Math.exp(-dt/decay),f=decay*(1-k)/16
   const auto=turn*dt*smooth(elapsed,delay,delay+1400)
   if(Math.abs(x)+Math.abs(y)>.00009||auto)view.spin(x*f+auto,y*f)
   x*=k;y*=k
   if(elapsed<delay&&Math.abs(x)+Math.abs(y)<.00009){
    wake=setTimeout(()=>{last=performance.now();elapsed=delay;frame=requestAnimationFrame(advance)},delay-elapsed)
   }else frame=requestAnimationFrame(advance)
  }
  frame=requestAnimationFrame(advance)
 }
 document.addEventListener('visibilitychange',()=>{if(waiting&&!busy)drift()})
 document.addEventListener('close',e=>{if(e.target.matches('dialog')&&waiting&&!busy)drift()},true)

 canvas.addEventListener('pointerdown',e=>{
  if(!waiting||busy||!e.isPrimary||e.button!==0)return
  stop()
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,on:view.occupied(e.clientX,e.clientY),drag:false,vx:0,vy:0}
  canvas.setPointerCapture(e.pointerId)
 })
 function move(e){
  const g=gesture
  if(!g||e.pointerId!==g.id)return
  const dx=e.clientX-g.x,dy=e.clientY-g.y
  if(!g.drag&&Math.hypot(dx,dy)<5)return
  if(!dx&&!dy)return
  const factor=Math.PI/(scale()*108),ms=Math.max(7,e.timeStamp-g.t)
  view.spin(dx*factor,dy*factor)
  const mix=g.drag?1-Math.exp(-ms/37):1
  const norm=Math.min(16/ms,.088/(Math.hypot(dx,dy)*factor))
  g.vx+=(dx*factor*norm-g.vx)*mix
  g.vy+=(dy*factor*norm-g.vy)*mix
  g.drag=true;g.x=e.clientX;g.y=e.clientY;g.t=e.timeStamp
 }
 canvas.addEventListener('pointermove',move)
 canvas.addEventListener('pointercancel',()=>{gesture=null;drift()})
 canvas.addEventListener('pointerup',e=>{
  const g=gesture
  if(!g||g.id!==e.pointerId)return
  move(e);gesture=null
  if(g.drag){const weight=Math.exp(-Math.max(0,e.timeStamp-g.t-22)/52);drift(g.vx*weight,g.vy*weight);return}
  if(g.on)open()
  else release(back)
 })
 canvas.addEventListener('wheel',e=>{
  if(!waiting||busy||gesture||e.ctrlKey)return
  e.preventDefault();stop()
  const d=(e.deltaY||e.deltaX)*(e.deltaMode===1?15:1)*.005
  view.spin(e.shiftKey?0:d,e.shiftKey?d:0);drift()
 },{passive:false})
 window.addEventListener('keydown',e=>{
  if(!waiting||document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('button,a,input,dialog'))return
  if(e.key==='Enter'||e.key===' ')open()
  else if(e.key==='Escape')release(back)
  else if(!busy&&e.key.startsWith('Arrow')){
   stop()
   view.spin(({ArrowRight:1,ArrowLeft:-1}[e.key]||0)*.18,({ArrowUp:-1,ArrowDown:1}[e.key]||0)*.18);drift()
  }else return
  e.preventDefault();e.stopImmediatePropagation()
 },true)
 function scale(){return Math.min(3.78,stage.clientWidth/133,stage.clientHeight/134)}
 return {hold,leave,scale,get waiting(){return waiting}}
}

const profile=$('#profileHome'),stage=$('#stage'),slit=$('#slit'),sheet=$('#sheet'),switcher=$('#switcher')
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
const smooth=(t,a,b)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
let extent=0,view,model,pos=0,seq=0,raf=0,start=0,clock=1,ready=false
const active=()=>document.body.classList.contains('playing')
function updatePreview(a){
 const tape=document.querySelector('.tape[data-album="'+records.indexOf(a)+'"]')
 if(a.text){tape.title=a.text;tape.setAttribute('aria-description',a.text)}
 else{tape.removeAttribute('title');tape.removeAttribute('aria-description')}
}
function fill(a){
 const listen=$('#listen');$('#music').hidden=!(a.url||a.credit);listen.hidden=!a.url;listen.href=a.url||''
 $('#credit').hidden=!a.credit;$('#credit').href=a.credit||'#';$('#credit').textContent=(a.source||'专辑来源')+' ↗'
 $('#editTape').hidden=!canEdit
 updatePreview(a)
 sheet.classList.toggle('empty',!a.text&&!a.images.length)
 $('#number').textContent=String(pos+1).padStart(2,'0')+(a.year?'   /   '+a.year:'')
 const cover=$('.cover img'); showCover(cover,a)
 $('#sheet h2').textContent=a.artist
 $('#title').textContent='《'+a.title+'》'
 const story=$('#story');story.replaceChildren()
 for(const part of a.text.split(/(\n{2,})/)){
  if(part.startsWith('\n\n'))story.append(part)
  else if(part){const p=document.createElement('p');p.textContent=part;story.append(p)}
 }
 const photos=$('#photos');photos.replaceChildren()
 let row
 a.images.forEach((url,i)=>{
  if(i%2===0){row=document.createElement('div');photos.append(row)}
  const image=new Image();image.src=url;image.alt=a.title;image.draggable=false
  image.style.flex='1 1 0%'
  row.append(image)
 })
 $('#foot').textContent=a.genre||a.artist
 $('#count').textContent=String(pos+1).padStart(2,'0')+' / '+records.length
}
const closed=closedCase()
function draw(now,reverseTime,lift=null){
 if(!active()||!ready)return
 if(!start)start=now
 clock=reverseTime??(reduced||!view?1:Math.min(1,(now-start)/openingMs))
 if(closed.waiting)clock=flat
 const layout=arrange()
 if(view&&clock<.45){
  layout.scale+=(closed.scale()-layout.scale)*(1-smooth(clock,flat,.45))
  if(clock<=flat)layout.height=stage.clientHeight
 }
 const {w,height,scale,top,mobile,x,y,mapX,mapY}=layout
 const feed=smooth(clock,.623,.99)
 canvas.style.height=height+'px'
 if(view)view.render({...layout,t:clock,feed,lift})
 slit.classList.toggle('inMesh',!!extent)
 slit.style.cssText=!view?'top:'+(top+$('#flatMap').offsetHeight+18)+'px':'left:'+(x-45*scale)+'px;top:'+(view?y-1:top)+'px;width:'+90*scale+'px;'+(extent?'height:'+((extent-3.4)*scale)+'px':'')
 slit.hidden=!feed
 if(extent)sheet.style.transform='';else sheet.style.transform='translateY('+(-100*(1-feed))+'%)'
 pinLayer.hidden=clock<.66||!view
 if(!pinLayer.hidden){
  placePins(layout)
  if(printOnOpen&&clock>=.995&&!leaving)showSelectedTicket()
 }
 switcher.hidden=clock<1
 switcher.style.left=(mobile||!view?w/2:mapX)+'px'
 switcher.style.top=(mobile||!view?slit.offsetTop+(extent?slit.offsetHeight:sheet.offsetHeight)+4:mapY+42*scale)+'px'
 const player=$('#music')
 player.style.left=switcher.style.left
 player.style.top=(parseFloat(switcher.style.top)+38)+'px'
 if(clock<1&&!leaving&&!trip&&!closed.waiting)raf=requestAnimationFrame(draw)
}
// 抽出、托平、开盒分别用同一段动作反向放回。切换期间只保留一盒被选中的磁带。
const desk=$('#desk')
let goingBack=false,leaving=false,trip=null
const flat=.055,openingMs=2590,flightMs=585
// 在磁带架停留时预取这盒磁带所需的图片，移动经过时跳过。
function anticipatePick(){
 if(navigator.connection?.saveData)return
 let hold
 desk.querySelectorAll('.tape').forEach((tape,i)=>{
  const prepare=()=>{
   clearTimeout(hold)
   hold=setTimeout(async()=>{
    if(active()||(!tape.matches(':hover')&&!tape.matches(':focus-visible')))return
    const a=records[i]
    for(const path of [a.image,...a.images]){const image=new Image();if(path&&!path.startsWith("https:"))image.src=path}
   },120)
  }
  tape.addEventListener('pointerenter',prepare)
  tape.addEventListener('focus',prepare)
  tape.addEventListener('pointerleave',()=>clearTimeout(hold))
  tape.addEventListener('blur',()=>clearTimeout(hold))
 })
}
function getModel(){
 if(!model&&(!window.WebGL2RenderingContext||!canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})))return Promise.resolve(null)
 if(!model)model=initScene().catch((err)=>{console.warn(err);model=null;return null})
 return model
}
function clearTrip(){
 if(trip){
  for(const effect of trip.effects)effect.cancel()
  trip.target.style.removeProperty('opacity')
  trip=null
 }
 desk.style.removeProperty('opacity')
 canvas.style.removeProperty('opacity')
 desk.inert=false;stage.inert=false
}
function startTrip(target,outward){
 // 读出点击瞬间的悬停位移，避免鼠标离开时纸脊先弹回去。
 const startStyle=outward?getComputedStyle(target).transform:
   (innerWidth<=760?'translateX(1.5%)':'translateX(4%)')
 document.body.className='wall playing transfer'+(outward?'':' returning')
 desk.inert=true
 if(!outward){
  window.scrollTo(0,history.state?.scroll||0)
  const b=target.getBoundingClientRect()
  if(b.top<0||b.bottom>innerHeight)target.scrollIntoView({block:'nearest'})
 }
 const group=target.querySelector('.shell').getBBox()
 const width=target.offsetWidth
 const room=(innerWidth/2-6)/width-(group.x+group.width-250)/500
 const leftRoom=(innerWidth/2-7)/width-(250-group.x)/500
 const shift=room<.085&&leftRoom>room ? -Math.min(.11,leftRoom) : Math.min(innerWidth<=760 ? .105 : .19,room)
 const offset=(shift*100)+'%'
 const effects=[]
 function move(el,keyframes){
  const effect=el.animate(keyframes,{duration:258,easing:'cubic-bezier(.32,.04,.3,1)',fill:'both'})
  if(!outward)effect.finish()
  effects.push(effect)
  return effect
 }
 const slide=move(target,[{transform:startStyle},{transform:'translateX('+offset+')'}])
 let above=true
 for(const other of desk.querySelectorAll('.tape')){
  if(other===target){above=false;continue}
  move(other,[{transform:'translateY(0)',opacity:1},{transform:'translateY('+(above?-5:5)+'px)',opacity:.66}])
 }
 trip={target,effects,slide,p:outward?0:1,pose:null}
 desk.style.opacity=outward?'1':'0'
 canvas.style.opacity=outward?'0':'1'
}
function sourcePose(){
 // 使用实际文字标签的屏幕坐标，处理首尾两盒、窄屏和页面滚动。
 const face=trip.target.querySelector('.shell svg')
 const m=face.getScreenCTM(),frame=canvas.getBoundingClientRect()
 const center=new DOMPoint(250,21).matrixTransform(m)
 return {x:center.x-frame.left,y:center.y-frame.top,width:500*Math.hypot(m.a,m.b),
  height:42*Math.hypot(m.c,m.d),angle:Math.atan2(m.b,m.a)}
}
function flightFrame(p){
 const t=trip
 t.p=p
 if(!t.pose)t.pose=sourcePose()
 if(view){
  canvas.style.opacity=String(smooth(p,0,.11))
  t.target.style.opacity=String(1-smooth(p,.07,.15))
  desk.style.opacity=String(1-smooth(p,.08,.74))
  draw(performance.now(),flat,{...t.pose,p})
 }else{
  // WebGL 不可用时仍保留抽盒动作，手记使用原生排版。
  desk.style.opacity=String(1-p)
  stage.style.opacity=String(p)
 }
}
function travel(token,reverse){
 const initial=trip.p
 let began=0
 function advance(now){
  if(seq!==token||!trip)return
  if(!began)began=now
  const d=(now-began)/(view?flightMs:260)
  const p=Math.min(1,Math.max(0,initial+(reverse?-d:d)))
  flightFrame(p)
  if(reverse?p>0:p<1){raf=requestAnimationFrame(advance);return}
  if(reverse){putAway(token);return}
  clearTrip()
  stage.style.removeProperty('opacity')
  document.body.className='playing'
  if(view){closed.hold();return}
  start=now-flat*openingMs
  draw(now)
  foley.opened()
 }
 raf=requestAnimationFrame(advance)
}
function finishShelf(){
 const target=desk.querySelector('.tape[aria-current]')
 ready=false;leaving=false;goingBack=false
 clearTrip()
 stage.style.removeProperty('opacity')
 document.body.className='wall'
 desk.prepend(profile)
 target?.focus({preventScroll:true})
}
function putAway(token){
 canvas.hidden=true
 for(const effect of trip.effects)effect.reverse()
 trip.slide.finished.then(()=>{if(token===seq)finishShelf()}).catch(()=>{})
}
async function load(i,replay=false){
 if(leaving)return

 const token=++seq;pos=i
 const a=records[i]
 printOnOpen=true;hidePlace();pinLayer.hidden=true;ready=false;cancelAnimationFrame(raf)
 if(replay){
  stage.scrollTop=0;slit.hidden=switcher.hidden=canvas.hidden=true
  $('#loading').hidden=false
 }
 const fresh=()=>token===seq&&!leaving&&active()
 const prepared=getModel()
 const [scene,maps]=await Promise.all([prepared,artwork(a).catch(()=>null)])
 if(!fresh())return
 view=maps?scene:null
 if(view){
  try{await view.update(maps,fresh)}catch(error){console.warn(error);view=null}
  if(!fresh())return
 }
 fill(a)
 showFlatMap(!view)
 stage.classList.toggle('plain',!view)
 extent=view&&maps.note?maps.note.logicalHeight/18:0
 $('#loading').hidden=true
 canvas.hidden=!view
 ready=true
 start=replay?0:performance.now()-3000
 if(trip){
  // 利用纸脊滑出的时间预热材质。首帧就绪前保留磁带架。
  if(view)draw(performance.now(),flat)
  else{stage.style.opacity='0';draw(performance.now(),1)}
  await trip.slide.finished.catch(()=>{})
  if(!fresh())return

  travel(token,false)
 }else{
  if(view&&replay){closed.hold();return}
  draw(performance.now())
  if(replay){foley.opened()}
 }
}
function returnToStack(){
 if(leaving)return
 leaving=true
 const token=++seq,from=clock,scroll=stage.scrollTop
 cancelAnimationFrame(raf);hidePlace();alertText('')
 document.body.classList.add('returning')
 stage.inert=true
 if(trip){
  if(trip.p===0)putAway(token)
  else travel(token,true)
  return
 }
 const target=desk.querySelector('.tape[aria-current]')
 const duration=ready&&view?Math.max(0,from-flat)*1170:0
 const started=performance.now()
 function fold(now){
  if(seq!==token)return
  const elapsed=Math.max(0,now-started)
  stage.scrollTop=duration?scroll*(1-smooth(elapsed,0,Math.min(420,duration))):0
  if(duration)draw(now,Math.max(flat,from-elapsed/1170))
  if(elapsed<duration){raf=requestAnimationFrame(fold);return}
  if(!ready){document.body.className='wall';window.scrollTo(0,history.state?.scroll||0);finishShelf();return}
  startTrip(target,false)
  travel(token,true)
 }
 raf=requestAnimationFrame(fold)
}
function renderPage(){
 closed.leave();view?.reset()
 goingBack=false
 const index=records.findIndex(r=>location.hash==='#album-'+r.id)
 if(index<0){foley.cancel()}
 if(index<0&&active()&&!reduced){returnToStack();return}
 const fromStack=!active()&&document.body.classList.contains('wall')
 ++seq;ready=false;leaving=false;cancelAnimationFrame(raf);clearTrip();alertText('')
 stage.style.removeProperty('opacity')
 if(index<0){hidePlace();document.body.className='wall';desk.prepend(profile);window.scrollTo(0,history.state?.scroll||0);return}
 const tapes=desk.querySelectorAll('.tape'),target=tapes[index]
 if(fromStack&&!reduced)startTrip(target,true)
 else document.body.className='playing'
 tapes.forEach((el,i)=>{if(i===index)el.setAttribute('aria-current','true');else el.removeAttribute('aria-current')})
 stage.prepend(profile)
 stage.focus({preventScroll:true})
 load(index,true).catch(()=>{
  if(pos!==index||leaving)return
  clearTrip();document.body.className='playing'
  alertText('打开失败，请刷新重试。')
 })
}
window.addEventListener('resize',()=>{
 if(trip){trip.pose=null;return}
 if(!ready||leaving)return
 cancelAnimationFrame(raf);draw(performance.now())
})




function go(hash,replace=false){
 if(!replace)history.replaceState({...history.state,scroll:window.scrollY},'')
 history[replace?'replaceState':'pushState'](replace?history.state:{inside:true},'',hash)
 renderPage()
}
function back(){
 if(leaving||goingBack)return
 if(history.state?.inside){goingBack=true;history.back()}
 else{history.replaceState(null,'',location.href.split('#')[0]);renderPage()}
}
history.scrollRestoration='manual'
let tap=null
setupShelf((i,button,e)=>{
 tap=e.detail>0?{x:e.clientX,y:e.clientY,time:e.timeStamp}:null
 foley.arm();go('#album-'+records[i].id)
})
anticipatePick()
foley.attach()
records.forEach(updatePreview)
if('requestIdleCallback' in window)requestIdleCallback(getModel,{timeout:1100})
else setTimeout(getModel,260)
let down
for(const el of [stage]){
 el.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY,e.target]})
 el.addEventListener('click',e=>{
  if(closed.waiting||!down||e.target!==down[2]||Math.hypot(e.clientX-down[0],e.clientY-down[1])>7)return
  if(e.target.closest('#appear,.pin,#profileHome,#flatMap'))return
  // 同一位置的第二下可能已经落在刚出现的黑色背景上。
  const first=tap;tap=null
  if(first&&e.timeStamp-first.time<420&&Math.hypot(e.clientX-first.x,e.clientY-first.y)<24)return
  if(e.target===stage||e.target===slit||(e.target===canvas&&(!view||!view.occupied(e.clientX,e.clientY))))back()
 })
}
function step(delta){if(!leaving&&!goingBack&&!trip){foley.arm();go('#album-'+records[(pos+delta+records.length)%records.length].id,true)}}
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1)
window.addEventListener('keydown',e=>{
 if((e.target.matches?.('input[type=range]')&&e.key.startsWith('Arrow'))||document.querySelector('dialog[open]')||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
 if(e.key==='Escape'&&active())back()
 if(active()&&e.key==='ArrowLeft')step(-1)
 if(active()&&e.key==='ArrowRight')step(1)
})
window.addEventListener('popstate',renderPage)
renderPage()



