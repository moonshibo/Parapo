'use client'
import {useEffect,useRef} from 'react'
import {themedTiles} from './themed-tiles'
import L from 'leaflet'
import {westTerminals} from '../lib/east-routes'
import {railRoutes} from '../lib/rail'
import type {Point,Route} from '../lib/planner'

export const layerNames=['MRT-3','LRT-1','LRT-2','Terminals'] as const
const colors=['#aa6513','#20733a','#6554ac']
const rideColor=(mode:Route['mode'])=>mode==='rail'?'#6554ac':mode==='bus'?'#a9622a':mode==='uv'?'#87622c':'#256b55'
const terminals:[string,Point][]=[
  ['Palmera 1 FX · approximate',[121.132,14.576]],
  ...westTerminals.map(([name,,point]):[string,Point]=>[name,point]),
  ['RRCG Taytay',[121.13885,14.55211]],
  ['G-Liner Taytay · confirm bay',[121.14189,14.54889]]
]
const latLng=([lng,lat]:Point):L.LatLngTuple=>[lat,lng]
type Props={routes:Route[];origin?:Point;destination?:Point;position?:Point;layers:string[];dark:boolean;accuracy?:number}
export default function LiveMap({routes,origin,destination,position,layers,dark,accuracy}:Props){
  const host=useRef<HTMLDivElement>(null)
  const map=useRef<L.Map>()
  const firstFix=useRef(false)
  useEffect(()=>{
    if(!host.current)return
    const view=L.map(host.current,{zoomControl:false}).setView([14.592,121.1],11)
    L.control.zoom({position:'bottomright'}).addTo(view)
    const resize=new ResizeObserver(()=>view.invalidateSize())
    resize.observe(host.current)
    map.current=view
    return ()=>{resize.disconnect();view.remove();map.current=undefined}
  },[])
  useEffect(()=>{const base=themedTiles(dark).addTo(map.current!);return ()=>{base.remove()}},[dark])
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
    const legs=routes.filter(r=>!r.context && r.points.length)
    if(origin && destination && legs.length){
      let previous=origin
      for(const leg of legs){
        L.polyline([latLng(previous),latLng(leg.points[0])],{color:'#537284',dashArray:'2 7',weight:3}).addTo(group)
        previous=leg.points[leg.points.length-1]
      }
      L.polyline([latLng(previous),latLng(destination)],{color:'#537284',dashArray:'2 7',weight:3}).addTo(group)
    }
    if(origin)L.circleMarker(latLng(origin),{radius:5,color:'#fff',fillColor:'#256847',fillOpacity:1}).addTo(group)
    if(destination)L.marker(latLng(destination),{title:'Babaan · Destination',icon:L.divIcon({className:'trip-flag',html:'⚑',iconSize:[30,32],iconAnchor:[7,31]})}).bindTooltip('Babaan · Destination').addTo(group)
    if(group.getLayers().length)view.fitBounds(group.getBounds(),{padding:[36,36],maxZoom:15,animate:false})
    return ()=>{group.remove()}
  },[routes,origin,destination])
  useEffect(()=>{
    const view=map.current!,group=L.featureGroup().addTo(view)
    layerNames.slice(0,3).forEach((line,index)=>{
      if(!layers.includes(line))return
      const route=railRoutes.find(r=>r.name.startsWith(line))
      if(!route)return
      L.polyline(route.points.map(latLng),{color:colors[index],weight:4,opacity:.8}).addTo(group).bringToBack()
      for(const [name,,point] of route.stops)L.circleMarker(latLng(point),{radius:4,color:colors[index],fillColor:'white',fillOpacity:1}).bindTooltip(name).addTo(group)
    })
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
