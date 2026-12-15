import { Link, useParams } from 'react-router-dom';
import { ARTICLES } from '../lib/articles';

export function Library() {
  return (
    <>
      <section className="sec page-hero">
        <div className="wrap narrow center">
          <p className="eyebrow">Library</p>
          <h1>Guides to Vedic astrology</h1>
          <p className="lead muted">Plain-spoken guides to Vedic astrology and the traditions around it.</p>
        </div>
      </section>
      <section className="sec sec--cream">
        <div className="wrap">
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
    </>
  );
}

export function Article() {
  const { slug } = useParams();
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a) return <section className="sec"><div className="wrap"><h1>Article not found</h1><Link to="/library">Back to the library</Link></div></section>;
  return (
    <article className="sec">
      <div className="wrap narrow prose">
        <p><Link to="/library">← Library</Link></p>
        <span className="tag">{a.category}</span>
        <h1>{a.title}</h1>
        <p className="lib__meta">{a.minutes} min read · Jeevan Niti editorial desk</p>
        {a.body.map(([kind, v], i) => {
          if (kind === 'h') return <h2 key={i}>{v}</h2>;
          if (kind === 'list') return <ul key={i}>{v.map((x) => <li key={x}>{x}</li>)}</ul>;
          return <p key={i}>{v}</p>;
        })}
        <div className="cta mt">
          <h2>Have a question about your own chart?</h2>
          <p>A verified astrologer can look at your Kundli and answer it properly.</p>
          <Link to="/astrologers" className="btn">Talk to an astrologer</Link>
        </div>
      </div>
    </article>
  );
}
