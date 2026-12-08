import { emitUiSound } from '../audio/useUiSound';
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { AccountUser, HudProps, IconName } from '../types';
import { Icon } from './Icon';
import { useMotionPreferences } from '../motion/useMotionPreferences';
import { ScrollFurniture, ScrollText, useScrollState } from '../ui/scrollDialog/ScrollFurniture';
import { entryScrim, scrollIcon, scrollPaper, scrollPart, scrollScrim } from '../ui/scrollDialog/motion';
import { useScrollFocus } from '../ui/scrollDialog/useScrollFocus';
import HudFrame from './HudFrame';
import Brand from './Brand';
import StatusBar from './StatusBar';
import ActionDock, { type DockAction } from './ActionDock';
import AnnounceLayer from './AnnounceLayer';
import ProgressRing from './ProgressRing';
import CollectionPanel from './panels/CollectionPanel';
import LandmarkPanel from './panels/LandmarkPanel';
import LandmarkPhotoPages from './panels/LandmarkPhotoPages';
import './hud.css';
import PhotoCheckIn from '../photos/PhotoCheckIn';
import './hud-frame.css';
import './progress-ring.css';
import './hud-shells.css';

const closePart = scrollPart(.05, 6, 0);
const shortCopy = scrollPart(.12, -6, 4);
const entryFormPart = scrollPart(.20, 0, 9);
const entryFootPart = scrollPart(.27, 0, 7);
const titlePart = scrollPart(.17, -2, 6);
const artPart = scrollPart(.03, 0, 3);
const MapBrand = memo(Brand);
const MapStatus = memo(StatusBar);
const MapDock = memo(ActionDock);
const MapProgress = memo(ProgressRing);
const MapAnnouncement = memo(AnnounceLayer);

function PanelScrim({ reduced, onClose }: { reduced: boolean; onClose: () => void }) {
  const state = useScrollState();
  return <motion.div className="hud-modal-backdrop" data-scroll-state={state} aria-hidden="true"
    initial="rolled" animate="open" exit="closing" custom={reduced} variants={scrollScrim}
    onPointerDown={event => { if (state === 'open' && event.target === event.currentTarget) { emitUiSound('cancel'); onClose(); } }} />;
}

function Modal({ title, eyebrow, icon, children, onClose, onEscape, photoOpen, className = '', reduced }: { title: string; eyebrow: string; icon: IconName; children: ReactNode; onClose: () => void; onEscape?: () => void; photoOpen?: boolean; className?: string; reduced: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const state = useScrollState();
  useScrollFocus(ref, state === 'open', onEscape ?? onClose, '.modal-close');
  return <motion.div className={`hud-modal scroll-surface ${className}`} role="dialog" aria-modal="true"
    aria-label={title} tabIndex={-1} ref={ref} data-scroll-state={state} data-photo-open={photoOpen} data-reduced-motion={reduced} inert={state === 'closing' || undefined}
    onAnimationStart={() => { if (ref.current && !reduced) ref.current.dataset.paperMoving = 'true'; }}
    onAnimationComplete={() => { if (ref.current) delete ref.current.dataset.paperMoving; }}
    initial="rolled" animate="open" exit="closing" custom={reduced} variants={scrollPaper}>
    <ScrollFurniture reduced={reduced} framed={className !== 'collection-modal'} />
    <header className="modal-heading">
      {photoOpen === undefined
        ? <motion.p className="modal-edition" variants={shortCopy} custom={reduced}>理韵 · 校园手记</motion.p>
        : <p className="modal-edition"><ScrollText text="理韵 · 地标札记" reduced={reduced} delay={.04} /></p>}
      <motion.span className="modal-emblem-flight" variants={scrollIcon} custom={reduced} aria-hidden="true"><span className="modal-emblem"><Icon name={icon}/></span></motion.span>
      <motion.button type="button" className="modal-close" aria-label="关闭面板" onClick={onClose} variants={closePart} custom={reduced}><Icon name="close"/></motion.button>
    </header>
    <div className="modal-body">
      {photoOpen === undefined && <div className="letter-title-block">
        <h2><ScrollText text={title} reduced={reduced} delay={.11} /></h2>
        <motion.p className="eyebrow" variants={titlePart} custom={reduced}>{eyebrow}</motion.p>
      </div>}
      {children}
    </div>
  </motion.div>;
}

const internalEntry = import.meta.env.MODE === 'internal';
type EntryMode = 'device' | 'legacy' | 'gm';

const EntryGate = memo(function EntryGate({ account, loginBusy, loginError, onEnter, onLogin, onClearLoginError, onGuest, onLogout, reduced }: {
  account: AccountUser | null;
  loginBusy: boolean;
  loginError: string | null;
  onEnter: () => void;
  onLogin: HudProps['onLogin'];
  onClearLoginError: () => void;
  onGuest: () => void;
  onLogout: () => void;
  reduced: boolean;
}) {
  const [nickname, setNickname] = useState('');
  const [studentId, setStudentId] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<EntryMode>('device');
  const formId = useId();
  const screen = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const state = useScrollState();
  useScrollFocus(card, state === 'open');
  useEffect(() => setPassword(''), [account]);
  useEffect(() => {
    const viewport = window.visualViewport;
    const element = screen.current;
    if (!viewport || !element) return;
    const update = () => {
      element.style.setProperty('--entry-height', `${viewport.height}px`);
      element.style.setProperty('--entry-width', `${viewport.width}px`);
      element.style.setProperty('--entry-top', `${viewport.offsetTop}px`);
      element.style.setProperty('--entry-left', `${viewport.offsetLeft}px`);
      const focused = document.activeElement;
      if (focused instanceof HTMLInputElement && element.contains(focused)) {
        const content = focused.closest<HTMLElement>('.entry-content');
        if (!content) return;
        const input = focused.getBoundingClientRect();
        const visible = content.getBoundingClientRect();
        if (input.bottom > visible.bottom) content.scrollTop += input.bottom - visible.bottom;
        else if (input.top < visible.top) content.scrollTop -= visible.top - input.top;
      }
    };
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, []);
  const gmMode = mode === 'gm';
  const usePassword = internalEntry || mode !== 'device';
  const showMode = (next: EntryMode) => {
    setMode(next);
    setPassword('');
    onClearLoginError();
  };
  return <motion.div className="entrance-overlay" data-scroll-state={state} inert={state === 'closing' || undefined}
    initial="rolled" animate="open" exit="closing" variants={entryScrim} custom={reduced}>
    <div className="entry-screen" ref={screen}>
    <motion.div className="entry-card scroll-surface" role="dialog" aria-modal="true" aria-label={account ? '继续旅程' : '登录或以游客身份启程'}
      ref={card} tabIndex={-1} data-scroll-state={state} variants={scrollPaper} custom={reduced}>
    <ScrollFurniture reduced={reduced} />
    <motion.div className="entry-scene-motion" aria-hidden="true" variants={artPart} custom={reduced}>
    <div className="entry-scene">
      <span className="scene-cloud scene-cloud-1"/><span className="scene-cloud scene-cloud-2"/><span className="scene-cloud scene-cloud-3"/>
      <svg className="scene-mountains" viewBox="0 0 420 150" preserveAspectRatio="none">
        <path className="mountain-far" d="M0 150 0 95 55 58 110 98 165 52 225 100 280 62 340 102 385 70 420 96 420 150 Z"/>
        <path className="mountain-near" d="M0 150 0 116 70 82 132 122 190 88 250 124 305 94 360 126 420 108 420 150 Z"/>
      </svg>
      <div className="scene-water"><span className="wave wave-a"/><span className="wave wave-b"/></div>
    </div></motion.div>
    <div className="entry-content">
      <motion.div className="entry-flourish" variants={shortCopy} custom={reduced}>◇ <span/> 良乡 · 秋日 <span/> ◇</motion.div>
      <p className="entry-verse"><ScrollText text="一纸山水，万般理韵" reduced={reduced} delay={.15} /></p>
      {account ?
        <motion.div className="account-chip" variants={entryFormPart} custom={reduced}><motion.span variants={scrollIcon} custom={reduced} aria-hidden="true"><Icon name="people"/></motion.span><div><strong>{account.nickname}</strong><small>UID {account.uid} · 学号 {account.studentId}</small></div></motion.div>
        : <motion.form id={formId} className="entry-login" variants={entryFormPart} custom={reduced} autoComplete="off"
          onSubmit={e => {
            e.preventDefault();
            if (loginBusy) return;
            const submitted = usePassword ? password : undefined;
            setPassword('');
            onLogin(gmMode ? 'Aiden' : nickname.trim(), gmMode ? '1145141919810' : studentId.trim(), submitted, gmMode);
          }}>
          <label><span>昵称</span><input value={gmMode ? 'Aiden' : nickname} onChange={e => setNickname(e.target.value)} placeholder="输入游戏昵称" required maxLength={24} autoComplete="off" disabled={loginBusy} readOnly={gmMode}/></label>
          <label><span>学号 / ID</span><input value={gmMode ? '1145141919810' : studentId} onChange={e => setStudentId(e.target.value)} placeholder="可使用自选游戏 ID" required maxLength={32} autoComplete="off" spellCheck={false} disabled={loginBusy} readOnly={gmMode}/></label>
          {usePassword && <label><span>访问口令</span><input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="输入访问口令" required minLength={8} maxLength={128} autoComplete="off" spellCheck={false} disabled={loginBusy}/></label>}
          <div className="entry-login-help">{gmMode ? '使用 GM 专用口令，进度保存在独立测试存档。' : internalEntry ? '内测账号使用统一访问口令。' : usePassword ? '使用创建账号时设置的口令。' : '首次使用会创建存档，下次请用同一浏览器继续。'}</div>
          {loginError && <p className="entry-error" role="alert">{loginError}</p>}
        </motion.form>
      }
    </div>
    <motion.div className="entry-actions" variants={entryFootPart} custom={reduced}>
      {account ? <>
        <button type="button" className="enter-campus" data-sfx="map-open" onClick={onEnter}><span>继续旅程</span><Icon name="star"/></button>
        <button type="button" className="entry-alt" onClick={onLogout} disabled={loginBusy}>退出登录 · 以游客身份进入</button>
      </> : <>
        <button className="enter-campus" type="submit" form={formId} disabled={loginBusy}><span>{loginBusy ? '登录中…' : gmMode ? '登录 GM 测试' : '登录并进入'}</span><Icon name="star"/></button>
        <div className="entry-alternatives">
          <button type="button" className="entry-alt" data-sfx="map-open" aria-label="游客模式 · 进度仅保存在本机" title="进度仅保存在本机" onClick={() => { setPassword(''); onGuest(); }} disabled={loginBusy}>游客模式</button>
          {!internalEntry && <>
            <button type="button" className="entry-alt" disabled={loginBusy} onClick={() => showMode(mode === 'device' ? 'legacy' : 'device')}>{mode === 'device' ? '旧账号登录' : '返回普通登录'}</button>
            {!gmMode && <button type="button" className="entry-alt" data-testid="gm-login-mode" disabled={loginBusy} onClick={() => showMode('gm')}>GM 内测入口</button>}
          </>}
        </div>
      </>}
    </motion.div>
    </motion.div></div></motion.div>;
});


function Panels(p: HudProps & { reduced: boolean }) {
  const [photoPage, setPhotoPage] = useState({open:false, prepared:false});
  const togglePhoto = (open: boolean) => setPhotoPage(previous => ({open, prepared:previous.prepared || open}));
  const item = p.selected;
  if (!item && p.activePanel !== 'collection') return null;
  return <Modal title={item?.name ?? '收集图鉴'} eyebrow={item?.subtitle ?? `校园记忆 · 已点亮 ${p.collected} 处`} icon={item?.icon ?? 'chest'}
    onClose={p.onClose} onEscape={photoPage.open ? () => togglePhoto(false) : undefined} photoOpen={item ? photoPage.open : undefined}
    reduced={p.reduced} className={item ? 'landmark-modal' : 'collection-modal'}>
    {item ? <LandmarkPhotoPages item={item} open={photoPage.open} prepared={photoPage.prepared} discovered={p.discovered} checkIn={p.checkIn} onLocate={p.onLocate} onToggle={togglePhoto}
      detail={<LandmarkPanel item={item} discovered={p.discovered} reduced={p.reduced} onGmCheckIn={p.onGmCheckIn} />}
      photo={active => <PhotoCheckIn key={`${p.photo.token ?? 'guest'}:${item.id}`} {...p.photo} landmarkId={item.id} eligibility={p.checkIn} active={active} />} />
      : <CollectionPanel activityReturn={p.activityReturn} onPanel={p.onPanel} landmarks={p.landmarks} state={p.state} onSelect={p.onSelect} reduced={p.reduced} />}
  </Modal>;
}

export interface HudExtraProps extends HudProps {
  /** 打开派蒙式旅途菜单 */
  onOpenMenu: () => void;
  onEntryDismissed?: () => void;
  entryVisible?: boolean;
  context?: ReactNode;
  announcement?: { id: string | number; text: string };
}

export default function Hud(p: HudExtraProps) {
  const { reducedMotion: reduced } = useMotionPreferences();
  const chromeInert = !p.entered || Boolean(p.activePanel) || Boolean(p.selected);
  const modalOpen = p.entered && Boolean(p.selected || p.activePanel === 'collection');
  const wasModalOpen = useRef(false);
  const returnFocus = useRef<HTMLElement | null>(null);
  // 在 inert 提交到 DOM 之前保存触发者；提交后浏览器已把原焦点移到 body。
  if (modalOpen && !wasModalOpen.current) returnFocus.current = document.activeElement as HTMLElement | null;
  wasModalOpen.current = modalOpen;
  const restorePanelFocus = () => {
    const active = document.activeElement;
    if (wasModalOpen.current || !p.entered || (active && active !== document.body)) return;
    const target = returnFocus.current;
    if (target?.isConnected && !target.closest('[inert], [aria-hidden="true"]')) target.focus({ preventScroll: true });
    else {
      const badge = document.querySelector<HTMLElement>('.hud-brand-badge');
      if (badge && !badge.closest('[inert], [aria-hidden="true"]')) badge.focus({ preventScroll: true });
    }
  };
  const { onPanel, announcement, toast } = p;
  const openCollection = useCallback(() => onPanel('collection'), [onPanel]);
  const dockActions = useMemo<DockAction[]>(() => [
    { id: 'activities', label: '活动一览', icon: 'scroll', key: 'A', emphasis: true, onClick: () => onPanel('activities') },
    { id: 'collection', label: '收集图鉴', icon: 'chest', key: 'C', onClick: openCollection },
  ], [onPanel, openCollection]);
  const announceItems = useMemo(() => announcement ? [announcement] : toast ? [{ id: toast, text: toast }] : [], [announcement, toast]);
  return <>
    <HudFrame
      visible={p.entered}
      inert={chromeInert}
      compact={Boolean(p.activePanel) || Boolean(p.selected)}
      brand={<MapBrand onOpenMenu={p.onOpenMenu} onCenter={p.onCenter}/>}
      status={<MapStatus
        collected={p.collected}
        total={p.landmarks.length}
        accountName={p.account?.nickname ?? null}
        isFullscreen={p.isFullscreen}
        onOpenCollection={openCollection}
        onOpenProfile={p.onOpenMenu}
        onToggleFullscreen={p.onFullscreen}
      />}
      dock={<MapDock actions={dockActions}/>}
      progress={<MapProgress
        progress={p.progress}
        collected={p.collected}
        total={p.landmarks.length}
        saveLabel={p.account ? `UID: ${p.account.uid}` : '游客 · 本机存档'}
        onClick={p.onCenter}
      />}
      context={p.context}
      announce={<MapAnnouncement items={announceItems}/>}
    />
    <AnimatePresence custom={reduced}>
      {modalOpen && <PanelScrim reduced={reduced} onClose={p.onClose} />}
    </AnimatePresence>
    <div className="hud-modal-stage">
      <AnimatePresence mode="wait" custom={reduced} onExitComplete={restorePanelFocus}>
        {modalOpen && <Panels key={p.selected?.id ?? p.activePanel} {...p} reduced={reduced} />}
      </AnimatePresence>
    </div>
    <AnimatePresence custom={reduced} onExitComplete={p.entered ? p.onEntryDismissed : undefined}>
      {!p.entered && p.entryVisible !== false && <EntryGate account={p.account} loginBusy={p.loginBusy} loginError={p.loginError} onEnter={p.onEnter} onLogin={p.onLogin} onClearLoginError={p.onClearLoginError} onGuest={p.onGuest} onLogout={p.onLogout} reduced={reduced}/>}
    </AnimatePresence>
  </>;
}
