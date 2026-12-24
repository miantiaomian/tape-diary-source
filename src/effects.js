// 两个短音效已做柔化、淡出。只有真正停留或点开时才响，不播放积压的悬停声。
function makeFoley(){
 const key='tapediary.foley.v1',button=$('#foley')
 let muted=false,ctx,clips,hoverTimer,current,last=-Infinity,scheduled,armed=false
 try{muted=localStorage.getItem(key)==='off'}catch{}
 function label(){
  button.setAttribute('aria-pressed',String(!muted))
  button.title=muted?'打开磁带音效':'关闭磁带音效'
  button.setAttribute('aria-label',button.title)
 }
 label()
 function unlock(){
  if(muted||!window.AudioContext)return
  try{
   if(!ctx){
    ctx=new AudioContext()
    clips=window.TapeEngine.effects.map(base=>ctx.decodeAudioData(Uint8Array.from(atob(base),c=>c.charCodeAt(0)).buffer).catch(()=>null))
   }
   if((ctx.state==='suspended'||ctx.state==='interrupted')&&navigator.userActivation?.isActive!==false)ctx.resume().catch(()=>{})
  }catch{}
 }
 function cancel(){
  clearTimeout(hoverTimer);clearTimeout(scheduled);armed=false
  if(current){
   const {gain,src}=current,t=ctx.currentTime
   gain.gain.setTargetAtTime(0,t,.006)
   src.stop(t+.035);current=null
  }
 }
 async function play(i){
  if(muted||!ctx||ctx.state!=='running'||document.hidden)return
  const audio=await clips[i]
  if(!audio||muted||ctx.state!=='running'||(i===0&&active())||(i===1&&(!active()||leaving)))return
  if(current)cancel()
  const src=ctx.createBufferSource(),gain=ctx.createGain()
  src.buffer=audio;src.connect(gain).connect(ctx.destination)
  current={src,gain};src.onended=()=>{if(current?.src===src)current=null}
  last=performance.now();src.start()
 }
 button.onclick=()=>{
  muted=!muted;label()
  try{localStorage.setItem(key,muted?'off':'on')}catch{}
  if(muted)cancel()
  else{unlock();if(!active())hoverTimer=setTimeout(()=>play(0),70)}
 }
 for(const evt of ['pointerdown','keydown','touchend','click'])window.addEventListener(evt,e=>{
  if(e.isTrusted&&e.target.closest?.('#foley')==null)unlock()
 },{capture:true,passive:true})
 function attach(){
  for(const tape of document.querySelectorAll('.tape')){
   tape.addEventListener('pointerenter',e=>{
    if(e.pointerType!=='mouse'||muted||leaving||active())return
    if(!ctx)unlock()
    clearTimeout(hoverTimer)
    hoverTimer=setTimeout(()=>{
     if(tape.matches(':hover')&&performance.now()-last>460&&!leaving)play(0)
    },105)
   })
   tape.addEventListener('pointerleave',()=>clearTimeout(hoverTimer))
  }
 }
 return {attach,cancel,arm(){cancel();unlock();armed=true},opened(){
  if(!armed)return
  armed=false
  scheduled=setTimeout(()=>play(1),reduced?0:140)
 }}
}
const foley=makeFoley()

