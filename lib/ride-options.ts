import {connections,demoRoutes,findTrips,meters,type Place,type Point,type Route} from './planner'

export type RouteSearch = {
  from:Place
  to:Place
  nearby:Route[]
  onward?:Route[]
  community?:boolean
  skip?:string
  recovery?:boolean
}

export function rideOptions(search:RouteSearch) {
  const {from,to,skip,recovery}=search
  const routes=search.community?demoRoutes:[...new Map([...search.nearby,...(search.onward??[])].map(r=>[r.id,r])).values()]
  const allowed=(r:Route)=>r.id!==skip
  // An interpolated point on a road isn't a confirmed place to get on or off.
  const trips=findTrips(search.nearby.filter(allowed),from.point,to.point,undefined,recovery).filter(t=>
    !(to.name==='SM East Ortigas · Cubao terminal' && t.route.id==='ayala-fx'))
  const transfers=connections(routes.filter(allowed),from.point,to.point,recovery).filter(t=>{
    if(trips.some(d=>d.route.id===t.inbound.route.id && d.route.stops.indexOf(d.exit)<=d.route.stops.indexOf(t.inbound.exit) && d.last<=t.onward.last+150))return false
    if(t.inbound.route.id==='sample-tropical' && t.onward.route.id==='demo-1')return true
    if(t.onward.route.mode==='rail')return true
    if(t.inbound.route.id==='parklea-simbahan' && t.onward.route.id==='tikling-binangonan' && t.inbound.exit[0]==='Tikling')return true
    return !trips.some(d=>d.route.id===t.onward.route.id || d.route.id===t.inbound.route.id)
  })
  return {trips,transfers}
}

export function recoveryChoices(search:RouteSearch) {
  const {trips,transfers}=rideOptions({...search,recovery:true})
  const options=[
    ...trips.map(first=>({id:first.route.id,first,second:undefined,minutes:first.minutes})),
    ...transfers.map(({inbound:first,onward:second,minutes})=>({
      id:first.route.id+'|'+second.route.id,first,second,minutes
    }))
  ]
  // Penalize extra changes and distant access, particularly at the rider's end.
  const score=(choice:typeof options[number])=>choice.minutes+choice.first.first/60+
    (choice.second?5+choice.second.first/75:0)
  return options.sort((a,b)=>score(a)-score(b))
}

// Nearby signs are for orientation only. A terminal stop has no downstream service.
export function nearbySigns(routes:Route[],point:Point) {
  return routes.flatMap(route=>{
    const closest=route.stops.slice(0,-1).map((stop,i)=>({
      route,stop,toward:route.stops[i+1][0],distance:meters(point,stop[2])
    })).sort((a,b)=>a.distance-b.distance)[0]
    return closest && closest.distance<=500?[closest]:[]
  }).sort((a,b)=>a.distance-b.distance)
}
