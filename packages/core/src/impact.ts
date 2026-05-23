import type { Category, Pathway, Source } from "./types.js";
import { SOURCES } from "./sources.js";

export type ImpactRange = { low: number; high: number; unit: string };
export type ImpactInput = { category: Category; pathway: Pathway; qty?: number };
export type ImpactResult = {
  massKg: number;
  keptInUse?: ImpactRange;          // embodied carbon preserved by reuse/repair
  materialRecovered?: ImpactRange;  // what shredding/recycling recovers
  basis: Source[];
  confidence: "indicative";
  caveat: string;
};

type Row = {
  massKg: number;
  keptInUse?: ImpactRange;
  materialRecovered?: ImpactRange;
  basis: Source[];
};

// Order-of-magnitude estimates presented as ranges with an "indicative only" caveat.
const TABLE: Partial<Record<Category, Row>> = {
  "ewaste.phone": {
    massKg: 0.2,
    keptInUse:         { low: 55,  high: 70,  unit: "kg CO2e" },
    materialRecovered: { low: 0.5, high: 1.2, unit: "kg CO2e" },
    basis: [SOURCES["mdpi2024"]!, SOURCES["ntcrs"]!]
  },
  "ewaste.small-appliance": {
    massKg: 1.5,
    keptInUse:         { low: 25,  high: 40,  unit: "kg CO2e" },
    materialRecovered: { low: 1.0, high: 2.5, unit: "kg CO2e" },
    basis: [SOURCES["mdpi2024"]!, SOURCES["svDetox"]!]
  },
  "ewaste.large-appliance": {
    massKg: 50,
    keptInUse:         { low: 300, high: 600, unit: "kg CO2e" },
    materialRecovered: { low: 20,  high: 50,  unit: "kg CO2e" },
    basis: [SOURCES["mdpi2024"]!, SOURCES["svDetox"]!]
  },
  "ewaste.battery": {
    massKg: 0.05,
    materialRecovered: { low: 0.1, high: 0.3, unit: "kg CO2e" },
    basis: [SOURCES["svDetox"]!]
  },
  "ewaste.cables": {
    massKg: 0.3,
    materialRecovered: { low: 0.5, high: 1.5, unit: "kg CO2e" },
    basis: [SOURCES["svDetox"]!]
  },
  "tools.power-tool": {
    massKg: 2,
    keptInUse:         { low: 30, high: 50, unit: "kg CO2e" },
    materialRecovered: { low: 2,  high: 5,  unit: "kg CO2e" },
    basis: [SOURCES["mdpi2024"]!, SOURCES["rightToRepairAU"]!]
  },
  "tools.cleaning-appliance": {
    massKg: 4,
    keptInUse:         { low: 30, high: 55, unit: "kg CO2e" },
    materialRecovered: { low: 3,  high: 8,  unit: "kg CO2e" },
    basis: [SOURCES["mdpi2024"]!, SOURCES["rightToRepairAU"]!]
  }
};

const CAVEAT = "Indicative only — these figures are estimates based on the cited sources and category-level averages, not measured for your specific item.";

export function estimateImpact(input: ImpactInput): ImpactResult {
  const qty = input.qty ?? 1;
  const row = TABLE[input.category];

  if (!row) {
    // Edge case 6: item not in conversion table → mass-line-only, omit both tiers.
    const fallbackMass =
      input.category === "goods.furniture"   ? 15  :
      input.category === "goods.textiles"    ? 1   :
      input.category === "goods.misc"        ? 2   :
      input.category === "tools.hand-tool"   ? 0.5 :
      input.category === "tools.garden-tool" ? 3   :
      input.category === "tools.ladder"      ? 6   :
      input.category === "appliances.small"  ? 2   : 1;
    return {
      massKg: fallbackMass * qty,
      basis: [SOURCES["epaLevy"]!],
      confidence: "indicative",
      caveat: `${CAVEAT} Embodied-carbon tier omitted — no defensible single source for this category.`
    };
  }

  const scale = (r: ImpactRange | undefined): ImpactRange | undefined =>
    r ? { low: r.low * qty, high: r.high * qty, unit: r.unit } : undefined;

  // Only show keptInUse on reuse/repair pathways.
  const keptInUse = input.pathway === "recycle" ? undefined : scale(row.keptInUse);
  const materialRecovered = scale(row.materialRecovered);

  return {
    massKg: row.massKg * qty,
    keptInUse,
    materialRecovered,
    basis: row.basis,
    confidence: "indicative",
    caveat: CAVEAT
  };
}
