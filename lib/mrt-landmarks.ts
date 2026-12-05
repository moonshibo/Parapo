export const mrtLandmarks:Record<string,string> = {
  'North Avenue':'TriNoma, Solaire Resort North, Vertis North, SM City North EDSA, Quezon City Science High School, Veterans Memorial Hospital',
  'Quezon Avenue':'Eton Centris, Centris Station, Centris Walk, ABS-CBN, Quezon Memorial Circle, DILG-NAPOLCOM, PAGASA Complex, Power Center, NGCP, TransCo, NPC, Office of the Ombudsman, Court of Tax Appeals, Lung Center of the Philippines, UP Diliman, University of the Philippines Diliman, UP-Ayala Land Technohub, Philippine Science High School, Triangle Park, Bantayog ng mga Bayani',
  'GMA-Kamuning':'GMA Network Center, Timog Avenue, Philippine Heart Center, East Avenue, Land Transportation Office (LTO), DPWH Quezon City 2nd District Engineering Office, Philippine Statistics Authority (PSA), Sacred Heart Parish Shrine',
  'Araneta Center-Cubao':'Smart Araneta Coliseum, Farmers Plaza, Gateway Mall, Ali Mall, Aurora Tower, Art in Island, Cubao Expo, Manhattan Garden City, Manhattan Parkway, Victory Liner, Five Star, Bicol Isarog, Partas',
  'Santolan-Annapolis':'Camp Crame, Camp Aguinaldo, Greenhills Shopping Center, Promenade Mall',
  'Ortigas':'Robinsons Galleria, EDSA Shrine, Department of Migrant Workers (DMW, POEA), Securities and Exchange Commission (SEC), SM Megamall, The Podium, Saint Pedro Poveda College, Meralco Theater, The Medical City',
  'Shaw Boulevard':'Shangri-La Plaza, Starmall EDSA-Shaw, Greenfield District, Greenfield Pavilion, SM Megamall, Ortigas Center, Department of Education, University of Asia and the Pacific, San Miguel Corporation Building, PhilSports Arena, Ynares Sports Arena, Wack Wack Golf and Country Club, PCSO Main Office',
  'Boni':'Robinsons Forum, Pioneer Center, Robinsons Cybergate, SMDC Light Residences, Light Mall, Go Hotels Mandaluyong, Victor R. Potenciano Medical Center, GA Twin Towers, TV5 Media Center, Pioneer Woodlands, Paragon Plaza, Philippine Red Cross National Headquarters, Globe Telecom Plaza, Rizal Technological University',
  'Guadalupe':'Power Plant Mall, Rockwell Center, Guadalupe Ferry, Guadalupe Shopping Center, Guadalupe Public Market, Our Lady of Guadalupe Minor Seminary, San Carlos Seminary, Nuestra Señora de Gracia Church, Guadalupe Church, Guadalupe Nuevo Cloverleaf Park, University of Makati, Makati City Hall',
  'Buendia':'Petron Megaplaza, Department of Trade and Industry (DTI), Century City Mall, Metrobank Plaza, Development Bank of the Philippines',
  'Ayala':'Glorietta, SM Makati, Greenbelt, Philippine National Bank Building, Ayala Triangle Gardens, Philippine Stock Exchange, Manila Peninsula, G.T. International Tower, Rufino Pacific Tower, RCBC Plaza, BPI, China Bank, Citibank, Shangri-La Hotel',
  'Magallanes':'Pasong Tamo, San Lorenzo Place Mall, Dasmariñas Village, Ecology Village, Alphaland Southgate Mall, Assumption College San Lorenzo, Colegio San Agustin Makati, Don Bosco Technical Institute Makati, Embassy of India',
  'Taft Avenue':'SM Mall of Asia (MOA), Department of Foreign Affairs (DFA), Ninoy Aquino International Airport (NAIA), National Shrine of Our Mother of Perpetual Help'
}
export function stationLandmarkMatch(station:string,query:string){
  const list=station.startsWith('MRT-3 ')?mrtLandmarks[station.slice('MRT-3 '.length).replace(/[–—]/g,'-')]:undefined
  return query.trim().length>=2 && !!list?.toLowerCase().includes(query.trim().toLowerCase())
}

