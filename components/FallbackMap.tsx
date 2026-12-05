'use client'
import { useEffect,useRef } from 'react'
import L from 'leaflet'
import type { Point, Route } from '../lib/planner'

const colors = ['#3265cf','#138474','#93652b']
const latLng = ([lng,lat]:Point):L.LatLngTuple => [lat,lng]

export default function CommuteMap({position,origin,destination,routes,onPin}:{position?:Point;origin?:Point;destination?:Point;routes:Route[];onPin:(point:Point)=>void}) {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map>()
  const overlay = useRef<L.FeatureGroup>()
  const pin = useRef(onPin)
  useEffect(()=>{pin.current=onPin},[onPin])

  useEffect(()=>{
    if(!container.current) return
    const instance = L.map(container.current,{scrollWheelZoom:true,touchZoom:true,doubleClickZoom:true,zoomControl:false}).setView([14.592,121.1],12)
    L.control.zoom({position:'bottomright'}).addTo(instance)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(instance)
    overlay.current = L.featureGroup().addTo(instance)
    instance.on('click',({latlng}:L.LeafletMouseEvent)=>pin.current([latlng.lng,latlng.lat]))
    map.current=instance
    const resize=new ResizeObserver(()=>instance.invalidateSize())
    resize.observe(container.current)
    return ()=>{resize.disconnect();instance.remove();map.current=undefined;overlay.current=undefined}
  },[])

  useEffect(()=>{
    if(!map.current || !overlay.current) return
    const group=overlay.current
    group.clearLayers()
    routes.forEach((route,i)=>{
      const color=colors[i%colors.length]
      if(!route.context) L.polyline(route.points.map(latLng),{color:'#fff',weight:9}).addTo(group)
      const label=document.createElement('span')
      label.textContent=route.name
      L.polyline(route.points.map(latLng),{color:route.context?'#75808a':color,weight:route.context?2:5}).bindTooltip(label).addTo(group)
      route.stops.forEach(([, , point])=>L.circleMarker(latLng(point),{radius:4,color:'#fff',weight:2,fillColor:color,fillOpacity:1}).addTo(group))
    })
    if(origin) L.circleMarker(latLng(origin),{radius:9,weight:3,color:'white',fillColor:'#226448',fillOpacity:1}).bindTooltip('Starting point').addTo(group)
    if(destination) L.circleMarker(latLng(destination),{radius:9,weight:3,color:'white',fillColor:'#ba552b',fillOpacity:1}).bindTooltip('Destination').addTo(group)
    if(position)L.circleMarker(latLng(position),{radius:8,color:'white',fillColor:'#1478ed',fillOpacity:1}).bindTooltip('Your location').addTo(group)
    if(group.getLayers().length) map.current.fitBounds(group.getBounds(),{padding:[32,32],maxZoom:15,animate:false})
  },[position,origin,destination,routes])

  return <div ref={container} className="commute-map" aria-label="Commute route map"/>
}

