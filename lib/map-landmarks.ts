import {demoPlaces, type Route, type Point} from './planner'

// A label is a visual reference. It never creates a loading point or a new route.
function landmark(name:string,point:Point,priority?:number){
  const rail=/^[ML]RT-/.test(name)
  const hub=/^(Cainta Junction|Tikling$|Tropical|Lifehomes|Jenny|Parklea|PITX|Pasig Palengke|Taytay Tiangge|SM City Taytay|SM Megamall|SM Center Angono|MRT-3 Araneta|LRT-2 Marikina)/i.test(name)
  const kind=rail?'train':/hospital|medical|doctors/i.test(name)?'health':
    /^(RTU |STI |URS )|university/i.test(name)?'school':
    /terminal|^PITX/i.test(name)?'transit':
    /^(SM |Robinsons|Puregold|WalterMart|Shopwise|Ayala Malls)|Palengke|Tiangge/i.test(name)?'shop':'place'
  const label=name.split(/, | · /)[0].replace(/ \/ .+$/,'').replace(/^Tropical$/,'Tropical / Sta. Lucia')
  const rank=priority??(hub?2:rail?3:kind!=='place'?4:5)
  return {name:label,point,kind,rank,zoom:rank<2?8:rank===2?10:rank===3?11:rank===4?12:13}
}
const places=demoPlaces.map(p=>landmark(p.name,p.point))

export function mapLandmarks(routes:Route[]){
  const active=routes.filter(r=>!r.context).flatMap(r=>r.stops.map(([name,,point],i)=>
    landmark(name,point,i===0 || i===r.stops.length-1?0:1)))
  const seen=new Set<string>()
  return [...active,...places].sort((a,b)=>a.rank-b.rank).filter(p=>{
    const key=p.point.join(',')
    if(seen.has(key) || seen.has(p.name))return false
    seen.add(key)
    seen.add(p.name)
    return true
  })
}
