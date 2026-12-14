import { Link } from 'react-router-dom';
import SearchHero from '../components/SearchHero';
import { AstrologerCard, DristiCTA, PhotoSlider, ProductCard, SectionHead, Testimonials } from '../components/Bits';
import { useApi } from '../lib/api';
import { useConfig } from '../App';

export default function Home() {
  const config = useConfig();
  const [astros] = useApi('/astrologers?featured=1');
  const [team] = useApi('/team');
  const [testi] = useApi('/testimonials');
  const [best] = useApi('/products?bestseller=1');

  return (
    <>
      <SearchHero introVideo={config?.introVideo} />
      <PhotoSlider team={team} />

      <section className="sec sec--cream">
        <div className="wrap">
          <SectionHead eyebrow="Our astrologers" title="Our Most Loved Astrologers" />
          <div className="grid grid--3">
            {(astros || []).slice(0, 3).map((a) => <AstrologerCard key={a.slug} a={a} config={config} />)}
          </div>
          <p className="center mt"><Link to="/astrologers" className="btn btn--ghost">See all astrologers</Link></p>
        </div>
      </section>

      <Testimonials data={testi} />

      <section className="sec sec--cream">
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
