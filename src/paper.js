async function artwork(a){
 const nextPaint=()=>trip&&!reduced?new Promise(requestAnimationFrame):Promise.resolve()
 const img=loadTextureImage
  // 从所选磁带的 SVG 取同一张纸脊作为贴图，避免转到正面时配色突变。
 const label=document.querySelector('.tape[href="#album-'+a.id+'"] .shell svg')
 const artSVG='<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="126" viewBox="0 0 500 42">'+
  Array.from(label.children).filter(el=>!el.getAttribute('fill')?.startsWith('url(')).map(el=>el.outerHTML).join('')+'</svg>'
 const [art,sticker,photos]=await Promise.all([
  a.image?.startsWith('https:')?null:img(a.image).catch(()=>null),img('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(artSVG)).catch(()=>null),
  Promise.all(a.images.map(src=>img(src).catch(()=>null)))
 ])

 const dark='#141917',cream='#f6f0dc',teal='#80332b',red='#bc3820',n=String(records.indexOf(a)+1).padStart(2,'0')
 const face='Arial,"Microsoft YaHei","Yu Gothic",sans-serif',mono='Consolas,monospace'
 let c,g
 function sheet(w,h,color){
  // 用逻辑尺寸排版，按屏幕需要分配纹理像素，降低首次向显卡上传的开销。
  const density=devicePixelRatio>=1.5 ? .68 : .56
  c=document.createElement('canvas');c.logicalHeight=h
  c.width=Math.round(w*density);c.height=Math.round(h*density)
  g=c.getContext('2d',{willReadFrequently:true})
  g.scale(c.width/w,c.height/h)
  if(color)rect(0,0,w,h,color)
  return c
 }
 function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
 function type(t,x,y,fs,col=dark,weight=600,width=2000,f=face){
  g.fillStyle=col;g.font=weight+' '+fs+'px '+f;g.fillText(t,x,y,width)
 }
 function bars(x,y,w,h,col=dark){for(let k=0;k<w;){const d=(k*17+31)%6+2;rect(k+x,y,d,h,col);k+=d+((k*3+11)%9+3)}}
 // 纸张和标签共用一小块透明颗粒，不必每次打开都读回几百万个像素。
 const grain=document.createElement('canvas')
 grain.width=grain.height=160
 const cg=grain.getContext('2d'),dots=cg.createImageData(160,160)
 for(let i=0,j=45;i<dots.data.length;i+=4){
  j=Math.imul(j,1664525)+1013904223|0
  const gray=j>>>24
  dots.data[i]=dots.data[i+1]=dots.data[i+2]=gray
  dots.data[i+3]=255
 }
 cg.putImageData(dots,0,0)
 function noise(v){
  g.save()
  g.resetTransform()
  g.globalCompositeOperation='source-atop'
  g.globalAlpha=v/255
  g.fillStyle=g.createPattern(grain,'repeat')
  g.fillRect(0,0,c.width,c.height)
  g.restore()
 }

 function cover(x,y,w){
  if(!art){drawSleeve(g,x,y,w,a);return}
  const k=Math.min(art.width,art.height)
  g.drawImage(art,(art.width-k)/2,(art.height-k)/2,k,k,x,y,w,w)
 }
 // 正面不干胶。透明的长孔露出两只真正的轴芯。
 const front=sheet(1780,890)
 g.beginPath();g.roundRect(1,1,1778,888,52);g.fillStyle=a.color;g.fill()
 rect(38,36,1665,290,'#302c2a');rect(304,55,1410,268,cream)
 type('TD',57,151,116,cream,900,210);type('90',47,310,185,cream,900,235)
 type('A',57,255,4,cream)
 type('INDEX  /  '+n,328,91,23,dark,700,240,mono)
 type(a.artist,558,161,80,dark,800,1110)
 rect(334,186,1348,3,'#5e594b')
 type(a.title,558,266,52,dark,500,1110);type(a.year,331,261,39,dark,500,185,mono)
 rect(55,370,1655,13,'#a09b8d')
 rect(55,446,1670,154,'#cac1ad')
 type('SIDE A',82,547,60,dark,800,198)
 type('TYPE I',1517,545,43,dark,800,197)
 type('NORMAL POSITION',1469,664,26,cream,600,246,mono)
 for(let j=0;j<6;j++)rect(1466+42*j,693,38,26,['#475068','#cc941f','#d79b13','#605f60','#bb0128','#ee897b'][j])
 rect(38,750,1702,122,'#302c2a');rect(52,765,1667,3,'#bab5a5')
 type('STEREO',54,837,39,cream,700);type('COMPACT   /   CASSETTE',588,833,36,cream,600,716,mono)
 type('TD–'+n+'   2 × 45 min',1382,832,32,cream,600,328,mono)
 for(let i=0;i<4;i++){g.save();g.translate(386+i*24,778);g.transform(1,0,.49,1,0,0);rect(0,0,14,108,cream);g.restore()}
 g.beginPath();g.roundRect(286,367,1208,336,168);g.lineWidth=10;g.strokeStyle='#161515';g.stroke()
 g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.fill();g.globalCompositeOperation='source-over'
 noise(11)
 await nextPaint()
 const back=sheet(1660,1000,'#fff')
 cover(0,0,1000);noise(5)
 const atlas=sheet(1660,1000,'#fff')
 g.drawImage(atlasPaper,0,0,1660,1000);noise(6)
 await nextPaint()
 const spine=sheet(2128,332,'#fffdf4')
 // 标准 J 型纸卡，书脊上优先排专辑名。
 type('TD',53,202,114,'#ad302f',900,164)
 rect(258,50,4,232,'#373730')
 type(a.title,320,206,113,'#171815',800,1265)
 type(a.artist,1644,171,57,'#302d29',700,420)
 type('TD–'+n+'   /   '+a.year,1647,231,36,'#92322e',700,395,mono)
 if(sticker)g.drawImage(sticker,0,0,2128,332)
 noise(13)
 // 把内页印到原来的卷纸网格上，照片按原比例并排。
 const lines=[]
 const font='500 68px '+face
 g.font=font
 let y=548
 for(const p of a.text.split(/\n+/)){
  if(!p)continue
  let line=''
  for(const ch of p.match(/[A-Za-z0-9]+|./gu)||[]){
   if(g.measureText(line+ch).width>1400&&!/^[。，」》！？、]/.test(ch)){
    lines.push([line,y]);y+=97;line=''
   }
   line+=ch
  }
  if(line){lines.push([line,y]);y+=129}
 }
 const rows=[]
 for(let i=0;i<photos.length;i+=2){
  const pair=photos.slice(i,i+2).filter(Boolean)
  if(!pair.length)continue
  const r=pair.reduce((sum,im)=>sum+im.width/im.height,0)
  const h=Math.min(pair.length===1?1000:554,(1412-24*(pair.length-1))/r)
  rows.push([pair,y,h,(1620-r*h-24*(pair.length-1))/2])
  y+=h+26
 }
 const H=Math.ceil(Math.max(2448,y+115))
 // 极长的手记保留完整正文，浏览器按原位纸条排版。
 if(H>5600||photos.includes(null)||a.image?.startsWith('https:'))return {front,back,spine,atlas}
 await nextPaint()
 const note=sheet(1620,H,'#f9f4e8')
 type('SIDE A',104,141,48,teal,800,700,mono);type(n+'   /   '+a.year,1194,141,47,teal,700,340,mono);rect(104,177,1412,5,teal)
 cover(104,224,218);type(a.artist,365,305,97,dark,800,1150)
 type('《'+a.title+'》',338,403,60,dark,500,1170)
 for(const [line,baseline] of lines)type(line,104,baseline,68,dark,500,1412)
 for(const [pair,rowY,h,left] of rows){
  let x=left
  for(const im of pair){const width=h*im.width/im.height;g.drawImage(im,x,rowY,width,h);x+=width+24}
 }
 if(!a.text&&!photos.length)cover(104,674,1412)
 rect(104,H-99,1412,3,teal);type(a.genre||'COMPACT CASSETTE',104,H-35,43,teal,500,1050)
 type('SIDE A   /   '+n,1150,H-35,41,teal,600,368,mono)
 noise(10)
 return {front,back,spine,atlas,note}
}

