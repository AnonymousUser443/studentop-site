"""Render 冬窗寄信. python score.py <build directory> [SoundFont directory].
Requires FluidSynth, ffmpeg, mido, numpy, scipy, soundfile. No sample libraries are distributed.
"""
from pathlib import Path
import sys, random, subprocess
import mido as mid
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

work = Path(sys.argv[1]).resolve()
work.mkdir(parents=True, exist_ok=True)
lib = Path(sys.argv[2]) if len(sys.argv)>2 else Path(r'D:\Program Files\FluidSynth')
rng = random.Random(1219)
sr,beat = 44100,.75
inst = {} # Two sound banks, separate stereo stems.
banks = ['DSK Asian DreamZ.SF2','MuseScore_General.sf2']
for b, specs in enumerate([
    [('qin',3,47),('ruan',2,83),('di',5,61),('pipa',0,75),('hu',4,58)],
    [('str',48,47),('bow',49,85),('harp',46,70),('bell',10,58),('bass',42,64),('cel',8,72),('drum',116,64),('pizz',45,81)]
]):
    for ch,(name,program,pan) in enumerate(specs):
        inst[name]=(b,ch,program,pan,[])
def event(name,t,kind,**kw):
    b,ch,p,pan,events=inst[name]
    events.append((max(0,round(t*960)),mid.Message(kind,channel=ch,**kw)))
def n(part,t,note,length,vel,bend=0):
    if bend:
        for at,scale in [(0,1),(.047,.48),(.102,0)]:
            event(part,t+at,'pitchwheel',pitch=int(bend*scale))
    event(part,t,'note_on',note=note,velocity=vel)
    event(part,t+length,'note_off',note=note,velocity=0)
def run(part,t,pitches,interval,dur,vel):
    for j,p in enumerate(pitches):
        n(part,t+interval*j+rng.uniform(-.009,.009),p,dur,vel+rng.randint(-4,4))
def swell(part,t,dur,notes,v):
    for at,val in [(0,42),(.23,85),(.62,110),(.83,88),(.97,45)]:
        event(part,t+dur*at,'control_change',control=11,value=val)
    for i,p in enumerate(notes):
        n(part,t+i*.015,p,dur-.08,v-i*3)
# 12 beats. Glints in the dark, paper aperture, brow mark, crescent and calligraphy.
n('bell',0,86,1.6,66)
n('qin',.04,74,1.1,81)
run('harp',.87,[50,57,62,66,69,74,78,81],.086,.87,58)
for t,k in [(1.5,83),(5.22,57),(8.96,88)]:
    n('drum',t,38,1.3,k);n('bass',t,38,1.52,k-10)
    n('bell',t+.01,81 if t<2 else 86,1.45,67)
swell('str',1.24,3.79,[50,57,66,69],62)
swell('bow',1.35,6.2,[57,62,69],55)
run('qin',1.5,[50,57,62,66,69,76,74],.246,1.24,86)
for at,p,d in [(2.94,69,.61),(3.54,71,.42),(4,74,1.05),(5.19,81,1.78),(7.06,78,.54)]:
    n('di',at,p,d,71,-1260)
run('ruan',4.51,[62,66,69,74],.18,.85,69)
swell('str',5.1,3.41,[43,55,62,71],65)
run('qin',5.21,[71,76,78,81],.33,1.22,81)
run('harp',7.62,[45,52,57,62,64,69,71,74,76,81,83,86],.117,1.11,61)
swell('bow',7.56,4.44,[45,57,64,69],63)
swell('str',8.91,3.09,[50,57,66,74],67)
run('qin',8.96,[50,57,62,66,69],.063,1.6,89)
for i,p in enumerate([74,76,81,86]):
    n('cel',9.9+i*.254,p,1.24,73+i*3)
    n('bell',9.9+i*.254,p,1.13,50+i*3)
n('ruan',11.5,57,.45,64)
# 16 four-beat bars. A pentatonic flute phrase, answered on bowed strings,
# a higher variation, then an open, quiet plucked cadence.
chords=[
 (38,45,50,54,57,64),(35,42,47,50,54,59),(31,38,43,47,50,57),(33,40,45,50,52,57),
 (35,42,47,50,54,62),(30,37,42,45,50,57),(31,38,43,47,50,59),(33,40,45,50,52,57),
 (38,45,50,54,57,62),(33,40,45,49,52,59),(35,42,47,50,54,62),(30,37,42,45,50,57),
 (31,38,43,47,50,57),(33,40,45,50,52,57),(38,45,50,54,57,64),(38,45,50,54,57,62)]
for j,c in enumerate(chords):
    t=12+4*j
    if j<15:
        n('bass',t,c[0],3.31,47 if j<8 else 53)
        swell('str',t,3.99,[c[2],c[3],c[4]],48 if j<8 else 54)
    if 7<=j<=13:swell('bow',t,3.99,[c[3]+12,c[4]+12],46)
    for i,k in enumerate([0,1,2,4,3,2,4,5] if j%2==0 else [0,2,4,5,4,2,3,1]):
        if j==15 and i>2:break
        n('harp',t+.5*i+rng.uniform(-.016,.016),c[k]+12,1.36 if i<4 else .86,[65,48,58,45,56,44,53,44][i])
    if j<14:
        if j%4 in (0,2):
            run('qin',t,[c[2],c[4],c[5]+12],.078,1.44,60+j%4*2)
        else:
            n('qin',t+.5,c[4]+12,.85,53)
            n('qin',t+2.86,c[5]+12,.91,61)
        n('ruan',t+1.51,c[4]+12,.45,59)
        n('ruan',t+2.05,c[3]+12,.88,65)
        if j%4 in (1,3):n('pipa',t+3.47,c[4]+12,.42,55)
    if 4<=j<14:
        n('pizz',t+.98,c[1]+12,.61,52)
        n('pizz',t+2.98,c[2]+12,.44,48)
    if j in (0,4,8,12,14):
        n('cel',t+.04,c[2]+24,1.7,59)
        n('bell',t+.06,c[2]+24,1.82,43)
    if j in (4,8,12):n('drum',t,43,.89,53)
def phrase(part,start,seq,v):
    for i,(at,p,d) in enumerate(seq):
        n(part,12+start*4+at,p,d,v+rng.randint(-4,4),-1240 if d>=1 else -450)
phrase('di',0,[(.12,69,.73),(1,71,.44),(1.5,74,1.27),(3,76,.46),(3.5,78,1.86),(5.5,76,.4),(6,74,1.32),(7.55,69,.31),(8,71,1.32),(9.5,74,.46),(10,76,.72),(11,74,.45),(11.5,71,.42),(12,69,2.48)],74)
phrase('hu',4,[(0,62,1.34),(1.5,64,.38),(2,66,1.46),(3.51,69,.37),(4,71,1.4),(5.5,69,.39),(6,66,1.62),(8,62,.84),(9,64,.42),(9.5,66,.43),(10,69,1.28),(11.5,71,.39),(12,69,2.03)],57)
run('qin',26.4,[64,66,69,71,74],.28,.74,77)
run('qin',42.31,[57,62,64,69,71,74,76,81],.209,.94,79)
phrase('di',8,[(0,81,1.29),(1.5,78,.35),(2,76,.44),(2.5,74,1.18),(4,76,1.39),(5.5,74,.41),(6,69,1.44),(7.76,69,.18),(8,71,.86),(9,74,.36),(9.5,76,.44),(10,78,1.72),(12,76,.73),(13,74,1.81)],74)
phrase('hu',12,[(0,71,1.37),(1.5,69,.33),(2,66,.73),(3,62,.85),(4,64,1.75),(6,69,1.52),(8,62,2.7)],56)
run('qin',68,[50,57,62,66,69,74],.19,1.83,74)
n('cel',70,81,1.8,57)
run('ruan',74,[62,64,69],.49,.81,60)

# Each channel is written to a named track so the phrasing remains editable.
stems=[]
for b,bank in enumerate(banks):
    song=mid.MidiFile(ticks_per_beat=960)
    meta=mid.MidiTrack([mid.MetaMessage('set_tempo',tempo=int(beat*1e6))])
    song.tracks.append(meta)
    for name,(bank_id,ch,program,pan,events) in inst.items():
        if b!=bank_id:continue
        tr=mid.MidiTrack([mid.MetaMessage('track_name',name=name),mid.Message('program_change',channel=ch,program=program),mid.Message('control_change',channel=ch,control=10,value=pan)])
        song.tracks.append(tr)
        last=0
        for at,msg in sorted(events,key=lambda e:e[0]):
            tr.append(msg.copy(time=at-last))
            last=at
    fn=work/('folk' if b==0 else 'hall')
    song.save(fn.with_suffix('.mid'))
    subprocess.run(['fluidsynth','-ni','-R','0','-C','0','-r',str(sr),'-g','0.38','-O','float','-F',fn.with_suffix('.wav'),lib/bank,fn.with_suffix('.mid')],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    x,s=sf.read(fn.with_suffix('.wav'))
    x=x[:60*sr]
    x=np.pad(x,((0,60*sr-len(x)),(0,0)))
    print(bank,'RMS',np.std(x),'peak',abs(x).max())
    stems.append(x/np.std(x))
def filt(x,cut,kind='lowpass'):
    return sosfilt(butter(2,cut,kind,fs=sr,output='sos'),x,axis=0)
dry=filt(stems[0],7600)*.85+stems[1]*.76
dry=filt(dry,38,'highpass')
mix=dry.copy()
# Diffuse stereo reflections and a shorter early echo from the opposite wall.
for i in range(2):
    times=np.arange(int(sr*2.6))/sr
    ir=np.random.default_rng(i).normal(size=len(times))*np.exp(-3.1*times)
    ir[times<.032]=0
    ir=filt(ir,4900)
    ir=ir/np.linalg.norm(ir)
    mix[:,i]+=.25*fftconvolve(dry.mean(axis=1),ir)[:len(dry)]
    shift=int(sr*(.105+i*.043))
    mix[shift:,i]+=.085*dry[:-shift,1-i]
# Softly overlap the coda with its returning downbeat at beat 12.
mix[9*sr:12*sr]+=mix[57*sr:]*np.linspace(1,0,3*sr)[:,None]
mix=mix[:57*sr]
mix[-1100:]*=np.linspace(1,0,1100)[:,None]
mix[:200]*=np.linspace(0,1,200)[:,None]
mix=np.tanh(mix*.142)
sf.write(work/'winter.wav',mix,sr,subtype='PCM_24')
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',work/'winter.wav','-af','loudnorm=I=-17:TP=-1.5:LRA=8','-ar',str(sr),'-b:a','160k',work/'letter.mp3'],check=True)
