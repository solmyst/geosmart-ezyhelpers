import Client from "./Client";
import data from "./sample.json";
import { db } from "./db";
export const dynamic = "force-dynamic";
export default async function Page() {
  if (process.env.SUPABASE_URL)
    try {
      const [localities, apartments] = await Promise.all(
        ["localities", "apartments"].map((t) => db(t + "?select=*")),
      );
      if (localities.length)
        return <Client data={{ localities, apartments }} source="Supabase" />;
    } catch {
      console.warn("Using sample fallback");
    }
  return (
    <Client
      data={data}
      source={process.env.SUPABASE_URL ? "Sample fallback" : "Sample data"}
    />
  );
}
