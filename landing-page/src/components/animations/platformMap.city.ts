import * as THREE from "three";
import type { BlockOverride } from "./platformMap.slides";

export type BlockType =
  | "lowrise" | "midrise" | "glass" | "warehouse" | "datacentre" | "campus" | "solar" | "park" | "plaza"
  | "rowhouse" | "mall" | "slab" | "lshape" | "shops";

export type Palette = {
  sky: THREE.Color; ground: THREE.Color; pad: THREE.Color;
  road: THREE.Color; lane: THREE.Color; lawn: THREE.Color; tree: THREE.Color;
  car: THREE.Color; person: THREE.Color; win: THREE.Color;
  faceLo: THREE.Color; faceHi: THREE.Color;
  edge: THREE.Color; edgeOpacity: number;
  solar: THREE.Color;
  glass: THREE.Color; glassOpacity: number; glassEdge: THREE.Color;
  hlFill: THREE.Color; hlFillOpacity: number; hlEdge: THREE.Color; hlPlateOpacity: number;
  markerFill: THREE.Color; markerEdge: THREE.Color;
};

export function readPalette(el: HTMLElement): Palette {
  const css = getComputedStyle(el);
  const c = (name: string, fb: string) => new THREE.Color(css.getPropertyValue(name).trim() || fb);
  const n = (name: string, fb: number) => {
    const v = parseFloat(css.getPropertyValue(name));
    return Number.isNaN(v) ? fb : v;
  };
  return {
    sky: c("--pm-sky", "#000000"), ground: c("--pm-ground", "#0a0a0a"), pad: c("--pm-pad", "#1a1a1a"),
    road: c("--pm-road", "#050505"), lane: c("--pm-lane", "#2c2c2c"),
    lawn: c("--pm-lawn", "#10261f"), tree: c("--pm-tree", "#1d5a4a"),
    car: c("--pm-car", "#e9ecf3"), person: c("--pm-person", "#e9ecf3"), win: c("--pm-window", "#16b3e7"),
    faceLo: c("--pm-face-lo", "#151515"), faceHi: c("--pm-face-hi", "#242424"),
    edge: c("--pm-edge", "#3a3a3a"), edgeOpacity: n("--pm-edge-opacity", 0.6),
    solar: c("--pm-solar", "#0f3a4d"),
    glass: c("--pm-glass", "#0f3a4d"), glassOpacity: n("--pm-glass-opacity", 0.6),
    glassEdge: c("--pm-glass-edge", "#16b3e7"),
    hlFill: c("--pm-hl-fill", "#16b3e7"), hlFillOpacity: n("--pm-hl-fill-opacity", 0.14),
    hlEdge: c("--pm-hl-edge", "#16b3e7"), hlPlateOpacity: n("--pm-hl-plate-opacity", 0.25),
    markerFill: c("--pm-marker-fill", "#0a1a22"), markerEdge: c("--pm-marker-edge", "#16b3e7"),
  };
}

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GRID = 11;
const PITCH = 5;
const BLOCK = 3.6;
const FP = 0.82;   // building footprint inside each pad (leaves a sidewalk ring for trees + people)
const CELL = 5.6;  // world units covered by one window-texture tile (8x8 windows)
const WEIGHTS: [BlockType, number][] = [
  ["lowrise", 0.14], ["midrise", 0.16], ["glass", 0.05], ["warehouse", 0.06],
  ["datacentre", 0.05], ["campus", 0.05], ["solar", 0.04], ["plaza", 0.04],
  ["rowhouse", 0.1], ["mall", 0.06], ["slab", 0.1], ["lshape", 0.08], ["shops", 0.07],
];

type Kind = "face" | "plain" | "glass" | "hero" | "solar" | "lit";
type Car = { axis: 0 | 1; line: number; lane: number; dir: number; speed: number; phase: number; y: number };

export function createCity(p: Palette, overrides: BlockOverride[] = [], seed = 1337): THREE.Group {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  const tmp = new THREE.Color();
  const dummy = new THREE.Object3D();
  const tr = mulberry32(5); // tone variation, separate rng so the layout stays the same
  let shrink = false;
  let recording = false;
  const footprints: { x0: number; x1: number; z0: number; z1: number }[] = []; // every building footprint, used to keep trees clear
  let bc = { x: 0, z: 0 };

  // ---- window textures: a subtle dark-window map (always on) and an emissive mask (only used when selected) ----
  const mk = () => { const cv = document.createElement("canvas"); cv.width = cv.height = 128; return cv; };
  const cvMap = mk(), cvEmi = mk();
  const gm = cvMap.getContext("2d")!, ge = cvEmi.getContext("2d")!;
  gm.fillStyle = "#fff"; gm.fillRect(0, 0, 128, 128);
  ge.fillStyle = "#000"; ge.fillRect(0, 0, 128, 128);
  const wr = mulberry32(99);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    gm.fillStyle = "rgb(120,120,120)"; gm.fillRect(c * 16 + 3, r * 16 + 4, 10, 8);
    if (wr() < 0.6) { const v = Math.floor(190 + wr() * 65); ge.fillStyle = `rgb(${v},${v},${v})`; ge.fillRect(c * 16 + 3, r * 16 + 4, 10, 8); }
  }
  const winMap = new THREE.CanvasTexture(cvMap), winTex = new THREE.CanvasTexture(cvEmi);
  winMap.wrapS = winMap.wrapT = winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;

  const edgeMat = new THREE.LineBasicMaterial({ color: p.edge, transparent: true, opacity: p.edgeOpacity });
  const glassEdgeMat = new THREE.LineBasicMaterial({ color: p.glassEdge, transparent: true, opacity: 0.35 });
  const heroEdgeMat = new THREE.LineBasicMaterial({ color: p.glassEdge });
  const plainMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const solarMat = new THREE.MeshLambertMaterial({ color: p.solar });
  const litMat = new THREE.MeshBasicMaterial({ color: p.win });
  const faceMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: winMap });
  const faceOn = new THREE.MeshLambertMaterial({ vertexColors: true, map: winMap, emissive: p.win, emissiveMap: winTex, emissiveIntensity: 1.2 });
  const glassOpts = { color: p.glass, transparent: true, opacity: p.glassOpacity, shininess: 90, specular: p.glassEdge, depthWrite: false, map: winMap };
  const glassMat = new THREE.MeshPhongMaterial(glassOpts);
  const glassOn = new THREE.MeshPhongMaterial({ ...glassOpts, emissive: p.win, emissiveMap: winTex, emissiveIntensity: 1.2 });
  const heroOpts = { color: p.glass, transparent: true, opacity: 0.8, shininess: 120, specular: p.glassEdge, depthWrite: false, map: winMap };
  const heroMat = new THREE.MeshPhongMaterial(heroOpts);
  const heroOn = new THREE.MeshPhongMaterial({ ...heroOpts, emissive: p.win, emissiveMap: winTex, emissiveIntensity: 1.5 });
  const mats = { face: faceMat, plain: plainMat, glass: glassMat, hero: heroMat, solar: solarMat, lit: litMat };
  const matsOn: Partial<Record<Kind, THREE.Material>> = { face: faceOn, glass: glassOn, hero: heroOn };
  const lightable: { mesh: THREE.Mesh; off: THREE.Material; on: THREE.Material; key: string }[] = [];

  function box(w: number, h: number, d: number, x: number, y: number, z: number, kind: Kind = "face") {
    if (shrink) { x = bc.x + (x - bc.x) * FP; z = bc.z + (z - bc.z) * FP; w *= FP; d *= FP; }
    if (recording) footprints.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(0, h / 2, 0);
    const pos = g.attributes.position;
    if (kind === "face" || kind === "plain") {
      const colors = new Float32Array(pos.count * 3);
      const tone = 0.7 + tr() * 0.6; // every building gets its own shade
      for (let i = 0; i < pos.count; i++) {
        const roof = (i >> 2) === 2; // top face: clearly lighter than the walls
        tmp.lerpColors(p.faceLo, p.faceHi, roof ? 1 : (h ? pos.getY(i) / h : 0) * 0.6).multiplyScalar(roof ? tone * 1.35 : tone).toArray(colors, i * 3);
      }
      g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    }
    if (kind === "face" || kind === "glass" || kind === "hero") {
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        const f = i >> 2; // +x -x +y -y +z -z
        if (f === 2 || f === 3) uv.setXY(i, 0.01, 0.01); // roofs stay dark
        else uv.setXY(i, (uv.getX(i) * (f < 2 ? d : w)) / CELL, (uv.getY(i) * h) / CELL);
      }
    }
    const mesh = new THREE.Mesh(g, mats[kind]);
    mesh.position.set(x, y, z);
    if (matsOn[kind]) lightable.push({ mesh, off: mats[kind], on: matsOn[kind]!, key: `${bc.x},${bc.z}` });
    if (kind !== "lit") mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), kind === "hero" ? heroEdgeMat : kind === "glass" ? glassEdgeMat : edgeMat));
    if (kind === "glass" || kind === "hero") mesh.renderOrder = 2;
    else if (kind !== "lit") mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  const unit = (x: number, y: number, z: number, s = 1) => box(0.55 * s, 0.28, 0.4 * s, x, y, z, "plain"); // rooftop AC

  // ---- ground, roads, lane dashes ----
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshLambertMaterial({ color: p.sky }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.7;
  group.add(ground);
  // diorama slab with a glowing edge so the city reads as a physical object
  const slab = box(61, 0.7, 61, 0, -0.7, 0, "plain");
  slab.add(new THREE.LineSegments(new THREE.EdgesGeometry(slab.geometry), heroEdgeMat));

  const R = Array.from({ length: GRID + 1 }, (_, k) => -27.5 + k * PITCH);
  const roadMat = new THREE.MeshLambertMaterial({ color: p.road });
  const strip = new THREE.PlaneGeometry(60, PITCH - BLOCK);
  strip.rotateX(-Math.PI / 2);
  const dashes: [number, number, number][] = []; // x, z, axis
  for (const r of R) {
    const a = new THREE.Mesh(strip, roadMat); a.position.set(0, 0.03, r);
    const b = new THREE.Mesh(strip, roadMat); b.position.set(r, 0.032, 0); b.rotation.y = Math.PI / 2;
    a.receiveShadow = b.receiveShadow = true;
    group.add(a, b);
    for (let s = -29; s <= 29; s += 1.4) {
      const m = (((s + 27.5) % PITCH) + PITCH) % PITCH;
      if (m < 0.8 || m > PITCH - 0.8) continue; // no dashes in intersections
      dashes.push([s, r, 0], [r, s, 1]);
    }
  }
  const dashMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.01, 0.05), new THREE.MeshBasicMaterial({ color: p.lane }), dashes.length);
  dashes.forEach(([x, z, ax], i) => {
    dummy.position.set(x, 0.045, z); dummy.rotation.set(0, ax ? Math.PI / 2 : 0, 0); dummy.updateMatrix();
    dashMesh.setMatrixAt(i, dummy.matrix);
  });
  dashMesh.frustumCulled = false;
  group.add(dashMesh);

  // ---- blocks ----
  const pickType = (): BlockType => {
    let r = rand();
    for (const [t, w] of WEIGHTS) { if ((r -= w) < 0) return t; }
    return "lowrise";
  };
  const trees: { x: number; z: number; s: number }[] = [];
  const slots: [number, number][] = [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]];

  function block(type: BlockType, cx: number, cz: number, hOverride?: number, hero = false) {
    const pad = box(BLOCK, 0.1, BLOCK, cx, 0, cz, "plain");
    pad.material = new THREE.MeshLambertMaterial({ color: type === "campus" || type === "park" ? p.lawn : p.pad });
    bc = { x: cx, z: cz };
    shrink = true;
    recording = true;
    const y = 0.1;
    switch (type) {
      case "lowrise":
        for (const [dx, dz] of [[-0.9, -0.9], [0.9, 0.9], [0.9, -0.9]]) {
          const h = hOverride ? (dx < 0 ? hOverride : dz < 0 ? hOverride * 0.5 : hOverride * 0.7) : 1.2 + rand() * 2.2;
          box(1.55, h, 1.55, cx + dx, y, cz + dz);
          if (!hOverride && rand() < 0.3) unit(cx + dx, y + h, cz + dz, 0.7);
        }
        break;
      case "midrise":
        for (const dx of [-0.9, 0.9]) {
          const h = hOverride ? (dx < 0 ? hOverride : hOverride * 0.75) : (dx < 0 ? 4 + rand() * 5 : 3 + rand() * 4) * (rand() < 0.15 ? 1.7 : 1); // a few taller towers
          box(1.6, h, 3.2, cx + dx, y, cz);
          box(1.1, 0.9, 2.2, cx + dx, y + h, cz);   // setback crown
          unit(cx + dx, y + h + 0.9, cz);
        }
        break;
      case "glass": {
        const H = hOverride ?? 9 + rand() * 8;
        box(3.3, 0.8, 3.3, cx, y, cz);                          // podium
        box(2.3, H, 2.3, cx, y + 0.8, cz, hero ? "hero" : "glass");             // tower
        box(1.5, 0.5, 1.5, cx, y + 0.8 + H, cz);                // crown
        if (H > 11) {
          box(0.08, 1.2, 0.08, cx, y + 1.3 + H, cz, "plain");   // antenna
          box(0.2, 0.2, 0.2, cx, y + 2.5 + H, cz, "lit");       // beacon
        }
        break;
      }
      case "warehouse":
        box(3.3, 2.2, 3, cx, y, cz);
        box(1, 0.4, 2.6, cx, y + 2.2, cz);
        unit(cx - 1, y + 2.2, cz + 0.8); unit(cx + 1, y + 2.2, cz - 0.8);
        break;
      case "datacentre":
        for (const dz of [-1.25, 0, 1.25]) box(3.3, 2.2, 0.85, cx, y, cz + dz);
        box(0.6, 0.5, 0.6, cx - 1, y + 2.2, cz - 1.25);
        box(0.6, 0.5, 0.6, cx + 1, y + 2.2, cz + 1.25);
        break;
      case "campus": {
        const tall = hOverride ?? 5 + rand() * 3;
        for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1]]) box(1.4, 2.5 + rand() * 1.5, 1.4, cx + dx, y, cz + dz);
        box(1.4, tall, 1.4, cx + 1, y, cz + 1);
        unit(cx + 1, y + tall, cz + 1, 0.8);
        break;
      }
      case "rowhouse": // two rows of small houses
        for (const dz of [-0.85, 0.85]) for (const dx of [-1, 0, 1]) {
          const h = 0.7 + rand() * 0.5;
          box(0.85, h, 1.3, cx + dx, y, cz + dz);
        }
        break;
      case "mall": { // wide low shopping centre with an atrium and a parking apron
        box(3.3, 1.0, 2.0, cx, y, cz - 0.6);
        box(1.2, 0.5, 1.2, cx, y + 1.0, cz - 0.6);
        box(3.3, 0.05, 1.0, cx, y, cz + 1.1, "plain");
        break;
      }
      case "slab": { // two parallel apartment slabs joined by a core
        const h1 = 3 + rand() * 1.5, h2 = 2.4 + rand() * 1.2;
        box(3.3, h1, 0.95, cx, y, cz - 1.0);
        box(3.3, h2, 0.95, cx, y, cz + 1.0);
        box(0.8, Math.min(h1, h2) * 0.6, 1.1, cx + 1.2, y, cz);
        break;
      }
      case "lshape": { // L-shaped office
        box(3.3, 2.0 + rand() * 1.5, 1.3, cx, y, cz - 1.0);
        const h = 2.0 + rand() * 1.5;
        box(1.3, h, 2.0, cx - 1.0, y, cz + 0.7);
        unit(cx - 1.0, y + h, cz + 0.7, 0.8);
        break;
      }
      case "shops": // four mid-size shop-houses with rooftop units
        for (const dz of [-0.85, 0.85]) for (const dx of [-0.85, 0.85]) {
          const h = 1.0 + rand() * 1.2;
          box(1.4, h, 1.4, cx + dx, y, cz + dz);
          if (rand() < 0.5) unit(cx + dx, y + h, cz + dz, 0.6);
        }
        break;
      case "plaza":
        break; // open paved lot: keeps the city from feeling packed
      case "park":
        for (let k = 0; k < 3; k++) trees.push({ x: cx + (rand() - 0.5) * 2.6, z: cz + (rand() - 0.5) * 2.6, s: 0.9 + rand() * 0.6 });
        break;
      case "solar":
        for (let r = -2; r <= 2; r++) {
          const row = box(3.3, 0.12, 0.5, cx, y + 0.3, cz + r * 0.7, "solar");
          row.rotation.x = -0.35;
        }
        break;
    }
    shrink = false;
    recording = false;
    const chance = type === "plaza" ? 0.1 : type === "solar" || type === "warehouse" || type === "datacentre" ? 0.06 : 0.18;
    for (const [sx, sz] of slots) if (rand() < chance) trees.push({ x: cx + sx * 1.55, z: cz + sz * 1.55, s: 0.8 + rand() * 0.5 });
  }

  footprints.push({ x0: -1.8, x1: 1.8, z0: -1.8, z1: 1.8 }); // crane base
  const forced = new Map(overrides.map((o) => [`${o.i},${o.j}`, o]));
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      const o = forced.get(`${i},${j}`);
      const auto: BlockType = rand() < 0.07 ? "park" : pickType();
      block(o ? o.type : i === 5 && j === 5 ? "plaza" : auto, (i - 5) * PITCH, (j - 5) * PITCH, o?.h, o?.hero); // (5,5) holds the crane, so it stays open
    }
  }

  // elevated highway along x at z = 2.5, metro viaduct along z at x = -12.5
  const HZ = 2.5, VX = -12.5, ext = 33;
  box(ext * 2, 0.4, 1.2, 0, 3.0, HZ, "plain");
  box(ext * 2, 0.03, 0.05, 0, 3.4, HZ, "lit");
  box(1.0, 0.35, ext * 2, VX, 4.6, 0, "plain");
  for (let k = 0; k < GRID + 1; k++) {
    const t = -27.5 + k * PITCH;
    if (t !== VX) box(0.5, 3.0, 0.5, t, 0, HZ, "plain");
    if (t !== HZ) box(0.5, 4.6, 0.5, VX, 0, t, "plain");
  }

  // drop any tree whose crown would touch a building
  const clear = trees.filter((t) => {
    const r = 0.32 * t.s + 0.05;
    return !footprints.some((f) => t.x > f.x0 - r && t.x < f.x1 + r && t.z > f.z0 - r && t.z < f.z1 + r);
  });
  trees.length = 0; trees.push(...clear);

  // ---- trees (instanced) ----
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.05, 0.4, 5).translate(0, 0.2, 0), new THREE.MeshLambertMaterial({ color: p.faceHi }), trees.length);
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 0).translate(0, 0.65, 0), new THREE.MeshLambertMaterial(), trees.length);
  trees.forEach((t, i) => {
    dummy.position.set(t.x, 0.1, t.z); dummy.rotation.set(0, rand() * 6, 0); dummy.scale.setScalar(t.s); dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix); crowns.setMatrixAt(i, dummy.matrix);
    crowns.setColorAt(i, tmp.copy(p.tree).multiplyScalar(0.7 + rand() * 0.6));
  });
  dummy.scale.setScalar(1);
  group.add(trunks, crowns);

  // ---- cars (instanced, driven in update) ----
  const CAR_N = 12;
  const carBody = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.2, 0.34).translate(0, 0.1, 0), new THREE.MeshLambertMaterial(), CAR_N);
  const carTop = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.14, 0.3).translate(-0.04, 0.27, 0), new THREE.MeshLambertMaterial({ color: p.glass }), CAR_N);
  const cars: Car[] = [];
  for (let n = 0; n < CAR_N; n++) {
    const hwy = n < 2;
    const axis = (hwy || rand() < 0.5 ? 0 : 1) as 0 | 1;
    const dir = rand() < 0.5 ? 1 : -1;
    cars.push({
      axis, dir, line: hwy ? HZ : R[Math.floor(rand() * R.length)],
      lane: dir * 0.28 * (axis ? -1 : 1), speed: hwy ? 2.4 + rand() * 0.8 : 0.9 + rand() * 0.8,
      phase: rand() * 60, y: hwy ? 3.4 : 0.04,
    });
    carBody.setColorAt(n, tmp.copy(rand() < 0.3 ? p.win : p.car).lerp(p.faceHi, rand() * 0.25));
  }
  carBody.frustumCulled = carTop.frustumCulled = false;
  group.add(carBody, carTop);

  // ---- metro train on the viaduct ----
  const train = new THREE.Group();
  const trainBody = new THREE.BoxGeometry(0.6, 0.5, 1.5).translate(0, 0.25, 0);
  const trainStrip = new THREE.BoxGeometry(0.62, 0.1, 1.2).translate(0, 0.32, 0);
  for (let k = 0; k < 3; k++) {
    const b = new THREE.Mesh(trainBody, new THREE.MeshLambertMaterial({ color: p.car }));
    const s = new THREE.Mesh(trainStrip, litMat);
    b.position.z = s.position.z = k * 1.65;
    train.add(b, s);
  }
  train.position.set(VX, 4.95, 0);
  group.add(train);

  // ---- people (instanced) walking the sidewalk ring ----
  const PEOPLE = 150, L = 3.4;
  const ppl = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.08, 0.34, 6).translate(0, 0.17, 0), new THREE.MeshLambertMaterial(), PEOPLE);
  const walkers = Array.from({ length: PEOPLE }, (_, i) => {
    ppl.setColorAt(i, tmp.copy(rand() < 0.2 ? p.win : p.person).lerp(p.faceHi, rand() * 0.5));
    return { cx: (Math.floor(rand() * GRID) - 5) * PITCH, cz: (Math.floor(rand() * GRID) - 5) * PITCH, s0: rand() * 4 * L, v: (rand() < 0.5 ? 1 : -1) * (0.25 + rand() * 0.25) };
  });
  ppl.frustumCulled = false;
  group.add(ppl);

  // ---- per-frame motion ----
  const update = (t: number) => {
    cars.forEach((c, i) => {
      const s = ((((c.phase + t * c.speed * c.dir) % 60) + 60) % 60) - 30;
      dummy.position.set(c.axis === 0 ? s : c.line + c.lane, c.y, c.axis === 0 ? c.line + c.lane : s);
      dummy.rotation.set(0, c.axis === 0 ? (c.dir > 0 ? 0 : Math.PI) : c.dir > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
      dummy.updateMatrix();
      carBody.setMatrixAt(i, dummy.matrix); carTop.setMatrixAt(i, dummy.matrix);
    });
    carBody.instanceMatrix.needsUpdate = carTop.instanceMatrix.needsUpdate = true;

    train.position.z = ((t * 3.2 + 20) % 76) - 38;

    walkers.forEach((w, i) => {
      const u = (((w.s0 + t * w.v) % (4 * L)) + 4 * L) % (4 * L);
      const side = Math.floor(u / L), f = (u % L) - L / 2, h = L / 2;
      const [x, z] = side === 0 ? [f, -h] : side === 1 ? [h, f] : side === 2 ? [-f, h] : [-h, -f];
      dummy.position.set(w.cx + x, 0.1 + Math.abs(Math.sin(t * 6 + i)) * 0.03, w.cz + z);
      dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
      ppl.setMatrixAt(i, dummy.matrix);
    });
    ppl.instanceMatrix.needsUpdate = true;
  };
  update(0);
  // hover: light up every window of the block under the pointer, nothing otherwise
  let litKey: string | null = null;
  group.userData.setLit = (k: string | null) => {
    if (k === litKey) return;
    litKey = k;
    for (const l of lightable) l.mesh.material = l.key === k ? l.on : l.off;
  };
  group.userData.pickables = lightable.map((l) => l.mesh);
  group.userData.keyOf = new Map(lightable.map((l) => [l.mesh, l.key] as const));
  group.userData.update = update;
  group.userData.dispose = () => { winTex.dispose(); winMap.dispose(); };
  return group;
}