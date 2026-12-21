'use client'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {BusFront, ChevronDown, ChevronUp, LocateFixed, Moon, SlidersHorizontal, Sun, X} from 'lucide-react'
import {useTheme} from './Theme'
import {RoadTraffic} from './RideGuide'
import {locationError} from './useStartingPoint'
import type {Point} from '../lib/planner'

type Props = {
  recovery:ReactNode
  undo:ReactNode
  choices:ReactNode
  guide:(guided:boolean,expanded:boolean,onExit:()=>void)=>ReactNode
  searchForm:(still:boolean)=>ReactNode
  options:ReactNode
  renderMap:(position:Point|undefined,layers:string[],dark:boolean,accuracy?:number)=>ReactNode
  summary:string
  onExit:()=>void
  onEdit:()=>void
  onLocate:()=>void
  locating:boolean
  fromFix:(point:Point)=>void
  pinning:boolean
}

export default function TripScreen({recovery,undo,renderMap,summary,searchForm,guide,choices,options,onExit,onEdit,onLocate,locating,fromFix,pinning}:Props){
  const [layers,setLayers]=useState<string[]>([])
  const {dark,setDark}=useTheme()
  const [guided,setGuided]=useState(true)
  const [large,setLarge]=useState(false)
  const [still,setStill]=useState(false)
  const [accuracy,setAccuracy]=useState<number>()
  const [ready,setReady]=useState(false)
  const [settings,setSettings]=useState(false)
  const [collapsed,setCollapsed]=useState(false)
  const sheet=useRef<HTMLElement>(null)
  useEffect(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem('parapo-map-settings')||'{}')
      setGuided(saved.guided!==false);setLarge(saved.large===true);setStill(saved.still===true)
    }catch{}
    setReady(true)
  },[])
  useEffect(()=>{if(ready)try{localStorage.setItem('parapo-map-settings',JSON.stringify({dark,guided,large,still}))}catch{}},[ready,dark,guided,large,still])
  const [expanded,setExpanded]=useState(false)
  const [tracking,setTracking]=useState(false)
  const [position,setPosition]=useState<Point>()
  const [message,setMessage]=useState('')
  useEffect(()=>{
    setCollapsed(false)
    setExpanded(false)
    if(!summary){setTracking(false);setMessage('');setPosition(undefined)}
  },[summary])
  useEffect(()=>{if(sheet.current)sheet.current.scrollTop=0},[summary,settings,expanded,collapsed])
  useEffect(()=>{
    if(!tracking || !summary)return
    if(!navigator.geolocation){setMessage(locationError(2));setTracking(false);return}
    let active=true
    let last:GeolocationPosition|undefined
    const watch=navigator.geolocation.watchPosition(fix=>{
      const {coords,timestamp}=fix
      if(!active||!Number.isFinite(coords.accuracy)||Date.now()-timestamp>30000)return
      if(last && (timestamp<=last.timestamp || (timestamp-last.timestamp<10000 && coords.accuracy>Math.max(100,last.coords.accuracy*3))))return
      last=fix
      setAccuracy(coords.accuracy)
      setPosition([coords.longitude,coords.latitude])
      setMessage((coords.accuracy>100?'Approximate':'Nandito ka')+' · ±'+Math.ceil(coords.accuracy)+' m')
    },error=>{
      if(!active)return
      setMessage(locationError(error.code));setTracking(false);setPosition(undefined)
    },{enableHighAccuracy:true,maximumAge:0,timeout:20000})
    return ()=>{active=false;navigator.geolocation.clearWatch(watch)}
  },[tracking,summary])

  function locate(){
    setSettings(false)
    setCollapsed(false)
    if(!summary){onLocate();return}
    setPosition(undefined)
    setMessage(tracking?'':'Locating…')
    setTracking(!tracking)
  }

  const locateLabel=summary?(tracking?'Stop tracking':'Track my ride'):'Use my location'
  return <main id="content" tabIndex={-1} className={['trip-screen','ride-screen',dark?'night':'',large?'large-guide':'',still?'still-map':'',expanded?'sheet-expanded':''].join(' ')}
    onKeyDown={e=>{if(e.key==='Escape'&&!e.defaultPrevented){if(settings)setSettings(false);else if(collapsed)setCollapsed(false);else onExit()}}}>
    <div className="map-stage">
      {renderMap(position,layers,dark,accuracy)}
      <div className="map-bar">
        <button type="button" className="map-brand" aria-label="ParaPo · Open standard planner" onClick={onExit}><BusFront size={20}/>ParaPo</button>
        {recovery}
        <button type="button" aria-pressed={dark} aria-label="Dark mode" onClick={()=>setDark(!dark)}>{dark?<Sun/>:<Moon/>}</button>
        <button type="button" aria-label="Map options" aria-expanded={settings} onClick={()=>{setSettings(!settings);setCollapsed(false)}}><SlidersHorizontal/></button>
      </div>
      {collapsed && !settings && <button type="button" className="map-locate" aria-pressed={summary?tracking:undefined} aria-label={locateLabel} title={locateLabel} disabled={locating} onClick={locate}><LocateFixed/></button>}
    </div>
    <section ref={sheet} className="trip-sheet" aria-label={settings?'Map options':summary?'Trip steps':'Plan a ride'}>
      <div className="sheet-title">
        {settings?<h2>Map options</h2>:summary?<h2 className="edit-route">{summary}</h2>:<h1>Alam mo na kung saan sasakay</h1>}
        <button type="button" aria-label={settings?'Close options':collapsed?'Show trip panel':'Hide trip panel'} aria-expanded={!collapsed} onClick={()=>settings?setSettings(false):setCollapsed(!collapsed)}>{settings?<X/>:collapsed?<ChevronUp/>:<ChevronDown/>}</button>
      </div>
      {settings && <div className="ride-options">
        <fieldset><legend>Trip guide</legend>
        {[['One step at a time',guided,setGuided],['Larger instructions',large,setLarge],['Reduce motion',still,setStill]].map(([label,value,set])=><label key={String(label)}><input type="checkbox" checked={Boolean(value)} onChange={e=>(set as (v:boolean)=>void)(e.target.checked)}/>{String(label)}</label>)}</fieldset>
        <fieldset><legend>Show on map</legend><div className="map-layer-buttons">{['MRT-3','LRT-1','LRT-2','Terminals','Landmarks'].map(name=><button key={name} className="secondary" aria-pressed={layers.includes(name)} onClick={()=>setLayers(current=>current.includes(name)?current.filter(x=>x!==name):[...current,name])}>{name}</button>)}</div></fieldset>
        {options}
        <button type="button" className="secondary" onClick={onExit}>Standard planner &amp; examples</button>
        <button type="button" className="primary" onClick={()=>setSettings(false)}>Done</button>
      </div>}
      <div hidden={settings||collapsed} className="sheet-body">
        {!summary?searchForm(still || settings || collapsed):<>
          <div className="ride-actions">
            <button onClick={onEdit}>Edit trip</button>
            <button aria-pressed={tracking} onClick={locate}>{locateLabel}</button>
            {guided && <button aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?'Less':'All steps'}</button>}
          </div>
          {message && <p className="fix-status" role="status">{message}
            {position && <button onClick={()=>fromFix(position)}>Use as start</button>}</p>}
          {undo}
          {choices}
          {guide(guided,expanded,onExit)}
          {expanded && <RoadTraffic/>}
        </>}
      </div>
      {pinning && collapsed && <p role="status">Tap the map to set your pin</p>}
    </section>
  </main>
}
