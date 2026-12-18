# Live rail arrivals and road traffic assessment

Checked 5 December 2026 for ParaPo's Metro Manila coverage.

## Decision

| Need | What is available | ParaPo action |
| --- | --- | --- |
| MRT-3, LRT-1 and LRT-2 train arrivals | GTFS Realtime is a suitable format, but this review did not find a public, reusable operator feed with station IDs and permission for ParaPo. Some commuter apps show rider-shared positions or timetable predictions; those are distinct from operator telemetry. | Keep live arrivals unavailable until an authorized feed and matching static GTFS are obtained. Do not turn headways or rider reports into an unqualified “live” ETA. |
| Ortigas / Crossing congestion | TomTom's Flow Segment Data API returns current and clear-road speed, confidence and closure for the road nearest a point. It requires an API key. | Sample four named corridor points server-side, show the source and check time, and explicitly label them nearby road readings rather than jeep ETAs. |
| Google Maps traffic | Google provides a traffic layer and traffic-aware route segments in its Maps platform, with API key, billing and regional availability. | Do not copy its traffic data onto ParaPo's OpenStreetMap/MapLibre view. A future Google Maps implementation would need its own map, costs and terms review. |
| Waze traffic | Waze offers a Live Map link or embed. Machine-readable traffic data is provided to approved Waze for Cities partners under their agreement. | Link to the Waze Live Map for a second opinion. Do not scrape its UI or treat a link as an API integration. |

## What was implemented

- `/api/traffic` makes four TomTom requests for Shaw Crossing, Rosario, Cainta Junction and Tikling when `TOMTOM_TRAFFIC_KEY` is present. It returns `not_configured` otherwise. The key stays on the server.
- The full-screen trip panel shows nearby road speeds and a simple slowdown label derived from `currentSpeed / freeFlowSpeed`: under 0.4 is **Heavy slowdown**, under 0.7 is **Slow**, otherwise **Moving**. A reported closure overrides this label; confidence below 0.5 becomes **Limited data**. These thresholds are ParaPo display heuristics, not TomTom or Google traffic classes.
- Both map renderers reveal the selected ride from boarding point to drop-off, leg by leg. Reduced-motion settings show the complete line immediately. The route geometry is still illustrative and the animation does not imply live vehicle movement.
- Finishing the final checkpoint displays the requested vigilance reminder and an Exit map action.

## Cost and accuracy gates

The [TomTom price list](https://docs.tomtom.com/pricing) currently lists 20,000 free monthly requests for Traffic Flow API Segment Data. Four points refreshed every ten minutes would be **17,280 requests per 30 days** if all users share one effective cache and the panel stays active continuously. Multiple server instances, cache misses, testing and other use can raise the count; monitor usage and set a budget or quota before enabling the key. The current endpoint uses a ten-minute Next.js fetch cache, which should be validated on the chosen host.

Each TomTom response describes the closest mapped road fragment. Check that the returned coordinates actually match the intended direction and segment around Shaw, Rosario, Junction and Tikling. Compare readings with observed conditions during peak and quiet periods before using them to rank trips. Road speed alone cannot predict jeep arrival, boarding wait, queue length or total travel time. A future route ETA needs road-matched route geometry, direction-specific segments, dwell and transfer times, and field validation.

For rail, request a licensed GTFS Realtime TripUpdates or VehiclePositions feed from each operator, plus its matching static GTFS stop, route, direction and trip IDs. Verify update freshness and platform direction against station displays over several days before showing an ETA. ParaPo's current `/api/rail` adapter supports one configured westbound LRT-2 station; it is not a verified all-line feed. A third-party rider-shared service needs an explicit data agreement and a “rider reported” label if integrated.

## Sources

- [GTFS Realtime overview](https://developers.google.com/transit/gtfs-realtime)
- [TomTom Flow Segment Data](https://docs.tomtom.com/traffic-api/documentation/tomtom-maps/v1/traffic-flow/flow-segment-data) and [pricing](https://docs.tomtom.com/pricing)
- [Google Maps traffic layer](https://developers.google.com/maps/documentation/javascript/trafficlayer), [traffic-aware routes](https://developers.google.com/maps/documentation/routes/traffic_on_polylines), [billing](https://developers.google.com/maps/documentation/javascript/usage-and-billing) and [service-specific terms](https://cloud.google.com/maps-platform/terms/maps-service-terms)
- [Waze partner data access](https://support.google.com/waze/partners/answer/13458165?hl=en) and [deep links](https://developers.google.com/waze/deeplinks)
- [Trains.ph's description of rider-shared versus schedule-predicted trains](https://trains.ph/)
