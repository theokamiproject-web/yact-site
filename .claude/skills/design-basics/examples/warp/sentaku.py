"""練習：架空公演『せんたく』A4チラシ。変形＝洗濯機の水、柄＝回る洗濯物
python3 sentaku.py 書体を入れたフォルダ 出力.html   （書体は scripts/jp_font.py setup で入れる）"""
import sys,os,math
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../scripts'))
import warp_text as W,pattern as P
root,dst=sys.argv[1],sys.argv[2]
NV,YE,RD,SK,WH='#14234A','#FFD02E','#F0452F','#86CDEB','#FFFFFF'
T=W.Type('dela-gothic-one',root)
CX,CY,R,RI=770,650,628,520      # 扉の中心・外の半径・ガラスの半径
# 水：題名2つ×9行を並べ、円の中心ほど強く回す。回しは0.75まで（1.15以上は服のすき間から字が拾えない）
def water():
    L=T.line('せんたくせんたく');o=''
    def f(x,y):
        r=min(1,math.hypot(x,y));a=.75*(1-r);return CX+RI*1.02*(x*math.cos(a)+y*math.sin(a)),CY+RI*1.02*(-x*math.sin(a)+y*math.cos(a))
    for r in W.rows(L,9,.16): o+=W.path(r,f)
    return o
# 扉の縁の言葉
def rim(text,at):
    L=T.line(text);C,w,h=L;r=(R+RI)/2;s=40/h;o=''
    for d in at: o+=W.path(C,lambda x,y:(lambda th,q:(CX+q*math.sin(th),CY-q*math.cos(th)))(math.radians(d)+(x-w/2)*s/r,r+20-y*s))
    return o
# 洗濯物。200×200の中に描いた形
G={'shirt':'M62 18L30 34L4 84L34 100L48 82V190H152V82L166 100L196 84L170 34L138 18Q100 46 62 18Z','sock':'M60 8H128V108Q128 124 144 132L176 148Q198 162 186 182Q176 196 150 194L84 186Q56 180 58 150Z','trunks':'M30 40H170L188 160H112L100 108L88 160H12Z',
'towel':'M28 6H172V194H28Z','dress':'M70 8L86 8Q100 34 114 8L130 8L134 74L186 190H14L66 74Z','skirt':'M58 24H142L190 176H10Z','pants':'M52 6H148L164 194H114L100 74L86 194H36Z'}
defs='';n=0
def cloth(k,pat,fg,bg,x,y,z,rot,sc=1,extra=''):
    global defs,n;n+=1
    w,h,s=P.tile(pat,fg,bg);defs+=f'<pattern id="c{n}" width="{w}" height="{h}" patternUnits="userSpaceOnUse" patternTransform="rotate({P.C[pat][2]}) scale({sc})">{s}</pattern>'
    return f'<g transform="translate({x:.0f} {y:.0f}) rotate({rot}) scale({z}) translate(-100 -100)"><path d="{G[k]}" fill="{bg}" stroke="{WH}" stroke-width="{26/z:.1f}" stroke-linejoin="round"/><path d="{G[k]}" fill="{bg}"/><path d="{G[k]}" fill="url(#c{n})" stroke="{NV}" stroke-width="{7/z:.1f}" stroke-linejoin="round"/>{extra}</g>'
orb=[('dress','花',WH,RD,1.42,.62),('towel','青海波',NV,WH,1.2,.62),('sock','水玉',NV,YE,1.2,.62),('shirt','弁慶格子',RD,WH,1.42,.55),('trunks','子持ち縞',WH,NV,1.25,.7),('skirt','山形',NV,SK,1.3,.62),('pants','市松',NV,YE,1.3,.4)]
cl=''
for i,(k,p,f,b,z,s) in enumerate(orb):
    a=math.radians(-100+i*360/7);rr=352;cl+=cloth(k,p,f,b,CX+rr*math.cos(a),CY+rr*math.sin(a),z,math.degrees(a)+90+18,s)
# 主役：柄の無い白いシャツ1枚
main=f'<g transform="translate({CX} {CY}) rotate(-14) scale(1.72) translate(-100 -104)"><path d="{G["shirt"]}" fill="{WH}" stroke="{NV}" stroke-width="5" stroke-linejoin="round"/><path d="M62 18Q100 46 138 18L118 62L100 44L82 62ZM100 44V188" fill="{WH}" stroke="{NV}" stroke-width="4" stroke-linejoin="round"/><g fill="{NV}"><circle cx="107" cy="84" r="3.2"/><circle cx="107" cy="114" r="3.2"/><circle cx="107" cy="144" r="3.2"/><circle cx="107" cy="172" r="3.2"/></g></g>'
def title(x,y,w,h):
    C,a,b=T.line('せんたく');return W.path(C,lambda p,q:(x+p/a*w,y+q/b*h))
C,a,b=T.line('せんたく');tw=1112;th=tw*b/a;ty=1452-th
svg=f'''<svg viewBox="0 0 1240 1754" width="1240" height="1754"><defs><clipPath id="g"><circle cx="{CX}" cy="{CY}" r="{RI}"/></clipPath>DEFS</defs>
<rect width="1240" height="1754" fill="{YE}"/>
<circle cx="{CX}" cy="{CY}" r="{R}" fill="{WH}" stroke="{NV}" stroke-width="8"/><path d="{rim('洗うか捨てるか',(-118,-47,24))}" fill="{NV}"/>
<g clip-path="url(#g)"><circle cx="{CX}" cy="{CY}" r="{RI}" fill="{NV}"/><path d="{water()}" fill="{SK}"/>{cl}{main}</g><circle cx="{CX}" cy="{CY}" r="{RI}" fill="none" stroke="{NV}" stroke-width="12"/>
<path d="{title(64,ty,tw,th)}" fill="{RD}" stroke="{YE}" stroke-width="30" stroke-linejoin="round" paint-order="stroke"/></svg>'''.replace('DEFS',defs)
fs=os.path.relpath(f'{root}/node_modules/@fontsource',os.path.dirname(os.path.abspath(dst)))
open(dst,'w').write(f'''<meta charset="utf-8"><link rel="stylesheet" href="{fs}/zen-kaku-gothic-new/900.css"><link rel="stylesheet" href="{fs}/zen-kaku-gothic-new/700.css"><link rel="stylesheet" href="{fs}/dela-gothic-one/400.css">
<style>*{{margin:0;box-sizing:border-box}}body{{width:1240px;height:1754px;position:relative;color:{NV};font:700 24px/1.6 "Zen Kaku Gothic New";overflow:hidden}}svg{{position:absolute;inset:0}}div{{position:absolute}}b{{font:400 74px/1 "Dela Gothic One";display:block}}i{{font:900 30px/1 "Zen Kaku Gothic New";font-style:normal}}</style>{svg}
<div style="left:64px;top:1492px"><b>5.21<i>金</i>—23<i>日</i></b><p style="font-size:30px;font-weight:900;margin-top:16px;line-height:1.3">みなと町倉庫　2027年</p><p style="font-size:19px;margin-top:22px;line-height:1.3">練習用につくった架空の公演です</p></div>
<div style="left:664px;top:1488px;width:512px"><p style="font-size:25px;line-height:1.55">深夜のコインランドリー。<br>乾くまでの四十分で、三人は<br>一枚のシャツの行き先を決める。</p><p style="margin-top:14px;font-size:22px;line-height:1.5">21日 19:00／22日 14:00・19:00／23日 14:00<br>一般 3,000円　25歳以下 1,500円</p></div>''')
