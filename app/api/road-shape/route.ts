import {NextRequest,NextResponse} from 'next/server'

type Point=[number,number]
const isPoint=(value:unknown):value is Point=>Array.isArray(value)&&value.length===2&&value.every(n=>typeof n==='number'&&Number.isFinite(n))&&value[0]>120.8&&value[0]<121.5&&value[1]>14.3&&value[1]<14.9
export const dynamic='force-dynamic'

export async function POST(request:NextRequest){
  let points:unknown
  try{points=(await request.json()).points}catch{return NextResponse.json({error:'Invalid request'},{status:400})}
  if(!Array.isArray(points)||points.length<2||points.length>24||!points.every(isPoint))return NextResponse.json({error:'Invalid route points'},{status:400})
  if(process.env.NODE_ENV==='production'&&!process.env.OSRM_ROUTE_URL)return NextResponse.json({error:'Road routing is not configured'},{status:503})
  const coordinates=(points as Point[]).map(([lng,lat])=>`${lng.toFixed(6)},${lat.toFixed(6)}`).join(';')
  const base=process.env.OSRM_ROUTE_URL||'https://routing.openstreetmap.de/routed-car/route/v1/driving'
  try{
    const response=await fetch(`${base.replace(/\/$/,'')}/${coordinates}?overview=full&geometries=geojson&steps=false`,{next:{revalidate:86400},signal:AbortSignal.timeout(7000),headers:{'User-Agent':'ParaPo commute-guide road geometry'}})
    if(!response.ok)throw Error('Routing unavailable')
    const data=await response.json()
    const shape=data.routes?.[0]?.geometry?.coordinates as unknown
    if(data.code!=='Ok'||!Array.isArray(shape)||shape.length<2||shape.length>10000||!shape.every(isPoint))throw Error('Invalid geometry')
    if(!Array.isArray(data.waypoints)||data.waypoints.some((w:{distance?:number})=>!Number.isFinite(w.distance)||w.distance!>180))throw Error('Road is too far from a route point')
    return NextResponse.json({points:shape,source:'OpenStreetMap road routing'})
  }catch{return NextResponse.json({error:'Road geometry unavailable'},{status:503})}
}
