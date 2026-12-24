// Build a single HTML document that also works from file://.
// 把模型和脚本装进一个文件，避免双击打开时浏览器拦截本地模型。
const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild')
process.chdir(path.resolve(__dirname,'..'))
const text=n=>fs.readFileSync(n,'utf8')
const bytes=n=>fs.readFileSync('assets/'+n).toString('base64')
const libs=esbuild.buildSync({stdin:{contents:[
 'import * as T from "three"',
 'import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js"',
 'import {RoomEnvironment} from "three/examples/jsm/environments/RoomEnvironment.js"',
 'window.TapeEngine={T,GLTFLoader,RoomEnvironment,binary:'+JSON.stringify(bytes('cassette.glb'))+',effects:'+JSON.stringify(['brush.wav','latch.wav'].map(bytes))+'}'
 ].join('\n'),resolveDir:path.dirname(require.resolve('three'))},write:false,bundle:true,minify:true,target:'es2020'}).outputFiles[0].text
const json=JSON.stringify(JSON.parse(text('catalog.json'))).replaceAll('<','\\u003c')
const js=s=>'<script>'+s.replace(/<\/script/gi,'<\\/script')+'</script>\n'
const sources=['cities','land','atlas','albums','store','shelf','ticket','ticket-shelf','pins','paper','scene','effects','diary','editor']
const html=text('page.html').replace(/<link rel="stylesheet" href="(.*?)">/g,(_,n)=>'<style>'+text(n)+'</style>')+
 text('editor.html')+'\n<script type="application/json" id="catalog">'+json+'</script>\n'+
// Snapshot pristine markup before the editable preview changes it. The browser closes body and html.
 js('window.tapeBase="<!doctype html>"+document.documentElement.outerHTML.split(String.fromCharCode(60)+"/body>")[0];window.tapeSources=[]')+
js('window.tapeSources.push(document.currentScript.outerHTML);\n/*'+text('assets/THREE-LICENSE.txt')+'*/\n'+libs)+
 sources.map(name=>js('window.tapeSources.push(document.currentScript.outerHTML);\n'+text('src/'+name+'.js'))).join('')+
 '</body></html>'
fs.writeFileSync('index.html',html)
console.log('index.html built. Open in a web browser.')


