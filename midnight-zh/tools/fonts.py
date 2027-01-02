#!/usr/bin/env python3
"""按实际用到的汉字裁剪字体，输出到 fonts/*.woff2。改过文字后重新运行即可：
    python3 tools/fonts.py [book_zh.json 的路径]
需要 fonttools 和 brotli；缺少的字体源文件会下载到缓存目录（环境变量 FONT_CACHE，默认 ../fontsrc）。"""
import os,sys,glob,urllib.request
from fontTools.ttLib import TTFont
from fontTools import subset
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE=os.environ.get('FONT_CACHE',os.path.join(ROOT,'..','fontsrc'))
NOTO='/usr/share/fonts/opentype/noto/NotoSerifCJK-%s.ttc'  # 第2个字面是 SC
RAW='https://raw.githubusercontent.com/'
URL={
     'wk.ttf':RAW+'lxgw/LxgwWenKai/main/fonts/TTF/LXGWWenKai-Regular.ttf',
     'OFL-notoserifsc.txt':RAW+'google/fonts/main/ofl/notoserifsc/OFL.txt',
     'OFL-lxgwwenkai.txt':RAW+'lxgw/LxgwWenKai/main/OFL.txt'}
def fetch(n,dst=None):
    p=dst or os.path.join(CACHE,n)
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p),exist_ok=True)
        with urllib.request.urlopen(URL[n]) as r: d=r.read()
        open(p,'wb').write(d)
    return p
def used():
    book=sys.argv[1] if len(sys.argv)>1 else os.path.join(ROOT,'..','book_zh.json')
    files=[book,os.path.join(ROOT,'index.html'),os.path.join(ROOT,'style.css')]
    files+=[f for f in glob.glob(os.path.join(ROOT,'js','*.js')) if not os.path.basename(f).startswith('three.')]
    t=set()
    for f in files: t|=set(open(f,encoding='utf-8').read())
    t|={chr(c) for c in range(0x20,0x7f)}
    t|=set('　、。《》「」『』“”‘’（）！？：；，…—·●○✓✦◉▼◀▶↺↻→①②③④')
    return {c for c in t if c>=' '}
def make(src,out,chars,index=-1):
    f=TTFont(src,fontNumber=index)
    o=subset.Options();o.flavor='woff2';o.layout_features=['kern','liga','locl','vert','palt'];o.name_IDs=['*'];o.notdef_outline=True;o.drop_tables+=['vhea','vmtx','BASE']
    s=subset.Subsetter(o);s.populate(unicodes=[ord(c) for c in chars]);s.subset(f)
    p=os.path.join(ROOT,'fonts',out);f.flavor='woff2';f.save(p)
    miss=[c for c in chars if ord(c) not in f.getBestCmap() and '\u4e00'<=c<='\u9fff']
    print(out,os.path.getsize(p)//1024,'KB','缺字:'+''.join(miss) if miss else '')
u=used()
make(NOTO%'Regular','body.woff2',u,2)
make(NOTO%'Bold','bold.woff2',u,2)
make(fetch('wk.ttf'),'pen.woff2',u)
for n in ('OFL-notoserifsc.txt','OFL-lxgwwenkai.txt'): fetch(n,os.path.join(ROOT,'fonts',n))
