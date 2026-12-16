// Home page: smooth (eased) scrolling, and every block fades/rises in as it enters the screen and fades out
// as it leaves - in both scroll directions, every time. Leaving through the top drifts up, through the bottom down.
// Some themes scroll an inner box (e.g. Horizon's .page-wrapper) instead of the window: smooth scrolling is
// attached to whichever one really scrolls, so wheel and trackpad scrolling always move the page.
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const scrollBox = () => {
  const doc = document.scrollingElement || document.documentElement;
  if (doc.scrollHeight > innerHeight + 4 && getComputedStyle(document.documentElement).overflowY !== 'hidden') return null; // window scrolls
  const pw = document.querySelector('.page-wrapper');
  if (pw && pw.scrollHeight > pw.clientHeight + 4) return pw;
  return [...document.body.children].find((el) => /(auto|scroll)/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 4) || null;
};

if (!reduced && !window.__jvLenis) {
  const start = () => import('https://cdn.jsdelivr.net/npm/lenis@1.3.30/+esm').then(({ default: Lenis }) => {
    const box = scrollBox();
    const offset = -((document.querySelector('#header-group') || {}).offsetHeight || 0);
    const lenis = new Lenis(box
      ? { wrapper: box, content: box, eventsTarget: box, duration: 1.1, smoothWheel: true, anchors: { offset } }
      : { duration: 1.1, smoothWheel: true, anchors: { offset } });
    window.__jvLenis = lenis;
    requestAnimationFrame(function raf(t) { lenis.raf(t); requestAnimationFrame(raf); });
  }).catch(() => {});
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
}

if (!reduced && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const el = e.target;
      if (e.intersectionRatio >= 0.12) { el.classList.add('jv-in'); el.classList.remove('jv-up'); }
      else if (!e.isIntersecting) { el.classList.remove('jv-in'); el.classList.toggle('jv-up', e.boundingClientRect.top < 0); }
    }
  }, { threshold: [0, 0.12] });

  const targets = (sec) => {
    let el = sec;
    for (let d = 0; d < 4 && el && el.children.length === 1; d++) el = el.children[0];
    if (!el) return [];
    const kids = [...el.children].filter((c) => !/^(SCRIPT|STYLE|TEMPLATE|LINK)$/.test(c.tagName) && c.offsetHeight > 0);
    return kids.length > 1 ? kids.slice(0, 16) : [el];
  };
  const scan = () => {
    document.querySelectorAll('main .shopify-section:not(.jv-cosmos-section), #MainContent > .shopify-section:not(.jv-cosmos-section)').forEach((sec) => {
      if (sec.dataset.jvRv) return;
      sec.dataset.jvRv = '1';
      targets(sec).forEach((el, i) => {
        el.classList.add('jv-rv');
        el.style.setProperty('--jv-d', Math.min(i, 6) * 70 + 'ms');
        io.observe(el);
      });
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan); else scan();
}
