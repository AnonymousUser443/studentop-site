import { useEffect, useRef, useState, type PointerEvent } from 'react';
import * as Slider from '@radix-ui/react-slider';

import { emitUiSound } from '../../audio/useUiSound';
import { clientPointInPageRect, isPageRotated } from '../../ui/pageViewport';

export interface SettingSliderProps {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  ariaLabel: string;
  /** 数值展示格式，默认按步进保留一位或两位小数 */
  formatValue?: (value: number) => string;
  note?: string;
  disabled?: boolean;
  /** Preview the thumb while dragging; apply expensive effects on release. */
  applyOnRelease?: boolean;
}

/** 菱形游标滑条：轨道细金，右侧固定宽度数值 */
export default function SettingSlider({
  value,
  min,
  max,
  step,
  onChange,
  ariaLabel,
  formatValue,
  note,
  disabled = false,
  applyOnRelease = false,
}: SettingSliderProps) {
  const [preview, setPreview] = useState<number | null>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ pointerId: number; start: number; last: number } | null>(null);
  useEffect(() => { setPreview(null); }, [value]);
  const shown = applyOnRelease ? preview ?? value : value;
  const display = formatValue ? formatValue(shown) : shown.toFixed(step < 0.1 ? 2 : 1);

  function changeValue(next: number) {
    if (applyOnRelease) setPreview(next);
    else onChange(next);
  }

  function commitValue(next: number) {
    emitUiSound('adjust');
    if (!applyOnRelease) return;
    setPreview(null);
    if (next !== value) onChange(next);
  }

  function updateRotatedDrag(event: PointerEvent<HTMLSpanElement>, active: NonNullable<typeof drag.current>) {
    const rect = event.currentTarget.getBoundingClientRect();
    // The horizontal track's logical width is the rotated client rect's height.
    if (!rect.height) return;
    const { x } = clientPointInPageRect(event, rect, true);
    const ratio = x / rect.height;
    const raw = min + (max - min) * (event.currentTarget.dir === 'rtl' ? 1 - ratio : ratio);
    const [coefficient, exponent = '0'] = step.toString().split('e');
    const decimals = Math.max(0, (coefficient.split('.')[1]?.length ?? 0) - Number(exponent));
    const snapped = Number((min + Math.round((raw - min) / step) * step).toFixed(decimals));
    const next = Math.min(max, Math.max(min, snapped));
    if (next !== active.last) { active.last = next; changeValue(next); }
  }

  return (
    <div className="settings-slider-control">
      <Slider.Root
        className="settings-slider-root"
        value={[shown]}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        aria-label={ariaLabel}
        onValueChange={next => { if (next[0] !== undefined) changeValue(next[0]); }}
        onValueCommit={next => { if (next[0] !== undefined) commitValue(next[0]); }}
        onPointerDown={event => {
          if (!isPageRotated()) return;
          // Radix skips its own physical-clientX handler when default is prevented.
          event.preventDefault();
          if (disabled || !event.isPrimary || event.button !== 0 || drag.current) return;
          const active = { pointerId: event.pointerId, start: shown, last: shown };
          drag.current = active;
          event.currentTarget.setPointerCapture(event.pointerId);
          thumb.current?.focus({ preventScroll: true });
          if (!thumb.current?.contains(event.target as Node)) updateRotatedDrag(event, active);
        }}
        onPointerMove={event => {
          const active = drag.current;
          const rotated = isPageRotated();
          if (rotated || active) event.preventDefault();
          if (rotated && !disabled && active?.pointerId === event.pointerId) updateRotatedDrag(event, active);
        }}
        onPointerUp={event => {
          const active = drag.current;
          if (active?.pointerId !== event.pointerId) return;
          event.preventDefault();
          drag.current = null;
          // The browser releases pointer capture automatically after pointerup.
          if (!disabled && isPageRotated() && active.last !== active.start) commitValue(active.last);
          else if (applyOnRelease) setPreview(null);
        }}
        onPointerCancel={event => {
          if (drag.current && drag.current.pointerId !== event.pointerId) return;
          drag.current = null;
          if (applyOnRelease) setPreview(null);
        }}
        onLostPointerCapture={event => {
          if (drag.current?.pointerId !== event.pointerId) return;
          drag.current = null;
          if (applyOnRelease) setPreview(null);
        }}
      >
        <Slider.Track className="settings-slider-track">
          <Slider.Range className="settings-slider-range" />
        </Slider.Track>
        <Slider.Thumb ref={thumb} className="settings-slider-thumb" aria-label={ariaLabel} aria-valuetext={display} />
      </Slider.Root>
      <output className="settings-slider-value">{display}</output>
      {note && <span className="settings-dev-note">{note}</span>}
    </div>
  );
}
