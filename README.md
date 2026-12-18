# Parapo

A Filipino commuter MVP for landmark-based, single-ride trips. Next.js 14 App Router, React, TypeScript, Tailwind, Supabase Cloud (Postgres/PostGIS, Auth and Storage), MapLibre GL JS with OpenStreetMap tiles (Leaflet fallback), and next-pwa.

For rail arrival and Ortigas/Crossing traffic availability, data sources, limits and setup, see the [live data assessment](./docs/live-data-assessment.md).

## New: Parklea to Binangonan

The community sample now includes a **BINANGONAN jeep from Parklea / Shaw Crossing** along Ortigas Avenue to Tikling, then Manila East Road past SM City Taytay, Angono, Bilibiran, Balaw-Balaw, Pantok, URS Binangonan, and Binangonan Palengke. It does not continue to Morong. Shared Ortigas stops connect this route with the Antipolo and other Taytay corridors in trip searches.

If no direct Binangonan jeep is loading at Parklea, the planner offers an Antipolo jeep or minibus to Tikling, followed by a jeep with a **BINANGONAN / ANGONO** signboard. The full-screen map shows the selected ride below the map with its signboard, words to say, fare guidance, and progress checkpoints. These routes and map pins are community guidance awaiting local verification; ask the dispatcher or driver to confirm the queue, stop, and fare. The reverse trip has not been added yet.

## Run the sample preview

Use Node.js 22 and run:

```sh
npm install
npm run dev
```

Open http://localhost:3000 and choose **Try Taytay → Cubao**, then **Find my route**. Choose **Compare rides to Tiangge** to try jeepney, tricycle and walking on the same trip. Sample lines and fares are illustrative. When connected to Supabase, live search is the default and the sample view is opt-in.

## Connect Supabase and deploy to Vercel

1. Create a Supabase Cloud project. Run both files in `supabase/migrations/` in filename order via the Supabase SQL Editor on a fresh project. Optionally run `supabase/seed.sql` to create exactly three pending review leads.
2. Copy `.env.example` to `.env.local` for local users and set the two NEXT_PUBLIC values to the Supabase project URL and publishable key. Never put a service-role key in the app.
3. Import this project into Vercel with its Next.js preset and Node.js 22. Set the same two environment variables in Vercel, then deploy over HTTPS.
4. In Supabase Auth URL Configuration, set the Site URL to the Vercel production URL. Allow your local and production URLs for `/suggest` and `/admin`; allow query strings on the suggestion redirect so prefilled trips survive email sign-in. Configure Supabase Auth email delivery for the accounts you plan to test. Ensure that the email template contains the magic-link confirmation URL.
5. Each teammate signs in once through `/suggest` or is created in Supabase Auth. Use the actual account UUID from Supabase Authentication to grant access, then sign in at `/admin`:

```sql
insert into public.reviewers (id) values ('PASTE-ACTUAL-AUTH-USER-UUID')
on conflict do nothing;
```

Add your own account, Henry and Starween individually. The database gates review and storage access by UUID. The pending preview is safe to share with commuters once auth delivery is configured.

## Review and publish

- Submit trips or land­mark/fare/LRT-MRT connection leads from **Suggest a route**. A missing trip such as Taytay → Over the Top, Angono can use landmarks or a map pin. The no-match link carries both endpoints into the form.
- In **Review**, confirm the signboard, boarding side, drop-off, ordered route and fare locally. Optional evidence goes to a private Storage bucket. A Reddit link is a lead that needs review.
- For a confirmed new route, paste the traced LineString coordinates and stop objects. The UI intentionally takes structured coordinates instead of interpreting the commuter’s text. Provide real intermediate path points and stops for production.
- Example shape only: path `[[121.13,14.57],[121.12,14.59]]`; stops `[{"name":"Boarding landmark","landmark":"Near the waiting area","lng":121.13,"lat":14.57},{"name":"Drop-off landmark","landmark":"Beside the entrance","lng":121.12,"lat":14.59}]`.
- Approval of a new route or verified surface connection atomically publishes its path and stops. For fare and landmark reports, apply the correction to the existing record in Supabase and use **Mark as verified** to close the report. Rejected suggestions remain in the review history.
- PostGIS finds paths within 1.2 km of the origin. Results check that boarding and drop-off stops are in travel order and each is within 1.2 km of its respective endpoint. Walking distance and timing are straight-line approximations. The sample preview includes three jeepney routes and one illustrative tricycle option.
- The PWA requires a production build and HTTPS outside localhost. OSM tiles, live search and sign-in require connectivity. No offline tile downloads are configured.

## Taytay review leads

| Lead | Status | Check locally |
| --- | --- | --- |
| SM City Taytay → Cubao | Needs review | [HowToGetTherePH](https://www.reddit.com/r/HowToGetTherePH/comments/1oko5sk/) discusses a possible direct ride and a Rosario transfer alternative. Check boarding, hours, exact route, fare and Cubao drop-off. |
| Cubao → Tikling → SM City Taytay | Needs review | [April 2026 thread](https://www.reddit.com/r/HowToGetTherePH/comments/1sgtjap/) mentions P. Tuazon or the Araneta jeep terminal. [Tikling thread](https://www.reddit.com/r/HowToGetTherePH/comments/1dd8eyj/) mentions a jeep via Tikling. Confirm where each vehicle terminates. |
| SM City Taytay → Taytay Tiangge | Needs review | [Tiangge thread](https://www.reddit.com/r/HowToGetTherePH/comments/1hxwv6w/) mentions Angono/Binangonan-bound jeeps passing the mall before Tiangge. Verify local boarding and signboards. |

The MVP supports jeepney, tricycle, bus, UV, rail, walking and sample transfer suggestions. Community routes and transfer points still need field review. NLP, payments and native wrappers are outside this build.

## Quick acceptance check

- Run `npm run typecheck`, then `npm run build`.
- In sample mode, run Taytay → Cubao and reverse, select walking, and verify the map and driver phrases. Pin destinations and check GPS on HTTPS or localhost.
- In hosted mode, use a regular account to submit a pending suggestion and confirm it cannot approve. Use a reviewer to reject one suggestion and approve another with checked coordinates, then verify search and map from a signed-out session.
- Check installation from a supported browser when served over HTTPS.


## Community route leads for field review

- **SM East Ortigas and Cubao boarding**. SM City East Ortigas is on Ortigas Avenue Extension. The Cubao terminal at the mall is for riders starting near the mall. Westbound Cubao riders at Countryside or De Castro can board the Cubao service along the corridor; Lifehomes riders can use the Lifehomes Cubao queue. From Taytay toward SM East, check CROSSING / SHAW jeep or minibus and QUIAPO RRCG / G-Liner service. Pins, permitted stops, and service frequency need field confirmation. [SM Prime location](https://www.smprime.com/wp-content/uploads/2021/05/SM-Prime-Holdings-Inc._SEC-Form-17-A-2020.pdf) · [OpenStreetMap community route](https://wiki.openstreetmap.org/wiki/Metro_Manila/Jeepney_and_UV_Express_routes)
- **Tikling to Sierra Valley**. Riders suggest a westbound I.P.I. or Crossing jeep, or a Quiapo or Greenhills bus along Ortigas Avenue Extension. Verify the unloading point and pedestrian entrance. [Rider discussion](https://www.reddit.com/r/HowToGetTherePH/comments/1x7hocw/)
- **Tikling to Robinsons Cyberscape Gamma**. A rider suggests a Crossing or Megamall service via Meralco Avenue, alighting near Onyx and walking. Verify the signboard and which services actually use Onyx. [Rider discussion](https://www.reddit.com/r/HowToGetTherePH/comments/1xesb65/)
- **BGC to SM Taytay via Tikling**. A rider describes a Metrolink bus toward Robinsons Antipolo from C5 near Hotel 101 Fort. Verify the loading side and the onward service from Tikling to SM Taytay. [Rider discussion](https://www.reddit.com/r/HowToGetTherePH/comments/1xcd9jl/)


## Local coverage and optional live services

The sample planner works without credentials. To enable Supabase on this PC, apply the two SQL migrations in order in the intended project, copy .env.example to .env.local, enter the public URL and publishable key, and restart Next.js. The map badge switches to Verified routes. A fresh database needs a reviewed route with ordered stops before a live search can match it. Sample geometry is approximate.

Place search combines known landmarks with Photon / OpenStreetMap results in the greater Manila area. Select the intended result or pin a location. A nearby route line can suggest a corridor. The step-by-step itinerary requires ordered boarding and drop-off stops.

Selected jeep, bus, and UV lines request road-following geometry through the server. The response is cached for one day and follows the route's existing ordered waypoints; it does not verify that a vehicle actually uses every road. If routing is unavailable or a waypoint is too far from a road, the line stays dashed and marked approximate. Configure `OSRM_ROUTE_URL` with a hosted or self-hosted OSRM Route endpoint for production. The public FOSSGIS endpoint is a development fallback with a [restricted use policy](https://routing.openstreetmap.de/about.html). Tricycle and TODA coverage needs separate verified terminal, service-area, and path data and is not included in this change.

Optional rail integration accepts an operator-authorized combined GTFS-Realtime feed at RAIL_GTFS_RT_URL. Use a rail-only feed. Set RAIL_MARIKINA_STOP_ID, RAIL_WESTBOUND_ROUTE_ID and RAIL_WESTBOUND_DIRECTION_ID from that feed's matching static GTFS. The station card shows predictions for that platform and direction. Vehicle coordinates appear as purple dots on the MapLibre map. The endpoint caches upstream requests for 20 seconds and drops observations older than two minutes. Without a feed, the transfer itinerary works and the train arrival displays as unavailable.

## Rail station routing

Both sample and Supabase modes include LRT-1, LRT-2, and MRT-3 station data. The planner considers stations in travel order, uses the exact boarding station if the origin is within 80 m, and minimizes the combined distances to boarding and from the exit. Station pins and track lines are approximate. Walking distance is straight-line and varies by entrance. Try LRT-2 Marikina–Pasig to Isetann Cinerama to check that Parapo selects Recto.

Before public launch, set PROJECT_OPERATOR_NAME and PRIVACY_CONTACT_EMAIL to the responsible operator and monitored inbox, apply migration 202612030003 and allow the /privacy auth redirect. Assign an operator to check account_deletion_requests in Supabase, review submissions and private evidence for personal data, remove or transfer owned storage objects, delete the auth account, and confirm fulfillment with the requester. Review hosting log and backup retention and any dashboard-enabled analytics before publishing the privacy notice.
