import type {Point, Route, Stop} from './planner'

type Station = [name: string, lng: number, lat: number]

const lines: Record<string, Station[]> = {
  'LRT-1': [
    ['Fernando Poe Jr.',121.0191,14.6573], ['Balintawak',121.0038,14.6575],
    ['Monumento',120.9837,14.6541], ['5th Avenue',120.9835,14.6443],
    ['R. Papa',120.9822,14.6360], ['Abad Santos',120.9815,14.6305],
    ['Blumentritt',120.9822,14.6226], ['Tayuman',120.9822,14.6168],
    ['Bambang',120.9820,14.6111], ['Doroteo Jose',120.9818,14.6055],
    ['Carriedo',120.9814,14.5990], ['Central Terminal',120.9816,14.5928],
    ['United Nations',120.9843,14.5826], ['Pedro Gil',120.9882,14.5766],
    ['Quirino',120.9915,14.5703], ['Vito Cruz',120.9947,14.5635],
    ['Gil Puyat',120.9971,14.5543], ['Libertad',120.9985,14.5477],
    ['EDSA',121.0000,14.5387], ['Baclaran',120.9987,14.5343],
    ['Redemptorist–Aseana',120.9942,14.5264], ['MIA Road',120.9918,14.5196],
    ['PITX',120.9920,14.5108], ['Ninoy Aquino Avenue',120.9928,14.5009],
    ['Dr. Santos',120.9931,14.4858],
  ],
  'LRT-2': [
    ['Recto',120.983403,14.603497], ['Legarda',120.9926,14.6008],
    ['Pureza',121.0050,14.6010], ['V. Mapa',121.0171,14.6041],
    ['J. Ruiz',121.0260,14.6106], ['Gilmore',121.0341,14.6135],
    ['Betty Go-Belmonte',121.0421,14.6181], ['Araneta Center–Cubao',121.0524,14.6228],
    ['Anonas',121.0648,14.6280], ['Katipunan',121.0732,14.6308],
    ['Santolan',121.0859,14.6222], ['Marikina–Pasig',121.10065,14.62044],
    ['Antipolo',121.1311,14.6256],
  ],
  'MRT-3': [
    ['North Avenue',121.0321,14.6510], ['Quezon Avenue',121.0385,14.6426],
    ['GMA–Kamuning',121.0459,14.6333], ['Araneta Center–Cubao',121.0508,14.6193],
    ['Santolan–Annapolis',121.0568,14.6079], ['Ortigas',121.0569,14.5878],
    ['Shaw Boulevard',121.0537,14.5813], ['Boni',121.0502,14.5737],
    ['Guadalupe',121.0454,14.5670], ['Buendia',121.0348,14.5542],
    ['Ayala',121.0283,14.5480], ['Magallanes',121.0193,14.5420], ['Taft Avenue',121.0012,14.5386],
  ],
}

export const stationName = (stop: string) => stop.replace(/^(?:LRT-[12]|MRT-3)\s+/, '')

export const railRoutes: Route[] = Object.entries(lines).flatMap(([line, stations]) => {
  const stops = stations.map(([name,lng,lat]): Stop => [line+' '+name, 'Use the station entrance and designated pedestrian crossings.', [lng,lat] satisfies Point])
  return [stops,[...stops].reverse()].map((ordered,index) => {
    const terminal = (index ? stations[0] : stations[stations.length-1])[0]
    return {id:line.toLowerCase()+'-'+index,name:line+' toward '+terminal,alias:terminal,
      mode:'rail',fare_estimate:null,points:ordered.map(stop=>stop[2]),stops:ordered}
  })
})

export const railPlaces = [
  ...railRoutes.filter((_,index)=>index%2===0).flatMap(route=>route.stops.map(([name,description,point])=>({name,description,point}))),
  {name:'Isetann Cinerama / Isetann Quiapo',description:'Mall near LRT-2 Recto.',point:[120.98427,14.603] as Point},
]
