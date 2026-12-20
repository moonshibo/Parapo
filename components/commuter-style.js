import {mapLandmarks} from '../lib/map-landmarks'

export const baseStyle='https://tiles.openfreemap.org/styles/positron'

// Tiny, high-resolution line drawings. No extra sprite server or requests per place.
const badges={
  school:['#6562ab','M2 9L12 4L22 9L12 14Z M6 12V16Q12 21 18 16V12 M21 10V16'],
  shop:['#b66c14','M5 9H19L20 19H4Z M9 10V7A3 3 0 0 1 15 7V10'],
  health:['#bd4654','M10 5H14V10H19V14H14V19H10V14H5V10H10Z'],
  transit:['#287093','M5 6Q12 3 19 6V17H5Z M5 12H19 M8 15H9 M15 15H16 M7 18V19 M17 18V19'],
  train:['#4768a9','M6 5H18V16H6Z M6 11H18 M9 16L6 20 M15 16L18 20 M9 14H10 M14 14H15'],
  food:['#b66331','M6 5V10Q9 14 12 10V5 M9 5V19 M18 19V5Q14 7 15 13H18'],
  place:['#26735e','M12 20Q1 9 8 5Q12 2 16 5Q23 9 12 20Z M14 10A2 2 0 1 0 10 10A2 2 0 1 0 14 10']
}
function registerBadges(map){
  const canvas=document.createElement('canvas')
  canvas.height=canvas.width=36
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  // Invisible symbols reserve collision space under the foreground ride and stop dots.
  map.addImage('pp-clearance',ctx.createImageData(28,28),{pixelRatio:2})
  ctx.scale(1.5,1.5)
  ctx.lineJoin=ctx.lineCap='round'
  for(const [name,[color,path]] of Object.entries(badges)){
    ctx.clearRect(0,0,24,24)
    ctx.fillStyle=color
    ctx.strokeStyle='#fff'
    ctx.lineWidth=1.5
    ctx.beginPath()
    ctx.arc(12,12,11,0,2*Math.PI)
    ctx.fill()
    ctx.stroke()
    ctx.lineWidth=2
    ctx.stroke(new Path2D(path))
    map.addImage('pp-'+name,ctx.getImageData(0,0,36,36),{pixelRatio:2})
  }
}

const services=[
  [15,'food',['restaurant','fast_food','cafe','bakery']],
  [14,'place',['fuel','bank','police','town_hall','place_of_worship','post_office','park']],
  [14,'shop',['convenience','department_store','shop']],
  [14,'health',['pharmacy','clinic']],
  [13,'school',['school','college','university']],
  [13,'shop',['mall','supermarket','marketplace']],
  [12,'health',['hospital']],
  [12,'transit',['bus','bus_station','bus_stop','ferry_terminal']],
  [12,'train',['railway','railway_station','station','subway','halt']]
]

export function labelLayers(font){
  const layout={
    'text-field':['get','name'],'text-font':font,'text-size':12,'text-max-width':10,
    'text-anchor':'top','text-offset':[0,0.8],'text-padding':4,'icon-padding':2,
    'symbol-sort-key':['to-number',['get','rank'],100]
  }
  const layers=services.map(([minzoom,kind,classes])=>({
    id:'pp-'+classes[0],type:'symbol',source:'openmaptiles','source-layer':'poi',minzoom,
    filter:['all',['has','name'],['!=',['get','name'],''],['any',...['class','subclass'].map(key=>['in',['get',key],['literal',classes]])]],
    layout:{...layout,'icon-image':'pp-'+kind,'icon-size':0.85}
  }))
  // Later layers get collision priority. Keep selected stops clear of the route markers.
  for(const minzoom of [13,12,11,10,8]){
    const active=minzoom===8
    layers.push({
      id:'pp-landmarks-'+minzoom,type:'symbol',source:'commuter-places',minzoom,
      filter:['==',['get','zoom'],minzoom],
      layout:{...layout,'text-size':active?14:13,'text-padding':6,
        ...(active?{'text-variable-anchor':['left','right','top','bottom','top-left','bottom-right','top-right','bottom-left'],'text-radial-offset':1.5}:
          {'icon-image':['concat','pp-',['get','kind']]})}
    })
  }
  for(const placement of ['point','line']){
    layers.push({
      id:'pp-clearance-'+placement,type:'symbol',source:'commuter-places',
      filter:placement==='point'?['==',['get','zoom'],8]:['==',['geometry-type'],'LineString'],
      layout:{'symbol-placement':placement,'symbol-spacing':15,'icon-image':'pp-clearance',
        'icon-allow-overlap':true,'icon-padding':0}
    })
  }
  return layers
}

const major=['motorway','trunk','primary','secondary']
function roads(dark){
  return ['match',['get','class'],major,dark?'#b39758':'#ffe399',
    'tertiary',dark?'#687989':'#fff1cb',dark?'#435970':'#ffffff']
}
function baseColor(layer,dark){
  const src=layer['source-layer']
  if(layer.type==='symbol'){
    if(layer.id==='pp-landmarks-8')return dark?'#89ffda':'#075039'
    if(layer.source==='commuter-places')return dark?'#e0f6ef':'#244c43'
    return dark?'#d8e3ec':src==='place'?'#534f47':'#51575c'
  }
  if(layer.type==='background')return dark?'#18293b':'#efeeea'
  if(src==='transportation' && layer.type==='line'){
    if(/case|casing|outline/i.test(layer.id))return dark?'#213349':'#fffaf0'
    if(!/rail|path|dash/i.test(layer.id))return roads(dark)
  }
  if(src==='water' || src==='waterway')return dark?'#215775':'#9ad6ed'
  if(src==='park'||src==='landcover')return dark?'#204d46':'#cbe8bf'
  if(src==='building')return dark?'#304356':'#e0ded9'
  if(src==='landuse' && layer.type==='fill')return ['match',['get','class'],['park','grass','forest','cemetery','recreation_ground'],dark?'#254f43':'#cde9c4',dark?'#203244':'#ebeae6']
  return dark?(layer.type==='line'?'#52677c':'#233649'):undefined
}

export function installCommuterStyle(map){
  const base=map.getStyle().layers
  const font=base.map(l=>l.layout?.['text-font']).find(f=>Array.isArray(f)&&f.length&&f.every(x=>typeof x==='string') && /regular/i.test(f[0])) || ['Noto Sans Regular']
  registerBadges(map)
  map.addSource('commuter-places',{type:'geojson',data:{type:'FeatureCollection',features:[]}})
  for(const l of base)if(l['source-layer']==='poi')map.setLayoutProperty(l.id,'visibility','none')
  const labels=labelLayers(font)
  for(const layer of labels)map.addLayer(layer)
  const paint=[]
  for(const l of [...base,...labels]){
    const key={background:'background-color',fill:'fill-color',line:'line-color',symbol:'text-color'}[l.type]
    if(!key)continue
    paint.push([l.id,key,baseColor(l,false)??map.getPaintProperty(l.id,key)??null,baseColor(l,true)])
    if(l.type==='fill' && l['source-layer']==='building'){
      paint.push([l.id,'fill-outline-color','#e2e0db','#2b4053'])
    }
    if(l.type==='symbol'){
      paint.push([l.id,'text-halo-color','#ffffff','#152738'])
      if(l.id.startsWith('pp-'))map.setPaintProperty(l.id,'text-halo-width',l.source==='commuter-places'?2:1.5)
    }
  }
  let previous
  return {
    theme(dark){
      for(const [id,key,day,night] of paint)map.setPaintProperty(id,key,dark?night:day)
    },
    update(routes){
      if(routes===previous)return
      previous=routes
      const features=mapLandmarks(routes).map(({point,...properties})=>({
        type:'Feature',geometry:{type:'Point',coordinates:point},properties
      }))
      for(const r of routes)if(!r.context && r.points.length>1){
        features.push({type:'Feature',geometry:{type:'LineString',coordinates:r.points},properties:{}})
      }
      map.getSource('commuter-places').setData({type:'FeatureCollection',features})
    }
  }
}
