import L from 'leaflet'
import {mapLandmarks} from '../lib/map-landmarks'
import type {Route} from '../lib/planner'
import {themedTiles} from './themed-tiles'

// On devices without WebGL the street tiles have their own POIs. Add only the
// commuter references, reserving space between labels and keeping taps clear.
function raster(view:L.Map,dark:boolean,routes:Route[]){
  const tiles=themedTiles(dark).addTo(view)
  const labels=L.layerGroup().addTo(view)
  const ctx=document.createElement('canvas').getContext('2d')!
  ctx.font='600 12px system-ui'
  function place(){
    labels.clearLayers()
    const {x:w,y:h}=view.getSize()
    const used:{x:number,y:number,width:number}[]=[]
    for(const p of mapLandmarks(routes)){
      const z=view.getZoom()-1
      if(p.zoom>z || (z>13 && p.rank>3))continue
      const latlng=L.latLng(p.point[1],p.point[0])
      const {x,y}=view.latLngToContainerPoint(latlng)
      const width=Math.ceil(ctx.measureText(p.name).width)+12
      if(x<width/2 || x>w-width/2 || y<35 || y>h-10)continue
      if(used.some(a=>Math.abs(a.x-x)<(width+a.width)/2+12 && Math.abs(a.y-y)<46))continue
      used.push({x,y,width})
      const el=document.createElement('span')
      el.textContent=p.name
      Object.assign(el.style,{font:ctx.font,whiteSpace:'nowrap',color:dark?'#e0f6ef':'#16493c',
        background:dark?'#192f42ed':'#fffffff0',padding:'2px 5px',borderRadius:'4px'})
      const icon=L.divIcon({className:'commuter-label',html:el,iconSize:[width,20],iconAnchor:[width/2,33]})
      L.marker(latlng,{icon,interactive:false,keyboard:false,zIndexOffset:-1000}).addTo(labels)
    }
  }
  view.on('moveend resize',place)
  place()
  return {
    update(next:Route[]){routes=next;place()},
    remove(){view.off('moveend resize',place);labels.remove();tiles.remove()}
  }
}

const credit='<a href="https://openfreemap.org/">OpenFreeMap</a> &copy; <a href="https://openmaptiles.org/">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

// Leaflet owns the camera, gestures and trip overlays. Only swap out the
// background once the vector source has actually drawn roads or land.
export function leafletBase(view:L.Map,dark:boolean,vector:boolean){
  let routes:Route[]=[]
  let fallback:ReturnType<typeof raster>|undefined=raster(view,dark,routes)
  let style:ReturnType<typeof import('./commuter-style').installCommuterStyle>|undefined
  let disposed=false
  let release=()=>{}
  function revert(){
    release()
    if(!disposed && !fallback)fallback=raster(view,dark,routes)
  }
  async function upgrade(){
    const [{Map:GLMap},{baseStyle,installCommuterStyle}]=await Promise.all([import('maplibre-gl'),import('./commuter-style')])
    if(disposed)return
    const host=L.DomUtil.create('div','vector-streets',view.getPane('tilePane'))
    Object.assign(host.style,{position:'absolute',inset:'0',pointerEvents:'none',visibility:'hidden'})
    host.setAttribute('aria-hidden','true')
    release=()=>host.remove()
    const center=view.getCenter()
    const gl=new GLMap({container:host,style:baseStyle,center:[center.lng,center.lat],zoom:view.getZoom()-1,
      interactive:false,attributionControl:false,trackResize:false,renderWorldCopies:true})
    gl.getCanvas().removeAttribute('tabindex')
    function sync(){
      const {lng,lat}=view.getCenter()
      // MapLibre's 512px world at zoom zero is twice Leaflet's 256px world.
      L.DomUtil.setPosition(host,view.containerPointToLayerPoint([0,0]))
      gl.jumpTo({center:[lng,lat],zoom:view.getZoom()-1})
    }
    function resize(){
      const {x,y}=view.getSize()
      host.style.width=x+'px'
      host.style.height=y+'px'
      gl.resize()
      sync()
    }
    view.on('move',sync).on('resize',resize)
    resize()
    const timeout=window.setTimeout(revert,12000)
    gl.getCanvas().addEventListener('webglcontextlost',revert)
    release=()=>{
      release=()=>{}
      window.clearTimeout(timeout)
      view.off('move',sync).off('resize',resize)
      if(!fallback)view.attributionControl.removeAttribution(credit)
      style=undefined
      gl.getCanvas().removeEventListener('webglcontextlost',revert)
      gl.remove()
      host.remove()
    }
    gl.once('load',()=>{
      try{
        style=installCommuterStyle(gl)
        style.theme(dark)
        style.update(routes)
      }catch{revert();return}
      gl.once('idle',()=>{
        if(!gl.queryRenderedFeatures().some(f=>f.source==='openmaptiles'))return revert()
        window.clearTimeout(timeout)
        fallback?.remove()
        fallback=undefined
        view.attributionControl.addAttribution(credit)
        host.style.visibility='visible'
      })
    })
  }
  if(vector && window.WebGL2RenderingContext && !matchMedia('(prefers-reduced-data: reduce)').matches)void upgrade().catch(revert)
  function remove(){
    disposed=true
    view.off('unload',remove)
    release()
    fallback?.remove()
    fallback=undefined
  }
  view.on('unload',remove)
  return {
    update(next:Route[]){routes=next;style?.update(next);fallback?.update(next)},
    theme(next:boolean){
      if(next===dark)return
      dark=next
      style?.theme(dark)
      if(fallback){fallback.remove();fallback=raster(view,dark,routes)}
    },
    remove
  }
}
