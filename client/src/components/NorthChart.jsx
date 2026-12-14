import { RASHIS } from '../lib/kundli';

// North Indian (diamond) Kundli. House 1 (Lagna) is the top diamond; houses run anticlockwise.
const HOUSES = [
  { c: [200, 112], n: [200, 168] }, // 1
  { c: [100, 40], n: [100, 86], side: true },  // 2
  { c: [38, 100], n: [86, 100], side: true },  // 3
  { c: [112, 200], n: [168, 200] }, // 4
  { c: [38, 300], n: [86, 300], side: true },  // 5
  { c: [100, 360], n: [100, 314], side: true }, // 6
  { c: [200, 288], n: [200, 232] }, // 7
  { c: [300, 360], n: [300, 314], side: true }, // 8
  { c: [362, 300], n: [314, 300], side: true }, // 9
  { c: [288, 200], n: [232, 200] }, // 10
  { c: [362, 100], n: [314, 100], side: true }, // 11
  { c: [300, 40], n: [300, 86], side: true },  // 12
];

export default function NorthChart({ k }) {
  const byHouse = Array.from({ length: 12 }, () => []);
  k.grahas.forEach((g) => byHouse[g.house - 1].push(g));
  return (
    <svg className="nchart" viewBox="0 0 400 400" role="img" aria-label={`North Indian Kundli. Lagna in ${RASHIS[k.lagna.sign][0]}.`}>
      <rect x="2" y="2" width="396" height="396" rx="10" className="nchart__bg" />
      <g className="nchart__lines">
        <rect x="2" y="2" width="396" height="396" rx="10" fill="none" />
        <line x1="2" y1="2" x2="398" y2="398" /><line x1="398" y1="2" x2="2" y2="398" />
        <polygon points="200,2 398,200 200,398 2,200" fill="none" />
      </g>
      {HOUSES.map((h, i) => {
        const sign = (k.lagna.sign + i) % 12;
        const list = byHouse[i];
        return (
          <g key={i}>
            <text x={h.n[0]} y={h.n[1]} className="nchart__sign">{sign + 1}</text>
            {i === 0 && <text x={200} y={70} className="nchart__lagna">Lagna</text>}
            {list.map((g, j) => (
              <text key={g.key} x={h.c[0]} y={h.c[1] + (j - (list.length - 1) / 2) * (h.side ? 14 : 17)} className={'nchart__graha' + (h.side ? ' nchart__graha--sm' : '')} fill={g.color}>
                {g.short}{g.retro && !['rahu', 'ketu'].includes(g.key) ? '®' : ''} <tspan className="nchart__deg">{Math.floor(g.deg)}°</tspan>
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
