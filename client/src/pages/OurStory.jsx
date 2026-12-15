import { Link } from 'react-router-dom';
import { DRISHTI_URL } from '../lib/links';

const VALUES = [
  ['Honesty first', 'We never use fear to sell. If your chart answers a question better than a purchase would, we will tell you.'],
  ['Clear words', 'Vedic astrology explained plainly, without jargon or pressure.'],
  ['Respect', 'Every family has its own beliefs and traditions. We work with them, not against them.'],
  ['Open about products', 'Every product is described plainly, with lab certificates where they apply.'],
];

export default function OurStory() {
  return (
    <>
      <section className="sec page-hero">
        <div className="wrap narrow center">
          <p className="eyebrow">Our story</p>
          <h1>Jeevan Niti: the art of a life well lived</h1>
          <p className="lead muted">We started with a simple belief: astrology should feel calm, honest and useful.</p>
        </div>
      </section>

      <section className="sec sec--cream">
        <div className="wrap narrow prose">
          <h2>Ancient wisdom, a modern experience</h2>
          <p>For generations, Vedic astrology has helped families think through marriage, careers, health and the timing of big decisions. Too often today it comes wrapped in fear, pressure and confusing language. Jeevan Niti exists to change that.</p>
          <p>We explain what your chart says in plain words, connect you with verified astrologers when you need a deeper reading, and offer a small, carefully chosen range of natural products for those who want them.</p>
          <h2>Trust comes first</h2>
          <p>We would rather lose a sale than recommend something you do not need. Products are described as they are, with certificates where they apply, and our astrologers are verified before they guide anyone.</p>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <h2 className="center">What we stand for</h2>
          <div className="grid grid--4 values">
            {VALUES.map(([t, d]) => <div key={t} className="card value"><h3>{t}</h3><p className="muted">{d}</p></div>)}
          </div>
        </div>
      </section>

      <section className="sec sec--cream">
        <div className="wrap narrow prose">
          <h2>What we offer today</h2>
          <ul>
            <li><Link to="/kundli">A free 3D Kundli</Link> with your Lagna, Rashi and Nakshatra.</li>
            <li>Consultations with <Link to="/astrologers">verified astrologers</Link>.</li>
            <li><a href={DRISHTI_URL} target="_blank" rel="noopener">Drishti AI</a>, to talk through what is on your mind, any time.</li>
            <li>A small <Link to="/shop">curated store</Link> of natural, certified products.</li>
            <li>A <Link to="/library">library</Link> of plain-spoken guides.</li>
          </ul>
          <p className="center mt"><Link to="/astrologers" className="btn">Talk to a verified astrologer</Link></p>
        </div>
      </section>
    </>
  );
}
