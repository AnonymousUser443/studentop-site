import { UI_CUES, UI_CUE_KEYS, type UiSoundChoices } from '../../shared/game-settings.mjs';
import { soundOptions } from '../audio/soundEffects';
import { emitUiSound } from '../audio/useUiSound';
import SettingSelect from './ui/SettingSelect';
import SettingRow from './ui/SettingRow';

export default function SoundChoices({choices, audible, onChange}: {
  choices: UiSoundChoices; audible: boolean; onChange: (choices: UiSoundChoices) => void;
}) {
  const groups = UI_CUE_KEYS.map(kind => ({kind, clips: soundOptions(kind)})).filter(group => group.clips.length);
  if (!groups.length) return null;
  return <details className="settings-sfx-choices">
    <summary>自定义操作音效</summary>
    <p className="settings-note">每类可固定一种音色，也可在几种音效间轮换。</p>
    {!audible && <p className="settings-note">开启界面音效并调高音量即可试听。</p>}
    <div className="settings-rows">{groups.map(({kind, clips}) => {
      const label = UI_CUES[kind].label;
      const current = clips.find(clip => clip.id === choices[kind])?.id ?? 'rotate';
      return <SettingRow key={kind} label={label} control={<div className="settings-sfx-controls">
        <SettingSelect value={current} options={[{value:'rotate', label:'自动轮换'}, ...clips.map(clip => ({value:clip.id, label:clip.title}))]}
          onChange={value => { const next = {...choices}; if (value === 'rotate') delete next[kind]; else next[kind] = value; onChange(next); }} ariaLabel={`${label}音色`} />
        <button type="button" className="settings-inline-button" data-sfx="silent" disabled={!audible} aria-label={`试听${label}`} onClick={() => emitUiSound(kind, {clip: current === 'rotate' ? undefined : current, preview:true})}>试听</button>
      </div>} />;
    })}</div>
  </details>;
}
