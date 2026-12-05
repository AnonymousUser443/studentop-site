import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { landmarkArt } from '../../content/landmarkArt';
import type { CheckInEligibility } from '../../location/checkIn';
import type { Landmark } from '../../types';
import { useScrollState } from '../../ui/scrollDialog/ScrollFurniture';
import { Icon } from '../Icon';
import './landmark-photos.css';

interface Props {
  item: Landmark;
  open: boolean;
  prepared: boolean;
  discovered: boolean;
  checkIn: CheckInEligibility | null;
  onLocate: () => void;
  onToggle: (open: boolean) => void;
  detail: ReactNode;
  photo: (active: boolean) => ReactNode;
}

export function CameraGlyph() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55">
    <path d="M4 7h4l1.5-2h5L16 7h4a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/>
  </svg>;
}

export default function LandmarkPhotoPages({item, open, prepared, discovered, checkIn, onLocate, onToggle, detail, photo}: Props) {
  const cameraId = useId(), titleId = useId();
  const openButton = useRef<HTMLButtonElement>(null), backButton = useRef<HTMLButtonElement>(null);
  const previousOpen = useRef(false);
  const openDialog = useScrollState() === 'open';
  const [notice, setNotice] = useState(0);
  const [artFailed, setArtFailed] = useState(false);
  const art = landmarkArt(item.name, item.id, item.photos);
  const blocked = !discovered && !checkIn?.allowed;
  const showNotice = notice > 0 && blocked;

  useLayoutEffect(() => {
    if (previousOpen.current === open) return;
    previousOpen.current = open;
    if (!openDialog) return;
    (open ? backButton : openButton).current?.focus({preventScroll:true});
  }, [open, openDialog]);

  return <div className="landmark-pages" data-landmark-pages>
    <div className="landmark-copy" data-testid="landmark-detail-page" inert={open || undefined}>
      <div className="landmark-text">{detail}</div>
      <div className="landmark-photo-toolbar">
        <button ref={openButton} type="button" className="landmark-icon-button landmark-photo-entry" data-testid="landmark-photo-entry"
          data-ready={!blocked} data-sfx={blocked ? 'error' : 'open'}
          aria-label={discovered ? '查看打卡照片' : '拍照打卡'} aria-expanded={open} aria-controls={cameraId}
          onClick={() => {
            if (blocked) { setNotice(value => value+1); return; }
            setNotice(0); onToggle(true);
          }}>
          <CameraGlyph />
        </button>
        {!checkIn?.allowed && !discovered && <button type="button" className="landmark-icon-button landmark-locate"
          aria-label="定位并显示朝向" data-testid="landmark-locate" data-sfx="map" onClick={onLocate}><Icon name="compass" /></button>}
        <span className="landmark-check-status" data-testid="check-in-status" data-reason={checkIn?.reason}>
          {showNotice ? <span key={notice} role="status">还没有到这儿哦～</span>
            : discovered ? '已收录' : checkIn?.allowed ? '可以拍照打卡' : checkIn?.distance != null ? `相距约 ${Math.ceil(checkIn.distance)} 米` : '定位后查看距离'}
        </span>
      </div>
    </div>

    <div className="landmark-postcard" data-testid="landmark-postcard">
      <figure className="landmark-postcard-front" aria-hidden={open || undefined}>
        <div className="landmark-postcard-image">
          {art && !artFailed ? <img src={art.url} alt={art.alt} onError={() => setArtFailed(true)} /> : <Icon name={item.icon} />}
        </div>
        <figcaption><span>{item.name}</span><Icon name={item.icon} /></figcaption>
      </figure>
      <section id={cameraId} className="landmark-photo-sheet" data-testid="landmark-photo-sheet" aria-labelledby={titleId} inert={!open || undefined} aria-hidden={!open || undefined}>
        {prepared && <>
          <header className="landmark-photo-heading">
            <h3 id={titleId}>{discovered ? '打卡照片' : '现场取景'}</h3>
            <button ref={backButton} type="button" className="landmark-photo-back" aria-label="返回风物详情" data-sfx="cancel" onClick={() => onToggle(false)}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m14 6-6 6 6 6m-6-6h12" /></svg>
            </button>
          </header>
          <div className="landmark-photo-content">{photo(open && openDialog)}</div>
        </>}
      </section>
    </div>
  </div>;
}
