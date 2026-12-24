import {software} from './SoftwareView'
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Vehicle } from "./content";
import type { Part } from "./VehicleViewer";

const V=T.Vector3, pi=Math.PI
const hinges = [
 // bonnet height, bonnet pivot, rear height, rear pivot, door spacing, door pivot
 [.823,-.91,.983,1.295,.865,-.678],
 [.926,-.823,1.001,1.735,.798,-.775],
 [.821,-1.065,.957,1.103,.863,-.836],
 [.719,-1.225,.913,.784,.847,-.858]
]
const parts:Part[]=['front','left','right','rear']
const quiet=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
function release(scene:T.Object3D){
 const resources=new Set<{dispose():void}>()
 scene.traverse(o=>{if(o instanceof T.Mesh){resources.add(o.geometry)
 for(const mat of Array.isArray(o.material)?o.material:[o.material]){
 resources.add(mat); for(const value of Object.values(mat))if(value instanceof T.Texture)resources.add(value)
 }}})
 resources.forEach(o=>o.dispose())
}
function studio(renderer:T.WebGLRenderer){
 const gen=new T.PMREMGenerator(renderer), env=new T.Scene()
 env.background=new T.Color(.115,.122,.135)
 for(const [x,y,z,w,h,intensity] of [[0,5,0,4.5,9,2.6],[-5,3,-1,8,1.65,2.9],[5,3,0,9,1.8,3.4],[-5,.9,2,5,.35,.9],[1,2,-6,7,2.5,2.1],[-1,3,6,8,2.8,2.7],[-3,1,-5,.6,4,1.2],[4,1,4,.55,4,1.4],[0,-3,0,15,15,.28]]){
  const light=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(intensity,intensity*.978,intensity*.94),side:T.DoubleSide}))
  light.position.set(x,y,z);light.lookAt(0,0,0);env.add(light)
 }
 const map=gen.fromScene(env,.035,.1,30,{size:256})
 gen.dispose();release(env);return map
}
// Group the detailed pieces into a handful of static batches for the cavities.
function hardware(scene:T.Object3D, car:Vehicle){
 const pieces=new Map<string,T.BufferGeometry[]>()
 function add(c:string,x:number,y:number,z:number,w:number,h:number,d:number,b=.01){
 const g=new RoundedBoxGeometry(w,h,d,2,b);g.translate(x,y,z)
 if(!pieces.has(c))pieces.set(c,[])
 pieces.get(c)!.push(g)
 }
 const [fy,fz,ry,rz,sx,sz]=hinges[car.id],sedan=car.id===1
 const black='#121315',rubber='#262628',alloy='#868587'
 if(!sedan){
 const center=(fz-2.15)/2,base=fy-.41
 add(black,0,base,center,.98,.104,.77,.045)
 add(rubber,0,base+.107,center-.36,1.11,.23,.073,.028)
 add(rubber,0,base+.148,center+.345,1.13,.30,.08,.03)
 for(const s of [-1,1])add(rubber,s*.50,base+.107,center,.095,.245,.704,.042)
 }else{
 add(black,0,.51,1.822,1.18,.12,.56,.045)
 }
 for(const s of [-1,1]){
 add(black,s*(sx-.057),.226,sz+.68,.132,.113,1.105,.03)
 add(alloy,s*(sx-.064),.284,sz+.667,.069,.006,.81,.003)
 }
 if(!sedan){
 const z=car.id===0?1.636:car.id===2?1.445:1.443
 const factor=car.id===2?.75:1
 const y=ry-(car.id===3?.181:.155)
 add(black,0,y-.16,z,1.105,.265,.905*factor,.066)
 add(alloy,0,y-.043,z,.21,.13,.674*factor,.034)
 for(const sign of [-1,1]){
  add(rubber,.436*sign,y,z,.195,.108,.722*factor,.039)
  add(car.id===3?'#353638':'#920e06',.219*sign,y+.009,z,.206,.124,.632*factor,.049)
  for(let j=0;j<4;j++)add(alloy,sign*(.18+.023*j),y+.072,z,.008,.008,.472*factor,.003)
  for(let j=0;j<8;j++)add(black,sign*.44,y+.053,z+(-.241+.07*j)*factor,.152,.018,.017,.005)
  for(let j=0;j<4;j++)add(alloy,sign*.35,y-.009,z+(-.21+.14*j)*factor,.09,.038,.048,.01)
 }
 }
 for(const [color,group] of pieces){
  const geo=mergeGeometries(group)
  group.forEach(g=>g.dispose())
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,metalness:color===alloy?.8:.29,roughness:color===alloy?.2:.48}))
  scene.add(mesh)
 }
}
function finishBody(root:T.Group, car:Vehicle, pivots:Record<Part,T.Group>){
 const paint=new T.MeshPhysicalMaterial({color:new T.Color(car.color).multiplyScalar(.62),metalness:.55,roughness:.24,clearcoat:1,clearcoatRoughness:.12,side:T.DoubleSide})
 const glass=new T.MeshPhysicalMaterial({color:0x161c23,metalness:.18,roughness:.11,clearcoat:1,opacity:.48,transparent:true,side:T.DoubleSide,depthWrite:false})
 const lens=new T.MeshPhysicalMaterial({color:0x5f646b,metalness:.03,roughness:.08,clearcoat:1,opacity:.20,transparent:true,side:T.DoubleSide,depthWrite:false})
 const saved=new Set<T.Material>()
 for(const mesh of [...root.children]){
 if(!(mesh instanceof T.Mesh))continue
 const tag=mesh.name.split('_')[0] as Part
 const mat=mesh.material as T.MeshStandardMaterial
 const n=mat.name.toLowerCase()
 if((n.includes('carpaint')&&!n.includes('trim'))||n.includes('body_color')){
  saved.add(mat);mesh.material=paint
 } else if(mesh.name.startsWith('lens_')){
  saved.add(mat);mesh.material=lens
 } else if(mesh.name.startsWith('screen_') || n==='window'||n==='windowdark'||(n.includes('glass_window')&&parts.includes(tag)&&tag!=='front'&&tag!=='rear')|| (n==='mat_glass'&&parts.includes(tag))){
  saved.add(mat); mesh.material=glass
 } else{
  mat.side=T.DoubleSide
  if(n==='carbon_fiber'||n==='carpet')mat.color.set('#202020')
  if(n==='tires'||n.includes('_tire')&&!n.includes('hub')){mat.color.set('#19191b');mat.metalness=.015;mat.roughness=.74}
  if(n==='metal_gray'||n==='metal_chrome'){mat.metalness=.9;mat.roughness=.22;mat.color.set('#909090')}
  if(n==='leather_red')mat.color.set('#39251e')
  if(n==='turn_signal_led'){mat.emissive.set('#eddac9');mat.emissiveIntensity=1.5}
  if(n==='taillight_glass'){mat.color.set('#8c0303');mat.roughness=.18;mat.metalness=.43;mat.emissive.set('#3c0000')}
  if(n.startsWith('interior_')||n==='leather'){mat.color.set('#28272a');mat.metalness=.08;mat.roughness=.53}
 }
 mesh.castShadow=!mesh.material.transparent;mesh.receiveShadow=true
 if(parts.includes(tag)){const holder=pivots[tag];mesh.position.sub(holder.position);holder.add(mesh)}
 }
 for(const m of saved)m.dispose()
}
export function inspectVehicle(el:HTMLElement,car:Vehicle,ready:()=>void,failed:()=>void){
 const canvas=document.createElement('canvas')
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
 const renderer=context?new T.WebGLRenderer({canvas,context,alpha:true,antialias:true}):null
 const fallback=renderer?null:software(canvas)
 let qualityTimer=0,dragging=false,spinning=false,lastSpin=0
 if(renderer){
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.08
 renderer.outputColorSpace=T.SRGBColorSpace
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 }
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.035,60)
 const controls=new OrbitControls(cam,canvas)
 controls.enablePan=false;controls.minDistance=2.05;controls.minPolarAngle=pi*.20;controls.maxPolarAngle=pi*.495;controls.rotateSpeed=.58;controls.zoomSpeed=.72
 controls.enableDamping=!!renderer;controls.dampingFactor=.12
 controls.target.set(0,.67,-.056)
 const model=new T.Group()
 model.name=car.hero;scene.add(model)
 const [fy,fz,ry,rz,sx,sz]=hinges[car.id]
 function pivot(x:number,y:number,z:number){const p=new T.Group();p.position.set(x,y,z);model.add(p);return p}
 const pivots={left:pivot(-sx,.65,sz),right:pivot(sx,.65,sz),front:pivot(0,fy,fz),rear:pivot(0,ry,rz)}
 function pose(p:Part,v:number){
  const at=pivots[p]
  if(p==='front')at.rotation.x=v*1.025
  else if(p==='rear')at.rotation.x=v*(car.id===1?-1.24:-1.03)
  else{
   const sign=p==='left'?-1:1
   if(car.id===3)at.quaternion.setFromAxisAngle(new V(-.855,sign*.51,sign*.09).normalize(),1.32*v)
   else at.quaternion.setFromAxisAngle(new V(-.044,sign,.01).normalize(),1.064*v)
  }
 }
 // One telescoping strut per side, from the chassis bracket to the lid.
 const rods: Array<{mount:T.Vector3; end:T.Vector3; panel:T.Group; sleeve:T.Mesh; piston:T.Mesh}>=[]
 const strut=(diameter:number,color:number)=>{
  const tube=new T.Mesh(new T.CylinderGeometry(diameter,diameter,1,8),new T.MeshStandardMaterial({color,metalness:.67,roughness:.29}));model.add(tube);return tube
 }
 for(const sign of [-1,1]){
  for(const end of ['front','rear'] as const){
   const front=end==='front', panel=pivots[end],w=(front?.48:car.id===2||car.id===3?.31:.43)*sign
   const mount=panel.position.clone().add(new V(w,-.22,front?-.25:.23))
   const anchor=new V(w,front?-.15:-.119,front?-.64:.48)
   rods.push({mount,end:anchor,panel,sleeve:strut(.011,0x202124),piston:strut(.006,0x9b9895)})
  }
 }
 const axis=new V(0,1,0)
 function hydraulics(){
  for(const entry of rods){
   const {panel,mount,end,sleeve,piston}=entry
   sleeve.visible=piston.visible=Math.abs(panel.rotation.x)>.012
   if(!sleeve.visible)continue
   const v=end.clone().applyQuaternion(panel.quaternion).add(panel.position).sub(mount)
   const len=v.length(),dir=v.clone().normalize()
   const baseLen=Math.min(.25,len*.7)
   sleeve.scale.y=baseLen;sleeve.position.copy(mount).addScaledVector(dir,baseLen*.5)
   piston.scale.y=len-baseLen;piston.position.copy(mount).addScaledVector(dir,(len+baseLen)*.5)
   sleeve.quaternion.setFromUnitVectors(axis,dir);piston.quaternion.copy(sleeve.quaternion)
  }
 }
 const sceneMap=renderer?studio(renderer):null
 scene.environment=sceneMap?.texture??null
 scene.add(new T.HemisphereLight(0xe7eefb,0x65676b,.34))
 const key=new T.DirectionalLight(0xfff4e5,1.05);key.position.set(-4,6,-4);key.castShadow=true;key.shadow.mapSize.set(1536,1536);key.shadow.camera.left=-4;key.shadow.camera.right=4;key.shadow.camera.top=4;key.shadow.camera.bottom=-4;key.shadow.normalBias=.025;key.shadow.bias=-.0004;scene.add(key)
 const bounce=new T.DirectionalLight(0xe0edff,.28);bounce.position.set(5,2,4);scene.add(bounce)
 const cv=document.createElement("canvas");cv.width=256;cv.height=512
 const ctx=cv.getContext('2d')!
 ctx.filter='blur(14px)';ctx.fillStyle='#000';ctx.beginPath();ctx.roundRect(34,54,188,406,47);ctx.fill()
 ctx.filter='blur(4px)';for(const s of [42,214])for(const z of [124,390])ctx.fillRect(s-14,z-12,28,24)
 const ground=new T.Mesh(new T.PlaneGeometry(2.73,5.72),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,opacity:.88,depthWrite:false}))
 ground.rotation.x=-pi/2;ground.position.y=.004;scene.add(ground)
 if(renderer){const floor=new T.Mesh(new T.PlaneGeometry(36,36),new T.MeshStandardMaterial({color:0x303135,roughness:.76,metalness:.08}));floor.position.y=-.014;floor.rotation.x=-pi/2;floor.receiveShadow=true;scene.add(floor);scene.background=new T.Color(0x18191c);scene.fog=new T.FogExp2(0x18191c,.045)}
 el.appendChild(canvas)
 let gone=false,loaded=false,raf=0,baseDistance=7,rendering=false
 const values={front:0,rear:0,left:0,right:0},targets={...values}
 const tweens=new Map<Part,{start:number;initial:number}>()
 let motion:{start:number;from:T.Spherical;to:T.Spherical}|undefined
 function cameraAt(theta:number,phi:number,r:number){
  cam.position.setFromSphericalCoords(r,phi,theta).add(controls.target);cam.lookAt(controls.target);controls.update()
 }
 function resize(){
  const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return
  cam.aspect=w/h
  cam.fov=cam.aspect<1?48:34
  const factor=Math.tan(cam.fov*pi/360)
  baseDistance=Math.max(1.59/factor,2.93/(factor*cam.aspect))+.64
  controls.maxDistance=baseDistance*1.65
  renderer?.setPixelRatio(Math.min(window.devicePixelRatio,2,Math.sqrt(3250000/(w*h))))
  renderer?.setSize(w,h,false);cam.updateProjectionMatrix()
  if(!loaded)cameraAt(-2.37,1.29,baseDistance)
  else{cam.position.sub(controls.target).setLength(baseDistance).add(controls.target);controls.update();invalidate()}
 }
 const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(el);resize()
 const draco=new DRACOLoader().setDecoderPath('/cinema/draco/').setWorkerLimit(2)
 const loader=new GLTFLoader().setDRACOLoader(draco)
 loader.loadAsync('/cinema/'+car.asset).then(({scene:source})=>{
  if(gone){release(source);return}
  finishBody(source,car,pivots);model.add(source);hardware(model,car)
  loaded=true;render(performance.now()); ready()
 }).catch(()=>{if(!gone)failed()}).finally(()=>draco.dispose())
 function invalidate(){if(!raf&&loaded&&!gone&&!rendering)raf=requestAnimationFrame(render)}
 const ease=(t:number)=>t*t*t*(10+t*(-15+6*t))
 const time=(now:number,start:number,duration:number)=>quiet()?1:T.MathUtils.clamp((now-start)/duration,0,1)
 function render(now:number){
  raf=0;if(gone||!loaded)return
  rendering=true
  if(spinning&&!motion&&!dragging){const dt=lastSpin?Math.min(40,now-lastSpin):16;const p=new T.Spherical().setFromVector3(cam.position.clone().sub(controls.target));cameraAt(p.theta+dt*.00028,p.phi,p.radius);lastSpin=now}
  if(motion){
   const {start,from,to}=motion,t=time(now,start,760),e=ease(t)
   cameraAt(T.MathUtils.lerp(from.theta,to.theta,e),T.MathUtils.lerp(from.phi,to.phi,e),T.MathUtils.lerp(from.radius,to.radius,e))
   if(t===1)motion=undefined
  }
  for(const [p,tween] of tweens){
   const duration=targets[p]?1110:930
   const t=time(now,tween.start,duration*Math.max(.46,Math.abs(tween.initial-targets[p])))
   values[p]=T.MathUtils.lerp(tween.initial,targets[p],ease(t))
   pose(p,values[p]);if(t===1)tweens.delete(p)
  }
  hydraulics()
  const settling=renderer&&!motion?controls.update():false
  if(renderer)renderer.render(scene,cam)
  else if(fallback){
   window.clearTimeout(qualityTimer)
   const active=!!(motion||tweens.size||dragging||spinning)
   fallback(model,cam,active)
   if(active)qualityTimer=window.setTimeout(()=>{if(!gone&&!motion&&!tweens.size&&!spinning)fallback(model,cam,false)},165)
  }
  rendering=false
  if(motion||tweens.size||settling||spinning)invalidate()
 }
 function move(theta:number,phi:number,distance:number){
  const from=new T.Spherical().setFromVector3(cam.position.clone().sub(controls.target))
  const heading=from.theta+Math.atan2(Math.sin(theta-from.theta),Math.cos(theta-from.theta))
  motion={start:performance.now(),from,to:new T.Spherical(distance,phi,heading)};invalidate()
 }
 function set(p:Part,active:boolean,focus=true){
  targets[p]=Number(active)
  tweens.set(p,{initial:values[p],start:performance.now()})
  if(active&&focus){
   const angle={front:-2.58,rear:-.48,left:-.98,right:.98}[p]
   move(angle,p==='left'||p==='right'?1.23:1.075,baseDistance*(cam.aspect>1?1.11:1.09))
  }
  invalidate()
 }
 controls.addEventListener('change',invalidate)
 controls.addEventListener('start',()=>{dragging=true;motion=undefined})
 controls.addEventListener('end',()=>{dragging=false;invalidate()})
 canvas.addEventListener('webglcontextlost',failed)
 return {set,rotate(active:boolean){spinning=active;lastSpin=0;invalidate()},reset(){
  for(const p of parts)set(p,false,false);move(-2.37,1.29,baseDistance)
 },adjust(turn:number,scale:number){
  const pos=new T.Spherical().setFromVector3(cam.position.clone().sub(controls.target))
  move(pos.theta+turn,pos.phi,T.MathUtils.clamp(pos.radius*scale,controls.minDistance,controls.maxDistance))
 },dispose(){
  gone=true;cancelAnimationFrame(raf);resizeObserver.disconnect();controls.dispose()
  canvas.removeEventListener('webglcontextlost',failed)
  window.clearTimeout(qualityTimer);release(scene);sceneMap?.dispose();renderer?.dispose();renderer?.forceContextLoss();canvas.remove()
 }}
}
