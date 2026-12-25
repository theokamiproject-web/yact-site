"""欧文書体のいちばん細い線を測り、印刷でかすれにくい最小サイズを出す
使い方: python3 thin_stroke.py 書体.ttf [書体2.otf ...] [--wght 900]
目安: 黒い字は細い線0.1mm、白抜きは0.2mm（自前の目安。紙と印刷所で変わる）"""
# 細い線の太さ: 直径kの円で「開く」処理をして、字の面積の2%以上が消える最小のk
import math,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage as nd
from multiprocessing import Pool
Z=400;WG=None
def lost(a,d,k):
    e=d>k/2
    return 1.0 if not e.any() else 1-((nd.distance_transform_edt(~e)<=k/2)&a).sum()/a.sum()
def run(n):
    f=ImageFont.truetype(n,Z)
    if WG:
        f.set_variation_by_axes([WG])
    x0,y0,x1,y1=f.getbbox("The aeoMENOR")
    im=Image.new('L',(x1-x0+20,y1-y0+20));ImageDraw.Draw(im).text((10-x0,10-y0),"The aeoMENOR",font=f,fill=255);a=np.array(im)>127
    d=nd.distance_transform_edt(a);lo,hi=2,120
    while hi-lo>1:
        m=(lo+hi)//2
        if lost(a,d,m)>.02: hi=m
        else: lo=m
    return n,hi/Z
if __name__=='__main__':
    a=sys.argv[1:]
    if '--wght' in a: i=a.index('--wght');WG=float(a[i+1]);del a[i:i+2]
    if not a: sys.exit(__doc__)
    for n in a:
        t=run(n)[1];print(f"{n.split('/')[-1]}: 細い線は字の大きさの{t*100:.1f}%  黒{max(8,math.ceil(.283/t))}pt以上  白抜き{max(9,math.ceil(.567/t))}pt以上")
