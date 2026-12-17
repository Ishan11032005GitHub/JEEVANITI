import { useEffect, useRef, useState } from 'react';
import { GRAHAS, RASHIS } from '../lib/kundli';

/**
 * Solar-system Kundli: the Sun, planets at their real heliocentric positions at birth, and the
 * sidereal zodiac as an outer ring. A line from Earth to each graha meets the ring in the rashi it
 * occupies in the Kundli. Drag to rotate, scroll / pinch to zoom.
 */
export default function Kundli3D({ k }) {
  const host = useRef(null);
  const api = useRef({});
  const [spin, setSpin] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => { api.current.setSpin?.(spin); }, [spin]);

  useEffect(() => {
    const el = host.current;
    if (!el || !k) return undefined;
    let disposed = false;
    let cleanup = () => {};

    Promise.all([import('three'), import('three/examples/jsm/controls/OrbitControls.js')]).then(([THREE, { OrbitControls }]) => {
      if (disposed) return;
      let renderer;
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { setFailed(true); return; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 400);
      camera.position.set(0, 30, 39);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true; controls.dampingFactor = 0.06;
      controls.minDistance = 8; controls.maxDistance = 130;
      controls.autoRotate = true; controls.autoRotateSpeed = 0.45;
      controls.enablePan = false;
      api.current.setSpin = (v) => { controls.autoRotate = v; };
      // A trackpad's two-finger scroll (small, smooth steps) scrolls the page; a mouse wheel or a pinch zooms.
      let padUntil = 0;
      const onWheel = (e) => {
        const now = performance.now();
        const smooth = e.deltaMode === 0 && (Math.abs(e.deltaX) > 0.5 || Math.abs(e.deltaY) < 40 || !Number.isInteger(e.deltaY));
        if (smooth && !e.ctrlKey) padUntil = now + 1200;
        if (!e.ctrlKey && now < padUntil) e.stopImmediatePropagation(); // OrbitControls never sees it, page scrolls
      };
      el.addEventListener('wheel', onWheel, { capture: true, passive: true });

      // ecliptic longitude (deg) + distance -> scene position (y is "up" out of the ecliptic)
      const at = (lonDeg, r, y = 0) => { const a = (lonDeg * Math.PI) / 180; return new THREE.Vector3(Math.cos(a) * r, y, -Math.sin(a) * r); };
      const vis = (au) => 2.4 + 3.3 * Math.log2(1 + au); // compress distances so Saturn still fits
      const R = 21; // zodiac ring radius (centred on Earth: rashis are seen from Earth)

      const label = (text, color = '#fff', size = 40, bold = false) => {
        const c = document.createElement('canvas'); const g = c.getContext('2d');
        g.font = `${bold ? '600 ' : ''}${size}px Inter, system-ui, sans-serif`;
        const w = Math.ceil(g.measureText(text).width) + 24; c.width = w; c.height = size + 20;
        g.font = `${bold ? '600 ' : ''}${size}px Inter, system-ui, sans-serif`;
        g.fillStyle = color; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6;
        g.fillText(text, 12, c.height / 2);
        const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
        const h = 1.0 * (size / 40); s.scale.set((h * w) / c.height, h, 1);
        return s;
      };
      const glowTex = (inner, outer) => {
        const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
        const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(1, outer);
        g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
      };

      // --- stars ---
      const sp = new Float32Array(1500 * 3);
      for (let i = 0; i < 1500; i++) {
        const r = 80 + Math.random() * 120; const t = Math.random() * Math.PI * 2; const p = Math.acos(2 * Math.random() - 1);
        sp.set([r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t)], i * 3);
      }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
      scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, transparent: true, opacity: 0.6 })));

      // --- Sun ---
      const sun = new THREE.Mesh(new THREE.SphereGeometry(1.1, 48, 48), new THREE.MeshBasicMaterial({ color: 0xffb347 }));
      scene.add(sun);
      const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,190,90,.9)', 'rgba(255,120,40,0)'), transparent: true, depthWrite: false }));
      sunGlow.scale.set(6, 6, 1); scene.add(sunGlow);
      scene.add(new THREE.PointLight(0xfff1d6, 2.2, 0, 0));
      scene.add(new THREE.AmbientLight(0x6a5a9a, 0.9));

      // --- planets on their orbits ---
      const sizes = { mercury: 0.22, venus: 0.34, earth: 0.36, mars: 0.28, jupiter: 0.8, saturn: 0.68 };
      const colors = { mercury: '#9c9c9c', venus: '#e9d3a5', earth: '#4f8fd8', mars: '#d2553a', jupiter: '#d8b07a', saturn: '#d9c48c' };
      const pos = {};
      Object.entries(k.helio).forEach(([name, v]) => {
        const r = Math.hypot(v.x, v.y);
        const lon = (Math.atan2(v.y, v.x) * 180) / Math.PI;
        const d = vis(r);
        const p = at(lon, d, v.z * 1.5);
        pos[name] = p;
        const orbit = new THREE.LineLoop(
          new THREE.BufferGeometry().setFromPoints(Array.from({ length: 160 }, (_, i) => at((i / 160) * 360, d))),
          new THREE.LineBasicMaterial({ color: 0x8a7cc0, transparent: true, opacity: 0.35 }),
        );
        scene.add(orbit);
        const m = new THREE.Mesh(new THREE.SphereGeometry(sizes[name], 32, 32), new THREE.MeshStandardMaterial({ color: colors[name], roughness: 0.8, metalness: 0.05 }));
        m.position.copy(p); scene.add(m);
        if (name === 'saturn') {
          const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.4, 48), new THREE.MeshBasicMaterial({ color: 0xd9c48c, side: THREE.DoubleSide, transparent: true, opacity: 0.6 }));
          ring.position.copy(p); ring.rotation.x = -Math.PI / 2.6; scene.add(ring);
        }
        const l = label(name[0].toUpperCase() + name.slice(1), name === 'earth' ? '#9fd0ff' : '#e9e4ff', 30);
        l.position.copy(p).add(new THREE.Vector3(0, sizes[name] + 0.6, 0)); scene.add(l);
      });

      // Moon beside Earth, in its true geocentric direction
      const moonG = k.grahas.find((g) => g.key === 'moon');
      const moonPos = pos.earth.clone().add(at(moonG.tropical, 0.9));
      const moon = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 24), new THREE.MeshStandardMaterial({ color: '#d9d7e8' }));
      moon.position.copy(moonPos); scene.add(moon);

      // --- sidereal zodiac ring ---
      const earthFlat = pos.earth.clone(); earthFlat.y = 0;
      const zod = new THREE.Group(); zod.position.copy(earthFlat); scene.add(zod);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xe8b84a, transparent: true, opacity: 0.75 });
      [[R, 0.05], [R + 2.2, 0.03]].forEach(([r, t]) => {
        const torus = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 240), ringMat);
        torus.rotation.x = Math.PI / 2; zod.add(torus);
      });
      const start = k.ayanamsa; // sidereal 0° Mesh, in tropical longitude
      for (let i = 0; i < 12; i++) {
        const a0 = start + i * 30;
        const tick = new THREE.Line(new THREE.BufferGeometry().setFromPoints([at(a0, R), at(a0, R + 2.2)]), new THREE.LineBasicMaterial({ color: 0xe8b84a }));
        zod.add(tick);
        const isLagna = i === k.lagna.sign;
        if (isLagna) { // highlight the Lagna sign
          const shape = new THREE.RingGeometry(R, R + 2.2, 32, 1, ((a0) * Math.PI) / 180, (30 * Math.PI) / 180);
          const seg = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ color: 0xd9692a, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
          seg.rotation.x = -Math.PI / 2; zod.add(seg);
        }
        const l = label(`${RASHIS[i][0]} · ${RASHIS[i][1]}`, isLagna ? '#ffb27a' : '#f3e3b5', 34, isLagna);
        l.position.copy(at(a0 + 15, R + 1.1, 0.4)); zod.add(l);
      }

      // --- grahas as seen from Earth: line Earth -> zodiac ring ---
      // The ring is centred on Earth, so a ray from Earth at a longitude lands exactly in that rashi.
      const hitRing = (from, lonDeg) => from.clone().add(at(lonDeg, R));
      const lagnaPoint = hitRing(earthFlat, k.lagna.tropical);
      const lagnaLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([earthFlat, lagnaPoint]), new THREE.LineDashedMaterial({ color: 0xff8a3d, dashSize: 0.5, gapSize: 0.3 }));
      lagnaLine.computeLineDistances(); scene.add(lagnaLine);
      const lagnaLbl = label('Lagna', '#ff9a5a', 38, true); lagnaLbl.position.copy(lagnaPoint).add(new THREE.Vector3(0, 1.4, 0)); scene.add(lagnaLbl);

      const byKey = Object.fromEntries(GRAHAS.map((g) => [g.key, g]));
      k.grahas.forEach((g, idx) => {
        const p = hitRing(earthFlat, g.tropical);
        const color = new THREE.Color(byKey[g.key].color);
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([earthFlat, p]), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.45 }));
        scene.add(line);
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 20), new THREE.MeshBasicMaterial({ color }));
        dot.position.copy(p); scene.add(dot);
        const lift = 0.9 + (idx % 3) * 0.85; // stagger labels that share a sign
        const l = label(g.name, byKey[g.key].color, 30, true); l.position.copy(p).add(new THREE.Vector3(0, lift, 0)); scene.add(l);
      });

      // --- size + loop ---
      const resize = () => { const w = el.clientWidth; const h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.position.setLength(49 * Math.max(1, 1.15 / camera.aspect)); camera.updateProjectionMatrix(); };
      resize();
      const ro = new ResizeObserver(resize); ro.observe(el);
      let raf = 0; let visible = true;
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); });
      io.observe(el);
      const clock = new THREE.Clock();
      function loop() {
        cancelAnimationFrame(raf);
        const tick = () => {
          if (!visible || document.hidden) return;
          const t = clock.getElapsedTime();
          sunGlow.scale.setScalar(6 + Math.sin(t * 2) * 0.35);
          controls.update(); renderer.render(scene, camera);
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      }
      const onVis = () => { if (!document.hidden && visible) loop(); };
      document.addEventListener('visibilitychange', onVis);
      loop();

      cleanup = () => {
        cancelAnimationFrame(raf); el.removeEventListener('wheel', onWheel, { capture: true }); ro.disconnect(); io.disconnect(); controls.dispose();
        document.removeEventListener('visibilitychange', onVis);
        scene.traverse((o) => { o.geometry?.dispose?.(); o.material?.map?.dispose?.(); o.material?.dispose?.(); });
        renderer.dispose(); renderer.domElement.remove();
      };
    }).catch((e) => { console.error('Kundli3D', e); setFailed(true); });

    return () => { disposed = true; cleanup(); };
  }, [k]);

  return (
    <div className="k3d">
      <div className="k3d__canvas" ref={host} data-lenis-prevent aria-label="3D view of the solar system at your birth time" role="img" />
      {failed && <p className="k3d__fail">3D view isn’t supported on this device. Your Kundli chart and table are below.</p>}
      <div className="k3d__bar">
        <span>Drag to rotate · scroll or pinch to zoom</span>
        <button type="button" className="chip" onClick={() => setSpin(!spin)}>{spin ? 'Pause rotation' : 'Rotate'}</button>
      </div>
    </div>
  );
}
