import { useEffect, useRef } from 'react';

/**
 * 3D hero background: a gold armillary sphere (nested zodiac rings) turning slowly in a starfield.
 * three.js is loaded on demand so it never delays the first paint. Pauses when off-screen or the tab
 * is hidden; draws a single still frame for visitors who prefer reduced motion; does nothing without WebGL.
 */
export default function Hero3D() {
  const host = useRef(null);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    const el = host.current;
    const canvasOk = (() => { try { return !!document.createElement('canvas').getContext('webgl2') || !!document.createElement('canvas').getContext('webgl'); } catch { return false; } })();
    if (!el || !canvasOk) return undefined;

    import('three').then((THREE) => {
      if (disposed) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
      camera.position.set(0, 0, 11);

      const GOLD = 0xc99a3b;
      const PURPLE = 0x2e1a5c;
      const ACCENT = 0xd9692a;

      // --- armillary sphere ---
      const armillary = new THREE.Group();
      const ringMat = (opacity) => new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity });
      const ring = (r, tube, opacity, rx, ry, rz) => {
        const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 10, 220), ringMat(opacity));
        m.rotation.set(rx, ry, rz);
        armillary.add(m);
        return m;
      };
      const outer = ring(3.4, 0.016, 0.55, Math.PI / 2, 0, 0);       // horizon
      const meridian = ring(3.4, 0.016, 0.5, 0, 0, 0);               // meridian
      const ecliptic = ring(3.0, 0.03, 0.7, Math.PI / 2 - 0.41, 0, 0.2); // ecliptic, tilted 23.4°
      const tropic1 = ring(2.55, 0.01, 0.4, Math.PI / 2, 0, 0); tropic1.position.y = 1.55;
      const tropic2 = ring(2.55, 0.01, 0.4, Math.PI / 2, 0, 0); tropic2.position.y = -1.55;
      const colure = ring(3.2, 0.012, 0.4, 0, Math.PI / 2, 0);

      // 12 zodiac beads riding the ecliptic
      const beads = new THREE.Group();
      const beadGeo = new THREE.SphereGeometry(0.075, 16, 16);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const b = new THREE.Mesh(beadGeo, new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? ACCENT : GOLD }));
        b.position.set(Math.cos(a) * 3.0, Math.sin(a) * 3.0, 0);
        beads.add(b);
      }
      beads.rotation.copy(ecliptic.rotation);
      armillary.add(beads);

      // polar axis + glowing core
      const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 8.2, 8), ringMat(0.45));
      axis.rotation.z = 0.41;
      armillary.add(axis);
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.3, 40, 40), new THREE.MeshBasicMaterial({ color: ACCENT }));
      armillary.add(core);
      const glowTex = (() => {
        const c = document.createElement('canvas'); c.width = c.height = 128;
        const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        gr.addColorStop(0, 'rgba(232,184,74,0.9)'); gr.addColorStop(0.35, 'rgba(217,105,42,0.35)'); gr.addColorStop(1, 'rgba(217,105,42,0)');
        g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
      })();
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false }));
      glow.scale.set(2.6, 2.6, 1);
      armillary.add(glow);
      armillary.rotation.set(0.35, 0, -0.15);
      scene.add(armillary);

      // --- starfield ---
      const N = 900;
      const pos = new Float32Array(N * 3);
      const col = new Float32Array(N * 3);
      const cP = new THREE.Color(PURPLE); const cG = new THREE.Color(GOLD);
      for (let i = 0; i < N; i++) {
        const r = 5 + Math.random() * 9;
        const t = Math.random() * Math.PI * 2; const p = Math.acos(2 * Math.random() - 1);
        pos.set([r * Math.sin(p) * Math.cos(t), r * Math.sin(p) * Math.sin(t), r * Math.cos(p) - 3], i * 3);
        const c = Math.random() < 0.3 ? cG : cP;
        col.set([c.r, c.g, c.b], i * 3);
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      starGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 0.045, vertexColors: true, transparent: true, opacity: 0.55, sizeAttenuation: true }));
      scene.add(stars);

      // --- sizing: armillary sits beside the content on wide screens, behind it on narrow ones ---
      const resize = () => {
        const w = el.clientWidth; const h = el.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h; camera.updateProjectionMatrix();
        // Centre the armillary on the video card so its rings orbit around it.
        const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
        const perPx = (2 * halfH) / h; // world units per CSS pixel at z = 0
        const video = el.parentElement?.querySelector('.hero__video');
        const host = el.getBoundingClientRect();
        if (video) {
          const v = video.getBoundingClientRect();
          const cx = v.left + v.width / 2 - host.left; const cy = v.top + v.height / 2 - host.top;
          armillary.position.set((cx - w / 2) * perPx, (h / 2 - cy) * perPx, 0);
          // outer ring ≈ 0.78 × video width, so it sweeps past the card's edges
          armillary.scale.setScalar(Math.max(0.35, (v.width * 0.78 * perPx) / 3.4));
        } else {
          armillary.position.set(0, 0, 0); armillary.scale.setScalar(0.9);
        }
        el.style.opacity = w < 600 ? '0.55' : '1';
      };
      resize();
      const ro = new ResizeObserver(resize); ro.observe(el);
      const settle = setTimeout(resize, 1800);

      // --- interaction: pointer parallax ---
      const target = { x: 0, y: 0 }; const cur = { x: 0, y: 0 };
      const onPointer = (e) => { target.x = (e.clientX / window.innerWidth - 0.5); target.y = (e.clientY / window.innerHeight - 0.5); };
      window.addEventListener('pointermove', onPointer, { passive: true });

      // --- loop, paused when hidden ---
      let visible = true; let raf = 0; const clock = new THREE.Clock();
      const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !reduced) loop(); }, { threshold: 0 });
      io.observe(el);
      const draw = (t) => {
        cur.x += (target.x - cur.x) * 0.05; cur.y += (target.y - cur.y) * 0.05;
        armillary.rotation.y = t * 0.18 + cur.x * 0.6;
        armillary.rotation.x = 0.35 + cur.y * 0.35;
        beads.rotation.z = t * 0.25;
        meridian.rotation.y = t * 0.12;
        colure.rotation.x = t * 0.09;
        const pulse = 1 + Math.sin(t * 1.6) * 0.06;
        glow.scale.set(2.6 * pulse, 2.6 * pulse, 1);
        stars.rotation.y = t * 0.015 - cur.x * 0.15;
        stars.rotation.x = cur.y * 0.1;
        renderer.render(scene, camera);
      };
      function loop() {
        cancelAnimationFrame(raf);
        const tick = () => {
          if (!visible || document.hidden) return;
          draw(clock.getElapsedTime());
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      }
      const onVis = () => { if (!document.hidden && visible && !reduced) loop(); };
      document.addEventListener('visibilitychange', onVis);
      if (reduced) draw(2); else loop();
      el.classList.add('is-ready');

      cleanup = () => {
        cancelAnimationFrame(raf); clearTimeout(settle); io.disconnect(); ro.disconnect();
        window.removeEventListener('pointermove', onPointer);
        document.removeEventListener('visibilitychange', onVis);
        scene.traverse((o) => { o.geometry?.dispose?.(); o.material?.map?.dispose?.(); o.material?.dispose?.(); });
        renderer.dispose(); renderer.domElement.remove();
      };
    }).catch(() => { /* no 3D: the page works without it */ });

    return () => { disposed = true; cleanup(); };
  }, []);

  return <div className="hero3d" ref={host} aria-hidden="true" />;
}
