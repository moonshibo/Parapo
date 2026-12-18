import {eastRoutes,ortigasWestboundStops,westTerminals} from './east-routes'
import sample from './demo.json'
import {railRoutes} from './rail'

export type Point = [number, number]
export type Stop = [string, string, Point]
export type Mode = 'jeep' | 'tricycle' | 'bus' | 'rail' | 'uv'
export type Route = {context?:boolean;geometrySource?:'road'|'approximate';id:string;name:string;alias:string;mode:Mode;fare_estimate:number|null;points:Point[];stops:Stop[]}
export type Place = {name:string;description:string;point:Point}
const sampleRoutes=(sample as Route[]).filter(route=>route.id!=='lrt2-west' && route.id!=='bgc-tikling').map(route=>{
  if(!['sample-crossing','sample-quiapo'].includes(route.id))return route
  const junctionIndex=route.stops.findIndex(stop=>stop[0]==='Cainta Junction / Big R')
  const stops=[...route.stops.slice(0,junctionIndex+1),...ortigasWestboundStops,...route.stops.slice(junctionIndex+1)]
  const nextPoint=route.points.findIndex(point=>point[0]===121.098 && point[1]===14.588)
  const points=nextPoint<0?route.points:[...route.points.slice(0,nextPoint),...ortigasWestboundStops.map(stop=>stop[2]),...route.points.slice(nextPoint)]
  return {...route,stops,points}
})
export const demoRoutes = [...sampleRoutes,...eastRoutes,...railRoutes]
export const demoPlaces: Place[] = [...new Map([...demoRoutes].reverse().flatMap(r => r.stops.map(([name, description, point]) => [name, {name,description,point}] as const))).values()]
demoPlaces.push(...westTerminals.filter(s=>!demoPlaces.some(p=>p.name===s[0])).map(([name,description,point])=>({name,description,point})))
demoPlaces.push({name:'Robinsons Cybergate Complex, Pioneer, Mandaluyong',description:'Complex near MRT-3 Boni. Confirm your tower and entrance.',point:[121.04851,14.57064]}, {name:'Robinsons Cyberscape Gamma',description:'Walk from the Onyx area.',point:[121.0608,14.5897]}, {name:'Estancia',description:'Capitol Commons',point:[121.063,14.575]})
export const modes = {jeep:'Jeepney',tricycle:'Tricycle',bus:'Bus',rail:'Train',uv:'UV Express / FX'}
export const categories = {missing_route:'Missing route',landmark:'Boarding or drop-off landmark',fare:'Fare update',rail_connection:'Connection to LRT/MRT'}

export function meters(a: Point,b: Point) {
  const rad = Math.PI / 180
  const h = Math.sin((a[1]-b[1])*rad/2)**2 + Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin((a[0]-b[0])*rad/2)**2
  return 12742000 * Math.asin(Math.sqrt(Math.min(1,h)))
}

function along(path:Point[], point:Point) {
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
      nearest = gap
      position = distance + segment*fraction
    }
    distance += segment
  }
  return {nearest,position}
}
export function findTrips(routes:Route[], origin:Point, destination:Point) {
  const candidates = routes.flatMap(route => {
    if(route.mode!=='rail' && along(route.points,origin).nearest>1200) return []
    const exactStation = route.mode==='rail' && route.stops.find(stop=>meters(origin,stop[2])<=80)
    let best: {route:Route;board:Stop;exit:Stop;first:number;last:number;ride:number;minutes:number} | undefined
    for(const [i,board] of route.stops.entries()) {
      const first = meters(origin,board[2])
      if(first>1200 || (exactStation && board!==exactStation)) continue
      for(const exit of route.stops.slice(i+1)) {
        const last = meters(destination,exit[2])
        if(last>1200 || (best && first+last>=best.first+best.last)) continue
        const ride = Math.max(0,along(route.points,exit[2]).position-along(route.points,board[2]).position)
        best = {route,board,exit,first,last,ride,minutes:Math.max(1,Math.ceil((first+last)/75+ride/(route.mode==='rail'?520:route.mode==='tricycle'?240:300)+5))}
      }
    }
    return best ? [best] : []
  }).sort((a,b)=>a.minutes-b.minutes)

  // Both Cubao services share the same corridor from Lifehomes onward.
  // Prefer the closer queue when both can reach the same exit.
  const cubao = candidates.filter(({route}) =>
    route.id === 'lifehomes-cubao' || route.id === 'sm-east-cubao')
  return candidates.filter(trip => {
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


export function connections(routes:Route[], origin:Point, destination:Point) {
  const direct = findTrips(routes,origin,destination)
  const options = []
  for (const first of routes) {
    for (const stop of first.stops.slice(1)) {
      const inbound = findTrips([first],origin,stop[2])[0]
      if (!inbound || inbound.exit !== stop || inbound.ride < 500) continue
      for (const onward of findTrips(routes,stop[2],destination)) {
        if (onward.route.id === first.id || onward.first > 400 || onward.ride < 500) continue
        // Skip large backtracks like Taytay to Sta. Lucia via Manila when
        // a direct ride is faster and needs no extra walking.
        const minutes = inbound.minutes + onward.minutes
        const walk = inbound.first + inbound.last + onward.first + onward.last
        if (direct.some(trip => trip.minutes < minutes &&
          trip.first + trip.last <= walk &&
          inbound.ride + onward.ride > 2 * trip.ride + 1000)) continue
        options.push({inbound,onward,minutes})
      }
    }
  }
  return options.sort((a,b)=>a.minutes-b.minutes).filter((v,i,list)=>list.findIndex(x=>x.inbound.route.id===v.inbound.route.id && x.onward.route.id===v.onward.route.id)===i)
}
export function corridorDistance(route:Route,origin:Point,destination:Point) {
  const start=along(route.points,origin),end=along(route.points,destination)
  return start.nearest<=500 && end.nearest<=500 && end.position>start.position+300
    ? end.nearest : Infinity
}
