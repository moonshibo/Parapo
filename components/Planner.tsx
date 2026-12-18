'use client'
import { FormEvent,useEffect,useMemo,useRef,useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { ArrowDownUp,ArrowRight,BusFront,Footprints,LocateFixed,MapPin,Maximize2,Route as RouteIcon,Signpost,Clock3 } from 'lucide-react'
import {rideColor} from '../lib/ride-color'
import {landmarkAliases,felixWalk,jennyWalk,junctionWalk,riderNotes} from '../lib/road-landmarks'
import {tripLines} from '../lib/trip-lines'
import {RideGuide} from './RideGuide'
import {useStartingPoint} from './useStartingPoint'
import TripScreen from './TripScreen'
import {stationLandmarkMatch} from '../lib/mrt-landmarks'
import Header from './Header'
import ExampleRides from './ExampleRides'
import { connections,corridorDistance,demoPlaces,demoRoutes,findTrips,meters,modes,pointFromText,sampleNearby,type Point,type Place,type Stop,type Route } from '../lib/planner'
import { railPlaces,railRoutes,stationName } from '../lib/rail'
import { supabase } from '../lib/supabase'

const LiveMap=dynamic(()=>import("./LiveMap"),{ssr:false})
const Map = dynamic(()=>import('./CommuteMap'),{ssr:false,loading:()=> <div className="commute-map map-loading">Loading map…</div>})
function fareLabel(t: ReturnType<typeof findTrips>[number]) {
  if(t.route.alias==='JRFMTODA')return '₱17 student · rider reported'
  if (t.route.id === 'sample-quiapo' && t.board[0] === 'Taytay Tiangge') {
    const fares: Record<string, number> = {'Cainta Junction / Big R':20,'Lifehomes / Lucky Gold Plaza':25,'Isetann / Quiapo':75}
    if (fares[t.exit[0]]) return peso.format(fares[t.exit[0]]) + ' (rider reported)'
  }
  if (['sample-crossing','sample-bayan'].includes(t.route.id)) {
    const regular = 14 + 2 * Math.max(0, Math.ceil(t.ride / 1000) - 4)
    return '~' + peso.format(regular) + ' regular / ~' + peso.format(regular * .8) + ' student (traditional jeep estimate)'
  }
  if(t.route.mode==='rail') return 'Check station fare'
  return t.route.fare_estimate === null ? 'Confirm fare on board' : '~' + peso.format(t.route.fare_estimate)
}
const peso=new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP',maximumFractionDigits:2,minimumFractionDigits:0})
const coordinate=(point:Point)=>point.slice().reverse().map(n=>n.toFixed(6)).join(', ')

const placeKey=(name:string)=>{
  const cleaned=name.toLowerCase().trim().replace(/[’']/g,'').replace(/\s+/g,' ')
  const key=(Object.hasOwn(landmarkAliases,cleaned)?landmarkAliases[cleaned]:cleaned).toLowerCase().replace(/[’']/g,'').replace(/[–-]/g,' ').replace(/\s+/g,' ')
  if(/^(?:sta\.?|santa) lucia(?: east)?(?: grand)?(?: mall)?$/.test(key))return 'tropical / sta. lucia'
  return key
}

function PlaceField({label,value,placeholder,demo,onChange}:{label:string;value:string;placeholder:string;demo:boolean;onChange:(value:string,place?:Place)=>void}) {
  const [places,setPlaces]=useState<Place[]>([])
  const [focused,setFocused]=useState(false)
  useEffect(()=>{
    if(!focused || !value.trim() || value==="Your location" || pointFromText(value)) return
    let current=true
    const timer=setTimeout(async()=>{
      const query=value.trim()
      let local=[...railPlaces,...demoPlaces].filter(p=>placeKey(p.name).includes(placeKey(query)) || stationLandmarkMatch(p.name,query))
      local=local.filter((place,index)=>local.findIndex(p=>p.name===place.name)===index)
      if(!demo && supabase){
        const {data}=await supabase.rpc('search_landmarks',{query:query.slice(0,120)})
        local=[...local,...((data??[]) as Place[])]
      }
      if(current) setPlaces(local)
      if(query.length<3 || local.some(p=>p.name.toLowerCase()===query.toLowerCase())) return
      try {
        const response=await fetch('/api/places?q='+encodeURIComponent(query))
        if(response.ok){
          const more:Place[]=await response.json()
          if(current) setPlaces([...local,...more.filter(p=>!local.some(l=>l.name===p.name))])
        }
      } catch {}
    },450)
    return ()=>{current=false;clearTimeout(timer)}
  },[value,demo,focused])
  return <div className="place-field" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setFocused(false)}}>
    <label>{label}<input required autoComplete="off" value={value} placeholder={placeholder} onFocus={e=>{if(value==="Your location")e.target.select();setFocused(true)}} onChange={e=>{setFocused(true);setPlaces([]);onChange(e.target.value)}} onKeyDown={e=>{if(e.key==='Escape' && focused){e.preventDefault();setFocused(false)}}}/></label>
    {focused && places.length>0 && <div className="place-options" aria-label={label+' suggestions'}>
      {places.map((place,i)=><button type="button" key={place.name+i} onClick={()=>{onChange(place.name,place);setFocused(false)}}><MapPin size={15}/><span>{place.name}<small>{stationLandmarkMatch(place.name,value)?'Station serving this area · onward travel may be needed':place.description}</small></span></button>)}
    </div>}
  </div>
}

export default function Planner() {
  const [preference,setPreference]=useState('direct')
  const [rail,setRail]=useState<{status:string;arrivals:number[];vehicles:{id:string;point:Point;observed:number}[]}>({status:'unavailable',arrivals:[],vehicles:[]})
  useEffect(()=>{
    let active=true
    async function refresh(){
      try{
        const response=await fetch('/api/rail',{cache:'no-store'})
        if(!response.ok) throw Error()
        const data=await response.json()
        if(active)setRail(data)
      }catch{if(active)setRail({status:'unavailable',arrivals:[],vehicles:[]})}
    }
    void refresh()
    const timer=setInterval(refresh,30000)
    return ()=>{active=false;clearInterval(timer)}
  },[])
  const [demo,setDemo]=useState(!supabase)
  const [origin,setOrigin]=useState('')
  const [destination,setDestination]=useState('')
  const [originPlace,setOriginPlace]=useState<Place>()
  const [destinationPlace,setDestinationPlace]=useState<Place>()
  const [pinTarget,setPinTarget]=useState<'origin'|'destination'>()
  const [search,setSearch]=useState<{from:Place;to:Place;nearby:Route[];onward?:Route[];community?:boolean}>()
  const [selected,setSelected]=useState('')
  const [boarding,setBoarding]=useState<Stop>()
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [mapOpen,setMapOpen]=useState<boolean>()
  const [small,setSmall]=useState(false)
  const fullMap=mapOpen??small
  const revision=useRef(0)
  useEffect(()=>{
    const media=window.matchMedia('(max-width: 760px), (max-height: 540px) and (pointer: coarse)')
    const update=()=>setSmall(media.matches)
    update()
    media.addEventListener('change',update)
    return ()=>media.removeEventListener('change',update)
  },[])
  const gps=useStartingPoint(point=>setPoint('origin',point,'Your location'))
  function invalidate() {
    revision.current++
    setBusy(false)
    setSearch(undefined)
    setBoarding(undefined)
    setError('')
    setPinTarget(undefined)
    setSelected('')
  }
  function locate() {
    invalidate()
    gps.locate()
  }
  const trips=useMemo(()=>search?findTrips(search.nearby,search.from.point,search.to.point).filter(trip=>{
    if(search.to.name==='SM East Ortigas · Cubao terminal' && trip.route.id==='ayala-fx')return false
    return true
  }):[],[search])
  const community=demo || !!search?.community
  const transfers=useMemo(()=>{
    if(!search)return []
    const routes=community?demoRoutes:[...new globalThis.Map([...search.nearby,...(search.onward??[])].map(r=>[r.id,r])).values()]
    return connections(routes,search.from.point,search.to.point).filter(t=>{
      if(trips.some(d=>d.route.id===t.inbound.route.id && d.route.stops.indexOf(d.exit)<=d.route.stops.indexOf(t.inbound.exit) && d.last<=t.onward.last+150))return false
      if(t.inbound.route.id==='sample-tropical' && t.onward.route.id==='demo-1')return true
      if(t.onward.route.mode==='rail')return true
      if(t.inbound.route.id==='parklea-simbahan' && t.onward.route.id==='tikling-binangonan' && t.inbound.exit[0]==='Tikling')return true
      return !trips.some(d=>d.route.id===t.onward.route.id || d.route.id===t.inbound.route.id)
    })
  },[community,search,trips])
  const railTrip=transfers.find(t=>t.inbound.route.id==='sample-tropical' && t.onward.route.mode==='rail') ?? transfers.find(t=>t.onward.route.mode==='rail')
  const manilaTime=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Manila',hour:'2-digit',minute:'2-digit'}).format(new Date())
  const peak=(manilaTime>='05:30'&&manilaTime<'07:00')||(manilaTime>='16:00'&&manilaTime<'20:00')
  const rushRail=peak && !trips.length && railTrip?.inbound.route.id==='sample-tropical' && railTrip.minutes<=transfers[0].minutes+10
  const connection=transfers.find(t=>selected===t.inbound.route.id+'|'+t.onward.route.id) ?? (!selected?(preference==='rail'||rushRail?railTrip:undefined) ?? (!trips.length || (transfers[0] && transfers[0].inbound.first+450<trips[0].first && transfers[0].minutes<=trips[0].minutes+10)?transfers[0]:undefined):undefined)
  const direct=trips.find(t=>t.route.id===selected) ?? trips[0]
  const firstLeg=connection?.inbound??direct
  const boardOptions=useMemo(()=>{
    if(!search || !firstLeg || firstLeg.route.mode==='rail' || selected==='walk')return []
    const {route,exit}=firstLeg
    return route.stops.slice(0,route.stops.indexOf(exit)).flatMap(stop=>
      findTrips([route],search.from.point,exit[2],stop).filter(leg=>leg.exit===exit))
      .sort((a,b)=>a.first-b.first)
  },[firstLeg,search,selected])
  const override=boardOptions.find(t=>t.board===boarding)
  const transfer=useMemo(()=>connection && override
    ? {...connection,inbound:override,minutes:override.minutes+connection.onward.minutes}
    : connection,[connection,override])
  const active=useMemo(()=>!connection && override && direct
    ? {...direct,first:override.first,ride:override.ride,board:override.board,minutes:override.minutes+Math.round(direct.last/75)}
    : direct,[direct,connection,override])
  const boardPicker=boardOptions.length>1 && <details className="boarding-options">
    <summary>Other boarding landmarks</summary>
    <p>Distances are straight-line. Choose the stop you can reach from your gate and confirm the loading side.</p>
    {boardOptions.map(option=><button type="button" key={option.board[0]}
      aria-pressed={option.board===(override??firstLeg).board}
      onClick={()=>setBoarding(option.board)}>
      {option.board[0]} · {option.first<25?'Nearby':Math.round(option.first)+' m'}
    </button>)}
  </details>
  const routeLines=useMemo(()=>{
    if(!search || selected==='walk')return []
    const legs=transfer?[transfer.inbound,transfer.onward]:active?[active]:[]
    return legs.length?tripLines(legs,community?demoRoutes:[...search.nearby,...(search.onward??[])]):[]
  },[search,selected,active,transfer,community])
  const [roadShapes,setRoadShapes]=useState<Record<string,Point[]>>({})
  const requestedShapes=useRef(new Set<string>())
  useEffect(()=>{
    for(const line of routeLines){
      if(line.points.length>32||line.estimatedAccess||line.context||line.mode==='rail'||line.mode==='tricycle'||line.points.length<2)continue
      const key=JSON.stringify([line.id,line.points])
      if(roadShapes[key]||requestedShapes.current.has(key))continue
      requestedShapes.current.add(key)
      void fetch('/api/road-shape',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({points:line.points})}).then(async response=>{
        if(!response.ok)throw Error('Road geometry unavailable')
        const data=await response.json()
        if(data.source!=='approximate' && Array.isArray(data.points))setRoadShapes(previous=>({...previous,[key]:data.points}))
      }).catch(()=>{requestedShapes.current.delete(key)})
    }
  },[routeLines,roadShapes])
  const mapLines=useMemo(()=>routeLines.map(line=>{
    if(line.context||line.mode==='rail')return line
    const shape=roadShapes[JSON.stringify([line.id,line.points])]
    return {...line,points:shape??line.points,geometrySource:shape?'road' as const:'approximate' as const}
  }),[routeLines,roadShapes])
  const rankedTransfers=railTrip?.inbound.route.id==='sample-tropical'
    ? [...transfers].sort((a,b)=>Number(b.inbound.route.id==='sample-tropical')-Number(a.inbound.route.id==='sample-tropical') || Number(b===connection)-Number(a===connection))
    : transfers
  const visibleTransfers = rankedTransfers.filter((t,i,all)=>all.findIndex(x=>
    x.onward.route.id===t.onward.route.id && x.onward.board[0]===t.onward.board[0] &&
    x.inbound.board[0]===t.inbound.board[0] && x.inbound.route.mode===t.inbound.route.mode
  )===i).slice(0,8)
  const rideChoices = [
    ...trips.map(t=>t.route.id===active?.route.id?active:t).map(ride => ({
      id: ride.route.id,
      label: modes[ride.route.mode] + ' · ' + ride.route.alias,
      detail: '~' + ride.minutes + ' min · ' + fareLabel(ride)
    })),
    ...visibleTransfers.map(t=>t===connection && transfer?transfer:t).map(({inbound,onward,minutes}) => ({
      id: inbound.route.id + '|' + onward.route.id,
      label: (inbound.route.mode==='minibus'?'Minibus · ':'') + inbound.route.alias + ' → ' + (onward.route.mode==='rail'?onward.route.name.split(' ')[0]+' · ':'') + onward.route.alias,
      detail: '~' + minutes + ' min · Transfer at ' + inbound.exit[0]
    }))
  ]
  const selectedRide = transfer ? transfer.inbound.route.id + '|' + transfer.onward.route.id : selected || active?.route.id
  const walk=search?meters(search.from.point,search.to.point):0

  async function resolve(value:string,place:Place|undefined,demoMode:boolean) {
    if(place?.name===value) return place
    const point=pointFromText(value)
    if(point) return {name:value,description:'Pinned location',point}
    let places=[...railPlaces,...demoPlaces].filter((place,index,list)=>list.findIndex(p=>p.name===place.name)===index)
    if(!demoMode){
      const {data,error}=await supabase!.rpc('search_landmarks',{query:value.trim().slice(0,120)})
      if(error) throw error
      places=[...railPlaces,...demoPlaces,...((data??[]) as Place[])]
    }
    const normalized=placeKey(value)
    const nameKey=(name:string)=>placeKey(name).replace(/(lrt [12]|mrt 3)/g,'').trim().replace(/\s+/g,' ')
    if(normalized.includes('isetann')) return railPlaces[railPlaces.length-1]
    const namedStation=railPlaces.filter(p=>nameKey(p.name)===nameKey(value) && p.name!==railPlaces[railPlaces.length-1].name)
    if(namedStation.length===1)return namedStation[0]
    const matching=(places??[]).filter(p=>placeKey(p.name)===normalized)
    if(matching.length) return matching[0]
    const partial=(places??[]).filter(p=>placeKey(p.name).includes(normalized))
    if(partial.length===1) return partial[0]
    if(!partial.length && normalized.length>=3){
      const response=await fetch('/api/places?q='+encodeURIComponent(normalized))
      if(response.ok){
        const matches:Place[]=await response.json()
        if(matches.length===1)return matches[0]
      }
    }
  }

  async function plan(event:FormEvent) {
    event.preventDefault()
    if(gps.busy || gps.candidate)return
    const request=++revision.current
    setError('');setBoarding(undefined);setBusy(true);setSearch(undefined);setSelected('');setPinTarget(undefined)
    try {
      const [from,to]=await Promise.all([resolve(origin,originPlace,demo),resolve(destination,destinationPlace,demo)])
      if(request!==revision.current)return
      if(!from || !to) {
        setError('Choose a landmark from the list or pin the location on the map.')
        return
      }
      if(demo) {
        const nearby=sampleNearby(from.point)
        setSearch({from,to,nearby})
      } else {
        const {data,error:requestError}=await supabase!.rpc('nearby_routes',{origin_lng:from.point[0],origin_lat:from.point[1]})
        if(requestError) throw requestError
        const {data:onward,error:onwardError}=await supabase!.rpc('nearby_routes',{origin_lng:to.point[0],origin_lat:to.point[1]})
        if(request!==revision.current)return
        if(onwardError) throw onwardError
        const nearby=[...((data??[]) as Route[]),...railRoutes]
        const onwardRoutes=(onward??[]) as Route[]
        const verified=[...new globalThis.Map([...nearby,...onwardRoutes].map(route=>[route.id,route])).values()]
        function access(routes:Route[]){
          return Math.min(...findTrips(routes,from!.point,to!.point).map(t=>t.first+t.last),
            ...connections(routes,from!.point,to!.point).map(t=>t.inbound.first+t.onward.first+t.onward.last))
        }
        const nearest=access(verified)
        const useCommunity=nearest>250 && access(demoRoutes)+250<nearest
        setSearch(useCommunity?{from,to,nearby:sampleNearby(from.point),community:true}:{from,to,nearby,onward:onwardRoutes})
      }
    } catch {
      if(request===revision.current)setError('Route search is temporarily unavailable. Try again.')
    } finally {if(request===revision.current)setBusy(false)}
  }

  function setPoint(target:'origin'|'destination',point:Point,name=coordinate(point)) {
    invalidate()
    const place={name,description:name==='Your location'?'Device location':'Pinned location',point}
    if(target==='origin'){setOrigin(name);setOriginPlace(place)}
    else {setDestination(name);setDestinationPlace(place)}
  }
  function tryRide(ride:{from:Place;to:Place;id:string}){
    gps.reset()
    invalidate()
    setOrigin(ride.from.name);setOriginPlace(ride.from)
    setDestination(ride.to.name);setDestinationPlace(ride.to)
    setSearch({from:ride.from,to:ride.to,nearby:sampleNearby(ride.from.point),community:true})
    setSelected(ride.id) // Keep the example’s karatula selected.
  }

  const suggestLink='/suggest?from='+encodeURIComponent(origin)+'&to='+encodeURIComponent(destination)
  const displayOrigin=originPlace?.point ?? search?.from.point
  const displayDestination=destinationPlace?.point ?? search?.to.point

  function togglePin(target:'origin'|'destination') {
    gps.reset()
    setError('')
    setPinTarget(pinTarget===target?undefined:target)
  }
  function pin(point:Point) {
    if(!pinTarget)return
    gps.reset()
    setPoint(pinTarget,point)
  }

  const preferences=<>
    <label>Trip preference
      <select value={preference} onChange={e=>{setPreference(e.target.value);setBoarding(undefined);setSelected('')}}>
        <option value="direct">Fewer transfers</option>
        <option value="rail">Prefer rail</option>
      </select>
    </label>
    {supabase && <label className="demo-toggle"><input type="checkbox" disabled={busy} checked={demo} onChange={e=>{gps.reset();invalidate();setDemo(e.target.checked);setOrigin('');setDestination('');setOriginPlace(undefined);setDestinationPlace(undefined);setError('')}}/> Show sample routes</label>}
  </>
  const form=<form className="ride-form" onSubmit={plan}>
    <div className="ride-fields">
      <div className="point-row">
        <span className="origin-dot" aria-hidden="true"/>
        <PlaceField label="From" value={origin} demo={demo} placeholder="Starting point" onChange={(v,p)=>{gps.reset();invalidate();setOrigin(v);setOriginPlace(p)}}/>
      </div>
      <div className="point-row">
        <MapPin size={18} className="drop-pin" aria-hidden="true"/>
        <PlaceField label="To" value={destination} demo={demo} placeholder="Saan ang punta?" onChange={(v,p)=>{invalidate();setDestination(v);setDestinationPlace(p)}}/>
      </div>
      <button type="button" className="reverse-ride" aria-label="Swap start and destination" onClick={()=>{
        gps.reset();invalidate();setOrigin(destination);setDestination(origin)
        setOriginPlace(destinationPlace);setDestinationPlace(originPlace)
      }}><ArrowDownUp size={19}/></button>
    </div>
    {gps.message && <div role="status" className="fix-status">{gps.message}
      {gps.candidate && <button type="button" onClick={gps.confirm}>Use estimate</button>}
      {(gps.busy||gps.candidate) && <button type="button" onClick={gps.reset}>Cancel</button>}
    </div>}
    {pinTarget && <p className="hint" role="status">Tap the map to set your {pinTarget==='origin'?'start':'destination'}.</p>}
    {error && <div role="alert" className="notice"><p>{error}</p><Link href={suggestLink}>Suggest this trip</Link></div>}
    <div className="pin-tools">
      <button type="button" disabled={gps.busy} onClick={locate}><LocateFixed size={16}/>{gps.busy?'Locating…':'Use my location'}</button>
      <button type="button" aria-pressed={pinTarget==='origin'} onClick={()=>togglePin('origin')}>Pin start</button>
      <button type="button" aria-pressed={pinTarget==='destination'} onClick={()=>togglePin('destination')}>Pin destination</button>
    </div>
    <button className="primary" disabled={busy || gps.busy || !!gps.candidate} type="submit">{busy?'Finding routes…':'Find ride'}<ArrowRight size={18}/></button>
  </form>

  const planner=(still=false)=><>{form}
    {!origin && !destination && !gps.busy && !gps.candidate && !pinTarget &&
      <ExampleRides still={still} onTry={tryRide}/>}
  </>

  if(fullMap)return <TripScreen choices={search && !rideChoices.length ? <div className="notice" role="status">No ride found near these points. Try pinning a nearby boarding stop or <Link href={suggestLink}>suggest this route</Link>.</div> : search && (
          <nav className="ride-choices" aria-label="Choose a ride">
            {rideChoices.map(choice => (
              <button type="button" key={choice.id} aria-pressed={selectedRide === choice.id}
                onClick={() => {setBoarding(undefined);setSelected(choice.id)}}>
                <strong>{choice.label}</strong>
                <small>{choice.detail}{community && ' · Community route'}{mapLines.some(r=>r.geometrySource==='approximate') && selectedRide===choice.id && ' · Approx. path'}</small>
              </button>
            ))}
          </nav>
        )} guide={(guided,expanded,onExit)=>search && rideChoices.length>0 && <RideGuide boardPicker={boardPicker} guided={guided} expanded={expanded} onExit={onExit} key={[search.from.point,search.to.point,transfer?.inbound.route.id,transfer?.onward.route.id,active?.route.id,selected,boarding?.[0]].join("|")} legs={transfer?[transfer.inbound,transfer.onward]:active && selected!=="walk"?[active]:[]} to={search.to.name}/>}
    summary={search?search.from.name+' → '+search.to.name:''} searchForm={planner}
    pinning={!!pinTarget} locating={gps.busy} onLocate={locate}
    fromFix={point=>{gps.reset();setPoint('origin',point,'Your location')}}
    onEdit={()=>{invalidate();gps.reset()}}
    onExit={()=>{setMapOpen(false);setPinTarget(undefined)}}
    options={<>{preferences}<Link href={suggestLink}>Suggest a route</Link><div className="policy-links"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div></>}
    renderMap={(position,layers,dark,accuracy)=><LiveMap dark={dark} accuracy={accuracy??gps.candidate?.accuracy}
      layers={layers} position={position??gps.candidate?.point} origin={displayOrigin} destination={displayDestination}
      currentOrigin={originPlace?.name==='Your location'} routes={mapLines} onPin={pin}/>}/>

  return <><Header/><main id="content" tabIndex={-1} className="shell standard-planner">
    <div className="workspace">
      <section id="plan" tabIndex={-1} className="card trip-card">
        <h1>Alam mo na kung saan sasakay</h1>
        <button className="open-map" onClick={()=>setMapOpen(true)}><Maximize2 size={18}/>Full-screen map</button>
        {planner()}
        <details className="planner-more"><summary>Trip preferences</summary>{preferences}</details>
      </section>
      <section className="card map-card">
        <div className="map-heading"><h2>Route map</h2><span className="map-status"><i/>{community?'Community routes':'Verified routes'}</span></div>
        <Map vehicles={mapLines.some(r=>!r.context && r.mode==='rail')?rail.vehicles:[]} origin={displayOrigin} destination={displayDestination} routes={mapLines} onPin={pin}/>
        <div className="map-caption"><span><i className="legend-start"/> Start</span><span><i className="legend-end"/> Destination</span>{mapLines.filter(r=>!r.context).map(line=><span key={line.id}><i className="legend-line" style={{background:'none',height:0,borderTop:'4px '+(line.geometrySource==='approximate'?'dashed ':'solid ')+rideColor(line.mode)}}/> {modes[line.mode]} · {line.alias}</span>)}{mapLines.some(r=>r.geometrySource==='road') && <span>Road shape from OpenStreetMap · confirm the vehicle's actual path.</span>}{mapLines.some(r=>r.geometrySource==='approximate') && <span>Approximate path while road geometry is unavailable.</span>}{mapLines.some(r=>r.context) && <span>Gray segments show crossing routes. Confirm transfer stops.</span>}</div>
      </section>
    </div>
    {search ? <section className="card results" aria-live="polite">
      <h2><span className="section-icon"><RouteIcon size={18}/></span> Trip options</h2>
      <p className="muted">{search.from.name} → {search.to.name}</p>
      {community&&<p className="notice">Needs review · Sample paths, stops and fares are illustrative. Confirm locally before riding.</p>}
      {search.nearby.filter(r=>r.id!=='demo-1' && !trips.some(t=>t.route.id===r.id) && Number.isFinite(corridorDistance(r,search.from.point,search.to.point))).map(r=><p key={r.id} className="notice">{r.name} passes near the destination pin. Boarding and unloading points need confirmation.</p>)}
      {trips.some(t=>t.route.id==='parklea-binangonan' && t.board[0].startsWith('Parklea')) && <p className="hint">Ask at Parklea or Crossing for a BINANGONAN jeep. If none is loading, take an Antipolo jeep or minibus to Tikling, then a BINANGONAN / ANGONO jeep toward SM Taytay and Manila East Road. This route ends at Binangonan Palengke, not Morong.</p>}
      {railTrip?.inbound.route.id==="sample-tropical" && <p className="hint">{peak?'Rush hour · consider LRT-2 if road traffic is slow. ':''}At Tropical, follow the signs inside Sta. Lucia for Marikina–Pasig station. Check train hours and queues.</p>}
      {visibleTransfers.map(t=><button className={connection===t?"option chosen":"option"} key={t.inbound.route.id+t.onward.route.id} onClick={()=>{setBoarding(undefined);setSelected(t.inbound.route.id+'|'+t.onward.route.id)}}>{t.onward.route.id==='tikling-binangonan'?'No direct jeep? Via ':'Via '}{t.inbound.exit[0]} · {t.inbound.route.mode==='minibus'?'Minibus · ':''}{t.inbound.route.alias} → {t.onward.route.mode==='rail'?t.onward.route.name.split(' ')[0]+' · ':''}{t.onward.route.alias}</button>)}
      {!trips.length && !transfers.length && <div className="notice"><p>No direct ride in the available data connects these points within 1.2 km of boarding and drop-off.</p><Link href={'/suggest?from='+encodeURIComponent(search.from.name)+'&to='+encodeURIComponent(search.to.name)}>Suggest this trip <ArrowRight size={15}/></Link></div>}
      <div className="comparison">
        {trips.map(item=>item===direct && active?active:item).map(t=><button key={t.route.id} className={(!transfer && (selected ? t.route.id===selected : active?.route.id===t.route.id))?'option chosen':'option'} onClick={()=>{setBoarding(undefined);setSelected(t.route.id)}}><BusFront size={18}/><strong>{modes[t.route.mode]}</strong><span>{t.board[0]} · {t.route.alias}{t.route.mode==='rail' ? ' · Exit at '+t.exit[0] : ''}</span><small><Clock3 size={13}/> ~{t.minutes} min · {fareLabel(t)}</small></button>)}
        <button className={selected==='walk'||(!transfer && !trips.length)?'option chosen':'option'} onClick={()=>setSelected('walk')}><Footprints size={18}/><strong>Walk only</strong><span>{walk>2000?'Long walk · check local crossings':(walk/1000).toFixed(1)+' km direct'}</span><small><Clock3 size={13}/> ~{Math.max(1,Math.ceil(walk/75))} min · ₱0</small></button>
      </div>
      {boardPicker}
      {transfer ? <ol className="steps"><li>Board {modes[transfer.inbound.route.mode]} · {transfer.inbound.route.alias} at {transfer.inbound.board[0]}.<p>{transfer.inbound.first>80 && <>About {Math.round(transfer.inbound.first)} m straight-line. Check the nearest gate or local tricycle access. </>}{transfer.inbound.board[1]}</p>{transfer.inbound.route.mode!=='rail' && <span className="driver">“Sa {transfer.inbound.exit[0].split(' / ')[0]} po. Pababa po doon.”</span>}{transfer.inbound.route.mode==='rail' && <><br/><span className="driver">Ask a guard inside the station: “{stationName(transfer.inbound.exit[0])} po?”</span></>}</li><li>Get off at {transfer.inbound.exit[0]}. {transfer.onward.first>30 && <>Walk to {transfer.onward.board[0]} (about {Math.round(transfer.onward.first)} m straight-line).</>}<p>{transfer.onward.route.id==='jennys-rtu'?jennyWalk:transfer.onward.route.id==='junction-loob'?junctionWalk:transfer.onward.route.id==='sample-tropical' && transfer.inbound.exit[0].startsWith('Cainta Junction')?felixWalk:transfer.inbound.exit[1]}</p></li><li>Take {modes[transfer.onward.route.mode]} · {transfer.onward.route.alias} to {transfer.onward.exit[0]}. <p>{transfer.onward.board[1]} {riderNotes(transfer.onward.route,transfer.onward.board,transfer.onward.exit)}</p> {transfer.onward.route.mode==='rail' && <><span className="driver">Ask a guard inside the station: “{stationName(transfer.onward.exit[0])} po?”</span><br/>{transfer.onward.route.id==='lrt-2-1' && transfer.onward.board[0]==='LRT-2 Marikina–Pasig' && rail.arrivals.length?'Next westbound train at Marikina–Pasig: '+new Date(rail.arrivals[0]*1000).toLocaleTimeString('en-PH',{timeZone:'Asia/Manila'}):'Live train arrival unavailable.'}</>}</li>{transfer.onward.route.id==='jennys-rtu' && <li>{transfer.onward.exit[1]}</li>}{transfer.onward.last>80 && <li>Continue to {search.to.name}.</li>}</ol> : selected==='walk'||!active ? <ol className="steps"><li><strong>Walk to {search.to.name}</strong><p>{search.to.description} Walk estimates use straight-line distance. Follow available sidewalks and crossings.</p></li><li><strong>Arrive at {search.to.name}</strong></li></ol> :
        <ol className="steps">
          <li><strong>{active.first>80?'Head to':'Board at'} {active.board[0]} · {active.route.alias}</strong><p>{active.first>80 && <>About {Math.round(active.first)} m straight-line. Check access from your gate. </>}{active.route.id==='jennys-rtu' && <>{jennyWalk} </>}{active.board[1]} {riderNotes(active.route,active.board,active.exit)}</p></li>
          <li><strong>Ride {modes[active.route.mode].toLowerCase()} to {active.exit[0]}</strong><p>{active.exit[1]!==active.board[1] && active.exit[1]}</p><span className="driver">{active.route.mode==='rail'?`Ask a guard inside the station: “${stationName(active.exit[0])} po?”`:`Say: “${active.exit[0]} po. Pababa po doon.”`}</span></li>
          {active.last>80 && <li><strong>Continue to {search.to.name}</strong><p>{search.to.description!==active.exit[1] && search.to.description} About {Math.round(active.last)} m straight-line.</p></li>}
          <li><strong>Arrive at {search.to.name}</strong></li>
        </ol>}
      <p className="hint">Times use approximate walk and ride speeds. Fares are estimates.</p>
    </section>:demo&&<p className="demo-note">Sample routes are for review. Confirm the path, stops and fare before riding.</p>}
    <aside className="community"><span className="section-icon"><Signpost size={21}/></span><div><strong>May alam kang ruta?</strong><p>Share a missing route, landmark, fare, or rail connection for the team to check.</p></div><Link href={suggestLink}>Suggest a route <ArrowRight size={16}/></Link></aside>
    <details className="corridor-notes"><summary>Antipolo and Taguig signboards</summary><p>From MRT Shaw, walk to Parklea and ask “Papasok po ba sa Antipolo Simbahan?” Riders report both the Simbahan and Tanay/Baras via Antipolo jeeps climb from Tikling toward Ynares. This guide covers the Tanay/Baras ride through Ynares. Confirm the cathedral stop separately.</p><p>Yellow-orange Metrolink buses can show the same Robinsons Antipolo and PITX terminals. At Tikling, C5 follows Ortigas Extension through Junction and Rosario toward Market! Market!, SM Aura and McKinley Hill. C6 turns toward SM Taytay and Tiangge, then Barkadahan, Arenda, Napindan, Lower Bicutan and DOST near East Service Road.</p><p>For PhilPlans or Makati, ask for the Ayala FX via C5. One rider reported ₱75. Confirm your own boarding point, fare and drop-off.</p><p>Commuter reports: <a href="https://www.reddit.com/r/HowToGetTherePH/comments/1x1u3bg/">C6 landmarks</a> · <a href="https://www.reddit.com/r/HowToGetTherePH/comments/1xugoor/">C5 signboards</a> · <a href="https://www.reddit.com/r/HowToGetTherePH/comments/1rout85/">Shaw boarding</a>.</p></details>
    <details className="corridor-notes"><summary>Taytay boarding and fare guide</summary><p>Highway via Tikling serves Ortigas Avenue Extension. For Antipolo Simbahan, ask to get off at Tiangge bukana, use the pedestrian crossing and look for the large TAYTAY TERMINAL sign. Confirm the Antipolo loading bay there.</p><p>Loob means Taytay Bayan. For Pasig Palengke, ask the minibus crew whether the trip passes Bayan. For Taytay Doctors, confirm a PAROLA / CAINTA jeep passes the hospital.</p><p>Sample pins and distances are approximate. Traditional jeep estimates use ₱14 for the first 4 km and ₱2 per additional km. A 20% student discount gives ₱11.20 before matrix rounding. Modern jeepneys and minibuses have separate rates. Check the posted fare matrix.</p></details>
    <footer>ParaPo <span>Built for everyday commutes in the Philippines.</span></footer>
  </main></>
}
