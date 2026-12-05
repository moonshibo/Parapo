'use client'
import {useState} from 'react'
import type {findTrips} from '../lib/planner'
type Ride=ReturnType<typeof findTrips>[number]
export function RideGuide({legs,to,guided=true,expanded=false}:{guided?:boolean;expanded?:boolean;legs:Ride[];to:string}){
  const [step,setStep]=useState(0)
  const steps=legs.flatMap((leg,i)=>[
    {title:(i?'Transfer at ':'Board at ')+leg.board[0],signboard:leg.route.alias,tips:[leg.board[1],...(leg.route.mode==='rail'?['Check the platform direction toward '+leg.route.alias+'.']:['Ask “Dadaan po ba sa '+leg.exit[0]+'?”'])],say:'“Sa '+leg.exit[0]+' po. Pababa po doon.”',fare:leg.route.fare_estimate},
    {title:'Get off at '+leg.exit[0],signboard:'',tips:leg.exit[1].split(/(?<=\.)\s+/),say:'',fare:null}
  ])
  if(!legs.length || legs[legs.length-1].last>80)steps.push({title:'Continue to '+to,signboard:'',tips:['Use posted crossings and pedestrian entrances.'],say:'',fare:null})
  const current=steps[Math.min(step,steps.length-1)]
  const progress=steps.length?Math.round(step/steps.length*100):0
  return <div className="route-guide">
    <div className="guide-progress" role="progressbar" aria-label="Trip checkpoints completed" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={step}><span style={{width:progress+'%'}}/></div>
    <div className="guide-checkpoints" aria-label="Trip checkpoints">{steps.map((item,i)=><span key={i} className={i<step?'done':i===step?'current':''} title={item.title}>{i<step?'✓':i+1}</span>)}</div>
    <div className="next-ride-card" aria-live="polite"><span className="next-ride-count">{step>=steps.length?'Trip complete':'Checkpoint '+(step+1)+' of '+steps.length}</span><strong>{step>=steps.length?'Nakarating ka na':current?.title??'Choose a route'}</strong>{step<steps.length&&current?.signboard&&<div className="next-ride-sign"><span>Look for this karatula</span><b>{current.signboard}</b></div>}{step<steps.length&&current?.say&&<p className="guide-say"><small>Say to the driver</small><strong>{current.say}</strong></p>}{step<steps.length&&current?.signboard&&<p className="guide-fare">Fare: {current.fare?`About ₱${current.fare} · confirm before boarding`:'Ask the driver or dispatcher before boarding'}</p>}{current?.signboard==='BINANGONAN'&&<p className="guide-note">Parklea Binangonan jeeps may be scarce. Ask at the Crossing queue. If none is available, take an Antipolo jeep or minibus to Tikling, then a BINANGONAN / ANGONO jeep.</p>}</div>
    {guided&&steps.length>0&&<div className="guide-actions">{step>0&&<button className="secondary" onClick={()=>setStep(step-1)}>Previous</button>}{step<steps.length&&<button className="primary" onClick={()=>setStep(step+1)}>{step+1===steps.length?'Finish trip':'Mark done · Next'}</button>}</div>}
    {expanded&&<ol className="ride-guide">{steps.map(({title,tips},i)=><li key={i} className={i<step?'done':i===step?'current':''}><strong>{i+1}. {title}</strong><ul>{tips.filter(Boolean).map(tip=><li key={tip}>{tip}</li>)}</ul></li>)}</ol>}
  </div>
}export function RoadTraffic(){
  const [text,setText]=useState('')
  async function load(){
    setText('Checking road segments…')
    try{
      const response=await fetch('/api/traffic')
      if(!response.ok)throw Error()
      const data=await response.json()
      setText(data.readings.length?'TomTom · checked '+new Date(data.checked).toLocaleTimeString('en-PH',{timeZone:'Asia/Manila'})+' Manila time. '+data.readings.map((r:{name:string;current:number;free:number})=>r.name+' vicinity: '+r.current+' km/h (free flow '+r.free+' km/h)').join(' · '):'Live segment speeds are unavailable.')
    }catch{setText('Could not retrieve traffic. Try again later.')}
  }
  return <details onToggle={e=>{if(e.currentTarget.open&&!text)void load()}}><summary>Traffic near EDSA, Ortigas and Marcos Highway</summary><p role="status">{text}</p><a href="https://www.waze.com/live-map?latlng=14.59%2C121.07" target="_blank" rel="noreferrer">Open traffic map ↗</a></details>
}
