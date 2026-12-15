import { useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AstrologerCard, SectionHead } from '../components/Bits';
import { useApi } from '../lib/api';
import { TOPICS, findTopic } from '../lib/topics';
import { DRISHTI_URL } from '../lib/links';
import { useConfig } from '../App';

export default function Astrologers() {
  const config = useConfig();
  const [params] = useSearchParams();
  const q = params.get('q');
  const explicit = params.get('topic');
  const topic = explicit || findTopic(q);
  const [list] = useApi('/astrologers');

  // Matching astrologers first, the rest after.
  const sorted = useMemo(() => {
    if (!list) return [];
    if (!topic) {
      // Nothing matched: suggest the featured / top astrologers instead of an empty "All".
      if (!q) return list.map((a) => ({ a, match: false }));
      const ranked = [...list].sort((x, y) => (y.featured ? 1 : 0) - (x.featured ? 1 : 0));
      const top = new Set(ranked.slice(0, 3).map((a) => a.slug));
      return [...list.filter((a) => top.has(a.slug)), ...list.filter((a) => !top.has(a.slug))].map((a) => ({ a, match: top.has(a.slug) }));
    }
    const withMatch = list.map((a) => ({ a, match: a.topics.includes(topic) }));
    return [...withMatch.filter((x) => x.match), ...withMatch.filter((x) => !x.match)];
  }, [list, topic, q]);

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
            {!topic && matches > 0 && <p>Suggested astrologers for you are highlighted below. Any of them can help.</p>}
            {!matches && <p>Any of our astrologers can help, or <a href={DRISHTI_URL} target="_blank" rel="noopener">ask Drishti</a> to narrow it down.</p>}
          </div>
        )}

        <div className="topic-filter">
          <Link to="/astrologers" className={'chip' + (!explicit && !topic ? ' is-on' : '')}>All</Link>
          {['marriage', 'love', 'career', 'business', 'study', 'health', 'family', 'land', 'vastu', 'kundli'].map((k) => (
            <Link key={k} to={`/astrologers?topic=${k}`} className={'chip' + (topic === k ? ' is-on' : '')}>{TOPICS[k].label}</Link>
          ))}
        </div>

        <div className="grid grid--3">
          {sorted.map(({ a, match }) => <AstrologerCard key={a.slug} a={a} config={config} highlight={match} badge={topic ? 'Best match' : 'Suggested'} />)}
        </div>
      </div>
    </section>
  );
}
