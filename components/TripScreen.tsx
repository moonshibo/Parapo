'use client'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {useTheme} from './Theme'
import {RoadTraffic} from './RideGuide'
import type {Point} from '../lib/planner'

export default function TripScreen({renderMap,summary,searchForm,guide,choices}:{choices:ReactNode;guide:(guided:boolean,expanded:boolean,onExit:()=>void)=>ReactNode;searchForm:ReactNode;renderMap:(position:Point|undefined,layers:string[],dark:boolean,accuracy?:number)=>ReactNode;summary:string}){
  const dialog=useRef<HTMLDialogElement>(null)
  const [layers,setLayers]=useState<string[]>([])
  const {dark,setDark}=useTheme()
  const [guided,setGuided]=useState(true)
  const [large,setLarge]=useState(false)
  const [still,setStill]=useState(false)
  const [accuracy,setAccuracy]=useState<number>()
  const [ready,setReady]=useState(false)
  useEffect(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem('parapo-map-settings')||'{}')
      setGuided(saved.guided!==false);setLarge(saved.large===true);setStill(saved.still===true)
    }catch{}
    setReady(true)
  },[])
  useEffect(()=>{if(ready)try{localStorage.setItem('parapo-map-settings',JSON.stringify({dark,guided,large,still}))}catch{}},[ready,dark,guided,large,still])
  const [open,setOpen]=useState(false)
  const [expanded,setExpanded]=useState(false)
  const [tracking,setTracking]=useState(false)
  const [position,setPosition]=useState<Point>()
  const [message,setMessage]=useState('')
  useEffect(()=>{
    if(!open||!tracking)return
    if(!navigator.geolocation){setMessage('Location is unavailable on this device.');setTracking(false);return}
    let active=true
    let last:GeolocationPosition|undefined
    const watch=navigator.geolocation.watchPosition(fix=>{
      const {coords,timestamp}=fix
      if(!Number.isFinite(coords.accuracy)||Date.now()-timestamp>30000)return
      if(last && (timestamp<=last.timestamp || (timestamp-last.timestamp<10000 && coords.accuracy>Math.max(100,last.coords.accuracy*3))))return
      last=fix
      if(active){setAccuracy(coords.accuracy);setPosition([coords.longitude,coords.latitude]);setMessage((coords.accuracy>100?'Approximate fix. Enable precise location or move outdoors. ':'')+'Nandito ka · estimated accuracy ±'+Math.round(coords.accuracy)+' m. Dotted lines show direction only.')}
    },error=>{if(active){setMessage(error.code===1?'Location blocked. Allow location for this site and enable precise location on your device.':error.code===3?'Still waiting for a GPS fix. Try near a window or outdoors.':'Device location unavailable. Check Location Services.');if(error.code===1){setTracking(false);setPosition(undefined)}}},{enableHighAccuracy:true,maximumAge:0,timeout:20000})
    return ()=>{active=false;navigator.geolocation.clearWatch(watch)}
  },[tracking,open])
  return <><button className="secondary" onClick={()=>{setExpanded(false);dialog.current?.showModal();setOpen(true)}}>Full-screen map</button>
    <dialog ref={dialog} className={["trip-screen",dark?"night":"",large?"large-guide":"",still?"still-map":"",expanded?"sheet-expanded":""].join(" ")} aria-label="Full-screen route map" onClose={()=>{setOpen(false);setTracking(false);setPosition(undefined);setMessage('')}}>
      {open && <><header><strong>ParaPo · Biyahe</strong><button autoFocus className="secondary" onClick={()=>dialog.current?.close()}>Close map</button></header>
      <details className="map-search" key={summary?'selected':'empty'} open={!summary}><summary>{summary?'Change route':'Choose your route'}</summary>{searchForm}</details>
      <details className="map-tools"><summary>Map options</summary><div><fieldset>{[["Dark map",dark,setDark],["One step at a time",guided,setGuided],["Larger instructions",large,setLarge],["Reduce motion",still,setStill]].map(([label,value,set])=><label key={String(label)}><input type="checkbox" checked={Boolean(value)} onChange={e=>(set as (v:boolean)=>void)(e.target.checked)}/>{String(label)}</label>)}</fieldset><div className="map-layer-buttons">{["MRT-3","LRT-1","LRT-2","Terminals"].map(name=><button key={name} className="secondary" aria-pressed={layers.includes(name)} onClick={()=>setLayers(current=>current.includes(name)?current.filter(x=>x!==name):[...current,name])}>{name}</button>)}</div></div></details>
      {renderMap(position,layers,dark,accuracy)}
      <section key={summary} className="trip-sheet" aria-label="Trip steps">
        <div className="trip-sheet-top"><button className="sheet-handle" type="button" aria-expanded={expanded} aria-label={expanded?'Show less trip detail':'Show all trip steps'} onClick={()=>setExpanded(value=>!value)}><span aria-hidden="true"/><small>{expanded?'Collapse':guided?'All steps':'Expand'}</small></button><button aria-pressed={tracking} className="secondary tracking-toggle" onClick={()=>{setPosition(undefined);setMessage(tracking?'':'Locating…');setTracking(!tracking)}}>{tracking?'Stop tracking':'My location'}</button></div>
        {choices}
        {expanded&&<p className="trip-summary">{summary || 'Choose a trip in the planner'}</p>}
        {summary?guide(guided,expanded,()=>dialog.current?.close()):<p className="empty-trip">Choose a start and destination above to see your next ride here.</p>}
        {message&&<p className="tracking-status" role="status">{message}</p>}
        {summary && expanded && <RoadTraffic/>}
      </section></>}
    </dialog></>
}
