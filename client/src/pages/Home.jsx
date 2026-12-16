import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import SearchHero from '../components/SearchHero';
import { AstrologerCard, DristiCTA, PhotoSlider, ProductCard, Rail, SectionHead, Testimonials } from '../components/Bits';
import { useApi } from '../lib/api';
import { useConfig } from '../App';
import { StoryBody, STORY_INTRO } from './OurStory';
import { ARTICLES } from '../lib/articles';

export default function Home() {
  const config = useConfig();
  const [astros] = useApi('/astrologers');
  const [team] = useApi('/team');
  const [testi] = useApi('/testimonials');
  const [best] = useApi('/products?bestseller=1');

  // Our Story and Library live on this page: /our-story and /library land here and glide to their section.
  const { state, key } = useLocation();
  const section = state?.section;
  useEffect(() => {
    if (!section) return undefined;
    const go = () => {
      const el = document.getElementById(section);
      if (!el) return;
      if (window.__lenis) window.__lenis.scrollTo(el, { offset: -72, duration: 1.2 });
      else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 72, behavior: 'smooth' });
    };
    const t1 = setTimeout(go, 350), t2 = setTimeout(go, 1500); // second pass after content above has loaded
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [section, key]);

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
      <div id="team"><PhotoSlider team={team} /></div>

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

      <section className="sec" id="our-story">
        <div className="wrap narrow center story-head">
          <h2>Jeevaniti – Our Story</h2>
          <p className="lead muted">{STORY_INTRO}</p>
        </div>
        <StoryBody />
      </section>

      <section className="sec sec--cream" id="library">
        <div className="wrap">
          <SectionHead eyebrow="Library" title="Guides to Vedic astrology" sub="Plain-spoken guides to Vedic astrology and the traditions around it." />
          <div className="grid grid--3 lib">
            {ARTICLES.map((a) => (
              <Link key={a.slug} to={`/library/${a.slug}`} className="card lib__card">
                <span className="tag">{a.category}</span>
                <h3>{a.title}</h3>
                <p className="muted">{a.excerpt}</p>
                <span className="lib__meta">{a.minutes} min read · Jeevan Niti editorial desk</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <DristiCTA />
    </>
  );
}
