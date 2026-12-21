import {useEffect,useState} from 'react'
import {MapPin} from 'lucide-react'
import {landmarkAliases} from '../lib/road-landmarks'
import {stationLandmarkMatch} from '../lib/mrt-landmarks'
import {railPlaces} from '../lib/rail'
import {demoPlaces,pointFromText,type Place} from '../lib/planner'
import {supabase} from '../lib/supabase'

const placeKey=(name:string)=>{
  const cleaned=name.toLowerCase().trim().replace(/[’']/g,'').replace(/\s+/g,' ')
  const key=(Object.hasOwn(landmarkAliases,cleaned)?landmarkAliases[cleaned]:cleaned).toLowerCase().replace(/[’']/g,'').replace(/[–-]/g,' ').replace(/\s+/g,' ')
  if(/^(?:sta\.?|santa) lucia(?: east)?(?: grand)?(?: mall)?$/.test(key))return 'tropical / sta. lucia'
  return key
}

export function PlaceField({label,value,placeholder,demo,onChange}:{label:string;value:string;placeholder:string;demo:boolean;onChange:(value:string,place?:Place)=>void}) {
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

export async function resolvePlace(value:string,place:Place|undefined,demoMode:boolean) {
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
