export async function db(path: string, body?: unknown) {
  const key = (
    body ? process.env.SUPABASE_SERVICE_ROLE_KEY : process.env.SUPABASE_ANON_KEY
  )!;
  if (!key) throw Error("Missing Supabase configuration");
  const res = await fetch(process.env.SUPABASE_URL + "/rest/v1/" + path, {
    headers: {
      apikey: key,
      ...(key.startsWith("sb_") ? {} : { Authorization: "Bearer " + key }),
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates",
    },
    method: body ? "POST" : "GET",
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(2500),
  });
  if (!res.ok) throw Error("Database unavailable");
  if (!body) return res.json();
}
