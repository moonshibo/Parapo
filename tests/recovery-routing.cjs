const assert=require('node:assert/strict')
require.extensions['.ts']=(m,f)=>m._compile(require('typescript').transpileModule(require('fs').readFileSync(f,'utf8'),{compilerOptions:{module:1,target:8,esModuleInterop:true}}).outputText,f)
const {demoRoutes,demoPlaces,sampleNearby}=require('../lib/planner.ts')
const {nearbySigns,recoveryChoices,rideOptions}=require('../lib/ride-options.ts')
const place=name=>demoPlaces.find(p=>p.name.startsWith(name))
function check(from,to,skip){
  const start=typeof from==='string'?place(from):{name:'Map pin',point:from}
  const search={from:start,to:place(to),nearby:sampleNearby(start.point),community:true,recovery:true,skip}
  const rides=recoveryChoices(search)
  const {trips,transfers}=rideOptions(search)
  for(const {first,second,id} of rides){
    assert.ok(second?transfers.some(t=>t.inbound.route.id+'|'+t.onward.route.id===id):trips.some(t=>t.route.id===id))
    for(const leg of [first,second].filter(Boolean)){
      assert.notEqual(leg.route.id,skip)
      const {stops}=demoRoutes.find(route=>route.id===leg.route.id)
      assert.ok(stops.includes(leg.board) && stops.includes(leg.exit))
      assert.ok(stops.indexOf(leg.board)<stops.indexOf(leg.exit))
    }
  }
  return rides
}
assert.match(check('Taytay Tiangge','Tropical')[0].first.route.alias,/TROPICAL/)
assert.ok(check([121.149,14.537],'Tropical').length)
assert.ok(check('Puregold Taytay','RTU')[0].second.route.id==='jennys-rtu')
assert.ok(check('RTU','SM City Taytay').some(t=>t.first.route.id==='rtu-jennys' && t.second?.route.id==='jennys-gliner'))
assert.ok(check('Puregold Taytay','RTU','sample-crossing').length)
assert.ok(check('Karangalan','Parola').some(t=>t.second?.route.id==='junction-loob'))
assert.deepEqual(check([122,11],'Tropical'),[])
const route=demoRoutes.find(r=>r.id==='jennys-rtu')
assert.equal(nearbySigns([route],route.stops[0][2])[0].toward,route.stops[1][0])
assert.deepEqual(nearbySigns([route],route.stops[1][2]),[])
console.log('Recovery choices, direction, exclusions, named stops and terminal boundaries passed')
