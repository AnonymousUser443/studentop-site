import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { canStep, cueCount, slides } from './deck';

export type Panel = 'slides' | 'help';

type Keys = {
  step: (offset: -1 | 1) => void;
  goTo: (index: number) => void;
  toggleBlackout: () => void;
  showPanel: (panel: Panel) => void;
  suspended?: boolean;
  exitBlackout?: () => void;
  toggleFullscreen?: () => void;
  toggleControls?: () => void;
  openPresenter?: () => void;
  toggleVideo?: () => void;
};

export function useDeckKeys(keys: Keys) {
  useEffect(() => {
    function onKeydown(event: KeyboardEvent) {
      if (keys.suspended || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target;
      if (target instanceof Element && target.closest('input, textarea, select, [contenteditable]')) return;
      if (event.key === ' ' && target instanceof Element && target.closest('button, a, video')) return;

      const key = event.key.toLowerCase();
      let action: (() => void) | undefined;
      switch (key) {
        case 'arrowleft':
        case 'pageup': action = () => keys.step(-1); break;
        case 'arrowright':
        case 'pagedown': action = () => keys.step(1); break;
        case ' ': action = () => keys.step(event.shiftKey ? -1 : 1); break;
        case 'home': action = () => keys.goTo(0); break;
        case 'end': action = () => keys.goTo(slides.length - 1); break;
        case 'b':
        case '.': action = keys.toggleBlackout; break;
        case 'f': action = keys.toggleFullscreen; break;
        case 'h': action = keys.toggleControls; break;
        case 'p': action = keys.openPresenter; break;
        case 'v': action = keys.toggleVideo; break;
        case 'g': action = () => keys.showPanel('slides'); break;
        case '?': action = () => keys.showPanel('help'); break;
        case 'escape': action = keys.exitBlackout; break;
      }

      if (!action) return;
      event.preventDefault();
      if (!event.repeat || ['arrowleft', 'arrowright', 'pageup', 'pagedown'].includes(key)) action();
    }

    window.addEventListener('keydown', onKeydown);
    return () => window.removeEventListener('keydown', onKeydown);
  }, [keys]);
}

export function Pager({ index, cue = 0, step, chooseSlide, disabled = false }: {
  index: number;
  cue?: number;
  step: Keys['step'];
  chooseSlide: () => void;
  disabled?: boolean;
}) {
  const previous = cue > 0 ? '上一步' : '上一页';
  const next = cue + 1 < cueCount(index) ? '下一步' : '下一页';

  return (
    <>
      <button type="button" title={`${previous} (← / Page Up)`} aria-label={previous} disabled={disabled || !canStep({ index, cue }, -1)} onClick={() => step(-1)}>←</button>
      <button className="slide-counter" type="button" title="选页 (G)" aria-label={`选页，当前第 ${index + 1} 页，共 ${slides.length} 页`} onClick={chooseSlide}>
        {index + 1} / {slides.length}
      </button>
      <button type="button" title={`${next} (→ / Page Down)`} aria-label={next} disabled={disabled || !canStep({ index, cue }, 1)} onClick={() => step(1)}>→</button>
    </>
  );
}

const shortcuts = [
  ['上一页 / 下一页', '← / →，Page Up / Page Down'],
  ['前进 / 后退', '空格 / Shift + 空格'],
  ['首页 / 末页', 'Home / End'],
  ['选页或输入页码', 'G'],
  ['黑屏 / 恢复', 'B 或 .'],
  ['全屏 / 退出', 'F（放映窗口）'],
  ['显示 / 隐藏控制条', 'H（放映窗口）'],
  ['打开演讲者视图', 'P（放映窗口）'],
  ['播放 / 暂停终章实录', 'V（终章页）'],
];

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    element.querySelector<HTMLElement>('[data-dialog-focus]')?.focus();
    return () => element.close();
  }, []);

  return (
    <dialog className="control-dialog" ref={dialog} aria-labelledby="control-dialog-title" onCancel={(event) => {
      event.preventDefault();
      onClose();
    }}>
      <div className="dialog-heading">
        <h2 id="control-dialog-title">{title}</h2>
        <button type="button" className="control-button" onClick={onClose} aria-label="关闭">×</button>
      </div>
      {children}
    </dialog>
  );
}

function SlidePicker({ index, goTo, disabled }: { index: number; goTo: Keys['goTo']; disabled: boolean }) {
  const [page, setPage] = useState('');

  function jump(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = Number(page) - 1;
    if (Number.isInteger(target) && target >= 0 && target < slides.length) goTo(target);
  }

  return (
    <>
      <form className="jump-form" onSubmit={jump}>
        <label htmlFor="jump-page">跳到第</label>
        <input data-dialog-focus id="jump-page" type="number" inputMode="numeric" min={1} max={slides.length}
          required value={page} onChange={(event) => setPage(event.target.value)} disabled={disabled} />
        <span>页</span>
        <button className="control-button" type="submit" disabled={disabled}>跳转</button>
      </form>
      <ol className="slide-list">
        {slides.map((slide, position) => (
          <li key={slide.id}>
            <button type="button" aria-current={index === position ? 'page' : undefined} onClick={() => goTo(position)} disabled={disabled}>
              <span className="slide-list-number">{position + 1}</span>
              <span>{slide.title}</span>
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}

export function ControlDialog({ panel, index, goTo, onClose, disabled = false }: {
  panel: Panel;
  index: number;
  goTo: Keys['goTo'];
  onClose: () => void;
  disabled?: boolean;
}) {
  return panel === 'slides' ? (
    <Dialog title="选页" onClose={onClose}>
      <SlidePicker index={index} disabled={disabled} goTo={(target) => { goTo(target); onClose(); }} />
    </Dialog>
  ) : (
    <Dialog title="放映快捷键" onClose={onClose}>
      <dl className="shortcut-list">
        {shortcuts.map(([label, key]) => <div key={label}><dt>{label}</dt><dd><kbd>{key}</kbd></dd></div>)}
      </dl>
      <p className="shortcut-note">沙盘页用翻页键逐步演示。触屏可在幻灯片上左右滑动。放映窗口全屏时，轻点画面可呼出控制条。</p>
    </Dialog>
  );
}
