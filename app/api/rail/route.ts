import {NextResponse} from 'next/server'
import {transit_realtime} from 'gtfs-realtime-bindings'

export const dynamic='force-dynamic'
export async function GET() {
  const url=process.env.RAIL_GTFS_RT_URL
  const offline={status:'unavailable',vehicles:[],arrivals:[]}
  if(!url) return NextResponse.json(offline)
  try {
    const response=await fetch(url,{next:{revalidate:20},signal:AbortSignal.timeout(5000)})
    if(!response.ok) throw Error()
    const feed=transit_realtime.FeedMessage.decode(new Uint8Array(await response.arrayBuffer()))
    const now=Date.now()/1000
    const fresh=(time:number)=>time>0 && now-time<120 && time<=now+10
    const stamp=Number(feed.header.timestamp)
    if(!fresh(stamp)) return NextResponse.json({...offline,status:'stale'})
    const vehicles=[],arrivals=[]
    for(const entity of feed.entity){
      const v=entity.vehicle
      if(v?.position && fresh(Number(v.timestamp||stamp))) vehicles.push({id:entity.id,point:[v.position.longitude,v.position.latitude],observed:Number(v.timestamp||stamp)})
      const update=entity.tripUpdate
      if(!update || !fresh(Number(update.timestamp||stamp)) || !process.env.RAIL_WESTBOUND_ROUTE_ID || update.trip.routeId!==process.env.RAIL_WESTBOUND_ROUTE_ID || String(update.trip.directionId)!==process.env.RAIL_WESTBOUND_DIRECTION_ID) continue
      for(const stop of update.stopTimeUpdate??[]){
        const time=Number(stop.arrival?.time)
        if(stop.stopId===process.env.RAIL_MARIKINA_STOP_ID && time>=now) arrivals.push(time)
      }
    }
    return NextResponse.json({status:'current',vehicles,arrivals:arrivals.sort((a,b)=>a-b),observed:stamp})
  } catch { return NextResponse.json(offline) }
}
