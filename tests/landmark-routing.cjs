// Run from the project root with node tests/landmark-routing.cjs.
const assert=require('node:assert/strict')
require.extensions['.ts']=(m,f)=>m._compile(require('typescript').transpileModule(require('fs').readFileSync(f,'utf8'),{compilerOptions:{module:1,target:8,esModuleInterop:true}}).outputText,f)
const {demoRoutes:r,demoPlaces:p,findTrips:f,connections:c}=require('../lib/planner.ts')
const pt=s=>p.find(t=>t.name.startsWith(s)).point

const {tripLines}=require('../lib/trip-lines.ts')
const first=(from,to)=>f(r,typeof from==='string'?pt(from):from,pt(to))[0]
for(const route of r){
  assert.ok(route.stops.every(s=>s && s[2].every(Number.isFinite)),route.id)
  for(let i=1;i<route.stops.length;i++)assert.notDeepEqual(route.stops[i-1][2],route.stops[i][2],route.id)
}
for(const from of [pt('Monteverde'),[121.1391,14.5554],pt('Puregold')]){
  const {inbound,onward}=c(r,from,pt('RTU'))[0]
  assert.match(inbound.board[0],/^Puregold Taytay/)
  assert.match(inbound.exit[0],/^Jenny’s Bridge/)
  assert.match(onward.board[1],/black JRFMTODA/)
  assert.match(onward.exit[1],/eskinita/)
  assert.notDeepEqual(inbound.exit[2],pt('C. Raymundo'))
  assert.equal(onward.route.mode,'tricycle')
  assert.equal(onward.first,0)
}
assert.match(first('Don Mariano','SM City Cubao').board[0],/^STI/)
assert.match(first('Sierra Valley','SM City Cubao').board[0],/^Sierra Valley/)
assert.match(first('Golden City','SM City Cubao').board[0],/^SM City Taytay/)
assert.match(first('Montevista','SM City Cubao').board[0],/^SM City Taytay/)
assert.equal(first('SM City East','SM City Cubao').route.id,'sm-east-cubao')
assert.equal(first('Lifehomes / Lucky','SM City Cubao').route.id,'lifehomes-cubao')
assert.equal(first('Taytay Tiangge','Tropical').route.alias,'TROPICAL')
assert.equal(first('Puregold','Isetann').route.alias,'QUIAPO')
assert.equal(first('Tropical','Taytay Tiangge').route.alias,'ANGONO / BINANGONAN')
assert.equal(f(r.filter(t=>t.id==='sample-quiapo'),pt('Jenny'),pt('Puregold')).length,0)
assert.equal(first('Puregold','Puregold'),undefined)
assert.equal(first([120.88,14.61],'SM City Cubao'),undefined)
const viaRail=c(r,pt('Sierra Valley'),pt('SM City Cubao')).find(t=>t.onward.route.mode==='rail')
assert.equal(viaRail.inbound.route.alias,'TROPICAL')
assert.equal(c(r,pt('Taytay Tiangge'),pt('Tropical')).length,0)
assert.equal(first('Puregold','SM City Cubao').board[0],'Puregold Taytay / R.G. Tanchoco')
const ride=first('Don Mariano','SM City Cubao')
const lines=tripLines([ride],[ride.route])
assert.equal(lines.length,1)
assert.deepEqual(lines[0].points[0],ride.board[2])
assert.ok(!lines[0].stops.some(stop=>stop[0]==='Tikling'))
console.log('Directional boarding, transfers, distance and map checks passed')
