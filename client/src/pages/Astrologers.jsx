import { useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AstrologerCard, SectionHead } from '../components/Bits';
import { useApi } from '../lib/api';
import { TOPICS } from '../lib/topics';
import { DRISHTI_URL } from '../lib/links';
import { useConfig } from '../App';

export default function Astrologers() {
  const config = useConfig();
  const [params] = useSearchParams();
  const topic = params.get('topic');
  const q = params.get('q');
  const [list] = useApi('/astrologers');

  // Matching astrologers first, the rest after.
  const sorted = useMemo(() => {
    if (!list) return [];
    if (!topic) return list.map((a) => ({ a, match: false }));
    const withMatch = list.map((a) => ({ a, match: a.topics.includes(topic) }));
    return [...withMatch.filter((x) => x.match), ...withMatch.filter((x) => !x.match)];
  }, [list, topic]);

  const matches = sorted.filter((x) => x.match).length;
  useEffect(() => {
    const el = matches && document.querySelector('.is-match');
    if (!el) return;
    if (window.__lenis) window.__lenis.scrollTo(el, { offset: -(window.innerHeight - el.offsetHeight) / 2 });
    else el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [matches]);

  return (
    <section className="sec">
      <div className="wrap">
        <SectionHead eyebrow="Verified Vedic astrologers" title="Our Astrologers"
          sub="Choose by the problem you want help with, then book a slot." />

        {(topic || q) && (
          <div className="notice">
            {q && <p>You asked: <b>“{q}”</b></p>}
            {topic && matches > 0 && <p>Best match for <b>{TOPICS[topic]?.label}</b>: highlighted below.</p>}
            {(!topic || !matches) && <p>We couldn’t match that to one specialist. Any of our astrologers can help, or <a href={DRISHTI_URL} target="_blank" rel="noopener">ask Drishti</a> to narrow it down.</p>}
          </div>
        )}

        <div className="topic-filter">
          <Link to="/astrologers" className={'chip' + (!topic ? ' is-on' : '')}>All</Link>
          {['marriage', 'love', 'career', 'business', 'study', 'health', 'family', 'land', 'vastu'].map((k) => (
            <Link key={k} to={`/astrologers?topic=${k}`} className={'chip' + (topic === k ? ' is-on' : '')}>{TOPICS[k].label}</Link>
          ))}
        </div>

        <div className="grid grid--3">
          {sorted.map(({ a, match }) => <AstrologerCard key={a.slug} a={a} config={config} highlight={match} />)}
        </div>
      </div>
    </section>
  );
}
