'use client'
import {useState} from 'react'
import type {findTrips} from '../lib/planner'
type Ride=ReturnType<typeof findTrips>[number]
export function RideGuide({legs,to,guided=true}:{guided?:boolean;legs:Ride[];to:string}){
  const [step,setStep]=useState(0)
  const steps=legs.flatMap((leg,i)=>[
    {title:(i?'Transfer to ':'Board ')+leg.route.alias+' at '+leg.board[0],tips:[leg.board[1],...(leg.route.mode==='rail'?['Check the platform direction toward '+leg.route.alias+'.']:['Ask “Dadaan po ba sa '+leg.exit[0]+'?”'])]},
    {title:'Get off at '+leg.exit[0],tips:leg.exit[1].split(/(?<=\.)\s+/)}
  ])
  if(!legs.length || legs[legs.length-1].last>80)steps.push({title:'Continue to '+to,tips:['Use posted crossings and pedestrian entrances.']})
  return <div aria-live="polite"><ol className="ride-guide">{steps.map(({title,tips},i)=>(!guided||step===i)&&<li key={i}><strong>Step {i+1} · {title}</strong><ul>{tips.filter(Boolean).map(tip=><li key={tip}>{tip}</li>)}</ul></li>)}</ol>{guided&&<>{step===steps.length&&<p>Trip complete · Nakarating ka na!</p>}<div className="guide-actions">{step>0&&<button className="secondary" onClick={()=>setStep(step-1)}>Previous step</button>}{step<steps.length&&<button className="secondary" onClick={()=>setStep(step+1)}>{step+1===steps.length?'Finish trip':'Mark done · Next step'}</button>}</div></>}</div>
}
export function RoadTraffic(){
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
