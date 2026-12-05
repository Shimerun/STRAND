import json
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageOps, ImageStat

root = Path(__file__).parent
baseline = Path(sys.argv[1])
out = root / 'sheets'
out.mkdir(exist_ok=True)
font_path = Path('C:/Windows/Fonts/segoeui.ttf')
font = ImageFont.truetype(str(font_path), 16)
small = ImageFont.truetype(str(font_path), 13)
bg = '#161616'
text = '#eeeeee'

sizes = ['320x568','360x800','375x812','390x844','393x852','412x915','430x932','440x956','568x320','768x1024','1024x768']
names = ['top','about','services','team','works','works-grid','works-grid-expanded','reviews','booking','contacts','footer']
scenes = ['hero','about','corridor','footer']
desktop = ['1280x720','1440x900','1920x1080','2560x1440']

def draw_board(path, title, rows, size):
    w,h = size
    gutter = 7
    cols = max(map(len, rows))
    board = Image.new('RGB',(cols*(w+gutter)+gutter,len(rows)*(h+23+gutter)+43),bg)
    draw = ImageDraw.Draw(board)
    draw.text((gutter,6),title,font=font,fill=text)
    for row,cells in enumerate(rows):
        for col,(label,img_path) in enumerate(cells):
            x=gutter+col*(w+gutter)
            y=34+row*(h+23+gutter)
            draw.text((x,y),label,font=small,fill=text)
            if img_path.exists():
                with Image.open(img_path) as img:
                    preview=ImageOps.contain(img,(w,h),Image.Resampling.LANCZOS)
                    board.paste(preview,(x+(w-preview.width)//2,y+21))
            else:
                draw.text((x,y+40),'missing',font=small,fill='#ff9999')
    board.save(out / (path + '.jpg'),quality=86,optimize=True)

for engine in ['chrome','webkit','firefox']:
    path=root/'visual'/'after'/engine/'mobile'
    for i,group in enumerate([sizes[:4],sizes[4:8],sizes[8:]],1):
        rows=[[(f'{size} | {name}',path/size/(name+'.jpg')) for size in group] for name in names]
        draw_board(f'mobile-{engine}-{i}',f'{engine} | STRAND Phase 3 | section viewports {i}/3',rows,(235,285))

for view in ['320x568','390x844','568x320','768x1024']:
    for scene in scenes:
        steps=[*range(0,101,10),'reverse-030']
        def make_frames(phase):
            path=(baseline if phase=='before' else root/'visual'/'after')/'chrome'/'motion'/view
            return [(f'{phase} | {i if isinstance(i,str) else str(i)+"%"}',path/(scene+'-'+(f'{i:03}' if isinstance(i,int) else i)+'.jpg')) for i in steps]
        before=make_frames('before')
        after=make_frames('after')
        draw_board(f'motion-{view}-{scene}',f'Chrome | {view} | {scene}',[before[:6],before[6:],after[:6],after[6:]],(162,236))

deltas=[]
for view in desktop:
    paths=[folder/'chrome'/'desktop'/view for folder in [baseline, root/'visual'/'after']]
    frames=['top','about','services','team','works','works-grid','reviews','booking','contacts','footer']
    grouped = [[(phase+' | '+name,path/(name+'.jpg')) for name in frames[k:k+5]] for k in [0,5] for phase,path in zip(['before','after'],paths)]
    draw_board(f'desktop-{view}',f'Chrome | {view} | sections',grouped,(245,160))
    for name in scenes:
        keys=[0,25,50,75,90,100]
        grouped=[[(phase+' | '+str(i)+'%',path/(name+f'-{i:03}.jpg')) for i in keys] for phase,path in zip(['before','after'],paths)]
        draw_board(f'desktop-{view}-{name}',f'Chrome | {view} | {name}',grouped,(190,126))
    for source in sorted(paths[0].glob('*.jpg')):
        target=paths[1]/source.name
        if not target.exists():
            continue
        with Image.open(source) as a, Image.open(target) as b:
            assert a.size==b.size,(source.name,a.size,b.size)
            d=ImageStat.Stat(ImageChops.difference(a,b))
            deltas.append({'size':view,'capture':source.stem,'meanAbsoluteChannelDelta':round(sum(d.mean)/3,2)})
(out/'desktop-deltas.json').write_text(json.dumps(deltas,indent=2),encoding='utf-8')
