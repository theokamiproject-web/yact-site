import numpy as np,sys
from PIL import Image,ImageDraw
G=(42,14,26);C=(248,233,216);Y=(255,206,58)
def draw(d,s,out,acc=None):
    k=3;W,H=round(216*s),round(303*s);im=np.zeros((H,W),'f4');B=512
    big=Image.new('L',(W*2,H*2),0);dr=ImageDraw.Draw(big)
    for x,y,r in d*s*2: dr.ellipse((x-r,y-r,x+r,y+r),fill=255)
    a=np.asarray(big.resize((W,H),Image.BOX),'f4')[...,None]/255
    o=np.array(G)*(1-a)+np.array(C)*a
    im=Image.fromarray(o.round().astype('u1'))
    if acc:
        b=Image.new('L',(W*2,H*2),0);x,y,r=[v*s*2 for v in acc];ImageDraw.Draw(b).ellipse((x-r,y-r,x+r,y+r),fill=255);im.paste(Image.new('RGB',(W,H),Y),mask=b.resize((W,H),Image.BOX))
    im.save(out)
if __name__=='__main__': draw(np.load('dots.npy'),float(sys.argv[1]),sys.argv[2])
