// Shopify embed: react-router replaced by plain links. Render-site paths -> Shopify URLs.
export function mapUrl(to) {
  const C = window.JVH_CONFIG || {};
  const u = new URL(to, 'https://x.invalid');
  const p = u.pathname, q = u.searchParams;
  const qs = (o) => { const s = new URLSearchParams(o).toString(); return s ? '?' + s : ''; };
  if (p === '/astrologers') return (C.astrologersUrl || '/pages/astrologers') + qs(Object.fromEntries(q));
  if (p.startsWith('/book/')) return '/pages/astrologer-' + p.slice(6).replace(/^acharya-/, (m) => m);
  if (p.startsWith('/product/')) return '/products/' + p.slice(9);
  if (p === '/shop') return q.get('q') ? '/search' + qs({ type: 'product', q: q.get('q') }) : (C.shopUrl || '/collections/all');
  if (p === '/cart') return '/cart';
  if (p === '/kundli') return C.kundliUrl || '/pages/astrologers';
  if (p === '/our-story') return C.storyUrl || '/#our-story';
  if (p === '/library') return C.journalUrl || '/journal';
  if (p.startsWith('/library/')) return (C.articles && C.articles[p.slice(9)]) || C.journalUrl || '/journal';
  return to;
}
export function Link({ to, children, ...rest }) { return <a href={mapUrl(to)} {...rest}>{children}</a>; }
export function useNavigate() { return (to) => { window.location.href = mapUrl(to); }; }
