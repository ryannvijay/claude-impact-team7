import type { Category, CategoryTop } from "./types.js";

export const TAXONOMY: Record<CategoryTop, { label: string; hero: boolean; leaves: { value: Category; label: string }[] }> = {
  "tools-appliances": {
    label: "Tools & appliances",
    hero: true,
    leaves: [
      { value: "tools.power-tool",         label: "Power tool (drill / saw / sander)" },
      { value: "tools.hand-tool",          label: "Hand tool (spanner / hammer / chisel)" },
      { value: "tools.garden-tool",        label: "Garden tool (mower / trimmer / hose)" },
      { value: "tools.ladder",             label: "Ladder & safety equipment" },
      { value: "tools.cleaning-appliance", label: "Cleaning appliance (vacuum / steam cleaner)" },
      { value: "appliances.small",         label: "Small appliance (non-electrical)" }
    ]
  },
  "ewaste": {
    label: "E-waste / electricals",
    hero: false,
    leaves: [
      { value: "ewaste.phone", label: "Phone / laptop / tablet" },
      { value: "ewaste.battery", label: "Battery" },
      { value: "ewaste.large-appliance", label: "Large appliance (fridge / washer)" },
      { value: "ewaste.small-appliance", label: "Small appliance (kettle / toaster)" },
      { value: "ewaste.cables", label: "Cables & misc" }
    ]
  },
  "household-goods": {
    label: "Household goods",
    hero: false,
    leaves: [
      { value: "goods.furniture", label: "Furniture" },
      { value: "goods.textiles", label: "Textiles / clothing" },
      { value: "goods.misc", label: "Miscellaneous" }
    ]
  }
};

export function isElectrical(c: Category): boolean {
  return c.startsWith("ewaste.");
}
