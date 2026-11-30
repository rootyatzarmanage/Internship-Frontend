import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { SLIDES, type Zone } from "./platformMap.slides";
import { createCity, mulberry32, readPalette } from "./platformMap.city";
import { createCrane, FREE_HOOK_Y, JIB_LEN, CARGO_DROP } from "./platformMap.crane";
import { SIDE_MQ, computeView, freeRect } from "./platformMap.layout";
import "./platformMap.css";

const AUTOPLAY_MS = 5000;
const FADE_MS = 250;
const pad2 = (n: number) => String(n).padStart(2, "0");
const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--pm-accent)]";

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useLayoutEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return matches;
}

/** Static isometric city shown when WebGL is unavailable. */
function StaticCity() {
  const rand = mulberry32(7);
  const s = 12, gap = 1.25, n = 9;
  const P = (x: number, y: number, z: number) =>
    `${((x - z) * s * 0.866).toFixed(1)},${(((x + z) * 0.5 - y) * s).toFixed(1)}`;
  const boxes: ReactElement[] = [];
  for (let sum = 0; sum < n * 2 - 1; sum++) {
    for (let i = 0; i < n; i++) {
      const j = sum - i;
      if (j < 0 || j >= n) continue;
      const x = i * gap, z = j * gap, w = 1, d = 1, h = 0.6 + rand() * 3.2;
      const st = { stroke: "var(--pm-edge)", strokeOpacity: 0.7, strokeWidth: 1 };
      boxes.push(
        <g key={`${i}-${j}`}>
          <polygon points={[P(x, 0, z + d), P(x + w, 0, z + d), P(x + w, h, z + d), P(x, h, z + d)].join(" ")} style={{ fill: "var(--pm-face-lo)", ...st }} />
          <polygon points={[P(x + w, 0, z), P(x + w, 0, z + d), P(x + w, h, z + d), P(x + w, h, z)].join(" ")} style={{ fill: "var(--pm-face-hi)", ...st }} />
          <polygon points={[P(x, h, z), P(x + w, h, z), P(x + w, h, z + d), P(x, h, z + d)].join(" ")} style={{ fill: "var(--pm-pad)", ...st }} />
        </g>,
      );
    }
  }
  return (
    <svg viewBox="-150 -70 300 230" className="absolute inset-0 h-full w-full" role="img" aria-label="Isometric city of the platform">
      <g transform="translate(0,20)">{boxes}</g>
    </svg>
  );
}

export default function PlatformMap() {
  const sectionRef = useRef<HTMLElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const reduced = usePrefersReducedMotion();
  const side = useMediaQuery(SIDE_MQ); // true: card left / map right. false: map on top / card bottom sheet
  const sideRef = useRef(side);
  const relayoutRef = useRef<(() => void) | null>(null);
  sideRef.current = side;
  const [active, setActive] = useState(0);
  const [shown, setShown] = useState(0); // slide whose text is on screen
  const [fading, setFading] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(false);
  const [noGL, setNoGL] = useState(false);

  const activeRef = useRef(0);
  const reducedRef = useRef(reduced);
  activeRef.current = active;
  reducedRef.current = reduced;

  const total = SLIDES.length;
  const go = useCallback((d: number) => setActive((i) => (i + d + total) % total), [total]);

  // text cross-fade (~250ms out, then in)
  useEffect(() => {
    if (active === shown) return;
    if (reduced) { setShown(active); return; }
    setFading(true);
    const t = window.setTimeout(() => { setShown(active); setFading(false); }, FADE_MS);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reduced]);

  // autoplay: 5s, paused on hover/focus/off-screen, never with reduced motion
  useEffect(() => {
    if (reduced || hovered || focused || !inView) return;
    const t = window.setTimeout(() => go(1), AUTOPLAY_MS);
    return () => window.clearTimeout(t);
  }, [active, reduced, hovered, focused, inView, go]);

  // keyboard arrows while the section is on screen
  useEffect(() => {
    if (!inView) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inView, go]);

  // hide card + scene until the one-time intro plays
  useLayoutEffect(() => {
    if (reducedRef.current) return;
    gsap.set([cardRef.current, mountRef.current], { opacity: 0 });
  }, []);

  // re-fit the camera whenever the layout flips (card moves, free area changes)
  useLayoutEffect(() => { relayoutRef.current?.(); }, [side]);

  // three.js scene
  useEffect(() => {
    const root = sectionRef.current!;
    const mount = mountRef.current!;
    const palette = readPalette(root);
    const backgroundColor = new THREE.Color("#171717");

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
  alpha: false,
  antialias: true,
  powerPreference: "high-performance",
});
    } catch {
      setNoGL(true);
      gsap.set([cardRef.current, mount], { opacity: 1 });
      return;
    }
    renderer.setClearColor(backgroundColor, 1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.style.display = "block";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = backgroundColor;
    scene.fog = new THREE.Fog(backgroundColor, 85, 160);
    scene.add(new THREE.AmbientLight(0xffffff, 0.8));

    const sun = new THREE.DirectionalLight(0xffffff, 1.9);
    sun.position.set(-25, 65, 35);
    sun.castShadow = true;
    const small = mount.clientWidth < 768;
    sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 200 });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.05;
    sun.shadow.radius = 3;
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0x1fa8f0, 0.7); // cool side rim light
    rim.position.set(60, 18, -20);
    scene.add(rim);

    // the city (created once; animated via city.userData.update in frame())
    const city = createCity(palette, SLIDES.flatMap((s) => (s.block ? [s.block] : [])));
    scene.add(city);

    // highlight volume + ground plate
    const unit = new THREE.BoxGeometry(1, 1, 1);
    unit.translate(0, 0.5, 0);
    const hl = new THREE.Mesh(
      unit,
      new THREE.MeshBasicMaterial({ color: palette.hlFill, transparent: true, opacity: palette.hlFillOpacity, depthWrite: false }),
    );
    hl.add(new THREE.LineSegments(new THREE.EdgesGeometry(unit), new THREE.LineBasicMaterial({ color: palette.hlEdge, transparent: true, opacity: 0.9, depthTest: false })));
    hl.renderOrder = 10;
    const plateGeo = new THREE.PlaneGeometry(1, 1);
    plateGeo.rotateX(-Math.PI / 2);
    const plate = new THREE.Mesh(
      plateGeo,
      new THREE.MeshBasicMaterial({ color: palette.hlFill, transparent: true, opacity: palette.hlPlateOpacity, depthWrite: false }),
    );
    plate.renderOrder = 9;
    scene.add(hl, plate);

    // tower crane: follows the cursor, carries the cube, sets it down on a hovered zone
    const crane = createCrane(palette);
    scene.add(crane.root);

    // fixed orthographic camera
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
    camera.position.set(52, 44, 52);
    camera.lookAt(0, 0, 0);

    // Fit the city into the part of the canvas the card does not cover, and centre it there.
    const resize = () => {
      const w = mount.clientWidth, h = mount.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
      const c = cardRef.current;
      // offset* ignores the intro's transform animation, so the measurement is stable
      const free = freeRect(
        sideRef.current, w, h,
        c ? { left: c.offsetLeft, top: c.offsetTop, width: c.offsetWidth, height: c.offsetHeight } : null,
      );
      const v = computeView(w, h, free);
      camera.left = v.left; camera.right = v.right;
      camera.top = v.top; camera.bottom = v.bottom;
      camera.setViewOffset(w, h, v.offX, v.offY, w, h);
      camera.updateProjectionMatrix();
    };
    relayoutRef.current = resize;
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    if (cardRef.current) ro.observe(cardRef.current); // text wrap / font load / layout flip changes the card
    window.addEventListener("resize", resize);
    resize();

    const keys = ["x", "z", "w", "d", "h"] as const;
    const cur: Zone = { ...SLIDES[activeRef.current].zone };
    let raf = 0, last = 0, t = 0, running = false;
    // windows light for the hovered building, or else for the building the crane is on
    let hoverKey: string | null = null, slideKey: string | null = null, litFor = -1;
    const keyFor = (idx: number) => { const b = SLIDES[idx].block; return b ? `${(b.i - 5) * 5},${(b.j - 5) * 5}` : null; };
    const applyLit = () => city.userData.setLit(hoverKey ?? slideKey);

    // ---- crane + pointer
    const zones = SLIDES.map((sl) => sl.zone);
    const boxes = zones.map((z) => new THREE.Box3(
      new THREE.Vector3(z.x - z.w / 2 - 0.3, 0, z.z - z.d / 2 - 0.3),
      new THREE.Vector3(z.x + z.w / 2 + 0.3, z.h, z.z + z.d / 2 + 0.3),
    ));
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    const ptr = { on: false, x: 0, z: 0, zone: -1 };
    const a0 = zones[activeRef.current];
    let phi = -Math.atan2(a0.z, a0.x), rad = Math.hypot(a0.x, a0.z), hookY = FREE_HOOK_Y;
    let swayX = 0, swayZ = 0, cand = -1, candSince = 0;
    const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
    crane.pose(phi, rad, hookY, 0, 0);

    const aim = (e: PointerEvent) => {
      const r = mount.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      let best = -1, bestD = Infinity;
      boxes.forEach((b, i) => {
        if (ray.ray.intersectBox(b, hit)) {
          const d = hit.distanceTo(ray.ray.origin);
          if (d < bestD) { bestD = d; best = i; }
        }
      });
      ptr.zone = best;
      if (ray.ray.intersectPlane(ground, hit)) { ptr.x = hit.x; ptr.z = hit.z; }
      ptr.on = true;
      // light up the building block under the cursor
      const hits = ray.intersectObjects(city.userData.pickables as THREE.Object3D[], false);
      hoverKey = hits.length ? (city.userData.keyOf as Map<THREE.Object3D, string>).get(hits[0].object) ?? null : null;
      applyLit();
    };
    const onLeave = () => { ptr.on = false; ptr.zone = -1; hoverKey = null; applyLit(); };
    const onUp = (e: PointerEvent) => { if (e.pointerType !== "mouse") onLeave(); };
    mount.addEventListener("pointermove", aim);
    mount.addEventListener("pointerdown", aim);
    mount.addEventListener("pointerleave", onLeave);
    mount.addEventListener("pointerup", onUp);

    const driveCrane = (now: number, dt: number, calm: boolean) => {
      const focus = ptr.on && ptr.zone >= 0 ? ptr.zone : ptr.on ? -1 : activeRef.current;
      const z = focus >= 0 ? zones[focus] : null;
      const tx = z ? z.x : ptr.x, tz = z ? z.z : ptr.z;

      // hovering a zone for a moment makes it the active slide
      if (ptr.on && ptr.zone >= 0) {
        if (cand !== ptr.zone) { cand = ptr.zone; candSince = now; }
        else if (now - candSince > 150 && cand !== activeRef.current) setActive(cand);
      } else cand = -1;

      const goalPhi = -Math.atan2(tz, tx);
      let dphi = goalPhi - phi;
      dphi = Math.atan2(Math.sin(dphi), Math.cos(dphi));
      const goalR = clamp(Math.hypot(tx, tz), 3, JIB_LEN - 2);
      const prevPhi = phi, prevR = rad;
      phi += dphi * (calm ? 1 : 1 - Math.exp(-dt * 2.6));
      rad += (goalR - rad) * (calm ? 1 : 1 - Math.exp(-dt * 3.2));

      const hx = rad * Math.cos(phi), hz = -rad * Math.sin(phi);
      const arrived = !!z && Math.hypot(hx - tx, hz - tz) < 0.8;
      const goalY = arrived ? z!.h + CARGO_DROP : FREE_HOOK_Y;
      hookY += (goalY - hookY) * (calm ? 1 : 1 - Math.exp(-dt * 3));

      // the load swings against the motion (simple damped pendulum) and spins slowly in transit
      if (calm || dt < 1e-4) { swayX = swayZ = 0; }
      else {
        const vr = (rad - prevR) / dt, vt = (rad * (phi - prevPhi)) / dt;
        // stronger response to trolley / slew velocity, then damp back toward zero
        const k = 1 - Math.exp(-dt * 3.5);
        const damp = 1 - Math.exp(-dt * 2.2);
        swayX += (clamp(-vr * 0.07, -1.6, 1.6) - swayX) * k;
        swayZ += (clamp( vt * 0.07, -1.6, 1.6) - swayZ) * k;
        // extra damping so it settles quickly once the crane stops
        swayX *= 1 - damp * 0.15;
        swayZ *= 1 - damp * 0.15;
        const ry = crane.cargo.rotation.y;
        crane.cargo.rotation.y = arrived
          ? ry + (Math.round(ry / (Math.PI / 2)) * (Math.PI / 2) - ry) * k
          : ry + dt * 0.7;
      }
      crane.pose(phi, rad, hookY, swayX, swayZ);
    };

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const target = SLIDES[activeRef.current].zone;
      if (litFor !== activeRef.current) { litFor = activeRef.current; slideKey = keyFor(litFor); applyLit(); }
      const calm = reducedRef.current;
      const k = calm ? 1 : 1 - Math.exp(-dt * 5);
      for (const key of keys) cur[key] += (target[key] - cur[key]) * k;
      hl.position.set(cur.x, 0, cur.z);
      hl.scale.set(cur.w, cur.h, cur.d);
      plate.position.set(cur.x, 0.06, cur.z);
      plate.scale.set(cur.w, 1, cur.d);
      t += dt;
      if (!calm) city.userData.update(t); // cars, train, people
      driveCrane(now, dt, calm);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    // pause rendering off-screen; play the intro once on first view
    let introDone = false;
    const io = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting);
      if (!entry.isIntersecting) return stop();
      start();
      if (introDone) return;
      introDone = true;
      if (reducedRef.current) return;
      gsap.fromTo(cardRef.current, { opacity: 0, ...(sideRef.current ? { x: -40 } : { y: 40 }) },
        { opacity: 1, x: 0, y: 0, duration: 0.6, ease: "power3.out", clearProps: "transform" });
      gsap.to(mount, { opacity: 1, duration: 1, ease: "power2.out" });
    }, { threshold: 0.15 });
    io.observe(root);

    return () => {
      stop(); io.disconnect(); ro.disconnect(); window.removeEventListener("resize", resize); relayoutRef.current = null;
      mount.removeEventListener("pointermove", aim);
      mount.removeEventListener("pointerdown", aim);
      mount.removeEventListener("pointerleave", onLeave);
      mount.removeEventListener("pointerup", onUp);
      gsap.killTweensOf([cardRef.current, mount]);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => {
          const l = x as THREE.MeshLambertMaterial;
          l.map?.dispose();
          l.emissiveMap?.dispose(); // window texture
          x.dispose();
        });
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  // touch swipe
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s = touch.current; touch.current = null;
    if (!s) return;
    const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
  };

  return (
    <section
      ref={sectionRef}
      className="pm-root relative h-[100svh] min-h-[560px] w-full overflow-hidden"
      aria-roledescription="carousel"
      aria-label="Platform map"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div ref={mountRef} className="absolute inset-0" style={{ touchAction: "pan-y" }}>
        {noGL && <StaticCity />}
      </div>

      <div
        ref={cardRef}
        onFocus={() => setFocused(true)}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocused(false); }}
        className={`absolute z-10 ${
          side
            ? "left-0 top-[9%] w-[clamp(260px,32vw,340px)]"
            : "inset-x-0 bottom-0 max-w-[560px] pb-[max(1.25rem,env(safe-area-inset-bottom))]"
        }`}
        style={{ textShadow: "0 1px 12px rgba(0,0,0,0.55), 0 0 24px rgba(0,0,0,0.35)" }}
      >
        {/* Every slide's text is stacked in one grid cell (inactive ones invisible), so the card
            is always as tall as the longest slide and neither the card nor the map jumps on change. */}
        <div className="mb-4 flex items-start justify-between gap-3 text-[13px] tabular-nums text-[color:var(--pm-muted)]">
          <span aria-label={`Slide ${active + 1} of ${total}`} className="shrink-0">
            <span className="font-medium text-[color:var(--pm-text)]">{pad2(active + 1)}</span>
            <span className="opacity-50"> / {pad2(total)}</span>
          </span>
          <span className="grid text-right tracking-wide" style={{ opacity: fading ? 0 : 1, transition: reduced ? "none" : `opacity ${FADE_MS}ms ease` }}>
            {SLIDES.map((s, i) => (
              <span key={s.id} aria-hidden={i !== shown} className={`col-start-1 row-start-1 ${i === shown ? "" : "invisible"}`}>{s.tag}</span>
            ))}
          </span>
        </div>

        <div
          aria-live="polite"
          aria-atomic="true"
          className="grid"
          style={{ opacity: fading ? 0 : 1, transition: reduced ? "none" : `opacity ${FADE_MS}ms ease` }}
        >
          {SLIDES.map((s, i) => (
            <div key={s.id} aria-hidden={i !== shown} className={`col-start-1 row-start-1 ${i === shown ? "" : "invisible"}`}>
              <h2 className="text-[22px] font-medium leading-[1.2] tracking-tight text-[color:var(--pm-text)] sm:text-[26px]">{s.title}</h2>
              <p className="mt-3 text-[14px] font-light leading-[1.6] text-[color:var(--pm-muted)] sm:text-[15px] sm:leading-[1.65]">{s.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex items-center gap-4">
          <div className="flex flex-1 items-center gap-1">
            {SLIDES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Go to slide ${i + 1}: ${s.title}`}
                aria-current={i === active ? "true" : undefined}
                className={`group flex h-6 flex-1 items-center ${focusRing}`}
              >
                <span
                  className="block h-[2px] w-full rounded-full transition-colors duration-200 group-hover:bg-[color:var(--pm-accent)]"
                  style={{ background: i === active ? "var(--pm-accent)" : "var(--pm-dot)" }}
                />
              </button>
            ))}
          </div>
          <div className="flex gap-1.5">
            {([["Previous slide", -1, "M15 6l-6 6 6 6"], ["Next slide", 1, "M9 6l6 6-6 6"]] as const).map(([label, d, path]) => (
              <button
                key={label}
                type="button"
                onClick={() => go(d)}
                aria-label={label}
                className={`flex h-10 w-10 items-center justify-center rounded-lg md:h-9 md:w-9 border border-white/15 bg-white/5 text-[color:var(--pm-text)] transition-colors hover:border-[color:var(--pm-accent)] hover:bg-[color:var(--pm-accent)] hover:text-white ${focusRing}`}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={path} />
                </svg>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}