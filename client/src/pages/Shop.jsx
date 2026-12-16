import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ProductArt, ProductCard, SectionHead } from '../components/Bits';
import { api, rupees, useApi } from '../lib/api';
import { useCart } from '../lib/cart';

export function Shop() {
  const [products] = useApi('/products');
  const [params] = useSearchParams();
  const q = (params.get('q') || '').toLowerCase();
  const SYN = { rudraksha: 'rudraksh', rudrax: 'rudraksh', kachua: 'kachhua', payal: 'anklet', kada: 'bracelet', ratna: 'crystal', gemstone: 'crystal', gem: 'crystal', stone: 'crystal', 'रुद्राक्ष': 'rudraksh' };
  const words = q.split(/[^a-z0-9\u0900-\u097f]+/).map((w) => SYN[w] || w.replace(/s$/, '')).filter((w) => w.length > 2);
  const hay = (p) => `${p.title} ${p.slug} ${p.category || ''} ${p.description || ''}`.toLowerCase();
  const hits = (products || []).filter((p) => words.some((w) => hay(p).includes(w)));
  const list = hits.length ? hits : products || [];
  return (
    <section className="sec">
      <div className="wrap">
        <SectionHead title="Shop" sub="Natural gemstones, Rudraksha and pyrite. Each piece is hand-sorted." />
        {hits.length > 0 && <p className="muted" style={{ marginTop: -8 }}>Showing {hits.length} match{hits.length > 1 ? 'es' : ''} for “{params.get('q')}” · <Link to="/shop">See all</Link></p>}
        <div className="grid grid--4 grid--m2">{list.map((p) => <ProductCard key={p.slug} p={p} />)}</div>
      </div>
    </section>
  );
}

export function Product() {
  const { slug } = useParams();
  const [p, err] = useApi('/products/' + slug);
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  if (err) return <section className="sec"><div className="wrap"><p>Product not found. <Link to="/shop">Back to shop</Link></p></div></section>;
  if (!p) return <section className="sec"><div className="wrap"><p className="muted">Loading…</p></div></section>;
  return (
    <section className="sec">
      <div className="wrap pdp">
        <div className="pdp__img">{p.image ? <img src={p.image} alt={p.title} /> : <ProductArt title={p.title} />}</div>
        <div>
          <Link to="/shop" className="back">← Shop</Link>
          <h1>{p.title}</h1>
          <p className="price price--lg">{rupees(p.price)} {p.compare_at > p.price && <s>{rupees(p.compare_at)}</s>}</p>
          <p>{p.description}</p>
          <ul className="proof"><li>Free shipping</li><li>Returns within 7 days</li><li>Hand-sorted, piece by piece</li></ul>
          <button className="btn" onClick={() => { add(p); setAdded(true); }}>Add to cart</button>
          {added && <p className="ok">Added. <Link to="/cart">View cart</Link></p>}
        </div>
      </div>
    </section>
  );
}

export function Cart() {
  const { items, setQty, total, clear } = useCart();
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '' });
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg('');
    try {
      const o = await api('/orders', { method: 'POST', body: { items: items.map(({ slug, qty }) => ({ slug, qty })), ...form } });
      setDone(o); clear();
    } catch (err) { setMsg(err.message); }
    setBusy(false);
  };

  if (done) {
    return (
      <section className="sec"><div className="wrap narrow"><div className="card done">
        <div className="done__tick" aria-hidden="true">✓</div>
        <h1>Order placed</h1>
        <p>Order #{done.id} · {rupees(done.total)}. Payment is pending; we’ll send a payment link on WhatsApp.</p>
        <Link to="/shop" className="btn">Continue shopping</Link>
      </div></div></section>
    );
  }

  return (
    <section className="sec">
      <div className="wrap narrow">
        <h1>Your cart</h1>
        {!items.length ? <p>Your cart is empty. <Link to="/shop">Go to shop</Link></p> : (
          <>
            <ul className="cart">
              {items.map((i) => (
                <li key={i.slug}>
                  <Link to={`/product/${i.slug}`}>{i.title}</Link>
                  <div className="qty">
                    <button aria-label="Fewer" onClick={() => setQty(i.slug, i.qty - 1)}>−</button>
                    <span>{i.qty}</span>
                    <button aria-label="More" onClick={() => setQty(i.slug, i.qty + 1)}>+</button>
                  </div>
                  <b>{rupees(i.price * i.qty)}</b>
                </li>
              ))}
            </ul>
            <p className="cart__total">Total <b>{rupees(total)}</b></p>
            <form className="form card pad" onSubmit={submit}>
              <h2>Delivery details</h2>
              <input required placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-label="Full name" />
              <input required type="tel" placeholder="Phone (WhatsApp)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} aria-label="Phone" />
              <input type="email" placeholder="Email (optional)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} aria-label="Email" />
              <textarea required rows={3} placeholder="Address with PIN code" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} aria-label="Address" />
              <button className="btn btn--block" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
              <p className="err" role="status" aria-live="polite">{msg}</p>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
