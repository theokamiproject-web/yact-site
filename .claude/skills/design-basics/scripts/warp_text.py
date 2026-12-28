#!/usr/bin/env python3
"""題名をくり返して曲げる12の型。輪郭（アウトライン）のSVGで出すので、書体が無い印刷所でもそのまま使える
準備: 書体は scripts/jp_font.py setup を実行したフォルダから読む（--dir でそのフォルダを指す。既定は今いる場所）
使う: python3 warp_text.py 題名 出力.svg --style twist [--font dela-gothic-one] [--rows 5] [--bend 100] [--fg '#fff'] [--bg none]
      python3 warp_text.py 題名 一覧.svg --style all      … 12の型を1枚に並べる
型: twist ねじれ / wavev 横に流れる波 / waveh うねる帯 / fisheye 中央がふくらむ / spiral 回って縮む / frame 四辺の渦
    ring 傾く輪 / melt 溶ける / slide 倒れていく / tunnel 奥へ続く部屋 / horizon 地平線 / sphere 球
"""
import sys,os,re,math
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
J={'twist':'ねじれ','wavev':'横に流れる波','waveh':'うねる帯','fisheye':'中央がふくらむ','spiral':'回って縮む','frame':'四辺の渦','ring':'傾く輪','melt':'溶ける','slide':'倒れていく','tunnel':'奥へ続く部屋','horizon':'地平線','sphere':'球'}
class Flat(BasePen):
    """曲線と長い直線を細かい点に砕く（曲げたときに角ばらないため）"""
    def __init__(s,gs,step): super().__init__(gs);s.c=[];s.step=step
    def _moveTo(s,p): s.c.append([p])
    def _lineTo(s,p):
        a=s.c[-1][-1];n=max(1,int(math.dist(a,p)/s.step));s.c[-1]+=[(a[0]+(p[0]-a[0])*i/n,a[1]+(p[1]-a[1])*i/n) for i in range(1,n+1)]
    def _curveToOne(s,b,c,d):
        a=s.c[-1][-1];n=max(4,int((math.dist(a,b)+math.dist(b,c)+math.dist(c,d))/s.step))
        for i in range(1,n+1):
            t=i/n;u=1-t;s.c[-1].append(tuple(u**3*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t**3*d[k] for k in(0,1)))
    def _closePath(s): s._lineTo(s.c[-1][0])
class Type:
    def __init__(s,font,root):
        if os.path.isfile(font): fs=[font]
        else:
            d=f'{root}/node_modules/@fontsource/{font}'
            if not os.path.isdir(d): sys.exit(f'書体が見つからない: {font}（jp_font.py setup を実行したフォルダを --dir で指す）')
            w=max((x[:3] for x in os.listdir(d) if re.match(r'\d{3}\.css$',x)),key=int)
            fs=[f'{d}/{x}' for x in dict.fromkeys(re.findall(r'url\(\./(files/[^)]+?\.woff2)\)',open(f'{d}/{w}.css').read()))]
        s.m={}
        for f in fs:
            t=TTFont(f,lazy=True)
            for u in t.getBestCmap(): s.m.setdefault(u,t)
    def line(s,text,track=0):
        """1行の輪郭を、字の実際の端で切って (点の列, 幅, 高さ) で返す。左上が原点、yは下向き"""
        miss=[c for c in text if ord(c) not in s.m and not c.isspace()]
        if miss: sys.exit('この書体に無い字: '+''.join(miss))
        x=0;C=[]
        for ch in text:
            if ord(ch) not in s.m: x+=.35;continue
            t=s.m[ord(ch)];gs=t.getGlyphSet();g=t.getBestCmap()[ord(ch)];em=t['head'].unitsPerEm;p=Flat(gs,em/40);gs[g].draw(p)
            if not p.c: x+=.35;continue
            l=min(q[0] for c in p.c for q in c);r=max(q[0] for c in p.c for q in c)   # 字の左右の空きを捨てて詰める
            C+=[[(x+(a-l)/em,-b/em) for a,b in c] for c in p.c];x+=(r-l)/em+.045+track
        X=[q[0] for c in C for q in c];Y=[q[1] for c in C for q in c];x0,y0=min(X),min(Y)
        return [[(a-x0,b-y0) for a,b in c] for c in C],max(X)-x0,max(Y)-y0
def path(C,f): return ''.join('M'+'L'.join('%.1f %.1f'%f(*q) for q in c)+'Z' for c in C)
def P(d,fill,extra=''): return f'<path d="{d}" fill="{fill}" {extra}/>'
def box(L,x0,y0,x1,y1): C,w,h=L;return [[(x0+a/w*(x1-x0),y0+b/h*(y1-y0)) for a,b in c] for c in C]
def rows(L,n,gap=.06):
    s=2/n;return [box(L,-1,-1+i*s+(s*gap/2 if i else 0),1,-1+(i+1)*s-(s*gap/2 if i<n-1 else 0)) for i in range(n)]
def clear(a): return a if a!='none' else '#fff'
def make(style,T,text,n=5,bend=None,fg='#161616',bg='none',alt=2):
    """1000×1000の中に描く。返すのはSVGの中身"""
    L=T.line(text);O=lambda x,y:(500+x*490,500+y*490);b=(bend if bend is not None else {'twist':100,'wavev':60,'waveh':50,'fisheye':50,'melt':80}.get(style,100))/100;pi=math.pi
    line=lambda d,w=3.6:P(d,clear(bg),f'stroke="{fg}" stroke-width="{w}" stroke-linejoin="round"')
    if style in('twist','wavev','waveh','fisheye'):
        def f(x,y):
            if style=='twist': a=b*.92*(1-x*x)*(1-y*y);X,Y=x*math.cos(a)+y*math.sin(a),-x*math.sin(a)+y*math.cos(a)
            elif style=='wavev': X,Y=x+b*.62*math.sin(pi*y)*(1-x*x),y
            elif style=='waveh': X,Y=x,y-b*.62*math.sin(pi*x)*(1-y*y)
            else: k=min(.95,b*1.5);X,Y=x+k*math.sin(pi*x)/pi*(1-y*y*.75),y+k*math.sin(pi*y)/pi*(1-x*x*.75)
            return O(X,Y)
        R=rows(L,n);o=''
        for i,r in enumerate(R):
            if style=='waveh' and i==alt: continue
            o+=P(path(r,f),fg)
        return o+(P(path(R[alt],f),'none',f'stroke="{fg}" stroke-width="3"') if style=='waveh' and alt<n else '')
    if style=='spiral':   # 縮小97%・10°・25回。線だけの字を、小さい順に重ねる
        C,w,h=L;s=1.9/w;o='';h2=h*s/2;k=1/math.hypot(.95,h2)
        B=[[(x*s-.95,y*s-h2) for x,y in c] for c in C]
        for i in range(25,-1,-1):
            a=math.radians(45+10*i);z=k*.97**i;o+=line(path(B,lambda x,y:O(z*(x*math.cos(a)-y*math.sin(a)),z*(x*math.sin(a)+y*math.cos(a)))))
        return o
    if style=='frame':    # 縮小95%・3°・20回。題名を四辺に置いてから回す
        C,w,h=L;t=min(.42,2*h/(w+h));B=box(L,-1,-1,1-t-.03,-1+t);o=''
        for i in range(20,-1,-1):
            z=.95**i
            for q in range(4):
                a=math.radians(3*i+90*q);o+=line(path(B,lambda x,y:O(z*(x*math.cos(a)-y*math.sin(a)),z*(x*math.sin(a)+y*math.cos(a)))),2.8)
        return o
    if style=='ring':     # 横75%・24°・8回。帯に沿わせた題名を、つぶしながら回す
        C,w,h=L;r0,r1=.80,.97;circ=2*pi*(r0+r1)/2;unit=w*(r1-r0)/h;k=max(1,round(circ/(unit*1.12)));seg=2*pi/k
        o='';W=[[(j*seg+x/w*seg*.9,r1-y/h*(r1-r0)) for x,y in c] for j in range(k) for c in C];mt=(1,0,0,1);z=1
        def ringp(m,r):
            pts=[(r*math.cos(i*pi/60),r*math.sin(i*pi/60)) for i in range(121)];return 'M'+'L'.join('%.1f %.1f'%O(m[0]*x+m[1]*y,m[2]*x+m[3]*y) for x,y in pts)+'Z'
        for i in range(9):
            m=mt;f=lambda th,r:O(m[0]*r*math.sin(th)-m[1]*r*math.cos(th),m[2]*r*math.sin(th)-m[3]*r*math.cos(th))
            o+=P(ringp(m,1),fg)+P(path(W,f),clear(bg));a=math.radians(24);c,s=math.cos(a),math.sin(a)
            # 次の1枚：先に横をつぶし、それから回す（これを積み重ねる）
            mt=(.75*c*mt[0]-s*mt[2],.75*c*mt[1]-s*mt[3],.75*s*mt[0]+c*mt[2],.75*s*mt[1]+c*mt[3])
        return o+f'<circle cx="500" cy="500" r="{490*.2:.0f}" fill="{clear(bg)}"/>'
    if style in('melt','slide'):
        o='';s=2/n
        for i in range(n):
            t=i/(n-1);y0=-1+i*s
            if style=='melt': f=lambda x,y:O(x+t*b*.62*math.sin(pi*y)*(1-x*x)+t*b*.25*math.sin(3*pi*y)*(1-x*x)*math.cos(pi*x/2),y0+(y+1)/2*s)
            else:
                k=1-t
                def f(x,y):  # 左上の角だけを右下へ引く
                    u,v=(x+1)/2,(1-y)/2;X=-1+2*u+k*v*(1-u)*.62;Y=y0+s-v*s*(1-k*.86*(1-u));return O(X,Y)
            o+=P(path(box(L,-1,-1,1,1),f),fg)
        return o
    if style=='tunnel':   # 奥行き1〜4.2。4面に同じものを回して置く
        o='';m=max(n,8);z1=5.2;d=(z1-1)/m
        for i in range(m):
            B=box(L,-1,1+i*d,1,1+(i+.86)*d)
            for q in range(4):
                a=q*pi/2;c,s=math.cos(a),math.sin(a);o+=P(path(B,lambda x,z:O((x*.93/z)*c+(1/z)*s,(x*.93/z)*s-(1/z)*c)),fg)
        return o
    if style in('horizon','sphere'):
        far=f'stop-color="{fg}" stop-opacity=".12"' if bg=='none' else f'stop-color="{bg}"'
        o='<defs>'+''.join(f'<linearGradient id="{q}{style}" x1="0" y1="{a}" x2="0" y2="{1-a}"><stop offset=".25" stop-color="{fg}"/><stop offset="1" {far}/></linearGradient>' for q,a in(('u',0),('d',1)))+'</defs>'
        m=max(n,6);sph=style=='sphere'
        for up in(1,-1):
            for i in range(m):     # 外の行から順に。中央ほど低く、下の辺ほど狭い
                t=i/(m-1);hh=.34*(1-t)+.05*t;y0=-1+i*(1-.05)/(m-1)
                def f(x,y):
                    v=(y+1)/2;X=x*(1-.24*v);Y=min(0,y0+v*hh)
                    if sph: X*=math.sqrt(max(0,1-Y*Y))
                    X,Y=X*up,Y*up;return O(X,Y)
                o+=P(path(box(L,-1,-1,1,1),f),f'url(#{"u" if up>0 else "d"}{style})')
        return o
    sys.exit('--style は: '+' '.join(J)+' all')
def main():
    A=sys.argv
    if len(A)<3 or A[1].startswith('--'): return print(__doc__)
    g=lambda k,d:A[A.index('--'+k)+1] if '--'+k in A else d
    T=Type(g('font','dela-gothic-one'),g('dir','.'));st=g('style','twist');fg,bg=g('fg','#161616'),g('bg','none');n=int(g('rows',5));bd=float(g('bend',0)) or None
    if st!='all': body=make(st,T,A[1],n,bd,fg,bg);W=H=1000
    else:
        W,H=3300,4640;body=''
        for i,k in enumerate(J): x,y=60+(i%3)*1090,60+(i//3)*1140;body+=f'<g transform="translate({x} {y})">{make(k,T,A[1],n,None,fg,bg)}<text x="0" y="1068" font-family="Noto Sans CJK JP,sans-serif" font-size="44" fill="{fg}">{J[k]}　{k}</text></g>'
    back='' if bg=='none' else f'<rect width="{W}" height="{H}" fill="{bg}"/>'
    s=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}">{back}{body}</svg>';open(A[2],'w').write(s);print(A[2],f'{len(s)//1024}KB')
if __name__=='__main__': main()
