import {Map, NavigationControl, LngLatBounds} from 'maplibre-gl'

export function mount(element, onPin, onFailure) {
  const map = new Map({
    container: element, center: [121.1,14.592], zoom: 11, scrollZoom: true,
    doubleClickZoom: true, touchZoomRotate: true,
    style: 'https://tiles.openfreemap.org/styles/positron'
  })
  map.addControl(new NavigationControl(), 'bottom-right')
  map.on('click', e => onPin([e.lngLat.lng,e.lngLat.lat]))
  map.getCanvas().addEventListener('webglcontextlost',onFailure)
  let latest, previousRoutes, previousOrigin, previousDestination, ready = false
  function draw() {
    if (!ready || !latest) return
    const {origin,destination,routes}=latest
    const features=[],bounds=new LngLatBounds()
    function add(type,coordinates,color,radius=4,width=5){
      features.push({type:'Feature',properties:{color,radius,width},geometry:{type,coordinates}})
      for(const xy of type==='Point'?[coordinates]:coordinates) bounds.extend(xy)
    }
    for(const r of routes){
      const color=r.mode==='bus'?'#087e77':'#3265cf'
      add('LineString',r.points,r.context?'#75808a':color,4,r.context?2:5)
      for(const stop of r.stops) add('Point',stop[2],color)
    }
    if(latest.position) add('Point',latest.position,'#1478ed',8)
    if(origin) add('Point',origin,'#256847',9)
    if(destination) add('Point',destination,'#bc562d',9)
    for(const train of latest.vehicles || []) features.push({type:'Feature',properties:{color:'#8a36b8',radius:7},geometry:{type:'Point',coordinates:train.point}})
    map.getSource('trip').setData({type:'FeatureCollection',features})
    if(!bounds.isEmpty() && (latest.position || routes!==previousRoutes || origin!==previousOrigin || destination!==previousDestination)) map.fitBounds(bounds,{padding:36,maxZoom:15,duration:0})
    previousRoutes=routes; previousOrigin=origin; previousDestination=destination
  }
  map.on('error', event => { if (!ready && !event.sourceId && !map.getStyle()?.layers?.length) onFailure() })
  map.on('load',()=>{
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
    map.addLayer({id:'stops',type:'circle',source:'trip',filter:['==',['geometry-type'],'Point'],paint:{'circle-color':['get','color'],'circle-radius':['get','radius'],'circle-stroke-width':2,'circle-stroke-color':'white'}})
    ready=true
    draw()
  })
  const resize=new ResizeObserver(()=>map.resize())
  resize.observe(element)
  return {update(props){latest=props;draw()},remove(){resize.disconnect();map.getCanvas().removeEventListener('webglcontextlost',onFailure);map.remove()}}
}



