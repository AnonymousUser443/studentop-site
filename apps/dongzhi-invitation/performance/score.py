"""Render three original, sparse speech beds. Usage: python score.py <scratch> [SoundFont folder]."""
from pathlib import Path
import sys, subprocess, random, math
import mido

build=Path(sys.argv[1]).resolve()
build.mkdir(exist_ok=True,parents=True)
lib=Path(sys.argv[2]) if len(sys.argv)>2 else Path('D:/Program Files/FluidSynth')
media=Path(__file__).parent/'media'
rng=random.Random(1222)
# The last note decays before the loop. The four-quarter pulse continues through the rest.
for name,tempo,lead,bass in [('frost',64,5,38),('ritual',60,2,36),('warmth',72,0,43)]:
    stems=[]
    for bank,patches in [('DSK Asian DreamZ.SF2',[3,lead]),('MuseScore_General.sf2',[48,46,8,14,42])]:
        midi=mido.MidiFile(ticks_per_beat=480)
        midi.tracks.append(mido.MidiTrack([mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(tempo))]))
        tracks=[[] for patch in patches]
        def n(ch,t,p,d,v):
            offset=round(max(0,t+rng.uniform(-.018,.018))*480)
            for kind,dt in [('note_on',0),('note_off',int(d*480))]:
                tracks[ch].append((offset+dt,mido.Message(kind,channel=ch,note=p,velocity=v)))
        for j,root in enumerate([0,7,9,4,0,9,-3,7,0,-3,4,7,9,4,7,0]):
            at=j*8
            low=bass+root
            fifth=7 if root!=4 else 5
            if len(patches)==2:
                for k,dt in enumerate([0,.74,2.47,4.03,5.53]):
                    if k in (1,4) and j%3: continue
                    pitch=low+[24,24+fifth,36,24+fifth,36][k]
                    n(0,at+dt,pitch,1.7,41+rng.randint(0,13))
                if j in [1,4,7,10,13,14]:
                    motif={'frost':[7,9,12,14,12],'ritual':[12,7,9,4,2],'warmth':[4,7,9,12,7]}[name]
                    for k,t in enumerate([.5,2,2.8,4.55,5.5]):
                        pos=(k+int(j==10))%5
                        n(1,at+t,bass+24+motif[pos], [1.25,.6,1.5,.72,1.8][k],42+rng.randint(0,8))
            else:
                for i,pitch in enumerate([low+12,low+12+fifth,low+24]):
                    n(0,at+i*.09,pitch,6.8 if j<15 else 4.7,30-i*3)
                n(4,at,low,3.67,27)
                if j%2==0:
                    for i,pitch in enumerate([low+12,low+12+fifth,low+24,low+24+fifth]):
                        n(1,at+3+i*.21,pitch,2.2,41-i*3)
                if j in [0,5,8,11,15]:
                    n(2,at+.08,bass+48,3.8,33)
                    if name=='ritual':n(3,at+.13,bass+24,3.7,25)
        for i,(events,prog) in enumerate(zip(tracks,patches)):
            tr=mido.MidiTrack([mido.Message('program_change',channel=i,program=prog),
                             mido.Message('control_change',channel=i,control=10,value=[46,80,68,58,64][i])])
            last=0
            for when,msg in sorted(events,key=lambda item:item[0]):
                tr.append(msg.copy(time=when-last));last=when
            tr.append(mido.MetaMessage('end_of_track',time=128*480-last))
            midi.tracks.append(tr)
        stem=build/(name+str(len(stems)))
        midi.save(stem.with_suffix('.mid'))
        wav=stem.with_suffix('.wav')
        subprocess.run(['fluidsynth','-ni','-C','0','-g','0.38','-O','float','-F',wav,lib/bank,stem.with_suffix('.mid')],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        stems.append(wav)
    duration=128*60/tempo
    filt=f"amix=inputs=2:weights='0.83 1',atrim=duration={duration},afade=t=in:d=0.4,afade=t=out:st={duration-3}:d=3,lowpass=f=8400,loudnorm=I=-21:TP=-2:LRA=9"
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',stems[0],'-i',stems[1],'-filter_complex',filt,'-ar','44100','-b:a','128k',media/(name+'.mp3')],check=True)
    print(name,duration,flush=True)
