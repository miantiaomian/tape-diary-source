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


