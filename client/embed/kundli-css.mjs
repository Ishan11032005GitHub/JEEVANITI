// Pulls the Kundli page's styles from src/styles.css and scopes them under .jvk for Shopify.
import fs from 'node:fs';
import postcss from 'postcss';
import prefixer from 'postcss-prefix-selector';
import cssnano from 'cssnano';
const src = fs.readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
const root = postcss.parse(src);
const keep = /^(\.(k(form|place|res|3d|table|preview)[\w-]*|nchart[\w-]*|ktable[\w-]*|btn[\w-]*|chip|card|pad|muted|small|center|mt|err|cta|shead|eyebrow|wrap|sec)\b|h2|h3|:root)/;
const out = postcss.root();
root.each((n) => {
  if (n.type === 'rule' && n.selectors.some((s) => keep.test(s.trim()))) out.append(n.clone());
  if (n.type === 'atrule' && n.name === 'media') {
    const m = n.clone({ nodes: [] });
    n.each((r) => { if (r.type === 'rule' && r.selectors.some((s) => keep.test(s.trim()))) m.append(r.clone()); });
    if (m.nodes.length) out.append(m);
  }
});
out.walkRules((r) => { r.selectors = r.selectors.filter((s) => keep.test(s.trim()) || s.trim().startsWith('.k')); });
out.walkRules((r) => { if (r.selector === ':root') r.selector = '.jvk'; });
const base = `.jvk{color:var(--ink);font:16px/1.55 var(--sans);-webkit-font-smoothing:antialiased;background:var(--bg)}
.jvk *,.jvk *::before,.jvk *::after{box-sizing:border-box}
.jvk h2,.jvk h3{font-family:var(--serif);font-weight:400;line-height:1.15;margin:0 0 .5em;color:var(--ink);letter-spacing:0;text-transform:none}
.jvk .cta h2{color:#fff}
.jvk input{min-height:46px}
.jvk .sec{padding:64px 0}`;
const res = await postcss([prefixer({ prefix: '.jvk', transform: (p, sel, prefixed) => (sel === '.jvk' || sel.startsWith('.jvk ') ? sel : prefixed) }), cssnano()])
  .process(out.toString() + '\n', { from: undefined });
const fin = await postcss([cssnano()]).process(base + res.css, { from: undefined });
fs.writeFileSync(new URL('../../shopify/assets/jv-kundli.css', import.meta.url), fin.css);
console.log('jv-kundli.css', fin.css.length, 'bytes');
