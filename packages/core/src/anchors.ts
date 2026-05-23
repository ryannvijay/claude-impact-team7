import { readFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { Anchor, Category, FreshnessMeta, Pathway, WeeklyHours } from "./types.js";

// Resolve data dir relative to this source file so it works regardless of CWD.
// packages/core/src/ → ../../.. → repo root → data/anchors
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../../data/anchors");

function parseCsv(text: string): Anchor[] {
  const lines = text.trim().split(/\r?\n/);
  const header = lines[0]!.split(",");
  const idx = (k: string) => header.indexOf(k);
  return lines.slice(1).map((line) => {
    // Naive CSV: name field is JSON-quoted; commas inside won't appear because names are simple strings.
    const fields: string[] = [];
    let cur = "";
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === "\"") { inQ = !inQ; cur += c; }
      else if (c === "," && !inQ) { fields.push(cur); cur = ""; }
      else cur += c;
    }
    fields.push(cur);

    const accepted = (fields[idx("accepted_categories")] ?? "").split("|").filter(Boolean) as Category[];
    const hoursRaw = fields[idx("hours_json")] ?? "";
    const hours = hoursRaw ? (JSON.parse(hoursRaw) as WeeklyHours) : undefined;
    const a: Anchor = {
      id: fields[idx("id")]!,
      name: JSON.parse(fields[idx("name")]!),
      layer: "official",
      coords: { lat: Number(fields[idx("lat")]), lon: Number(fields[idx("lon")]) },
      suburb: fields[idx("suburb")] ?? "",
      acceptedCategories: accepted,
      canPatTest: fields[idx("can_pat_test")] === "true",
      pathwaysOffered: ["recycle"] satisfies Pathway[],
      hours,
      phone: fields[idx("phone")] || undefined,
      sourceUrl: fields[idx("source_url")] ?? ""
    };
    return a;
  });
}

export async function loadAnchors(): Promise<{ official: Anchor[]; community: Anchor[]; meta: FreshnessMeta }> {
  const [csv, communityJson, metaJson] = await Promise.all([
    readFile(resolve(ROOT, "official-recovery.csv"), "utf8"),
    readFile(resolve(ROOT, "community-repair.json"), "utf8"),
    readFile(resolve(ROOT, "meta.json"), "utf8")
  ]);
  const official = parseCsv(csv);
  const community = (JSON.parse(communityJson) as Anchor[]).map((a) => ({ ...a, layer: "community" as const }));
  const meta = JSON.parse(metaJson) as FreshnessMeta;
  return { official, community, meta };
}
