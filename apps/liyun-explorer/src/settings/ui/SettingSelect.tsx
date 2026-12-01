import * as Select from '@radix-ui/react-select';
import { useLayoutEffect, useRef, useState } from 'react';
import { emitUiSound } from '../../audio/useUiSound';
import { clientRectInPageRect, isPageRotated, readPageViewport } from '../../ui/pageViewport';
import './setting-select-rotation.css';

export interface SettingSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SettingSelectProps {
  value: string;
  options: SettingSelectOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  disabled?: boolean;
  /** Visible status or effective-value note. */
  note?: string;
}

/** 自绘皮肤下拉：透明触发器 + 玉底金边弹层 */
export default function SettingSelect({ value, options, onChange, ariaLabel, disabled = false, note }: SettingSelectProps) {
  const committed = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ id: number; lastX: number; scrolling: boolean } | null>(null);
  const suppressTap = useRef(false);
  const [content, setContent] = useState<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const anchor = trigger.current;
    const positioner = content?.parentElement;
    const list = viewport.current;
    if (!anchor || !content || !list || !positioner?.hasAttribute('data-radix-popper-content-wrapper')) return;
    const menu = content;
    const body = document.body;

    const placeInPage = () => {
      if (!isPageRotated()) return;
      const { width, height } = readPageViewport();
      const bounds = clientRectInPageRect(anchor.getBoundingClientRect(), body.getBoundingClientRect(), true);
      const css = getComputedStyle(body);
      const gutter = (edge: string) => Math.max(12, parseFloat(css.getPropertyValue(`--page-safe-${edge}`)) || 0);
      const leftEdge = gutter('left');
      const rightEdge = width - gutter('right');
      const topEdge = gutter('top');
      const bottomEdge = height - gutter('bottom');
      const maxWidth = Math.max(0, rightEdge - leftEdge);
      const minWidth = Math.min(maxWidth, Math.max(180, bounds.right - bounds.left));
      const belowTop = Math.max(topEdge, bounds.bottom + 6);
      const aboveBottom = Math.min(bottomEdge, bounds.top - 6);
      const below = Math.max(0, bottomEdge - belowTop);
      const above = Math.max(0, aboveBottom - topEdge);
      const style = positioner.style;
      style.setProperty('--settings-menu-min-width', `${minWidth}px`);
      style.setProperty('--settings-menu-max-width', `${maxWidth}px`);
      const naturalHeight = list.scrollHeight + menu.offsetHeight - list.offsetHeight;
      const opensAbove = below < naturalHeight && above > below;
      style.setProperty('--settings-menu-max-height', `${opensAbove ? above : below}px`);
      style.setProperty('--settings-menu-top', opensAbove ? 'auto' : `${belowTop}px`);
      style.setProperty('--settings-menu-bottom', opensAbove ? `${height - aboveBottom}px` : 'auto');
      // Measure after applying the logical width limits, then align the end edge.
      const menuWidth = positioner.offsetWidth;
      const left = Math.max(leftEdge, Math.min(bounds.right, rightEdge) - menuWidth);
      style.setProperty('--settings-menu-left', `${left}px`);
    };

    const scrollInPage = (event: WheelEvent) => {
      if (!isPageRotated() || event.ctrlKey || list.scrollHeight <= list.clientHeight) return;
      // Keep a conventional mouse wheel useful, and map a physical trackpad swipe to logical Y.
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? -event.deltaX : event.deltaY;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? list.clientHeight : 1;
      event.preventDefault();
      list.scrollTop += delta * unit;
    };

    const followAnchorScroll = (event: Event) => {
      if (event.target instanceof Node && menu.contains(event.target)) return;
      placeInPage();
    };

    // Radix still owns menu semantics, keyboard control, focus and dismissal.
    placeInPage();
    const observer = new ResizeObserver(placeInPage);
    observer.observe(body);
    observer.observe(anchor);
    observer.observe(content);
    list.addEventListener('wheel', scrollInPage, { passive: false });
    window.addEventListener('resize', placeInPage);
    window.addEventListener('scroll', followAnchorScroll, true);
    return () => {
      observer.disconnect();
      list.removeEventListener('wheel', scrollInPage);
      window.removeEventListener('resize', placeInPage);
      window.removeEventListener('scroll', followAnchorScroll, true);
    };
  }, [content, options]);

  const selected = options.find(option => option.value === value);
  return (
    <div className="settings-select-control">
      <Select.Root value={value} onValueChange={next => { committed.current = true; emitUiSound('toggle'); onChange(next); }}
        onOpenChange={open => {
          if (open) { committed.current = false; emitUiSound('open'); }
          else if (!committed.current) emitUiSound('cancel');
        }} disabled={disabled}>
        <Select.Trigger ref={trigger} data-sfx="silent" className="settings-select-trigger" aria-label={ariaLabel}>
          <span className="settings-select-value">{selected?.label ?? value}</span>
          <Select.Icon asChild>
            <span className="settings-select-caret" aria-hidden="true">▾</span>
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content ref={setContent} className="settings-select-content" position="popper" sideOffset={6} align="end" collisionPadding={12} onEscapeKeyDown={event => event.stopPropagation()}>
            <Select.ScrollUpButton className="settings-select-scroll" aria-label="向上滚动选项">▴</Select.ScrollUpButton>
            <Select.Viewport
              ref={viewport}
              className="settings-select-viewport"
              onPointerDown={event => {
                suppressTap.current = false;
                const list = event.currentTarget;
                if (isPageRotated() && event.pointerType === 'touch' && event.isPrimary && list.scrollHeight > list.clientHeight) {
                  swipe.current = { id: event.pointerId, lastX: event.clientX, scrolling: false };
                }
              }}
              onPointerMove={event => {
                const active = swipe.current;
                if (active?.id !== event.pointerId || !isPageRotated()) return;
                // Radix's scroll lock evaluates physical axes, so pan the logical list directly.
                const delta = event.clientX - active.lastX;
                if (!active.scrolling) {
                  if (Math.abs(delta) < 6) return;
                  active.scrolling = true;
                  suppressTap.current = true;
                  event.currentTarget.setPointerCapture(event.pointerId);
                }
                active.lastX = event.clientX;
                event.currentTarget.scrollTop += delta;
              }}
              onPointerUp={event => { if (swipe.current?.id === event.pointerId) swipe.current = null; }}
              onPointerCancel={event => { if (swipe.current?.id === event.pointerId) swipe.current = null; }}
              onLostPointerCapture={event => {
                if (event.target === event.currentTarget && swipe.current?.id === event.pointerId) swipe.current = null;
              }}
              onClickCapture={event => {
                if (suppressTap.current && event.detail > 0) {
                  suppressTap.current = false;
                  event.preventDefault();
                  event.stopPropagation();
                }
              }}
            >
              {options.map(option => (
                <Select.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  className="settings-select-item" data-sfx="silent"
                >
                  <Select.ItemText>{option.label}</Select.ItemText>
                  <Select.ItemIndicator className="settings-select-check">
                    <span aria-hidden="true">✓</span>
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Viewport>
            <Select.ScrollDownButton className="settings-select-scroll" aria-label="向下滚动选项">▾</Select.ScrollDownButton>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
      {note && <span className="settings-dev-note">{note}</span>}
    </div>
  );
}
