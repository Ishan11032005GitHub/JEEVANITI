import { createRoot } from 'react-dom/client';
import SearchHero from '../src/components/SearchHero.jsx';
document.querySelectorAll('[data-jvh-root]').forEach((el) => createRoot(el).render(<SearchHero />));
