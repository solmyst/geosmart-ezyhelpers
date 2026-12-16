import snapshot from "./cache.json";
import { db } from "../../db";
const filters = [
  [
    "[railway=station][station=subway]",
    '[railway=station][network~"Namma Metro",i]',
  ],
  [
    '[highway=bus_stop][operator~"BMTC|Bangalore Metropolitan|Bengaluru Metropolitan",i]',
    "[amenity=bus_station]",
  ],
  [
    '[railway~"^(station|halt)$"][station!=subway][network!~"Metro",i][!subway]',
  ],
  ["[amenity=taxi]"],
];
type Point = { lat: number; lon: number; name: string };
const pending = new Map<number, Promise<Point[]>>();
async function load(type: number) {
  const cloud = !!process.env.SUPABASE_URL;
  const old = cloud
    ? (await db("transit_pois?type=eq." + type).catch(() => []))[0]
    : null;
  if (old && Date.now() - Date.parse(old.fetched_at) < 86400000)
    return old.points;
  try {
    const query =
      "[out:json][timeout:15];(" +
      filters[type].map((f) => "nwr" + f + "(12.7,77.2,13.35,77.9);").join("") +
      ");out center;";
    const response = await fetch(
      "https://overpass-api.de/api/interpreter?data=" +
        encodeURIComponent(query),
      {
        next: { revalidate: 86400 },
        headers: {
          "User-Agent": "GeoSmartLocal/1.0 (Bangalore locality prototype)",
        },
        signal: AbortSignal.timeout(4200),
      },
    );
    if (!response.ok) throw Error();
    const { elements, remark } = await response.json();
    if (remark || !elements?.length) throw Error();
    const points = elements.map((e: any) => ({
      lat: (e.center || e).lat,
      lon: (e.center || e).lon,
      name: e.tags?.["name:en"] || e.tags?.name || "",
    }));
    if (cloud)
      await db("transit_pois", {
        type: String(type),
        points,
        fetched_at: new Date().toISOString(),
      }).catch(() => console.warn("Cache write failed"));
    return points;
  } catch {
    if (old) return old.points;
    throw Error();
  }
}
export async function GET(req: Request) {
  const arg = new URL(req.url).searchParams.get("type") || "";
  if (!/^[0-3]$/.test(arg)) return new Response(null, { status: 400 });
  const i = Number(arg);
  if (!pending.has(i))
    pending.set(
      i,
      load(i).finally(() => pending.delete(i)),
    );
  try {
    return Response.json(await pending.get(i));
  } catch {
    const cached = (snapshot as Record<string, Point[]>)[arg];
    if (cached)
      return Response.json(cached, {
        headers: { "X-Snapshot": "16 Dec 2026" },
      });
    return new Response(null, { status: 503 });
  }
}
