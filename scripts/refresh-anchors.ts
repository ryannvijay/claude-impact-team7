import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { fetchAllOds } from "../packages/core/src/odsClient.js";
import { isInGreaterMelbourne } from "../packages/core/src/geo.js";

const OUT_DIR = "data/anchors";
const OUT_CSV = `${OUT_DIR}/official-recovery.csv`;
const OUT_META = `${OUT_DIR}/meta.json`;
const COMMUNITY = `${OUT_DIR}/community-repair.json`;

// Hand-built fallback — used when ODS is unreachable. Demo-safe minimum.
const FALLBACK_OFFICIAL = [
  { id: "sustainability-vic-detox",  name: "Sustainability Victoria DetoxYourHome — Brunswick collection point", lat: -37.7669, lon: 144.9612, suburb: "Brunswick",  accepted: "ewaste.battery|ewaste.cables",                                                accepted_pathways: "recycle", canPat: false, hours: null, phone: "1300 363 744", source: "https://www.sustainability.vic.gov.au/detoxyourhome" },
  { id: "ntcrs-coburg",              name: "NTCRS drop-off — Coburg",                                             lat: -37.7426, lon: 144.9601, suburb: "Coburg",     accepted: "ewaste.phone|ewaste.small-appliance|ewaste.cables",                          accepted_pathways: "recycle", canPat: false, hours: null, phone: null,             source: "https://www.dcceew.gov.au/environment/protection/waste/product-stewardship/television-computer-recycling-scheme" },
  { id: "ntcrs-richmond",            name: "NTCRS drop-off — Richmond",                                           lat: -37.8197, lon: 144.9989, suburb: "Richmond",   accepted: "ewaste.phone|ewaste.small-appliance|ewaste.cables",                          accepted_pathways: "recycle", canPat: false, hours: null, phone: null,             source: "https://www.dcceew.gov.au/environment/protection/waste/product-stewardship/television-computer-recycling-scheme" },
  { id: "yarra-resource-centre",     name: "Yarra Resource Recovery Centre",                                      lat: -37.8056, lon: 144.9990, suburb: "Richmond",   accepted: "ewaste.large-appliance|ewaste.small-appliance|ewaste.battery|ewaste.cables|goods.furniture|tools.power-tool|tools.hand-tool|tools.garden-tool|tools.ladder", accepted_pathways: "recycle", canPat: false, hours: null, phone: "(03) 9205 5555", source: "https://www.yarracity.vic.gov.au/services/waste-and-recycling" },
  { id: "boroondara-hawthorn",       name: "Boroondara — Hawthorn transfer station",                              lat: -37.8221, lon: 145.0331, suburb: "Hawthorn",   accepted: "ewaste.large-appliance|ewaste.small-appliance|ewaste.cables|tools.power-tool|tools.hand-tool|tools.garden-tool",               accepted_pathways: "recycle", canPat: false, hours: null, phone: null,             source: "https://www.boroondara.vic.gov.au/" },
  { id: "darebin-resource-centre",   name: "Darebin Resource Recovery Centre",                                    lat: -37.7383, lon: 145.0166, suburb: "Reservoir",  accepted: "ewaste.large-appliance|ewaste.small-appliance|ewaste.battery|ewaste.cables|tools.power-tool|tools.hand-tool|tools.garden-tool|tools.ladder", accepted_pathways: "recycle", canPat: false, hours: null, phone: "(03) 8470 8888", source: "https://www.darebin.vic.gov.au/" },
  { id: "moreland-coburg-depot",     name: "Merri-bek — Coburg depot",                                            lat: -37.7426, lon: 144.9601, suburb: "Coburg",     accepted: "ewaste.large-appliance|ewaste.battery|ewaste.cables|tools.power-tool|tools.hand-tool|tools.garden-tool",                       accepted_pathways: "recycle", canPat: false, hours: null, phone: "(03) 9240 1111", source: "https://www.merri-bek.vic.gov.au/" },
  { id: "city-melbourne-degraves",   name: "City of Melbourne — Degraves St recycling hub",                       lat: -37.8163, lon: 144.9655, suburb: "Melbourne",  accepted: "ewaste.battery|ewaste.cables",                                              accepted_pathways: "recycle", canPat: false, hours: null, phone: null,             source: "https://www.melbourne.vic.gov.au/" }
];

type Row = typeof FALLBACK_OFFICIAL[number];

function toCsv(rows: Row[]): string {
  const header = "id,name,lat,lon,suburb,accepted_categories,can_pat_test,hours_json,phone,source_url";
  const body = rows.map((r) => [
    r.id, JSON.stringify(r.name), r.lat, r.lon, r.suburb,
    r.accepted, r.canPat ? "true" : "false",
    r.hours === null ? "" : JSON.stringify(r.hours),
    r.phone ?? "", r.source
  ].join(",")).join("\n");
  return `${header}\n${body}\n`;
}

async function main() {
  if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });

  const officialAsOf = new Date().toISOString().slice(0, 10);
  try {
    console.log("[refresh-anchors] attempting live ODS pull…");
    const rows = await fetchAllOds<{ name: string; lat: number; lon: number; suburb: string }>({
      base: "https://discover.data.vic.gov.au/api/explore/v2.1",
      datasetId: "victorian-recovered-resources-database",
      limit: 100
    });
    const metro = rows
      .filter((r) => typeof r.lat === "number" && typeof r.lon === "number" && isInGreaterMelbourne(r.lat, r.lon))
      .map((r, i) => ({
        id: `vic-rrd-${i}`,
        name: r.name,
        lat: r.lat, lon: r.lon,
        suburb: r.suburb ?? "",
        accepted: "ewaste.small-appliance|ewaste.battery|ewaste.cables|tools.power-tool|tools.hand-tool",
        accepted_pathways: "recycle",
        canPat: false,
        hours: null,
        phone: null,
        source: "https://discover.data.vic.gov.au/dataset/victorian-recovered-resources-database"
      }));
    if (metro.length === 0) throw new Error("no metro rows from live pull");
    writeFileSync(OUT_CSV, toCsv(metro), "utf8");
    console.log(`[refresh-anchors] wrote ${metro.length} live anchors → ${OUT_CSV}`);
  } catch (e) {
    console.warn(`[refresh-anchors] live pull failed (${(e as Error).message}); using hand-built fallback`);
    writeFileSync(OUT_CSV, toCsv(FALLBACK_OFFICIAL), "utf8");
  }

  const communityAsOf = existsSync(COMMUNITY)
    ? new Date().toISOString().slice(0, 10)
    : officialAsOf;
  writeFileSync(OUT_META, JSON.stringify({ officialAsOf, communityAsOf }, null, 2), "utf8");
  console.log(`[refresh-anchors] wrote ${OUT_META}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
