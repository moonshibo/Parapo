# Directional boarding in the community guide

The release covers selected routes between Rizal, Pasig, Quezon City and Manila. A stop represents a landmark area. Confirm the legal loading side, operating hours and actual service with a driver or dispatcher. The guide has no vehicle tracking or live bay availability.

## What the planner checks

1. Use the device fix, pinned location or named neighborhood as the origin. A neighborhood coordinate is only an area reference.
2. Search services with a boarding point and a later exit within 1,200 m of the respective ends. The planner checks the order on each service, also for travel in reverse. Two lines crossing on the map do not establish a transfer.
3. Check one change of vehicles with at most 400 m between mapped stops. Penalize long approaches, reject backtracking past the destination and keep rail options. Estimates use straight-line distances. A wall, river, subdivision gate or one-way street can change the actual journey.
4. The rider can choose another reachable landmark on the selected service without changing the original start. The map clips the trip to the chosen boarding and alighting points.
5. Missing road routing returns approximate geometry between route landmarks. Solid road geometry requires a configured OSRM_ROUTE_URL. A car routing result is still only a guide to a public vehicle's path.

## Evidence and gaps

- [Puregold Taytay](https://mapcarta.com/W29086169) is the Avenida Tanchoco site. Distinguish it from Puregold Jr. [Taytay discussion](https://www.reddit.com/r/taytayrizal/comments/1vy1jp3/) and [Bagong Palengke](https://www.reddit.com/r/HowToGetTherePH/comments/1f4u7a4/) describe the Manila East Road corridor. Verify each signboard and pickup side near Puregold.
- [SM Taytay](https://www.reddit.com/r/HowToGetTherePH/comments/1ppke20/), [Sierra Valley](https://www.reddit.com/r/HowToGetTherePH/comments/14gpiqw/), [Felix Avenue and Marcos Highway](https://www.reddit.com/r/HowToGetTherePH/comments/1h13p80/) and [Anonas](https://www.reddit.com/r/commutersph/comments/1nk5z0g/) inform the Cubao example. [Riders disagree on direct availability](https://www.reddit.com/r/HowToGetTherePH/comments/1niiqg1/). Confirm the Cubao sign or transfer from Tropical to LRT-2.
- [Pasig City](https://pasigcity.gov.ph/news-and-releases/inagurasyon-ng-major-improvements-ng-tricycle-terminal-sa-jennys-avenue-westbank-floodway-sa-barangay-rosario-385) confirms JRFMTODA on Jenny’s Avenue, Westbank Floodway. The [bridge](https://mapcarta.com/W1155133990) represents the transfer area. A regular commuter described the walk underneath toward the Marikina-bound jeeps, right turn to black tricycles and short walk from the eskinita. The exact bay and alley are unpinned. The separate Tramo route is unverified.
- Neighborhood pins via OpenStreetMap and Mapcarta cover [Monteverde Royale](https://mapcarta.com/N255071081), [Montevista Heights](https://mapcarta.com/W230219499) and [Golden City](https://mapcarta.com/W237193506). The nearest road by distance may be inaccessible. Test with a pin at each actual exit.
- Other geographic references include [Tikling](https://mapcarta.com/N2441321075), [STI](https://mapcarta.com/W610786030), [Junction](https://mapcarta.com/N13307483805), [Lucky Gold](https://mapcarta.com/W30756083), [IPI](https://mapcarta.com/N10273071048), [Greenhills](https://mapcarta.com/N3257510808), [V. Mapa](https://mapcarta.com/N13257264438) and [Legarda](https://mapcarta.com/N7900794513). Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

## Adding a corridor

Record the direction, vehicle, signboard, ordered landmarks, pickup side, restrictions, source and observation date. Confirm that each service permits boarding and alighting before promoting it to verified data. Add sequences in lib/road-landmarks.ts only to the corresponding service and direction. Keep limited-stop services separate. Never use a user's private GPS history to create a public stop. Add forward, reverse and unrelated-route regressions in tests/landmark-routing.cjs.

## Angono, Muzon and Jenny’s

- Approximate [SM Center Angono](https://mapcarta.com/W261385828) and [Muzon](https://mapcarta.com/W656905567) references support directional boarding. [Parklea rider report](https://www.reddit.com/r/HowToGetTherePH/comments/17uw79v/) and [Quiapo bus report](https://www.reddit.com/r/HowToGetTherePH/comments/1h70eif/) supplement local observations. The Megamall FX has an observed boarding area at SM only. Do not infer its original terminal.
- For selected services, project a pin onto a named, ordered road section within 160 m only if the estimated access saves at least 140 m over a recorded landmark. The section must be under 2 km. These are schematic lines, not surveyed curbs. No projected reference is persisted or submitted to the road routing endpoint. A projected point is never a transfer stop generated from an intersection.
- Commuter observations cover the approximately five-minute approach to JRFMTODA, ₱17 student fare, return walk and crowding at Jenny’s, Lifehomes and Tikling. Neither seat availability nor the fare is a live feed. The Tikling contingency is guidance only for a return journey that would need a second transfer.
- [Jenny’s to Ligaya](https://www.reddit.com/r/Pasig/comments/1wbb5we/), [Feliz](https://www.reddit.com/r/HowToGetTherePH/comments/1jxy9yf/) and [Marikina Stoplight](https://www.reddit.com/r/Marikina/comments/1p8u2i6/) inform the northbound guide. Reference locations via OpenStreetMap include [Ligaya](https://mapcarta.com/N4243416390), [Feliz](https://mapcarta.com/N13200873601) and the [Sports Park area](https://mapcarta.com/N14132578207). Ask the crew which stop they serve.

## Felix Avenue, Junction and Crossing

The approximate paths in lib/corridor-traces.ts use ordered historical stop coordinates from [Sakay's Philippine GTFS archive](https://github.com/sakayph/gtfs). PUJ1314 supplies Manila East Road through Shaw, PUJ2496 supplies Felix and Aurora, and PUJ2586 supplies the Cainta to Taytay Bayan segment. Routes combine these sections with local observations. Reverse paths share an approximate centerline. They do not describe lane geometry or establish current service. Long traces remain approximate on the map. Board and exit candidates use distance along the trace before ranking. Only explicitly listed road sections support temporary access estimates.

On Felix heading to Parola or Bayan, prefer the Junction transfer via the footbridge toward [Puregold Cainta](https://mapcarta.com/N13307483804). A short approach to Puregold is allowed for riders already near Junction. The Crossing trace proceeds toward Meralco Avenue and Shaw. No Galleria or Cyberscape Beta stop is inferred.

## RTU Pasig and the Tramo corridor

- Local rider reports identify black JRFMTODA for Jenny’s and white PROFMATODA for Stella Maris. See [RTU via Stella Maris](https://www.reddit.com/r/HowToGetTherePH/comments/1ckw6ih) and [return rides](https://www.reddit.com/r/Pasig/comments/1wvpkdp/). The Stella Maris pin represents the approach from C. Raymundo. The walk time is anecdotal. Neither the exact queue nor the current fare is verified.
- [Tramo reports](https://www.reddit.com/r/HowToGetTherePH/comments/1yauz27/) support tricycles around Burger King but do not establish a direct campus service. Do not conflate the queue with Jenny’s.
- Historical PUJ2585 and PUJ2586 stop sequences inform the two directions of the Cainta via Tramo route. Current turns, loading bays, and short trips may vary. The minibus shares the indicative jeep corridor based on local observation.
- Jenny’s to SM City Taytay uses rider-reported G-Liner, RRCG or Binangonan service. Confirm the individual trip serves SM Taytay Highway. An Antipolo sign alone does not indicate SM Taytay service.
