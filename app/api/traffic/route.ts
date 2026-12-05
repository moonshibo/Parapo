import {NextResponse} from 'next/server'
const roads=[
  ['EDSA near Shaw','14.5813,121.0537'],
  ['Ortigas Extension near Cainta Junction','14.5860,121.1190'],
  ['Marcos Highway near Sta. Lucia','14.6200,121.1032']
]
export const revalidate=300
export async function GET(){
  const key=process.env.TOMTOM_TRAFFIC_KEY
  if(!key)return NextResponse.json({readings:[]})
  const readings=await Promise.all(roads.map(async ([name,point])=>{
    try{
      const params=new URLSearchParams({point,key,unit:'KMPH'})
      const response=await fetch('https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/10/json?'+params,{next:{revalidate:300},signal:AbortSignal.timeout(4500)})
      if(!response.ok)return null
      const {flowSegmentData:d}=await response.json()
      if(!Number.isFinite(d?.currentSpeed)||!Number.isFinite(d?.freeFlowSpeed))return null
      return {name,current:d.currentSpeed,free:d.freeFlowSpeed}
    }catch{return null}
  }))
  return NextResponse.json({readings:readings.filter(Boolean),checked:Date.now()})
}
