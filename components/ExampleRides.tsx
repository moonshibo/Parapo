'use client'
import {useEffect,useRef,useState} from 'react'
import {ArrowRight,ChevronLeft,ChevronRight,Pause,Play} from 'lucide-react'
import {demoRoutes,type Place} from '../lib/planner'

// Use the same directional stops and signboards as the planner.
const rides=[
  ['sample-tropical','Taytay Tiangge','Tropical / Sta. Lucia','Tiangge → Sta. Lucia','Sta. Lucia'],
  ['demo-1','Sierra Valley','SM City Cubao','Sierra Valley → Cubao','Cubao'],
  ['sample-quiapo','Puregold Taytay / R.G. Tanchoco','Jenny’s Bridge / Westbank Floodway','Puregold Taytay → Jenny’s','Jenny’s'],
  ['lifehomes-cubao','Lifehomes / Lucky Gold Plaza · Cubao terminal','Eastwood City / Libis','Lifehomes → Eastwood','Eastwood'],
  ['ayala-fx','Tikling / Palmera 1 FX terminal','PhilPlans Corporate Center','Tikling → PhilPlans','PhilPlans'],
  ['parklea-binangonan','Parklea Center / Shaw Crossing','SM City Taytay','Parklea → SM Taytay','SM Taytay']
].map(([id,start,end,title,ask])=>{
  const route=demoRoutes.find(r=>r.id===id)!
  function place(label:string){
    const [name,description,point]=route.stops.find(s=>s[0]===label)!
    return {name,description,point}
  }
  return {id,title,ask,sign:route.alias,from:place(start),to:place(end)}
})

type Props={still:boolean;onTry:(ride:{id:string;from:Place;to:Place})=>void}
export default function ExampleRides({still,onTry}:Props){
  const [index,setIndex]=useState(0)
  const [paused,setPaused]=useState(false)
  const [reduce,setReduce]=useState(false)
  const start=useRef(0)
  const swiped=useRef(false)
  useEffect(()=>{
    try{
      if(JSON.parse(localStorage.getItem('parapo-map-settings')||'{}')?.still)setPaused(true)
    }catch{}
    const media=matchMedia('(prefers-reduced-motion: reduce)')
    const update=()=>setReduce(media.matches)
    update()
    media.addEventListener('change',update)
    return ()=>media.removeEventListener('change',update)
  },[])
  useEffect(()=>{
    if(still||reduce||paused)return
    const timer=setInterval(()=>{if(!document.hidden)setIndex(i=>(i+1)%rides.length)},8500)
    return ()=>clearInterval(timer)
  },[still,paused,reduce])
  const ride=rides[index]
  function shift(by:number){
    setPaused(true)
    setIndex(i=>(i+by+rides.length)%rides.length)
  }
  return <section className="sample-strip" aria-label="Example rides"
    onTouchStart={e=>{start.current=e.touches[0].clientX;swiped.current=false}}
    onTouchEnd={e=>{
      const delta=e.changedTouches[0].clientX-start.current
      if(Math.abs(delta)>42){swiped.current=true;shift(delta<0?1:-1)}
    }}>
    <div className="sample-tools">
      <span>Example ride {index+1} / {rides.length}</span>
      {!still&&!reduce&&<button type="button" aria-label={paused?'Play examples':'Pause examples'} onClick={()=>setPaused(!paused)}>{paused?<Play size={15}/>:<Pause size={15}/>}</button>}
      <button type="button" aria-label="Previous example" onClick={()=>shift(-1)}><ChevronLeft size={19}/></button>
      <button type="button" aria-label="Next example" onClick={()=>shift(1)}><ChevronRight size={19}/></button>
    </div>
    <button type="button" className="sample-try" onFocus={()=>setPaused(true)} onPointerDown={()=>{swiped.current=false;setPaused(true)}} onClick={()=>{if(!swiped.current)onTry(ride)}}>
      <strong>{ride.title}</strong><span>Try ride <ArrowRight size={15}/></span>
      <small><b>{ride.sign.toUpperCase()}</b> “Sa {ride.ask} po.”</small>
    </button>
  </section>
}
