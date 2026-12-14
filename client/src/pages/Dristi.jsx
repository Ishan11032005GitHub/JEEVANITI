import { useEffect } from 'react';
import { DRISHTI_URL } from '../lib/links';

// Old /dristi links forward to the Drishti AI site.
export default function Dristi() {
  useEffect(() => { window.location.replace(DRISHTI_URL); }, []);
  return <section className="sec"><div className="wrap"><p>Opening Drishti AI… <a href={DRISHTI_URL}>Click here</a> if nothing happens.</p></div></section>;
}
