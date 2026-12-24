// Studio edits a private copy. Only a deliberate export contains the changes.
if(canEdit){
 const escapeTitle=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const dialog=$('#studio')
 const el=(tag,text,cls)=>{const n=document.createElement(tag);n.textContent=text??'';if(cls)n.className=cls;return n}
 function button(label,action,title){
  const b=el('button',label);b.type='button';b.onclick=action
  if(title)b.setAttribute('aria-label',title)
  return b
 }
 function warn(s=''){
  $('#warning').hidden=!s;$('#warning').textContent=s
  if(s)$('#warning').scrollIntoView({block:'nearest'})
 }
 let pending,edit,collection,shows,showIndex=-1,selectedCity,work=0
 function stopLookup(){pending?.abort();pending=null;$('#look').textContent='搜索'}
 dialog.onclose=()=>{stopLookup();edit=null}
 $('#closePanel').onclick=()=>dialog.close()
 function panel(id,title){
  warn()
  $('#paneTitle').textContent=title
  for(const name of ['tapeForm','placesForm','settings'])$('#'+name).hidden=name!==id
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
 }
 function download(name,content,type='application/json'){
  const a=el('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)
 }
 function save(next,album){
  if(work)return warn('正在处理图片，请稍等。')
  try{
   const body=JSON.stringify(validate(next))
   try{localStorage.setItem(draftKey,body)}
   catch{download('tape-diary-backup.json',body);return warn('本机空间不足，已尝试下载完整备份。请减少照片后再保存。')}
   history.replaceState(null,'',location.href.split('#')[0]+(album?'#album-'+album:''))
   location.reload()
  }catch(e){warn(e.message)}
 }
 const readAlbum=()=>({...edit,title:$('#album').value.trim(),artist:$('#artist').value.trim(),year:$('#year').value,
  color:$('#tone').value,text:$('#text').value,url:$('#url').value.trim()})
 function paintArt(){
  const a=readAlbum()
  showCover($('#art'),a)
  const link=$('#from')
  link.hidden=!a.credit;link.href=a.credit||'#';link.textContent=(a.source||'专辑来源')+' ↗'
 }
 function fillAlbum(a){
  for(const [id,k] of Object.entries({album:'title',artist:'artist',year:'year',tone:'color',url:'url',text:'text'}))$('#'+id).value=a[k]||''
  paintArt()
  const row=$('#photoRow');row.replaceChildren()
  edit.images.forEach((src,i)=>{
   const b=button('移除',()=>{const val=readAlbum();val.images.splice(i,1);fillAlbum(val)},'移除第 '+(i+1)+' 张照片')
   const im=el('img');im.src=src;im.alt='';b.prepend(im);row.append(b)
  })
 }
 function startEdit(a){
  edit=a?structuredClone(a):{id:crypto.randomUUID().slice(0,12),images:[],image:'',color:'#ce5f48'}
  $('#results').replaceChildren();$('#albumQuery').value=''
  $('#progress').textContent='选择专辑自动填入封面、艺人和年份。也可以直接粘贴图片。'
  fillAlbum(edit);panel('tapeForm',a?'编辑手记':'添加磁带')
  $(a?'#text':'#albumQuery').focus({preventScroll:true})
 }
 $('#newTape').onclick=()=>startEdit()
 $('#editTape').onclick=()=>startEdit(records[pos])
 $('#clearArt').onclick=()=>{Object.assign(edit,{image:'',credit:'',source:''});paintArt()}
 for(const k of ['tone','artist','album'])$('#'+k).oninput=()=>{if(edit&&!edit.image)paintArt()}
 $('#tapeForm').onsubmit=e=>{
  e.preventDefault()
  const a=readAlbum()
  delete a.sample
  if(!a.artist||!a.title)return warn('请填写艺人和专辑名。')
  if(a.url&&!cleanLink(a.url))return warn('收听链接需要以 https:// 开头。')
  const tapes=records.slice(),idx=tapes.findIndex(r=>r.id===a.id)
  if(idx<0)tapes.push(a);else tapes[idx]=a
  save({...data,tapes},a.id)
 }
 // The source link is a credit, not a streaming URL.
 async function search(){
  if(pending){stopLookup();$('#progress').textContent='已取消搜索。';return}
  const query=$('#albumQuery').value.trim()
  if(!query){$('#albumQuery').focus();return}
  const status=$('#progress'),row=$('#results')
  row.replaceChildren();warn();status.textContent='正在查询专辑资料…';$('#look').textContent='取消'
  const task=pending=new AbortController()
  try{
   const matches=await TapeAlbums.search(query,task.signal)
   if(pending!==task)return
   if(!matches.length){status.textContent='没找到。可以试试原文拼写，或手动填写。';return}
   status.textContent='点选版本 · '
   const source=el('a',matches[0].source+' ↗')
   source.href=cleanLink(matches[0].url);source.rel='noopener noreferrer';source.target='_blank';status.append(source)
   for(const hit of matches){
    const b=button('',()=>{
     const current=readAlbum()
     edit={...current,title:hit.title,artist:hit.artist,year:hit.year,image:cleanPhoto(hit.cover),
      credit:cleanLink(hit.url),source:hit.source,url:current.title&&current.title!==hit.title?'':current.url}
     fillAlbum(edit);row.replaceChildren()
     status.textContent='已填入专辑资料。收听链接可单独填写。'
    })
    b.title=hit.title+' · '+hit.artist+' '+hit.year
    const art=el('img');showCover(art,{image:cleanPhoto(hit.cover),title:hit.title,artist:hit.artist,color:'#dbcfb7'})
    b.append(art,el('b',hit.title),el('small',[hit.artist,hit.year].filter(Boolean).join(' · ')))
    row.append(b)
   }
  }catch(e){
   if(pending===task)status.textContent='暂时连不上专辑库。可以重试，或先填文字、粘贴封面。'
  }finally{if(pending===task)stopLookup()}
 }
 $('#look').onclick=search
 $('#albumQuery').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();search()}}
 async function importImages(files,cover){
  const target=edit
  work++
  try{
   for(const file of files){
    if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('请选择 JPG、PNG 或 WebP 图片。')
    const img=await createImageBitmap(file)
    const c=el('canvas'),scale=Math.min(1,1024/Math.max(img.width,img.height))
    c.width=Math.max(1,Math.round(scale*img.width));c.height=Math.max(1,Math.round(scale*img.height))
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close()
    if(target!==edit)return
    const url=c.toDataURL('image/webp',.84)
    if(cover){Object.assign(edit,{image:url,source:'',credit:''});break}
    edit.images.push(url)
   }
   if(target===edit)fillAlbum(readAlbum())
  }catch(e){warn(e.message)}finally{work--}
 }
 for(const id of ['pics','imageFile'])$('#'+id).onchange=e=>{
  if(e.target.files.length)importImages([...e.target.files],id==='imageFile')
  e.target.value=''
 }
 $('#tapeForm').addEventListener('paste',e=>{
  const files=Array.from(e.clipboardData.files).filter(f=>f.type.startsWith('image/'))
  if(files.length){e.preventDefault();importImages(files,true)}
 })

 function plot(){
  const markers=$('#dots'),rows=$('#showsList')
  rows.replaceChildren();markers.replaceChildren()
  const route=uniquePlaces(shows)
  const points=TapeAtlas.draw($('#preview'),route)
  for(const {x,y} of points){
   const dot=el('i');dot.style.left=x*100+'%';dot.style.top=y*100+'%';markers.append(dot)
  }
  shows.forEach((p,i)=>{
   const line=el('div','','row'),item=button(p.city+'  '+(p.event||''),()=>{
    showIndex=i;choose(p);$('#date').value=p.date||'';$('#venue').value=p.venue||'';$('#event').value=p.event||'';$('#subtitle').value=p.subtitle||'';printPreview()
    $('#addShow').textContent='更新地点';$('#city').focus()
   })
   item.className='item';item.append(el('small',[p.date,p.venue].filter(Boolean).join(' · ')))
   line.append(item,button('×',()=>{shows.splice(i,1);resetPoint();plot()},'移除 '+p.city))
   rows.append(line)
  })
  if(shows.length)rows.scrollTop=rows.scrollHeight
 }
 function resetPoint(){
  $('#placesForm').reset();$('#ticketPreview').hidden=true;selectedCity=null;showIndex=-1;$('#custom').open=false
  $('#where').textContent='';$('#cities').hidden=true;$('#addShow').textContent='＋ 加入地图'
 }
 function choose(p){
  selectedCity=p;$('#city').value=p.city;$('#lat').value=p.lat;$('#lon').value=p.lon
  $('#where').textContent=[p.city,p.country].filter(Boolean).join(' · ')
  $('#cities').hidden=true;warn();printPreview()
 }
 function suggestions(){
  selectedCity=null;$('#where').textContent='';$('#lat').value='';$('#lon').value=''
  const list=$('#cities')
  list.replaceChildren()
  for(const p of TapeCities.search($('#city').value)){
   list.append(button(p.city+' · '+p.country,()=>choose(p)))
  }
  list.hidden=!list.childElementCount
 }
 $('#city').oninput=suggestions
 $('#city').onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing){e.preventDefault();if(!$('#cities').hidden)$('#cities button')?.click()}
 }
 $('#placesForm').addEventListener('click',e=>{if(!e.target.closest('.cityBox'))$('#cities').hidden=true})
 $('#atlasEdit').onclick=()=>{
  shows=structuredClone(data.shows);resetPoint();panel('placesForm','演出足迹');plot()
 }
 function showDraft(){
  return {city:$('#city').value.trim(),lat:$('#lat').valueAsNumber,lon:$('#lon').valueAsNumber,
   country:selectedCity?.country||'',cityEnglish:selectedCity?.cityEnglish||'',date:$('#date').value,
   venue:$('#venue').value.trim(),event:$('#event').value.trim(),subtitle:$('#subtitle').value.trim()}
 }
 function printPreview(){
  const preview=$('#ticketPreview'),p=showDraft()
  preview.hidden=!p.city||!(p.event||p.venue||p.subtitle)
  if(!preview.hidden)preview.replaceChildren(TapeTickets.preview(p,showIndex<0?shows.length:showIndex))
 }
 $('#placesForm').addEventListener('input',printPreview)
 function addShow(){
  const city=$('#city').value.trim(),lat=$('#lat').valueAsNumber,lon=$('#lon').valueAsNumber
  if(!city||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180){
   warn('请从搜索结果选择一个城市，或填入城市名、纬度和经度。');return false
  }
  const p=showDraft()
  if(showIndex<0)shows.push(p);else shows[showIndex]=p
  warn();resetPoint();plot();return true
 }
 $('#addShow').onclick=addShow
 $('#placesForm').onsubmit=e=>{
  e.preventDefault()
  if(['city','event','subtitle','date','venue','lat','lon'].some(k=>$('#'+k).value)&&!addShow())return
  save({...data,shows})
 }
 $('#city').required=false
 $('#studio').addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#cities').hidden){e.preventDefault();$('#cities').hidden=true}})
 function reorder(){
  const rows=$('#order');rows.replaceChildren()
  collection.forEach((a,i)=>{
   const row=el('div','','row')
   const move=step=>{
    const other=i+step
    if(other<0||other>=collection.length)return
    ;[collection[i],collection[other]]=[collection[other],collection[i]];reorder()
   }
   const name=el('span',a.title,'item');name.append(el('small',a.artist))
   const up=button('↑',()=>move(-1),'上移 '+a.title),down=button('↓',()=>move(1),'下移 '+a.title)
   up.disabled=!i;down.disabled=i===collection.length-1
   row.append(name,up,down,button('×',()=>{collection.splice(i,1);reorder()},'移除 '+a.title))
   rows.append(row)
  })
  $('#clearSamples').hidden=!collection.some(a=>a.sample)
 }
 $('#manage').onclick=()=>{
  collection=records.slice();$('#siteName').value=data.name;$('#home').value=data.home
  reorder();panel('settings','整理与导出')
 }
 $('#clearSamples').onclick=()=>{collection=collection.filter(a=>!a.sample);reorder()}
 function getSettings(){
  const home=$('#home').value.trim()
  if(home&&!cleanLink(home)){warn('请填写 https:// 开头的主页地址。');return}
  return {...data,tapes:collection,name:$('#siteName').value.trim()||'Tape Diary',home}
 }
 $('#saveSettings').onclick=()=>{const d=getSettings();if(d)save(d)}
 $('#download').onclick=()=>{const d=getSettings();if(d)download('catalog.json',JSON.stringify(d,null,2))}
 $('#import').onchange=async e=>{
  const file=e.target.files[0];if(!file)return
  try{
   const next=validate(JSON.parse(await file.text()))
   if(confirm('用备份替换当前草稿？'))save(next)
  }catch(e){warn(e.message)}
  e.target.value=''
 }
 $('#exportSite').onclick=()=>{
  const d=getSettings()
  if(!d)return
  if(!d.tapes.length)return warn('先保留至少一盒磁带。')
  const json=JSON.stringify(d).replaceAll('<','\\u003c')
  const content=(window.tapeBase+window.tapeSources.join('\n')+'</body></html>').replace(/<title>.*?<\/title>/,()=>'<title>'+escapeTitle(d.name)+'</title>').replace(/<script type="application\/json" id="catalog"[^>]*>[\s\S]*?<\/script>/,
    ()=>'<script type="application/json" id="catalog" data-edition="'+crypto.randomUUID()+'">'+json+'</script>')
  download('index.html',content,'text/html')
 }
}

