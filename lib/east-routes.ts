import sample from './demo.json'
import type {Route,Stop} from './planner'

// Illustrative landmark geometry. A named area still needs a direction-specific loading bay.
const existing=new Map((sample as Route[]).flatMap(r=>r.stops.map(s=>[s[0],s] as const)))
function landmark(name:string,lng:number,lat:number,note='Confirm the loading side with the crew.'):Stop{
  return [name,note,[lng,lat]]
}
const tikling=existing.get('Tikling')!
const junction=existing.get('Cainta Junction / Big R')!
const ipi=existing.get('I.P.I. / Ortigas–C5')!
const rosario=existing.get('Rosario')!
const ynares=landmark('Ynares Center, Antipolo',121.1706,14.5855,'Shared jeep corridor. Ask whether this trip continues into the Simbahan area.')
const parklea=landmark('Parklea Center / Shaw Crossing',121.0526,14.5803,'Walk from MRT-3 Shaw Boulevard to Parklea. Ask the dispatcher for the BINANGONAN loading queue; Antipolo jeeps or minibuses also serve Tikling.')
const church=landmark('Antipolo Simbahan / Antipolo Cathedral',121.1766,14.5885,'Ask which unloading point serves the cathedral.')
const rob=landmark('Robinsons Antipolo',121.1658,14.6044,'Both Metrolink variants use PITX signboards. Ask “Via C5 o via C6 po?”')
const pitx=landmark('PITX',120.9915,14.5092,'Check the bay and via sign for Robinsons Antipolo.')
const shaw=[parklea,existing.get('Capitol Commons / Estancia area')!,ipi,rosario,junction,tikling,ynares]
// Shared Ortigas stops expose transfer points with the Antipolo and Taytay routes.
const ortigasToTikling=shaw.slice(0,-1)
const binangonanRoad:Stop[]=[
  [existing.get('SM City Taytay')![0],'Ask to get off at SM Taytay along Manila East Road.',existing.get('SM City Taytay')![2]],
  landmark('Angono town proper',121.153,14.526,'Stay on the Binangonan-bound Manila East Road side.'),
  landmark('Bilibiran, Binangonan',121.1751,14.4974,'Ask for the nearest permitted Bilibiran stop.'),
  landmark('Balaw-Balaw / Angono-Binangonan',121.178,14.501,'Ask the driver for Balaw-Balaw before boarding. Pin is approximate.'),
  landmark('Pantok, Binangonan',121.1844,14.4953,'Ask for the nearest permitted Pantok stop.'),
  landmark('URS Binangonan',121.191,14.486,'Confirm the URS campus unloading point. Pin is approximate.'),
  landmark('Binangonan Palengke',121.194,14.464,'Confirm the public market unloading point. Pin is approximate.')
]
const upper=[rob,landmark('Shopwise Antipolo',121.1775,14.5815),ynares,tikling]
const c5=[...upper,junction,rosario,ipi,landmark('Market! Market! / SM Aura area',121.0568,14.5483,'Ask for the C5 waiting shed and confirm the walk to your mall.'),existing.get('BGC / C5 near Hotel 101 Fort')!,landmark('McKinley Hill / Venice',121.052,14.534),pitx]
const c6=[...upper,existing.get('SM City Taytay')!,existing.get('Taytay Tiangge')!,landmark('Barkadahan Bridge / Fishport',121.124,14.538),landmark('Lupang Arenda',121.12,14.521),landmark('C6 Napindan',121.105,14.523),landmark('Lower Bicutan / People’s Market',121.066,14.484),landmark('DOST Bicutan / East Service Road',121.048,14.489),landmark('Arca South',121.037,14.503),landmark('Newport / NAIA Terminal 3',121.016,14.521),pitx]
function route(id:string,name:string,mode:Route['mode'],alias:string,stops:Stop[]):Route{
  return {id,name,mode,alias,stops,points:stops.map(s=>s[2]),fare_estimate:null}
}
function metrolink(via:string,stops:Stop[]){
  // Shared jeep stops carry instructions for other vehicles.
  const busStops=stops.map(([name,note,point]):Stop => [
    name,
    name.startsWith('Market!') ? note : via==='C5'
      ? 'Yellow-orange Metrolink via C5 serves the Market! Market! area. Confirm C5 with the conductor.'
      : 'Yellow-orange Metrolink via C6 serves Lower Bicutan. Confirm C6 with the conductor.',
    point
  ])
  return [route('metro-'+via,'Robinsons Antipolo → PITX via '+via,'bus','PITX via '+via,busStops),
    route('metro-'+via+'-return','PITX → Robinsons Antipolo via '+via,'bus','Antipolo via '+via,[...busStops].reverse())]
}
const lifehomes=existing.get('Lifehomes / Lucky Gold Plaza')!
const smEast=landmark('SM City East Ortigas',121.10476,14.58875,'Ortigas Avenue Extension. For the Cubao terminal, confirm the mall loading bay; for Crossing or Quiapo, board a westbound vehicle at a permitted roadside stop.')
const countryside=landmark('Countryside, Pasig',121.1022,14.5885,'Use the westbound Ortigas Avenue Extension side toward Lifehomes and IPI. Check the vehicle signboard before boarding.')
const deCastro=landmark('De Castro, Pasig',121.1003,14.5885,'Use the westbound Ortigas Avenue Extension side toward Lifehomes and IPI. Check the vehicle signboard before boarding.')
// The mall and these neighborhoods lie on the westbound Ortigas corridor; do not send riders east to a Cubao terminal.
export const ortigasWestboundStops=[smEast,countryside,deCastro]
export const westTerminals:Stop[]=[
  landmark('SM East Ortigas · Cubao terminal',121.10476,14.58875,'Cubao loading bay near SM City East Ortigas. This terminal is useful when starting near the mall; from Countryside, De Castro or Lifehomes, use a westbound roadside stop or the Lifehomes Cubao queue instead. Ask “Via Eastwood po ba?” before boarding.'),
  landmark('Lifehomes / Lucky Gold Plaza · Cubao terminal',...lifehomes[2],'Look beside the westbound babaan for the Cubao queue. Stay on the side toward IPI and EDSA. Ask whether this jeep passes Eastwood on C5.'),
  landmark('But First Coffee Lifehomes · Ayala C5 terminal',...lifehomes[2],'At Lifehomes / Lucky Gold Plaza, look for But First Coffee for the Ayala via C5 queue. Use the westbound side toward IPI. The Cubao queue is beside the babaan. Both pins mark the approximate Lifehomes area.')
]
// Rider reports and limits are recorded in docs/commuter-sources.md.
const eastwood = landmark('Eastwood City / Libis',121.080085,14.609692,
  'Area pin only. Ask for the Eastwood drop-off on C5 near Citibank Square. Follow signs to your building.')
const market = landmark('Pasig Palengke / Pasig City Mega Market',121.082,14.558,
  'Confirm the designated unloading area. The market pin is approximate.')
const tropical = existing.get('Tropical / Sta. Lucia')!
const tiangge = existing.get('Taytay Tiangge')!

export const eastRoutes=[
  route('tropical-tiangge','Sta. Lucia to Taytay Tiangge','jeep','ANGONO / BINANGONAN',[
    landmark(tropical[0],...tropical[2],'From Marikina–Pasig station, follow signs to Sta. Lucia. Ask for the Taytay-bound jeep queue. Confirm the jeep passes Bagong Palengke.'),
    landmark(tiangge[0],...tiangge[2],'Ask for Bagong Palengke / Tiangge and use a designated crossing to reach the stalls.')
  ]),
  route('pasig-junction','Pasig Palengke to Cainta Junction via SM East','jeep','TAYTAY via CAINTA',[
    landmark(market[0],...market[2],'Ask for the Taytay queue via Tramo and SM East. Confirm the jeep reaches Junction.'),
    landmark(smEast[0],...smEast[2],'Use the Cainta-bound side for Junction. Ask which stop serves the mall.'),
    landmark(junction[0],...junction[2],'Ask for Junction / Big R and confirm the unloading side.')
  ]),
  route('taytay-pasig-palengke','Taytay Tiangge → Pasig Palengke via Cainta','jeep','Pasig Palengke via Cainta',[
    landmark('Taytay Tiangge',...existing.get('Taytay Tiangge')![2],'Look for PASIG PALENGKE via Cainta. Ask “Dadaan po ba ng Pasig Palengke?” Some riders report short trips. Ask “Hanggang Pasig Palengke po ba?” before paying.'),
    market
  ]),
  route('parklea-simbahan','Parklea → Antipolo Simbahan via Tikling','jeep','Antipolo Simbahan',[...shaw,church]),
  route('parklea-tanay','Tanay / Baras via Antipolo · mapped to Ynares','jeep','Tanay / Baras via Antipolo',shaw),
  route('ayala-fx','Ayala FX via C5 and PhilPlans','uv','Ayala via C5',[landmark('Tikling / Palmera 1 FX terminal',...tikling[2],'Main rider-reported loading area for Ayala via C5. Confirm the queue at Palmera 1.'),...[existing.get('Sierra Valley')!,junction,westTerminals[2],rosario,ipi].map(([name,,point]):Stop=>[name,westTerminals.find(s=>s[0]===name)?.[1] ?? 'Along Ortigas Avenue Extension through IPI, look for an Ayala via C5 FX at a permitted loading point. Seats depend on passing vehicles.',point]),landmark('PhilPlans Corporate Center',121.055,14.561,'Ask for PhilPlans before the UV continues toward Ayala. For Market! Market!, confirm the onward jeep stop with the dispatcher.'),landmark('Makati Avenue / Ayala area',121.025,14.557,'Confirm the permitted unloading point. A rider reported ₱75 for their ride. Ask for your fare before boarding.')]),
  route('lifehomes-cubao','Lifehomes → Cubao via IPI','jeep','CUBAO',[westTerminals[1],ipi,eastwood,landmark('SM City Cubao',121.0568,14.6193,'Confirm the Cubao unloading point with the crew; the map line is schematic.')]),
  route('sm-east-cubao','SM East Ortigas → Cubao via Lifehomes and IPI','jeep','CUBAO / ARANETA',[westTerminals[0],countryside,deCastro,lifehomes,ipi,eastwood,landmark('SM City Cubao',121.0568,14.6193,'Confirm the Cubao unloading point with the crew; the map line is schematic.')]),
  route('parklea-binangonan','Parklea to Binangonan Palengke via Tikling and SM Taytay','jeep','BINANGONAN',[...ortigasToTikling,...binangonanRoad]),
  route('tikling-binangonan','Tikling to Binangonan Palengke via SM Taytay','jeep','BINANGONAN / ANGONO',[tikling,...binangonanRoad]),
  ...metrolink('C5',c5),...metrolink('C6',c6)
]
