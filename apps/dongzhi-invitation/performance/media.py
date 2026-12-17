"""Subset the two OFL fonts and encode selected ImageGen illustrations as projection WebP."""
from pathlib import Path
import sys,subprocess
from fontTools import subset
from fontTools.ttLib import TTFont
root=Path(__file__).resolve().parent
out=root/'media'
art=Path(sys.argv[1])
alltext=''.join(p.read_text(encoding='utf8') for p in root.iterdir() if p.suffix in ['.html','.js','.css','.json'])+'一灯赴约冬至　··0123456789⁄'
for name,path in [('script',root/'../../liyun-explorer/public/assets/fonts/MaShanZheng-Regular.ttf'),('serif',Path('C:/Windows/Fonts/NotoSerifSC-VF.ttf'))]:
    font=TTFont(path)
    opt=subset.Options()
    opt.recalc_timestamp=False
    worker=subset.Subsetter(options=opt)
    worker.populate(text=alltext)
    worker.subset(font)
    font.flavor='woff2'
    font.save(out/(name+'.woff2'))
for name in 'earth deer spring solstice altar procession reunion shoes city gift workshop feast fir gift-rest'.split():
    src=art/'art'/(name+'.png')
    big=art/'dat2'/(name+'_4x.png')
    if big.exists():src=big
    target=out/(name+'.webp')
    if not src.exists() or (target.exists() and src.stat().st_mtime<=target.stat().st_mtime):continue
    # Keep the full illustration, including the margins used by the camera.
    cmd=['ffmpeg','-loglevel','error','-y','-i',str(src)]
    if src==big:cmd+=['-vf','scale=2560:-2:flags=lanczos']
    subprocess.run(cmd+['-c:v','libwebp','-quality','94','-compression_level','6',str(target)],check=True)
    print(src.name, target.stat().st_size)
