import {Map, NavigationControl, LngLatBounds} from 'maplibre-gl'

import {baseStyle, installCommuterStyle} from './commuter-style'
import {rideColor as inkColor} from '../lib/ride-color'

export function mount(element, onPin, onFailure, onReady) {
  const map = new Map({
    container: element, center: [121.1,14.592], zoom: 11, scrollZoom: true,
    doubleClickZoom: true, touchZoomRotate: true,
    style: baseStyle
  })
  map.addControl(new NavigationControl(), 'bottom-right')
  map.on('click', e => onPin([e.lngLat.lng,e.lngLat.lat]))
  map.getCanvas().addEventListener('webglcontextlost',onFailure)
  let latest, previousRoutes, previousOrigin, previousDestination, previousInk='', frame, ready = false
  let fittedBounds
  function fitTrip(){
    if(fittedBounds) map.fitBounds(fittedBounds,{padding:{top:46,bottom:46,left:48,right:48},maxZoom:15,duration:0})
  }
  // Respect a rider's manual pan or zoom when the surrounding sheet changes.
  map.on('movestart',e=>{if(e.originalEvent)fittedBounds=undefined})
  const collection=features=>({type:'FeatureCollection',features})
  function partial(points,fraction){
    if(fraction>=1)return points
    if(fraction<=0)return [points[0],points[0]]
    const lengths=points.slice(1).map((p,i)=>Math.hypot((p[0]-points[i][0])*Math.cos(p[1]*Math.PI/180),p[1]-points[i][1]))
    const target=lengths.reduce((a,b)=>a+b,0)*fraction
    let passed=0
    for(let i=0;i<lengths.length;i++){
      if(passed+lengths[i]>=target){
        const t=(target-passed)/(lengths[i]||1)
        return [...points.slice(0,i+1),[points[i][0]+(points[i+1][0]-points[i][0])*t,points[i][1]+(points[i+1][1]-points[i][1])*t]]
      }
      passed+=lengths[i]
    }
    return points
  }
  function paintInk(routes,progress){
    const features=routes.map((route,i)=>({type:'Feature',properties:{color:inkColor(route.mode),approximate:route.geometrySource==='approximate'},geometry:{type:'LineString',coordinates:partial(route.points,Math.max(0,Math.min(1,progress*routes.length-i)))}}))
    map.getSource('ink').setData(collection(features))
  }
  function draw() {
    if (!ready || !latest) return
    const {origin,destination,routes}=latest
    style.update(routes)
    const features=[],bounds=new LngLatBounds(),primary=routes.filter(r=>!r.context && r.points.length>1)
    function add(type,coordinates,color,radius=4,width=5){
      features.push({type:'Feature',properties:{color,radius,width},geometry:{type,coordinates}})
      for(const xy of type==='Point'?[coordinates]:coordinates) bounds.extend(xy)
    }
    for(const r of routes){
      const color=inkColor(r.mode)
      add('LineString',r.points,r.context?'#75808a':'#c4ceca',4,r.context?2:7)
      for(const stop of r.stops) add('Point',stop[2],color)
    }
    if(latest.position) add('Point',latest.position,'#1478ed',8)
    if(origin) add('Point',origin,'#256847',9)
    if(destination) add('Point',destination,'#bc562d',9)
    for(const train of latest.vehicles || []) features.push({type:'Feature',properties:{color:'#8a36b8',radius:7},geometry:{type:'Point',coordinates:train.point}})
    map.getSource('trip').setData(collection(features))
    const signature=JSON.stringify(primary.map(r=>[r.id,r.points]))
    if(frame)cancelAnimationFrame(frame)
    if(signature!==previousInk && primary.length && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      const start=performance.now(),duration=Math.min(2600,Math.max(800,primary.length*1050))
      paintInk(primary,0)
      const drawFrame=now=>{
        const elapsed=Math.min(1,(now-start)/duration)
        paintInk(primary,elapsed*elapsed*(3-2*elapsed))
        if(elapsed<1)frame=requestAnimationFrame(drawFrame)
      }
      frame=requestAnimationFrame(drawFrame)
    }else paintInk(primary,1)
    previousInk=signature
    if(bounds.isEmpty())fittedBounds=undefined
    else if(latest.position || routes!==previousRoutes || origin!==previousOrigin || destination!==previousDestination){
      fittedBounds=bounds
      map.resize()
      fitTrip()
    }
    previousRoutes=routes; previousOrigin=origin; previousDestination=destination
  }
  map.on('error', event => { if (!ready && !event.sourceId && !map.getStyle()?.layers?.length) onFailure() })
  let style
  function syncTheme(){style.theme(document.documentElement.dataset.theme==='dark')}
  const themeObserver=new MutationObserver(syncTheme)
  map.on('load',()=>{
    style=installCommuterStyle(map)
    syncTheme()
    themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
    const labels = map.getStyle().layers.find(layer => layer.type === 'symbol')?.id
    map.addLayer({
      id:'parapo-buildings', type:'fill-extrusion', source:'openmaptiles',
      'source-layer':'building', minzoom:15, layout:{visibility:'none'},
      paint:{'fill-extrusion-color':'#c9d3df','fill-extrusion-opacity':0.75,
        'fill-extrusion-height':['coalesce',['get','render_height'],5],
        'fill-extrusion-base':['coalesce',['get','render_min_height'],0]}
    }, labels)
    const toggle = document.createElement('button')
    toggle.type = 'button'
    toggle.textContent = '3D'
    toggle.setAttribute('aria-label','Show 3D buildings')
    toggle.setAttribute('aria-pressed','false')
    toggle.title = 'Toggle 3D buildings'
    const controls = document.createElement('div')
    controls.className = 'maplibregl-ctrl maplibregl-ctrl-group'
    controls.append(toggle)
    toggle.onclick = () => {
      const enabled = toggle.getAttribute('aria-pressed') !== 'true'
      toggle.setAttribute('aria-pressed',String(enabled))
      map.setLayoutProperty('parapo-buildings','visibility',enabled?'visible':'none')
      map.easeTo({pitch:enabled?45:0,zoom:enabled?Math.max(map.getZoom(),16):map.getZoom()})
    }
    map.addControl({onAdd:()=>controls,onRemove:()=>controls.remove()},'bottom-right')
    map.addSource('trip',{type:'geojson',data:{type:'FeatureCollection',features:[]}})
    map.addLayer({id:'rides',type:'line',source:'trip',filter:['==',['geometry-type'],'LineString'],paint:{'line-color':['get','color'],'line-width':['get','width']}})
    map.addSource('ink',{type:'geojson',data:{type:'FeatureCollection',features:[]}})
    map.addLayer({id:'selected-rides',type:'line',source:'ink',filter:['!=',['get','approximate'],true],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','color'],'line-width':5}})
    map.addLayer({id:'approximate-rides',type:'line',source:'ink',filter:['==',['get','approximate'],true],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','color'],'line-width':5,'line-dasharray':[1,1.4]}})
    map.addLayer({id:'stops',type:'circle',source:'trip',filter:['==',['geometry-type'],'Point'],paint:{'circle-color':['get','color'],'circle-radius':['get','radius'],'circle-stroke-width':2,'circle-stroke-color':'white'}})
    map.resize()
    map.once('idle',()=>{
      if(map.queryRenderedFeatures().some(f=>f.source==='openmaptiles'))onReady()
      else onFailure()
    })
    ready=true
    draw()
  })
  const resize=new ResizeObserver(()=>{map.resize();fitTrip()})
  resize.observe(element)
  return {update(props){latest=props;draw()},remove(){if(frame)cancelAnimationFrame(frame);themeObserver.disconnect();resize.disconnect();map.getCanvas().removeEventListener('webglcontextlost',onFailure);map.remove()}}
}



