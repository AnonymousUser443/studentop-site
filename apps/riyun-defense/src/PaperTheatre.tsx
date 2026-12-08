import { useId } from 'react';
import portrait from './assets/zhiye/acts/paper-portrait.webp';
import paper from './assets/zhiye/acts/paper-shroud.webp';

const emptyHole = 'M222 154Z';
const smooth = (value: number) => Math.min(1, Math.max(0, value));
const embers = Array.from({ length: 17 }, (_, index) => index);

function rimPoint(angle: number, extent: number, time: number) {
  const curl = .95 + .072 * Math.sin(angle * 5 + .7) + .047 * Math.sin(angle * 9 - time * 3.4)
    + .021 * Math.sin(angle * 17 + time * 4);
  return [222 + Math.cos(angle) * 156 * extent * curl, 154 + Math.sin(angle) * 111 * extent * curl];
}

function windowPath(extent: number, time: number) {
  if (!extent) return emptyHole;
  const points = Array.from({ length: 120 }, (_, index) => rimPoint(index * Math.PI / 60, extent, time));
  return `M${points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L')}Z`;
}

export function directPaperReveal(svg: SVGSVGElement, time: number) {
  const extent = 1 - (1 - smooth(time / .82)) ** 1.5;
  const path = windowPath(extent, Math.min(time, .82));
  const set = (part: string, attribute: string, value: string) => svg.querySelector(`[data-paper-${part}]`)?.setAttribute(attribute, value);
  set('window', 'd', path);
  set('cut', 'd', path);
  set('rim', 'd', path);
  set('heat', 'd', path);
  set('aura', 'd', path);
  const rise = smooth((time - .22) / .50);
  set('portrait', 'transform', `translate(0 ${Math.round(56 * (1 - rise) ** 2)})`);
  set('portrait', 'opacity', String(smooth((time - .20) / .20)));

  const flame = smooth(time / .085) * (1 - smooth((time - .63) / .37));
  set('flame', 'opacity', String(flame));
  const smoke = svg.querySelectorAll<SVGPathElement>('.paper-smoke path');
  smoke.forEach((wisp, index) => {
    const age = smooth((time - .11 - index * .052) / 1.01);
    const side = index % 2 ? -1 : 1;
    const angle = -.45 + (side < 0 ? -Math.PI / 2 : 0) - index * .23;
    const [x, y] = rimPoint(angle, extent, time);
    const length = 21 + age * (41 + index * 6);
    wisp.setAttribute('d', `M${x},${y} c${side * length * .86},${-length * .08} ${side * length * .14},${-length * .62} ${side * length * .72},${-length}`);
    wisp.style.opacity = String(Math.sin(age * Math.PI) * (.74 - index * .05));
  });
  svg.querySelectorAll<SVGCircleElement>('.paper-embers circle').forEach((spark, index) => {
    const age = smooth((time - .10 - index % 5 * .081) / .79);
    const angle = -2.95 + index * .31;
    const [x, y] = rimPoint(angle, extent, time);
    spark.setAttribute('cx', String(x + age * (31 * Math.cos(angle) + 28)));
    spark.setAttribute('cy', String(y - age * (39 + index % 3 * 12)));
    spark.style.opacity = String(Math.sin(age * Math.PI) ** 2);
  });
}

export function PaperTheatre({ revealed, animate }: { revealed: boolean; animate: boolean }) {
  const id = useId();
  const hole = revealed && !animate ? windowPath(1, .82) : emptyHole;
  const ref = (name: string) => `url(#${id}-${name})`;
  return (
    <svg className="paper-theatre" data-revealed={revealed} viewBox="0 0 470 320" role="img"
      aria-label={revealed ? '宣纸被灵焰烧开，知野眨着眼从纸窗探出头' : '一团皱褶的宣纸遮住了左下角'}>
      <defs>
        <linearGradient id={`${id}-flame`} x1="20%" y1="90%" x2="80%" y2="10%">
          <stop stopColor="#cd8750" /><stop offset=".42" stopColor="#f9c777" />
          <stop offset=".70" stopColor="#ffeab0" /><stop offset="1" stopColor="#8cddbd" />
        </linearGradient>
        <linearGradient id={`${id}-smoke`} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop stopColor="#ffdd98" /><stop offset=".45" stopColor="#b9e0bc" /><stop offset="1" stopColor="#7ba3a0" stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}-glow`} x="-25%" y="-32%" width="150%" height="164%"><feGaussianBlur stdDeviation="6" /></filter>
        <filter id={`${id}-cast`} x="-22%" y="-22%" width="144%" height="156%"><feGaussianBlur stdDeviation="13" /></filter>
        {revealed && <>
          <clipPath id={`${id}-window`}><path data-paper-window="" d={hole} /></clipPath>
          <mask id={`${id}-cut`} maskUnits="userSpaceOnUse" x="0" y="0" width="470" height="320">
            <rect width="470" height="320" fill="white" /><path data-paper-cut="" d={hole} fill="black" />
          </mask>
        </>}
      </defs>
      <rect className="paper-cast" x="28" y="18" width="416" height="296" rx="52" fill="#07130e" opacity=".66" filter={ref('cast')} />
      {revealed && <g clipPath={ref('window')}>
        <rect x="50" y="30" width="340" height="275" fill="#d6c29f" />
        <image data-paper-portrait="" opacity={animate ? 0 : 1} x="64" y="48" width="323" height="323" href={portrait}
          transform={animate ? 'translate(0 56)' : undefined} />
      </g>}
      <g className="paper-silhouette">
        <image href={paper} x="19" y="0" width="435" height="320" preserveAspectRatio="none"
          mask={revealed ? ref('cut') : undefined} />
      </g>
      {revealed && <>
        <path data-paper-rim="" d={hole} fill="none" stroke="#946647" strokeWidth="3" opacity=".69" />
        <g data-paper-flame="" className="paper-flame" opacity="0" fill="none">
          <path data-paper-aura="" d={hole} stroke={ref('flame')} strokeWidth="12" filter={ref('glow')} />
          <path data-paper-heat="" d={hole} stroke={ref('flame')} strokeWidth="3.1" />
        </g>
        <g className="paper-smoke" fill="none" stroke={ref('smoke')} strokeLinecap="round">
          {Array.from({ length: 7 }, (_, index) => <path key={index} strokeWidth={index % 2 ? 1.3 : 3.5} opacity="0" />)}
        </g>
        <g className="paper-embers" fill="#ffe6a9">
          {embers.map((index) => <circle key={index} r={1.05 + index % 3 * .59} opacity="0" />)}
        </g>
      </>}
    </svg>
  );
}
