import {
  ArrowUp,
  ArrowDown,
  Trash2,
  Copy,
  Route,
  Check,
  Plus,
} from "lucide-react";
import { useState } from "react";
import L from "leaflet";
import type data from "./sample.json";
type Stop = (typeof data.apartments)[number];
const km = (a: Stop, b: Stop) =>
  L.latLng(a.lat, a.lon).distanceTo([b.lat, b.lon]) / 1000;
const distance = (stops: Stop[]) =>
  stops.reduce((n, s, i) => (i ? n + km(s, stops[i - 1]) : 0), 0);
function shortest(stops: Stop[]) {
  let best = stops,
    limit = distance(stops);
  function visit(path: Stop[], left: Stop[], cost: number) {
    if (cost >= limit) return;
    if (!left.length) {
      best = path;
      limit = cost;
      return;
    }
    for (const next of left)
      visit(
        [...path, next],
        left.filter((s) => s !== next),
        cost + km(path[path.length - 1], next),
      );
  }
  visit(stops.slice(0, 1), stops.slice(1), 0);
  return best;
}
export default function Planner({
  stops,
  update,
  browse,
  inspect,
}: {
  stops: Stop[];
  update: (s: Stop[]) => void;
  browse: () => void;
  inspect: (s: Stop) => void;
}) {
  const [note, setNote] = useState("");
  const [fallback, setFallback] = useState("");
  const total = distance(stops);
  function change(next: Stop[]) {
    setNote("");
    setFallback("");
    update(next);
  }
  function move(i: number, d: number) {
    const a = stops.slice();
    a.splice(i + d, 0, ...a.splice(i, 1));
    change(a);
  }
  async function copy() {
    const text = [
      "Bangalore visit plan · " + total.toFixed(1) + " km straight-line",
      ...stops.map(
        (s, i) =>
          i +
          1 +
          ". " +
          s.name +
          " · " +
          s.locality +
          "\nhttps://www.openstreetmap.org/?mlat=" +
          s.lat +
          "&mlon=" +
          s.lon +
          "#map=17/" +
          s.lat +
          "/" +
          s.lon,
      ),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setNote("Plan copied with map links.");
    } catch {
      setFallback(text);
      setNote("Select the text below to copy your plan.");
    }
  }
  return (
    <div className="planner">
      <div className="intro">
        <div className="eyebrow">
          <Route size={16} /> FIELD SOURCING
        </div>
        <h1>Visit plan</h1>
        <p>
          {stops.length
            ? stops.length +
              " of 8 stops · " +
              total.toFixed(1) +
              " km straight-line"
            : "Choose up to 8 apartments. Use the + beside a building to add it."}
        </p>
      </div>
      {stops.length > 0 && (
        <>
          <div className="actions">
            {stops.length > 2 && (
              <button
                onClick={() => {
                  const next = shortest(stops);
                  change(next);
                  const delta = total - distance(next);
                  setNote(
                    delta < 0.001
                      ? "Already shortest from this start."
                      : delta.toFixed(2) + " km shorter with the same start.",
                  );
                }}
              >
                <Route size={16} />
                Optimize order
              </button>
            )}
            <button onClick={copy}>
              <Copy size={16} />
              Copy plan
            </button>
          </div>
          <p role="status">
            {note || "First stop stays fixed. Check roads before travelling."}
          </p>
          {fallback && (
            <textarea
              readOnly
              aria-label="Plan text"
              value={fallback}
              onFocus={(e) => e.target.select()}
            />
          )}
          {stops.map((s, i) => (
            <div key={s.name} className="stop">
              <button onClick={() => inspect(s)}>
                <strong>{i + 1}</strong>
                <div>
                  {s.name}
                  <small>
                    {s.locality} ·{" "}
                    {i ? km(stops[i - 1], s).toFixed(1) + " km leg" : "Start"}
                  </small>
                </div>
              </button>
              <div>
                <button
                  aria-label={"Move up " + s.name}
                  disabled={!i}
                  onClick={() => move(i, -1)}
                >
                  <ArrowUp />
                </button>
                <button
                  aria-label={"Move down " + s.name}
                  disabled={i === stops.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDown />
                </button>
                <button
                  aria-label={"Remove " + s.name}
                  onClick={() => change(stops.filter((a) => a !== s))}
                >
                  <Trash2 />
                </button>
              </div>
            </div>
          ))}
        </>
      )}
      <button className="browse" onClick={browse}>
        {stops.length < 8 ? <Plus size={17} /> : <Check size={17} />}{" "}
        {stops.length ? "Browse localities" : "Choose a locality"}
      </button>
      <p>Saved on this device. Reset clears the map and keeps your plan.</p>
    </div>
  );
}
