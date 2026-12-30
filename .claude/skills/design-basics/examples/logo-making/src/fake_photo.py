# scan_trace.py の試験用「スマホで撮った手描き」を作る：紙色・照明の傾き・影・ざらつき・かすれ・ぼけ
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
rng=np.random.default_rng(3); W,H=1600,1200
im=Image.new('L',(W,H),255); d=ImageDraw.Draw(im)
def stroke(pts,w):
    for (x0,y0),(x1,y1) in zip(pts,pts[1:]):
        for k in range(40):
            t=k/40; x=x0+(x1-x0)*t+rng.normal(0,1.2); y=y0+(y1-y0)*t+rng.normal(0,1.2); ww=w*(0.8+0.4*rng.random())
            d.ellipse([x-ww,y-ww,x+ww,y+ww],fill=int(40+30*rng.random()))
stroke([(560,420),(800,250),(1040,420)],18)
stroke([(700,560),(660,760)],14); stroke([(690,620),(760,760)],14)
stroke([(900,610),(875,740)],11); stroke([(890,650),(940,740)],11)
g=np.asarray(im,dtype=float)/255; yy,xx=np.mgrid[0:H,0:W]
light=0.95-0.35*(xx/W)*(yy/H)
shadow=np.where((xx>1150)&(yy>700),0.72,1.0); shadow=np.asarray(Image.fromarray((shadow*255).astype('uint8')).filter(ImageFilter.GaussianBlur(60)),dtype=float)/255
rgb=(g*light*shadow*(1+rng.normal(0,0.025,(H,W))))[...,None]*np.array([0.97,0.94,0.88])[None,None,:]
Image.fromarray((np.clip(rgb,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)).save('photo_hand.jpg',quality=80)
