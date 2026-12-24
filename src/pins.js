// The catalog stays empty until the owner adds a show. The demo can be removed with the sample tapes.
const demo=!data.shows.length&&(records.some(t=>t.sample)||canEdit)
const examples=[{date:'2025-06-20',city:'重庆',cityEnglish:'Chongqing',event:'當代電影大師',subtitle:'MODERN CINEMA MASTER',venue:'寅派动力',lat:29.56,lon:106.55,ticketIndex:5}]
const concertShelf=createTicketShelf(demo?examples:data.shows,0,demo)
const samePlace=(route,show)=>route.lat===show.lat&&route.lon===show.lon
let printOnOpen=false
function showSelectedTicket(){
 printOnOpen=false
 const selected=concertShelf.selected()
 if(!selected||picked>=0)return
 const cityIndex=routes.findIndex(route=>samePlace(route,selected))
 if(cityIndex>=0)reveal(cityIndex,selected)
}
const atlasPaper=document.createElement('canvas')
atlasPaper.width=1260;atlasPaper.height=760
const routes=uniquePlaces(concertShelf.items.map(item=>item.row))
const points=TapeAtlas.draw(atlasPaper,routes)
const pinLayer=$('#pins'),aside=$('#appear')
let picked=-1
const pins=routes.map(({city:name},index)=>{
 const pin=document.createElement('button')
 pin.className='pin';pin.id='pin-'+index
 pin.setAttribute('aria-label',name+'的演出');pin.setAttribute('aria-expanded','false')
 pin.setAttribute('aria-controls','appear')
 pin.style.left=(points[index].x*100)+'%';pin.style.top=(points[index].y*100)+'%'
 pin.onpointerenter=e=>{if(e.pointerType==='mouse')reveal(index)}
 pin.onfocus=()=>{if(pin.matches(':focus-visible'))reveal(index)}
 pin.onclick=()=>{reveal(index);fitTicket()}
 pinLayer.append(pin)
 return pin
})
function hidePlace(){
 picked=-1
 pins.forEach(p=>p.setAttribute('aria-expanded','false'))
 aside.classList.remove('on')
 aside.setAttribute('aria-hidden','true')
}
function fitTicket(){
 if(!aside.classList.contains('on')||leaving||trip)return
 const y=aside.offsetTop-stage.scrollTop, edge=stage.clientHeight-aside.offsetHeight-7
 const over=y<7?y-7:y>edge?y-edge:0
 if(over)stage.scrollBy({top:over,behavior:reduced?'instant':'smooth'})
}
function reveal(i,selected){
 if(picked===i)return
 picked=i
 pins.forEach((p,k)=>p.setAttribute('aria-expanded',String(i===k)))
 const shows=concertShelf.items.filter(({row})=>samePlace(routes[i],row))
 const first=Math.max(0,shows.findIndex(({row})=>row===selected))
 const pile=ticketPile(shows,first,true)
 aside.replaceChildren(pile.surface)
 aside.classList.add('on')
 aside.setAttribute('aria-hidden','false')
 if(!reduced)aside.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:230,easing:'ease-out'})
}
// 盒子、图钉和磁带都用同一组中心点，保证窗口缩放后地图仍然对齐。
function arrange(){
 const w=stage.clientWidth,h=stage.clientHeight,mobile=w<680
 const page=59.4+(extent||136)
 const scale=mobile?Math.min(w/132,3.27):Math.min(w/259,Math.max(2.68,h/264),3.78)
 const top=mobile?58:Math.max(56,(h-Math.min(page,235)*scale)/2)
 // 两列外边距相同，左边连同翻页键一起在纸条旁居中。
 const gap=Math.min(56,Math.max(21,w*.102/scale))
 const boxX=mobile?0:-(50.6+gap/2),tapeX=mobile?0:56.3+gap/2
 const boxY=mobile?(routes.length?102:52):Math.min(page,235)/2+27-21/scale
 const mapX=w/2+boxX*scale,mapY=top+boxY*scale
 const ticketRoom=mobile&&routes.length?23:0
 const tapeY=mobile?188.4+ticketRoom:62.8
 const x=w/2+tapeX*scale,y=top+tapeY*scale
 const height=Math.max(h,Math.ceil(y+Math.max(0,extent-3.4)*scale+23),mobile?0:Math.ceil(mapY+42*scale+44))
 return {w,height,scale,top,mobile,boxX,boxY,tapeX,x,y,mapX,mapY,ticketRoom}
}
function placePins({mapX,mapY,scale}){
 Object.assign(pinLayer.style,{width:106.5*scale+'px',height:64.15*scale+'px',left:mapX-53.25*scale+'px',top:mapY-32.075*scale+'px'})
 // The hinge sits 35 model units above the map. Center the paper in the projected lid.
 const width=98*scale, height=width*.52
 const lidCenter=mapY-(35-35*Math.cos(lidAngle))*scale
 Object.assign(aside.style,{width:width+'px',left:mapX-width/2+'px',top:lidCenter-height/2+'px',height:height+'px'})
}
