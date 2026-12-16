import { createContext, lazy, Suspense, useContext } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Astrologers from './pages/Astrologers';
import Booking from './pages/Booking';
import { Cart, Product, Shop } from './pages/Shop';
import Dristi from './pages/Dristi';
import { Article } from './pages/Library';
const Kundli = lazy(() => import('./pages/Kundli')); // loads its astronomy code only when opened
import { useApi } from './lib/api';

const ConfigCtx = createContext(null);
export const useConfig = () => useContext(ConfigCtx);

export default function App() {
  const [config] = useApi('/config');
  return (
    <ConfigCtx.Provider value={config}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="astrologers" element={<Astrologers />} />
          <Route path="book/:slug" element={<Booking />} />
          <Route path="shop" element={<Shop />} />
          <Route path="product/:slug" element={<Product />} />
          <Route path="cart" element={<Cart />} />
          <Route path="our-story" element={<Navigate to="/" replace state={{ section: 'our-story' }} />} />
          <Route path="library" element={<Navigate to="/" replace state={{ section: 'library' }} />} />
          <Route path="library/:slug" element={<Article />} />
          <Route path="dristi" element={<Dristi />} />
          <Route path="kundli" element={<Suspense fallback={<section className="sec"><div className="wrap"><p className="muted">Loading…</p></div></section>}><Kundli /></Suspense>} />
          <Route path="*" element={<section className="sec"><div className="wrap"><h1>Page not found</h1><Link to="/">Go home</Link></div></section>} />
        </Route>
      </Routes>
    </ConfigCtx.Provider>
  );
}
