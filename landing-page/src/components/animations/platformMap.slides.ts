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

// City grid: pitch 5, 11x11 blocks, block (i,j) is centred at ((i-5)*5, (j-5)*5).
// Every zone is the real footprint + height of the building it outlines.
export const SLIDES: Slide[] = [
  {
    id: "commercial",
    title: "Commercial",
    tag: "Offices & Retail",
    body: "Keep design coordination, sign-offs and handover records in one place, from first concept to fit-out.",
    block: { i: 6, j: 3, type: "glass", h: 14, hero: true },
    zone: { x: 5, z: -10, w: 3, d: 3, h: 15.6 },
  },
  {
    id: "residential",
    title: "Residential",
    tag: "Apartments & Townships",
    body: "Track unit-by-unit progress, snag lists and buyer handover on the platform your site team already uses.",
    block: { i: 1, j: 3, type: "midrise", h: 8 },
    zone: { x: -20, z: -10, w: 2.9, d: 2.8, h: 9.4 },
  },
  {
    id: "highways",
    title: "Highways",
    tag: "Expressways & Interchanges",
    body: "Follow structures, earthworks and toll facilities across packages against baseline, one kilometre at a time.",
    block: { i: 9, j: 5, type: "lowrise", h: 4 },
    zone: { x: 20, z: 0, w: 2.9, d: 2.9, h: 4.2 },
  },
  {
    id: "metros",
    title: "Metros",
    tag: "Viaducts & Stations",
    body: "Control documents to ISO 19650 and resolve clashes where civil, systems and rolling stock meet.",
    block: { i: 4, j: 5, type: "glass", h: 9 },
    zone: { x: -5, z: 0, w: 2.9, d: 2.9, h: 10.5 },
  },
  {
    id: "industrial",
    title: "Industrial",
    tag: "Plants & Warehousing",
    body: "Manage EPC packages, vendor drawings and shutdown windows by equipment tag instead of email chains.",
    block: { i: 6, j: 8, type: "warehouse" },
    zone: { x: 5, z: 15, w: 3, d: 2.7, h: 3 },
  },
  {
    id: "datacenters",
    title: "Data Centers",
    tag: "Hyperscale & Colocation",
    body: "Run commissioning checklists and issues, then turn the as-built model into the live digital twin.",
    block: { i: 8, j: 2, type: "datacentre" },
    zone: { x: 15, z: -15, w: 3, d: 3, h: 3 },
  },
  {
    id: "energy",
    title: "Energy & Utilities",
    tag: "Solar, Wind & Water",
    body: "Capture inspections and progress on mobile at remote sites, then roll them up for owners every morning.",
    block: { i: 2, j: 9, type: "solar" },
    zone: { x: -15, z: 20, w: 3, d: 2.9, h: 0.8 },
  },
  {
    id: "healthcare",
    title: "Healthcare & Education",
    tag: "Hospitals & Campuses",
    body: "Keep audit-ready records and reports for long approval chains that every stakeholder can read.",
    block: { i: 3, j: 7, type: "campus", h: 8 },
    zone: { x: -10, z: 10, w: 3, d: 3, h: 8.5 },
  },
];