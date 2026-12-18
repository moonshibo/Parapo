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

const sm=pt('SM Center Angono'),muzon=pt('Muzon'),cubao=pt('SM City Cubao')
for(const to of ['EDSA Shaw','Tropical','Binangonan']){
  const trip=first(sm,to)
  assert.match(trip.board[0],/^SM Center Angono/)
  assert.match(trip.board[1],to==='Binangonan'?/mall side/:/marked crossing/)
}
assert.deepEqual(f(r,sm,pt('EDSA Shaw')).map(t=>t.route.mode).sort(),['jeep','minibus'])
assert.equal(first(sm,'SM Megamall').route.mode,'uv')
assert.match(first(muzon,'Binangonan').board[0],/^Muzon/)
for(const here of [muzon,[121.149,14.537],[121.1416,14.5495]]){
  const routes=c(r,here,cubao)
  for(const id of ['demo-1','lrt-2-1']){
    const link=routes.find(t=>t.inbound.route.id==='sample-tropical' && t.onward.route.id===id)
    assert.ok(link,id)
    assert.match(link.inbound.exit[0],/^Tropical/)
    assert.ok(link.inbound.first<120) // rounded historical stop coordinates
  }
}
const mid=[121.149,14.537]
assert.match(first(mid,'Tropical').board[1],/Estimated road section/)
assert.match(first(mid,'Binangonan').board[1],/Travel toward SM Center/)
assert.ok(!f(r,mid,pt('SM Megamall')).some(t=>t.route.id==='angono-megamall'))
assert.match(first('RTU','Jenny').board[1],/₱17/)
assert.deepEqual(f(r,pt('Jenny'),pt('Marikina Stoplight')).map(t=>t.route.mode).sort(),['jeep','minibus'])
for(const id of ['parklea-binangonan','jennys-gliner']){
  const home=c(r,pt('RTU'),pt('Puregold')).find(t=>t.onward.route.id===id)
  assert.equal(home.inbound.route.id,'rtu-jennys')
  assert.match(home.onward.board[1],/Lifehomes/)
}
console.log('Angono, mid-road pins, Cubao alternatives and Jenny’s return passed')

for(const here of [pt('Karangalan'),[121.109,14.5983],[121.104,14.609]]){
  for(const dest of ['Parola','Taytay Bayan']){
    const link=c(r,here,pt(dest))[0]
    assert.ok(link.inbound.first<150)
    assert.match(link.inbound.exit[0],/^Cainta Junction/)
    assert.match(link.onward.board[0],/^Puregold Cainta/)
    assert.equal(link.onward.route.id,'junction-loob')
    assert.ok(link.onward.last<160)
    assert.equal(first(here,dest),undefined)
  }
  assert.equal(first(here,'Tropical').route.alias,'TROPICAL')
}
const shaw=first('Muzon','EDSA Shaw')
assert.ok(shaw.route.points.length>shaw.route.stops.length)
assert.ok(shaw.route.points.some(([x,y])=>x===121.064 && y===14.5871))
assert.ok(!shaw.route.stops.some(s=>s[0].includes('Galleria')))
console.log('Felix pins, Junction transfer and Meralco turn passed')
assert.equal(first([121.115,14.589],'Parola').route.id,'junction-loob')

const homeTrips=c(r,pt('RTU Pasig'),pt('SM City Taytay'))
for(const id of ['jennys-rrcg','jennys-gliner','parklea-binangonan']){
  const option=homeTrips.find(t=>t.onward.route.id===id)
  assert.equal(option.inbound.route.id,'rtu-jennys')
  assert.match(option.onward.board[0],/^Jenny/)
  assert.equal(option.onward.exit[0],'SM City Taytay')
}
assert.ok(!homeTrips.some(t=>t.onward.route.id==='parklea-simbahan'))
const change=c(r,pt('SM City East'),pt('Tropical'))[0]
assert.match(change.inbound.exit[0],/^Cainta Junction/)
assert.equal(change.onward.route.alias,'TROPICAL')
assert.equal(first('Stella Maris','RTU Pasig').route.alias,'PROFMATODA')
assert.equal(c(r,pt('RTU Pasig'),pt('Pasig Palengke'))[0].inbound.route.id,'rtu-stella')
for(const [origin,dest,order] of [
  ['Tikling','Cainta Junction',['WalterMart','Sierra Valley','Valley Golf','STI','Brookside']],
  ['Taytay Tiangge','Pasig Palengke',['Taytay Bayan','Parola','Cainta Junction','SM City East','Lifehomes','Jenny','C. Raymundo','Stella Maris','TriCity']],
  ['Stella Maris','Parola',['C. Raymundo','Jenny','Lifehomes','SM City East','Cainta Junction','Puregold Cainta']]
]){
  const leg=first(origin,dest)
  const stops=leg.route.stops.slice(leg.route.stops.indexOf(leg.board),leg.route.stops.indexOf(leg.exit)+1)
  let prev=-1
  for(const name of order){
    const idx=stops.findIndex(s=>s[0].startsWith(name))
    assert.ok(idx>prev,origin+' missing or misordered '+name)
    prev=idx
  }
}
console.log('RTU, Tramo, Junction and market stop order passed')
