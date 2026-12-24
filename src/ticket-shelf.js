// A single persistent control keeps focus and lets taps, swipes and keys
// all turn one ticket at a time. In a case, rows only contains this city's shows.
function ticketPile(rows, first=0, inLid=false) {
 const surface=document.createElement(rows.length>1?'button':'div')
 surface.className='ticket-print'
 const many=rows.length>1
 let current=first
 if(many){
  surface.type='button'
  surface.classList.add('ticket-stack')
  surface.dataset.layers=rows.length>2?'3':'2'
  surface.title='下一张票根'
 }
 const face=document.createElement('span')
 face.className='ticket-face'
 surface.append(face)
 function turn(delta=0){
  current=(current+delta+rows.length)%rows.length
  const {row,index}=rows[current]
  const svg=TapeTickets.draw(row,row.ticketIndex??index)
  face.replaceChildren(svg)
  surface.setAttribute('aria-label',svg.getAttribute('aria-label')+(many?' · '+(current+1)+' / '+rows.length+' · 下一张票根':''))
  if(delta&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   for(const a of face.getAnimations())a.cancel()
   face.animate([{transform:'translate('+delta*2+'%,1.2%) rotate('+delta*2+'deg)',opacity:.65},{transform:'none',opacity:1}],
    {duration:240,easing:'cubic-bezier(.18,.74,.19,1)'})
  }
 }
 turn()
 if(many){
  let start,swiped=false,wheelTime=-Infinity
  surface.onpointerdown=e=>{start={x:e.clientX,y:e.clientY};swiped=false}
  surface.onpointercancel=()=>{start=null}
  surface.onpointerup=e=>{
   if(!start)return
   const dx=e.clientX-start.x,dy=e.clientY-start.y
   start=null
   const d=inLid&&Math.abs(dy)>Math.abs(dx)?dy:dx
   if(Math.abs(d)>34){swiped=true;turn(d<0?1:-1)}
  }
  surface.onclick=e=>{
   if(swiped&&e.detail){swiped=false;return}
   turn(1)
  }
  surface.onkeydown=e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.stopPropagation();e.preventDefault()
    if(!e.repeat)turn(e.key==='ArrowLeft'?-1:1)
   }
  }
  if(inLid)surface.onwheel=e=>{
   if(e.ctrlKey||!e.deltaY)return
   e.preventDefault()
   if(performance.now()-wheelTime>250){turn(Math.sign(e.deltaY));wheelTime=performance.now()}
  }
 }
 return {surface,turn,selected:()=>rows[current].row}
}
function createTicketShelf(rows,startAt=0){
 const items=rows.map((row,index)=>({row,index}))
 return {items,selected:()=>rows[startAt]||null}
}
