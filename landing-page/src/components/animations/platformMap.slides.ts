import type { BlockType } from "./platformMap.city";

/** Highlight volume in world units. x/z = centre on the ground, w/d/h = size. */
export type Zone = { x: number; z: number; w: number; d: number; h: number };

/** Forces a city block (grid cell i,j in 0..10) to a given type so it matches its zone. */
export type BlockOverride = { i: number; j: number; type: BlockType; h?: number; hero?: boolean };

export type Slide = {
  id: string;
  title: string;
  tag?: string;
  body: string;
  zone: Zone;
  block?: BlockOverride;
};

export type SlideId =
  | "commercial" | "residential" | "highways" | "metros"
  | "industrial" | "datacenters" | "energy" | "healthcare";

/** Card text, keyed by slide id. Change the id and the tag/body follow. */
const CONTENT: Record<SlideId, { title: string; tag: string; body: string }> = {
  commercial: {
    title: "Commercial",
    tag: "Offices · Retail · Mixed-use",
    body: "Coordinate design, approvals and contractor submittals for towers and mixed-use schemes, all the way to tenant fit-out and handover.",
  },
  residential: {
    title: "Residential",
    tag: "Apartments · Townships · Villas",
    body: "Follow every tower, unit and snag item through to handover, with buyers' inspections recorded against the same model.",
  },
  highways: {
    title: "Highways",
    tag: "Expressways · Interchanges · Tolls",
    body: "Chainage-wise progress for earthworks, bridges and toll plazas, with each contractor's reports rolling into one corridor view.",
  },
  metros: {
    title: "Metros",
    tag: "Viaducts · Stations · Depots",
    body: "Keep civil, track and systems packages aligned under ISO 19650, and catch clashes before they reach the station box.",
  },
  industrial: {
    title: "Industrial",
    tag: "Plants · Refineries · Warehousing",
    body: "Track EPC packages, vendor drawings and shutdown work by equipment tag, not by who last forwarded the email.",
  },
  datacenters: {
    title: "Data Centers",
    tag: "Hyperscale · Colocation · Edge",
    body: "Run commissioning checklists and punch items hall by hall, then hand the as-built model over as the operating twin.",
  },
  energy: {
    title: "Energy & Utilities",
    tag: "Solar · Wind · Water · Grid",
    body: "Log site inspections from the field on mobile, even at remote plants, and give owners a clear morning roll-up.",
  },
  healthcare: {
    title: "Healthcare & Education",
    tag: "Hospitals · Universities · Campuses",
    body: "Maintain audit-ready records through long approval chains, so clinicians, faculty and regulators all see the same status.",
  },
};

type Placement = { id: SlideId; zone: Zone; block: BlockOverride };

// City grid: pitch 5, 11x11 blocks, block (i,j) is centred at ((i-5)*5, (j-5)*5).
// Every zone is the real footprint + height of the building it outlines.
const PLACEMENTS: Placement[] = [
  { id: "commercial", block: { i: 6, j: 3, type: "glass", h: 14, hero: true }, zone: { x: 5, z: -10, w: 3, d: 3, h: 15.6 } },
  { id: "residential", block: { i: 1, j: 3, type: "midrise", h: 8 }, zone: { x: -20, z: -10, w: 2.9, d: 2.8, h: 9.4 } },
  { id: "highways", block: { i: 9, j: 5, type: "lowrise", h: 4 }, zone: { x: 20, z: 0, w: 2.9, d: 2.9, h: 4.2 } },
  { id: "metros", block: { i: 4, j: 5, type: "glass", h: 9 }, zone: { x: -5, z: 0, w: 2.9, d: 2.9, h: 10.5 } },
  { id: "industrial", block: { i: 6, j: 8, type: "warehouse" }, zone: { x: 5, z: 15, w: 3, d: 2.7, h: 3 } },
  { id: "datacenters", block: { i: 8, j: 2, type: "datacentre" }, zone: { x: 15, z: -15, w: 3, d: 3, h: 3 } },
  { id: "energy", block: { i: 2, j: 9, type: "solar" }, zone: { x: -15, z: 20, w: 3, d: 2.9, h: 0.8 } },
  { id: "healthcare", block: { i: 3, j: 7, type: "campus", h: 8 }, zone: { x: -10, z: 10, w: 3, d: 3, h: 8.5 } },
];

export const SLIDES: Slide[] = PLACEMENTS.map((p) => ({ id: p.id, ...CONTENT[p.id], zone: p.zone, block: p.block }));