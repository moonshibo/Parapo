// Run from project root with node tests/map-landmarks.cjs
const assert=require('node:assert/strict')
const {validateStyleMin}=require('@maplibre/maplibre-gl-style-spec')
require.extensions['.ts']=(m,f)=>m._compile(require('typescript').transpileModule(require('fs').readFileSync(f,'utf8'),{compilerOptions:{module:1,target:8,esModuleInterop:true}}).outputText,f)
const {mapLandmarks}=require('../lib/map-landmarks.ts')
const {demoRoutes}=require('../lib/planner.ts')
const route=demoRoutes.find(r=>r.id==='sample-tropical')
const all=mapLandmarks([])
assert.equal(all.length,new Set(all.map(p=>p.name)).size)
assert.equal(all.length,new Set(all.map(p=>String(p.point))).size)
assert.ok(all.some(p=>p.name==='Cainta Junction' && p.zoom===10))
assert.ok(all.some(p=>p.name==='STI Ortigas-Cainta' && p.kind==='school'))
assert.ok(all.some(p=>p.name==='Puregold Taytay' && p.kind==='shop'))
assert.ok(all.some(p=>p.name==='Manila East Medical Center' && p.kind==='health'))
assert.deepEqual(mapLandmarks([{...route,context:true}]),all)
const active=mapLandmarks([route])
assert.deepEqual(active.slice(0,2).map(p=>p.point),[route.stops[0][2],route.stops.at(-1)[2]])
assert.ok(active.filter(p=>p.rank<=1).every(p=>p.zoom===8))
assert.deepEqual(mapLandmarks([]),all)

// Transpile just the ES module under test, leaving the Node loader alone for dependencies.
const file=require.resolve('../components/commuter-style.js')
const mod=new (require('node:module').Module)(file)
mod.filename=file
require.extensions['.ts'](mod,file)
const layers=mod.exports.labelLayers(['Noto Sans Regular'])
const errors=validateStyleMin({version:8,glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources:{openmaptiles:{type:'vector',url:'https://tiles.openfreemap.org/planet'},
    'commuter-places':{type:'geojson',data:{type:'FeatureCollection',features:[]}}},layers})
assert.deepEqual(errors.map(e=>e.message),[])
assert.ok(layers.find(l=>l.id==='pp-hospital').minzoom<layers.find(l=>l.id==='pp-restaurant').minzoom)
console.log('Landmark priority, deduplication, categories and MapLibre style passed')
