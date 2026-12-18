'use client'
import { useEffect, useRef, useState } from 'react'
import FallbackMap from './FallbackMap'
import type {Point, Route} from '../lib/planner'

type Props = {position?:Point;vehicles?: {id:string;point:Point;observed:number}[]; origin?: Point; destination?: Point; routes: Route[]; onPin: (point: Point) => void}
type MapView = {update(props: Props): void; remove(): void}

export default function CommuteMap(props: Props) {
  const container = useRef<HTMLDivElement>(null)
  const view = useRef<MapView>()
  const latest = useRef(props)
  const [ready,setReady]=useState(false)
  const [fallback, setFallback] = useState(false)
  useEffect(() => {
    latest.current = props
  }, [props])
  useEffect(() => {
    view.current?.update(latest.current)
  }, [props.position,props.origin, props.destination, props.routes, props.vehicles])
  useEffect(() => {
    if (fallback) return
    let disposed = false

    const timeout=window.setTimeout(()=>setFallback(true),12000)
    import('./map-renderer').then(module => {
      if (disposed || !container.current) return
      const map: MapView = module.mount(container.current, (p: Point) => latest.current.onPin(p), () => {if(!disposed)setFallback(true)}, () => {
        window.clearTimeout(timeout)
        if(!disposed)setReady(true)
      })
      view.current = map
      map.update(latest.current)
    }).catch(() => { if (!disposed) setFallback(true) })
    return () => { disposed = true; window.clearTimeout(timeout); view.current?.remove(); view.current = undefined }
  }, [fallback])
  return <div className="desktop-canvas">
    {!fallback && <div ref={container} style={{visibility:ready?'visible':'hidden'}} className="commute-map" aria-label="Commute route map"/>}
    {(!ready || fallback) && <FallbackMap {...props}/>}
  </div>
}
