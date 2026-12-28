# SPDX-License-Identifier: GPL-3.0-or-later
# Blender の Python 機能（bpy）を使うため、このファイルは GPL で公開する。描いた画像には及ばない
# Blender（bpy）の小道具箱：材質・形・家具。単位はメートル。x右, y奥, z上
import bpy,math,random
from mathutils import Vector
C=bpy.context;D=bpy.data
def lin(h):
    h=h.lstrip('#');v=[int(h[i:i+2],16)/255 for i in(0,2,4)]
    return tuple((c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in v)+(1,)
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
_m={}
def mat(name,col,rough=.6,kind='paint',col2=None,scale=1,emit=0,metal=0,bump=.15):
    if name in _m:return _m[name]
    m=D.materials.new(name);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;b=N['Principled BSDF']
    b.inputs['Base Color'].default_value=lin(col);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if emit: b.inputs['Emission Color'].default_value=lin(col);b.inputs['Emission Strength'].default_value=emit
    if kind in('wood','paint','cloth'):
        tc=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');n=N.new('ShaderNodeTexNoise');L.new(tc.outputs['Object'],mp.inputs[0]);L.new(mp.outputs[0],n.inputs['Vector'])
        n.inputs['Detail'].default_value=8
        if kind=='wood': mp.inputs['Scale'].default_value=(1.2*scale,14*scale,14*scale);n.inputs['Scale'].default_value=2.2;n.inputs['Distortion'].default_value=1.2
        elif kind=='cloth': n.inputs['Scale'].default_value=60*scale
        else: n.inputs['Scale'].default_value=9*scale
        r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.32;r.color_ramp.elements[1].position=.68
        r.color_ramp.elements[0].color=lin(col2 or col);r.color_ramp.elements[1].color=lin(col);L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
        bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.02;L.new(n.outputs[0],bp.inputs['Height']);L.new(bp.outputs[0],b.inputs['Normal'])
    _m[name]=m;return m
def fin(o,m,bev=0,smooth=False):
    if m:o.data.materials.clear();o.data.materials.append(m)
    if bev:
        q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=3
    if smooth:
        for p in o.data.polygons:p.use_smooth=True
    return o
def box(x,y,z,w,d,h,m,rot=(0,0,0),bev=.008):
    # x,y は中心、z は底
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z+h/2),rotation=rot);o=C.object;o.scale=(w,d,h);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return fin(o,m,bev)
def cyl(x,y,z,r,h,m,r2=None,v=40,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r if r2 is None else r2,depth=h,location=(x,y,z+h/2),rotation=rot);o=fin(C.object,m,min(.006,r/4))
    for p in o.data.polygons:p.use_smooth=len(p.vertices)==4
    return o
def rod(a,b,r,m,sq=False):
    a,b=Vector(a),Vector(b);d=b-a
    if sq: bpy.ops.mesh.primitive_cube_add(size=1,location=(a+b)/2);o=C.object;o.scale=(r*2,r*1.1,d.length)
    else: bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=r,depth=d.length,location=(a+b)/2);o=C.object
    o.rotation_euler=d.to_track_quat('Z','Y').to_euler();return fin(o,m,.004 if sq else 0,not sq)
def ball(x,y,z,r,m,s=(1,1,1),rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,radius=r,location=(x,y,z),rotation=rot);o=C.object;o.scale=s;return fin(o,m,0,True)
def ring(x,y,z,R,r,m,rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=48,location=(x,y,z),rotation=rot);return fin(C.object,m,0,True)
def letter(ch,font,x,y,z,cap,depth,mf,mb,ms):
    # 大文字1字。x は左端、y は手前の面。表・裏・側面で材質を変える。幅を返す
    cu=D.curves.new(ch,'FONT');cu.body=ch;cu.font=D.fonts.load(font,check_existing=True);cu.size=1;cu.resolution_u=16
    o=D.objects.new(ch,cu);C.collection.objects.link(o);C.view_layer.update()
    cu.body='H';C.view_layer.update();ys=[v[1] for v in o.bound_box];k=cap/(max(ys)-min(ys));cu.body=ch;C.view_layer.update()  # Hの高さで合わせる
    cu.size=k;cu.extrude=depth/2;cu.bevel_depth=.012;cu.bevel_resolution=2;o.rotation_euler=(math.pi/2,0,0);C.view_layer.update()
    xs=[v[0] for v in o.bound_box];ys=[v[1] for v in o.bound_box];w=max(xs)-min(xs)
    o.location=(x-min(xs),y+depth/2,z-(min(ys) if ch!='O' else min(ys)))
    for q in C.selected_objects:q.select_set(False)
    o.select_set(True);C.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');o=C.object
    o.data.materials.clear()
    for m in(mf,mb,ms):o.data.materials.append(m)
    for p in o.data.polygons:p.material_index=0 if p.normal.z>.9 else 1 if p.normal.z<-.9 else 2
    return w,o
def plate(pts,y,th,m,mb=None):
    # 正面から見た形（x,z の列）を厚み th の板にする
    me=D.meshes.new('pl');n=len(pts);V=[(x,y,z) for x,z in pts]+[(x,y+th,z) for x,z in pts]
    me.from_pydata(V,[],[list(range(n)),list(range(2*n-1,n-1,-1))]+[[i,(i+1)%n+0,(i+1)%n+n,i+n][::-1] for i in range(n)]);o=D.objects.new('pl',me);C.collection.objects.link(o);me.materials.append(m)
    if mb: me.materials.append(mb);me.polygons[1].material_index=1
    return o
def area(loc,to,size,e,col='#ffffff',sy=None,spread=180):
    l=D.lights.new('a','AREA');l.energy=e;l.color=lin(col)[:3];l.size=size;l.spread=math.radians(spread)
    if sy:l.shape='RECTANGLE';l.size_y=sy
    o=D.objects.new('a',l);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();C.collection.objects.link(o);return o
def spot(loc,to,e,ang=30,col='#ffffff',r=.12,blend=.25):
    l=D.lights.new('s','SPOT');l.energy=e;l.color=lin(col)[:3];l.spot_size=math.radians(ang);l.spot_blend=blend;l.shadow_soft_size=r
    o=D.objects.new('s',l);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();C.collection.objects.link(o);return o
def bulb(loc,e,col='#ffb765',r=.05):
    l=D.lights.new('p','POINT');l.energy=e;l.color=lin(col)[:3];l.shadow_soft_size=r;o=D.objects.new('p',l);o.location=loc;C.collection.objects.link(o)
def cam(loc,rot,lens,sx=0,sy=0,focus=None,f=2.8):
    c=D.cameras.new('c');c.lens=lens;c.shift_x=sx;c.shift_y=sy;o=D.objects.new('c',c);o.location=loc;o.rotation_euler=rot;C.collection.objects.link(o);C.scene.camera=o
    if focus:c.dof.use_dof=True;c.dof.focus_distance=focus;c.dof.aperture_fstop=f
def render(path,w,h,spp,exposure=0,world=(0,0,0,1),ws=0,look='AgX - Medium High Contrast',view='AgX'):
    s=C.scene;s.render.engine='CYCLES';s.cycles.samples=spp;s.cycles.use_denoising=True;s.cycles.max_bounces=6;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.05
    s.cycles.sample_clamp_indirect=6;s.render.resolution_x=w;s.render.resolution_y=h;s.view_settings.view_transform=view
    try:s.view_settings.look=look if view=='AgX' else 'None'
    except Exception as e:print(e)
    s.view_settings.exposure=exposure;W=D.worlds.new('w');s.world=W;W.use_nodes=True;b=W.node_tree.nodes['Background'];b.inputs[0].default_value=world;b.inputs[1].default_value=ws
    s.render.filepath=path;bpy.ops.render.render(write_still=True)
# ---- 家具
def chair(x,y,z,m,a=0,h=.45,bk=.48,kind=0,w=.42):
    P=[];g=[]
    def B(*q,**k):g.append(box(*q,**k))
    for i in(-1,1):
        for j in(-1,1):B(i*(w/2-.025),j*(w/2-.025),0,.035,.035,h if j<0 else h+(bk if kind!=2 else 0),m)
    B(0,0,h-.02,w,w,.04,m)
    if kind==0:B(0,w/2-.025,h+bk-.12,w,.03,.12,m);B(0,w/2-.025,h+bk-.30,w,.025,.07,m)
    if kind==1:
        for i in range(4):B(-w/2+.075+i*(w-.15)/3,w/2-.025,h,.022,.02,bk-.05,m)
        B(0,w/2-.025,h+bk-.07,w,.03,.07,m)
    return grp(g,x,y,z,a)
def grp(g,x,y,z,a=0,s=1):
    e=D.objects.new('g',None);C.collection.objects.link(e)
    for o in g:
        o.parent=e
    e.location=(x,y,z);e.rotation_euler=(0,0,math.radians(a));e.scale=(s,s,s);return e
def kettle(x,y,z,m,k,a=0,s=1):
    g=[ball(0,0,.085,.1,m,(1,1,.85)),cyl(0,0,.155,.05,.02,m),ball(0,0,.185,.016,k),ring(0,0,.17,.085,.009,k,(math.pi/2,0,0)),rod((.08,0,.07),(.165,0,.16),.014,m)];return grp(g,x,y,z,a,s)
def mug(x,y,z,m):cyl(x,y,z,.035,.08,m);ring(x+.04,y,z+.04,.022,.006,m,(math.pi/2,0,0))
def plant(x,y,z,mp,ml,s=1,n=9,seed=1):
    r=random.Random(seed);g=[cyl(0,0,0,.07,.13,mp,.095)]
    for i in range(n):
        a=i*2.4+r.random()*.4;L=.2+r.random()*.16;t=.35+r.random()*.6
        q=(math.cos(a)*math.sin(t)*L,math.sin(a)*math.sin(t)*L,.13+math.cos(t)*L);g.append(rod((0,0,.12),q,.005,ml));g.append(ball(*q,.06,ml,(1,.45,.14),(0,-(math.pi/2-t)*.5,a)))
    return grp(g,x,y,z,0,s)
def shirt(x,y,z,m,s=1,seed=0,a=0,kind='shirt'):
    if kind=='shirt':p=[(-.12,0),(-.05,-.03),(.05,-.03),(.12,0),(.33,-.14),(.26,-.27),(.17,-.2),(.18,-.62),(-.18,-.62),(-.17,-.2),(-.26,-.27),(-.33,-.14)]
    elif kind=='towel':p=[(-.2,0),(.2,0),(.2,-.62),(-.2,-.62)]
    else:p=[(-.07,0),(.07,0),(.07,-.22),(.13,-.3),(.09,-.37),(0,-.34),(-.07,-.24)]
    import bmesh
    bm=bmesh.new();f=bm.faces.new([bm.verts.new((q[0],0,q[1])) for q in p]);bmesh.ops.triangulate(bm,faces=[f]);bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=9,use_grid_fill=True)
    for v in bm.verts:v.co.y=.022*math.sin(v.co.x*22+seed)*min(1,-v.co.z*3)+.03*math.sin(v.co.z*5+seed)*min(1,-v.co.z*2)
    me=D.meshes.new('sh');bm.to_mesh(me);o=D.objects.new('sh',me);C.collection.objects.link(o);me.materials.append(m);q=o.modifiers.new('s','SOLIDIFY');q.thickness=.006
    for f in me.polygons:f.use_smooth=True
    o.location=(x,y,z);o.scale=(s,s,s);o.rotation_euler=(0,0,math.radians(a));return o
def sandbag(x,y,z,m,a=0):
    g=[ball(-.11,0,.05,.12,m,(1,.72,.45)),ball(.11,0,.05,.12,m,(1,.72,.45)),rod((-.06,0,.1),(.06,0,.1),.014,m)];return grp(g,x,y,z,a)
