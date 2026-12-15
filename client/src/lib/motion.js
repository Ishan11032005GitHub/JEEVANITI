import { useEffect } from 'react';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Elements that rise into view on scroll, and elements that tilt in 3D under the pointer.
const REVEAL = '.trust, .feature-quote, .testi__cta, .kteaser, .kform, .kres__summary > *, .kres__grid > *, .shead, .grid > *, .slider__item, .cta, .notice, .pkg, .book__side, .pdp > *, .done, .cart li, .topic-filter';
const TILT = '.feature-quote, .astro, .product, .quote, .pkg, .hero__video, .cta, .slider__item';

/** Scroll reveal + 3D pointer tilt for the whole site. Re-scans when the route or content changes. */
export function useMotion(pathname) {
  // ---- scroll reveal ----
  useEffect(() => {
    if (reduced() || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    const scan = () => {
      document.querySelectorAll(REVEAL).forEach((el) => {
        if (el.dataset.rv) return;
        el.dataset.rv = '1';
        // stagger siblings in the same grid/row
        const i = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
        el.style.setProperty('--d', `${Math.min(i, 6) * 70}ms`);
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.92) { el.classList.add('reveal', 'in'); return; } // already on screen
        el.classList.add('reveal');
        io.observe(el);
      });
    };
    scan();
    const mo = new MutationObserver(() => scan());
    mo.observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, [pathname]);

  // ---- 3D tilt (mouse / trackpad only) ----
  useEffect(() => {
    if (reduced() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    let active = null;
    let frame = 0;
    const reset = (el) => { el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); el.classList.remove('tilting'); };
    const onMove = (e) => {
      const el = e.target.closest?.(TILT);
      if (active && active !== el) { reset(active); active = null; }
      if (!el) return;
      active = el;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        const max = r.width > 700 ? 4 : 8; // big blocks tilt less
        el.classList.add('tilting');
        el.style.setProperty('--rx', `${(-y * max).toFixed(2)}deg`);
        el.style.setProperty('--ry', `${(x * max).toFixed(2)}deg`);
        el.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(1)}%`);
        el.style.setProperty('--my', `${((y + 0.5) * 100).toFixed(1)}%`);
      });
    };
    const onLeave = () => { if (active) { reset(active); active = null; } };
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      cancelAnimationFrame(frame);
    };
  }, []);
}
