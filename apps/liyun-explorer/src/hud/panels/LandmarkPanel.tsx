import { useState } from 'react';
import type { HudProps, Landmark } from '../../types';
import { ScrollText } from '../../ui/scrollDialog/ScrollFurniture';
import './panels.css';

type Props = Pick<HudProps, 'discovered' | 'onGmCheckIn'> & { item: Landmark; reduced: boolean };

export default function LandmarkPanel({ item, discovered, reduced, onGmCheckIn }: Props) {
  const [gmBusy, setGmBusy] = useState(false);
  const [gmError, setGmError] = useState('');
  const simulate = async () => {
    if (!onGmCheckIn || gmBusy) return;
    setGmBusy(true); setGmError('');
    try { await onGmCheckIn(item.id); }
    catch (error) { setGmError(error instanceof Error ? error.message : '模拟打卡失败，请重试'); }
    finally { setGmBusy(false); }
  };
  const verse = item.verse.trim().split(/(?<=[，。；！？、])\s*|\n+/).filter(Boolean).join('\n');
  return <>
    <header className="landmark-place">
      <h2><ScrollText text={item.name} reduced={reduced} delay={.1} /></h2>
      {item.subtitle && <p><ScrollText text={item.subtitle} reduced={reduced} delay={.22} flow /></p>}
    </header>
    {verse && <blockquote className="landmark-verse"><ScrollText text={verse} reduced={reduced} delay={.36} limit={80} flow /></blockquote>}
    {item.description && <p className="landmark-description"><ScrollText text={item.description} reduced={reduced} delay={.63} limit={120} flow /></p>}
    {onGmCheckIn && <div className="landmark-gm">
      <button type="button" className="outline-button" data-testid="gm-check-in" data-sfx="confirm" disabled={gmBusy} onClick={() => void simulate()}>
        {gmBusy ? '准备中…' : discovered ? 'GM · 重播打卡' : 'GM · 一键打卡'}
      </button>
      {gmError && <span role="alert">{gmError}</span>}
    </div>}
  </>;
}
