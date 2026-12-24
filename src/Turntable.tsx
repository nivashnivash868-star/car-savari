import {useEffect,useRef,useState} from 'react'
import type {Mode,Part} from './VehicleViewer'
import {Icon} from './Icons'
import {cars} from './content'
import {Exterior} from './VehicleViewer'
const sections=[
 {label:'Front compartment',pos:24,part:'front'},
 {label:'Side doors',pos:72,part:'left'},
 {label:'Engine bay',pos:124,part:'rear'}
] as const
const last=155
const bounded=(v:number)=>Math.min(1,Math.max(0,v))
type Props={inspect:(m:Mode,p?:Part)=>void}
export function FerrariFilm({inspect}:Props){
 const ref=useRef<HTMLElement>(null), [index,select]=useState(0)
 const jump=(i:number)=>{
 const section=ref.current!
 const top=scrollY+section.getBoundingClientRect().top
 const target=sections[i].pos/last
 window.scrollTo({top:top+(section.offsetHeight-section.firstElementChild!.clientHeight)*target,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 }
 useEffect(()=>{
 const el=ref.current!, screen=el.querySelector('canvas')!, ctx=screen.getContext('2d',{alpha:false})!, meter=el.querySelector<HTMLElement>('.progress i')!
 const still=matchMedia('(prefers-reduced-motion: reduce)')
 const frames=new Map<number,Blob>(),cache=new Map<number,ImageBitmap|HTMLImageElement>(), pending=new Set<number>()
 const inFlight=new Set<string>(),loaded=new Set<string>()
 const abort=new AbortController()
 let alive=true,near=false,start=0,len=1,goal=0,current=0,frame=-1,tick=0,active=0,prev=-1,direction=1,painted=-1
 function queue(){if(!tick&&alive&&near&&!document.hidden) tick=requestAnimationFrame(update)}
 function clearImage(img:ImageBitmap|HTMLImageElement){if('close' in img)img.close()}
 // Fetch each compact block once. The lightweight first pass samples the whole orbit.
 async function block(key:string){
  if(inFlight.has(key)||loaded.has(key))return
  inFlight.add(key)
  try{
   const res=await fetch('/tour/'+key+'.bin',{signal:abort.signal})
   if(!res.ok)throw new Error(String(res.status))
   const raw=await res.arrayBuffer(),buf=new DataView(raw);let at=0
   while(at+6<=raw.byteLength){
    const id=buf.getUint16(at,true),size=buf.getUint32(at+2,true);at+=6
    if(id>last||size>raw.byteLength-at)throw new Error('Frame data')
    frames.set(id,new Blob([new Uint8Array(raw,at,size)],{type:'image/webp'}));at+=size
   }
   if(alive)requestFrames()
  }catch{ /* Keep the poster or nearest successful frame. */ }
  finally{loaded.add(key);inFlight.delete(key);if(alive&&near)requestBlocks()}
 }
 function requestBlocks(){
  if(!near||!alive)return
  const at=Math.floor(goal/12)
  for(const key of ['overview',String(at),String(at+direction),String(at-direction)]){
   if(inFlight.size>=2)return
   if(key==='overview'||(+key>=0&&+key<=12&&!still.matches))void block(key)
  }
 }
 async function decode(id:number){
  const blob=frames.get(id)
  if(!blob||pending.has(id)||cache.has(id))return
  pending.add(id)
  try{
   let bitmap:ImageBitmap|HTMLImageElement
   if(typeof createImageBitmap==='function')bitmap=await createImageBitmap(blob)
   else{const url=URL.createObjectURL(blob),im=new Image();im.src=url;try{await im.decode();bitmap=im}finally{URL.revokeObjectURL(url)}}
   if(!alive||!near){clearImage(bitmap);return}
   cache.set(id,bitmap)
   if(cache.size>18){
    const far=[...cache.keys()].sort((a,b)=>Math.abs(b-frame)-Math.abs(a-frame))[0]
    clearImage(cache.get(far)!);cache.delete(far)
   }
   if(Math.abs(id-frame)<Math.abs(painted-frame)||painted<0)queue()
  }catch{frames.delete(id)}
  finally{pending.delete(id);if(alive&&near)requestFrames()}
 }
 function requestFrames(){
  if(frame<0||!alive||!near)return
  let closest=-1,distance=Infinity
  for(const k of frames.keys())if(Math.abs(k-frame)<distance){closest=k;distance=Math.abs(k-frame)}
  if(closest>=0)void decode(closest)
  if(!still.matches){
   for(const delta of [0,1,-1,2,3,-2,4,5,6,-3,7,8]){
    if(pending.size>=3)break
    void decode(frame+delta*direction)
   }
  }
 }
 function update(now:number){
  tick=0;if(!alive||!near||document.hidden)return
  const raw=bounded((scrollY-start)/len)*last
  const s=raw<46?0:raw<96?1:2
  if(s!==active){active=s;select(s)}
  goal=still.matches?sections[s].pos:raw
  const dt=Math.min(65,Math.max(8,now-prev));prev=now
  if(Math.abs(goal-current)>.05)direction=Math.sign(goal-current)
  if(still.matches||Math.abs(goal-current)>35)current=goal
  else current+=(goal-current)*(1-Math.exp(-dt/49))
  meter.style.transform='scaleX('+(raw/last)+')'
  const next=Math.round(current)
  if(next!==frame){frame=next;requestBlocks();requestFrames()}
  let best=-1,distance=Infinity
  for(const k of cache.keys())if(Math.abs(k-frame)<distance){best=k;distance=Math.abs(k-frame)}
  if(best>=0&&best!==painted){
   ctx.drawImage(cache.get(best)!,0,0,screen.width,screen.height)
   screen.style.opacity='1';painted=best
  }
  if(Math.abs(goal-current)>.05)queue()
 }
 function measure(){start=scrollY+el.getBoundingClientRect().top;len=Math.max(1,el.offsetHeight-el.firstElementChild!.clientHeight);frame=-1;queue()}
 const ro=new ResizeObserver(measure);ro.observe(el)
 const io=new IntersectionObserver(([entry])=>{
  near=entry.isIntersecting
  if(near){frame=-1;measure()}
  else{cache.forEach(clearImage);cache.clear();painted=-1}
 },{rootMargin:'180px'})
 io.observe(el)
 window.addEventListener('scroll',queue,{passive:true});window.addEventListener('resize',measure);document.addEventListener('visibilitychange',measure);still.addEventListener('change',measure)
 return()=>{alive=false;io.disconnect();ro.disconnect();abort.abort();cache.forEach(clearImage);cancelAnimationFrame(tick);window.removeEventListener('scroll',queue);window.removeEventListener('resize',measure);document.removeEventListener('visibilitychange',measure);still.removeEventListener('change',measure)}
 },[])
 return <section ref={ref} id="film" aria-label="Ferrari 458 Spider cinematic tour"><div className="screen">
 <div className="sequence"><img loading="lazy" src="/tour/poster.webp" alt="Ferrari 458 Spider inside the light tunnel"/><canvas aria-hidden="true" width="1088" height="612"/></div>
 <div className="tour-top"><small>Ferrari 458 Spider</small><a href="#collection">Skip to collection <Icon name="down" size={16}/></a></div>
 <div className="tour-foot">
 <div className="chapters">{sections.map((c,i)=><button key={i} aria-pressed={index===i} onClick={()=>jump(i)}>{c.label}</button>)}</div>
 <div className="actions"><button className="pill" onClick={()=>inspect('exterior',sections[index].part)}><Icon name="orbit"/>Explore 360°</button><button className="outline" onClick={()=>inspect('cabin')}><Icon name="wheel"/>Enter cabin</button></div>
 </div><div className="progress"><i/></div>
 </div></section>
}


type TourProps={selected:number;choose:(id:number)=>void;inspect:(id:number,mode:Mode,part?:Part)=>void}
export default function Turntable({selected,choose,inspect}:TourProps){
 const car=cars[selected]
 const [film,setFilm]=useState(false)
 const [near,setNear]=useState(false)
 const ref=useRef<HTMLElement>(null)
 useEffect(()=>{const observer=new IntersectionObserver(([entry])=>setNear(entry.isIntersecting),{rootMargin:'250px'});if(ref.current)observer.observe(ref.current);return()=>observer.disconnect()},[])
 return <>
 <section id="tour" className="all-car-tour" ref={ref}>
 <div className="tour-heading"><div><small>Interactive showroom</small><h2>Explore every angle.</h2></div><button className="outline" onClick={()=>inspect(selected,'exterior')}><Icon name="orbit"/>Full screen</button></div>
 <div className="tour-car-list" aria-label="Choose a car for the 360° showroom">{cars.map(c=><button key={c.id} onClick={()=>{choose(c.id);setFilm(false)}} aria-pressed={selected===c.id}><img src={'/cinema/'+c.image+'.webp'} alt=""/><span>{c.model}</span></button>)}</div>
 <div className="tour-view" aria-label={'360° view of '+car.model}>
 {near?<Exterior key={car.id} car={car}/>:<img className="tour-preview" src={'/cinema/'+car.image+'.webp'} alt={car.model}/>}
 </div>
 <div className="tour-caption"><div><h3>{car.model}</h3><p>{car.paint} · {car.year}</p></div><div className="actions"><button className="outline" onClick={()=>inspect(selected,'cabin')}><Icon name="wheel"/>Enter cabin</button>{car.id===0&&<button className="outline" aria-expanded={film} onClick={()=>setFilm(v=>!v)}>{film?'Hide cinematic film':'Cinematic film'}</button>}</div></div>
 </section>
 {film&&car.id===0&&<FerrariFilm inspect={(mode,part)=>inspect(0,mode,part)}/>}
 </>
}
