import { createRoot } from 'react-dom/client';
import Kundli from '../src/pages/Kundli.jsx';
document.querySelectorAll('[data-jvk-root]').forEach((el) => createRoot(el).render(<Kundli preview={el.dataset.preview !== 'false'} />));
