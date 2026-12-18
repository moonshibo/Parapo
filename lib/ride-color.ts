import type {Mode} from './planner'
export const rideColor=(mode:Mode)=>({
  minibus:'#935424',rail:'#6554ac',bus:'#a9622a',uv:'#87622c',jeep:'#256b55',tricycle:'#226487'
})[mode]
