import * as Select from '@radix-ui/react-select';
import { useRef } from 'react';
import { emitUiSound } from '../../audio/useUiSound';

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
  const selected = options.find(option => option.value === value);
  return (
    <div className="settings-select-control">
      <Select.Root value={value} onValueChange={next => { committed.current = true; emitUiSound('toggle'); onChange(next); }}
        onOpenChange={open => {
          if (open) { committed.current = false; emitUiSound('open'); }
          else if (!committed.current) emitUiSound('cancel');
        }} disabled={disabled}>
        <Select.Trigger data-sfx="silent" className="settings-select-trigger" aria-label={ariaLabel}>
          <span className="settings-select-value">{selected?.label ?? value}</span>
          <Select.Icon asChild>
            <span className="settings-select-caret" aria-hidden="true">▾</span>
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content className="settings-select-content" position="popper" sideOffset={6} align="end" collisionPadding={12} onEscapeKeyDown={event => event.stopPropagation()}>
            <Select.ScrollUpButton className="settings-select-scroll" aria-label="向上滚动选项">▴</Select.ScrollUpButton>
            <Select.Viewport className="settings-select-viewport">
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
