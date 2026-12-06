import { useLayoutEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import gsap from 'gsap';
import actor from './assets/zhiye/reading-hologram.webp';
import { acceptanceChecks, performanceChecks } from './quality-data';
import './quality-performance.css';

const total = acceptanceChecks.reduce((sum, check) => sum + check.count, 0);
const angle = (count: number) => count / total * 360;

export function QualityPerformance({ cue, acceptance, perform, frozen }: {
  cue: number;
  acceptance: boolean;
  perform: boolean;
  frozen: boolean;
}) {
  return (
    <div className="quality-projection" data-quality={acceptance ? 'acceptance' : 'performance'}>
      <div className="hologram-emitter" aria-hidden="true" />
      <figure className="quality-observer">
        <img src={actor} alt="知野在全息银幕旁托着下巴，满意地看着数据" draggable="false" />
      </figure>
      <section className="hologram-screen" aria-label={acceptance ? '发布验收全息银幕' : '性能复核全息银幕'}>
        <div className="hologram-bezel" aria-hidden="true" />
        {acceptance
          ? <AcceptanceShot key={cue} cue={cue} perform={perform} frozen={frozen} />
          : <MetricShot key={cue} cue={cue} perform={perform} frozen={frozen} />}
      </section>
      <p className="quality-method">
        {acceptance ? '11 月 16 日 · 1.2.0 集成验收' : '11 月 15 日 · 本地浏览器，4× CPU 节流，三次样本中位数'}
        <span aria-label={`第 ${cue + 1} 项，共 3 项`}>{cue + 1} / 3</span>
      </p>
    </div>
  );
}

type ShotProps = { cue: number; perform: boolean; frozen: boolean };

function MetricShot({ cue, perform, frozen }: ShotProps) {
  const shot = useRef<HTMLDivElement>(null);
  const value = useRef<HTMLElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const check = performanceChecks[cue];
  const ratio = check.after / check.before;
  const before = check.before.toFixed(check.digits);
  const after = check.after.toFixed(check.digits);

  useLayoutEffect(() => {
    const root = shot.current;
    const number = value.current;
    if (!root || !number || !perform) return;
    const counter = { value: check.before };
    const end = ratio * 100;
    const stage = gsap.context(() => {
      number.textContent = before;
      const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });
      timeline.current = tl;
      gsap.set('.hologram-label', { y: 19, clipPath: 'inset(0 0 100% 0)' });
      gsap.set('.benchmark-row', { clipPath: 'inset(0 100% 0 0)' });
      gsap.set('.benchmark-before-fill, .benchmark-after-fill', { scaleX: 0 });
      gsap.set('.benchmark-rush', { left: '0%', scaleX: .4, autoAlpha: 0 });
      tl.to('.hologram-label', { y: 0, clipPath: 'inset(0 0 0% 0)', duration: .34 }, .13);
      tl.to('.benchmark-row--before', { clipPath: 'inset(0 0% 0 0)', duration: .36 }, .27);
      tl.to('.benchmark-before-fill', { scaleX: 1, duration: .5 }, .37);
      tl.to('.benchmark-row--after', { clipPath: 'inset(0 0% 0 0)', duration: .37 }, .55);
      tl.to('.benchmark-after-fill', { scaleX: ratio, duration: .81, ease: 'power3.out' }, .66);
      tl.to('.benchmark-rush', { left: `${end}%`, scaleX: 1, autoAlpha: 1, duration: .56, ease: 'power3.out' }, .66);
      tl.to('.benchmark-rush', { left: `${end}%`, scaleX: .12, autoAlpha: 0, duration: .25 }, 1.22);
      tl.to(counter, { value: check.after, duration: .81, ease: 'power3.out',
        onUpdate: () => { number.textContent = counter.value.toFixed(check.digits); },
        onComplete: () => { number.textContent = after; },
      }, .66);
    }, root);
    return () => { stage.revert(); timeline.current = null; number.textContent = after; };
  }, [after, before, check, perform, ratio]);

  useLayoutEffect(() => { timeline.current?.paused(frozen); }, [frozen, perform]);

  return (
    <div className="metric-shot" ref={shot} data-metric={cue}>
      <h2 className="hologram-label">{check.label}</h2>
      <p className="visually-hidden">优化前 {before} {check.unit}，优化后 {after} {check.unit}</p>
      <div className="benchmark-row benchmark-row--before" aria-hidden="true">
        <span>优化前</span>
        <div className="benchmark-track"><i className="benchmark-before-fill" /></div>
        <p>{before}<small>{check.unit}</small></p>
      </div>
      <div className="benchmark-row benchmark-row--after" aria-hidden="true">
        <span>优化后</span>
        <div className="benchmark-track">
          <i className="benchmark-after-fill" style={{ transform: `scaleX(${ratio})` }} />
          <i className="benchmark-rush"><b /><b /><b /><b /></i>
        </div>
        <p><strong ref={value} data-rolling-value>{after}</strong><small>{check.unit}</small></p>
      </div>
    </div>
  );
}

function AcceptanceShot({ cue, perform, frozen }: ShotProps) {
  const shot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLElement>(null);
  const cumulative = useRef<HTMLElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const check = acceptanceChecks[cue];
  const prior = acceptanceChecks.slice(0, cue).reduce((sum, item) => sum + item.count, 0);
  const shown = prior + check.count;
  const revealed = acceptanceChecks.slice(0, cue + 1);

  useLayoutEffect(() => {
    const dial = ring.current;
    const item = count.current;
    const sum = cumulative.current;
    if (!shot.current || !dial || !item || !sum || !perform) return;
    const measure = { count: 0 };
    const scene = gsap.context(() => {
      dial.style.setProperty('--revealed', `${angle(prior)}deg`);
      item.textContent = '0';
      sum.textContent = String(prior);
      gsap.set('.acceptance-item--current', { clipPath: 'inset(0 100% 0 0)', x: 25 });
      timeline.current = gsap.timeline()
        .to('.acceptance-item--current',
          { clipPath: 'inset(0 0% 0 0)', x: 0, duration: .38, ease: 'power2.out' }, .15)
        .to(measure, { count: check.count, duration: .86, ease: 'power3.out',
          onUpdate: () => {
            const current = Math.round(measure.count);
            dial.style.setProperty('--revealed', `${angle(prior + measure.count)}deg`);
            item.textContent = String(current);
            sum.textContent = String(prior + current);
          },
          onComplete: () => { dial.style.setProperty('--revealed', `${angle(shown)}deg`); },
        }, .39);
    }, shot);
    return () => {
      scene.revert();
      timeline.current = null;
      dial.style.setProperty('--revealed', `${angle(shown)}deg`);
      item.textContent = String(check.count);
      sum.textContent = String(shown);
    };
  }, [check, perform, prior, shown]);

  useLayoutEffect(() => { timeline.current?.paused(frozen); }, [frozen, perform]);

  return (
    <div className="acceptance-shot" ref={shot} data-acceptance={cue}>
      <p className="visually-hidden">{revealed.map(({ label, count }) => `${label} ${count} 项`).join('，')}。当前合计 ${shown} 项。</p>
      <div className="acceptance-ring" ref={ring} aria-hidden="true" style={{
        '--revealed': `${angle(shown)}deg`,
        '--seg-one': `${angle(acceptanceChecks[0].count)}deg`,
        '--seg-two': `${angle(acceptanceChecks[0].count + acceptanceChecks[1].count)}deg`,
      } as CSSProperties}>
        <div className="acceptance-hub"><strong ref={cumulative}>{shown}</strong><span>已通过 · 累计</span></div>
      </div>
      <ol className="acceptance-list" aria-hidden="true">
        {revealed.map((item, index) => (
          <li key={item.label} className={index === cue ? 'acceptance-item--current' : undefined}
            style={{ '--category': item.color } as CSSProperties}>
            <i /><span>{item.label}</span><strong ref={index === cue ? count : undefined}>{item.count}</strong>
          </li>
        ))}
      </ol>
    </div>
  );
}
