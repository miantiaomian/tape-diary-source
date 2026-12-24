function setupShelf(pick){
 const by=id=>document.getElementById(id),root=document.documentElement
const offsets=[[-7,-65,-.8,492],[18,-21,.55,515],[-5,35,-.37,508],[-21,47,.85,502],[16,70,1.1,478],[2,-33,.04,518],[-22,54,-.64,491],[-7,-55,.28,497],[18,-47,-.65,501],[0,44,.26,505],[-21,-24,-.57,520],[14,55,.75,493],[-13,-42,.46,511],[7,51,-.45,505]]
const ink='#141417',prn='Impact, Haettenschweiler, Arial Narrow, sans-serif',hei='Microsoft YaHei, Hiragino Sans GB, sans-serif',ser='Times New Roman, SimSun, serif',code='Consolas,monospace'
function t(x,y,w,size,str,color=ink,font=prn,weight=800,extra=''){
 return '<text x="'+x+'" y="'+y+'" fill="'+color+'" font-family="'+font+'" font-size="'+size+'" font-weight="'+weight+'" textLength="'+w+'" lengthAdjust="spacingAndGlyphs" '+extra+'>'+escapeXml(str)+'</text>'
}
function box(x,y,w,h,c,r=0){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'}
function barcode(x,y,w,h,col=ink){
 let s='',a=0;for(let n of [2,1,1,1,2,4,1,1,1,3,1,2,3,1,2,1,3,1,1,1,2,1,3,1,1,1,4,2,1,1,1,3,1,2,1,1,2,1,3]){s+=box(a,0,n,25,col);a+=n+(a%4===0?2:1.45)}
 return '<g transform="translate('+x+' '+y+') scale('+w/a+' '+h/25+')">'+s+'</g>'
}
function c90(x,y,c=ink){
 return '<g transform="translate('+x+' '+y+')"><rect width="26" height="17" fill="none" stroke="'+c+'" stroke-width="1.4" rx="2"/><circle cx="8" cy="8" r="3.6" stroke="'+c+'" stroke-width="2" fill="none"/><circle cx="18" cy="8" r="3.6" stroke="'+c+'" stroke-width="2" fill="none"/>'+box(7,11,12,1,c)+t(0,25,26,7,'STEREO',c,code)+'</g>'
}
function escapeXml(str){
 return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;')
}
function label(i){
 const a=records[i],tone=a.color, light=foreground(tone)
 const n=String(i+1).padStart(2,'0')
 const title=(w,x,y=30,f=prn,fs=26,c=light)=>t(x,y,Math.min(w,Array.from(a.title).reduce((s,ch)=>s+(/[^\x00-\x7F]/.test(ch)?fs:.65*fs),0)),fs,a.title,c,f)
 const credit=(x,y,w,c=light,size=13)=>t(x,y,Math.min(w,Math.max(42,Array.from(a.artist).length*size*.88)),size,a.artist,c,hei)
 let s=box(0,0,500,42,tone)
 switch(i%5){
 case 0:return s+box(8,4,50,34,light)+t(12,29,39,23,n,tone,code)+title(247,68,31,ser,31)+credit(320,25,114)+barcode(441,7,42,25,light)
 case 1:return s+box(10,4,480,2,light)+box(10,36,480,2,light)+credit(16,26,123,light,16)+box(147,9,2,24,light)+title(263,164,30,hei,22)+c90(457,8,light)
 case 2:return s+box(10,6,32,30,light,15)+t(14,26,23,15,n,tone,code)+title(265,55,31,prn,29)+credit(325,27,117)+barcode(453,5,31,31,light)
 case 3:return s+barcode(12,6,37,28,light)+box(60,5,274,32,light)+title(254,68,29,hei,24,tone)+credit(342,27,106)+t(460,28,22,17,n,light,code)
 default:return s+c90(16,8,light)+credit(58,27,112,light,15)+title(245,186,30,ser,28)+box(436,5,47,31,light)+t(442,28,35,21,n,tone,code)
 }
}

function spine(i){
 const [dx,dz,deg,size]=offsets[i%offsets.length], d=Math.abs(dz), side=dz<0?'translate(500 0) scale(-1 1)':''
 const lines=Array.from({length:Math.floor(d/3.5)},(_,j)=>box(2+j*3.5,4,1,41,j%4===0?'#efefee91':'#dae0e040')).join('')
 
 return '<svg viewBox="-90 -24 680 96" aria-hidden="true" class="shell" preserveAspectRatio="none" overflow="visible"><g transform="translate('+(dx+250)+' 25) rotate('+deg+') scale('+size/500+' 1) translate(-250 -25)">'+
 '<g transform="'+side+'"><path d="M1 0L'+d+' -13H'+(d+496)+'L499 0Z" fill="url(#caseTop)" stroke="#b3b2a9" stroke-width="1.2"/>'+
 '<path d="M498 0L'+(d+500)+' -13V34L498 50Z" stroke="#b3b3af" fill="url(#sideFace)" stroke-width="1.6"/>'+
 '<g transform="translate(500 0) skewY('+(Math.atan2(-14,d)*180/Math.PI)+')">'+box(2,2,d-3,45,'#0a0a1177',2)+box(4,5,d-9,39,'#e2ddd63d',2)+lines+box(d-6,1,2,45,'#eeeee981',1)+box(3,40,d-6,2,'#eee9')+box(1,4,d-3,1,'#fffc')+'</g></g>'+
 '<rect width="500" height="50" rx="4" fill="url(#rim)" stroke="#1a1b1b" stroke-width="1.2"/>'+
 box(3,2,494,46,'#2c2c2c',3)+
 '<svg x="5" y="4" width="490" height="42" viewBox="0 0 500 42" preserveAspectRatio="none" overflow="hidden">'+label(i)+box(0,0,500,42,'url(#age)')+box(0,0,500,43,'url(#shading)')+'</svg>'+
 box(5,3,489,44,'url(#shine)',2)+
 '<path d="M4 1H494Q499 1 499 6V44 M2 6V45M7 48H493" fill="none" stroke="#fff" opacity=".58"/>'+
 box(3,3,7,44,'url(#plastic)')+box(490,3,7,44,'url(#plastic)')+box(1,1,498,48,'url(#caseReflection)',3)+
 '</g></svg>'
}
function makeCases(){
 const stack=by('stack')
 records.forEach((album,i)=>{
  const btn=document.createElement('a')
  btn.className='tape';btn.href='#album-'+album.id;btn.dataset.album=i
  const title=album.artist+' · '+album.title
  btn.setAttribute('aria-label','打开磁带 '+title)
  btn.style.zIndex=String(records.length-i)
  const [dx,dz,,w]=offsets[i%offsets.length]
  btn.style.setProperty('--arrow',((dx+(500-w)/2+Math.min(0,dz)-29)/5)+'%')
  btn.innerHTML=spine(i)+'<i class="picked" aria-hidden="true"></i>'
  btn.onclick=e=>{if(!e.ctrlKey&&!e.shiftKey&&!e.metaKey&&!e.altKey){e.preventDefault();pick(i,btn,e)}}
  stack.append(btn)
 })
}


function grain(){
 const c=document.createElement('canvas');c.width=c.height=160
 const g=c.getContext('2d'),px=g.createImageData(160,160)
 for(let j=0;j<px.data.length;j+=4){px.data[j]=px.data[j+1]=px.data[j+2]=Math.random()*255;px.data[j+3]=100}
 g.putImageData(px,0,0)
 const url=c.toDataURL()
 by('paperGrain').setAttribute('href',url)
 root.style.setProperty('--noise','url('+url+')')
}

 grain();makeCases();by('stack').lastElementChild?.setAttribute('aria-current','true')
}