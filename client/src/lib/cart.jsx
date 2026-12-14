import { createContext, useContext, useEffect, useState } from 'react';

const CartCtx = createContext(null);

function load() {
  try { return JSON.parse(localStorage.getItem('jv_cart')) || []; } catch { return []; }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(load);
  useEffect(() => { try { localStorage.setItem('jv_cart', JSON.stringify(items)); } catch { /* private mode */ } }, [items]);

  const add = (product, qty = 1) => setItems((cur) => {
    const found = cur.find((i) => i.slug === product.slug);
    if (found) return cur.map((i) => (i.slug === product.slug ? { ...i, qty: Math.min(10, i.qty + qty) } : i));
    return [...cur, { slug: product.slug, title: product.title, price: product.price, qty }];
  });
  const setQty = (slug, qty) => setItems((cur) => (qty <= 0 ? cur.filter((i) => i.slug !== slug) : cur.map((i) => (i.slug === slug ? { ...i, qty: Math.min(10, qty) } : i))));
  const clear = () => setItems([]);
  const count = items.reduce((s, i) => s + i.qty, 0);
  const total = items.reduce((s, i) => s + i.qty * i.price, 0);

  return <CartCtx.Provider value={{ items, add, setQty, clear, count, total }}>{children}</CartCtx.Provider>;
}

export const useCart = () => useContext(CartCtx);
