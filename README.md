# GeoSmart | EzyHelpers

[Open the live prototype](https://geosmart-ezyhelpers-pi.vercel.app)

A Bangalore sourcing map built with Next.js 14 App Router, strict TypeScript, React Leaflet, Leaflet and Tailwind 3. See [product decisions](PRD.md) and the [field guide](GUIDE.md).

## Run locally

Use Node 22 and npm. Run `npm ci`, then `npm run dev -- -H 127.0.0.1`. Open http://127.0.0.1:3000. For a production check use `npm run build && npm start -- -H 127.0.0.1`. No credentials required. Internet access is needed for tiles and fresh transit data. Searches and selections stay in the browser. Tile providers receive map tile requests. Transit requests cover the same city box for every user.

## Optional Supabase

1. Create a dedicated empty project. Run [setup.sql](setup.sql) once in SQL Editor. Check for 15 localities and 20 apartments. The script uses coordinates named lat and lon, a locality foreign key, derived counts and one JSON array per transit layer to avoid row pagination. RLS allows public reads. Only use sample data.
2. Set SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY in .env.local at the project root. For the two key variables, use the project’s publishable and secret keys respectively. Legacy anon and service role JWTs also work. Keep the service key server-only. Restart Next. Check the directory footer for Supabase.
3. Toggle a layer. A successful fresh Overpass response should upsert transit_pois. Types 0–3 follow the toolbar order. The server checks a 24-hour cache, coalesces concurrent requests and uses older data on failure. Local mode uses Next fetch caching and a per-tab memory cache. If live fetch fails without a database cache, the route checks the bundled OSM extract. Unavailable layers show a retry message.

## Future deployment

Review distribution permissions and dependency updates before publishing. Push source excluding secrets to GitHub. Import into Vercel as Next.js with this directory as root, use Node 22 and add the three server variables if using Supabase. Build and verify a preview on desktop and phone before sharing. Check map tiles, search DNR, both nearby localities, all four toggles and Reset. No authentication is included.

## Credits

Sample records come from the supplied assignment. Map and transit data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The transit extract in app/api/transit/cache.json is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) and contains names and coordinates from Overpass (maps.mail.ru mirror, 16 December 2026). Standard OSM raster tiles replace CARTO Light because the latter returned key-required images in testing. Review [tile usage](https://operations.osmfoundation.org/policies/tiles/) before scaling.

OpenAI Codex assisted with extracting seed rows, implementing the map and cache, browser checks and drafting the product notes.

## Repeatable checks

With Google Chrome installed, run `npx playwright install webkit`, start the app, then run `npm test` in another terminal. To test another deployment use `TEST_URL=https://your-host npm test`. Tests exercise 1360 and 375 px layouts, touch selection, keyboard search, proximity, pincode visibility, reset and a simulated transit outage. WebKit emulation does not establish physical iPhone compatibility.

## Verify the production database

Scroll to the bottom of the directory and check for **Supabase**. **Sample fallback** means the cloud read failed. For this dataset, expect 15 localities and 20 apartments. A successful map load alone cannot confirm connectivity because the seed data is also bundled. Transit snapshots are stored by layer with a UTC timestamp and retain the supplied OSM coverage limits.
