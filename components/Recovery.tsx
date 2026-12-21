'use client'
import dynamic from 'next/dynamic'
import {useEffect,useMemo,useRef,useState,type FormEvent} from 'react'
import {ArrowLeft,ArrowRight,BusFront,LocateFixed,MapPin,Navigation,X} from 'lucide-react'
import {demoPlaces,meters,modes,sampleNearby,type Place,type Point,type Route} from '../lib/planner'
import {nearbySigns,recoveryChoices,type RouteSearch} from '../lib/ride-options'
import {jennyWalk,junctionWalk,felixWalk} from '../lib/road-landmarks'
import {searchRoutes} from '../lib/search-routes'
import {PlaceField,resolvePlace} from './PlaceField'
import {useStartingPoint,type Fix} from './useStartingPoint'
import {useTheme} from './Theme'

const LiveMap=dynamic(()=>import('./LiveMap'),{ssr:false})
const noRoutes:Route[]=[]
const noLayers:string[]=[]
type Preview={search:RouteSearch;rides:ReturnType<typeof recoveryChoices>}

function transferCue({first,second}:Preview['rides'][number]){
  if(!second)return
  if(second.route.id==='jennys-rtu')return jennyWalk
  if(second.route.id==='junction-loob')return junctionWalk
  if(first.exit[0].startsWith('Cainta Junction') && second.route.id==='sample-tropical')return felixWalk
  if(first.route.id==='rtu-jennys')return second.board[1]
  const walk=second.first>25?' ('+Math.round(second.first)+' m straight-line)':''
  return 'Change at '+first.exit[0]+'. Look for '+second.route.alias+
    (second.board[0]===first.exit[0]?'':' at '+second.board[0])+walk+'.'
}

type Props={
  destination:string
  place?:Place
  current?:Route
  demo:boolean
  onClose:()=>void
  onApply:(search:RouteSearch,id:string)=>void
}

export default function Recovery({destination,place,current,demo,onClose,onApply}:Props){
  const dialog=useRef<HTMLDialogElement>(null)
  const heading=useRef<HTMLHeadingElement>(null)
  const {dark}=useTheme()
  const [stage,setStage]=useState<'choose'|'aboard'|'locate'|'preview'>('choose')
  const [to,setTo]=useState(destination)
  const [target,setTarget]=useState(place)
  const [from,setFrom]=useState('')
  const [start,setStart]=useState<Place>()
  const [fix,setFix]=useState<Fix>()
  const [showMap,setShowMap]=useState(false)
  const [skip,setSkip]=useState(false)
  const [pending,setPending]=useState(false)
  const [error,setError]=useState('')
  const [preview,setPreview]=useState<Preview>()
  const [choice,setChoice]=useState(0)
  const [directory,setDirectory]=useState<ReturnType<typeof nearbySigns>>()
  const [now,setNow]=useState(Date.now)
  const gps=useStartingPoint((point,reading)=>{
    setFix(reading)
    setFrom('Your location')
    setStart({name:'Your location',description:'Device location',point})
    setNow(Date.now())
  })
  const reading=fix??gps.candidate
  const age=reading?Math.max(0,Math.floor((now-reading.timestamp)/1000)):0
  const stale=!!reading && age>=30
  const nearby=useMemo(()=>reading?demoPlaces.map(p=>({p,d:meters(p.point,reading.point)}))
    .filter(({d})=>d<650).sort((a,b)=>a.d-b.d).slice(0,3):[],[reading])
  const ride=preview?.rides[choice]

  useEffect(()=>{
    const node=dialog.current!
    node.showModal()
    return ()=>node.close()
  },[])
  useEffect(()=>{
    if(!reading)return
    const timer=setInterval(()=>setNow(Date.now()),1000)
    return ()=>clearInterval(timer)
  },[reading])
  useEffect(()=>{
    dialog.current?.scrollTo(0,0)
    heading.current?.focus({preventScroll:true})
  },[stage,choice])

  function changeStart(name:string,p?:Place){
    gps.reset()
    setFix(undefined)
    setStart(p)
    setFrom(name)
    setDirectory(undefined)
    setError('')
  }
  function pin(point:Point){
    changeStart('Map pin',{name:'Map pin',description:'Selected on map',point})
  }
  function locate(){
    changeStart('')
    setShowMap(false)
    gps.locate()
  }
  function back(){
    setError('')
    setDirectory(undefined)
    if(stage==='preview')setStage('locate')
    else {
      gps.reset()
      setStage('choose')
    }
  }
  async function check(browse=false){
    if(pending || gps.busy)return
    setError('')
    setDirectory(undefined)
    if(reading && (Date.now()-reading.timestamp>=30000 || reading.accuracy>100)){
      setError('Check your location again or choose a landmark you can see.')
      return
    }
    if((!start && /^sucat[. ]*$/i.test(from.trim())) ||
       (!browse && !target && /^sucat[. ]*$/i.test(to.trim()))){
      setError('Which Sucat? Choose a specific landmark in Parañaque or Muntinlupa, or the Dr. Santos station.')
      return
    }
    setPending(true)
    try {
      const [a,b]=await Promise.all([
        from.trim()?resolvePlace(from,start,demo):undefined,
        !browse && to.trim()?resolvePlace(to,target,demo):undefined
      ])
      if(!a || (!browse && !b)){
        setError('Select a specific landmark or pin your starting point.')
        return
      }
      if(!b){
        setDirectory(nearbySigns(sampleNearby(a.point),a.point))
        return
      }
      if(meters(a.point,b.point)<30){
        setError('These pins are very close. Check the entrance or move your start pin.')
        return
      }
      const search={...await searchRoutes(a,b,demo),recovery:true,skip:skip?current?.id:undefined}
      setPreview({search,rides:recoveryChoices(search)})
      setChoice(0)
      setStage('preview')
    } catch {
      setError('Could not check this route. Try again. Your original trip is still here.')
    } finally {setPending(false)}
  }
  function submit(e:FormEvent){
    e.preventDefault()
    void check()
  }
  const titles={choose:'Naliligaw ako',aboard:'Nakasakay pa ako',locate:'Nasaan ka ngayon?',preview:ride?'Susunod na sakay':'Check the stop'}
  return <dialog ref={dialog} className="recovery" aria-labelledby="help-title"
    onCancel={e=>{e.preventDefault();onClose()}}>
    <div className="help-head">
      {stage!=='choose' && <button type="button" aria-label="Back" disabled={pending} onClick={back}><ArrowLeft/></button>}
      <h2 tabIndex={-1} id="help-title" ref={heading}>{titles[stage]}</h2>
      <button type="button" aria-label="Close help" onClick={onClose}><X/></button>
    </div>
    {stage==='choose' && <>
      {destination && <p className="help-dest"><MapPin size={18}/>{destination}</p>}
      <p>Alin ang nangyari?</p>
      <button className="help-option" onClick={()=>setStage('aboard')}><BusFront/>Nakasakay pa ako<ArrowRight/></button>
      <button className="help-option" onClick={()=>{setSkip(false);setStage('locate')}}><MapPin/>Hindi ko alam kung saan sasakay<ArrowRight/></button>
      <button className="help-option" onClick={()=>{setSkip(!!current);setStage('locate')}}><Navigation/>Wala akong masakyan<ArrowRight/></button>
    </>}
    {stage==='aboard' && <>
      <p>Check the karatula with the driver or conductor before getting off.</p>
      <blockquote>{destination?'“Dadaan po ba kayo sa '+destination+'?” ':''}“Saan po ang susunod na puwedeng babaan?”</blockquote>
      <p>Kung maling sakay, ask for a permitted stop. Check your location once you’re off the vehicle.</p>
      <button className="primary" onClick={()=>{setSkip(false);setStage('locate')}}>Nakababa na ako <ArrowRight/></button>
    </>}
    {stage==='locate' && <form onSubmit={submit}>
      <fieldset disabled={pending}>
        <div className="help-tools">
          <button type="button" disabled={gps.busy} onClick={locate}><LocateFixed/>Use my location</button>
          <button type="button" aria-pressed={showMap} onClick={()=>setShowMap(!showMap)}><MapPin/>{showMap?'Hide map':'Pin on map'}</button>
        </div>
        {gps.message && <p role="status">{gps.message} {gps.busy && <button type="button" onClick={gps.reset}>Cancel</button>}</p>}
        {reading && <p>{age}s ago. {stale?'Refresh your location or pick a landmark.':reading.accuracy>100?'Too broad. Choose a landmark or pin your location.':'Confirm your side of the road. GPS can cover both sides.'}</p>}
        {showMap && <div className="help-map">
          <p>Tap your side of the road to set the pin.</p>
          <LiveMap dark={dark} routes={noRoutes} layers={noLayers} currentOrigin={false}
            position={reading?.point??start?.point} accuracy={reading?.accuracy} onPin={pin}/>
        </div>}
        <PlaceField label="Anong nakikita mo?" value={from} demo={demo} onChange={changeStart} placeholder="Landmark or street"/>
        {nearby.length>0 && !stale && <div className="help-near">
          {nearby.map(({p,d})=><button type="button" key={p.name} onClick={()=>changeStart(p.name,p)}>{p.name}<small>{Math.round(d)} m from GPS pin</small></button>)}
        </div>}
        <PlaceField label="Saan ang punta mo?" value={to} demo={demo} placeholder="Destination" onChange={(name,p)=>{setTo(name);setTarget(p);setError('')}}/>
        {current && <label className="help-skip"><input type="checkbox" checked={skip} onChange={e=>setSkip(e.target.checked)}/>Skip {current.alias} for this search</label>}
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={gps.busy}>{pending?'Checking…':'Check next ride'}<ArrowRight/></button>
        <button type="button" disabled={gps.busy} onClick={()=>check(true)}>Anong dumadaan dito?</button>
        {directory && <div className="help-near" role="status">
          <p>{directory.length?'Community stops within 500 m straight-line. Confirm the loading side.':'No nearby stops in the community guide. Try a different landmark.'}</p>
          {directory.map(({route,stop,toward})=><p key={route.id}><strong>{modes[route.mode]} · {route.alias}</strong><br/>{stop[0]} → {toward}</p>)}
        </div>}
      </fieldset>
    </form>}
    {stage==='preview' && preview && <>
      <p className="help-dest">{preview.search.from.name} → {preview.search.to.name}</p>
      {ride ? <>
        <div className="help-ride">
          <small>{modes[ride.first.route.mode]}{ride.second && ' → '+modes[ride.second.route.mode]} · {ride.minutes} min estimate{preview.search.community?' · Community route':''}</small>
          <strong>{ride.first.route.alias}</strong>
          <b>{ride.first.board[0]}</b>
          <p>{ride.first.first>25 && Math.round(ride.first.first)+' m straight-line. '}{ride.first.board[1]}</p>
          <blockquote>{ride.first.route.mode==='rail'?'“Ito po ba ang platform papuntang ':'“Dadaan po ba kayo sa '}{ride.first.exit[0]}?”</blockquote>
          {ride.second && <p>{transferCue(ride)}</p>}
        </div>
        <p>Confirm the loading side and pedestrian access. {skip && current && 'Skipping '+current.alias+'.'}</p>
        <button className="primary" onClick={()=>onApply(preview.search,ride.id)}>Use this route <ArrowRight/></button>
        {preview.rides.length>1 && <button onClick={()=>setChoice((choice+1)%preview.rides.length)}>Other option · {choice+1} / {preview.rides.length}</button>}
      </>:<>
        <p>Hindi pa namin nakumpirma ang sakayan dito. Your original trip is unchanged.</p>
        <blockquote>“Saan po ang sakayan papuntang {preview.search.to.name}?”</blockquote>
        <button className="primary" onClick={back}>Check another landmark</button>
      </>}
    </>}
  </dialog>
}
