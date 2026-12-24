const $=selector=>document.querySelector(selector), canvas=$('#stage>canvas')
const canEdit=location.protocol==='file:'||new URLSearchParams(location.search).has('edit')
const draftKey='tape-diary/'+location.pathname+'/'+($('#catalog').dataset.edition||'demo')
function cleanLink(s){
 if(!s)return ''
 try{const url=new URL(s);return url.protocol==='https:' && !url.username&&!url.password?url.href:''}catch{return ''}
}
function cleanPhoto(s){return /^data:image\/(?:png|webp|jpeg);base64,[a-z\d+/=]+$/i.test(s)?s:cleanLink(s)}
function validate(d){
 if(!Array.isArray(d?.tapes)||!Array.isArray(d?.shows))throw Error('请选择从磁带架导出的备份。')
 const ids=new Set()
 for(const a of d.tapes){
  if(!/^[a-zA-Z0-9_-]{1,48}$/.test(a.id)||ids.has(a.id)||typeof a.id!=='string')throw Error('磁带编号无效或重复。')
  ids.add(a.id)
  for(const k of ['title','artist','text','year'])a[k]=String(a[k]??'')
  if(!Array.isArray(a.images))a.images=[]
  a.image=cleanPhoto(a.image)
  a.images=(a.images||[]).map(cleanPhoto).filter(Boolean)
  a.url=cleanLink(a.url)
  a.credit=cleanLink(a.credit)
  if(!/^#[a-f\d]{6}$/i.test(a.color))a.color='#d9a460'
 }
 for(const row of d.shows){
  if(!row.city||![row.lat,row.lon].every(Number.isFinite)||Math.abs(row.lat)>90||Math.abs(row.lon)>180)throw Error('请检查城市的坐标。')
 }
 d.home=cleanLink(d.home)
 return d
}
function initial(){
 if(canEdit)try{
  const saved=localStorage.getItem(draftKey)
  if(saved)return validate(JSON.parse(saved))
 }catch{alert('浏览器无法读取之前的草稿。本次先显示原始内容。')}
 return validate(JSON.parse($('#catalog').textContent))
}
const data=initial(), records=data.tapes
const uniquePlaces=shows=>Array.from(new Map(shows.map(p=>[p.lat+':'+p.lon,p])).values())
document.title=data.name||'Tape Diary'
$('#intro span').textContent=document.title
$('.vol').textContent=String(records.length).padStart(2,'0')+' TAPES'
$('#profileHome').hidden=!data.home
$('#profileHome').href=data.home
if(data.home&&new URL(data.home).hostname!=='github.com')$('#profileHome').textContent='主页 ↗'
$('#tools').hidden=!canEdit
function alertText(msg){
 $('#notice').textContent=msg;$('#notice').hidden=!msg
}
function foreground(hex){
 const v=parseInt(hex.slice(1),16)
 return ((v>>16)*.299+(v>>8&255)*.587+(v&255)*.114)>140?'#181718':'#fff9ea'
}
// Draw an original label when the catalog has no artwork or a remote image fails.
function drawSleeve(g,x,y,w,a){
 g.save();g.translate(x,y);g.scale(w/400,w/400)
 g.beginPath();g.rect(0,0,400,400);g.clip()
 g.fillStyle=a.color;g.fillRect(0,0,400,400)
 g.fillStyle=foreground(a.color)
 g.font='bold 24px sans-serif';g.fillText(a.artist,20,40,360)
 g.font='17px monospace';g.fillText(a.title,20,67,356)
 g.beginPath();g.arc(252,273,173,0,Math.PI*2);g.fill()
 g.fillStyle=a.color
 for(let i=0;i<18;i++)g.fillRect(0,145+14*i,400,2+i/2)
 g.restore()
}
function sleeve(a){
 const c=document.createElement('canvas');c.width=c.height=360
 drawSleeve(c.getContext('2d'),0,0,c.width,a)
 return c.toDataURL()
}
function showCover(el,a){
 el.alt=a.title||'专辑封面'
 el.onerror=()=>{el.onerror=null;el.src=sleeve(a)}
 el.src=a.image||sleeve(a)
}
function loadTextureImage(src){
 if(!src)return Promise.reject(Error('No artwork'))
 return new Promise((resolve,reject)=>{
  const i=new Image()
  let timeout=setTimeout(()=>{i.src='';reject(Error('Image timeout'))},2500)
  if(src.startsWith('https:'))i.crossOrigin='anonymous'
  i.onload=()=>{clearTimeout(timeout);resolve(i)}
  i.onerror=()=>{clearTimeout(timeout);reject(Error('Image unavailable'))}
  i.src=src
 })
}
// WebGL-disabled browsers still get the complete map and list of shows.
function showFlatMap(show){
 const slot=$('#flatMap')
 slot.hidden=!show
 slot.replaceChildren()
 if(!show)return
 slot.append(atlasPaper)
 const g=atlasPaper.getContext('2d')
 for(const {x,y} of points){
  g.beginPath();g.arc(x*atlasPaper.width,y*atlasPaper.height,11,0,Math.PI*2);g.fillStyle='#251d19';g.fill()
 }
 if(data.shows.length){
  const details=document.createElement('details'),caption=document.createElement('summary')
  caption.textContent='演出足迹 · '+data.shows.length;details.append(caption)
  details.append(ticketPile(concertShelf.items).surface)
  details.ontoggle=()=>{if(!slot.hidden&&active()&&clock===1)draw(performance.now(),1)}
  slot.append(details)
 }
}

