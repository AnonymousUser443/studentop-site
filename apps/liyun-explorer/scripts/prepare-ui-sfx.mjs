import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmdirSync, rmSync } from 'node:fs';
import { join, resolve, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { recordings } from '../shared/fixed-sounds.mjs';

const input = process.argv[2];
if (!input) throw new Error('Usage: node scripts/prepare-ui-sfx.mjs <extracted 音效.zip folder>');
const out = normalize(fileURLToPath(new URL('../src/audio/local-sfx/', import.meta.url)));
const clips = Object.entries(recordings).map(([id, [source, maxSeconds]]) => ({id, source, maxSeconds}));
const sourceOf = ({source}) => resolve(input, source);
for (const clip of clips) if (!existsSync(sourceOf(clip))) throw new Error('Missing WAV: ' + sourceOf(clip));

const sampleRate = 48000;
const activeTarget = -19;
const peakCeiling = -2;
const toDb = amplitude => 20 * Math.log10(amplitude);
const toAmplitude = db => 10 ** (db / 20);

function run(program, args, binary = false) {
  const result = spawnSync(program, args, {encoding:binary ? 'buffer' : 'utf8', windowsHide:true});
  if (result.error || result.status !== 0) throw result.error ?? new Error(program + ': ' + result.stderr);
  return result.stdout;
}

function readPcm(path, filter = 'anull') {
  return run('ffmpeg', ['-hide_banner','-nostdin','-loglevel','error','-i',path,
    '-af',filter,'-ar',String(sampleRate),'-ac','1','-f','f32le','-'], true);
}

// A short-window active RMS works for both 50 ms clicks and longer UI cues.
function measure(pcm) {
  const count = pcm.length / 4;
  const window = Math.min(1536, count), hop = 768;
  const power = new Float64Array(count + 1);
  let peak = 0;
  for (let i = 0; i < count; i++) {
    const sample = pcm.readFloatLE(i * 4);
    peak = Math.max(peak, Math.abs(sample));
    power[i + 1] = power[i] + sample * sample;
  }
  const levels = [];
  for (let start = 0; start + window <= count; start += hop) {
    levels.push((power[start + window] - power[start]) / window);
  }
  levels.sort((a,b) => b - a);
  const active = levels.slice(0, Math.max(1, Math.ceil(levels.length * .27)));
  return { rms: toDb(Math.sqrt(active.reduce((sum,v) => sum+v, 0) / active.length)), peak: toDb(peak) };
}

mkdirSync(out, {recursive:true});
const stage = mkdtempSync(join(out, '.tmpdir-'));
try {
  for (const clip of clips) {
    const {id,maxSeconds} = clip;
    const filter = 'aformat=channel_layouts=mono,silenceremove=start_periods=1:start_duration=0.005:start_threshold=-55dB:start_silence=0.006,atrim=duration='
      + maxSeconds + ',afade=t=out:st=' + (maxSeconds - .042) + ':d=0.042';
    const source = readPcm(sourceOf(clip), filter);
    const start = measure(source);
    if (!Number.isFinite(start.rms) || start.rms < -75) throw new Error('Silent or invalid clip: ' + id);
    let gain = activeTarget - start.rms;
    const target = join(stage,id + '.opus');
    const limiter = 'alimiter=limit=' + toAmplitude(peakCeiling) + ':attack=1:release=25:level=0:latency=1';
    let decoded;
    for (let pass=0; pass<3; pass++) {
      const result = spawnSync('ffmpeg',['-hide_banner','-nostdin','-y','-loglevel','error',
        '-f','f32le','-ar',String(sampleRate),'-ac','1','-i','-','-map_metadata','-1',
        '-af','volume=' + gain + 'dB,' + limiter,
        '-c:a','libopus','-b:a','64k','-vbr','on','-application','audio',target],
      {input:source,encoding:'utf8',windowsHide:true});
      if (result.error || result.status !== 0) throw result.error ?? new Error(result.stderr);
      decoded = measure(readPcm(target));
      if (Math.abs(decoded.rms - activeTarget) < .5) break;
      gain += activeTarget - decoded.rms;
    }
    const { streams: [audio], format } = JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',target]));
    if (audio?.codec_name !== 'opus' || audio.channels !== 1 || Number(audio.sample_rate) !== sampleRate
      || Number(format.duration) <= .01 || Number(format.duration) > maxSeconds + .03
      || !decoded || Math.abs(decoded.rms - activeTarget) > .85 || decoded.peak > -1) throw new Error('Invalid normalized clip: ' + id);
    console.log(id + ': ' + decoded.rms.toFixed(1) + ' dBFS active RMS, ' + decoded.peak.toFixed(1) + ' dBFS peak, ' + format.size + ' B');
  }
  for (const {id} of clips) copyFileSync(join(stage,id+'.opus'),join(out,id+'.opus'));
} finally {
  for (const {id} of clips) rmSync(join(stage,id+'.opus'), {force:true});
  rmdirSync(stage);
}
