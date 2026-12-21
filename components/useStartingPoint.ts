import {useCallback, useEffect, useRef, useState} from 'react'
import type {Point} from '../lib/planner'

export type Fix = {point:Point; accuracy:number; timestamp:number}

export function locationError(code:number) {
  if (code === 1) return 'Allow location in site settings or pin your start.'
  if (code === 3) return 'Location timed out. Try again or pin your start.'
  return 'Location unavailable. Check device settings or pin your start.'
}

// Keep planning a one-time action. A moving rider must not move the trip origin.
export function useStartingPoint(onStart:(point:Point,fix:Fix)=>void) {
  const [busy,setBusy] = useState(false)
  const [candidate,setCandidate] = useState<Fix>()
  const [message,setMessage] = useState('')
  const cancel = useRef<()=>void>(()=>{})
  const reset = useCallback(()=>{
    cancel.current()
    setCandidate(undefined)
    setBusy(false)
    setMessage('')
  },[])
  useEffect(()=>()=>cancel.current(),[])

  function accept(fix:Fix) {
    reset()
    onStart(fix.point,fix)
    setMessage('Your location · ±'+Math.ceil(fix.accuracy)+' m')
  }

  function locate() {
    reset()
    if (!navigator.geolocation || !window.isSecureContext) {
      setMessage(locationError(2))
      return
    }
    let active = true
    let watch:number|undefined
    let best:Fix|undefined
    const timer = window.setTimeout(()=>finish(3),20000)
    cancel.current = ()=>{
      active=false
      window.clearTimeout(timer)
      if(watch!==undefined)navigator.geolocation.clearWatch(watch)
    }
    function finish(code:number) {
      if(!active)return
      cancel.current()
      setBusy(false)
      if(!best || code===1) {
        setCandidate(undefined)
        setMessage(locationError(code))
      } else {
        setMessage('Approximate location · ±'+Math.ceil(best.accuracy)+' m')
      }
    }
    setBusy(true)
    setMessage('Finding your location…')
    try {
      watch=navigator.geolocation.watchPosition(({coords,timestamp})=>{
        const {latitude,longitude,accuracy}=coords
        if(!active || !Number.isFinite(timestamp) || timestamp>Date.now()+1000 || Date.now()-timestamp>30000 ||
          ![latitude,longitude,accuracy].every(Number.isFinite) || accuracy<0 ||
          Math.abs(longitude)>180 || Math.abs(latitude)>90 ||
          (best && accuracy>=best.accuracy))return
        best={point:[longitude,latitude],accuracy,timestamp}
        if(accuracy<=100)accept(best)
        else {
          setCandidate(best)
          setMessage('Improving location · ±'+Math.ceil(accuracy)+' m')
        }
      },error=>finish(error.code),{enableHighAccuracy:true,maximumAge:0,timeout:20000})
      if(!active)navigator.geolocation.clearWatch(watch)
    } catch {finish(2)}
  }
  return {busy,candidate,message,reset,locate,confirm:()=>candidate && accept(candidate)}
}
