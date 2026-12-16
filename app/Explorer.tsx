"use client";
import { useState, useEffect, useRef } from "react";
import { MapContainer, TileLayer } from "react-leaflet";
import L from "leaflet";
import {
  MapPinned,
  Search,
  RotateCcw,
  TrainFront,
  Bus,
  TramFront,
  Car,
  ChevronRight,
  ArrowLeft,
  Building2,
  MapPin,
  X,
  LoaderCircle,
  List,
  Plus,
  Minus,
} from "lucide-react";
import type sample from "./sample.json";
type Data = typeof sample;
type Place = Data["localities"][number];
type Apt = Data["apartments"][number];
type Coord = { lat: number; lon: number };
const pos = (p: Coord): L.LatLngTuple => [p.lat, p.lon];
const radius = 3.5;
const km = (a: Coord, b: Coord) => L.latLng(pos(a)).distanceTo(pos(b)) / 1000;
const bounds: L.LatLngBoundsExpression = [
  [12.7, 77.2],
  [13.35, 77.9],
];
const layers = ["Metro", "BMTC", "Railway", "Auto / Cab"];
const colors = ["#743bc5", "#10805f", "#c63847", "#ad6007"];
const mobile = () => innerWidth < 768;
function safe(s: string) {
  const el = document.createElement("span");
  el.textContent = s;
  return el.innerHTML;
}
export default function Explorer({
  data,
  source,
}: {
  data: Data;
  source: string;
}) {
  const { localities, apartments } = data;
  const homes = (l: Place) =>
    apartments.filter((a) => a.locality === l.locality);
  const places = [...localities].sort(
    (a, b) =>
      homes(b).length - homes(a).length || a.locality.localeCompare(b.locality),
  );
  const [map, setMap] = useState<L.Map | null>(null),
    [loc, select] = useState<Place>(),
    [apt, pick] = useState<Apt>(),
    [sheet, show] = useState(false),
    [q, query] = useState(""),
    [active, setActive] = useState<number[]>([]),
    [busy, setBusy] = useState<number[]>([]),
    [error, warn] = useState(""),
    [zoom, Z] = useState(10);
  const [revision, refresh] = useState(0);
  const dated = useRef<Record<number, string>>({});
  const cache = useRef<Record<number, (Coord & { name: string })[]>>({});
  const requests = useRef<Record<number, AbortController>>({});
  const near = loc
    ? places
        .filter((p) => p !== loc && km(p, loc) <= radius)
        .sort((a, b) => km(a, loc) - km(b, loc))
    : [];
  function focus(l: Place, a?: Apt) {
    select(l);
    refresh((v) => v + 1);
    pick(a);
    show(true);
    query("");
    map?.closePopup();
    const z = a ? 16 : 13;
    if (map) {
      const offset = mobile() ? L.point(0, innerHeight * 0.19) : L.point(0, 0);
      map.setView(
        map.unproject(map.project(pos(a || l), z).add(offset), z),
        z,
        { animate: false },
      );
    }
  }
  function openApt(a: Apt) {
    focus(
      places.find((l) => l.locality === a.locality)!,
      a,
    );
  }
  function home() {
    Object.values(requests.current).forEach((c) => c.abort());
    requests.current = {};
    setBusy([]);
    setActive([]);
    warn("");
    select(undefined);
    pick(undefined);
    query("");
    show(false);
    map?.closePopup();
    map?.fitBounds(bounds, { animate: false });
  }
  async function toggle(i: number) {
    warn("");
    if (active.includes(i)) {
      setActive((v) => v.filter((x) => x !== i));
      requests.current[i]?.abort();
      return;
    }
    setActive((v) => [...v, i]);
    if (cache.current[i]) return;
    const controller = (requests.current[i] = new AbortController());
    setBusy((v) => [...v, i]);
    try {
      const r = await fetch("/api/transit?type=" + i, {
        signal: controller.signal,
      });
      if (!r.ok) throw Error();
      dated.current[i] = r.headers.get("X-Snapshot") || "";
      cache.current[i] = await r.json();
    } catch {
      if (!controller.signal.aborted) {
        warn("Transit data unavailable — try again.");
        setActive((v) => v.filter((x) => x !== i));
      }
    } finally {
      if (requests.current[i] === controller) {
        delete requests.current[i];
        setBusy((v) => v.filter((x) => x !== i));
      }
    }
  }
  useEffect(() => {
    if (!map) return;
    const g = L.layerGroup().addTo(map);
    function draw() {
      const m = map!;
      g.clearLayers();
      const z = m.getZoom();
      Z(z);
      function pin(
        p: Coord,
        caption: string,
        html: string,
        cls: string,
        click?: () => void,
      ) {
        const marker = L.marker(pos(p), {
          title: caption,
          icon: L.divIcon({
            className: "symbol " + cls,
            html,
            iconSize: [0, 0],
          }),
          riseOnHover: true,
        }).addTo(g);
        const el = marker.getElement()!;
        el.setAttribute("aria-label", caption);
        el.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            e.stopPropagation();
            marker.fire("click");
          }
        };
        if (click) marker.on("click", click);
        return marker;
      }
      if (loc)
        L.circle(pos(loc), {
          radius: radius * 1000,
          color: "#3076ed",
          weight: 1.5,
          dashArray: "6 6",
          fillOpacity: 0.055,
          interactive: false,
        }).addTo(g);
      const groups: Place[][] = [];
      for (const p of places) {
        const group =
          z < 13 &&
          !loc &&
          groups.find(
            ([a]) => m.project(pos(a), z).distanceTo(m.project(pos(p), z)) < 33,
          );
        if (group) group.push(p);
        else groups.push([p]);
      }
      for (const group of groups) {
        const p = group[0];
        if (group.length > 1) {
          const count = group.reduce((total, l) => total + homes(l).length, 0);
          const label =
            group.length + " localities · " + count + " apartments · Zoom in";
          pin(p, label, "<b>" + count + "</b>", "cluster", () =>
            m.fitBounds(group.map(pos), { padding: [45, 45], maxZoom: 13 }),
          ).bindTooltip(label);
          continue;
        }
        const n = homes(p).length;
        const label =
          p.locality +
          " · " +
          n +
          " apartments" +
          (z >= 13 ? " · " + p.pincode : "");
        const marker = pin(
          p,
          label,
          "<b>" +
            n +
            "</b>" +
            (z >= 13
              ? "<span>" +
                safe(p.locality) +
                " · " +
                safe(p.pincode) +
                "</span>"
              : ""),
          p === loc ? "chosen" : near.includes(p) ? "near" : "",
          () => focus(p),
        );
        marker.bindTooltip(safe(label), { direction: "top", offset: [0, -16] });
        if (p === loc) marker.setZIndexOffset(900);
      }
      if (z >= 16 || apt)
        for (const a of apartments) {
          if (z < 16 && a !== apt) continue;
          const marker = pin(a, a.name, "<b>▥</b>", "house", () => openApt(a));
          if (a === apt) {
            marker.setZIndexOffset(1500);
            marker
              .bindPopup(
                "<strong>" +
                  safe(a.name) +
                  "</strong><br>" +
                  safe(a.locality) +
                  "<br>" +
                  a.lat.toFixed(5) +
                  ", " +
                  a.lon.toFixed(5),
                { offset: [0, -12], autoPan: false },
              )
              .openPopup();
          } else marker.bindTooltip(safe(a.name));
        }
    }
    draw();
    map.on("zoomend", draw);
    return () => {
      map.off("zoomend", draw);
      g.remove();
    };
  }, [map, loc, apt, revision]);
  useEffect(() => {
    if (!map) return;
    const group = L.layerGroup().addTo(map);
    function render() {
      group.clearLayers();
      const box = map!.getBounds().pad(0.1);
      const occupied = new Set<string>();
      for (const i of active)
        for (const p of cache.current[i] || []) {
          if (!box.contains(pos(p))) continue;
          const xy = map!.latLngToLayerPoint(pos(p));
          const cell =
            i + "-" + Math.floor(xy.x / 26) + "-" + Math.floor(xy.y / 26);
          if (occupied.has(cell)) continue;
          occupied.add(cell);
          const label =
            (p.name || "Unnamed stop") +
            " · " +
            layers[i] +
            (dated.current[i] ? " · Cached " + dated.current[i] : "");
          const marker = L.marker(pos(p), {
            title: label,
            icon: L.divIcon({
              className: "symbol transit",
              html:
                '<b style="background:' +
                colors[i] +
                '">' +
                ["M", "B", "R", "A"][i] +
                "</b>",
              iconSize: [0, 0],
            }),
          }).addTo(group);
          marker.getElement()?.setAttribute("aria-label", label);
          marker.bindPopup(
            safe(label) +
              (loc
                ? "<br>" +
                  km(p, loc).toFixed(2) +
                  " km from " +
                  safe(loc.locality) +
                  " centre"
                : ""),
          );
        }
    }
    render();
    map.on("moveend", render);
    return () => {
      map.off("moveend", render);
      group.remove();
    };
  }, [active, busy, loc, map]);
  const matches = [...apartments, ...places].filter((p) =>
    ("name" in p ? p.name : p.locality)
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  useEffect(() => {
    const dismiss = (e: Event) => {
      if (!(e.target as Element).closest(".search")) query("");
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, []);
  function choose(p: Apt | Place) {
    document.querySelector<HTMLInputElement>(".search input")?.blur();
    if ("name" in p) openApt(p);
    else focus(p);
  }
  return (
    <main className="flex flex-col h-[100dvh]">
      <header className="flex items-center gap-4">
        <div className="brand flex items-center gap-3">
          <i>
            <MapPinned />
          </i>
          <div>
            GeoSmart<small>EzyHelpers</small>
          </div>
        </div>
        <div
          className="search flex items-center gap-2"
          onMouseDown={(e) => {
            if ((e.target as Element).closest("button")) e.preventDefault();
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") query("");
          }}
        >
          <Search size={19} />
          <input
            placeholder="Search apartments or localities"
            aria-label="Search apartments or localities"
            value={q}
            onChange={(e) => query(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && q.trim() && matches.length)
                choose(matches[0]);
              if (e.key === "ArrowDown") {
                e.preventDefault();
                document
                  .querySelector<HTMLButtonElement>(".results button")
                  ?.focus();
              }
            }}
          />
          {q && (
            <button aria-label="Clear search" onClick={() => query("")}>
              <X size={16} />
            </button>
          )}
          {q.trim() && (
            <div className="results">
              {matches.map((p) => (
                <button
                  className="row"
                  key={"name" in p ? p.name : p.locality}
                  onClick={() => choose(p)}
                >
                  {"name" in p ? <Building2 /> : <MapPin />}
                  <div>
                    {"name" in p ? p.name : p.locality}
                    <small>{"name" in p ? p.locality : "Locality"}</small>
                  </div>
                </button>
              ))}
              {!matches.length && (
                <p className="p-4">No matches in Bangalore</p>
              )}
            </div>
          )}
        </div>
        <button
          className="reset flex items-center gap-2 ml-auto"
          onClick={home}
        >
          <RotateCcw size={16} />
          Reset
        </button>
        <nav className="flex gap-2">
          {[TramFront, Bus, TrainFront, Car].map((Icon, i) => (
            <button
              key={i}
              aria-pressed={active.includes(i)}
              style={{ color: colors[i] }}
              onClick={() => toggle(i)}
            >
              {busy.includes(i) ? (
                <LoaderCircle className="animate-spin" size={17} />
              ) : (
                <Icon size={17} />
              )}
              {layers[i]}
            </button>
          ))}
        </nav>
      </header>
      <section className="flex flex-1 min-h-0 relative">
        <aside key={loc?.locality} className={sheet ? "opened" : ""}>
          <div className="intro">
            {loc ? (
              <>
                <button
                  className="flex gap-2 items-center text-blue-700 mb-3"
                  onClick={home}
                >
                  <ArrowLeft size={16} />
                  All localities
                </button>
                <h1>{loc.locality}</h1>
                <p>{zoom >= 13 ? loc.pincode + " · " : ""}Bangalore</p>
              </>
            ) : (
              <>
                <div className="eyebrow">
                  <MapPin size={14} /> BANGALORE
                </div>
                <h1>Localities</h1>
                <p>
                  {places.length} localities · {apartments.length} apartments
                </p>
              </>
            )}
            <button
              className="dismiss"
              aria-label="Hide list"
              onClick={() => show(false)}
            >
              <X />
            </button>
          </div>
          {loc ? (
            <>
              <h2>Apartments ({homes(loc).length})</h2>
              {homes(loc).map((a) => (
                <button
                  key={a.name}
                  className={"row " + (apt === a ? "current" : "")}
                  onClick={() => focus(loc, a)}
                >
                  <Building2 />
                  {a.name}
                  <ChevronRight />
                </button>
              ))}
              {!homes(loc).length && (
                <p className="px-5 pb-4">No apartments in this sample.</p>
              )}
              <h2>Nearby · within {radius} km</h2>
              {near.map((p) => (
                <button
                  className="row"
                  key={p.locality}
                  onClick={() => focus(p)}
                >
                  <em />
                  {p.locality}
                  <small className="ml-auto">{km(loc, p).toFixed(1)} km</small>
                </button>
              ))}
              {!near.length && (
                <p className="px-5">No nearby localities in this sample.</p>
              )}
            </>
          ) : (
            <>
              <h2>
                Locality <span className="float-right">Apartments</span>
              </h2>
              {places.map((p) => (
                <button
                  key={p.locality}
                  className="row"
                  onClick={() => focus(p)}
                >
                  <MapPin />
                  {p.locality}
                  <strong>{homes(p).length}</strong>
                  <ChevronRight />
                </button>
              ))}
            </>
          )}
          <footer>{source}</footer>
        </aside>
        <div className="relative flex-1 min-w-0">
          <MapContainer
            ref={setMap}
            bounds={bounds}
            zoomControl={false}
            className="h-full"
            zoomSnap={0.25}
            zoomAnimation={false}
          >
            <TileLayer
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              maxZoom={19}
              attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            />
          </MapContainer>
          <div className="controls">
            <button aria-label="Zoom in" onClick={() => map?.zoomIn()}>
              <Plus />
            </button>
            <button aria-label="Zoom out" onClick={() => map?.zoomOut()}>
              <Minus />
            </button>
          </div>
          <div className="legend">
            <b />
            Apartments{" "}
            {loc && (
              <>
                <em />
                Nearby
              </>
            )}
          </div>
          {!sheet && (
            <button className="list" onClick={() => show(true)}>
              <List size={18} />
              {loc?.locality || "Localities"}
            </button>
          )}
          {error && (
            <button role="alert" className="toast" onClick={() => warn("")}>
              {error} ×
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
