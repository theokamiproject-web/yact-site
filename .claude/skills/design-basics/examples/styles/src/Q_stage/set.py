# SPDX-License-Identifier: GPL-3.0-or-later
# Blender の Python 機能（bpy）を使うため、このファイルは GPL で公開する。描いた画像には及ばない
from lib3d import *
import sys
def build(view):
    reset();R=random.Random(4);F='fonts/Rubik.ttf'
    yel=mat('yel','#FFB800',.5,'paint','#F7A900',bump=.08);ply=mat('ply','#D8AE74',.7,'wood','#B98850',.6);side=mat('side','#E2BE88',.7,'wood','#C99C60',.6)
    lum=mat('lum','#D9B27C',.7,'wood','#B98B54',1);black=mat('black','#15151A',.8);iron=mat('iron','#26272C',.4,'plain',metal=.6);white=mat('white','#F3F0E8',.6,'paint','#ECE8DE',bump=.05)
    red=mat('red','#B23A2C',.6,'paint','#9F3226');blue=mat('blue','#2E6DA4',.6,'paint','#27608F');green=mat('green','#3F8F5B',.6,'paint','#357D4E');leaf=mat('leaf','#3E8A4C',.5);pot=mat('pot','#C4633B',.8)
    navy=mat('navy','#25324F',.8,'cloth','#1E2944');cream=mat('cream','#EFE3C8',.9,'cloth','#E6D8B8');pink=mat('pink','#E58FA0',.9,'cloth','#DB8092');bag=mat('bag','#6E6A4E',.95,'cloth','#5D593F');steel=mat('steel','#C9CDD2',.25,'plain',metal=.9);carton=mat('carton','#B98F5D',.9,'paint','#AD8350')
    # 床
    for i in range(34): box(-6+i*.36,1.2,-.05,.352,7.4,.05,mat(f'fl{i%5}',['#8A6242','#80593B','#946B49','#775236','#8C6546'][i%5],.42,'wood',['#6F4C31','#67462C','#785437','#5F4029','#704E33'][i%5],.5),bev=.004)
    box(0,-2.62,-5,20,.12,4.998,mat('fascia','#101014',.9,'plain'))
    # 家：HO を2階、ME を1階に
    cap=1.9;dep=.34;Y=0
    def row(t,z,W=4.15,gap=.09):
        ws=[letter(c,F,0,0,-50,cap,dep,yel,ply,side) for c in t];tot=sum(w for w,_ in ws)+gap*(len(t)-1);k=W/tot;x=-W/2;out=[]
        for w,o in ws:
            o.scale=(k,1,1);o.location.x*=k;o.location.x+=x;o.location.z+=50+z;o.location.y+=Y;out.append((x,w*k));x+=(w+gap)*k
        return out
    z1=0.0;z2=cap+.13;a=row('ME',z1);b=row('HO',z2)
    box(0,dep/2,cap+.012,4.45,.62,.105,white);zt=z2+cap+.01
    box(0,dep/2,zt,4.45,.62,.10,white)
    # 屋根
    rh=.95;rw=2.42
    plate([(-2.05,zt+.10),(2.05,zt+.10),(0,zt+.10+rh*.99)],dep/2-.09,.18,yel,ply)
    for sg in(-1,1):
        L=math.hypot(rw,rh);o=box(sg*rw/2,dep/2,zt+.1+rh/2-.02,L,.78,.075,red,rot=(0,sg*math.atan2(rh,rw),0))
    ring(0,dep/2-.1,zt+.42,.17,.03,white,(math.pi/2,0,0));cyl(0,dep/2-.1,zt+.42-.01,.16,.02,white,rot=(math.pi/2,0,0));rod((0,dep/2-.13,zt+.42),(0,dep/2-.13,zt+.53),.009,black);rod((0,dep/2-.13,zt+.42),(.07,dep/2-.13,zt+.39),.009,black)
    box(-1.25,dep/2+.02,zt+.6,.3,.3,.42,red);box(-1.25,dep/2+.02,zt+1.0,.38,.38,.07,white)
    mx,mw=a[0];ex,ew=a[1];hx,hw=b[0];ox,ow=b[1];HOX=ox+ow/2
    # O は窓：植木鉢とカーテン
    plant(HOX-.10,Y+.12,z2+.50,pot,leaf,1.0,10,3);plant(HOX+.16,Y+.16,z2+.50,white,leaf,.7,7,5)
    # H の横木は物干し、下の空きに赤い扉
    box(hx+hw/2,Y+.2,z2,hw*.30,.05,.72,blue);ball(hx+hw*.6,Y+.165,z2+.36,.022,steel)
    box(hx+hw/2-.02,Y+.17,z2+1.105,.05,.2,.0,white) if 0 else None
    kettle(hx+hw/2,Y+.15,z2+1.215,red,black,20,1.15)
    # E は棚
    ez=[.40,1.13];bx=ex+ew*.42
    for sh,(zz,n) in enumerate(((.415,7),(1.155,6))):
        x=bx
        for i in range(n):
            w=.045+R.random()*.035;h=.17+R.random()*.09;box(x+w/2,Y+.14,zz,w,.17,h,[red,blue,white,green,navy,cream][R.randrange(6)],bev=.004);x+=w+.004
        if sh==0: mug(x+.1,Y+.12,zz,white)
        else: ball(x+.13,Y+.14,zz+.07,.07,blue);cyl(x+.13,Y+.14,zz,.04,.01,black)
    rnd=(math.pi/2,0,0)
    if view=='front':
        sky=mat('sky','#7FC0EA',.95,'paint','#74B6E3',.12,bump=.02)
        plate([(-3.55,-.02),(3.55,-.02),(3.55,7.2),(-3.55,7.2)],2.55,.03,sky);0
        cl=mat('cloud','#FFFFFF',.9,'paint','#F4F6F8',bump=.03)
        def cloud(x,z,s,y):
            pts=[]
            for (cx,cz,r,a0,a1) in((-.55,.0,.2,270,110),(-.2,.18,.3,170,50),(.22,.14,.26,130,20),(.55,.0,.2,80,-90)):
                for i in range(13):
                    t=math.radians(a0+(a1-a0)*i/12);pts.append((x+s*(cx+r*math.cos(t)),z+s*(cz+r*math.sin(t))))
            plate(pts,y,.03,cl);
            for q in(-.35,.35):rod((x+q*s,y+.015,z+.3*s),(x+q*s,y+.015,7.6),.004,white)
        cloud(-2.45,4.75,.9,1.7);cloud(2.55,3.75,.72,1.5);cloud(2.0,5.35,.6,2.0)
        # 太陽（吊り物）
        # 書割の木（つっかい棒が見える）
        def tree(x,y,s,m):
            box(x,y,0,.12*s,.04,.9*s,lum);pts=[]
            for (cx,cz,r,a0,a1) in((0,1.75,.42,150,30),(.33,1.35,.36,70,-60),(0,1.0,.34,-40,-140),(-.33,1.35,.36,240,110)):
                for i in range(13):
                    t=math.radians(a0+(a1-a0)*i/12);pts.append((x+s*(cx+r*math.cos(t)),s*(cz+r*math.sin(t))))
            plate(pts,y-.03,.04,m);rod((x,y+.03,1.0*s),(x+.05,y+.75,0),.022,lum,True);sandbag(x+.05,y+.72,.0,bag,20)
        tree(-2.62,.35,1.12,green);tree(2.72,.9,.95,mat('green2','#5BA66B',.6,'paint','#4F985F'))
        # 白いさく
        for sg in(-1,1):
            for i in range(4):
                x=sg*(2.42+i*.2);plate([(x-.06,0),(x+.06,0),(x+.06,.42),(x,.5),(x-.06,.42)],-.75,.03,white)
            for zz in(.12,.32):box(sg*2.72,-.71,zz,.82,.025,.05,white,bev=.003)
        # 食卓と、そろわない4脚
        cyl(-.05,-1.35,.0,.05,.68,white);cyl(-.05,-1.35,0,.24,.03,white);cyl(-.05,-1.35,.68,.52,.045,white,v=64)
        chair(-.95,-1.35,0,red,82,kind=0);chair(.86,-1.42,0,blue,-78,kind=1);chair(-.38,-.72,0,lum,18,kind=1,bk=.40);chair(.42,-.72,0,green,-22,kind=0,bk=.55)
        for q in((-.35,-1.45),(.25,-1.52),(-.12,-1.12),(.22,-1.15)):mug(q[0],q[1],.725,[white,red,blue,cream][int(abs(q[0]*100))%4])
        plant(-.02,-1.33,.725,blue,leaf,.8,8,9)
        # 郵便受け
        box(1.95,-1.05,0,.06,.06,.8,lum);box(1.95,-1.05,.8,.24,.34,.2,red,bev=.05)
        # 上のバトンと灯体
        rod((-4,-1.0,5.42),(4,-1.0,5.42),.03,iron)
        for x in(-2.35,-.8,.8,2.35):
            q=Vector((x*.55,0,1.6))-Vector((x,-1.0,5.2));o=cyl(0,0,0,.10,.30,iron,.13);o.location=(x,-1.0,5.2);o.rotation_euler=q.to_track_quat('Z','Y').to_euler();rod((x,-1.0,5.42),(x,-1.0,5.22),.012,iron)
        # 昼の明かり
        area((-3.6,-6.5,6.2),(0,0,1.9),1.2,820,'#fff0d6');area((4.5,-6,3.5),(0,0,2),3,150,'#cfe4ff');area((0,.9,6.4),(0,2.6,2.6),5,260,'#ffffff',.6)
        spot((-1.8,-3.6,6.0),(0,-1.2,0),420,34,'#ffe6b8',.1)
    else:
        nail=iron
        # 支木：裏へ三角に
        def brace(x,zt,out=1.25):
            rod((x,dep+.03,0),(x,dep+.03,zt),.045,lum,True);rod((x,dep+.05,zt-.12),(x,dep+out,.03),.04,lum,True);rod((x,dep,.045),(x,dep+out+.12,.045),.045,lum,True);sandbag(x,dep+out-.12,.09,bag,90+R.uniform(-15,15));sandbag(x+.02,dep+out-.38,.09,bag,80)
        for x in(-1.95,-.03,1.95):brace(x,3.1,1.35)
        for z in(1.0,2.95,3.75):box(0,dep+.035,z,4.1,.05,.09,lum,bev=.004)
        rod((-1.95,dep+.09,2.1),(-.03,dep+.09,3.7),.035,lum,True);rod((1.95,dep+.09,2.1),(-.03,dep+.09,3.7),.035,lum,True)
        # はしご
        for x in(-1.42,-1.02):rod((x,dep+.75,0),(x,dep+.12,2.35),.028,lum,True)
        for i in range(8):t=(i+.7)/8.4;rod((-1.42,dep+.75-.63*t,2.35*t),(-1.02,dep+.75-.63*t,2.35*t),.018,lum)
        # 物干しひも
        import itertools
        A=Vector((-1.95,dep+.35,2.72));B=Vector((1.95,dep+.35,2.62));P=[A.lerp(B,i/24)-Vector((0,0,.22*math.sin(math.pi*i/24))) for i in range(25)]
        for p,q in zip(P,P[1:]):rod(p,q,.006,white)
        for i,(k,m,s) in enumerate((('shirt',white,.95),('towel',pink,.8),('shirt',blue,.62),('sock',red,1),('sock',red,1),('shirt',navy,1.0),('towel',cream,.8))):
            t=[.17,.33,.47,.575,.615,.74,.90][i];p=A.lerp(B,t)-Vector((0,0,.22*math.sin(math.pi*t)));shirt(p.x,p.y,p.z,mat('sockm','#E7C04B',.9,'cloth','#DBB23B') if k=='sock' else m,s,i*1.3,R.uniform(-8,8),k)
            for q in(-.09,.09):box(p.x+q*s*(.4 if k=='sock' else 1),p.y,p.z-.02,.012,.02,.05,lum,bev=.002)
        # ちゃぶ台・座布団・湯のみ
        T=(.25,2.55);cyl(*T,.30,.52,.035,mat('chabu','#7A4A2B',.35,'wood','#5F371E'),v=64)
        for i in range(4):a=math.pi/4+i*math.pi/2;rod((T[0]+.33*math.cos(a),T[1]+.33*math.sin(a),0),(T[0]+.31*math.cos(a),T[1]+.31*math.sin(a),.3),.022,mat('chabu','#7A4A2B'))
        for i,m in enumerate((navy,pink,mat('mus','#D9A530',.9,'cloth','#C8941F'),cream)):
            a=math.radians(20+i*90);o=box(T[0]+.86*math.cos(a),T[1]+.86*math.sin(a),.0,.5,.5,.085,m,rot=(0,0,a),bev=.04)
        for i,m in enumerate((white,red,blue,cream)):a=math.radians(20+i*90);mug(T[0]+.36*math.cos(a),T[1]+.36*math.sin(a),.335,m)
        kettle(T[0],T[1],.335,steel,black,200,1.0)
        # 布団
        o=box(-1.75,2.35,.0,.95,1.75,.12,white,rot=(0,0,.10),bev=.05);o=box(-1.72,2.62,.10,1.0,1.25,.13,mat('futon','#4F86B8',.95,'cloth','#4478A8'),rot=(0,0,.13),bev=.06);box(-1.66,1.68,.12,.5,.3,.1,cream,rot=(0,0,.10),bev=.05)
        # 段ボール、炊飯器、かばん
        box(1.75,1.75,0,.5,.42,.36,carton,rot=(0,0,.15));box(1.78,1.72,.36,.4,.36,.28,carton,rot=(0,0,-.1));cyl(1.75,1.72,.64,.13,.17,white,.14);ball(1.75,1.72,.81,.13,white,(1,1,.35));box(1.75,1.86,.70,.1,.02,.05,black)
        box(2.35,2.3,0,.6,.22,.42,mat('trunk','#7B3B2A',.5,'paint','#6A3022'),rot=(0,0,-.3),bev=.03);[box(2.35+q*math.cos(-.3),2.3+q*math.sin(-.3),-.004,.05,.232,.43,black,rot=(0,0,-.3)) for q in(-.18,.18)];rod((2.27,2.32,.46),(2.43,2.27,.46),.014,black);plant(1.25,1.45,0,pot,leaf,1.25,11,4)
        # 裸電球
        cx,cy,cz=.25,2.35,2.02;rod((cx,cy,cz+.06),(cx+.1,cy-.2,6.0),.006,black);cyl(cx,cy,cz+.03,.022,.05,black);q=ball(cx,cy,cz-.02,.045,mat('bulb','#FFC57A',.3,'plain',emit=28));q.visible_shadow=False;bulb((cx,cy,cz-.02),190,'#ffb468',.045)
        # 客席（からっぽ）
        seat=mat('seat','#5C1F26',.9,'cloth','#4E181F')
        for j in range(6):
            for i in range(-9,10):
                y=-4.6-j*.95;z=-.9+j*.34;box(i*.56+(j%2)*.28,y,z,.48,.12,.62,seat,rot=(.12,0,0),bev=.05);box(i*.56+(j%2)*.28,y+.22,z+.05,.48,.4,.12,seat,bev=.04)
            box(0,-4.4-j*.95,-1.25+j*.34,12,.95,.34,black)
        area((0,-3.4,6.5),(0,-8,-.5),3,900,'#6f8fd0');spot((3.2,-6.5,6.6),(0,0,2.2),1500,44,'#7d9fe0',.3);area((-4,4.6,5.2),(0,.6,2.4),2.2,150,'#5f80c8')
if __name__=='__main__':
    import os;EX=float(os.environ.get('EX','1.5'));LK=os.environ.get('LK','AgX - Punchy')
    v,scale,spp,out=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]),sys.argv[4];build(v)
    if v=='front': cam((-1.7,-13.2,1.75),(math.pi/2,0,math.radians(-6.9)),47,0,-.112,None);render(out,round(2551*scale),round(3579*scale),spp,EX,look=LK,view='Standard')
    else: cam((1.25,7.4,1.95),(math.radians(88),0,math.radians(180-8.5)),30,0,.012,None);render(out,round(2551*scale),round(2126*scale),spp,.45)
