"""Import only the public talk and exhibits. Do not read chats or member data."""
from pathlib import Path
import sys, json, collections.abc
from pptx import Presentation
from docx import Document
import pymupdf

here=Path(__file__).resolve().parent
src=Path(sys.argv[1])
out=here/'media'
out.mkdir(exist_ok=True)
def one(pattern):
    return next(src.glob(pattern))
talk=Presentation(one('冬至节气_主题分享_33页_含祭祀拓展.pptx'))
script=Document(one('冬至节气_讲解词_含祭祀拓展.docx'))
hand=Document(one('冬至手作三项目_引入与活动说明.docx'))
pdf=pymupdf.open(one('冬至手作三项目_引入PPT_9页.pdf'))
cards=Presentation(one('冬至祭天_猜猜看_书签与答案.pptx'))
assert len(talk.slides)==33 and len(pdf)==9 and len(cards.slides)==2
paragraphs=[p.text.strip() for p in script.paragraphs]
notes=[]
for n,slide in enumerate(talk.slides,1):
    p=next(i for i,v in enumerate(paragraphs) if v.startswith(f'{n:02d}　') and '\t约' in v)
    spoken=paragraphs[p+1]
    if spoken not in slide.notes_slide.notes_text_frame.text:
        print('Check notes',n)
    notes.append(spoken)
pics=[sh.image for sh in cards.slides[0].shapes if sh.shape_type==13]
assert len(pics)==8
for i,pic in enumerate(pics,1):
    (out/f'card{i}.{pic.ext}').write_bytes(pic.blob)
for i,slide in enumerate(talk.slides,1):
    if 13<=i<=16:
        for j,pic in enumerate([sh.image for sh in slide.shapes if sh.shape_type==13][1:]):
            if (i,j) in [(13,1),(16,0),(16,1)]:
                (out/f'archive{i}-{j}.{pic.ext}').write_bytes(pic.blob)
crafts=[t.cell(0,0).text for t in hand.tables]
assert all('冬至' in page.get_text() for page in pdf)
assert all(k in pdf[0].get_text() for k in ['剪纸','鱼灯','香囊'])
def paragraph(i):
    return hand.paragraphs[i].text
data={'notes':notes,'crafts':[[paragraph(i+j)[4:] for j in range(4)] for i in [20,39,58]],
      'intros':[s.split('引入')[-1].strip() for s in crafts if '引入' in s]}
(here/'materials.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8')
