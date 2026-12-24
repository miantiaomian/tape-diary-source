// Concert souvenir. All artwork, type and decorative bars are drawn locally.
// SVG coordinates stay in print units so a phone and an exported PNG match.
const TapeTickets = (() => {
 const ns='http://www.w3.org/2000/svg'
 const sans='Arial, Helvetica, "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif'
 const tall='Impact, Haettenschweiler, "Arial Narrow", '+sans
 const text=value=>String(value??'').trim().replace(/\s+/g,' ')
 const units=value=>Array.from(value).reduce((n,ch)=>n+(ch.charCodeAt(0)>255?1:.59),0)
 const cut='M0 0H1000V165A95 95 0 0 0 1000 355V520H0Z'
 let counter=0
 function add(parent,tag,attrs={}){
  const el=document.createElementNS(ns,tag)
  for(const [name,val] of Object.entries(attrs))el.setAttribute(name,val)
  if(parent)parent.append(el)
  return el
 }
 function type(parent,str,x,y,width,size,weight=600,face=sans,ink=0){
  if(!str)return
  const label=add(parent,'text',{x,y,textLength:width,lengthAdjust:'spacingAndGlyphs','font-family':face,
   'font-size':size,'font-weight':weight,'letter-spacing':0})
  if(ink)Object.entries({stroke:'#201f1d','stroke-width':ink,'stroke-linejoin':'round'}).forEach(([k,v])=>label.setAttribute(k,v))
  label.textContent=str
 }
 function mark(parent,x,y,scale){
  // Clipped-corner stamp with a custom two-reel cassette symbol.
  const g=add(parent,'g',{transform:'translate('+x+' '+y+') scale('+scale+')'})
  add(g,'path',{d:'M2 2H73L89 18V89H18L2 73Z',fill:'none',stroke:'#201f1d','stroke-width':5})
  add(g,'path',{d:'M16 23H74V68H16ZM23 30V35H67V30ZM33 41a8 8 0 1 0 .01 0ZM57 41a8 8 0 1 0 .01 0ZM29 65H61L58 59H32Z','fill-rule':'evenodd'})
  add(g,'path',{d:'M33 46a3 3 0 1 0 .01 0M57 46a3 3 0 1 0 .01 0'})
 }
 function bars(g,x,y,w,h,seed){
  let path='',n=0
  while(n<210){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const b=(seed>>>21)%5+1
   path+='M'+n+' 0h'+b+'v50h-'+b+'Z'
   n+=b+1+((seed>>>12)%4)
  }
  add(g,'path',{d:path,transform:'translate('+x+' '+y+') scale('+(w/210)+' '+h/50+')'})
 }
 function draw(show,index){
  const id=String(index+1).padStart(3,'0')
  const date=text(show.date).replaceAll('-','.')
  const city=text(show.city),venue=text(show.venue)
  const name=text(show.event),alt=text(show.subtitle)
  const place=[city,venue].filter(Boolean).join('  /  ')
  const latin=text(show.cityEnglish)||city
  const number='№ '+id
  const stamp=(date.replace(/[^\d]/g,'')+id).padStart(12,'0')
  const label=[number,name,alt,date,city,venue].filter(Boolean).join(' · ')
  const svg=add(null,'svg',{class:'live-ticket',width:1000,height:520,viewBox:'0 0 1000 520',role:'img','aria-label':label,fill:'#201f1d'})
  const key='fiber-'+(++counter)
  const defs=add(svg,'defs')
  const grain=add(defs,'pattern',{id:key,width:67,height:61,patternUnits:'userSpaceOnUse'})
  let dots=''
  for(let i=0;i<43;i++)dots+='M'+((i*41)%67)+' '+((i*i+7*i)%61)+'h'+(i%3+.7)+'v1h-'+(i%3+.7)+'Z'
  add(grain,'path',{d:dots,fill:'#876c44',opacity:.105})
  add(svg,'path',{d:cut,fill:'#f2eade'})
  add(svg,'path',{d:cut,fill:'url(#'+key+')'})
  add(svg,'path',{d:'M0 84H1000M0 436H1000',fill:'none',stroke:'#201f1d','stroke-width':3.5})
  add(svg,'path',{d:'M771 0V520',stroke:'#736d65','stroke-width':1.35,'stroke-dasharray':'3 4'})
  const upside=add(svg,'g',{transform:'rotate(180 500 260)'})
  const meta=date||'LIVE HOUSE'
  type(upside,meta+'  /  '+number,976-Math.min(405,units(meta+' / '+number)*25),484,Math.min(405,units(meta+' / '+number)*25),24,500)
  type(upside,stamp,251,484,182,21,500)
  bars(svg,785,17,197,49,+id)
  bars(svg,456,452,200,51,+id+71)
  const strip=place||meta
  type(svg,strip,24,489,Math.min(407,units(strip)*32),31,600)
  mark(svg,800,451,.59)
  type(svg,'TAPE DIARY',869,474,109,16,900)
  type(svg,'LIVE  /  '+id,869,496,109,16,700)
  const seal=add(svg,'g',{transform:'translate(745 107) rotate(90)'})
  mark(seal,0,0,1)
  type(seal,'LIVE',112,25,85,27,900)
  type(seal,'HOUSE',112,56,110,26,900)
  type(seal,number,112,87,119,27,800)
  // The narrower alphabet fills the top line. CJK names retain wider counters.
  const headline=(alt||name||venue||city).replace(/ /g,'\u2002')
  const second=alt&&name?name:(venue&&!alt&&name?venue:'LIVE HOUSE')
  const last=latin.toUpperCase()
  const wide=/[^\x00-\xff]/.test(headline.replaceAll('\u2002',' '))
  const topSize=wide?102:128
  const bottomSize=/[^\x00-\xff]/.test(last)?98:124
  if(units(headline)>19){
   const chars=Array.from(headline),mid=Math.ceil(chars.length/2)
   const breaks=chars.map((ch,i)=>ch==='\u2002'?i:-1).filter(i=>Math.abs(i-mid)<mid*.36)
   const half=breaks.sort((a,b)=>Math.abs(a-mid)-Math.abs(b-mid))[0]||mid
   for(const [n,line] of [chars.slice(0,half).join(''),chars.slice(half).join('')].entries()){
    type(svg,line.trim(),22,151+n*58,581,wide?50:64,700,tall,0)
   }
  }else{
   type(svg,headline,21,207,Math.min(589,Math.max(236,units(headline)*54)),topSize,wide?700:400,tall,wide?0:1)
  }
  type(svg,second,24,260,Math.min(570,Math.max(205,units(second)*78)),49,700,sans,0)
  type(svg,date||number,23,303,Math.min(495,Math.max(227,units(date||number)*61)),40,800,sans,.6)
  type(svg,last,22,413,Math.min(589,Math.max(145,units(last)*52)),bottomSize,bottomSize===98?700:400,tall,bottomSize===98?0:1)
  return svg
 }
 function preview(show,index){
  const el=document.createElement('div');el.className='ticket-print';el.append(draw(show,index));return el
 }
 return Object.freeze({preview,draw})
})()
