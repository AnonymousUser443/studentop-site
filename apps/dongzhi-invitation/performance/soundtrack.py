"""Prepare optional local rehearsal tracks outside the site. python soundtrack.py <library> <output>"""
from pathlib import Path
import subprocess, sys, json, base64
import numpy as np
import soundfile as sf
from scipy.ndimage import gaussian_filter1d, maximum_filter1d, uniform_filter1d
from scipy.signal import find_peaks

library,folder = map(Path, sys.argv[1:3])
folder.mkdir(parents=True,exist_ok=True)
paths = [p for p in library.rglob('*') if p.suffix.lower() in ('.flac','.mp3')]
# Start scene, key, title fragment, measured integrated LUFS, offset past long intros
selections=[
 (1,'daybreak','璃月的日出',-19.6,0),(3,'view','景明',-16.1,14),
 (7,'snow','夜凉',-14.8,23),(11,'pine','风入松',-13.9,0),
 (14.5,'court','满庭芳',-19.7,0),(15,'clear','璃月的晴空',-19.7,0),
 (17,'rest','晚安，璃月',-21,0),(18,'brush','一画千年（伴奏）',-16.6,0),
 (22,'peach','桃夭',-13.7,6),(26,'port','Liyue 璃月',-12.8,0),
 (33,'lights','千灯展卷 伴奏',-12.9,0)]
def run(*args):
 return subprocess.check_output(['ffmpeg','-loglevel','error','-y',*args])
def analyse(path):
 # 25 frames/s, 80 ms Hann windows, centered on the media playback clock.
 raw=np.frombuffer(run('-i',str(path),'-ac','1','-ar','12000','-f','f32le','-'),np.float32)
 frames=np.lib.stride_tricks.sliding_window_view(np.pad(raw,480),960)[::480]
 mag=np.abs(np.fft.rfft(frames*np.hanning(960)))[:,2:440]
 def norm(x,low,high):
  l,h=np.percentile(x,[low,high])
  return np.clip((x-l)/max(.00001,h-l),0,1)
 def band(start,end,width):
  v=10*np.log10(1e-7+(mag[:,start:end]**2).mean(axis=1))
  return norm(gaussian_filter1d(v,width),8,98)*np.clip((v+53)/27,0,1)
 low=band(0,12,1.6)
 phrase=band(10,170,6)
 air=band(170,438,1.25)
 # A sharp attack triggers a discrete sparkle, with a refractory interval.
 flux=np.clip(np.diff(np.sqrt(mag),axis=0,prepend=mag[:1]**.5),0,None).mean(axis=1)
 novelty=norm(flux-.86*uniform_filter1d(flux,29),58,99.6)
 onset=np.zeros_like(novelty)
 peaks=find_peaks(novelty,distance=8,height=.41,prominence=.28)[0]
 onset[peaks]=novelty[peaks]
 data=np.column_stack([low,phrase,air,onset])
 return base64.b64encode(np.round(255*data).astype('uint8').tobytes()).decode()
result={'letter':dict(name='一阳来复 · 序',map=analyse(Path('../assets/letter.mp3')))}
for start,key,title,lufs,offset in selections:
 path=next(p for p in paths if title in p.stem)
 dest=folder/(key+'.mp3')
 # Static gain preserves the dynamics and the stereo image.
 samples,rate=sf.read(path,dtype='float32',always_2d=True)
 assert len(samples)==sf.info(path).frames
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac',str(samples.shape[1]),'-i','-','-vn','-map_metadata','-1','-af',f'volume={-20.5-lufs}dB,afade=t=in:d=0.35','-ar','44100','-ac','2','-b:a','144k',str(dest)],input=samples[offset*rate:].tobytes(),check=True)
 result[key]=dict(start=start,name=title,map=analyse(dest))
 print(key,title,len(result[key]['map']),flush=True)
(folder/'marks.json').write_text(json.dumps(result,ensure_ascii=False),encoding='utf8')