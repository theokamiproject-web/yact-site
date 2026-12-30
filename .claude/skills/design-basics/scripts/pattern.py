#!/usr/bin/env python3
"""継ぎ目の出ない幾何学の柄を作る（SVG）。形 × 並べ方 × 変化の3つを選ぶだけで、色も太さも変えられる
使う: python3 pattern.py list                              … 柄の名前
      python3 pattern.py make 名前 出力.svg [--fg '#111'] [--bg '#fff'] [--scale 1] [--w 1200 --h 800]
      python3 pattern.py sheet 一覧.svg                     … 全部の見本
      python3 pattern.py free 出力.svg --motif 三角 --size 1,.5 --turn 0,90,180,270 [--cell 60] [--shift 1] [--skip 0,0,1] [--ring 2]
原稿で使う: from pattern import tile; 幅,高さ,中身 = tile('市松',fg,bg)  → <pattern width=幅 height=高さ patternUnits="userSpaceOnUse">
free の値: --size 大きさ / --turn 角度 / --skip 1で抜く … どれも「,」区切りを左上から順に使い回す。--shift 1で1行おきに半分ずらす。--ring 線を何重にするか（0は塗り）
"""
import sys,math
pi=math.pi;n2=lambda v:('%.2f'%v).rstrip('0').rstrip('.')
def pt(r,a): return n2(r*math.cos(a))+' '+n2(r*math.sin(a))
def poly(ps): return 'M'+'L'.join(ps)+'Z'
def circ(r,x=0,y=0): return f'M{n2(x-r)} {n2(y)}a{n2(r)} {n2(r)} 0 1 0 {n2(2*r)} 0a{n2(r)} {n2(r)} 0 1 0 {n2(-2*r)} 0Z'
def star(k,r,q): return poly([pt(r if i%2==0 else q,i*pi/k-pi/2) for i in range(2*k)])
def rays(k,a,b,w): return ''.join(poly([pt(a,t-w*b/a*.5 if a>b*.3 else t-w),pt(b,t-w/2),pt(b,t+w/2),pt(a,t+w*b/a*.5 if a>b*.3 else t+w)]) for t in (i*2*pi/k-pi/2 for i in range(k)))
# 形はすべて半径50の中に描く
M={'丸':lambda r:circ(r),'三角':lambda r:poly([pt(r,-pi/2+i*2*pi/3) for i in range(3)]),'四角':lambda r:poly([f'{n2(a*r*.78)} {n2(b*r*.78)}' for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]),
'半円':lambda r:f'M{n2(-r)} {n2(r/2)}A{n2(r)} {n2(r)} 0 0 1 {n2(r)} {n2(r/2)}Z','ひし形':lambda r:poly([pt(r,i*pi/2) for i in range(4)]),'星':lambda r:star(4,r,r*.42),'星8':lambda r:star(8,r,r*.62),
'花':lambda r:''.join(circ(r*.36,r*.56*math.cos(-pi/2+i*2*pi/5),r*.56*math.sin(-pi/2+i*2*pi/5)) for i in range(5)),'葉4':lambda r:''.join(f'M0 0Q{pt(r*.75,t-.55)} {pt(r,t)}Q{pt(r*.75,t+.55)} 0 0Z' for t in(pi/4+i*pi/2 for i in range(4))),
'光':lambda r:rays(12,r*.34,r,.11),'六角':lambda r:poly([pt(r,i*pi/3) for i in range(6)]),'風車':lambda r:''.join(poly(['0 0',pt(r,i*pi/2),pt(r*.72,i*pi/2+pi/4)]) for i in range(4))}
def grid(motif,cell=60,size=(1,),turn=(0,),skip=(0,),shift=0,ring=0,cols=None,rows=None,fill=.84,hole=0,fg='#111',bg='#fff'):
    """形を格子に置く。size/turn/skip は順に使い回す。cols×rowsが1枚分"""
    L=max(len(size),len(turn),len(skip));cols=cols or (L if L>1 else 1);rows=rows or (2 if shift or L>1 else 1)
    if shift and rows%2: rows+=1
    o='';k=0
    for j in range(rows):
        for i in range(cols):
            q=(i+j*(1 if L<3 else 1+cols%2)) if L>1 else 0
            if not skip[(i+j*cols)%len(skip)]:
                s=size[q%len(size)]*cell/2*fill;x=(i+.5+(.5 if shift and j%2 else 0))*cell;y=(j+.5)*cell;t=f'translate({n2(x)} {n2(y)}) rotate({turn[q%len(turn)]})'
                if ring: o+=f'<g transform="{t}" fill="none" stroke="{fg}" stroke-width="{n2(cell*.045)}">'+''.join(f'<path d="{M[motif](s*(1-u*.3))}"/>' for u in range(ring))+'</g>'
                else: o+=f'<g transform="{t}"><path d="{M[motif](s)}" fill="{fg}"/>'+(f'<path d="{M[motif](s*hole) if motif!="花" else circ(s*hole)}" fill="{bg}"/>' if hole else '')+'</g>'
    return cols*cell,rows*cell,o
def stripes(ws,gap,fg='#111',**k):
    """縞。ws=線の太さの並び、gap=すき間"""
    x=0;o=''
    for w in ws: o+=f'<rect x="{n2(x)}" y="-1" width="{n2(w)}" height="62" fill="{fg}"/>';x+=w+gap
    return x,60,o
def wave(W,H,amps,ws,fg='#111',kind='sin',dash='',**k):
    """波。ampsとwsは行ごとに使い回す。kind: sin / zig ジグザグ / arch 弧"""
    o='';m=max(len(amps),len(ws))
    for j in range(m):
        a=amps[j%len(amps)];y=(j+.5)*H
        f={'sin':lambda t:-a*math.sin(2*pi*t),'zig':lambda t:-a*(1-4*abs(t%1-.5)),'arch':lambda t:-a*abs(math.sin(pi*t*2))+a/2}[kind]
        o+=f'<path d="M'+'L'.join(f'{n2(i/32*W)} {n2(y+f(i/32))}' for i in range(-32,65))+f'" fill="none" stroke="{fg}" stroke-width="{ws[j%len(ws)]}"'+(f' stroke-dasharray="{dash}" stroke-linecap="round"' if dash else '')+'/>'
    return W,H*m,o
def weave(n,over,c=30,g=5,lines=1,fg='#111',bg='#fff',**k):
    """編み目。over(i,j)が真なら縦が上"""
    o=''
    for j in range(n):
        for i in range(n):
            v=over(i,j);w=(c-2*g+0.0)
            def band(vert,a,b):
                u=(w-(lines-1)*3)/lines;r=''
                for q in range(lines):
                    p=g+q*(u+3);r+=f'<rect x="{n2(i*c+(p if vert else a))}" y="{n2(j*c+(a if vert else p))}" width="{n2(u if vert else b-a)}" height="{n2(b-a if vert else u)}" fill="{fg}"/>'
                return r
            o+=band(v,-.2,c+.2)+band(not v,-.2,g-3)+band(not v,c-g+3,c+.2)
    return n*c,n*c,o
def raw(w,h,s): return lambda fg,bg:(w,h,s.replace('FG',fg).replace('BG',bg))
def seigaiha(fg,bg):
    o='';r=40
    for j in range(-1,4):     # 上の段から順に重ねる
        for i in range(-1,3): o+=f'<g transform="translate({n2(i*2*r+(r if j%2 else 0))} {n2(j*r/2+r)})">'+''.join(f'<circle r="{n2(r*k)}" fill="{fg if q%2==0 else bg}"/>' for q,k in enumerate((1,.88,.68,.56,.36,.24)))+'</g>'
    return 2*r,r,o
def asanoha(fg,bg):
    a=60;h=a*math.sqrt(3);S=set()
    def tri(p,q,r):
        c=((p[0]+q[0]+r[0])/3,(p[1]+q[1]+r[1])/3)
        for A,B in((p,q),(q,r),(r,p),(p,c),(q,c),(r,c)): S.add((A,B))
    for y in(0,h): tri((0,y),(a,y),(a/2,h/2))
    tri((a/2,h/2),(-a/2,h/2),(0,0));tri((a/2,h/2),(-a/2,h/2),(0,h));tri((a/2,h/2),(a*1.5,h/2),(a,0));tri((a/2,h/2),(a*1.5,h/2),(a,h))
    o=''.join(f'M{n2(p[0])} {n2(p[1])}L{n2(q[0])} {n2(q[1])}' for p,q in sorted(S));return a,h,f'<path d="{o}" stroke="{fg}" stroke-width="3" stroke-linecap="round" fill="none"/>'
G=lambda *a,**k:lambda fg,bg:grid(*a,fg=fg,bg=bg,**k)
T=lambda f,*a,**k:lambda fg,bg:f(*a,fg=fg,bg=bg,**k)
# 名前: (系統, 作り方, 全体の回転角)
C={'水玉':('点',G('丸',44,fill=.5),0),'水玉 大小':('点',G('丸',44,size=(1,.34),fill=.72),0),'三日月':('点',raw(48,48,f'<path d="{circ(17,24,24)}" fill="FG"/><path d="{circ(11,29,20)}" fill="BG"/>'),0),'灯りの点滅':('点',G('丸',34,size=(.2,.36,.52,.68,.84,1),cols=6,rows=1,fill=.9),0),
'棒縞':('縞',T(stripes,(10,),14),0),'子持ち縞':('縞',T(stripes,(14,3),7),0),'斜め縞':('縞',T(stripes,(9,),9),45),'だんだら':('縞',T(stripes,(2,4,6,8,10,12,14),8),0),
'市松':('格子',raw(80,80,'<path d="M0 0h40v40H0zM40 40h40v40H40z" fill="FG"/>'),0),'弁慶格子':('格子',raw(80,80,'<path d="M0 0h40v80H0zM0 0h80v40H0z" fill="FG" fill-opacity=".5"/><path d="M0 0h40v40H0z" fill="FG"/>'),0),'入れ子':('格子',raw(60,60,'<path d="M4 4h52v52H4z" fill="FG"/><path d="M15 15h30v30H15z" fill="BG"/><path d="M24 24h12v12H24z" fill="FG"/>'),0),'窓':('格子',raw(80,80,'<path d="M0 0h80v5H0zM0 10h80v2H0zM0 0h5v80H0zM10 0h2v80h-2z" fill="FG"/>'),0),
'鱗':('三角',raw(60,52,'<path d="M0 52L30 0L60 52z" fill="FG"/>'),0),'旗':('三角',raw(60,48,'<path d="M4 6h52L30 40z" fill="FG"/>'),0),'向きの違う三角':('三角',G('三角',52,turn=(0,90,180,270),cols=4,rows=4),0),'風車':('三角',G('風車',60,shift=1),0),
'青海波':('弧',lambda fg,bg:seigaiha(fg,bg),0),'まぶた':('弧',G('半円',56,turn=(0,180),cols=2,rows=2,fill=.92),0),'橋':('弧',G('半円',60,shift=1,hole=.5,fill=.95),0),'迷い道':('弧',raw(120,120,''.join(f'<path d="{d}" fill="none" stroke="FG" stroke-width="7"/>' for d in('M30 0A30 30 0 0 1 0 30','M60 30A30 30 0 0 0 30 60','M90 0A30 30 0 0 0 120 30','M60 30A30 30 0 0 1 90 60','M0 90A30 30 0 0 0 30 60','M30 120A30 30 0 0 1 60 90','M120 90A30 30 0 0 0 90 120','M60 90A30 30 0 0 0 90 60'))),0),
'さざなみ':('波',T(wave,80,24,(7,),(4,)),0),'よろけ縞':('波',T(wave,120,17,(9,),(5,)),90),'網目':('波',T(wave,60,22,(11,-11),(3.4,)),0),'山形':('波',T(wave,48,22,(9,),(6,),kind='zig'),0),
'花':('花',G('花',58,shift=1,hole=.24),0),'四つ葉':('花',G('葉4',56),0),'星の花':('花',G('星8',58,hole=.34),0),'花 大小':('花',G('花',58,size=(1,.5),hole=.24),0),
'七宝':('敷き詰め',raw(60,60,''.join(f'<path d="{circ(30,x,y)}" fill="none" stroke="FG" stroke-width="4"/>' for x,y in((0,0),(60,0),(0,60),(60,60),(30,30)))),0),'麻の葉':('敷き詰め',lambda fg,bg:asanoha(fg,bg),0),'れんが':('敷き詰め',raw(80,48,'<path d="M2 2h76v20H2zM-38 26h76v20h-76zM42 26h76v20H42z" fill="FG"/>'),0),'四つ星':('敷き詰め',G('星',56,fill=1),0),
'かご編み':('編み',T(weave,2,lambda i,j:(i+j)%2==0),0),'あや織り':('編み',T(weave,4,lambda i,j:(i+j)%4<2,26,4),0),'三本どり':('編み',T(weave,2,lambda i,j:(i+j)%2==0,42,4,3),0),'斜め編み':('編み',T(weave,2,lambda i,j:(i+j)%2==0,34,4,2),45),
'光':('放射',G('光',64,fill=.95),0),'花火':('放射',G('光',64,size=(1,.55),fill=.98),0),'光 互い違い':('放射',G('光',58,shift=1,fill=.95),0),'後光':('放射',None,0)}
def tile(name,fg='#111',bg='#fff'):
    """(幅, 高さ, 中身)。端で切れた形は、周りの8枚からも描いて継ぎ目を消す"""
    if name not in C: sys.exit('柄が無い: '+name)
    if name=='後光': sys.exit('後光はくり返しではない1枚絵。make で描く')
    w,h,s=C[name][1](fg,bg);return w,h,seam(w,h,s)
def seam(w,h,s,px=0,py=0): return ''.join(f'<g transform="translate({n2(i*w+px)} {n2(j*h+py)})">{s}</g>' for j in(-1,0,1) for i in(-1,0,1))
def sun(W,H,fg,k=28,x=.5,y=.5):
    R=math.hypot(W,H);return ''.join(f'<path d="M{n2(W*x)} {n2(H*y)}L'+'L'.join(f'{n2(W*x+R*math.cos(t))} {n2(H*y+R*math.sin(t))}' for t in(i*2*pi/k,(i+.5)*2*pi/k))+f'Z" fill="{fg}"/>' for i in range(k))
def area(name,W,H,fg,bg,scale=1,pid='p',body=None):
    """W×Hを柄で埋めたSVGの中身"""
    if name=='後光': return f'<rect width="{W}" height="{H}" fill="{bg}"/>'+sun(W,H,fg)
    w,h,s=body or tile(name,fg,bg);r=C[name][2] if name in C else 0
    return f'<defs><pattern id="{pid}" width="{n2(w)}" height="{n2(h)}" patternUnits="userSpaceOnUse" patternTransform="rotate({r}) scale({scale})">{s}</pattern></defs><rect width="{W}" height="{H}" fill="{bg}"/><rect width="{W}" height="{H}" fill="url(#{pid})"/>'
def out(f,W,H,s,bg): open(f,'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><rect width="{W}" height="{H}" fill="{bg}"/>{s}</svg>');print(f)
def main():
    A=sys.argv;g=lambda k,d:A[A.index('--'+k)+1] if '--'+k in A else d;m=A[1] if len(A)>1 else '';fg,bg=g('fg','#161616'),g('bg','#ffffff');W,H=int(g('w',1200)),int(g('h',800));z=float(g('scale',1));fl=lambda k,d:tuple(float(v) for v in g(k,d).split(','))
    if m=='list':
        for k in dict.fromkeys(v[0] for v in C.values()): print(k+'：'+'、'.join(n for n,v in C.items() if v[0]==k))
    elif m=='make' and len(A)>3: out(A[3],W,H,area(A[2],W,H,fg,bg,z),bg)
    elif m=='free' and len(A)>2:
        if g('motif','') not in M: sys.exit('--motif は: '+' '.join(M))
        w,h,s=grid(g('motif',''),float(g('cell',60)),fl('size','1'),fl('turn','0'),fl('skip','0'),int(g('shift',0)),int(g('ring',0)),fg=fg,bg=bg);out(A[2],W,H,area('',W,H,fg,bg,z,body=(w,h,seam(w,h,s))),bg)
    elif m=='sheet' and len(A)>2:
        o=''
        for i,n in enumerate(C): x,y=50+(i%4)*390,50+(i//4)*290;o+=f'<g transform="translate({x} {y})"><svg width="350" height="220">{area(n,350,220,fg,bg,z,f"p{i}")}</svg><text y="248" font-family="Noto Sans CJK JP,sans-serif" font-size="19" fill="{fg}">{n}　<tspan opacity=".6">{C[n][0]}</tspan></text></g>'
        out(A[2],1620,50+290*math.ceil(len(C)/4),o,bg)
    else: print(__doc__)
if __name__=='__main__': main()
