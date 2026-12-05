import { useLayoutEffect, useRef, useState } from 'react';
import type { HudProps } from '../../types';
import { useUi } from '../../app/stores/useUi';
import { landmarkArt } from '../../content/landmarkArt';
import { useScrollState } from '../../ui/scrollDialog/ScrollFurniture';
import { Icon } from '../Icon';
import './panels.css';

type Props = Pick<HudProps, 'activityReturn' | 'onPanel' | 'landmarks' | 'state' | 'onSelect'> & { reduced: boolean };

function CollectionLock() {
  return <svg className="collection-lock" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path className="collection-lock-bow" d="M10 15V10a6 6 0 1 1 12 0v5" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
    <rect x="6.5" y="14" width="19" height="14" rx="2" fill="currentColor" />
    <path d="M16 19v4" stroke="#eae0c1" strokeWidth="2" strokeLinecap="round" />
  </svg>;
}

export default function CollectionPanel(p: Props) {
  const rail = useRef<HTMLOListElement>(null);
  const pendingIds = useUi(store => store.collectionPending);
  const centered = useRef(false);
  const previousSite = useUi(store => store.collectionSelectedId);
  const [animating, setAnimating] = useState<string[]>([]);
  const [limits, setLimits] = useState({ start: true, end: false });
  const open = useScrollState() === 'open';
  useLayoutEffect(() => {
    const list = rail.current;
    if (!list) return;
    const update = () => setLimits({ start: list.scrollLeft < 2, end: list.scrollLeft >= list.scrollWidth - list.clientWidth - 2 });
    const observer = new ResizeObserver(update);
    observer.observe(list);
    list.addEventListener('scroll', update, {passive:true});
    update();
    return () => { list.removeEventListener('scroll', update); observer.disconnect(); };
  }, []);
  useLayoutEffect(() => {
    if (!open || !rail.current) return;
    if (p.reduced) setAnimating(active => active.length ? [] : active);
    if (centered.current && !pendingIds.length) return;
    centered.current = true;
    const list = rail.current;
    const latest = pendingIds.at(-1);
    const highlighted = latest ?? previousSite;
    if (highlighted) {
      const card = [...list.children].find(node => (node as HTMLElement).dataset.site === highlighted) as HTMLElement | undefined;
      if(card) list.scrollLeft = card.offsetLeft - ((list.clientWidth - card.offsetWidth) / 2);
    }
    if (pendingIds.length) {
      setAnimating(p.reduced ? [] : pendingIds);
      useUi.getState().clearCollection();
    }
  }, [open, pendingIds, previousSite, p.reduced]);
  const page = (direction: number) => rail.current?.scrollBy({
    left: direction * (rail.current.clientWidth * .74), behavior: p.reduced ? 'instant' : 'smooth',
  });
  return <>
    {p.activityReturn && <button type="button" className="outline-button collection-return" onClick={() => p.onPanel('activities')}>← 返回活动一览</button>}
    <div className="collection-carousel" data-testid="collection-carousel">
      <button type="button" className="collection-arrow" aria-label="向前翻图鉴" disabled={limits.start} onClick={() => page(-1)}>‹</button>
      <ol ref={rail} className="collection-ledger" aria-label="校园地标"
        onKeyDown={event => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          const cards = [...event.currentTarget.querySelectorAll('button')], index = cards.findIndex(card => card === event.target);
          const next = cards[index + (event.key === 'ArrowRight' ? 1 : -1)];
          if (index >= 0 && next) { event.preventDefault(); next.focus(); }
        }}>
        {p.landmarks.map(item => {
          const known = p.state.discoveredIds.includes(item.id);
          const art = known ? landmarkArt(item.name, item.id, item.photos) : null;
          return <li key={item.id} data-site={item.id}>
            <button type="button" className={`collection-item${known ? ' is-known' : ''}`}
              data-unlocking={known && animating.includes(item.id) || undefined}
              aria-label={`${item.name}，${known ? '已收入图鉴' : '未解锁'}`}
              onClick={() => p.onSelect(item.id)}>
              <span className="collection-mark" aria-hidden="true" onAnimationEnd={event => {
                if (event.target === event.currentTarget) setAnimating(active => active.filter(id => id !== item.id));
              }}>
                {known && <span className="collection-revealed">
                  {art && <img src={art.url} alt="" loading="lazy" onError={event => { event.currentTarget.hidden = true; }} />}
                  <Icon name={item.icon} />
                </span>}
                <CollectionLock />
              </span>
              <strong>{item.name}</strong>
            </button>
          </li>;
        })}
      </ol>
      <button type="button" className="collection-arrow" aria-label="向后翻图鉴" disabled={limits.end} onClick={() => page(1)}>›</button>
    </div>
  </>;
}
