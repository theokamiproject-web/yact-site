from items import *
from riso import *
import sys,random
def mono(q):
    A,B=q(0),q(1);v=lambda t:1-int(re.search(r'#([0-9a-f]{2})',t).group(1),16)/255
    a,b=v(A),v(B)
    t=1.0 if a>.9 and b>.9 else .72 if a>.9 else .4 if b>.9 and a<.1 else .55 if b>.9 else .16 if a or b else 0
    h=round(255*(1-t));return re.sub(r'#[0-9a-f]{6}','#%02x%02x%02x'%(h,h,h),A)
def HOLE(U):
    return f'<g transform="translate({186.5*U} {33.5*U}) rotate(40) scale(.72 .40) translate(-54 -310)"><path d="M50 122V40C50 8 88 8 88 44" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/><path d="M50 118C30 160 20 330 31 500c3 9 10 12 15 13V612h8V513c5-1 12-4 15-13C80 330 70 160 50 118z" fill="#fff"/></g>'
def front(size=46,s=4.0,mode='A'):
    # 単位0.25mm → 864x1212 px が 216x303mm
    U=4;random.seed(3);o=[]
    order=list(range(29))
    # 色と形の並びを散らす（同じ色が隣り合わないように手で決めた順）
    seq=[24,3,17,9,14,29, 5,12,1,22,16,20, 23,10,19,27,6,2, 11,28,25,15,4,21, 26,7,18,13,8]
    seq=[x for x in seq]
    rot={7:-24,13:0,21:-8,2:-9,4:8,6:-5,24:-4,26:0,27:24,19:12,9:-5,17:6,25:-3,11:5,16:-5,28:3}
    for pl in(0,1):
        b=''
        T=[('ひ',0,0),('と',1,0),('つ',2,0),('足',0,1),('り',1,1),('な',2,1),('い',3,1)]
        for ch,cx,cy in T:
            x=(15+46.5*cx+23.25)*U;y=(20+46.5*cy+23.25)*U
            dx,dy=(-1.6*U,1.6*U) if pl==1 else (0,0)
            b+=f'<text x="{x+dx}" y="{y+dy}" font-size="{size*U}" text-anchor="middle" dominant-baseline="central" font-family="Dela" fill="#000">{ch}</text>'
        k=0
        for idx,n in enumerate(seq):
            cx,cy=idx%6,idx//6
            x=(15+31*cx+15.5)*U;y=(113.5+28.6*cy+14.3)*U;z=1.0
            tf=f'translate({x} {y}) rotate({rot.get(n,0)}) scale({z}) translate(-50 -50)'
            if mode=='A': b+=grp(I[n-1][1],pl,tf,(3.5,4.5))
            elif pl==0:
                b+=f'<g transform="{tf} translate(3.5 4.5)">'+''.join(shape_shadow(q(0),0) for q in I[n-1][1])+'</g><g transform="'+tf+'">'+''.join(mono(q) for q in I[n-1][1])+'</g>'
        # 空きマス：朱のベタに、傘の形を紙の色で抜く
        if pl==1: b=f'<rect x="{157*U}" y="-20" width="300" height="{65.5*U+20}" fill="#000"/>'+HOLE(U)+b
        o.append(f'<svg xmlns="http://www.w3.org/2000/svg" width="864" height="1212"><rect width="864" height="1212" fill="#fff"/>{b}</svg>')
    return o,seq
if __name__=='__main__':
    s=float(sys.argv[1]);o,_=front(mode=sys.argv[3]);make(o,864,1212,s,sys.argv[2],shift=(1.6,-1.2),cell=3.6)
