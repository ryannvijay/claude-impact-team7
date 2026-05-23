export type Coords = { lat: number; lon: number };

export type CategoryTop = "ewaste" | "tools-appliances" | "household-goods";

export type CategoryLeaf =
  | "ewaste.phone"           // phone / laptop / tablet
  | "ewaste.battery"
  | "ewaste.large-appliance" // fridge / washer
  | "ewaste.small-appliance" // kettle / toaster
  | "ewaste.cables"
  | "tools.power-tool"
  | "tools.hand-tool"
  | "tools.garden-tool"       // mowers, trimmers, hoses
  | "tools.ladder"            // ladders + safety equipment
  | "tools.cleaning-appliance"// vacuums, steam cleaners (electrical)
  | "appliances.small"
  | "goods.furniture"
  | "goods.textiles"
  | "goods.misc";

export type Category = CategoryLeaf;

export type Layer = "official" | "community";

export type DayHours = { open: string; close: string } | null; // "HH:MM" 24h, null = closed that day
export type WeeklyHours = {
  mon: DayHours; tue: DayHours; wed: DayHours; thu: DayHours;
  fri: DayHours; sat: DayHours; sun: DayHours;
};

export type Pathway = "reuse" | "repair" | "recycle";

export type Source = { id: string; label: string; url: string; lastUpdated?: string };

export type Anchor = {
  id: string;
  name: string;
  layer: Layer;
  coords?: Coords;                 // optional — list-only render if absent
  suburb: string;
  acceptedCategories: Category[];  // capable-in-principle
  canPatTest: boolean;             // capable-in-principle; false when unverified
  pathwaysOffered: Pathway[];      // which tier(s) this anchor delivers
  hours?: WeeklyHours;             // omit when unknown — never fabricate
  phone?: string;
  url?: string;
  curatedNote?: string;            // community-layer only
  sourceUrl: string;               // single provenance link
};

export type FreshnessMeta = { officialAsOf: string; communityAsOf: string };
