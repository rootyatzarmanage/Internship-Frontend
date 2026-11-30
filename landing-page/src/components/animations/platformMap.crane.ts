import * as THREE from "three";
import type { Palette } from "./platformMap.city";

export const MAST_H = 28;
export const JIB_LEN = 40;
export const COUNTER = 11;
export const TROLLEY_Y = MAST_H - 0.15; // world height of the trolley
export const FREE_HOOK_Y = 24.5; // carries the load clear of the tallest tower
export const CARGO_DROP = 2.15; // hook height above a zone's roof when set down

/**
 * Tower crane at the city centre.
 * Static lattice mast, slewing jib + counter-jib, trolley, cable, hook block and a framed load cube.
 * Visual language matches the rest of the city (Lambert + edge lines, dark + cyan accents).
 */
export function createCrane(p: Palette) {
  const root = new THREE.Group();

  // Materials – kept in the same family as the city so the crane doesn’t feel like a different renderer
  const white = new THREE.MeshLambertMaterial({ color: p.faceHi });
  const mid = new THREE.MeshLambertMaterial({ color: new THREE.Color(p.faceHi).lerp(p.faceLo, 0.35) });
  const darkM = new THREE.MeshLambertMaterial({ color: p.faceLo });
  const accent = new THREE.MeshLambertMaterial({ color: p.markerEdge, emissive: p.markerEdge, emissiveIntensity: 0.25 });
  const lineMat = new THREE.LineBasicMaterial({ color: p.edge, transparent: true, opacity: 0.9 });
  const edgeMat = new THREE.LineBasicMaterial({ color: p.edge, transparent: true, opacity: p.edgeOpacity });
  // load parts ignore depth so the cube is never hidden behind a taller tower
  const loadMat = new THREE.MeshLambertMaterial({ color: p.markerFill, depthTest: false });
  const loadEdge = new THREE.LineBasicMaterial({ color: p.markerEdge, depthTest: false, transparent: true, opacity: 0.95 });
  const sling = new THREE.LineBasicMaterial({ color: p.markerEdge, depthTest: false, transparent: true, opacity: 0.85 });
  const cableMat = new THREE.LineBasicMaterial({ color: p.edge, transparent: true, opacity: 0.95 });

  function bx(
    parent: THREE.Object3D,
    w: number, h: number, d: number,
    x: number, y: number, z: number,
    mat: THREE.Material = white,
    edge: THREE.LineBasicMaterial = edgeMat,
  ) {
    const g = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), edge));
    parent.add(m);
    return m;
  }

  function lines(parent: THREE.Object3D, pts: number[], mat: THREE.LineBasicMaterial = lineMat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const l = new THREE.LineSegments(g, mat);
    parent.add(l);
    return l;
  }

  // ── Base + lattice mast ──────────────────────────────────────────────────
  // Concrete-looking pad
  bx(root, 3.2, 0.45, 3.2, 0, 0.25, 0, mid);
  bx(root, 2.4, 0.35, 2.4, 0, 0.55, 0, darkM);

  const mh = MAST_H - 0.9;
  const c = 0.55; // half-width of mast legs
  // four vertical legs
  for (const sx of [-c, c]) for (const sz of [-c, c]) {
    bx(root, 0.18, mh, 0.18, sx, 0.7 + mh / 2, sz, white);
  }

  // denser lattice bracing (X + horizontal rings)
  const corners = [[-c, -c], [c, -c], [c, c], [-c, c]] as const;
  const mp: number[] = [];
  const step = 1.15;
  for (let y = 0.7; y + step <= MAST_H + 0.05; y += step) {
    for (let f = 0; f < 4; f++) {
      const a = corners[f];
      const b = corners[(f + 1) % 4];
      // horizontal ring
      mp.push(a[0], y, a[1], b[0], y, b[1]);
      // diagonal X
      mp.push(a[0], y, a[1], b[0], y + step, b[1]);
      mp.push(b[0], y, b[1], a[0], y + step, a[1]);
    }
  }
  lines(root, mp);

  // small cabin / machinery platform near the top of the mast
  bx(root, 1.6, 0.9, 1.4, 0, MAST_H - 1.1, 0.9, darkM);
  bx(root, 0.7, 0.55, 0.55, 0.9, MAST_H - 0.85, 0.9, accent); // accent panel

  // ── Slewing assembly (rotates around the mast) ───────────────────────────
  const slew = new THREE.Group();
  slew.position.y = MAST_H;
  root.add(slew);

  // turntable
  bx(slew, 1.6, 0.4, 1.6, 0, -0.15, 0, mid);
  bx(slew, 1.1, 0.25, 1.1, 0, 0.1, 0, darkM);

  // operator cabin (stylised)
  bx(slew, 0.85, 0.7, 0.7, 1.35, 0.2, 0.95, darkM);
  bx(slew, 0.55, 0.4, 0.45, 1.35, 0.35, 0.95, accent);

  // A-frame / king-post above the turntable
  bx(slew, 0.16, 5.2, 0.16, 0, 2.55, 0, white);
  lines(slew, [
    0, 5.1, 0,  14, 0.55, 0,
    0, 5.1, 0,  28, 0.55, 0,
    0, 5.1, 0,  -8, 0.55, 0,
  ]);

  // jib + counter-jib truss builder
  const truss = (x0: number, x1: number, height = 0.7) => {
    const L = x1 - x0;
    const mid = (x0 + x1) / 2;
    // top and bottom chords
    bx(slew, L, 0.11, 0.11, mid, 0, -0.32, white);
    bx(slew, L, 0.11, 0.11, mid, 0,  0.32, white);
    bx(slew, L, 0.11, 0.11, mid, height, 0, white);
    // diagonal web
    const pts: number[] = [];
    const seg = 1.8;
    for (let x = x0; x + seg <= x1 + 0.02; x += seg) {
      for (const z of [-0.32, 0.32]) {
        pts.push(x, 0, z, x + seg * 0.5, height, 0);
        pts.push(x + seg * 0.5, height, 0, x + seg, 0, z);
      }
      // vertical posts
      pts.push(x, 0, -0.32, x, height, 0);
      pts.push(x, 0,  0.32, x, height, 0);
    }
    lines(slew, pts);
  };

  truss(0, JIB_LEN, 0.75);          // main jib
  truss(-COUNTER, 0, 0.55);         // counter-jib (shorter)

  // counterweight blocks
  bx(slew, 2.4, 1.3, 1.4, -COUNTER + 0.9, -0.55, 0, darkM);
  bx(slew, 1.8, 0.9, 1.1, -COUNTER + 0.6, 0.35, 0, mid);

  // ── Trolley, cable, hook and load ────────────────────────────────────────
  const trolley = new THREE.Group();
  trolley.position.set(10, -0.15, 0);
  slew.add(trolley);

  // trolley body + side plates
  bx(trolley, 0.9, 0.28, 0.95, 0, -0.12, 0, darkM);
  bx(trolley, 0.15, 0.45, 0.7, -0.4, -0.05, 0, mid);
  bx(trolley, 0.15, 0.45, 0.7,  0.4, -0.05, 0, mid);
  // small rollers indication
  bx(trolley, 0.22, 0.18, 0.22, -0.35, 0.12, 0.35, accent);
  bx(trolley, 0.22, 0.18, 0.22,  0.35, 0.12, 0.35, accent);

  // cable (updated every frame by pose)
  const cableGeo = new THREE.BufferGeometry();
  cableGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, -5, 0], 3));
  const cable = new THREE.Line(cableGeo, cableMat);
  trolley.add(cable);

  // hook block
  const hook = new THREE.Group();
  trolley.add(hook);
  bx(hook, 0.38, 0.42, 0.38, 0, -0.12, 0, loadMat, loadEdge);
  // small sheave detail
  bx(hook, 0.22, 0.18, 0.22, 0, 0.12, 0, accent, loadEdge);

  // framed cargo cube + sling
  const cargo = new THREE.Group();
  cargo.position.y = -1.65;
  hook.add(cargo);

  // main cube
  const cube = bx(cargo, 1.05, 1.05, 1.05, 0, 0, 0, loadMat, loadEdge);
  // thin lifting frame around the top
  bx(cargo, 1.25, 0.08, 1.25, 0, 0.58, 0, accent, loadEdge);
  // corner posts of the frame
  for (const sx of [-0.55, 0.55]) for (const sz of [-0.55, 0.55]) {
    bx(cargo, 0.08, 0.22, 0.08, sx, 0.48, sz, accent, loadEdge);
  }

  // four-point sling lines from the top of the hook block down to the frame corners
  const h = 0.52;
  lines(cargo, [
    -h, 0.55, -h,  0, 1.55, 0,
     h, 0.55, -h,  0, 1.55, 0,
     h, 0.55,  h,  0, 1.55, 0,
    -h, 0.55,  h,  0, 1.55, 0,
  ], sling);

  // keep load always on top of buildings
  [hook, cargo, cube].forEach((o) => o.traverse((x) => (x.renderOrder = 11)));

  /**
   * Place the load.
   * @param phi     jib angle in radians
   * @param radius  trolley distance from mast centre
   * @param hookY   absolute world Y of the hook
   * @param swayX   lateral sway in jib local space
   * @param swayZ   longitudinal sway in jib local space
   */
  function pose(phi: number, radius: number, hookY: number, swayX: number, swayZ: number) {
    slew.rotation.y = phi;
    trolley.position.x = radius;
    const len = Math.max(0.5, TROLLEY_Y - hookY);
    hook.position.set(swayX, -len, swayZ);
    const pos = cableGeo.attributes.position as THREE.BufferAttribute;
    pos.setXYZ(1, swayX, -len, swayZ);
    pos.needsUpdate = true;
  }

  return { root, cargo, pose };
}
