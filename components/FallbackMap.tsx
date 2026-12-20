'use client'
import { useEffect,useRef } from 'react'
import L from 'leaflet'
import type { Point, Route } from '../lib/planner'

import {rideColor} from '../lib/ride-color'
import {leafletBase} from './leaflet-base'
const latLng = ([lng,lat]:Point):L.LatLngTuple => [lat,lng]

export default function CommuteMap({position,origin,destination,routes,onPin}:{position?:Point;origin?:Point;destination?:Point;routes:Route[];onPin:(point:Point)=>void}) {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map>()
  const background=useRef<ReturnType<typeof leafletBase>>()
  const overlay = useRef<L.FeatureGroup>()
  const pin = useRef(onPin)
  const lastRide=useRef('')
  useEffect(()=>{pin.current=onPin},[onPin])

  useEffect(()=>{
    if(!container.current) return
    const instance = L.map(container.current,{scrollWheelZoom:true,touchZoom:true,doubleClickZoom:true,zoomControl:false}).setView([14.592,121.1],12)
    L.control.zoom({position:'bottomright'}).addTo(instance)
    background.current=leafletBase(instance,document.documentElement.dataset.theme==='dark',false)
    const observer=new MutationObserver(()=>background.current?.theme(document.documentElement.dataset.theme==='dark'))
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
    overlay.current = L.featureGroup().addTo(instance)
    instance.on('click',({latlng}:L.LeafletMouseEvent)=>pin.current([latlng.lng,latlng.lat]))
    map.current=instance
    const resize=new ResizeObserver(()=>instance.invalidateSize())
    resize.observe(container.current)
    return ()=>{observer.disconnect();resize.disconnect();instance.remove();map.current=undefined;overlay.current=undefined}
  },[])

  useEffect(()=>{background.current?.update(routes)},[routes])
  useEffect(()=>{
    if(!map.current || !overlay.current) return
    const group=overlay.current
    group.clearLayers()
    const signature=JSON.stringify(routes.filter(route=>!route.context).map(route=>[route.id,route.points]))
    const motion=signature!==lastRide.current&&!matchMedia('(prefers-reduced-motion: reduce)').matches
    let delay=0
    routes.forEach(route=>{
      const color=rideColor(route.mode)
      if(!route.context) L.polyline(route.points.map(latLng),{color:'#c4ceca',weight:7,interactive:false}).addTo(group)
      const label=document.createElement('span')
      label.textContent=route.name
      const stroke=L.polyline(route.points.map(latLng),{color:route.context?'#75808a':color,weight:route.context?2:5,lineCap:'round',dashArray:route.geometrySource==='approximate'?'5 7':undefined}).bindTooltip(label).addTo(group).getElement() as SVGPathElement|undefined
      if(!route.context&&stroke&&motion&&route.geometrySource!=='approximate'){
        const length=stroke.getTotalLength(),duration=Math.max(500,Math.min(1500,length*2))
        stroke.animate([{strokeDasharray:length+' '+length,strokeDashoffset:length},{strokeDasharray:length+' '+length,strokeDashoffset:0}],{duration,delay,easing:'ease-in-out',fill:'both'})
        delay+=duration+120
      }
      route.stops.forEach(([name,,point])=>{
        const label=document.createElement('span')
        label.textContent=name
        L.circleMarker(latLng(point),{radius:5,color:'#fff',weight:2,fillColor:color,fillOpacity:1}).bindTooltip(label).addTo(group)
      })
    })
    lastRide.current=signature
    if(origin) L.circleMarker(latLng(origin),{radius:9,weight:3,color:'white',fillColor:'#226448',fillOpacity:1}).bindTooltip('Starting point').addTo(group)
    if(destination) L.circleMarker(latLng(destination),{radius:9,weight:3,color:'white',fillColor:'#ba552b',fillOpacity:1}).bindTooltip('Destination').addTo(group)
    if(position)L.circleMarker(latLng(position),{radius:8,color:'white',fillColor:'#1478ed',fillOpacity:1}).bindTooltip('Your location').addTo(group)
    if(group.getLayers().length) map.current.fitBounds(group.getBounds(),{padding:[32,32],maxZoom:15,animate:false})
  },[position,origin,destination,routes])

  return <div ref={container} className="commute-map" aria-label="Commute route map"/>
}

