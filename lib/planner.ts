import {traceRoute} from './corridor-traces'
import {eastRoutes,westTerminals} from './east-routes'
import {neighborhoods,otherServices,rtuLink,withRoadStops} from './road-landmarks'
import sample from './demo.json'
import {railRoutes} from './rail'

export type Point = [number, number]
export type Stop = [string, string, Point]
export type Mode = 'minibus' | 'jeep' | 'tricycle' | 'bus' | 'rail' | 'uv'
export type Route = {trace?:boolean;estimatedAccess?:boolean;context?:boolean;geometrySource?:'road'|'approximate';id:string;name:string;alias:string;mode:Mode;fare_estimate:number|null;points:Point[];stops:Stop[]}
export type Place = {name:string;description:string;point:Point}
const sampleRoutes=(sample as Route[]).filter(route=>route.id!=='lrt2-west' && route.id!=='bgc-tikling' && route.id!=='sierra-cubao')
export const demoRoutes = [...sampleRoutes,...eastRoutes,rtuLink,...otherServices].map(withRoadStops).flatMap(r=>
  r.id==='taytay-pasig-palengke' || r.id==='pasig-junction'?[r,{...r,id:r.id+'-mini',mode:'minibus' as const}]:
  r.id==='sample-crossing'?[r,{...r,id:'crossing-minibus',mode:'minibus' as const}]:[r]
).concat(railRoutes).map(traceRoute)
export const demoPlaces: Place[] = [...new Map([...demoRoutes].reverse().flatMap(r => r.stops.map(([name, description, point]) => [name, {name,description,point}] as const))).values()]
demoPlaces.push(...neighborhoods,...westTerminals.filter(s=>!demoPlaces.some(p=>p.name===s[0])).map(([name,description,point])=>({name,description,point})))
demoPlaces.push({name:'Robinsons Cybergate Complex, Pioneer, Mandaluyong',description:'Complex near MRT-3 Boni. Confirm your tower and entrance.',point:[121.04851,14.57064]}, {name:'Robinsons Cyberscape Gamma',description:'Walk from the Onyx area.',point:[121.0608,14.5897]}, {name:'Estancia',description:'Capitol Commons',point:[121.063,14.575]})
export const modes = {minibus:'Minibus',jeep:'Jeepney',tricycle:'Tricycle',bus:'Bus',rail:'Train',uv:'UV Express / FX'}
export const categories = {missing_route:'Missing route',landmark:'Boarding or drop-off landmark',fare:'Fare update',rail_connection:'Connection to LRT/MRT'}

export function meters(a: Point,b: Point) {
  const rad = Math.PI / 180
  const h = Math.sin((a[1]-b[1])*rad/2)**2 + Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin((a[0]-b[0])*rad/2)**2
  return 12742000 * Math.asin(Math.sqrt(Math.min(1,h)))
}

function along(path:Point[], point:Point) {
  let index=-1,part=0,projected:Point=point
  let distance = 0
  let nearest = Infinity
  let position = 0
  const scale = Math.cos(point[1] * Math.PI / 180)
  for(let i=1;i<path.length;i++) {
    const [x,y] = path[i-1]
    const [nextX,nextY] = path[i]
    const dx = (nextX-x)*scale
    const dy = nextY-y
    const squared = dx*dx+dy*dy
    const fraction = squared ? Math.max(0,Math.min(1,(((point[0]-x)*scale)*dx+(point[1]-y)*dy)/squared)) : 0
    const gap = meters(point,[x+(nextX-x)*fraction,y+dy*fraction])
    const segment = meters(path[i-1],path[i])
    if(gap<nearest) {
      index=i-1;part=fraction;projected=[x+(nextX-x)*fraction,y+dy*fraction]
      nearest = gap
      position = distance + segment*fraction
    }
    distance += segment
  }
  return {nearest,position,index,fraction:part,projected}
}

// Match an area on an explicitly mapped stretch, never an arbitrary line
// between terminals. Synthetic references exist only for the current query.
const localServices=new Set(['sample-tropical','sample-crossing','crossing-minibus','parklea-binangonan','tikling-binangonan','demo-1','demo-2','tropical-tiangge','sierra-junction'])
const corridors=[
  {road:'C. Raymundo Avenue',names:['C. Raymundo / Tramo','Stella Maris','TriCity Medical']},
  {road:'Felix Avenue',names:['Cainta Junction','Felix Avenue / Cainta','Felix Avenue / Vista','Karangalan','Tropical']},
  {road:'Bonifacio Avenue',names:['Puregold Cainta','Parola, Cainta']},
  {road:'Ortigas Avenue',names:['Lifehomes',"Jenny",'C. Raymundo','Rosario','I.P.I.','The Medical City','Meralco /']},
  {road:'Meralco Avenue',names:['Meralco /','Onyx','Capitol Commons']},
  {road:'Angono Diversion Road',names:['SM Center Angono','Muzon']},
  {road:'Manila East Road',names:['Muzon','Puregold Taytay','Taytay Tiangge','Bagong Palengke','SM City Taytay','Manila East Medical Center','Tikling']},
  {road:'Ortigas Avenue Extension',names:['Tikling','WalterMart Taytay','Panasonic Taytay','Sierra Valley','Valley Golf','STI Ortigas','Brookside','Cainta Junction','Robinsons Cainta','SM City East Ortigas','Countryside','De Castro','Lifehomes']}
]
function roadAccess(route:Route,origin:Point,destination:Point):Route{
  if((!route.trace && !localServices.has(route.id)) || route.estimatedAccess)return route
  const inserts:{index:number;stop:Stop}[]=[]
  for(const point of [origin,destination]){
    const snap=along(route.points,point)
    if(snap.nearest>160 || snap.index<0 || route.stops.some(s=>meters(point,s[2])<snap.nearest+140))continue
    let index=snap.index,fraction=snap.fraction
    if(route.trace){
      const positions=route.stops.map(s=>along(route.points,s[2]).position)
      index=positions.findIndex(pos=>pos>snap.position)-1
      if(index<0)continue
      fraction=(snap.position-positions[index])/(positions[index+1]-positions[index])
    }
    const a=route.stops[index],b=route.stops[index+1]
    if(!a || !b || meters(a[2],b[2])>2000)continue
    const corridor=corridors.find(c=>{
      const i=c.names.findIndex(n=>a[0].startsWith(n)),j=c.names.findIndex(n=>b[0].startsWith(n))
      return i>=0 && j>=0 && Math.abs(i-j)===1
    })
    if(!corridor)continue
    const label=(s:Stop)=>s[0].startsWith('Felix Avenue /')?s[0].split(' / ')[1]:s[0].split(' / ')[0]
    const from=label(a),toward=label(b)
    inserts.push({index:index+fraction,stop:[
      corridor.road+' near '+(fraction<.5?from:toward),
      'Estimated road section between '+from+' and '+toward+'. Travel toward '+toward+'. Confirm a permitted stop locally. The dot is not a loading bay.',
      snap.projected
    ]})
  }
  if(!inserts.length)return route
  const stops=route.stops.slice()
  for(const entry of inserts.sort((a,b)=>b.index-a.index))stops.splice(Math.floor(entry.index)+1,0,entry.stop)
  return {...route,estimatedAccess:true,stops,points:route.trace?route.points:stops.map(s=>s[2])}
}
function isLoobTransfer(routes:Route[],origin:Point,destination:Point){
  const loob=otherServices.find(r=>r.id==='junction-loob')!
  if(!loob.stops.slice(1).some(s=>meters(destination,s[2])<300))return false
  return routes.some(r=>{
    if(r.id!=='tropical-tiangge')return false
    const here=along(r.points,origin)
    const junction=r.stops.find(s=>s[0].startsWith('Cainta Junction'))!
    return here.nearest<350 && here.position<along(r.points,junction[2]).position
  })
}
export function findTrips(routes:Route[], origin:Point, destination:Point,boardAt?:Stop,namedOnly=false) {
  const span=meters(origin,destination)
  const viaJunction=isLoobTransfer(routes,origin,destination)
  const candidates = routes.flatMap(service => {
    const route=namedOnly?service:roadAccess(service,origin,destination)
    if(route.mode!=='rail' && along(route.points,origin).nearest>1200) return []
    const exactStation = route.mode==='rail' && route.stops.find(stop=>meters(origin,stop[2])<=80)
    let best: {route:Route;board:Stop;exit:Stop;first:number;last:number;ride:number;minutes:number} | undefined
    for(const [i,board] of route.stops.entries()) {
      if(boardAt && board!==boardAt)continue
      const first = meters(origin,board[2])
      if(viaJunction && route.id.startsWith('pasig-junction'))continue
      // Don't send someone across neighborhoods to reach Felix when they can change at Junction.
      if(first>600 && ['sample-tropical','demo-1'].includes(route.id) &&
        routes.some(r=>r.id==='pasig-junction' && r.stops.some(s=>s[1].includes('toward Junction') && meters(origin,s[2])<350)))continue
      if((route.id==='angono-megamall' && first>350) || (route.id==='junction-loob' && first>600) || first>1200 || (exactStation && board!==exactStation)) continue
      for(const exit of route.stops.slice(i+1)) {
        const last = meters(destination,exit[2])
        if(viaJunction && (last>400 || first>600))continue
        if(last>1200 || first+last>=span || (best && first+last>=best.first+best.last)) continue
        const ride = Math.max(0,along(route.points,exit[2]).position-along(route.points,board[2]).position)
        if(ride<1)continue
        best = {route,board,exit,first,last,ride,minutes:Math.max(1,Math.ceil((first+last)/75+ride/(route.mode==='rail'?520:route.mode==='tricycle'?240:300)+5))}
      }
    }
    return best ? [best] : []
  }).sort((a,b)=>a.minutes-b.minutes+(a.first-b.first)/65+(a.last-b.last)/40)

  // Both Cubao services share the same corridor from Lifehomes onward.
  // Prefer the closer queue when both can reach the same exit.
  const cubao = candidates.filter(({route}) =>
    route.id === 'lifehomes-cubao' || route.id === 'sm-east-cubao')
  return candidates.filter(trip => {
    // A short walk to a stop on the wrong side of the origin can hide a much closer ride.
    if(trip.route.mode!=='rail' && candidates.some(other=>other.first<=trip.first+50 && other.last<=trip.last+50 &&
      other.first+other.last+450<trip.first+trip.last && other.minutes<=trip.minutes+5))return false
    // Favor the dedicated Tropical service for the mall instead of longer through trips.
    if(trip.exit[0]==='Tropical / Sta. Lucia' && trip.route.id==='demo-1' &&
      candidates.some(other=>other.route.id==='sample-tropical' && other.first<=trip.first+80))return false
    if(trip.route.id==='angono-megamall' && trip.last>350 && candidates.some(other=>other.last<100))return false
    if (!cubao.includes(trip)) return true
    return !cubao.some(other =>
      other.exit[0] === trip.exit[0] &&
      (other.first < trip.first ||
        (other.first === trip.first && other.route.id === 'lifehomes-cubao' && other !== trip)))
  })
}

export function sampleNearby(origin:Point) {
  return demoRoutes.filter(route=>along(route.points,origin).nearest<=1200)
}

export function pointFromText(value:string): Point | undefined {
  if(!/^\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*$/.test(value)) return
  const [lat,lng] = value.split(',').map(Number)
  if(Math.abs(lat)<=90 && Math.abs(lng)<=180) return [lng,lat]
}


export function connections(routes:Route[], origin:Point, destination:Point,namedOnly=false) {
  const viaJunction=isLoobTransfer(routes,origin,destination)
  const direct = findTrips(routes,origin,destination,undefined,namedOnly)
  const options = []
  const span=meters(origin,destination)
  const departures=routes.filter(route=>route.stops.some(s=>meters(origin,s[2])<=1200))
  const arrivals=routes.filter(route=>route.stops.some(s=>meters(destination,s[2])<=1200))
  for (const first of departures) {
    for (const stop of first.stops.slice(1)) {
      const inbound = findTrips([first],origin,stop[2],undefined,namedOnly)[0]
      if (!inbound || inbound.exit !== stop || inbound.ride < 500) continue
      // Never ride past the destination and then transfer back to it.
      const stops=inbound.route.stops
      const previous=stops.slice(stops.indexOf(inbound.board),stops.indexOf(stop))
      if(previous.some(s=>meters(s[2],destination)<=150))continue
      for (const onward of findTrips(arrivals,stop[2],destination,undefined,namedOnly)) {
        if(first.id==='rtu-stella' && onward.board[0]!==stop[0])continue
        if(viaJunction && onward.last>400)continue
        if(onward.route.id==='junction-loob' && !stop[0].startsWith('Cainta Junction'))continue
        if(first.id==='angono-megamall' && direct.some(t=>t.first<150 && t.last<150))continue
        if(first.id==='sample-tropical' && onward.route.id==='demo-1' && stop[0]!=='Tropical / Sta. Lucia')continue
        if (onward.route.id === first.id || onward.first > 400 || onward.ride < 500) continue
        if(onward.route.id==='tikling-binangonan' && direct.length &&
          (stop[0]!=='Tikling' || first.id!=='parklea-simbahan'))continue
        if(onward.route.mode==='rail' && direct.some(d=>d.first<100 && d.last<100 && d.exit[0]===stop[0]))continue
        // Skip large backtracks like Taytay to Sta. Lucia via Manila when
        // a direct ride is faster and needs no extra walking.
        const minutes = inbound.minutes + onward.minutes
        const walk = inbound.first + inbound.last + onward.first + onward.last
        if(walk>=span || inbound.ride+onward.ride>span*2.6+1500)continue
        if(direct.some(t=>t.first<=inbound.first+100 && t.last<=onward.last+100 && t.minutes<=minutes &&
          (onward.route.mode!=='rail' && onward.route.id!=='tikling-binangonan' && !(first.id==='sample-tropical' && onward.route.id==='demo-1'))))continue
        if (direct.some(trip => trip.minutes < minutes &&
          trip.first + trip.last <= walk &&
          inbound.ride + onward.ride > 1.55 * trip.ride + 1000)) continue
        options.push({inbound,onward,minutes})
      }
    }
  }
  // Prefer the short-turn service for a change at its terminus when times tie.
  const through=(leg:ReturnType<typeof findTrips>[number])=>Number(leg.route.stops.at(-1)!==leg.exit)
  // A roadside transfer with no terminal costs extra waiting and wayfinding time.
  function score(t:{inbound:ReturnType<typeof findTrips>[number];onward:ReturnType<typeof findTrips>[number];minutes:number}){
    const roadside=through(t.inbound) && t.onward.route.mode!=='rail' && t.onward.route.stops[0]!==t.onward.board
    // Long gaps between landmarks understate travel time on untraced roads.
    const sparse=t.onward.route.mode!=='rail' && !t.onward.route.trace && t.onward.ride>5000
    return t.minutes+t.onward.last/40+(sparse?8:0)+t.inbound.first/65+(roadside?9:0)+(through(t.inbound)?4:0)
  }
  return options.sort((a,b)=>score(a)-score(b)).filter((v,i,list)=>list.findIndex(x=>x.inbound.route.id===v.inbound.route.id && x.onward.route.id===v.onward.route.id)===i)
}
export function corridorDistance(route:Route,origin:Point,destination:Point) {
  const start=along(route.points,origin),end=along(route.points,destination)
  return start.nearest<=500 && end.nearest<=500 && end.position>start.position+300
    ? end.nearest : Infinity
}
