import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

/**
 * Home-page solar system. Sun, eight planets (+ Moon), asteroid belt and a starfield, all drawn
 * procedurally (no image downloads). The page scroll drives a zoom: `progress.current` (0..1, set by
 * the hero) dollies the camera from the wide view into the Sun. Drag rotates, pinch/buttons zoom,
 * tap a planet to follow it. Custom controls (not OrbitControls) so vertical swipes and the wheel
 * still scroll the page. Pauses off-screen; still frame for reduced motion; nothing without WebGL.
 */
export const BODIES = [
  { key: 'sun', name: 'Sun', r: 2.0 },
  { key: 'mercury', name: 'Mercury', a: 4.3, r: 0.22, c: ['#9b8f86', '#6e655f'], p: 0.24 },
  { key: 'venus', name: 'Venus', a: 5.7, r: 0.36, c: ['#e9c98f', '#c99b5a'], p: 0.62 },
  { key: 'earth', name: 'Earth', a: 7.3, r: 0.38, c: ['#2f6fbf', '#3d8a4a'], p: 1 },
  { key: 'moon', name: 'Moon', parent: 'earth', a: 0.85, r: 0.11, c: ['#cfcac2', '#8d8880'], p: 0.075 },
  { key: 'mars', name: 'Mars', a: 8.9, r: 0.28, c: ['#c4552d', '#8a3a20'], p: 1.88 },
  { key: 'jupiter', name: 'Jupiter', a: 13.6, r: 0.95, c: ['#d9b48a', '#a8754d', '#efdcc0'], p: 11.9, bands: true },
  { key: 'saturn', name: 'Saturn', a: 16.8, r: 0.8, c: ['#e6cf9a', '#b89a62', '#f3e5c2'], p: 29.5, bands: true, ring: true },
  { key: 'uranus', name: 'Uranus', a: 19.6, r: 0.5, c: ['#9fd8dc', '#7bbcc4'], p: 84 },
  { key: 'neptune', name: 'Neptune', a: 22.2, r: 0.48, c: ['#3f62c9', '#2b47a0'], p: 165 },
];
const SYSTEM_R = 23;

const SolarHero3D = forwardRef(function SolarHero3D({ progress, onSelect, onReady }, ref) {
  const host = useRef(null);
  const api = useRef({});
  useImperativeHandle(ref, () => ({
    zoom: (f) => api.current.zoom?.(f),
    reset: () => api.current.reset?.(),
    setPaused: (v) => api.current.setPaused?.(v),
    focus: (key) => api.current.focus?.(key),
    resize: () => api.current.resize?.(),
  }), []);

  useEffect(() => {
    const el = host.current;
    const ok = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
    if (!el || !ok) return undefined;
    let disposed = false;
    let cleanup = () => {};

    import('three').then((THREE) => {
      if (disposed) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let renderer;
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      el.appendChild(renderer.domElement);
      const cv = renderer.domElement;
      cv.style.touchAction = 'pan-y'; // vertical swipes scroll the page; sideways drags and pinches are ours

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 900);
      scene.add(new THREE.AmbientLight(0x6a6290, 0.55));
      const sunLight = new THREE.PointLight(0xffe2b8, 2.6, 0, 0);
      scene.add(sunLight);

      // ---------- procedural textures ----------
      const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
      const canvasTex = (w, h, draw) => {
        const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
      };
      const dotTex = canvasTex(64, 64, (g) => {
        const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      });
      const glowTex = (stops) => canvasTex(256, 256, (g) => {
        const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
        stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      });
      const blotches = (g, w, h, cols, n, rmax) => {
        for (let i = 0; i < n; i++) {
          g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.globalAlpha = 0.25 + rnd() * 0.5;
          g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 4 + rnd() * rmax, 3 + rnd() * rmax * 0.6, rnd() * 3, 0, 7); g.fill();
        }
        g.globalAlpha = 1;
      };
      const planetTex = (b) => canvasTex(512, 256, (g, w, h) => {
        if (b.bands) {
          for (let y = 0; y < h; y += 2) {
            const k = Math.sin(y * 0.11) * 0.5 + Math.sin(y * 0.037 + 1) * 0.5;
            g.fillStyle = b.c[Math.abs(Math.floor(k * 3)) % b.c.length]; g.globalAlpha = 0.85; g.fillRect(0, y, w, 2);
          }
          g.globalAlpha = 1;
          blotches(g, w, h, b.c, 60, 14);
          if (b.key === 'jupiter') { g.fillStyle = '#b5532f'; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(w * 0.62, h * 0.64, 26, 13, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
        } else if (b.key === 'earth') {
          g.fillStyle = '#1f4f9e'; g.fillRect(0, 0, w, h);
          blotches(g, w, h, ['#3d8a4a', '#5f8f3c', '#a08a5a'], 70, 42);
          blotches(g, w, h, ['#ffffff'], 40, 26);
          g.fillStyle = '#eef4fa'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14);
        } else {
          g.fillStyle = b.c[0]; g.fillRect(0, 0, w, h);
          blotches(g, w, h, b.c.concat(['#000000']), 160, 18);
        }
      });
      const sunTex = canvasTex(512, 256, (g, w, h) => {
        g.fillStyle = '#ffb02e'; g.fillRect(0, 0, w, h);
        blotches(g, w, h, ['#ffd76a', '#ff8a1c', '#fff1a8', '#e86a12'], 420, 16);
      });

      // ---------- stars ----------
      const starGeo = new THREE.BufferGeometry();
      const N = 2600; const pos = new Float32Array(N * 3); const col = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) {
        const v = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize().multiplyScalar(260 + rnd() * 260);
        pos.set([v.x, v.y, v.z], i * 3);
        const t = rnd(); col.set(t < 0.15 ? [1, 0.85, 0.7] : t < 0.3 ? [0.75, 0.8, 1] : [1, 1, 1], i * 3);
      }
      starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      starGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 2.2, map: dotTex, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false }));
      scene.add(stars);

      // ---------- sun ----------
      const sun = new THREE.Mesh(new THREE.SphereGeometry(BODIES[0].r, 64, 48), new THREE.MeshBasicMaterial({ map: sunTex }));
      sun.userData.key = 'sun'; scene.add(sun);
      const additive = (tex, s, o) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, transparent: true, opacity: o, depthWrite: false })); m.scale.setScalar(s); scene.add(m); return m; };
      const glowA = additive(glowTex([[0, 'rgba(255,214,120,1)'], [0.25, 'rgba(255,150,40,.55)'], [1, 'rgba(255,90,0,0)']]), 9, 0.95);
      const glowB = additive(glowTex([[0, 'rgba(255,180,80,.5)'], [0.5, 'rgba(180,70,200,.08)'], [1, 'rgba(0,0,0,0)']]), 26, 0.7);

      // ---------- planets, orbits, belt ----------
      const orbitMat = new THREE.LineBasicMaterial({ color: 0xd8c08a, transparent: true, opacity: 0.22 });
      const orbit = (a) => {
        const pts = []; for (let i = 0; i <= 256; i++) { const t = (i / 256) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(t) * a, 0, Math.sin(t) * a)); }
        return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), orbitMat);
      };
      const meshes = { sun }; const pickables = [sun];
      const state = {};
      BODIES.slice(1).forEach((b, i) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(b.r, 48, 32), new THREE.MeshStandardMaterial({ map: planetTex(b), roughness: 1, metalness: 0 }));
        m.userData.key = b.key; meshes[b.key] = m; pickables.push(m); scene.add(m);
        m.rotation.z = b.key === 'uranus' ? 1.6 : 0.2;
        state[b.key] = { ang: (i * 2.399) % (Math.PI * 2) };
        if (!b.parent) scene.add(orbit(b.a));
        if (b.ring) {
          const rg = new THREE.RingGeometry(b.r * 1.35, b.r * 2.35, 128, 1);
          const uv = rg.attributes.uv; const p3 = rg.attributes.position;
          for (let k = 0; k < uv.count; k++) { const d = Math.hypot(p3.getX(k), p3.getY(k)); uv.setXY(k, (d - b.r * 1.35) / (b.r * 1.0), 0.5); }
          const rt = canvasTex(256, 4, (g, w) => {
            for (let x = 0; x < w; x++) { const a = 0.25 + 0.6 * Math.abs(Math.sin(x * 0.09) * Math.sin(x * 0.023 + 2)); g.fillStyle = `rgba(232,214,170,${x > w * 0.62 && x < w * 0.68 ? 0.05 : a})`; g.fillRect(x, 0, 1, 4); }
          });
          const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: rt, side: THREE.DoubleSide, transparent: true, depthWrite: false }));
          ring.rotation.x = -Math.PI / 2 + 0.45; m.add(ring);
        }
      });
      const beltGeo = new THREE.BufferGeometry(); const BN = 2200; const bp = new Float32Array(BN * 3);
      for (let i = 0; i < BN; i++) { const t = rnd() * Math.PI * 2; const r = 10.2 + rnd() * 1.9 + (rnd() - 0.5) * 0.6; bp.set([Math.cos(t) * r, (rnd() - 0.5) * 0.35, Math.sin(t) * r], i * 3); }
      beltGeo.setAttribute('position', new THREE.BufferAttribute(bp, 3));
      const belt = new THREE.Points(beltGeo, new THREE.PointsMaterial({ size: 0.13, map: dotTex, color: 0xd9c4a0, transparent: true, opacity: 0.85, depthWrite: false }));
      scene.add(belt);

      // ---------- camera rig ----------
      const rig = { theta: 0.5, phi: 1.2, zoom: 1, paused: reduced, focus: null };
      const target = new THREE.Vector3(); const want = new THREE.Vector3();
      let distNow = 0; let size = { w: 1, h: 1 };
      // Free band between the headline/search/chips and the control bar: the system is sized and centred
      // inside it, so the text and buttons never sit on top of the planets.
      let band = { top: 0.42, bottom: 0.86 };
      const measureBand = () => {
        const stage = el.parentElement; if (!stage) return;
        const sr = stage.getBoundingClientRect(); if (!sr.height) return;
        const content = stage.querySelector('.cosmos__content'); const ctrl = stage.querySelector('.cosmos__ctrl');
        const top = content ? (content.offsetTop + content.offsetHeight + 14) / sr.height : 0.4;
        const bottom = ctrl ? (ctrl.offsetTop - 10) / sr.height : 0.88;
        if (bottom - top > 0.06) band = { top, bottom };
      };
      const baseDist = (frac = 0.5) => {
        const tan = Math.tan((camera.fov * Math.PI) / 360);
        const full = !!document.fullscreenElement;
        const dW = SYSTEM_R / ((full ? 0.85 : 0.68) * tan * camera.aspect);
        const dH = (SYSTEM_R * 0.62) / ((full ? 0.8 : frac) * tan);
        return Math.max(dW, dH);
      };
      const bodyPos = (key, out) => out.copy(meshes[key].position);

      api.current.zoom = (f) => { rig.zoom = THREE.MathUtils.clamp(rig.zoom * f, 0.5, 6); kick(); };
      api.current.reset = () => { rig.zoom = 1; rig.theta = 0.5; rig.phi = 1.2; rig.focus = null; onSelect?.(null); kick(); };
      api.current.setPaused = (v) => { rig.paused = v; kick(); };
      api.current.focus = (key) => { rig.focus = key && key !== 'system' ? key : null; rig.zoom = 1; kick(); };

      // ---------- input ----------
      const ptrs = new Map(); let pinch0 = 0; let zoom0 = 1; let downAt = null; let moved = 0;
      const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
      const onDown = (e) => { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); downAt = { x: e.clientX, y: e.clientY }; moved = 0;
        if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = rig.zoom; } };
      const onMove = (e) => {
        const p = ptrs.get(e.pointerId); if (!p) return;
        const dx = e.clientX - p.x; const dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
        if (downAt) moved = Math.max(moved, Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y));
        if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0) rig.zoom = THREE.MathUtils.clamp(zoom0 * (d / pinch0), 0.5, 6); }
        else { rig.theta -= dx * 0.006; if (e.pointerType === 'mouse') rig.phi = THREE.MathUtils.clamp(rig.phi - dy * 0.005, 0.25, 1.5); }
        kick();
      };
      const onUp = (e) => {
        const wasTap = ptrs.size === 1 && moved < 6; ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = 0;
        if (!wasTap || e.type === 'pointercancel') return;
        const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        // generous hit area: nearest body to the ray within a few radii
        let best = null; let bestD = Infinity;
        pickables.forEach((m) => {
          const b = BODIES.find((x) => x.key === m.userData.key);
          const d = ray.ray.distanceToPoint(m.position); const lim = Math.max(b.r * 2.2, distNow * 0.018);
          if (d < lim && d / lim < bestD) { bestD = d / lim; best = b.key; }
        });
        if (best) { rig.focus = best; rig.zoom = 1; onSelect?.(best); kick(); }
      };
      // Zooming: a mouse wheel (notched, big steps) or a trackpad pinch over the planets zooms them.
      // A trackpad's two-finger scroll (small, smooth steps) always scrolls the page, never zooms.
      let padUntil = 0;
      const onWheel = (e) => {
        const now = performance.now();
        const smooth = e.deltaMode === 0 && (Math.abs(e.deltaX) > 0.5 || Math.abs(e.deltaY) < 40 || !Number.isInteger(e.deltaY));
        if (smooth && !e.ctrlKey) padUntil = now + 1200; // trackpad scrolling: keep treating this gesture as scroll
        const pinch = e.ctrlKey; // trackpad pinch arrives as ctrl + wheel
        const f = Math.exp(-e.deltaY * (pinch ? 0.01 : 0.0015));
        if (document.fullscreenElement) { e.preventDefault(); e.stopPropagation(); api.current.zoom(f); return; }
        if ((progress?.current || 0) > 0.02) return; // page is already scrolling through the hero
        if (!pinch && now < padUntil) return; // two-finger scroll: let the page scroll
        if (!pinch && e.deltaY > 0 && rig.zoom <= 1.001) return; // fully zoomed out: let the page scroll
        e.preventDefault(); e.stopPropagation();
        rig.zoom = THREE.MathUtils.clamp(rig.zoom * f, 1, 6); kick();
      };
      cv.addEventListener('pointerdown', onDown); window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
      cv.addEventListener('wheel', onWheel, { passive: false });

      // ---------- size + loop ----------
      const clock = new THREE.Clock(); let simT = 40; let wasExploring = false; let raf = 0; let visible = true; let idle = 0;
      const resize = () => {
        const w = el.clientWidth; const h = el.clientHeight; if (!w || !h) return; size = { w, h };
        renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); measureBand(); kick();
      };
      api.current.resize = resize;
      const ro = new ResizeObserver(resize); ro.observe(el); resize();
      const bandRo = new ResizeObserver(() => { measureBand(); kick(); });
      el.parentElement?.querySelectorAll('.cosmos__content, .cosmos__ctrl').forEach((n) => bandRo.observe(n));
      document.fonts?.ready.then(() => { measureBand(); kick(); });
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }); io.observe(el);
      function kick() { idle = 0; if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick); }
      const ease = (x) => x * x * (3 - 2 * x);
      function tick() {
        raf = 0;
        const dt = Math.min(clock.getDelta(), 0.05);
        if (!rig.paused) { simT += dt; rig.theta += dt * 0.035; }
        // orbits (Kepler-ish: angular speed ~ 1/period)
        BODIES.slice(1).forEach((b) => {
          const s = state[b.key]; const ang = s.ang + (simT * 0.9) / Math.pow(b.p, 0.6) * (b.parent ? 0.35 : 1);
          const m = meshes[b.key];
          if (b.parent) { const pp = meshes[b.parent].position; m.position.set(pp.x + Math.cos(ang) * b.a, 0.05, pp.z + Math.sin(ang) * b.a); }
          else m.position.set(Math.cos(ang) * b.a, 0, Math.sin(ang) * b.a);
          m.rotation.y = simT * 0.6;
        });
        sun.rotation.y = simT * 0.05; belt.rotation.y = simT * 0.012;
        const t = clock.elapsedTime; glowA.scale.setScalar(9 + Math.sin(t * 1.7) * 0.35);

        // scroll zoom + focus
        const full = !!document.fullscreenElement;
        const p = full ? 0 : ease(THREE.MathUtils.clamp(progress?.current || 0, 0, 1));
        const fb = rig.focus && BODIES.find((b) => b.key === rig.focus);
        if (fb) bodyPos(fb.key, want); else want.set(0, 0, 0);
        target.lerp(want, fb ? 0.22 : 0.08);
        const freeFrac = Math.max(0.2, (band.bottom - band.top) * 0.92);
        const d0 = fb ? (fb.key === 'sun' ? 34 : Math.max(fb.r * (fb.ring ? 22 : 17), 3.6)) : baseDist(THREE.MathUtils.lerp(freeFrac, 0.5, p));
        const dist = (d0 * THREE.MathUtils.lerp(1, fb ? 0.75 : 0.3, p)) / rig.zoom;
        distNow = distNow ? distNow + (dist - distNow) * 0.12 : dist;
        const phi = THREE.MathUtils.lerp(rig.phi, Math.min(rig.phi, 1.05), p);
        camera.position.set(target.x + distNow * Math.sin(phi) * Math.sin(rig.theta), target.y + distNow * Math.cos(phi), target.z + distNow * Math.sin(phi) * Math.cos(rig.theta));
        camera.lookAt(target);
        // put the system low in the frame under the headline; centre it as we zoom / in fullscreen
        const cy = full ? 0.5 : THREE.MathUtils.lerp((band.top + band.bottom) / 2, 0.5, p);
        camera.setViewOffset(size.w, size.h, 0, -(cy - 0.5) * size.h, size.w, size.h);
        renderer.render(scene, camera);
        // while the visitor zooms into or picks a planet, the headline/search step back (see .is-exploring)
        const exploring = !full && p < 0.02 && (rig.zoom > 1.08 || !!rig.focus);
        if (exploring !== wasExploring) { wasExploring = exploring; el.parentElement?.classList.toggle('is-exploring', exploring); }

        const settling = Math.abs(dist - distNow) > 0.01 || target.distanceTo(want) > 0.01;
        if (!rig.paused || settling) idle = 0; else idle++;
        if (visible && !document.hidden && idle < 30) raf = requestAnimationFrame(tick);
      }
      api.current.kick = kick;
      const onScroll = () => kick();
      document.addEventListener('scroll', onScroll, { passive: true, capture: true });
      const onVis = () => { clock.getDelta(); kick(); };
      document.addEventListener('visibilitychange', onVis);
      document.addEventListener('fullscreenchange', resize);
      kick(); onReady?.();

      cleanup = () => {
        cancelAnimationFrame(raf); ro.disconnect(); bandRo.disconnect(); io.disconnect();
        document.removeEventListener('scroll', onScroll, { capture: true }); document.removeEventListener('visibilitychange', onVis); document.removeEventListener('fullscreenchange', resize);
        cv.removeEventListener('pointerdown', onDown); window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); cv.removeEventListener('wheel', onWheel);
        scene.traverse((o) => { o.geometry?.dispose?.(); o.material?.map?.dispose?.(); o.material?.dispose?.(); });
        renderer.dispose(); cv.remove();
      };
    }).catch((e) => console.error('SolarHero3D', e));

    return () => { disposed = true; cleanup(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return <div className="cosmos__canvas" ref={host} role="img" aria-label="Interactive 3D solar system" />;
});

export default SolarHero3D;
