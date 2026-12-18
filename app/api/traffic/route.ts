import {NextResponse} from 'next/server'
// Samples the nearest road at four points on the Parklea/Crossing–Tikling corridor.
// These are road speeds, not jeep arrival predictions or a full-route ETA.
const roads=[
  {id:'crossing',name:'EDSA / Shaw Crossing',point:'14.5813,121.0537'},
  {id:'rosario',name:'Ortigas near Rosario',point:'14.5893,121.0908'},
  {id:'junction',name:'Ortigas near Cainta Junction',point:'14.5860,121.1190'},
  {id:'tikling',name:'Ortigas near Tikling',point:'14.5760,121.1320'}
]
export const dynamic='force-dynamic'
export async function GET(){
  const key=process.env.TOMTOM_TRAFFIC_KEY
  if(!key)return NextResponse.json({status:'not_configured',source:'TomTom',readings:[]})
  const readings=await Promise.all(roads.map(async road=>{
    try{
      const params=new URLSearchParams({point:road.point,key,unit:'KMPH'})
      const response=await fetch('https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/10/json?'+params,{next:{revalidate:600},signal:AbortSignal.timeout(4500)})
      if(!response.ok)return null
      const {flowSegmentData:d}=await response.json()
      if(!Number.isFinite(d?.currentSpeed)||!Number.isFinite(d?.freeFlowSpeed)||d.freeFlowSpeed<=0)return null
      return {id:road.id,name:road.name,current:d.currentSpeed,free:d.freeFlowSpeed,confidence:Number.isFinite(d.confidence)?d.confidence:null,closed:d.roadClosure===true}
    }catch{return null}
  }))
  const valid=readings.filter(reading=>reading!==null)
  return NextResponse.json({status:valid.length?'current':'unavailable',source:'TomTom',readings:valid,checked:Date.now()})
}
