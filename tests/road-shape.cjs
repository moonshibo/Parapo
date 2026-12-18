// Isolate the API from remote providers and exercise both fallback paths.
const assert=require('node:assert/strict')
require.extensions['.ts']=(m,f)=>m._compile(require('typescript').transpileModule(require('fs').readFileSync(f,'utf8'),{compilerOptions:{module:1,target:8,esModuleInterop:true}}).outputText,f)
const {POST}=require('../app/api/road-shape/route.ts')
const points=[[121.13875,14.55511],[121.13534,14.55715]]
const request=(data=points)=>POST({json:async()=>({points:data})})
async function check(){
  process.env.NODE_ENV='production'
  delete process.env.OSRM_ROUTE_URL
  assert.equal((await request([[0,0]])).status,400)
  const missing=await request()
  assert.equal(missing.status,200)
  assert.deepEqual(await missing.json(),{points,source:'approximate'})
  process.env.OSRM_ROUTE_URL='https://test.invalid'
  global.fetch=async()=>({ok:false})
  assert.equal((await (await request()).json()).source,'approximate')
  global.fetch=async()=>({ok:true,json:async()=>({code:'Ok',routes:[{geometry:{coordinates:points}}],waypoints:points.map(()=>({distance:0}))})})
  assert.equal((await (await request()).json()).source,'OpenStreetMap road routing')
  console.log('Road shape validation, fallback and mocked provider checks passed')
}
check().catch(err=>{console.error(err);process.exitCode=1})
