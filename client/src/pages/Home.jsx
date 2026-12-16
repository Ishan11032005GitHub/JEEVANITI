import { Link } from 'react-router-dom';
import SearchHero from '../components/SearchHero';
import { AstrologerCard, DristiCTA, PhotoSlider, ProductCard, Rail, SectionHead, Testimonials } from '../components/Bits';
import { useApi } from '../lib/api';
import { useConfig } from '../App';

export default function Home() {
  const config = useConfig();
  const [astros] = useApi('/astrologers');
  const [team] = useApi('/team');
  const [testi] = useApi('/testimonials');
  const [best] = useApi('/products?bestseller=1');

  return (
    <>
      <SearchHero />
      {config?.introVideo && (
        <section className="sec intro-video">
          <div className="wrap">
            <div className="hero__video">
              <video src={config.introVideo} autoPlay muted loop playsInline disablePictureInPicture preload="metadata" aria-label="Jeevan Niti introduction video" />
            </div>
          </div>
        </section>
      )}
      <PhotoSlider team={team} />

      <section className="sec sec--cream" id="astrologers">
        <div className="wrap">
          <SectionHead eyebrow="Our astrologers" title="Our Most Loved Astrologers" />
          <Rail label="Our most loved astrologers">
            {(astros || []).map((a) => <div className="rail__item" key={a.slug}><AstrologerCard a={a} config={config} /></div>)}
          </Rail>
          <p className="center mt"><Link to="/astrologers" className="btn btn--ghost">See all astrologers</Link></p>
        </div>
      </section>

      <section className="sec" id="kundli">
        <div className="wrap">
          <Link to="/kundli" className="kteaser">
            <div>
              <p className="eyebrow">New · Free</p>
              <h2>Your 3D Kundli</h2>
              <p className="muted">See the solar system exactly as it was when you were born, and your Lagna, Rashi and Nakshatra in seconds.</p>
              <span className="btn">Create my 3D Kundli</span>
            </div>
            <div className="kteaser__art" aria-hidden="true"><span /><span /><span /><i /></div>
          </Link>
        </div>
      </section>

      <Testimonials data={testi} />

      <section className="sec sec--cream" id="shop">
        <div className="wrap">
          <SectionHead title="Our Bestsellers" />
          <div className="grid grid--4 grid--m2">{(best || []).map((p) => <ProductCard key={p.slug} p={p} />)}</div>
          <p className="center mt"><Link to="/shop" className="btn btn--ghost">Shop all</Link></p>
        </div>
      </section>

      <DristiCTA />
    </>
  );
}
