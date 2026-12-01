import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmdirSync, rmSync } from 'node:fs';
import { join, resolve, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { UI_CUES } from '../shared/game-settings.mjs';

const input = process.argv[2];
if (!input) throw new Error('Usage: node scripts/prepare-game-settings.mjs <original WAV folder>');
const out = normalize(fileURLToPath(new URL('../src/audio/local-sfx/', import.meta.url)));
const clips = Object.values(UI_CUES).flatMap(({maxSeconds, clips}) => clips.map(clip => ({...clip, maxSeconds})));
const sourceOf = ({source}) => resolve(input, `Genshin Impact [${source}].wav`);
for (const clip of clips) if (!existsSync(sourceOf(clip))) throw new Error(`Missing WAV: ${sourceOf(clip)}`);
const run = (program, args) => {
  const result = spawnSync(program, args, {encoding:'utf8', windowsHide:true});
  if (result.error || result.status !== 0) throw result.error ?? new Error(`${program}: ${result.stderr}`);
  return result;
};
const flags = ['-hide_banner', '-nostdin', '-y', '-i'];
mkdirSync(out, {recursive:true});
// Stage all files before replacing a working pack, on the same filesystem.
const stage = mkdtempSync(join(out, '.tmpdir-'));
try {
  for (const clip of clips) {
    const {id,maxSeconds} = clip, source = sourceOf(clip);
    const base = 'aformat=channel_layouts=mono,silenceremove=start_periods=1:start_duration=0.005:start_threshold=-55dB:start_silence=0.006';
    const measured = run('ffmpeg', [...flags, source, '-af', `${base},atrim=duration=${maxSeconds},volumedetect`, '-f', 'null', '-']);
    const peak = /max_volume:\s*(-?[\d.]+) dB/.exec(measured.stderr);
    if (!peak || Number(peak[1]) < -75) throw new Error(`Silent or invalid clip: ${id}`);
    const gain = Math.min(18, -6 - Number(peak[1]));
    const target = join(stage, `${id}.opus`);
    run('ffmpeg', [...flags, source, '-map', '0:a:0', '-map_metadata', '-1', '-loglevel', 'error', '-af', `${base},atrim=duration=${maxSeconds},volume=${gain}dB,afade=t=out:st=${maxSeconds - .048}:d=0.048`, '-ar', '48000', '-ac', '1', '-c:a', 'libopus', '-b:a', '48k', '-vbr', 'on', '-application', 'audio', target]);
    const {streams: [audio], format} = JSON.parse(run('ffprobe', ['-v','error','-show_streams','-show_format','-of','json',target]).stdout);
    if (audio?.codec_name !== 'opus' || audio.channels !== 1 || Number(format.duration) <= .01 || Number(format.duration) > maxSeconds + .03) throw new Error(`Invalid Opus output: ${id}`);
    console.log(`${id} ${format.duration}s ${format.size} B`);
  }
  for (const {id} of clips) renameSync(join(stage, `${id}.opus`), join(out, `${id}.opus`));
} finally {
  for (const {id} of clips) rmSync(join(stage, `${id}.opus`), {force:true});
  // Remove the exact empty staging folder created above.

  rmdirSync(stage);
}
