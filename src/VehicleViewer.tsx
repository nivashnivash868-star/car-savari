import React,{useState,useEffect,useRef,useLayoutEffect} from 'react'
import type {Vehicle} from './content'
import {Icon} from './Icons'
import {Specs} from './Viewing'
import type {inspectVehicle} from './ViewerScene'
export type Mode='cabin'|'exterior'|'specs'
export type Part='front'|'rear'|'left'|'right'
type Props={vehicle:Vehicle;initial:Mode;part?:Part;onClose:()=>void;viewing:()=>void}
const closed={front:false,left:false,right:false,rear:false}
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v))

function Cabin({car}:{car:Vehicle}){
 const el=useRef<HTMLDivElement>(null), photo=useRef<HTMLImageElement>(null)
 const view=useRef({x:.35,y:.52,zoom:1.19}), points=useRef(new Map<number,[number,number]>())
 const [focus,set]=useState('Driver')
 const shots:Record<string,number[]>={
  Driver:[.34,.55,1.42],Dashboard:[.5,.5,1],Console:[.544,.76,1.82],Passenger:[.83,.53,1.49]
 }
 const paint=(animated=false)=>{
  const image=photo.current!,slot=el.current!
  if(!image.naturalWidth||!slot.clientWidth)return
  const v=view.current, w=slot.clientWidth,h=slot.clientHeight,r=image.naturalWidth/image.naturalHeight
  const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight)
  const dx=image.naturalWidth*scale*v.zoom,dy=dx/r
  const x=clamp(w*.5-v.x*dx,w-dx,0),y=clamp(h*.5-v.y*dy,h-dy,0)
  v.x=(w*.5-x)/dx;v.y=(h*.5-y)/dy
  image.style.transition=animated?'transform .7s cubic-bezier(.22,.76,.23,1)':'none'
  image.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+scale*v.zoom+')'
 }
 function preset(n:string){const [x,y,zoom]=shots[n];view.current={x,y,zoom};set(n);paint(true)}
 useEffect(()=>{
  preset('Driver')
  const slot=el.current!,ro=new ResizeObserver(()=>paint());ro.observe(slot)
  const wheel=(e:WheelEvent)=>{e.preventDefault();change(e.deltaY<0?1.1:1/1.1,false)}
  slot.addEventListener('wheel',wheel,{passive:false})
  return ()=>{ro.disconnect();slot.removeEventListener('wheel',wheel)}
 },[])
 function change(factor:number,animated=true){view.current.zoom=clamp(view.current.zoom*factor,1,3.4);set('');paint(animated)}
 function move(e:React.PointerEvent){
  const p=points.current,prev=p.get(e.pointerId);if(!prev)return
  const other=Array.from(p.entries()).find(([k])=>k!==e.pointerId)?.[1]
  p.set(e.pointerId,[e.clientX,e.clientY])
  if(other){
   const dist=Math.hypot(other[0]-prev[0],other[1]-prev[1]);if(dist>8)change(Math.hypot(other[0]-e.clientX,other[1]-e.clientY)/dist,false)
   return
  }
  const r=photo.current!.getBoundingClientRect();if(r.width&&r.height){view.current.x-=(e.clientX-prev[0])/r.width;view.current.y-=(e.clientY-prev[1])/r.height;set('');paint()}
 }
 return <>
 <div ref={el} tabIndex={0} className="inside-car" role="group" aria-label="Interior view. Drag or use arrow keys to pan. Pinch or use plus and minus to zoom."
 onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);points.current.set(e.pointerId,[e.clientX,e.clientY])}}
 onPointerUp={e=>points.current.delete(e.pointerId)} onLostPointerCapture={e=>points.current.delete(e.pointerId)} onPointerCancel={e=>points.current.delete(e.pointerId)}
 onPointerMove={move} onDoubleClick={()=>preset('Dashboard')}
 onKeyDown={e=>{
 if(e.key.startsWith('Arrow')){e.preventDefault();const v=view.current;v.x+=e.key==='ArrowLeft'?-.06:e.key==='ArrowRight'?.06:0;v.y+=e.key==='ArrowUp'?-.06:e.key==='ArrowDown'?.06:0;set('');paint(true)}
 if(e.key==='+')change(1.2);if(e.key==='-')change(.8)
 }}>
 <img draggable="false" alt={'Interior visualization of the '+car.model} ref={photo} onLoad={()=>preset('Driver')} src={'/cinema/'+car.hero+'cockpit.webp'}/>
 </div>
 <Zoom plus={()=>change(1.22)} minus={()=>change(.82)} reset={()=>preset('Dashboard')}/>
 <div className="viewer-foot"><p>Drag to look around · Pinch or scroll to zoom</p><div className="options">
 {Object.keys(shots).map(n=><button key={n} aria-pressed={n===focus} onClick={()=>preset(n)}>{n}</button>)}
 </div></div>
 </>
}
function Zoom({plus,minus,reset}:{plus:()=>void;minus:()=>void;reset:()=>void}){
 return <div className="zoom">{[plus,minus,reset].map((fn,i)=><button key={i} aria-label={['Zoom in','Zoom out','Reset view'][i]} className="circle" onClick={fn}><Icon name={['plus','minus','reset'][i]} size={18}/></button>)}</div>
}
export function Exterior({car,part}:{car:Vehicle;part?:Part}){
 const ref=useRef<HTMLDivElement>(null), scene=useRef<ReturnType<typeof inspectVehicle>|null>(null)
 const [state,status]=useState('loading'),[panels,update]=useState(closed)
 const [attempt,retry]=useState(0),[spinning,spin]=useState(false)
 const names:Record<Part,string>={front:'Bonnet',left:'Left door',right:'Right door',rear:car.id===1?'Boot':'Engine cover'}
 useEffect(()=>{
  let live=true
  const fail=()=>{if(live)status('fallback')}
  import('./ViewerScene').then(module=>{
   if(!live)return
   scene.current=module.inspectVehicle(ref.current!,car,()=>{
    if(!live)return
    status('ready')
    if(part){scene.current?.set(part,true);update({...closed,[part]:true})}
   },fail)
  }).catch(fail)
  return ()=>{live=false;scene.current?.dispose();scene.current=null}
 },[car.id,part,attempt])
 const stopSpin=()=>{spin(false);scene.current?.rotate(false)}
 const toggle=(p:Part)=>{stopSpin();const next=!panels[p];scene.current?.set(p,next);update({...panels,[p]:next})}
 return <>
 <div className={'exterior '+state} tabIndex={0} aria-label="Drag to rotate, or use left and right arrow keys" role="group" ref={ref} onPointerDown={stopSpin} onKeyDown={e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();stopSpin();scene.current?.adjust(e.key==='ArrowLeft'?-.42:.42,1)}}}/>
 {state==='ready'?<>
 <Zoom minus={()=>scene.current?.adjust(0,1.22)} plus={()=>scene.current?.adjust(0,.82)} reset={()=>{stopSpin();scene.current?.reset();update(closed)}}/>
 <button className="orbit-play outline" aria-pressed={spinning} onClick={()=>{scene.current?.rotate(!spinning);spin(!spinning)}}>{spinning?'Pause rotation':'Auto rotate'}</button>
 <div className="viewer-foot"><p>Drag to rotate · Select a panel to open or close it</p><div className="options">
 {(Object.keys(names) as Part[]).map(p=><button key={p} onClick={()=>toggle(p)} aria-pressed={panels[p]}>{names[p]}</button>)}
 </div></div>
 </>:<div className="loader"><img alt={car.model} src={'/cinema/'+car.image+'.webp'}/>
 <div className="viewer-foot">{state==='loading'?<p role="status">Loading 360° view…</p>:<>
 <p role="status">The 3D model couldn't load. Retry or enter the cabin.</p><button className="outline" onClick={()=>{status('loading');retry(a=>a+1)}}>Retry 3D</button></>}</div></div>}
 </>
}
export default function VehicleViewer({vehicle,initial,part,onClose,viewing}:Props){
 const ref=useRef<HTMLDialogElement>(null)
 const [mode,display]=useState<Mode>(initial)
 const tabs:Mode[]=['exterior','cabin','specs']
 useLayoutEffect(()=>{
  const modal=ref.current!;modal.showModal();document.body.classList.add('inspecting')
  return()=>{modal.close();document.body.classList.remove('inspecting')}
 },[])
 return <dialog className={'viewer mode-'+mode} aria-label={vehicle.model} ref={ref} onCancel={onClose}>
 <div className="viewer-bar">
 <h2>{vehicle.model}</h2>
 <div className="mode">{tabs.map((m,k)=><button key={m} aria-pressed={mode===m} onClick={()=>display(m)}><Icon size={18} name={['orbit','wheel','info'][k]}/>{['360° exterior','Cabin','Specs'][k]}</button>)}</div>
 <button className="circle close" aria-label="Close" onClick={onClose}><Icon name="close"/></button>
 </div>
 {mode==='exterior'?<Exterior car={vehicle} part={part}/>:mode==='cabin'?<Cabin car={vehicle}/>:<div className="specsheet">
 <div><img src={'/cinema/'+vehicle.image+'.webp'} alt={vehicle.model}/></div>
 <div><small>{vehicle.year} · {vehicle.type}</small><h2>{vehicle.model}</h2>
 <p>{vehicle.accel} s to 100 km/h · {vehicle.speed} km/h top speed</p><Specs full car={vehicle}/>
 <div className="actions"><button className="pill" onClick={viewing}>Request a viewing</button><button className="outline" onClick={()=>display('exterior')}>Explore 360°</button></div></div>
 </div>}
 </dialog>
}
