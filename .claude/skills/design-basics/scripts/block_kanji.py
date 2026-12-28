"""塊の作字：太い線を格子に置き、後から置いた線が前の線を「一定の細い隙間」で切る。
書体を使わず、画（かく）を部品として自分で組む。 要 shapely（pip install shapely）
  from block_kanji import *
  k=Block(gap=3.4)                      # 隙間は線の太さの約1/6
  k.stroke([(0,10),(66,10)],20)         # 線（折れ点は r で丸める。端は直角）
  k.stroke([(0,50),(26,50),(26,160),(400,160)],30,r=24,lines=5,color='b')   # 平行線の束
  k.rect(0,0,60,40,(20,0,0,0)); k.disc(18,22,17,color='b'); k.hole(k.box(10,10,30,6))
  k.weld(...)                           # 隙間を作らずに前の部品へつなぐ（同じ画がつながる所）
  k.svg({'a':'#1B1714','b':'#fff'}); k.report()
"""
import math
from shapely.geometry import LineString,Point,Polygon,box
from shapely.ops import unary_union
def fillet(P,r):
    if not r or len(P)<3:return LineString(P)
    o=[P[0]]
    for i in range(1,len(P)-1):
        a,b,c=P[i-1],P[i],P[i+1];la,lc=math.dist(a,b),math.dist(b,c)
        u=((a[0]-b[0])/la,(a[1]-b[1])/la);v=((c[0]-b[0])/lc,(c[1]-b[1])/lc)
        th=math.acos(max(-1,min(1,u[0]*v[0]+u[1]*v[1])))
        R=r[i-1] if isinstance(r,(list,tuple)) else r;t=min(R/math.tan(th/2),la*(1 if i==1 else .5),lc*(1 if i==len(P)-2 else .5));R=t*math.tan(th/2)
        if R<.01:o.append(b);continue
        m=((u[0]+v[0]),(u[1]+v[1]));n=math.hypot(*m);d=R/math.sin(th/2);C=(b[0]+m[0]/n*d,b[1]+m[1]/n*d)
        s=(b[0]+u[0]*t,b[1]+u[1]*t);e=(b[0]+v[0]*t,b[1]+v[1]*t);A=math.atan2(s[1]-C[1],s[0]-C[0]);B=math.atan2(e[1]-C[1],e[0]-C[0]);D=(B-A+math.pi)%(2*math.pi)-math.pi
        o+=[(C[0]+R*math.cos(A+D*k/40),C[1]+R*math.sin(A+D*k/40)) for k in range(41)]
    return LineString(o+[P[-1]])
def para(L,d):
    """線を法線の向きに d ずらす（丸めの半径 > d が前提）"""
    P=[c for i,c in enumerate(L.coords) if i==0 or math.dist(c,L.coords[i-1])>1e-6];o=[]
    for i,(x,y) in enumerate(P):
        a=P[max(0,i-1)];b=P[min(len(P)-1,i+1)];l=math.dist(a,b);o.append((x-(b[1]-a[1])/l*d,y+(b[0]-a[0])/l*d))
    return LineString(o)
def rrect(x,y,w,h,r=(0,0,0,0)):
    """r=(左上,右上,右下,左下)。負の値は内側へえぐる丸（凹）"""
    if isinstance(r,(int,float)):r=(r,)*4
    s=box(x,y,x+w,y+h)
    for (cx,cy,sx,sy),q in zip([(x,y,1,1),(x+w,y,-1,1),(x+w,y+h,-1,-1),(x,y+h,1,-1)],r):
        a=abs(q)
        if not a:continue
        if q>0:s=s.difference(box(*sorted([cx,cx+sx*a])[:1],min(cy,cy+sy*a),max(cx,cx+sx*a),max(cy,cy+sy*a)).difference(Point(cx+sx*a,cy+sy*a).buffer(a,64)))
        else:s=s.difference(Point(cx,cy).buffer(a,64))
    return s
class Block:
    def __init__(k,gap=3.4):k.gap=gap;k.p=[]
    def box(k,x,y,w,h,r=0):return rrect(x,y,w,h,r)
    def add(k,s,color='a',gap=None):
        g=k.gap if gap is None else gap;z=s.buffer(g,join_style=2,mitre_limit=2) if g else s
        k.p=[(q.difference(z),c) for q,c in k.p];k.p.append((s,color));return s
    def weld(k,s,color='a'):k.p.append((s,color));return s
    def hole(k,s):k.p=[(q.difference(s),c) for q,c in k.p]
    def line(k,P,w,r=0,lines=0,duty=.55):
        L=fillet(P,r)
        if not lines:return L.buffer(w/2,cap_style=2,join_style=2)
        pit=w/(lines-1+duty);return unary_union([para(L,-w/2+pit*duty/2+pit*i).buffer(pit*duty/2,cap_style=2) for i in range(lines)])
    def stroke(k,P,w,r=0,color='a',gap=None,lines=0,duty=.55):
        s=k.line(P,w,r,lines,duty)
        if lines:
            z=k.line(P,w,r).buffer(k.gap if gap is None else gap,join_style=2);k.p=[(q.difference(z),c) for q,c in k.p];k.p.append((s,color));return s
        return k.add(s,color,gap)
    def rect(k,x,y,w,h,r=0,color='a',gap=None):return k.add(rrect(x,y,w,h,r),color,gap)
    def disc(k,x,y,r,color='a',ring=0,gap=None):
        s=Point(x,y).buffer(r,64);k.add(s,color,gap)
        if ring:k.p[-1]=(s.difference(Point(x,y).buffer(ring,64)),color)
    def move(k,o,dx,dy,s=1):
        from shapely.affinity import affine_transform
        k.p+=[(affine_transform(q,[s,0,0,s,dx,dy]),c) for q,c in o.p];return k
    def all(k):return unary_union([q for q,_ in k.p])
    def paths(k,col):
        o=''
        for c in dict.fromkeys(c for _,c in k.p):
            u=unary_union([q.buffer(.02) for q,cc in k.p if cc==c]).buffer(-.02).simplify(.012);d=''
            for g in getattr(u,'geoms',[u]):
                if g.geom_type!='Polygon' or g.area<.5:continue
                for ring in [g.exterior,*g.interiors]:d+='M'+'L'.join(f'{x:.2f} {y:.2f}' for x,y in ring.coords[:-1])+'Z'
            o+=f'<path fill="{col[c]}" fill-rule="evenodd" d="{d}"/>'
        return o
    def report(k,name=''):
        u=k.all();x0,y0,x1,y1=u.bounds;H=min(x1-x0,y1-y0)
        # 隙間が狙いより狭い所：隙間を埋めて開くと増える面積で見る
        f=u.area/((x1-x0)*(y1-y0));nar=u.buffer(k.gap*.36,join_style=2).buffer(-k.gap*.36,join_style=2).area-u.area
        frag=[g.area for g in getattr(u,'geoms',[u]) if g.area<k.gap**2*4]
        print(f'{name} 縦横比{(x1-x0)/(y1-y0):.2f} 墨{f*100:.0f}% 隙間/短辺{k.gap/H*100:.1f}% 狭すぎる隙間の面積{nar:.1f} 欠けらの数{len(frag)}');return u.bounds
