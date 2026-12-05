'use client'

import {useEffect,useState} from 'react'
import {BusFront,ChevronLeft,ChevronRight} from 'lucide-react'

type Leg={where:string;signboard:string;detail?:string}
type Ride={from:string;to:string;mode:string;legs:Leg[];say:string;fare:string;note?:string}

const rides:Ride[]=[
  {
    from:'Taytay Highway',to:'Cainta Junction',mode:'Jeep',
    legs:[{where:'From Tiangge, take a TAYTAY HIGHWAY jeep to the footbridge; cross and wait',signboard:'CAINTA / JUNCTION'}],
    say:'“Sa Junction po. Pababa po doon.”',fare:'From ₱14 · confirm total fare',
    note:'From Tiangge, first look for a TAYTAY HIGHWAY signboard to reach the footbridge. Jeeps often wait on the far side; confirm the Junction stop.'
  },
  {
    from:'Taytay Highway',to:'Quiapo',mode:'G-Liner or RRCG bus',
    legs:[{where:'Wait on the Quiapo-bound side',signboard:'QUIAPO',detail:'Green G-Liner or yellow RRCG bus'}],
    say:'“Sa may Quiapo po.”',fare:'₱75 from Tiangge rider reported · confirm'
  },
  {
    from:'Taytay Loob',to:'Taguig Arenda',mode:'Metrolink bus · C6 path',
    legs:[{where:'Wait along the Taytay Loob / Tiangge path',signboard:'PITX VIA C6',detail:'Orange-yellow Antipolo–Baclaran–PITX Metrolink'}],
    say:'“Dumadaan po Taguig Arenda?”',fare:'Confirm fare with conductor',
    note:'Choose the C6 path through Taytay Loob, not the C5 bus.'
  },
  {
    from:'Taytay Highway',to:'BGC / McKinley',mode:'Jeep + Metrolink · C5 path',
    legs:[
      {where:'Jeep from Taytay Highway · say “Palmera po”',signboard:'TROPICAL / CROSSING'},
      {where:'Walk past McDonald’s to Palmera',signboard:'PITX VIA C5',detail:'Orange-yellow Metrolink for Market! Market! / McKinley'}
    ],
    say:'“C5 po? Dadaan sa Market! Market!?”',fare:'Jeep from ₱14 + bus fare · confirm both',
    note:'Check the C5 via sign. C6 goes through Arenda.'
  },
  {
    from:'Taytay Highway',to:'PhilPlans · Makati',mode:'Jeep + Ayala FX',
    legs:[
      {where:'Jeep from Taytay Highway · say “Palmera po”',signboard:'TROPICAL / CROSSING'},
      {where:'Walk to the Palmera 1 FX terminal',signboard:'AYALA VIA C5',detail:'Ask for the PhilPlans or Makati stop'}
    ],
    say:'“PhilPlans po?”',fare:'₱75 to Makati rider reported · confirm fare',
    note:'Avoid Taytay Bayan and Cainta jeeps for the Palmera transfer.'
  }
]

export default function ExampleRides(){
  const [index,setIndex]=useState(0)
  const [leaving,setLeaving]=useState(false)
  const [paused,setPaused]=useState(false)
  const [reducedMotion,setReducedMotion]=useState(false)

  useEffect(()=>{
    const query=window.matchMedia('(prefers-reduced-motion: reduce)')
    const update=()=>setReducedMotion(query.matches)
    update()
    query.addEventListener('change',update)
    return ()=>query.removeEventListener('change',update)
  },[])

  function advance(next:number){
    if(leaving)return
    if(reducedMotion){setIndex((next+rides.length)%rides.length);return}
    setLeaving(true)
    window.setTimeout(()=>{
      setIndex((next+rides.length)%rides.length)
      setLeaving(false)
    },180)
  }

  useEffect(()=>{
    if(paused || reducedMotion)return
    const timer=window.setInterval(()=>{
      if(document.visibilityState==='visible')advance((index+1)%rides.length)
    },3000)
    return ()=>window.clearInterval(timer)
  },[index,paused,reducedMotion,leaving])

  const ride=rides[index]
  return <div className="intro-route" aria-label="Example ride" onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onFocusCapture={()=>setPaused(true)} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))setPaused(false)}}>
    <div className="intro-route-head"><span>Example ride <span className="ride-count">{index+1} / {rides.length}</span></span><BusFront size={18} strokeWidth={1.6}/></div>
    <div className={leaving?'ride-content is-leaving':'ride-content'}>
      <div className="ride-desktop">
      <div className="intro-route-stops"><span className="route-stop"><i/>{ride.from}<small>Board</small></span><span className="route-track"/><span className="route-stop"><i/>{ride.to}<small>Get off</small></span></div>
      <div className="ride-mode">{ride.mode}</div>
      <ol className="ride-legs">{ride.legs.map((leg,i)=><li key={leg.signboard}><span className="ride-step">{i+1}</span><div><span className="ride-where">{leg.where}</span><div className="ride-sign-label">Look for this karatula</div><strong className="ride-sign">{leg.signboard}</strong>{leg.detail&&<span className="ride-detail">{leg.detail}</span>}</div></li>)}</ol>
      <div className="ride-say"><span>Say to the driver</span><strong>{ride.say}</strong></div>
      <div className="ride-fare"><span>Fare</span><strong>{ride.fare}</strong></div>
      {ride.note&&<p className="ride-note">{ride.note}</p>}
      </div>
      <div className="ride-mobile">
        <div className="ride-mobile-route"><span>{ride.from}</span><span aria-hidden="true">→</span><strong>{ride.to}</strong></div>
        <span className="ride-mobile-mode">{ride.mode}</span>
        <ol>{ride.legs.map((leg,i)=><li key={leg.signboard}><small>{i+1}. {leg.where}</small><strong className="ride-sign">{leg.signboard}</strong></li>)}</ol>
        <div className="ride-mobile-say"><small>Say</small><strong>{ride.say}</strong></div>
        <div className="ride-fare"><span>Fare</span><strong>{ride.fare}</strong></div>
      </div>
    </div>
    <div className="ride-controls"><button type="button" onClick={()=>advance(index-1)} aria-label="Previous example ride"><ChevronLeft size={18}/></button><div className="ride-progress" aria-hidden="true">{rides.map((_,i)=><span className={i===index?'active':''} key={i}/>)}</div><button type="button" onClick={()=>advance(index+1)} aria-label="Next example ride"><ChevronRight size={18}/></button></div>
  </div>
}
