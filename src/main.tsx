import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import '@fontsource-variable/inter/index.css'
import '@fontsource-variable/outfit/index.css'
import './style.css'
import {cars,Vehicle} from './content'
import {Icon,Logo} from './Icons'
import {Viewing} from './Viewing'
import Turntable from './Turntable'
import VehicleViewer,{Mode,Part} from './VehicleViewer'

type Detail = {id:number,mode:Mode,part?:Part}
function App(){
 const [idx,choose]=useState(0),[open,setOpen]=useState(false),[detail,show]=useState<Detail|null>(null),[selected,setSelected]=useState("home"),[filter,setFilter]=useState("All")
 const car=cars[idx], start=useRef([0,0]), swipe=useRef(false)
 const step=(increment:number)=>choose(a=>(a+increment+cars.length)%cars.length)
 const inspect=(id:number, mode:Mode='exterior',part?:Part)=>{choose(id);show({id,mode,part})}
 const controls=(auto:Vehicle)=><div className="actions">
 <button className="pill" onClick={()=>inspect(auto.id)}><Icon name="orbit" size={22}/>Explore 360°</button>
 <button className="outline" onClick={()=>inspect(auto.id,'cabin')}><Icon name="wheel"/>Enter cabin</button></div>
 useEffect(()=>{
  let frame=0
  const elements=Array.from(document.querySelectorAll<HTMLElement>('main > section'))
  function read(){frame=0;const active=elements.filter(el=>el.getBoundingClientRect().top<innerHeight*.38).at(-1)
   setSelected(active?.id||'home')}
  const scroll=()=>{if(!frame)frame=requestAnimationFrame(read)}
  const key=(e:KeyboardEvent)=>{
   if(e.key==='Escape')setOpen(false)
   if(!document.querySelector('dialog[open]')&&!document.body.classList.contains('has-menu')&&window.scrollY<innerHeight*.45){
    if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)
   }}
  read(); window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',scroll);window.addEventListener('keydown',key)
  return ()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',scroll);window.removeEventListener('resize',scroll);window.removeEventListener('keydown',key)}
 },[])
 useEffect(()=>{document.body.classList.toggle('has-menu',open);return ()=>document.body.classList.remove('has-menu')},[open])
 const nav=[['home','Showroom'],['tour','360° showroom'],['collection','Collection']]
 return <>
 <header className={open?'menu-open':selected==='home'?'':'dark'} onClick={e=>{if((e.target as Element).closest('a'))setOpen(false)}}>
 <Logo/><nav id="navigation">{nav.map(([id,title])=><a key={id} href={'#'+id} aria-current={selected===id?'location':undefined}>{title}</a>)}</nav>
 <a className="outline book" href="#viewing"><Icon name="calendar" size={17}/>Request a viewing</a>
 <button className="hamburger" aria-label={open?'Close menu':'Open menu'} aria-expanded={open} aria-controls="navigation" onClick={()=>setOpen(!open)}><Icon name={open?'close':'menu'}/></button>
 </header>
 <main inert={open}>
 <section id="home" aria-label="Featured vehicles">
 <div className="studio">
 {cars.map((c,i)=><img key={c.hero} src={'/cinema/'+c.hero+'.webp'} className={idx===i?'exposed':''} alt={c.paint+' '+c.model} aria-hidden={i!==idx} fetchPriority={i===idx?'high':'low'} draggable="false" decoding="async"/>)}
 </div>
 <div className="titles" aria-live="polite"><div key={idx}><p>{car.make}</p><h1>{car.series}</h1></div></div>
 <button aria-label={'View details for '+car.model} className="tap" onClick={()=>{if(!swipe.current) inspect(idx,'specs');swipe.current=false}}
 onTouchStart={e=>{swipe.current=false;start.current=[e.touches[0].clientX,e.touches[0].clientY]}}
 onTouchEnd={e=>{const t=e.changedTouches[0],dx=t.clientX-start.current[0];if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(t.clientY-start.current[1])){swipe.current=true;step(dx<0?1:-1);window.setTimeout(()=>swipe.current=false,400)}}}/>
 {[-1,1].map(k=><button key={k} aria-label={k<0?'Previous car':'Next car'} className={'circle flip '+(k<0?'prev':'next')} onClick={()=>step(k)}><Icon name={k<0?'left':'right'} size={24}/></button>)}
 <div className="position" aria-label="Choose featured car">
 {cars.map((c,i)=><button key={i} onClick={()=>choose(i)} aria-pressed={idx===i} aria-label={'Show '+c.model}><span/></button>)}
 </div>
 <div className="deck">{controls(car)}
 <a className="scroll" href="#tour"><Icon name="scroll" size={22}/>Scroll to explore</a>
 <dl className="numbers">
 {[[car.power,'PS','Power'],[car.accel,'s','0–100 km/h'],[car.speed,'km/h','Top speed']].map(([v,u,k])=><div key={k}><dt>{k}</dt><dd>{v} <span>{u}</span></dd></div>)}</dl>
 </div>
 </section>
 <Turntable selected={idx} choose={choose} inspect={inspect}/>
 <section id="collection">
 <div className="salon"><img loading="lazy" src="/cinema/salon.webp" alt="The BMW, two Ferraris and McLaren on the showroom floor"/>
 <div className="salon-caption"><small>Car Savari</small><h2>The collection</h2></div>
 {[1,2,3,0].map((i,k)=><button key={i} onClick={()=>inspect(i,'specs')} aria-label={'Inspect '+cars[i].model} style={{left:[13,38,62,86][k]+'%'}}><Icon name="plus" size={17}/><span>{cars[i].series}</span></button>)}
 </div>
 <div className="wrap">
 <div className="filters" aria-label="Filter by finish">{['All',...cars.map(c=>c.paint)].map(t=><button key={t} aria-pressed={filter===t} onClick={()=>setFilter(t)}>{t==='All'?'All cars':t}</button>)}</div>
 <div className="inventory">{cars.filter(c=>filter==='All'||c.paint===filter).map(c=><article key={c.id}>
 <button className="card" onClick={()=>inspect(c.id,'specs')} aria-label={'View '+c.model+' specifications'}><img loading="lazy" src={'/cinema/'+c.image+'.webp'} alt={c.model}/><span className="finish"><i style={{background:c.color}}/>{c.paint}</span></button>
 <div className="summary"><div><h3>{c.model}</h3><p>{c.year} · {c.type} · {c.power} PS</p></div><div className="card-actions"><button className="outline" onClick={()=>inspect(c.id,'exterior')}><Icon name="orbit" size={17}/>360° view</button><button className="outline" onClick={()=>inspect(c.id,'specs')}>Details</button></div></div>
 </article>)}</div></div>
 </section>
 <Viewing index={idx} choose={choose}/>
 </main>
 <footer><Logo/><div>Illustrative showroom · Sample inventory · AI-generated studio and cabin imagery<br/>
 3D models adapted for paint, lighting and moving panels under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a><br/>
 <a href="https://sketchfab.com/models/57bf6cc56931426e87494f554df1dab6">458 by vicent091036</a> · <a href="https://skfb.ly/pANyt">BMW by RES1N</a> · <a href="https://skfb.ly/prvMq">488 Pista</a> and <a href="https://skfb.ly/prYpp">570S by Ddiaz Design</a>
 </div><a href="#home">Back to top</a></footer>
 {detail&&<VehicleViewer key={detail.id} vehicle={cars[detail.id]} initial={detail.mode} part={detail.part} onClose={()=>show(null)} viewing={()=>{show(null);requestAnimationFrame(()=>{location.hash="viewing";document.querySelector('#viewing')?.scrollIntoView()})}}/>}
 </>
}
createRoot(document.getElementById("root")!).render(<App/>)
