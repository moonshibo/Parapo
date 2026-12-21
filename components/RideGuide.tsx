'use client'
import {useEffect,useState} from 'react'
import {felixWalk,jennyWalk,junctionWalk,riderNotes} from '../lib/road-landmarks'
import {modes,type findTrips} from '../lib/planner'
import {stationName} from '../lib/rail'
type Ride=ReturnType<typeof findTrips>[number]
export function RideGuide({boardPicker,legs,to,guided=true,expanded=false,onExit,initialStep=0,onStep}:{initialStep?:number;onStep?:(step:number)=>void;boardPicker?:React.ReactNode;guided?:boolean;expanded?:boolean;legs:Ride[];to:string;onExit?:()=>void}){
  const [step,setStep]=useState(initialStep)
  function advance(index:number) {
    setStep(index)
    onStep?.(index)
    const sheet=document.querySelector('.trip-screen .trip-sheet')
    if(sheet) sheet.scrollTop=0
  }
  useEffect(()=>{
    const sheet=document.querySelector('.trip-screen .trip-sheet')
    if(sheet)sheet.scrollTop=0
  },[])
  const steps=legs.flatMap((leg,i)=>{
    const rtu=leg.route.id==='jennys-rtu'
    const home=leg.route.id==='rtu-jennys'
    const isRail=leg.route.mode==='rail'
    const next=legs[i+1]
    const toFelix=leg.exit[0].startsWith('Cainta Junction') && next?.route.id==='sample-tropical'
    const transferTip=toFelix ? [felixWalk] : next?.route.id==='junction-loob' ? [junctionWalk] : next?.route.id==='jennys-rtu' ? [jennyWalk] : next && next.first>15
      ? ['Walk to '+next.board[0]+' (about '+Math.round(next.first)+' m straight-line). Use marked crossings.']
      : []
    const via=leg.route.stops.slice(leg.route.stops.indexOf(leg.board)+1,leg.route.stops.indexOf(leg.exit))
    const target=isRail?stationName(leg.exit[0]):leg.exit[0].split(' / ')[0]
    const approach=!i && leg.first>80
      ? ['About '+Math.round(leg.first)+' m straight-line to '+leg.board[0]+'. Check access from your gate or ask for a local tricycle.']
      : []
    const tips=[
      ...approach,...(rtu && !i?[jennyWalk]:[]),leg.board[1],
      riderNotes(leg.route,leg.board,leg.exit),
      next?.route.id==='demo-1' && leg.route.id==='sample-tropical'?'At Sta. Lucia, look for a Cubao jeep. Confirm it continues via Marcos Highway.':'',
      ...(leg.route.id==='sample-quiapo' && !leg.board[1].includes('RRCG')?['Look for RRCG or G-Liner with a QUIAPO sign.']:[]),
      rtu?'Ask the driver to point out the alley when you arrive.':isRail?'Check the platform direction toward '+leg.route.alias+'.':'Ask “Dadaan po ba kayo sa '+target+'?”',
      ...(via.length?['Watch for '+via.slice(-2).map(stop=>stop[0]).join(' → ')+' before your stop.']:[])
    ]
    return [
      {title:(i?'Transfer to ':'Board ')+modes[leg.route.mode]+' at '+leg.board[0],isRail,signboard:rtu||home?'Black tricycle · JRFMTODA':leg.route.alias,tips,sayLabel:isRail?'Ask a guard inside the station':'Say to the driver',say:home?'“Sa Jenny’s po, sa may sakayan pa-Taytay.”':rtu?'“Sa eskinita po papuntang RTU Pasig.”':isRail?'“'+target+' po?”':'“Sa '+target+' po. Pababa po doon.”',fare:leg.route.fare_estimate},
      {title:rtu?'Get off at the eskinita and walk to RTU Pasig':'Get off at '+leg.exit[0],isRail,signboard:'',tips:toFelix?[felixWalk]:rtu?[leg.exit[1]]:[...leg.exit[1].split(/(?<=\.)\s+(?=For |Follow |Look |Use |Ask |Walk |Take |Turn |Check |Confirm )/),...transferTip],sayLabel:'',say:'',fare:null}
    ]
  })
  if(!legs.length || legs[legs.length-1].last>80)steps.push({title:'Continue to '+to,isRail:false,signboard:'',tips:['Use posted crossings and pedestrian entrances.'],sayLabel:'',say:'',fare:null})
  const current=steps[Math.min(step,steps.length-1)]
  const progress=steps.length?Math.round(step/steps.length*100):0
  return <div className="route-guide">
    {guided && <>
    <div className="guide-progress" role="progressbar" aria-label="Trip checkpoints completed" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={step}><span style={{width:progress+'%'}}/></div>
    <div className="guide-checkpoints" aria-label="Trip checkpoints">{steps.map((item,i)=><span key={i} className={i<step?'done':i===step?'current':''} title={item.title}>{i<step?'✓':i+1}</span>)}</div>
    <div className="next-ride-card" aria-live="polite"><span className="next-ride-count">{step>=steps.length?'Trip complete':'Checkpoint '+(step+1)+' of '+steps.length}</span><strong>{step>=steps.length?'Nakarating ka na':current?.title??'Choose a route'}</strong>{step<steps.length&&current?.signboard&&<div className="next-ride-sign"><span>{current.isRail?'Platform bound for':current.signboard.includes('JRFMTODA')?'Look for':'Look for this karatula'}</span><b>{current.signboard}</b></div>}
      {step<steps.length&&current?.say&&<p className="guide-say"><small>{current.sayLabel}</small><strong>{current.say}</strong></p>}
      {step < steps.length && (
        <ul className="checkpoint-tips">
          {current.tips.filter(Boolean).map(tip => <li key={tip}>{tip}</li>)}
        </ul>
      )}
      {step===0 && boardPicker}
      {step<steps.length&&current?.signboard&&<p className="guide-fare">Fare: {current.signboard.includes('JRFMTODA')?'₱17 student · rider reported':current.isRail?'Buy a Single Journey Ticket at the booth or tap a Beep card':current.fare?`About ₱${current.fare} · confirm before boarding`:'Ask the driver or dispatcher before boarding'}</p>}{current?.signboard==='BINANGONAN' && current.title.includes('Parklea') &&<p className="guide-note">Parklea Binangonan jeeps may be scarce. Ask at the Crossing queue. If none is available, take an Antipolo jeep or minibus to Tikling, then a BINANGONAN / ANGONO jeep.</p>}</div>
    {step>=steps.length?<div className="trip-complete"><p>Be careful and vigilant with your surroundings.</p><button type="button" className="primary" onClick={onExit}>Exit map</button></div>:guided&&steps.length>0&&<div className="guide-actions">{step>0&&<button className="secondary" onClick={()=>advance(step-1)}>Previous</button>}<button className="primary" onClick={()=>advance(step+1)}>{step+1===steps.length?'Finish trip':'Mark done · Next'}</button></div>}
    </>}
    {!guided && boardPicker}
    {(expanded || !guided) && <ol className="ride-guide">{steps.map(({title,tips,signboard,isRail,say},i)=><li key={i} className={guided ? (i<step?'done':i===step?'current':'') : ''}><strong>{i+1}. {title}</strong>
      {signboard && <div className="next-ride-sign"><span>{isRail ? 'Platform bound for' : signboard.includes('JRFMTODA')?'Look for':'Look for this karatula'}</span><b>{signboard}</b></div>}
      {say && <p>{isRail ? "Ask a guard " : "Tell the driver "}{say}</p>}
      <ul>{tips.filter(Boolean).map(tip=><li key={tip}>{tip}</li>)}</ul></li>)}</ol>}
  </div>
}
type TrafficReading={id:string;name:string;current:number;free:number;confidence:number|null;closed:boolean}
type TrafficResult={status:'current'|'unavailable'|'not_configured';readings:TrafficReading[];checked?:number}
function flowLabel(reading:TrafficReading){
  if(reading.closed)return 'Reported closed'
  if(reading.confidence!==null && reading.confidence<0.5)return 'Limited data'
  const ratio=reading.current/reading.free
  return ratio<0.4?'Heavy slowdown':ratio<0.7?'Slow':'Moving'
}
export function RoadTraffic(){
  const [data,setData]=useState<TrafficResult>()
  useEffect(()=>{
    let active=true
    async function refresh(){
      try{
        const response=await fetch('/api/traffic')
        if(!response.ok)throw Error()
        const result:TrafficResult=await response.json()
        if(active)setData(result)
      }catch{if(active)setData({status:'unavailable',readings:[]})}
    }
    void refresh()
    const timer=window.setInterval(refresh,600000)
    return ()=>{active=false;window.clearInterval(timer)}
  },[])
  const status=data?.status==='current'?'TomTom road check':data?.status==='not_configured'?'Live traffic not connected':'Traffic unavailable'
  return <details className="road-traffic"><summary>Ortigas / Crossing traffic <span>{status}</span></summary>
    {data?.status==='current'?<><p>Nearby road speeds, not jeep arrival times. Slowdown labels compare current speed with clear-road speed.</p><ul>{data.readings.map(reading=><li key={reading.id}><strong>{reading.name}</strong><span>{flowLabel(reading)}</span><small>{reading.current} km/h now · {reading.free} km/h clear road</small></li>)}</ul><p>TomTom · checked {new Date(data.checked!).toLocaleTimeString('en-PH',{timeZone:'Asia/Manila'})} Manila time · refreshes about every 10 minutes</p></>:<p>{data?.status==='not_configured'?'Add a TomTom Traffic API key to show road speeds here.':'Could not retrieve road speeds. Check the live map for current conditions.'}</p>}
    <a href="https://www.waze.com/live-map?latlng=14.59%2C121.07" target="_blank" rel="noreferrer">Check Waze live map ↗</a>
  </details>
}
