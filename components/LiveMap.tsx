'use client'
import {useEffect,useRef} from 'react'
import {leafletBase} from './leaflet-base'
import L from 'leaflet'
import {westTerminals} from '../lib/east-routes'
import {railRoutes} from '../lib/rail'
import type {Point,Route} from '../lib/planner'

import {rideColor} from '../lib/ride-color'
import {demoRoutes,modes} from '../lib/planner'
export const layerNames=['MRT-3','LRT-1','LRT-2','Terminals','Landmarks'] as const
const colors=['#aa6513','#20733a','#6554ac']
const terminals:[string,Point][]=[
  ['Palmera 1 FX · approximate',[121.14242,14.57777]],
  ...westTerminals.map(([name,,point]):[string,Point]=>[name,point]),
  ['RRCG Taytay',[121.13885,14.55211]],
  ['G-Liner Taytay · confirm bay',[121.14189,14.54889]]
]
const latLng=([lng,lat]:Point):L.LatLngTuple=>[lat,lng]
type Props={onPin:(p:Point)=>void;currentOrigin:boolean;routes:Route[];origin?:Point;destination?:Point;position?:Point;layers:string[];dark:boolean;accuracy?:number}
export default function LiveMap({onPin,currentOrigin,routes,origin,destination,position,layers,dark,accuracy}:Props){
  const host=useRef<HTMLDivElement>(null)
  const map=useRef<L.Map>()
  const background=useRef<ReturnType<typeof leafletBase>>()
  const firstFix=useRef(false)
  const fitRoute=useRef<()=>void>(()=>{})
  const handlePin=useRef(onPin)
  useEffect(()=>{handlePin.current=onPin},[onPin])
  useEffect(()=>{
    if(!host.current)return
    const view=L.map(host.current,{zoomControl:false,zoomAnimation:false,maxZoom:19}).setView([14.592,121.1],11)
    view.on('click',({latlng})=>handlePin.current([latlng.lng,latlng.lat]))
    if(!matchMedia('(pointer: coarse)').matches)L.control.zoom({position:'bottomleft'}).addTo(view)
    view.attributionControl.setPrefix(false)
    const resize=new ResizeObserver(()=>{
      view.invalidateSize({pan:true,animate:false})
      if(!firstFix.current)fitRoute.current()
    })
    resize.observe(host.current)
    map.current=view
    background.current=leafletBase(view,dark,true)
    return ()=>{resize.disconnect();view.remove();map.current=undefined}
  },[])
  useEffect(()=>{background.current?.theme(dark)},[dark])
  useEffect(()=>{background.current?.update(routes)},[routes])
  useEffect(()=>{
    const view=map.current!
    const group=L.featureGroup().addTo(view)
    const motion=!host.current?.closest('.still-map') && !matchMedia('(prefers-reduced-motion: reduce)').matches
    let delay=0
    for(const route of routes){
      const path=route.points.map(latLng)
      L.polyline(path,{color:route.context?'#79858a':'#c4ceca',weight:route.context?2:7,opacity:route.context?.7:1,interactive:false}).addTo(group)
      if(!route.context){
        const stroke=L.polyline(path,{color:rideColor(route.mode),weight:5,lineCap:'round',lineJoin:'round',dashArray:route.geometrySource==='approximate'?'5 7':undefined,interactive:false}).addTo(group).getElement() as SVGPathElement|undefined
        if(stroke && motion && route.geometrySource!=='approximate'){
          const length=stroke.getTotalLength()
          const duration=Math.max(500,Math.min(1500,length*2))
          stroke.animate([{strokeDasharray:length+' '+length,strokeDashoffset:length},{strokeDasharray:length+' '+length,strokeDashoffset:0}],{duration,delay,easing:'ease-in-out',fill:'both'})
          delay+=duration+120
        }
      }
    }
    for(const route of routes)if(!route.context)for(const [name,,point] of route.stops){
      const title=document.createElement('span')
      title.textContent=name+' · '+route.alias
      L.circleMarker(latLng(point),{radius:5,color:rideColor(route.mode),weight:2,fillColor:'white',fillOpacity:1,bubblingMouseEvents:false}).bindTooltip(title).addTo(group)
    }
    const legs=routes.filter(r=>!r.context && r.points.length)
    if(origin && destination && legs.length){
      let previous=origin
      for(const leg of legs){
        L.polyline([latLng(previous),latLng(leg.points[0])],{color:'#537284',dashArray:'2 7',weight:3}).addTo(group)
        previous=leg.points[leg.points.length-1]
      }
      L.polyline([latLng(previous),latLng(destination)],{color:'#537284',dashArray:'2 7',weight:3}).addTo(group)
    }
    if(origin)L.circleMarker(latLng(origin),{radius:8,color:'#fff',weight:3,fillColor:currentOrigin?'#226deb':'#256847',fillOpacity:1}).bindTooltip(currentOrigin?'Your location':'Start').addTo(group)
    if(destination)L.marker(latLng(destination),{title:'Babaan · Destination',icon:L.divIcon({className:'trip-flag',html:'',iconSize:[24,24],iconAnchor:[12,27]})}).bindTooltip('Babaan · Destination').addTo(group)
    fitRoute.current=()=>{
      if(!group.getLayers().length || view.getSize().y<170)return
      const wide=matchMedia('(min-width:761px) and (min-height:541px)').matches
      const left=wide?Math.min(420,view.getSize().x*.43)+48:30
      view.fitBounds(group.getBounds(),{paddingTopLeft:[left,90],paddingBottomRight:[30,54],maxZoom:16,animate:false})
    }
    fitRoute.current()
    return ()=>{fitRoute.current=()=>{};group.remove()}
  },[routes,origin,destination,currentOrigin])
  useEffect(()=>{
    const view=map.current!,group=L.featureGroup().addTo(view)
    layerNames.slice(0,3).forEach((line,index)=>{
      if(!layers.includes(line))return
      const route=railRoutes.find(r=>r.name.startsWith(line))
      if(!route)return
      L.polyline(route.points.map(latLng),{color:colors[index],weight:4,opacity:.8}).addTo(group).bringToBack()
      for(const [name,,point] of route.stops)L.circleMarker(latLng(point),{radius:4,color:colors[index],fillColor:'white',fillOpacity:1}).bindTooltip(name).addTo(group)
    })
    if(layers.includes('Landmarks')){
      // Merge co-located services but never advertise boarding at the last stop.
      const places=new Map<string,{point:Point;name:string;rides:Set<string>}>()
      for(const route of demoRoutes)if(route.mode!=='rail')for(const [name,,point] of route.stops.slice(0,-1)){
        const key=point.join(',')
        const place=places.get(key)??{point,name,rides:new Set<string>()}
        place.rides.add(modes[route.mode]+' · '+route.alias)
        places.set(key,place)
      }
      places.forEach(({name,point,rides})=>{
        const info=document.createElement('div')
        const title=document.createElement('strong')
        title.textContent=name
        info.append(title)
        for(const line of [...rides,'Community guide · confirm the loading side.']){
          info.append(document.createElement('br'),line)
        }
        L.circleMarker(latLng(point),{radius:7,color:'#fff',weight:2,fillColor:'#236746',fillOpacity:1,bubblingMouseEvents:false})
          .bindPopup(info,{maxHeight:180}).bindTooltip(name).addTo(group)
      })
    }
    if(layers.includes('Terminals'))for(const [name,point] of terminals)L.circleMarker(latLng(point),{radius:7,color:'#70451d',fillColor:'#ffca75',fillOpacity:1}).bindTooltip(name,{permanent:true,direction:'auto'}).addTo(group)
    if(!destination&&!origin&&group.getLayers().length)view.fitBounds(group.getBounds(),{padding:[36,36],maxZoom:14})
    return ()=>{group.remove()}
  },[layers,origin,destination])
  useEffect(()=>{
    if(!position){firstFix.current=false;return}
    const view=map.current!,group=L.featureGroup().addTo(view)
    if(destination){
      // Dotted gaps indicate a bearing to the mapped ride or final landmark.
      const legs=routes.filter(r=>!r.context && r.points.length>1)
      const rider=view.project(latLng(position),16)
      let closest:L.Point|undefined
      let distance=Infinity
      for(const leg of legs)for(let i=1;i<leg.points.length;i++){
        const a=view.project(latLng(leg.points[i-1]),16),b=view.project(latLng(leg.points[i]),16)
        const hit=L.LineUtil.closestPointOnSegment(rider,a,b)
        if(hit.distanceTo(rider)<distance){closest=hit;distance=hit.distanceTo(rider)}
      }
      const connector=(a:L.LatLngExpression,b:L.LatLngExpression)=>L.polyline([a,b],{color:'#395e83',weight:3,dashArray:'2 7',interactive:false}).addTo(group).bringToBack()
      connector(latLng(position),closest?view.unproject(closest,16):latLng(destination))

    }
    if(accuracy)L.circle(latLng(position),{radius:accuracy,color:"#247dd2",weight:1,fillOpacity:.08,interactive:false}).addTo(group)
    L.circleMarker(latLng(position),{radius:13,stroke:false,fillColor:'#2977dc',fillOpacity:.23}).addTo(group)
    L.circleMarker(latLng(position),{radius:8,color:'white',weight:3,fillColor:'#155fd4',fillOpacity:1}).bindTooltip('Nandito ka').addTo(group)
    if(!firstFix.current){
      view.setView(latLng(position),accuracy && accuracy>500?13:16,{animate:false})
      firstFix.current=true
    }else if(!view.getBounds().pad(-0.15).contains(latLng(position))){view.panTo(latLng(position),{animate:false})}
    return ()=>{group.remove()}
  },[position,destination,routes,accuracy])
  return <div ref={host} className="commute-map live-canvas" aria-label="Live commute map"/>
}
