process.chdir(require('node:path').resolve(__dirname,'..'))
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const html=fs.readFileSync('index.html','utf8')
test('single file site and valid catalog',()=>{
 const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)]
 assert.ok(scripts.length>=12)
 assert.doesNotMatch(html,/<script\s+src=/i)
 assert.doesNotMatch(html,/C:\\Users\\|wxid_|github_pat_|PRIVATE_NONCE/)
 for(const [full,attrs,source] of scripts){
  if(attrs.includes('application/json')){
   const data=JSON.parse(source)
   assert.ok(data.tapes.length>0)
   assert.equal(new Set(data.tapes.map(a=>a.id)).size,data.tapes.length)
  }else new vm.Script(source)
 }
})
test('geography works without a network',()=>{
 const window={}
 vm.runInNewContext(fs.readFileSync('src/cities.js','utf8'),{window})
 for(const city of ['武汉','東京','London','Rome','New York']){
  const p=window.TapeCities.search(city)[0]
  assert.ok(p&&Number.isFinite(p.lon)&&Number.isFinite(p.lat),city)
 }
})


test('case rotates at full idle speed on its first frame, pauses while held, and stops on exit',()=>{
 const src=fs.readFileSync('src/diary.js','utf8')
 const callbacks=new Map(),events={},rotations=[]
 let id=0,now=100
 const canvas={addEventListener:(k,f)=>events[k]=f,setPointerCapture(){},setAttribute(){},removeAttribute(){}}
 const context={window:{addEventListener(){}},document:{hidden:false,addEventListener(){},querySelector:()=>null},canvas,
  stage:{classList:{add(){},remove(){}},clientWidth:1200,clientHeight:850},
  view:{spin:(x,y)=>rotations.push([x,y]),occupied:()=>true},draw(){},flat:.055,reduced:false,
  performance:{now:()=>now},requestAnimationFrame:f=>{callbacks.set(++id,f);return id},cancelAnimationFrame:n=>callbacks.delete(n)}
 const c=vm.runInNewContext(src.slice(0,src.indexOf('const profile='))+'\nclosedCase()',context)
 function tick(){now+=16;const a=[...callbacks.values()];callbacks.clear();a.forEach(f=>f(now))}
 c.hold()
 for(let i=0;i<4;i++)tick()
 assert.equal(rotations.length,4)
 for(const [x,y] of rotations){assert.ok(Math.abs(x-16*2*Math.PI/42000)<1e-10);assert.equal(y,0)}
 const pointer=x=>({timeStamp:now,pointerId:1,isPrimary:true,button:0,clientX:x,clientY:100})
 events.pointerdown(pointer(20));tick();assert.equal(rotations.length,4)
 events.pointermove(pointer(32));events.pointerup(pointer(32));tick()
 assert.ok(rotations.at(-1)[0]>rotations[0][0])
 c.leave();assert.equal(callbacks.size,0)
 context.reduced=true;c.hold();assert.equal(callbacks.size,0)
})

