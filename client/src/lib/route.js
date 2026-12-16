// Where a search / voice query should go. Specific intents (a product, the free Kundli tool, an article,
// a named astrologer, Our Story, the cart, Drishti AI) win; only problem-style questions go to the astrologers.
import { TOPICS, findTopic } from './topics.js';

const norm = (s) => (s || '').toLowerCase().normalize('NFKC').replace(/[’']/g, '').replace(/[^a-z0-9ऀ-ॿ]+/g, ' ').trim();
const has = (q, re) => re.test(q);

// typo tolerance for single words (edit distance <= 1, or 2 for long words)
const lev = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};
const wordIn = (words, w) => words.some((x) => x === w || (w.length >= 5 && x.length >= 4 && lev(x, w) <= (w.length >= 8 ? 2 : 1)));

const RE = {
  drishti: /\b(drishti|dristi|drishthi|ai astrologer|ai chat|chat ?bot|talk to ai|ask ai|ai se|ai ko|artificial intelligence)\b/,
  cart: /\b(my cart|cart|checkout|check out|basket)\b/,
  story: /\b(about (you|us|the company|jeevan ?niti|jeevaniti)|who are you|aap kaun|tum kaun|our story|your story|founder|founders|company|team|jeevan ?niti kya|jeevaniti kya|mission|kaun hai jeevan)\b|हमारी कहानी|आप कौन/,
  kundliNoun: /\b(kundli|kundali|kundalee|janam ?kundli|janam ?patri|janampatri|janmpatri|birth ?chart|natal chart|horoscope chart|3d kundli)\b|कुंडली|जन्मपत्री/,
  kundliTool: /\b(free|make|generate|create|calculate|banao|banaiye|bana do|banwa|banwani|nikalo|nikaliye|dikhao|dekhni|dekhna|see|view|show|check|3d|online|apni|meri|mera|my)\b|बनाओ|बनाइए|मेरी/,
  kundliExpert: /\b(milan|matching|match|gun|guna|ashtakoot|astrologer|pandit|jyotishi|acharya|consult|consultation|expert|baat|talk|call|reading by|analysis by|samjhao|explain my)\b|मिलान/,
  learn: /\b(what is|whats|what are|meaning|explain|kya hota|kya hai|kya hain|matlab|learn|guide|article|articles|blog|read|padhna|padhni|how does|how do|basics|beginner|first time)\b|क्या होता|मतलब/,
  productNoun: /\b(rudraksh|rudraksha|rudraksa|rudrax|pyrite|bracelet|bracelets|kada|anklet|payal|crystal|crystals|gemstone|gemstones|gem|ratna|stone|stones|mala|tortoise|kachhua|kachua|frame|combo|yantra|lucky charm|amulet|kavach)\b|रुद्राक्ष|ब्रेसलेट|रत्न|पायरा/,
  buy: /\b(buy|order|purchase|kharid|kharidna|kharidni|lena|leni|chahiye|price|cost|rate|kitne|kitna|kimat|keemat|shop|store|delivery|cod)\b|खरीद|कीमत/,
  booking: /\b(book|booking|appointment|consult|consultation|session|slot|call with|talk to|baat karni|baat karna)\b/,
};

const ARTICLE_RULES = [
  { slug: 'choosing-a-gemstone-what-to-know', test: (q) => has(q, /\b(gemstone|gem|ratna|stone)\b|रत्न/) && has(q, /\b(choose|choosing|which|kaunsa|konsa|kaun sa|select|before|guide|wear|pehnu|pehnna|pehne|suit|right|sahi)\b/) },
  { slug: 'reading-your-kundli-for-the-first-time', test: (q) => has(q, RE.kundliNoun) && has(q, /\b(read|reading|understand|samjhe|samajh|samjhna|first time|beginner|basics|how to read|padhe|padhna)\b/) && !has(q, RE.kundliExpert) },
];

const STOP = new Set(['acharya', 'pandit', 'dr', 'shri', 'sri', 'ji', 'the', 'raw', 'for', 'on', 'of', 'and', 'with']);
const tokens = (s) => norm(s).split(' ').filter((t) => t && !STOP.has(t));

/** Best product for the query, if the query clearly names one. */
function matchProduct(q, words, products) {
  let best = null, bestScore = 0;
  for (const p of products || []) {
    const t = tokens(p.title).map((x) => x.replace(/^rudraksha?$/, 'rudraksh'));
    const qw = words.map((x) => x.replace(/^(rudraksha?|rudrax|rudraksa)$/, 'rudraksh').replace(/^kachua$/, 'kachhua'));
    let score = 0, distinctive = false;
    for (const tok of t) {
      if (/^\d+$/.test(tok)) { if (qw.includes(tok) || has(q, new RegExp(`\\b${tok}\\s*(mukhi|muki|face)`))) score += 2; continue; }
      if (wordIn(qw, tok)) { score += 1; if (['tortoise', 'kachhua', 'anklet', 'horses', 'varsha', 'raksha', 'leo', 'combo', 'lakshmi', 'frame'].includes(tok)) distinctive = true; }
    }
    if (/^\d+ mukhi/.test(norm(p.title)) && !has(q, /\d\s*(mukhi|muki|face)|\b(one|ek|five|paanch|panch)\s*mukhi/)) score -= 1; // "rudraksh" alone is not a specific bead
    const need = distinctive ? 1 : 2;
    if (score >= need && score > bestScore) { bestScore = score; best = p; }
  }
  return best;
}

/** Astrologer the query names, e.g. "book Mahesh Joshi" or "manish ji se baat". */
function matchAstrologer(words, astrologers) {
  for (const a of astrologers || []) {
    const t = tokens(a.name);
    if (!t.length) continue;
    const first = t[0], rest = t.slice(1);
    if (wordIn(words, first) && (rest.length === 0 || rest.some((r) => wordIn(words, r)) || words.includes('ji'))) return a;
  }
  return null;
}

/**
 * Returns { to, label, external?, topic? } for a free-text query.
 * `data` may include { products, astrologers } from the API for exact product / astrologer matches.
 */
export function routeQuery(text, data = {}) {
  const raw = (text || '').trim();
  if (!raw) return null;
  const q = norm(raw), words = q.split(' ');
  const qs = (extra = {}) => new URLSearchParams({ q: raw, ...extra }).toString();

  const astro = matchAstrologer(words, data.astrologers);
  if (astro) return { to: `/book/${astro.slug}`, label: `Opening ${astro.name}'s booking page…` };
  if (has(q, RE.drishti)) return { external: 'drishti', label: 'Opening Drishti AI…' };
  if (has(q, RE.cart) && !has(q, RE.productNoun)) return { to: '/cart', label: 'Opening your cart…' };
  if (has(q, RE.story)) return { to: '/our-story', label: 'Opening Our Story…' };

  const article = has(q, RE.learn) || has(q, /\b(which|kaunsa|konsa|choose|pehnu)\b/) ? ARTICLE_RULES.find((r) => r.test(q)) : null;
  if (article) return { to: `/library/${article.slug}`, label: 'Opening the guide…' };

  if (has(q, RE.kundliNoun) && !has(q, RE.kundliExpert) && (has(q, RE.kundliTool) || words.length <= 3)) return { to: '/kundli', label: 'Opening the free 3D Kundli…' };

  const product = matchProduct(q, words, data.products);
  if (product) return { to: `/product/${product.slug}`, label: `Opening ${product.title}…` };
  if (has(q, RE.productNoun) && !has(q, /\b(which|kaunsa|konsa|suit|should i wear|kaun sa)\b/)) return { to: `/shop?${qs()}`, label: 'Showing matching products in the shop…' };
  if (has(q, RE.buy) && !has(q, RE.booking) && !has(q, /\b(consult|astrologer|reading|session|call)\b/)) return { to: `/shop?${qs()}`, label: 'Opening the shop…' };

  if (has(q, RE.learn) && has(q, /\b(article|articles|blog|guide|guides|library|read)\b/)) return { to: '/library', label: 'Opening the library…' };

  const topic = has(q, RE.kundliNoun) && has(q, /\b(milan|matching|match|gun|guna|ashtakoot)\b|मिलान/) ? 'marriage' : findTopic(raw);
  return { to: `/astrologers?${qs(topic ? { topic } : {})}`, topic, label: topic ? `Taking you to our ${TOPICS[topic].label} astrologers…` : 'Finding the right astrologer…' };
}
