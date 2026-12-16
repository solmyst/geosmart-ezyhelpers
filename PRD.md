# GeoSmart · Product decisions

## Decision to support

During a call, an agent needs to decide whether to ask about a commute. In the field, an agent needs to pick the next apartment to visit. Both decisions start with a locality, but the caller often knows only a building name. Keep both entry points visible. Sort the directory by the number of listed apartments so a field agent can start with the largest group.

## Acceptance checks

- Starting from Bangalore, search “DNR” without submitting. Selecting DNR Springleaf opens its coordinates at zoom 16, with Koramangala selected. BTM Layout and HSR Layout should both be nearby.
- Selecting Whitefield lists seven apartments. An empty locality must remain selectable. Zero means no sample records.
- At zoom 13 the agent can read a locality pincode. The map groups overlapping locality counts at city scale and shows individual buildings at 16.
- An agent can compare any combination of four transit layers. A failed upstream call should leave search working. Reset clears filters, selection and results.
- Pilot targets are a usable map within three seconds on 4G and transit within five seconds. Validate with cold loads and timeouts on physical phones before claiming performance.

## Assumptions and trade-offs

Use Leaflet's spherical distance between representative points and include the 3.5 km boundary. This resolves the brief’s conflicting distance descriptions in favour of its worked Haversine definition. The cutoff sits near the low end of the suggested 3–5 km range, keeping call lists short. It can miss neighbours across large localities and overstate access across barriers. Ask the helper about a practical route before shortlisting. Compare agent decisions at 3, 3.5 and 5 km in a pilot.

Keep supplied locality assignments even where a pin is distant from its assigned centre. For example, Prestige Lakeside Habitat counts toward Whitefield. Reassigning automatically could move a record to the wrong team. Confirm outliers with a data owner in a real sprint.

No helper data, live-in logic, route optimisation, real-time arrivals or login. Direct access works for a sample demo. Require authentication and access review before introducing private records.

## Pilot and scale

Observe five callers and five field agents locating an address and choosing a second area. Target at least nine of ten completing both tasks unaided within a minute. Record time and incorrect locality choices separately. Review incorrect choices before expanding coverage.

At 10× volume, index apartments by locality once, paginate search on the server with an indexed name query, and request transit points by viewport. Move proximity queries to a spatial index if measured latency warrants it. In a real sprint, validate pins first, then test road travel estimates against actual trips.
