import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useScrollState } from '../../ui/scrollDialog/ScrollFurniture';
import './landmark-photos.css';

interface Props {
  open: boolean;
  prepared: boolean;
  discovered: boolean;
  onToggle: (open: boolean) => void;
  detail: ReactNode;
  photo: (active: boolean) => ReactNode;
}

function SheetArrow() {
  return <svg className="landmark-sheet-arrow" aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 13V3m-4 4 4-4 4 4" />
  </svg>;
}

/** One letter, two layers. The sliding sheet stays mounted so a draft can be resumed. */
export default function LandmarkPhotoPages({open, prepared, discovered, onToggle, detail, photo}: Props) {
  const cameraId = useId();
  const titleId = useId();
  const openButton = useRef<HTMLButtonElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const previousOpen = useRef(false);
  const openDialog = useScrollState() === 'open';
  useLayoutEffect(() => {
    if (previousOpen.current === open) return;
    previousOpen.current = open;
    if (!openDialog) return;
    (open ? backButton : openButton).current?.focus({preventScroll:true});
  }, [open, openDialog]);

  return <div className="landmark-pages" data-landmark-pages>
    <div className="landmark-copy" data-testid="landmark-detail-page" inert={open || undefined}>
      <div className="landmark-photo-toolbar">
        <span aria-hidden="true">风物小记</span>
        <button ref={openButton} type="button" className="landmark-photo-entry" data-testid="landmark-photo-entry" data-sfx="open"
          aria-expanded={open} aria-controls={cameraId} onClick={() => onToggle(true)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 7h4l1.5-2h5L16 7h4a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/></svg>{discovered ? '查看或补拍打卡照片' : '拍照打卡'}<SheetArrow />
        </button>
      </div>
      {detail}
    </div>
    <section id={cameraId} className="landmark-photo-sheet" data-testid="landmark-photo-sheet" aria-labelledby={titleId} inert={!open || undefined} aria-hidden={!open || undefined}>
      {prepared && <>
        <header className="landmark-photo-heading">
          <h3 id={titleId}><span aria-hidden="true">◇</span> 现场取景</h3>
          <button ref={backButton} type="button" className="landmark-photo-back" data-sfx="cancel" onClick={() => onToggle(false)}><SheetArrow />返回风物详情</button>
        </header>
        <div className="landmark-photo-content">{photo(open && openDialog)}</div>
      </>}
    </section>
  </div>;
}
