import type { Source } from "./types.js";

export const SOURCES: Record<string, Source> = {
  mdpi2024: {
    id: "mdpi2024",
    label: "MDPI Sustainability 2024 — Repair vs recycle: embodied carbon in small WEEE",
    url: "https://www.mdpi.com/2071-1050/16/7/3035"
  },
  ntcrs: {
    id: "ntcrs",
    label: "DCCEEW — National Television and Computer Recycling Scheme",
    url: "https://www.dcceew.gov.au/environment/protection/waste/product-stewardship/television-computer-recycling-scheme"
  },
  svDetox: {
    id: "svDetox",
    label: "Sustainability Victoria — DetoxYourHome / e-waste landfill ban",
    url: "https://www.sustainability.vic.gov.au/recycling-and-reducing-waste/at-home/e-waste"
  },
  epaLevy: {
    id: "epaLevy",
    label: "EPA Victoria — Waste levy 2025–26 ($169.79/t metro)",
    url: "https://www.epa.vic.gov.au/about-epa/laws/waste-levy"
  },
  greenAgendaR2R: {
    id: "greenAgendaR2R",
    label: "Green Agenda — Right to Repair / Australian e-waste tonnage",
    url: "https://greenagenda.org.au/"
  },
  rightToRepairAU: {
    id: "rightToRepairAU",
    label: "Right to Repair Australia — repair vs replace embodied impact, tools & appliances",
    url: "https://righttorepair.org.au/"
  }
};
