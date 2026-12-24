const lidAngle=2.79
async function initScene(){
 const {T,GLTFLoader,RoomEnvironment,binary}=window.TapeEngine
 const raw=Uint8Array.from(atob(binary),c=>c.charCodeAt(0))
 const gltf=await new GLTFLoader().parseAsync(raw.buffer,'')
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
 const scene=gltf.scene,cam=new T.OrthographicCamera(-80,80,60,-60,1,950)
 cam.position.z=360
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
 scene.environment=pmrem.fromScene(room,.015).texture;room.dispose();pmrem.dispose()
 scene.environmentIntensity=1.34;scene.add(new T.AmbientLight(0xf3faff,.75))
 function light(x,y,z,p,c){
  const l=new T.DirectionalLight(c,p);l.position.set(x,y,z);scene.add(l)
 }
 light(-4,6,7,1.78,0xfff4e9);light(7,-1,4,1.02,0xe4f1ff);light(-4,1,-6,1.46,0xfffbf5);light(1,-6,-6,.8,0xfff6e6)
 const node=name=>scene.getObjectByName(name)
 const root=node('Assembly'),base=node('Tray'),lid=node('Hinge'),core=node('Cassette'),note=node('Letter')
 const parts={Jade:[0x545558,.32,.33],Carbon:[0x111416,.36,.26],Chrome:[0xe5e3de,.18,.93],Steel:[0x746c66,.22,.94],Oxide:[0x311c17,.43,.24],Groove:[0x5a4234,.4,.49],Ivory:[0xf0e8d9,.32,.04],Insert:[0xfffaee,.78,0],Black:[0x080708,.68,.1],
 ClearRim:[0xd8e2e6,.095,.54,.27],Crystal:[0xd1e3eb,.078,.88,.023],Satin:[0xe0e4e5,.28,.36,.33],Pool:[0xd0d3d6,.19,.2,.45],Smoke:[0x7a4134,.15,.44,.105]}
 const mats={}
 for(const [name,[color,roughness,metalness,opacity]] of Object.entries(parts)){
  const m=mats[name]=new T.MeshStandardMaterial({color,roughness,metalness})
  if(opacity){
   m.transparent=true;m.depthWrite=false;m.opacity=opacity;m.side=T.DoubleSide;m.forceSinglePass=true
   m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',[
     'float edge = pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);',
     'float spec = max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));',
     'diffuseColor.a = clamp(diffuseColor.a + .45*edge + .14*max(spec-.46,0.),.0,.93);',
          'vec3 vcam=normalize(vViewPosition+vec3(0.,0.,-212.));',
     'vec3 r=reflect(-vcam,normal);',
     'float key = smoothstep(.916,.95, dot(r, normalize(vec3(-.76,.68,.13)))) * (1.-smoothstep(.986,.999,dot(r, normalize(vec3(-.76,.68,.13)))));',
     'float rim = 1.-smoothstep(.016,.053,abs(r.x+.26*r.y-.85));',
     'float glint = 1.-smoothstep(.025,.095,abs(r.x-.24*r.y+.98));',
     'float ref = .55*key+.72*max(glint,rim);',
     'diffuseColor.a = min(.98,diffuseColor.a + ref*.085);',
     'outgoingLight += vec3(.8,.94,1.)*(.78*ref+.1*edge);',
     '#include <opaque_fragment>'
    ].join('\n'))
   }
  }
 }
 // Soft contact beneath the tape packs, guides and edge of the label.
 for(const k of ["Jade","Ivory","Oxide","Groove","Steel","Chrome","Carbon"]){
  const m=mats[k];m.customProgramCacheKey=()=>k;
  m.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 localP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalP=position;')
   const ao=k==="Jade"?[
    'float d = min(length(localP.xy-vec2(-21.3,1.5))-20.4,length(localP.xy-vec2(21.3,1.5))-12.9);',
    'float a= .24+.72*smoothstep(-1.,8.,d);',
    'float shade = abs(localP.y-1.5);',
    'a *= .53+.47*(1.-smoothstep(.3,9.5,shade))+.4*smoothstep(14.,25.,shade);',
    'outgoingLight *= a;'
   ].join('\n'):[
    'float shade = clamp(1.-(length(localP.xy)/14.),0.,1.);',
    'float ao = smoothstep(-2.,4.2,localP.z);',
    'outgoingLight *= .32+.68*ao;',
    'outgoingLight *= 1.-.6*shade*smoothstep(2.,9.,abs(localP.y+2.));'
   ].join('\n')
   shader.fragmentShader='varying vec3 localP;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',ao+'\n#include <opaque_fragment>')
  }
 }
 for(const k of ['front','note','back','spine','atlas']){
  mats[k]=new T.MeshStandardMaterial({roughness:k==='note'?.88:.56,alphaTest:k==='front'?.48:0})
 }
 scene.traverse(o=>{
  if(!o.isMesh)return
  const key=o.name.split('__').pop().replace(/0*1$/,'')
  if(!mats[key])throw Error('Unknown material '+o.name)
  o.material=mats[key]
  if(o.material.transparent)o.renderOrder=(o.parent===lid?10:o.parent===core?5:0)+(key==='Crystal'?2:key==='ClearRim'?3:1)
 })
 const paperBack=new T.Mesh(node('Letter__note').geometry,new T.MeshStandardMaterial({color:0xf9f4e8,roughness:.84,side:T.BackSide}))
 paperBack.name='Letter__reverse';note.add(paperBack)
 let priorFeed=-1,length=136
 note.visible=false
 root.rotation.set(0,0,0)
 core.rotation.set(0,0,0)
 const ray=new T.Raycaster()
 function occupied(x,y){
  const r=canvas.getBoundingClientRect()
  ray.setFromCamera({x:2*(x-r.x)/r.width-1,y:1-2*(y-r.y)/r.height},cam)
  return ray.intersectObjects([base,core,lid],true).some(hit=>hit.object.material.opacity>.05)
 }
 async function update(maps,fresh){
  priorFeed=-1
  length=maps.note?maps.note.logicalHeight/18:0
  // 分帧上传贴图，切换或取消时不再上传剩下的部分。
  for(const [k,c] of Object.entries(maps)){
   if(!fresh())return
   const m=mats[k]
   if(m.map?.image===c)continue
   m.map?.dispose()
   if(k==='note')m.emissive.setScalar(.2)
   if(k==='atlas'||k==='back'||k==='spine')m.emissive.setScalar(.16)
   m.map=new T.CanvasTexture(c)
   m.map.flipY=false
   m.map.colorSpace=T.SRGBColorSpace
   m.emissiveMap=m.map
   m.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
   renderer.initTexture(m.map)
   if(trip&&!reduced)await new Promise(requestAnimationFrame)
  }
 }

 function render(frame){
  const {w,height,scale,mobile,top,t,feed,boxX,tapeX,boxY}=frame
  if(w!==canvas.offsetWidth||height!==canvas.offsetHeight)return
  if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(height*renderer.getPixelRatio())){
   renderer.setPixelRatio(Math.min(Math.max(1.4,devicePixelRatio),2))
   renderer.setSize(w,height,false)
  }
 // 纸脊朝向 -Y。先让正面的四个角与磁带架上那张标签对齐，再把盒子托平。
 const lift=frame.lift
 if(lift){
  const {p,x,y,width:sw,height:sh,angle}=lift
  const u=smooth(p,.025,1),turn=smooth(p,.085,.995)
  const sx=sw/(106.46*scale),sz=sh/(16.6*scale)
  const arc=Math.sin(Math.PI*u)
  const side=Math.sign(x-w/2)
  root.scale.set(1+(sx-1)*(1-u)+.032*arc,1+(sx-1)*(1-u),1+(sz-1)*(1-u))
  root.rotation.set((turn-1)*Math.PI/2,-side*.085*arc,-angle*(1-u),'ZYX')
  root.position.set((x-w/2)*(1-u)/scale+arc*2.3,
    ((stage.clientHeight*.5-y)/scale+.57*sz)*(1-u)+arc*5.3,0)
 }else{
  root.scale.setScalar(1);root.rotation.set(0,0,0);root.position.set(0,0,0)
 }

  if(closed.waiting)root.quaternion.copy(held)
  const h=smooth(t,.055,.365),e=smooth(t,.295,.453),move=smooth(t,.405,.658),land=smooth(t,.54,.682)
  lid.rotation.x=-(routes.length?lidAngle:mobile?1.78:lidAngle)*h
  base.position.set(boxX*move,((mobile?97:95.4)-boxY)*move,-18*move)
  core.position.set(tapeX*move,(mobile?-60-frame.ticketRoom:64)*move,.66+50*e-27*land)
  for(const id of ['SpoolL','SpoolR'])node(id).rotation.z=-6.75*feed
  if(feed!==priorFeed){
   note.visible=feed>0&&length>0
   const geo=node('Letter__note').geometry,P=geo.attributes.position,uv=geo.attributes.uv
   for(let i=0;i<P.count;i++){
    const d=(uv.getY(i)-1+feed)*length,a=-d/2.23,r=2.53-.010*a
    P.setY(i,d>=0?-d:r*Math.sin(a))
    P.setZ(i,d>=0?.55*(1-Math.cos(d*.105))*(1-feed):2.53-r*Math.cos(a))
   }
   P.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();geo.computeBoundingBox()
   priorFeed=feed
  }
  cam.position.y=(stage.clientHeight-height)/(2*scale)*(1-move)+(top/scale+(mobile?97:95.4)-height/(2*scale))*move+18*h*(1-move)
  cam.left=-w/(2*scale);cam.right=-cam.left;cam.top=height/(2*scale);cam.bottom=-cam.top
  cam.updateProjectionMatrix()
  renderer.render(scene,cam)
 }
 // 在磁带架空闲时让显卡准备好含贴图的材质，包括尚未展开的纸条。
 for(const id of ['front','back','spine','atlas','note']){
  const m=mats[id]
  m.map=m.emissiveMap=new T.Texture()
 }
 if(renderer.compileAsync){
  note.visible=true
  try{await renderer.compileAsync(scene,cam)}catch{}
  note.visible=false
 }

 // 首次载入时让空白材质先在小画布上完成初始化。
 renderer.setSize(16,16,false)
 renderer.render(scene,cam)
 // 以观察者为准旋转，翻到背面后拖动方向也不变。
 const held=new T.Quaternion(),delta=new T.Quaternion(),axis=new T.Vector3()
 function spin(dx,dy){
  const angle=Math.hypot(dx,dy)
  if(!angle)return
  axis.set(dy,dx,0).normalize()
  held.premultiply(delta.setFromAxisAngle(axis,angle)).normalize()
  root.quaternion.copy(held)
  renderer.render(scene,cam)
 }
 function straighten(){
  const a=held.clone(),b=new T.Quaternion()
  return {angle:a.angleTo(b),pose(t){
   held.slerpQuaternions(a,b,t)
   root.quaternion.copy(held)
   renderer.render(scene,cam)
  }}
 }
 return {render,update,occupied,spin,straighten,reset:()=>held.identity()}


}



