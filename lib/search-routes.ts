import {supabase} from './supabase'
import {railRoutes} from './rail'
import {sampleNearby,demoRoutes,findTrips,connections,type Route,type Place} from './planner'
import type {RouteSearch} from './ride-options'

export async function searchRoutes(from:Place,to:Place,demo:boolean):Promise<RouteSearch> {
  if(demo)return {from,to,nearby:sampleNearby(from.point),community:true}
  if(!supabase)throw Error('No route provider configured')
  const [start,end]=await Promise.all([from,to].map(place=>supabase!.rpc('nearby_routes',{
    origin_lng:place.point[0],origin_lat:place.point[1]
  })))
  if(start.error || end.error)throw start.error??end.error
  const nearby=[...((start.data??[]) as Route[]),...railRoutes]
  const onward=(end.data??[]) as Route[]
  const verified=[...new Map([...nearby,...onward].map(route=>[route.id,route])).values()]
  function access(routes:Route[]){
    return Math.min(...findTrips(routes,from.point,to.point).map(t=>t.first+t.last),
      ...connections(routes,from.point,to.point).map(t=>t.inbound.first+t.onward.first+t.onward.last))
  }
  const nearest=access(verified)
  return nearest>250 && access(demoRoutes)+250<nearest
    ? {from,to,nearby:sampleNearby(from.point),community:true}
    : {from,to,nearby,onward}
}
