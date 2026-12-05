import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icon';
import HudButton from './HudButton';

interface ContextCardProps {
  children: ReactNode;
  label: string;
  onActivate: () => void;
  busy?: boolean;
  attention?: string;
}

export default function ContextCard({ children, label, onActivate, busy, attention }: ContextCardProps) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => { if (attention) setExpanded(true); }, [attention]);
  useEffect(() => {
    if (!expanded) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setExpanded(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [expanded]);
  const collapse = () => {
    setExpanded(false);
    root.current?.querySelector<HTMLButtonElement>('.location-primary')?.focus();
  };
  return <div className="location-dock" ref={root} onKeyDown={event => {
    if (event.key === 'Escape' && expanded) { event.stopPropagation(); collapse(); }
  }}>
    <HudButton className="location-primary" data-sfx="map" aria-label={label} title={label} aria-expanded={expanded}
      aria-controls={detailsId} aria-busy={busy} onClick={() => { setExpanded(true); if (!busy) onActivate(); }}>
      <Icon name="compass" />
    </HudButton>
    {expanded && <div id={detailsId} className="hud-context-card location-popover">
      <div className="location-popover-heading"><strong>校园定位</strong><HudButton className="location-popover-close" aria-label="收起定位详情" onClick={collapse}><Icon name="close" /></HudButton></div>
      {children}
    </div>}
  </div>;
}
