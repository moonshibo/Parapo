import {meters,type Point,type Route,type Stop} from './planner'

type Leg = {route:Route;board:Stop;exit:Stop}
const mix=(a:Point,b:Point,t:number):Point=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
function nearestIndex(path:Point[],point:Point){
  let best=Infinity,index=0
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],scale=Math.cos(point[1]*Math.PI/180)
    const x=(b[0]-a[0])*scale,y=b[1]-a[1]
    const t=Math.max(0,Math.min(1,((point[0]-a[0])*scale*x+(point[1]-a[1])*y)/(x*x+y*y||1)))
    const gap=meters(point,mix(a,b,t))
    if(gap<best){best=gap;index=i-1+t}
  }
  return index
}
function clipLeg({route,board,exit}:Leg):Route{
  const start=nearestIndex(route.points,board[2]),end=nearestIndex(route.points,exit[2])
  return {...route,points:[board[2],...route.points.slice(Math.floor(start)+1,Math.ceil(end)),exit[2]],stops:route.stops.slice(route.stops.indexOf(board),route.stops.indexOf(exit)+1)}
}
// Return the fraction along AB where it crosses CD. Parallel overlaps are already drawn by the selected leg.
function crossing(a:Point,b:Point,c:Point,d:Point){
  const x=b[0]-a[0],y=b[1]-a[1],u=d[0]-c[0],v=d[1]-c[1]
  const det=x*v-y*u
  if(Math.abs(det)<1e-13)return
  const dx=c[0]-a[0],dy=c[1]-a[1],t=(dx*v-dy*u)/det,s=(dx*y-dy*x)/det
  if(t>0.001 && t<0.999 && s>0.001 && s<0.999)return t
}
export function tripLines(legs:Leg[],routes:Route[]):Route[]{
  const primary=legs.map(clipLeg)
  const context:Route[]=[]
  const seen=new Set<string>()
  for(const route of routes){
    // Connecting sparse community landmarks with straight segments can create phantom crossings.
    // Keep rail and traced geometry eligible. Never infer transfers from the line intersection.
    if(route.mode!=='rail' && route.geometrySource!=='road')continue
    if(legs.some(l=>l.route.id===route.id))continue
    for(let i=1;i<route.points.length;i++){
      const a=route.points[i-1],b=route.points[i],span=250/(meters(a,b)||1)
      for(const leg of primary)for(let j=1;j<leg.points.length;j++){
        if(leg.mode!=='rail' && leg.geometrySource!=='road')continue
        const t=crossing(a,b,leg.points[j-1],leg.points[j])
        if(t===undefined)continue
        const points=[mix(a,b,Math.max(0,t-span)),mix(a,b,Math.min(1,t+span))]
        const key=points.map(p=>p.map(n=>n.toFixed(5)).join(',')).sort().join('|')
        if(seen.has(key))continue
        seen.add(key)
        context.push({...route,context:true,points,stops:[]})
      }
    }
  }
  return [...context,...primary]
}
