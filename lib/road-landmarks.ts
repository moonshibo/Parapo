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
  ['STI Ortigas-Cainta / Don Mariano',121.12612,14.58186],
  ['Cainta Junction / Big R',121.11607,14.58603]
]
// Bridge area only. The terminal entrance and alley are not surveyed pins.
const jennys:Reference=['Jenny’s Bridge / Westbank Floodway',121.09282,14.5901]
export const jennyWalk='Walk under Jenny’s Bridge toward the Marikina-bound jeeps. Look for Ligaya or Ayala Malls Feliz signs. Keep walking, then turn right for the JRFMTODA queue on Jenny’s Avenue.'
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
  'puregold taytay':'Puregold Taytay / R.G. Tanchoco',
  'monteverde royale':'Monteverde Royale, Taytay','montevista':'Montevista Heights, Taytay',
  'golden city':'Golden City, Taytay','don mariano':'Don Mariano Subdivision, Cainta',
  'sti cainta':'STI Ortigas-Cainta / Don Mariano','sti ortigas':'STI Ortigas-Cainta / Don Mariano',
  'sm taytay':'SM City Taytay','sm east ortigas':'SM City East Ortigas',
  'sm sta mesa':'V. Mapa','sm santa mesa':'V. Mapa','sm city sta mesa':'V. Mapa',
  'cubao':'SM City Cubao','quiapo':'Isetann / Quiapo','junction':'Cainta Junction / Big R',
  'lifehomes':'Lifehomes / Lucky Gold Plaza','jennys':jennys[0],'jenis':jennys[0],'jennys bridge':jennys[0],'jrfmtoda':jennys[0],'rtu pasig':'RTU Pasig / Maybunga',
  'rizal technological university pasig':'RTU Pasig / Maybunga'
}

function segment(list:Reference[],road:string,toward:string,reverse=false):Stop[]{
  return (reverse?[...list].reverse():list).map(([name,x,y])=>[
    name,road+' toward '+toward+'. Confirm the nearest permitted stop with the crew.',[x,y]
  ])
}
const north=segment(manilaEast,'Manila East Road','Tikling')
const south=segment(manilaEast,'Manila East Road','Angono',true)
const west=segment(ortigas,'Ortigas Avenue Extension','Junction')
const east=segment(ortigas,'Ortigas Avenue Extension','Tikling',true)
const toIPI=segment(pasig,'Ortigas Avenue Extension','IPI')
const toManila=segment(manila.slice(0,4),'Ortigas Avenue','Greenhills')
  .concat(segment(manila.slice(4,6),'Magsaysay Boulevard','Pureza'),segment(manila.slice(6),'Legarda / Recto','Quiapo'))
const [puregold,,market,sm,medical,tikling]=north
const tropical:Stop=['Tropical / Sta. Lucia','Look for Hotel Sogo near the mall. Confirm the Sta. Lucia stop.',[121.10119,14.61807]]
const aurora:Reference[]=[
  ['Katipunan / Aurora Boulevard',121.0732,14.6308],
  ['Anonas / Aurora Boulevard',121.0648,14.6280]
]
const access:Stop=[jennys[0],'Look for the black JRFMTODA tricycles. Confirm the fare and ask “Sa eskinita papuntang RTU Pasig po, puwede?”',[jennys[1],jennys[2]]]
export const rtuLink:Route={
  id:'jennys-rtu',name:'Jenny’s to RTU Pasig',alias:'JRFMTODA',mode:'tricycle',fare_estimate:null,
  stops:[access,['RTU Pasig / Maybunga','Get off at the eskinita for RTU Pasig. Ask the driver to point out the alley, then walk straight a short distance to campus.',[121.09976,14.57309]]],
  points:[access[2],[121.09976,14.57309]]
}
export function withRoadStops(route:Route):Route{
  const s=route.stops
  const last=s[s.length-1]
  let stops:Stop[]
  switch(route.id){
    case 'sample-tropical':stops=[s[0],puregold,s[1],market,sm,medical,s[2],...west,last];break
    case 'sample-crossing':stops=[s[0],market,sm,medical,tikling,...west,...toIPI,...s.slice(-3)];break
    case 'sample-quiapo':stops=[s[0],puregold,s[1],market,sm,medical,tikling,...west,...toIPI,...toManila.slice(0,-1),last];break
    case 'tropical-tiangge':stops=[s[0],...east,...south.slice(0,4),last];break
    case 'demo-1':
      stops=[...north.slice(0,3),s[0],medical,tikling,...west,tropical,...segment(aurora,'Aurora Boulevard','Cubao'),last]
      return {...route,name:'Cubao via Tikling, Felix Avenue and Marcos Highway',fare_estimate:null,
        stops,points:stops.map(stop=>stop[2])}
    case 'demo-2':stops=[s[0],...segment(aurora,'Aurora Boulevard','Marcos Highway',true),['Tropical / Sta. Lucia','Ask for a Taytay Highway jeep via Tikling.',tropical[2]],...east,...south.slice(0,3)];break
    case 'sierra-junction':stops=[tikling,...west];break
    case 'tikling-sm':stops=south.slice(0,3);break
    case 'parklea-binangonan':case 'parklea-tanay':case 'parklea-simbahan':
      stops=[s[0],s[1],...segment(pasig,'Ortigas Avenue Extension','Cainta',true),...east,
        ...(route.id==='parklea-binangonan'?south:[south[0]]),...s.slice(route.id==='parklea-binangonan'?7:6)];break
    case 'tikling-binangonan':stops=[...south,...s.slice(2)];break
    case 'ayala-fx':stops=[s[0],...west,s[3],...toIPI.slice(5),...s.slice(6)];break
    case 'lifehomes-cubao':stops=[s[0],...toIPI.slice(5),...s.slice(2)];break
    case 'sm-east-cubao':stops=[s[0],...toIPI.slice(2),...s.slice(5)];break
    // No new pickup points for limited-stop buses without service-specific evidence.
    default:return route
  }
  return {...route,stops,points:stops.map(stop=>stop[2])}
}
