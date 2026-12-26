"""塊の作字の見本：千秋楽・幕間・花道を SVG に書き出す。 python3 block_sample.py 出力フォルダ（要 shapely）"""
import os,sys;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../scripts"))
from block_kanji import *
g=3.4
def sen():   # 千
    k=Block(g);k.stroke([(116,15),(14,15),(14,53)],28,r=26);k.rect(0,58,116,32);k.weld(k.box(46,20,36,120));return k
def aki():   # 秋 幅160
    k=Block(g);w=20
    k.rect(0,0,67,18,(14,0,0,0));k.rect(0,22,67,20)
    k.rect(0,46,20.8,94,(20.8,0,0,0));k.rect(46.2,46,20.8,94,(0,20.8,0,0));k.weld(k.box(24.2,10,18.6,130))
    x=71;W=89;c=x+W/2
    k.rect(x,88,W,52,gap=0);t=k.box(c-12,0,24,100);k.weld(t)
    for q in(-1,1):k.weld(k.box(min(c+q*11,c+q*44),56,33,33).difference(Point(c+q*44,56).buffer(32,64)))
    k.hole(k.box(c-13,104,26,37,(13,13,0,0)))
    k.disc(x+15.2,18.6,18.6,color='d');k.disc(x+W-15.2,18.6,18.6,color='d')
    return k
def raku():  # 楽 幅148
    k=Block(g);W=148;c=W/2
    k.rect(0,84,W,20);k.rect(0,107.4,c-13-g,32.6,(32,0,0,0));k.rect(c+13+g,107.4,c-13-g,32.6,(0,32,0,0));k.weld(k.box(c-13,95,26,45))
    k.rect(c-32,12,64,68.6,(0,18,0,0));k.weld(k.box(c-32,0,26,13,(12,0,0,0)))
    k.hole(k.box(c-14,28,28,10,5));k.hole(k.box(c-14,53,28,10,5))
    for x in(18.6,W-18.6):
        for y in(18.6,61.6):k.disc(x,y,18.6,color='b')
    return k
def row(L,sp=5):
    k=Block(g);x=0
    for o in L:
        b=o.all().bounds;k.move(o,x-b[0],0);x+=b[2]-b[0]+sp
    return k
def maku():  # 幕 幅220 高236：大の払い＝左右に開いた幕（線の束）
    k=Block(4);W=220;c=W/2
    k.rect(0,12,W,20);[k.weld(k.box(x-12,0,24,46)) for x in(66,154)]
    k.rect(40,50,140,50,(22,22,0,0));k.hole(k.box(68,63,84,7,3.5));k.hole(k.box(68,81,84,7,3.5))
    k.rect(0,104,W,20)
    for s in(1,-1):
        P=[(c+s*2,150),(c+s*83,150),(c+s*83,236)];P=[(c+s*0,145),(c+s*89,145),(c+s*89,236)]
        k.stroke(P,34,r=52,color='b',lines=5,duty=.6)
    k.rect(56,176,108,19,(16,16,0,0));k.weld(k.box(56,190,22,46));k.weld(k.box(142,190,22,46));k.rect(c-13,168,26,68)
    return k
def aida():  # 間 幅220 高200
    k=Block(4);W=220;c=W/2
    for s in(0,1):
        f=lambda x,w:x if not s else W-x-w
        k.rect(f(0,30),0,30,200,gap=0);k.weld(k.box(f(0,104),0,104,86,(26,0,0,0) if not s else (0,26,0,0)))
        k.hole(k.box(f(28,54),20,54,12,(6)));k.hole(k.box(f(28,54),50,54,12,6))
        k.hole(k.box(f(30,90),86,90,120))
    k.disc(c,146,52,color='c')
    k.hole(k.box(c-28,142,56,8,4))
    return k
def hana():  # 花
    k=Block(g);W=156
    k.rect(0,12,W,22);[k.weld(k.box(x-12,0,24,46)) for x in(48,108)]
    k.rect(0,49.4,62,40,(38,0,0,0));k.weld(k.box(32,60,30,90))
    k.rect(68,49.4,30,100.6,(0,0,0,36));k.weld(k.box(68,120,88,30,(0,0,0,36)));k.weld(k.box(126,104,30,46))
    k.weld(k.box(90,74,66,24));k.weld(k.box(126,49.4,30,48.6));return k
def michi():  # 道
    k=Block(g);X=49
    k.disc(17.5,17,17,color='b');k.rect(0,38,38,13,color='b')
    k.rect(X,26,120,20);k.disc(X+30,11.4,11.4);k.disc(X+90,11.4,11.4)
    k.rect(X+8,52,104,98,(0,26,0,0));k.weld(k.box(X+34,40,24,16));[k.hole(k.box(X+31,y,58,10,5)) for y in(70,97,124)]
    return k
if __name__=='__main__':
    out=sys.argv[1] if len(sys.argv)>1 else '.'
    A=row([sen(),aki(),raku()])
    M=Block(4);M.move(maku(),0,0);M.move(aida(),0,244)
    F=Block(g);F.move(hana(),0,0);F.move(michi(),162,0);F.stroke([(181,54.4),(181,172),(900,172)],38,r=44,color='b',lines=5,duty=.6,gap=0)
    for n,k,bg,c in(('senshuraku',A,'#E8652F',{'a':'#1B1714','b':'#FFF8EC','d':'#FFD04A'}),('makuai',M,'#C3DBBC',{'a':'#12392D','b':'#12392D','c':'#D9481F'}),('hanamichi',F,'#F2F0EA',{'a':'#1B1714','b':'#D9481F'})):
        x,y,X,Y=k.report(n);m=24;v=f'{x-m} {y-m} {X-x+2*m} {Y-y+2*m}'
        open(os.path.join(out,n+'.svg'),'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{v}"><rect x="{x-m}" y="{y-m}" width="{X-x+2*m}" height="{Y-y+2*m}" fill="{bg}"/>{k.paths(c)}</svg>')
