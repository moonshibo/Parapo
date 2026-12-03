import {NextRequest, NextResponse} from 'next/server'

export async function GET(request:NextRequest) {
  const q=request.nextUrl.searchParams.get('q')?.trim().slice(0,100)
  if (!q || q.length<3) return NextResponse.json([])
  const url=new URL('https://photon.komoot.io/api/')
  url.search=new URLSearchParams({q,limit:'5',bbox:'120.8,14.3,121.32,14.82',lat:'14.58',lon:'121.1'}).toString()
  try {
    const response=await fetch(url,{next:{revalidate:86400},signal:AbortSignal.timeout(4000)})
    if(!response.ok) throw Error()
    const data=await response.json()
    return NextResponse.json(data.features.map((f:{properties:{name:string;city?:string};geometry:{coordinates:number[]}})=>({name:f.properties.name,description:f.properties.city || 'OpenStreetMap place',point:f.geometry.coordinates})).filter((p:{name:string})=>p.name))
  } catch { return NextResponse.json([],{status:503}) }
}
