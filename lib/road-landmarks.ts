import type {Place,Point,Route,Stop} from './planner'

// An area pin is a wayfinding reference. It never authorizes roadside loading.
// Each sequence is opt-in per service and direction, even for overlapping roads.
type Reference = [name:string, lng:number, lat:number]
const manilaEast:Reference[]=[
  ['Puregold Taytay / R.G. Tanchoco',121.13875,14.55511],
  ['Taytay Tiangge',121.13534,14.55715],
  ['Bagong Palengke / New Taytay Public Market',121.13455,14.55868],
  ['SM City Taytay',121.14055,14.5656],
  ['Manila East Medical Center',121.14367,14.5741],
  ['Tikling',121.14242,14.57777]
]
const ortigas:Reference[]=[
  ['WalterMart Taytay',121.13843,14.57927],
  ['Panasonic Taytay',121.13474,14.58044],
  ['Sierra Valley',121.13244,14.58359],
  ['Valley Golf / Ortigas Extension',121.12964,14.582],
  ['STI Ortigas-Cainta / Don Mariano',121.12612,14.58186],
  ['Brookside / Ortigas Extension',121.12336,14.5839],
  ['Cainta Junction / Big R',121.11607,14.58603]
]
// Bridge area only. The terminal entrance and alley are not surveyed pins.
const jennys:Reference=['Jenny’s Bridge / Westbank Floodway',121.09282,14.5901]
export const jennyWalk='Walk under Jenny’s Bridge toward the Marikina-bound jeeps. Look for Ligaya or Ayala Malls Feliz signs. Allow about 5 minutes on foot, then turn right for the JRFMTODA queue on Jenny’s Avenue.'
const pasig:Reference[]=[
  ['Robinsons Cainta',121.11329,14.58586],
  ['SM City East Ortigas',121.10476,14.58875],
  ['Countryside, Pasig',121.1022,14.5885],
  ['De Castro, Pasig',121.1003,14.5885],
  ['Lifehomes / Lucky Gold Plaza',121.09466,14.59054],
  jennys,['C. Raymundo / Tramo',121.08889,14.59059],['Rosario',121.08497,14.58947],['I.P.I. / Ortigas–C5',121.0808,14.59003]
]
const manila:Reference[]=[
  ['The Medical City, Ortigas',121.07024,14.58923],
  ['Meralco / Ortigas',121.06316,14.5894],
  ['Robinsons Galleria',121.05949,14.59219],['Greenhills, San Juan',121.0484,14.60088],
  ['V. Mapa',121.01816,14.60535],['Pureza',121.00509,14.60168],
  ['Arellano University / Legarda',120.99641,14.59991],
  ['Legarda',120.99188,14.6012],['Isetann / Quiapo',120.98427,14.603]
]
export const neighborhoods:Place[]=[
  ['Monteverde Royale, Taytay',121.14299,14.55254],
  ['Montevista Heights, Taytay',121.14537,14.56828],
  ['Golden City, Taytay',121.14268,14.5662],
  ['Don Mariano Subdivision, Cainta',121.12689,14.58416],
].map(([name,lng,lat])=>({name:String(name),point:[Number(lng),Number(lat)] as Point,
  description:'Neighborhood area. Pin your actual gate for a closer match.'}))
export const landmarkAliases:Record<string,string>={
  'singer':'WalterMart Taytay','valley golf':'Valley Golf / Ortigas Extension','brookside':'Brookside / Ortigas Extension',
  'tramo':'C. Raymundo / Tramo','stella maris':'Stella Maris / C. Raymundo','tricity':'TriCity Medical Center','pasig palengke':'Pasig Palengke / Pasig City Mega Market',
  'junction big r':'Cainta Junction / Big R','jennis':jennys[0],'rtu pasig maybunga':'RTU Pasig / Maybunga',
  'karangalan':'Karangalan / Felix Avenue','karangalan village':'Karangalan / Felix Avenue',
  'puregold junction':'Puregold Cainta / Junction','parola':'Parola, Cainta','taytay bayan':'Taytay Bayan / Rizal Avenue',
  'puregold taytay':'Puregold Taytay / R.G. Tanchoco',
  'monteverde royale':'Monteverde Royale, Taytay','montevista':'Montevista Heights, Taytay',
  'golden city':'Golden City, Taytay','don mariano':'Don Mariano Subdivision, Cainta',
  'sti cainta':'STI Ortigas-Cainta / Don Mariano','sti ortigas':'STI Ortigas-Cainta / Don Mariano',
  'sm taytay':'SM City Taytay','sm east ortigas':'SM City East Ortigas',
  'sm sta mesa':'V. Mapa','sm santa mesa':'V. Mapa','sm city sta mesa':'V. Mapa',
  'cubao':'SM City Cubao','quiapo':'Isetann / Quiapo','junction':'Cainta Junction / Big R',
  'lifehomes':'Lifehomes / Lucky Gold Plaza','jennys':jennys[0],'jenis':jennys[0],'jennys bridge':jennys[0],'jrfmtoda':jennys[0],
  'sm center angono rizal':'SM Center Angono / Angono Diversion Road','sm angono':'SM Center Angono / Angono Diversion Road','sm center angono':'SM Center Angono / Angono Diversion Road',
  'muzon':'Muzon / Manila East Road','muzon taytay':'Muzon / Manila East Road',
  'tropical':'Tropical / Sta. Lucia','crossing shaw':'EDSA Shaw Crossing','crossing':'EDSA Shaw Crossing','shaw crossing':'EDSA Shaw Crossing','binangonan':'Binangonan Palengke',
  'marikina sports center':'Marikina Stoplight / Sports Center','marikina stoplight':'Marikina Stoplight / Sports Center','ligaya':'Ligaya / Puregold Ligaya','feliz':'Ayala Malls Feliz','megamall':'SM Megamall','rtu pasig':'RTU Pasig / Maybunga',
  'rizal technological university pasig':'RTU Pasig / Maybunga'
}

function segment(list:Reference[],road:string,toward:string,reverse=false):Stop[]{
  return (reverse?[...list].reverse():list).map(([name,x,y])=>[
    name,road+' toward '+toward+'. Confirm the nearest permitted stop with the crew.',[x,y]
  ])
}
const felix:Reference[]=[
  ['Felix Avenue / Cainta',121.111,14.5943],
  ['Felix Avenue / Vista Verde area',121.106,14.6041],
  ['Karangalan / Felix Avenue',121.103,14.6117]
]
const toMall=segment(felix,'Felix Avenue','Tropical / Sta. Lucia')
const toJunction=segment(felix,'Felix Avenue','Cainta Junction',true)
export const felixWalk='Get off at Junction / Big R. Use the footbridge or marked crossings to reach the Felix Avenue side. Ask “Saan po ang sakayan pa-Tropical?” Check for Sta. Lucia before boarding.'
export const junctionWalk='At Junction, use the footbridge toward Puregold Cainta. Walk to the Bonifacio Avenue loading area for Parola or Taytay Bayan (loob). Ask “Via Parola po ba, hindi Tikling?”'
const north=segment(manilaEast,'Manila East Road','Tikling')
const south=segment(manilaEast,'Manila East Road','Angono',true)
const west=segment(ortigas,'Ortigas Avenue Extension','Junction')
const east=segment(ortigas,'Ortigas Avenue Extension','Tikling',true)
west[0][1]='Singer / WalterMart area. Use the Junction-bound side.'
east[east.length-1][1]='Singer / WalterMart area. Use the Tikling-bound side.'
const toIPI=segment(pasig,'Ortigas Avenue Extension','IPI')
const toManila=segment(manila.slice(0,4),'Ortigas Avenue','Greenhills')
  .concat(segment(manila.slice(4,6),'Magsaysay Boulevard','Pureza'),segment(manila.slice(6),'Legarda / Recto','Quiapo'))
const [puregold,,market,sm,medical,tikling]=north
const tropical:Stop=['Tropical / Sta. Lucia','Look for Hotel Sogo near the mall. Confirm the Sta. Lucia stop.',[121.10119,14.61807]]
const aurora:Reference[]=[
  ['Katipunan / Aurora Boulevard',121.0732,14.6308],
  ['Anonas / Aurora Boulevard',121.0648,14.6280]
]
const access:Stop=[jennys[0],'Look for the black JRFMTODA tricycles. ₱17 student fare reported for this tricycle leg. Confirm the fare and ask “Sa eskinita papuntang RTU Pasig po, puwede?”',[jennys[1],jennys[2]]]
export const rtuLink:Route={
  id:'jennys-rtu',name:'Jenny’s to RTU Pasig',alias:'JRFMTODA',mode:'tricycle',fare_estimate:null,
  stops:[access,['RTU Pasig / Maybunga','Get off at the eskinita for RTU Pasig. Ask the driver to point out the alley, then walk straight a short distance to campus.',[121.09976,14.57309]]],
  points:[access[2],[121.09976,14.57309]]
}

// Directional community references. Mall and road pins are approximate.
const mall='SM Center Angono / Angono Diversion Road'
const muzon='Muzon / Manila East Road'
const highway:Reference[]=[[mall,121.15446,14.53086],[muzon,121.14435,14.54398]]
const towardTaytay=segment(highway,'Manila East Road','Taytay')
const towardBinangonan=segment(highway,'Manila East Road','Binangonan',true)
towardTaytay[0][1]='Use the outer mall exit on Angono Diversion Road. Use a marked crossing to reach the Taytay-bound side for Tropical or Crossing. Confirm the loading area.'
towardBinangonan[1][1]='Use the outer mall exit on Angono Diversion Road. Stay on the mall side for Binangonan. Confirm the loading area.'
const student='₱17 student fare reported for this tricycle leg. Confirm before boarding.'
const home='Walk left from the terminal toward the Marikina Stoplight jeep queue by the footbridge. For Rizal, wait on the Taytay-bound side. Confirm the direction before boarding.'
const crowd='Rush hour tip: if rides are full, try the Lifehomes footbridge where passengers often get off. Use designated crossings. Seats are not guaranteed.'
const fallback='If direct rides are full, ask an Antipolo Simbahan driver for Tikling. Transfer there to a Binangonan jeep only if it serves your stop. Seats can be scarce at Tikling too.'
const eastJenny:Stop=[jennys[0],'Use the Taytay-bound side at the footbridge near the Marikina Stoplight queue. '+crowd,access[2]]
const returnRoad=segment(pasig,'Ortigas Avenue Extension','Cainta',true).map(s=>s[0]===jennys[0]?eastJenny:s)
const marikina:Stop[]=[
  [jennys[0],'Look under the bridge for the Marikina-bound jeep or minibus. There are stops on both sides of the footbridge. Ask “Pa-Marikina Stoplight po ba?”',access[2]],
  ['Ligaya / Puregold Ligaya','Ask for Ligaya before the Marcos Highway turn.',[121.09389,14.61832]],
  ['Ayala Malls Feliz','Ask the crew for the mall unloading point.',[121.0926,14.61942]],
  ['Marikina Stoplight / Sports Center','Confirm the Stoplight unloading point by the sports center.',[121.09764,14.63417]]
]
function service(id:string,mode:Route['mode'],alias:string,stops:Stop[]):Route{
  return {id,mode,alias,name:stops[0][0]+' → '+stops[stops.length-1][0],stops,points:stops.map(s=>s[2]),fare_estimate:null}
}
const stella:Stop=['Stella Maris / C. Raymundo','Ask for the Stella Maris turn near TriCity. For RTU, walk along Stella Maris and ask for the white PROFMATODA queue. Allow about 5–7 minutes to find it.',[121.0858,14.5773]]
const hospital:Stop=['TriCity Medical Center','Ask for the TriCity unloading point on C. Raymundo Avenue.',[121.08532,14.57582]]
const trikeTip='Look for a white PROFMATODA tricycle. Ask “RTU Pasig po ba?” Confirm the fare before boarding.'
const toMarket:Stop[]= [
  ['Taytay Bayan / Rizal Avenue','Confirm Pasig Palengke via Cainta and Tramo.',[121.131,14.5692]],
  ['Parola, Cainta','Use the Junction-bound side for Pasig via Tramo.',[121.116,14.5781]],
  ['Puregold Cainta / Junction','Ask for Pasig Palengke via SM East and Tramo.',[121.11481,14.58556]],
  ['Cainta Junction / Big R','Confirm the SM East-bound side for Pasig Palengke.',west.at(-1)![2]],
  ...segment(pasig.slice(0,7),'Ortigas Avenue Extension','Tramo'),stella,hospital
]
const toBayan:Stop[]=[hospital,stella,...segment(pasig.slice(0,7),'Ortigas Avenue Extension','Junction',true),
  ['Cainta Junction / Big R','For Parola, confirm the jeep continues toward Puregold and Bonifacio Avenue. For Tropical, use designated crossings to the Felix Avenue side and change rides.',west.at(-1)![2]],
  ...toMarket.slice(0,3).reverse().map(([name,,point]):Stop=>[name,'Confirm Taytay Bayan via Parola, not Tikling.',point])]
const taytayBusStops:Stop[]=[eastJenny,...returnRoad.slice(returnRoad.indexOf(eastJenny)+1),...east,...south,...towardBinangonan]
export const otherServices=[
  service('stella-rtu','tricycle','PROFMATODA',[[stella[0],trikeTip,stella[2]],['RTU Pasig / Maybunga','Confirm the nearest campus entrance.',rtuLink.stops[1][2]]]),
  service('rtu-stella','tricycle','PROFMATODA',[['RTU Pasig / Maybunga','Ask the white PROFMATODA queue for Stella Maris near C. Raymundo.',rtuLink.stops[1][2]],[stella[0],'Walk toward C. Raymundo near TriCity. Confirm the correct loading side before boarding.',stella[2]]]),
  service('jennys-rrcg','bus','RRCG · Taytay / Angono',[[jennys[0],'Ask “Dadaan po ng SM City Taytay?” Confirm the Taytay Highway trip. '+eastJenny[1],access[2]],...taytayBusStops.slice(1)]),
  service('junction-loob','jeep','TAYTAY BAYAN via PAROLA',[
    ['Puregold Cainta / Junction','Look for Taytay Bayan via Parola on the Bonifacio Avenue side. Confirm the loading point and signboard.',[121.11481,14.58556]],
    ['Parola, Cainta','Ask for the permitted stop at Parola.',[121.116,14.5781]],
    ['Taytay Bayan / Rizal Avenue','Confirm the nearest Taytay Bayan stop with the driver.',[121.131,14.5692]]
  ]),
  service('rtu-jennys','tricycle','JRFMTODA',[
    [rtuLink.stops[1][0],'Walk back through the eskinita. Look for a black JRFMTODA tricycle to Jenny’s. '+student,rtuLink.stops[1][2]],
    [jennys[0],home,access[2]]
  ]),
  service('jennys-marikina','jeep','MARIKINA STOPLIGHT',marikina),
  service('jennys-minibus','minibus','MARIKINA STOPLIGHT',marikina),
  // G-Liner riders must confirm the actual terminus.
  service('jennys-gliner','bus','G-Liner · Taytay / Angono',[
    [jennys[0],'Check the G-Liner destination with the conductor. '+eastJenny[1],access[2]],
    ...taytayBusStops.slice(1)
  ]),
  // Only the observed endpoints are eligible. No intermediate FX pickup inferred.
  service('angono-megamall','uv','MEGAMALL',[
    [mall,'Ask for the Megamall FX on the Taytay-bound side of Angono Diversion Road. Confirm seats and drop-off. Origin terminal unconfirmed.',towardTaytay[0][2]],
    ['SM Megamall','Confirm the unloading bay and mall entrance.',[121.0561,14.5851]]
  ])
]
export function riderNotes(route:Route,board:Stop,exit:Stop){
  if(['jennys-gliner','jennys-rrcg','parklea-binangonan'].includes(route.id) && exit[0]==='SM City Taytay')return 'Ask “SM Taytay Highway po?” Antipolo Simbahan rides require a change at Tikling.'
  if(route.id.startsWith('taytay-pasig-palengke') && route.stops.indexOf(board)<route.stops.indexOf(stella) && route.stops.indexOf(exit)>=route.stops.indexOf(stella))return 'Via Tramo toward C. Raymundo. Confirm the trip continues to your stop.'
  const passes=(name:string)=>route.stops.slice(route.stops.indexOf(board),route.stops.indexOf(exit)).some(s=>s[0].startsWith(name))
  if(route.trace && passes('Cainta Junction') && passes('Felix Avenue') && ['demo-1','sample-tropical'].includes(route.id))return 'At Junction, stay aboard for Felix Avenue toward Sta. Lucia.'
  if(['sample-crossing','crossing-minibus'].includes(route.id) && passes('Meralco /'))return 'Via Ortigas Avenue, then Meralco Avenue toward Shaw. Confirm the unloading point before boarding.'
  if(route.id==='parklea-binangonan' && [jennys[0],pasig[4][0]].includes(board[0]) && route.stops.indexOf(exit)>route.stops.findIndex(s=>s[0]==='Tikling'))return fallback
  return ''
}
export function withRoadStops(route:Route):Route{
  const s=route.stops
  const last=s[s.length-1]
  let stops:Stop[]
  switch(route.id){
    case 'taytay-pasig-palengke':stops=[s[0],...toMarket,last];break
    case 'pasig-junction':return service(route.id,'jeep','TAYTAY BAYAN via CAINTA',[s[0],...toBayan])
    case 'sample-tropical':stops=[...towardTaytay,puregold,s[1],market,sm,medical,s[2],...west,...toMall,last];break
    case 'sample-crossing':stops=[...towardTaytay,puregold,s[0],market,sm,medical,tikling,...west,...toIPI,...segment(manila.slice(0,2),"Ortigas Avenue","Meralco Avenue"),...s.slice(-3)];break
    case 'sample-quiapo':stops=[s[0],[mall,'Use the outer exit and ask for the Quiapo-bound bus stop toward Taytay. Confirm with the conductor.',towardTaytay[0][2]],towardTaytay[1],puregold,s[1],market,sm,medical,tikling,...west,...toIPI,...toManila.slice(0,-1),last];break
    case 'tropical-tiangge':stops=[s[0],...toJunction,...east,...south.slice(0,4),last];break
    case 'demo-1':
      stops=[...north.slice(0,3),s[0],medical,tikling,...west,...toMall,tropical,...segment(aurora,'Aurora Boulevard','Cubao'),last]
      return {...route,name:'Cubao via Tikling, Felix Avenue and Marcos Highway',fare_estimate:null,
        stops,points:stops.map(stop=>stop[2])}
    case 'demo-2':stops=[s[0],...segment(aurora,'Aurora Boulevard','Marcos Highway',true),['Tropical / Sta. Lucia','Ask for a Taytay Highway jeep via Tikling.',tropical[2]],...toJunction,...east,...south.slice(0,3)];break
    case 'sierra-junction':stops=[tikling,...west];break
    case 'tikling-sm':stops=south.slice(0,3);break
    case 'parklea-binangonan':case 'parklea-tanay':case 'parklea-simbahan':
      stops=[s[0],s[1],...returnRoad,...east,
        ...(route.id==='parklea-binangonan'?[...south,...towardBinangonan]:[south[0]]),...s.slice(route.id==='parklea-binangonan'?8:6)];break
    case 'tikling-binangonan':stops=[...south,...towardBinangonan,...s.slice(3)];break
    case 'ayala-fx':stops=[s[0],...west,s[3],...toIPI.slice(5),...s.slice(6)];break
    case 'lifehomes-cubao':stops=[s[0],...toIPI.slice(5),...s.slice(2)];break
    case 'sm-east-cubao':stops=[s[0],...toIPI.slice(2),...s.slice(5)];break
    // No new pickup points for limited-stop buses without service-specific evidence.
    default:return route
  }
  return {...route,stops,points:stops.map(stop=>stop[2])}
}
