import bpy, bmesh, math, random, os, sys
from mathutils import Vector, Quaternion, Matrix
from mathutils.bvhtree import BVHTree
from pathlib import Path
from collections import defaultdict
from math import sin,cos,pi,sqrt
P=Path(__file__).parent
random.seed(32)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.unit_settings.system='METRIC'
materials={}
def srgb(c):
    return tuple(((v/255+0.055)/1.055)**2.4 if v/255>.04045 else v/255/12.92 for v in c)
def mat(name, rgb=None, rough=.78, metal=0, opacity=1, emission=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    nd=m.node_tree.nodes;bs=nd.get('Principled BSDF');bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
    f=P/'textures'/(name+'.jpg')
    if f.exists():
        t=nd.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(f),check_existing=True);t.image.pack();t.interpolation='Linear'
        m.node_tree.links.new(t.outputs['Color'],bs.inputs['Base Color'])
        c=tuple(t.image.pixels[0:3])
    else:c=srgb(rgb or (170,170,170));bs.inputs['Base Color'].default_value=(*c,1)
    m.diffuse_color=(*c,1)
    if opacity<1:
        bs.inputs['Alpha'].default_value=opacity;m.surface_render_method='DITHERED'
    if emission:
        bs.inputs['Emission Color'].default_value=(*c,1);bs.inputs['Emission Strength'].default_value=emission
    materials[name]=m;return m
for f in (P/'textures').glob('*.jpg'):
    nm=f.stem
    mat(nm,rough=.95 if nm in ('sofa','sofalight','pillow','throw','rug','rugborder','duvet','linen') else .7 if nm.startswith('floor') or nm in ('wood','wood2','wood3','darkwood','goldwood') else .82)
mat('steel',(137,147,147),.34,.68);mat('blackmetal',(54,64,63),.39,.58);mat('bronze',(182,140,68),.34,.67)
mat('glass',(151,183,193),.17,.04,.26);mat('garageglass',(145,168,173),.23,.10)
mat('darkglass',(31,42,45),.21,.12);mat('rubber',(46,48,46),.92);mat('ceramic',(231,229,222),.32)
mat('lampglow',(255,223,159),.44,0,1,.45);mat('wine',(132,75,64),.8);mat('bookblue',(85,118,132),.9)
mat('paper',(241,232,210),.88);mat('yellow',(206,168,88),.65);mat('green',(88,118,85),.72)
def conv(v):return (v[0],-v[2],v[1])
root=bpy.data.objects.new('Home3_Blender',None);S.collection.objects.link(root)
def empty(name,position=(0,0,0)):
    o=bpy.data.objects.new(name,None);S.collection.objects.link(o);o.parent=root;o.location=conv(position);return o
STATIC=empty('Static shell and furnishings');FRONT=empty('Door_0',(3.285,.24,5.2));GARAGE=empty('Door_1',(7.095,.24,5.18));BATH=empty('Door_2',(.5,.24,1.98));BED=empty('Door_3',(5.19,.24,2.22))
groups=[STATIC,FRONT,GARAGE,BATH,BED]
def setuv(mesh,scale=1.0,offset=(0,0)):
    uv=mesh.uv_layers.new(name='UVMap')
    for p in mesh.polygons:
        n=p.normal;axis=max(range(3),key=lambda j:abs(n[j]));a,b=[i for i in [0,1,2] if i!=axis]
        for li in p.loop_indices:
            co=mesh.vertices[mesh.loops[li].vertex_index].co;uv.data[li].uv=((co[a]*scale+offset[0]),(co[b]*scale+offset[1]))
def obj(name,me,loc,mt,group=STATIC,rot=(0,0,0),scale=(1,1,1),uvscale=1,smooth=False):
    o=bpy.data.objects.new(name,me);S.collection.objects.link(o);o.parent=group
    o.location=Vector(conv(loc))-group.location
    o.rotation_mode='QUATERNION'
    o.rotation_quaternion=Quaternion((0,0,1),rot[1])@Quaternion((0,-1,0),rot[2])@Quaternion((1,0,0),rot[0])
    o.scale=conv((scale[0],scale[1],-scale[2]))
    if not me.uv_layers:setuv(me,uvscale,(random.random(),random.random()))
    if mt:me.materials.append(materials[mt])
    if smooth:
        for f in me.polygons:f.use_smooth=True
    return o
def box(name,loc,dim,mt,bevel=.012,group=STATIC,rot=(0,0,0),smooth=False,seg=1,uvscale=1):
    w,h,d=dim
    if min(w,h,d)<=.00001:return
    bx,by,bz=w/2,d/2,h/2
    verts=[(-bx,-by,-bz),(bx,-by,-bz),(bx,by,-bz),(-bx,by,-bz),(-bx,-by,bz),(bx,-by,bz),(bx,by,bz),(-bx,by,bz)]
    faces=[(3,2,1,0),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)]
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    if bevel:
        bm=bmesh.new();bm.from_mesh(me);rad=min(bevel,w*.23,h*.23,d*.23)
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=rad,segments=seg,affect='EDGES',profile=.5)
        bm.normal_update();bm.to_mesh(me);bm.free();me.update()
    return obj(name,me,loc,mt,group,rot,uvscale=uvscale,smooth=smooth)
def cylinder(name,loc,r,h,mt,group=STATIC,r2=None,rot=(0,0,0),n=14):
    bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=h);bm.normal_update()
    me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();return obj(name,me,loc,mt,group,rot,smooth=True,uvscale=2)
def ellipsoid(name,loc,radii,mt,group=STATIC,rot=(0,0,0),sub=2):
    bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1);bm.normal_update()
    for v in bm.verts:v.co.x*=radii[0];v.co.y*=radii[2];v.co.z*=radii[1]
    me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();return obj(name,me,loc,mt,group,rot,smooth=True)
def tube(name,pts,radius,mt,group=STATIC,segments=10):
    # Böjt rör med lokalt orienterade ringar.
    vs=[];fs=[]
    for j,p in enumerate(pts):
        tangent=Vector(pts[min(j+1,len(pts)-1)])-Vector(pts[max(0,j-1)]);tangent.normalize();a=tangent.cross(Vector((1,0,0)))
        if a.length<.05:a=tangent.cross(Vector((0,0,1)))
        a.normalize();b=tangent.cross(a)
        for k in range(segments):
            v=Vector(p)+radius*(cos(k*2*pi/segments)*a+sin(k*2*pi/segments)*b);vs.append(conv(v))
    for j in range(len(pts)-1):
        for k in range(segments):
            n=(k+1)%segments;fs.append((j*segments+k,j*segments+n,(j+1)*segments+n,(j+1)*segments+k))
    me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);me.update()
    o=obj(name,me,(0,0,0),mt,group,smooth=True);return o
G=.24;W=6.8;D=5.2;H=2.55;E=G+H
# Grund med förskjutna betongblock.
def foundation(x,z,w,d):
    box('Foundation',(x+w/2,G/2,z+d/2),(w+.11,G,d+.11),'foundation3',.012)
    for axis in ['x','z']:
        fixed=[z,z+d] if axis=='x' else [x,x+w];start=x if axis=='x' else z;L=w if axis=='x' else d
        for sign,fix in zip([-1,1],fixed):
            for j in range(math.ceil(L/.52)):
                a=start+j*.52;b=min(start+L,a+.52);c=(a+b)/2
                loc=(c,.124,fix+sign*.068) if axis=='x' else (fix+sign*.068,.124,c)
                dim=(b-a-.012,.216,.06) if axis=='x' else (.06,.216,b-a-.012)
                box('Stone block',loc,dim,['foundation1','foundation2','foundation3'][j%3],.012)
foundation(0,0,W,D);foundation(W,1.28,3.25,3.9)
# Öppningar matchar spelets navigering, även garagepassagen.
def opening(u,width,lo=.85,hi=2.03,typ='window'):return (u-width/2,u+width/2,lo,hi,typ)
def piece(axis,fix,u,y,w,h,t,mt,offset=0,bev=.008):
    return box('Wall element',(u,G+y,fix+offset) if axis=='x' else (fix+offset,G+y,u),(w,h,t) if axis=='x' else (t,h,w),mt,bev)
def spans(a,b,holes):
    cuts=sorted(set([a,b]+[max(a,min(b,v)) for o in holes for v in o[:2]]))
    return [(x,y) for x,y in zip(cuts,cuts[1:]) if y-x>1e-5 and not any(o[0]<(x+y)/2<o[1] for o in holes)]
def wall(axis,fix,a,b,h,holes,sign,outer='clapboard',interior='plaster'):
    ys=sorted(set([0,h]+[v for o in holes for v in o[2:4] if 0<v<h]))
    for lo,hi in zip(ys,ys[1:]):
        y=(lo+hi)/2
        for x,q in spans(a,b,[o for o in holes if o[2]<y<o[3]]):
            piece(axis,fix,(x+q)/2,y,q-x,hi-lo,.14,interior,-sign*.01,0)
    # Individuella fasadbrädor med fasade kanter, varierad tjocklek, skarvar och träådring.
    pitch=.185
    for j in range(math.ceil(h/pitch)):
        lo=j*pitch;hi=min(h,lo+pitch);cuts=sorted(set([lo,hi]+[v for o in holes for v in o[2:4] if lo<v<hi]))
        for y0,y1 in zip(cuts,cuts[1:]):
            y=(y0+y1)/2
            for x,q in spans(a,b,[o for o in holes if o[2]<y<o[3]]):
                ma=(['garage','garage2'][j%2] if outer=='garage' else ['clapboard','clapboard2','clapboard3','clapboard4'][[0,1,0,3,2,1][j%6]])
                piece(axis,fix,(x+q)/2,y,q-x-.002,y1-y0-.004,.047,ma,sign*.091,.007)
                if abs(y0-lo)<.001:piece(axis,fix,(x+q)/2,y0+.009,q-x,.018,.025,'clapboard3',sign*.117,.004)
    # Taklist och socklar, avskurna runt öppningar.
    piece(axis,fix,(a+b)/2,h-.055,b-a,.11,.08,'cream',sign*.115)
    for x,q in spans(a,b,[o for o in holes if o[2]==0]):
        piece(axis,fix,(x+q)/2,.063,q-x,.126,.05,'creamshade',-sign*.10)
        piece(axis,fix,(x+q)/2,.07,q-x,.14,.065,'creamshade',sign*.115)
    for o in holes:
        x,q,lo,hi,typ=o
        if typ=='window':window(axis,fix,x,q,lo,hi,sign,outer!='garage' and fix==D)
        else:
            for z in [x-.055,q+.055]:piece(axis,fix,z,hi/2,.12,hi+.09,.21,'cream',sign*.02,.014)
            piece(axis,fix,(x+q)/2,hi+.045,q-x+.22,.12,.21,'cream',sign*.02,.012)
def window(axis,fix,a,b,lo,hi,sign,shutters=False):
    u=(a+b)/2;hh=hi-lo;ww=b-a
    # Djup fönsternisch, karm, båge och tunt genomsiktligt glas.
    for sg in [-1,1]:
        off=sg*.13
        for p in [a-.035,b+.035]:piece(axis,fix,p,(lo+hi)/2,.094,hh+.14,.065,'cream',off,.011)
        for py in [lo-.035,hi+.035]:piece(axis,fix,u,py,ww+.16,.095,.075,'cream',off,.011)
        piece(axis,fix,u,(lo+hi)/2,ww-.05,.051,.041,'cream',off,.009)
        piece(axis,fix,u,(lo+hi)/2,.055,hh-.04,.041,'cream',off,.009)
        piece(axis,fix,u,lo-.105,ww+.22,.07,.19,'creamshade',off,.012)
    piece(axis,fix,u,(lo+hi)/2,ww-.08,hh-.08,.018,'glass',0,.002)
    if shutters:
        for px in [a-.24,b+.24]:
            piece(axis,fix,px,(lo+hi)/2,.30,hh+.09,.07,'shutter',sign*.175,.01)
            for py in [lo+.11,hi-.11]:piece(axis,fix,px,py,.30,.055,.045,'shutter2',sign*.219)
            for j in range(7):
                py=lo+.1+(hi-lo-.2)*j/6
                piece(axis,fix,px,py,.245,.068,.025,'shutter',sign*.218)
# Husets skal.
wall('x',D,0,W,H,[opening(1.30,1.05),opening(5.64,1.05),opening(3.75,.93,0,2.09,'door')],1)
wall('x',0,0,W,H,[opening(W*.25,1.18,.82,1.98),opening(W*.72,1.25,.84,2.01)],-1)
wall('z',0,0,D,H,[opening(D*.28,.98),opening(D*.75,.98)],-1)
wall('z',W,0,D,H,[opening(D*.29,1.02),opening(3.35,.94,0,2.10,'passage')],1)
for x in [0,W]:
    for z in [0,D]:box('Corner board',(x,G+H/2,z),(.165,H,.17),'cream',.012)
# Garagets väggar med passage till huvudhuset.
wall('x',5.18,W,10.05,2.4,[opening(8.425,2.66,0,2.07,'garage')],1,'garage','garagewall')
wall('x',1.28,W,10.05,2.4,[opening(8.425,1.0,.75,2.03)],-1,'garage','garagewall')
wall('z',10.05,1.28,5.18,2.4,[opening(3.23,.80,.62,1.95)],1,'garage','garagewall')
for z in [1.28,5.18]:box('Garage corner',(10.05,G+1.2,z),(.16,2.4,.16),'cream',.012)
# Gavel och tak med nock längs x-axeln; skifferpannor med profil och textur.
def beam_between(name,a,b,width,depth,mt,group=STATIC):
    v=Vector(b)-Vector(a);c=(Vector(a)+Vector(b))*.5
    o=box(name,tuple(c),(width,v.length,depth),mt,.01,group)
    o.rotation_mode='QUATERNION';o.rotation_quaternion=Vector(conv(v)).to_track_quat('Z','Y')
    return o
def gable(side):
    # Sammanhängande triangulär gavel fyller gliporna under vindskivan.
    v=[(side-.065,E-.045,0),(side-.065,E-.045,D),(side-.065,E+1.8,D/2),(side+.065,E-.045,0),(side+.065,E-.045,D),(side+.065,E+1.8,D/2)]
    me=bpy.data.meshes.new('Continuous gable backing');me.from_pydata([conv(q) for q in v],[],[(0,1,2),(5,4,3),(0,3,4,1),(1,4,5,2),(2,5,3,0)]);me.update()
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(me);bm.free();me.update()
    obj('Continuous gable backing',me,(0,0,0),'clapboard3')
    for j in range(math.ceil(1.8/.185)):
        lo=j*.185;hi=min(1.8,lo+.18);width=D*(1-hi/1.8)
        if width>.005:piece('z',side,D/2,H+(lo+hi)/2,width,hi-lo,.16,['clapboard','clapboard2','clapboard3'][j%3],-.025 if side==0 else .025,.008)
gable(0);gable(W)
def roof_pitch(x0,z0,w,d,eave,rise,axis='x',slate=True,over=.28):
    half=(d if axis=='x' else w)/2;angle=math.atan2(rise,half);run=half+over;L=math.hypot(run,run*math.tan(angle));length=(w if axis=='x' else d)+over*2
    for sg in [-1,1]:
        cx=x0+w/2+(sg*run/2 if axis=='z' else 0);cz=z0+d/2+(sg*run/2 if axis=='x' else 0);cy=eave+rise-run/2*math.tan(angle)
        rt=(sg*angle,0,0) if axis=='x' else (0,0,-sg*angle)
        box('Roof substrate',(cx,cy,cz),(length,.13,L) if axis=='x' else (L,.13,length),'slate1',.018,rot=rt)
        rows=math.ceil(L/.34);pitch=L/rows
        for j in range(rows):
            t=(j+.5)*pitch;distance=t*cos(angle)
            yy=eave+rise-t*sin(angle)+.102
            for k in range(-1,math.ceil(length/.42)+1):
                a=max(-length/2,-length/2+k*.42+(j%2)*.21);b=min(length/2,-length/2+(k+1)*.42+(j%2)*.21)
                if b-a<.025:continue
                q=(a+b)/2
                pos=(x0+w/2+(q if axis=='x' else sg*distance),yy,z0+d/2+(sg*distance if axis=='x' else q))
                box('Slate tile',pos,(b-a-.012,.046,pitch-.012) if axis=='x' else (pitch-.012,.046,b-a-.012),['slate1','slate2','slate3','slate4'][(j*11+k*5)%4],0,rot=rt)
        for end in [-1,1]:
            box('Fascia',(cx+(end*length/2 if axis=='x' else 0),cy-.025,cz+(end*length/2 if axis=='z' else 0)),(.12,.19,L) if axis=='x' else (L,.19,.12),'cream',.016,rot=rt)
        # Horisontell takfot och halvrund hängränna.
        ex=x0+w/2+(sg*run if axis=='z' else 0);ez=z0+d/2+(sg*run if axis=='x' else 0);ey=eave-over*math.tan(angle)-.11
        box('Soffit',(ex,ey-.045,ez),(length,.09,.20) if axis=='x' else (.20,.09,length),'creamshade',.012)
        box('Gutter lip',(ex,ey+.03,ez),(length,.07,.13) if axis=='x' else (.13,.07,length),'blackmetal',.02)
        cylinder('Round gutter',(ex,ey-.005,ez),.068,length,'blackmetal',rot=(0,0,pi/2) if axis=='x' else (pi/2,0,0),n=12)
    box('Rounded ridge',(x0+w/2,eave+rise+.09,z0+d/2),(length,.13,.16) if axis=='x' else (.16,.13,length),'slate1',.05,seg=2)
roof_pitch(0,0,W,D,E,1.80)
# Bandtäckt plåttak på garaget.
drop=.43;run=3.9+.43;ang=math.atan2(drop,3.9);center=(W+1.625,G+2.4+.22,3.23)
box('Garage roof',center,(3.67,.14,run),'slate2',.015,rot=(ang,0,0))
for i in range(8):
    x=W-.15+i*.51
    box('Folded zinc seam',(x,center[1]+.085,center[2]),(.038,.047,run-.07),'slate1',.010,rot=(ang,0,0))
box('Garage fascia',(W+1.625,G+2.40-.02,5.39),(3.68,.17,.12),'cream',.016)
# Tät anslutning mellan garagets tak och vägg, inte en öppen takfot.
# Samma fotavtryck, dörrar, öppningar och taklutning behålls.
def underside(z):
    return center[1]-(z-center[2])*math.tan(ang)-.07/math.cos(ang)
def roof_join_top(z):
    return underside(z)+.028 # 28 mm overlap to eliminate daylight cracks
def wedge_side(name,x,z0,z1,bottom,thickness,mt,max_top=None):
    top0=roof_join_top(z0);top1=roof_join_top(z1)
    if max_top is not None:
        top0=min(top0,max_top);top1=min(top1,max_top)
    if top0<=bottom:return
    # Kapa där taklutningen möter den nedre linjen.
    if top1<bottom:
        z1=z0+(z1-z0)*(top0-bottom)/(top0-top1);top1=bottom
    vs=[(x-thickness/2,bottom,z0),(x-thickness/2,bottom,z1),(x-thickness/2,top1,z1),(x-thickness/2,top0,z0),
        (x+thickness/2,bottom,z0),(x+thickness/2,bottom,z1),(x+thickness/2,top1,z1),(x+thickness/2,top0,z0)]
    faces=[(0,1,2,3),(7,6,5,4),(0,4,5,1),(3,2,6,7),(0,3,7,4),(1,5,6,2)]
    me=bpy.data.meshes.new(name);me.from_pydata([conv(v) for v in vs],[],faces);me.update()
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.0001);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(me);bm.free();me.update()
    return obj(name,me,(0,0,0),mt,uvscale=1)
# Bakvägg vid hög takfot: kapa väggskivan till takets undersida och fortsätt panelen.
walltop=G+2.4
rear_top=roof_join_top(1.28)
box('Garage rear roof infill',(8.425,(walltop-.045+rear_top)/2,1.28),(3.25,rear_top-walltop+.045,.16),'garagewall',.004)
for j in range(math.ceil((rear_top-walltop)/.185)):
    lo=walltop+j*.185;hi=min(rear_top,lo+.18)
    if hi>lo:box('Garage rear upper clapboard',(8.425,(lo+hi)/2,1.28-.098),(3.25,hi-lo,.049),['garage','garage2'][j%2],.004)
# Snedkapad sidovägg med väggskiva och panel, överlappande befintlig vägg.
wedge_side('Garage side roof infill',10.05,1.28,5.18,walltop-.045,.16,'garagewall')
wedge_side('Garage shared-wall roof infill',W+.065,1.28,5.18,walltop-.045,.14,'garagewall')
for j in range(math.ceil((rear_top-walltop)/.185)):
    lo=walltop+j*.185;hi=lo+.182
    # Panelraden slutar där den plana överkanten möter taket.
    # Den sneda överkanten har en sammanhängande väggskiva bakom.
    if roof_join_top(1.28)<=lo:continue
    zflat=min(5.18,1.28+(rear_top-hi)/math.tan(ang))
    if zflat>1.28:
        box('Garage upper clapboard straight',(10.148,(lo+hi)/2,(1.28+zflat)/2),(.048,hi-lo,zflat-1.28),['garage','garage2'][j%2],.004)
    wedge_side('Garage upper clapboard raked',10.148,max(1.28,zflat),5.18,lo,.048,['garage','garage2'][j%2],hi)
# Vindskivan följer taklutningen, bakre takfoten tätas.
for x in [W-.14,10.22]:
    box('Garage rake trim',(x,center[1]-.027,center[2]),(.115,.19,run),'cream',.010,rot=(ang,0,0))
box('Garage rear fascia',(8.425,underside(1.08)+.065,1.08),(3.68,.17,.125),'cream',.012)
box('Garage finished plywood ceiling',(8.425,center[1]-.087,center[2]),(3.28,.036,3.94),'garagewall',.003,rot=(ang,0,0))
# Skorstenens murverk, avtäckning och rökrör.
cx=4.75;cz=1.98;top=E+1.8+.15
for j in range(7):
    y=E+1.03+j*.16
    for k in range(2):
        box('Chimney brick',(cx+(k-.5)*.29,y,cz),(.279,.15,.57),['brick1','brick2','brick3'][(j+k)%3],.009)
box('Chimney cap',(cx,top+.035,cz),(.75,.11,.76),'foundation1',.02)
for dx in [-.17,.17]:
    cylinder('Terracotta flue',(cx+dx,top+.21,cz),.115,.26,'terracotta',r2=.10)
    cylinder('Flue lip',(cx+dx,top+.335,cz),.133,.06,'terracotta')
# Stuprör med rund profil och böjar.
for x in [.07,W-.07]:
    tube('Rainwater downpipe',[(x,E-.18,D+.26),(x,E-.27,D+.22),(x,E-.40,D+.14),(x,.48,D+.14),(x,.19,D+.16),(x,.12,D+.34)],.046,'blackmetal')
    for y in [.65,1.55,2.40]:cylinder('Pipe strap',(x,y,D+.14),.054,.035,'steel')
# Entré med trästolpar, tvärbalk, stentrappa och entrétak.
px=3.75;pz=D+.92
box('Porch platform',(px,.18,D+.53),(1.72,.16,1.08),'wood',.025)
for j in range(3):
    zz=D+1.02+j*.16;box('Porch stone step',(px,.055+(2-j)*.037,zz),(1.76,.11+(2-j)*.074,.34),'foundation2',.022,seg=2)
for sg in [-1,1]:
    x=px+sg*.76
    box('Porch post',(x,G+1.12,pz),(.145,2.24,.145),'cream',.018,seg=2)
    box('Post plinth',(x,G+.07,pz),(.205,.14,.205),'creamshade',.015)
    box('Post capital',(x,G+2.13,pz),(.20,.15,.20),'creamshade',.015)
    beam_between('Porch knee brace',(x,G+1.79,pz),(x-sg*.32,G+2.13,pz),.105,.105,'cream')
box('Porch cross beam',(px,G+2.20,pz),(1.78,.17,.18),'cream',.016)
roof_pitch(px-.88,D-.09,1.76,1.12,G+2.25,.50,axis='z',over=.13)
for sg in [-1,1]:beam_between('Gable truss',(px+sg*.79,G+2.30,D+1.17),(px,G+2.77,D+1.17),.085,.095,'creamshade')
beam_between('King post',(px,G+2.30,D+1.17),(px,G+2.77,D+1.17),.084,.095,'creamshade')
box('Door mat',(px,G+.027,D+.63),(.60,.028,.37),'rugborder',.012)
# Dörrbladens pivot följer spelmodellens gångjärn; garageporten skalas som tidigare.
def doorleaf(group,a,fix,width,height,col,garage=False):
    X=a+width/2;z=fix
    box('Door core',(X,G+height/2,z),(width-.032,height,.088),col,.018,group,seg=2)
    if garage:
        for j in range(8):
            xx=a+(j+.5)*width/8
            box('Garage stile',(xx,G+height*.48,z+.059),(width/8-.018,height-.125,.035),'wood2',.012,group)
            box('Garage upper glazing',(xx,G+height-.32,z+.080),(width/8-.048,.31,.025),'garageglass',.009,group)
        for sg in [-1,1]:
            for y in [.35,1.48]:
                box('Hinge hardware',(X+sg*width*.36,G+y,z+.091),(.18,.055,.032),'blackmetal',.009,group)
            box('Garage pull',(X+sg*.11,G+1.02,z+.087),(.045,.22,.07),'blackmetal',.015,group,seg=2)
    else:
        for sg in [-1,1]:
            for yy,hh in [(.53,.67),(1.36,.62)]:
                box('Inset panel',(X,G+yy,z+sg*.052),(width-.25,hh,.023),'door2' if group==FRONT else 'wood3',.014,group)
                box('Raised panel',(X,G+yy,z+sg*.068),(width-.34,hh-.11,.035),col,.023,group)
            if group==FRONT:
                box('Diamond light rim',(X,G+height-.47,z+sg*.080),(.28,.28,.036),'cream',.015,group,rot=(0,0,pi/4))
                box('Diamond glazing',(X,G+height-.47,z+sg*.102),(.215,.215,.022),'garageglass',.009,group,rot=(0,0,pi/4))
            box('Handle backing',(a+width-.14,G+1.00,z+sg*.078),(.075,.19,.028),'bronze',.01,group)
            box('Lever handle',(a+width-.14,G+1.03,z+sg*.116),(.12,.035,.057),'bronze',.015,group,seg=2)
doorleaf(FRONT,3.285,5.2,.93,2.09,'door');doorleaf(GARAGE,7.095,5.18,2.66,2.07,'wood',True)
doorleaf(BATH,.5,1.98,.86,2.03,'wood2');doorleaf(BED,5.19,2.22,.86,2.03,'wood2')
# Entrélykta med ram, kåpa och glas.
lx=4.53;ly=G+1.56;lz=D+.23
box('Lantern mount',(lx,ly,lz-.08),(.11,.23,.08),'blackmetal',.015)
box('Warm frosted lantern',(lx,ly,lz),(.15,.23,.145),'lampglow',.018,seg=2)
for dx in [-.092,.092]:
    for dz in [-.088,.088]:box('Lantern frame',(lx+dx,ly,lz+dz),(.023,.28,.023),'blackmetal',.006)
cylinder('Lantern cap',(lx,ly+.19,lz),.15,.095,'blackmetal',r2=.035,n=4,rot=(0,pi/4,0));box('Lantern base',(lx,ly-.16,lz),(.21,.045,.20),'blackmetal',.009)
# Planteringar intill väggen med blomklasar, blad, jord och terrakotta.
def plant(x,y,z,sz=1,seed=0):
    rng=random.Random(seed)
    for j in range(6):
        a=j*2*pi/6+rng.random()*.4;rr=.10*sz
        ellipsoid('Leaf',(x+cos(a)*rr,y+(.09+rng.random()*.04)*sz,z+sin(a)*rr),(.12*sz,.047*sz,.054*sz),['green1','green2','green3'][j%3],rot=(0,a,.25),sub=2)
    for j in range(3):
        a=j*2*pi/3+rng.random()*.3;fx=x+.055*sz*cos(a);fz=z+.055*sz*sin(a);fy=y+.19*sz+rng.random()*.06*sz
        for k in range(5):
            phi=k*2*pi/5;ellipsoid('Flower petal',(fx+.037*sz*cos(phi),fy+.035*sz*sin(phi),fz+.03*sz),(.043*sz,.027*sz,.025*sz),'petal1' if seed%2 else 'petal2',rot=(0,0,phi),sub=1)
        ellipsoid('Flower centre',(fx,fy,fz+.045*sz),(.022*sz,.023*sz,.018*sz),'petal3',sub=1)
def planter(x,y,z,width):
    box('Planter trough',(x,y,z),(width,.20,.31),'wood3',.02)
    box('Potting soil',(x,y+.10,z),(width-.07,.023,.24),'soil',.003)
    for sg in [-1,1]:box('Planter rail',(x,y+.11,z+sg*.161),(width+.04,.05,.037),'wood2',.009)
    for j in range(5):plant(x+(j-2)*width*.177,y+.11,z,.82,j+int(x*7))
for x in [1.3,5.64]:planter(x,G+.69,D+.21,.96)
planter(1.3,.12,D+.53,2.03)
for i,x in enumerate([2.84,4.92]):
    cylinder('Terracotta pot',(x,.18,D+.83),.148,.35,'terracotta',r2=.20,n=16)
    cylinder('Pot rim',(x,.34,D+.83),.205,.07,'terracotta',n=16)
    cylinder('Pot soil',(x,.375,D+.83),.16,.025,'soil');plant(x,.38,D+.83,1.26,i+8)
# Vedstapel med ändträ och varierande barknyanser.
for row in range(3):
    for j in range(4-row):
        x=6.98+(j-(3-row)/2)*.195;y=.10+row*.175;z=5.49
        cylinder('Split log',(x,y,z),.092,.43,'darkwood',rot=(pi/2,0,0),n=10)
        cylinder('Exposed end grain',(x,y,z+.218),.081,.02,'goldwood',rot=(pi/2,0,0),n=12)
        cylinder('Growth ring',(x,y,z+.230),.045,.008,'wood2',rot=(pi/2,0,0),n=12)
# Innergolv med förskjutna parkettskarvar.
def floor(x,z,w,d,garage=False):
    box('Floor base',(x+w/2,G-.071,z+d/2),(w,.14,d),'foundation3' if garage else 'darkwood',0)
    if garage:
        box('Garage concrete',(x+w/2,G+.008,z+d/2),(w,.035,d),'foundation2',0)
    else:
        for j in range(math.ceil(w/.235)):
            a=x+j*.235;b=min(x+w,a+.235)
            for k in range(-1,math.ceil(d/1.05)+1):
                za=max(z,z+k*1.05+(j%3)*.35);zb=min(z+d,z+(k+1)*1.05+(j%3)*.35)
                if zb-za<.011:continue
                box('Oak floor board',((a+b)/2,G+.009,(za+zb)/2),(b-a-.004,.018,zb-za-.006),['floor1','floor2','floor3','floor4'][(j*7+k*3)%4],0)
floor(0,0,W,D);floor(W,1.28,3.25,3.9,True)
def partition(axis,fix,a,b,door=None):
    holes=[(door-.43,door+.43,0,2.03,'door')] if door is not None else []
    for x,q in spans(a,b,holes):
        piece(axis,fix,(x+q)/2,H/2,q-x,H,.13,'accentwall' if axis=='x' and fix==2.22 else 'plaster',0,0)
        for sg in [-1,1]:piece(axis,fix,(x+q)/2,.055,q-x,.11,.035,'creamshade',sg*.08,.006)
    if door is not None:
        piece(axis,fix,door,(2.03+H)/2,.86,H-2.03,.13,'plaster',0,0)
        for q in [door-.48,door+.48]:piece(axis,fix,q,1.035,.10,2.07,.21,'cream',0,.012)
        piece(axis,fix,door,2.08,.96,.10,.21,'cream',0,.012)
partition('z',1.80,0,1.98);partition('x',1.98,0,1.80,.93);partition('x',2.22,3.88,W,5.62);partition('z',3.88,0,2.22)
box('Ceiling',(W/2,E-.055,D/2),(W,.10,D),'plaster',0)
# Taklist runt rummen.
for side in [0,D]:box('Ceiling cornice',(W/2,E-.11,side+(.09 if side==0 else -.09)),(W,.09,.10),'creamshade',.015)
for side in [0,W]:box('Ceiling cornice',(side+(.09 if side==0 else -.09),E-.11,D/2),(.10,.09,D),'creamshade',.015)
# Möblerna anpassas till befintliga kollisionsvolymer.
def furniture_box(name,x,y,z,w,h,d,m,rad=.035,seg=2):return box(name,(x,G+y,z),(w,h,d),m,rad,smooth=True,seg=seg)
def rug(x,z,w,d,c='rug'):
    furniture_box('Woven carpet',x,.031,z,w,.032,d,'rugborder',.009)
    furniture_box('Woven field',x,.052,z,w-.125,.013,d-.125,c,.004)
    for j in range(14):
        xx=x+(j-6.5)*w/15
        for sg in [-1,1]:furniture_box('Fringe',xx,.027,z+sg*d/2,.028,.012,.075,'linen',.003,1)
def table(x,z,w,d,height=.72):
    furniture_box('Solid oak top',x,height,z,w,.09,d,'wood2',.033)
    for a in [-1,1]:
        for b in [-1,1]:
            furniture_box('Tapered table leg',x+a*(w/2-.09),height/2,z+b*(d/2-.08),.09,height-.06,.09,'wood3',.016)
    furniture_box('Table apron',x,height-.1,z,w-.10,.105,d-.10,'wood3',.018)
def chair(x,z):
    for a in [-1,1]:
        for b in [-1,1]:furniture_box('Chair leg',x+a*.155,.20,z+b*.155,.056,.40,.056,'wood3',.013)
    furniture_box('Chair seat',x,.43,z,.43,.12,.43,'pillow',.045,3)
    for sg in [-1,1]:furniture_box('Chair back upright',x+sg*.16,.67,z-.17,.057,.55,.055,'wood3',.012)
    furniture_box('Chair back',x,.81,z-.17,.37,.22,.065,'wood2',.032)
def sofa():
    x=1.45;z=3.22;w=1.8
    for a in [-1,1]:
        for b in [-1,1]:furniture_box('Oak sofa feet',x+a*.72,.09,z+b*.27,.10,.18,.10,'wood3',.02)
    furniture_box('Upholstered base',x,.34,z,w,.32,.76,'sofa',.085,3)
    furniture_box('Upholstered back',x,.68,z-.30,w-.07,.56,.20,'sofa',.078,3)
    for sg in [-1,1]:
        furniture_box('Soft rounded arm',x+sg*.79,.53,z,.22,.39,.73,'sofa',.09,3)
        furniture_box('Seat cushion',x+sg*.32,.56,z+.035,.64,.19,.50,'sofalight',.085,3)
        furniture_box('Back cushion',x+sg*.32,.78,z-.19,.63,.36,.15,'sofalight',.068,3)
        box('Scatter cushion',(x+sg*.43,G+.77,z-.115),(.32,.33,.13),'pillow' if sg<0 else 'throw',.063,STATIC,rot=(-.10,0,sg*.17),smooth=True,seg=3)
    furniture_box('Folded knitted throw',x+.37,.69,z+.20,.31,.045,.25,'throw',.018)
sofa();rug(1.53,4.02,2.25,1.74);table(1.45,4.25,.83,.50,.43)
# Mugg, bok och detaljer; boken har pärm och papper.
furniture_box('Book cover',1.32,.497,4.27,.31,.044,.23,'bookblue',.005)
furniture_box('Book paper',1.32,.523,4.27,.285,.027,.21,'paper',.003)
cylinder('Mug',(1.66,G+.54,4.26),.064,.12,'ceramic',n=18)
cylinder('Coffee',(1.66,G+.603,4.26),.052,.008,'darkwood',n=18)
tube('Cup handle',[(1.72,G+.58,4.26),(1.77,G+.575,4.26),(1.785,G+.54,4.26),(1.76,G+.50,4.26),(1.72,G+.505,4.26)],.012,'ceramic',segments=8)
# Bokhylla med hyllplan och varierade bokstorlekar.
x=.32;z=2.41
for sgn in [-1,1]:furniture_box('Bookshelf side',x+sgn*.18,.85,z,.045,1.7,.30,'wood3',.008)
furniture_box('Bookshelf back',x,.85,z-.13,.40,1.7,.045,'wood3',.008)
for j in range(5):
    yy=.035+j*.40;furniture_box('Shelf',x,yy,z,.40,.042,.31,'wood2',.007)
    if j<4:
        for k in range(4):furniture_box('Book',x-.12+k*.073,yy+.15+(k%2)*.02,z+.019,.062,.27+(k%2)*.035,.21,['wine','bookblue','paper','green'][(j+k)%4],.006)
# Matbord och stol.
table(5.38,4.42,1.05,.68);chair(5.38,3.64)
for j in range(2):
    cylinder('Ceramic plate',(5.17+j*.38,G+.775,4.42),.125,.025,'ceramic')
furniture_box('Linen table runner',5.38,.771,4.42,.19,.012,.60,'linen',.004)
cylinder('Vase',(5.38,G+.85,4.43),.075,.15,'terracotta',r2=.065);plant(5.38,G+.93,4.43,.42,17)
# Köksstommar, spegeldörrar och en detaljerad dekorugn.
kitchen_previous=set(STATIC.children)
for j in range(3):
    x=2.15+j*.65
    furniture_box('Kitchen carcass',x,.46,.38,.64,.90,.60,'cabinetshade',.016)
    furniture_box('Stone countertop',x,.94,.38,.66,.095,.66,'counter',.015)
    if j!=1:
        furniture_box('Shaker door',x,.52,.70,.57,.72,.035,'cabinet',.024)
        furniture_box('Inset cabinet panel',x,.52,.725,.46,.60,.024,'cabinetshade',.017)
        furniture_box('Cabinet knob',x,.77,.754,.16,.028,.045,'steel',.011)
    furniture_box('Toe kick',x,.064,.66,.59,.13,.035,'cabinetshade',.008)
    for k in range(3):
        for l in range(3):
            xx=x-.21+k*.21
            if xx>2.38:box('Ceramic backsplash',(xx,G+1.11+l*.16,.149),(.202,.152,.025),['tile1','tile2','tile3'][(j+k+l)%3],.004)
# Diskho med kant, nedsänkt skål och böjd kran.
furniture_box('Steel sink rim',2.15,.996,.38,.46,.027,.40,'steel',.012)
furniture_box('Sink basin',2.15,1.012,.38,.34,.016,.27,'darkglass',.019)
tube('Tap spout',[(2.15,G+1.00,.21),(2.15,G+1.15,.21),(2.15,G+1.22,.23),(2.15,G+1.26,.29),(2.15,G+1.24,.36),(2.15,G+1.19,.39)],.022,'steel')
furniture_box('Oven stainless face',2.80,.51,.721,.59,.77,.046,'steel',.016);furniture_box('Enamel door',2.80,.45,.754,.54,.56,.046,'blackmetal',.022);furniture_box('Oven glass',2.80,.48,.783,.43,.37,.027,'darkglass',.017);furniture_box('Oven handle',2.80,.75,.808,.44,.038,.06,'steel',.015)
for j in range(4):cylinder('Temperature knob',(2.80+(j-1.5)*.113,G+.82,.783),.037,.04,'blackmetal',rot=(pi/2,0,0),n=12)
furniture_box('Ceramic cooktop',2.80,1.006,.38,.58,.046,.58,'darkglass',.017)
for dx in [-.145,.145]:
    for dz in [-.145,.145]:
        cylinder('Cooktop ring',(2.80+dx,G+1.035,.38+dz),.104,.020,'blackmetal',n=18)
for j in range(3):cylinder('Pantry jar',(3.37+j*.102,G+1.075,.27),.045,.16,['ceramic','terracotta','green'][j]);cylinder('Jar lid',(3.37+j*.102,G+1.16,.27),.052,.025,'wood2')
furniture_box('Chopping board',3.52,1.007,.52,.26,.025,.21,'wood2',.013)
for o in set(STATIC.children)-kitchen_previous:o.location.x+=.10
# Sovrum med ekram, mjuk madrass, sängkläder och byrå.
x=4.98;z=.71
bed_previous=set(STATIC.children)
furniture_box('Bed frame',x,.22,z,1.05,.30,1.95,'wood3',.035)
furniture_box('Mattress',x,.465,z,1.04,.22,1.92,'linen',.07,3)
furniture_box('Quilt',x,.60,z+.31,1.035,.17,1.20,'duvet',.075,3)
for j in range(4):
    furniture_box('Quilt stitching',x,.686,z-.12+j*.29,.96,.012,.020,'sofalight',.003)
furniture_box('Folded blanket',x,.695,z+.78,.99,.045,.29,'linen',.024)
furniture_box('Pillow',x,.642,z-.65,.68,.17,.43,'linen',.074,3)
furniture_box('Oak headboard',x,.62,z-.99,1.15,.97,.105,'wood2',.032)
# Spielmeterrotation +90° om sängens mittpunkt: huvudgaveln pekar mot vänster väggen.
bed_center=Vector(conv((x,0,z)))
rot=Quaternion((0,0,1),pi/2)
for o in set(STATIC.children)-bed_previous:
    o.location=bed_center+rot@(o.location-bed_center)
    o.rotation_quaternion=rot@o.rotation_quaternion
rug(5.08,1.22,2.12,1.64,'rug')
def dresser(x,z,w=.78,d=.42):
    furniture_box('Drawer cabinet',x,.46,z,w,.92,d,'wood2',.022)
    for j in range(3):
        furniture_box('Drawer face',x,.20+j*.27,z+d/2+.011,w-.05,.233,.035,'wood',.012)
        furniture_box('Drawer pull',x,.20+j*.27,z+d/2+.048,.14,.038,.042,'bronze',.012)
dresser(W-.44,.46,.65)
# Badrum med handfat och porslinsdetaljer.
for j in range(7):
    for k in range(8):
        x=.07+j*.245;z=.07+k*.245;wx=min(1.73-x,.239);wz=min(1.91-z,.239)
        if wx>0 and wz>0:furniture_box('Bathroom floor tile',x+wx/2,.026,z+wz/2,wx,.023,wz,['tile1','tile2'][j%2],.004,1)
furniture_box('Toilet cistern',.37,.64,.30,.39,.45,.25,'ceramic',.045)
ellipsoid('Toilet bowl',(.37,G+.39,.51),(.19,.21,.27),'ceramic',sub=3)
ellipsoid('Toilet seat',(.37,G+.55,.53),(.20,.038,.25),'ceramic',sub=2)
furniture_box('Vanity',1.46,.45,.47,.47,.68,.39,'cabinet',.027)
furniture_box('Ceramic bathroom basin',1.46,.79,.47,.52,.12,.43,'ceramic',.045)
tube('Bathroom faucet',[(1.46,G+.85,.29),(1.46,G+.99,.29),(1.46,G+1.01,.38),(1.46,G+.95,.41)],.017,'steel')
furniture_box('Mirror frame',1.46,1.39,.14,.45,.60,.050,'wood2',.022)
furniture_box('Mirror',1.46,1.39,.18,.39,.54,.025,'garageglass',.012)
furniture_box('Shower base',.42,.11,1.54,.60,.13,.64,'ceramic',.032);furniture_box('Shower glass',.77,1.13,1.54,.018,1.71,.59,'glass',.005);tube('Shower rail',[(.2,G+1.15,1.29),(.2,G+1.90,1.29),(.35,G+1.90,1.29)],.014,'steel')
# Väggdetaljer med veckade gardiner, ramar och taklampor.
for x in [1.30,5.64]:
    for sg in [-1,1]:
        for j in range(6):
            xx=x+sg*(.54+j*.035)
            box('Pleated linen curtain',(xx,G+1.42,D-.19+sin(j*2.7)*.028),(.052,1.38,.043),'linen',.016,seg=2,smooth=True)
    cylinder('Curtain pole',(x,G+2.16,D-.19),.022,1.60,'wood3',rot=(0,0,pi/2))
# Smal radiator intill väggen inom befintlig planlösning.
furniture_box('Radiator',.165,.46,1.43,.10,.51,.82,'cream',.02)
for j in range(7):furniture_box('Radiator rib',.232,.46,1.09+j*.112,.039,.45,.056,'creamshade',.014)
# Tavla med lager och riktig ram.
box('Picture frame',(1.95,G+1.47,2.23),(.59,.43,.04),'wood3',.018)
box('Mat board',(1.95,G+1.47,2.259),(.53,.36,.015),'paper',.006)
box('Painting sky',(1.95,G+1.47,2.271),(.46,.29,.012),'rug',.003)
box('Painting field',(1.95,G+1.36,2.282),(.46,.075,.014),'green2',.003)
for j in range(3):
    cylinder('Picture tree',(1.83+j*.12,G+1.44+j*.02,2.291),.059,.14,'green3',r2=.0,n=5)
ellipsoid('Sun',(2.08,G+1.55,2.291),(.026,.026,.01),'yellow',sub=1)
for x,z in [(2.10,3.25),(3.22,1.25),(5.15,1.23)]:
    cylinder('Ceiling rose',(x,E-.06,z),.07,.06,'creamshade')
    cylinder('Pendant stem',(x,E-.16,z),.015,.15,'blackmetal')
    cylinder('Pendant shade',(x,E-.30,z),.20,.20,'linen',r2=.095,n=20)
    cylinder('Pendant diffuser',(x,E-.40,z),.175,.025,'lampglow',n=20)
# Garagets arbetsbänk, lådor, verktygstavla och hyllor.
gx=8.425;gz=1.68
furniture_box('Garage oak bench',gx,.88,gz,2.44,.15,.58,'wood3',.027)
for sg in [-1,1]:
    furniture_box('Workbench leg',gx+sg*1.1,.42,gz,.12,.84,.12,'blackmetal',.016)
furniture_box('Tool chest',gx+.43,.49,gz,.86,.63,.50,'garage',.028)
for j in range(3):
    furniture_box('Tool chest drawer',gx+.43,.28+j*.21,gz+.263,.78,.17,.04,'slate2',.012)
    furniture_box('Tool chest pull',gx+.43,.28+j*.21,gz+.30,.36,.035,.055,'steel',.009)
furniture_box('Pegboard',gx,1.52,1.44,2.15,.77,.055,'wood2',.013)
for j in range(12):
    for k in range(4):furniture_box('Pegboard hole',gx-1+j*.177,1.25+k*.16,1.477,.024,.024,.009,'darkwood',.003,1)
for j in range(5):
    xx=gx-.85+j*.35
    furniture_box('Hung tool shaft',xx,1.56,1.51,.045,.26,.04,'steel',.006)
    furniture_box('Tool handle',xx,1.40,1.52,.075,.12,.06,'terracotta' if j%2 else 'darkwood',.014)
for j in range(3):
    yy=.47+j*.55
    furniture_box('Garage shelf',9.76,yy,3.11,.42,.09,2.54,'wood3',.015)
    for k in range(4):furniture_box('Storage box',9.76,yy+.19,2.11+k*.57,.32,.28,.41,['garage','wood2','plaster'][k%3],.024)
for j in range(3):cylinder('Stacked tire',(9.66,G+.13+j*.18,4.70),.245,.19,'rubber',n=16)
# Sammanfoga per animerad rot: materialen behåller glTF-primitiverna och dörrarna sina pivoter.
bpy.context.view_layer.update()
for group in groups:
    children=[o for o in group.children if o.type=='MESH']
    if not children: continue
    bpy.ops.object.select_all(action='DESELECT')
    for o in children:o.select_set(True)
    bpy.context.view_layer.objects.active=children[0]
    bpy.ops.object.join()
    target=bpy.context.object;target.name=group.name+'_Mesh'
    # Viktade normaler bevarar plana ytor och fasade kanters ljus.
    try:
        mod=target.modifiers.new('Weighted normals','WEIGHTED_NORMAL');mod.keep_sharp=True;bpy.ops.object.modifier_apply(modifier=mod.name)
    except Exception:pass
# Kontaktskuggor bakas i vertexfärger från Blenders geometri.
bpy.context.view_layer.update()
meshobjs=[o for o in root.children_recursive if o.type=='MESH']
vs=[];faces=[]
for o in meshobjs:
    m=o.data;offset=len(vs);vs.extend([o.matrix_world@v.co for v in m.vertices])
    for f in m.polygons:
        ma=m.materials[f.material_index]
        if ma and ma.name=='glass':continue
        faces.append(tuple(offset+i for i in f.vertices))
print('BVH',len(vs),len(faces),flush=True)
bvh=BVHTree.FromPolygons(vs,faces,all_triangles=False)
for o in meshobjs:
    m=o.data;attr=m.color_attributes.new(name='AO',type='FLOAT_COLOR',domain='POINT');m.color_attributes.active_color=attr
    M=o.matrix_world;normalM=M.to_3x3().inverted().transposed()
    strengths=[.46]*len(m.vertices)
    for p in m.polygons:
        material=m.materials[p.material_index].name
        if material in ('plaster','accentwall','garagewall'):
            for vi in p.vertices:strengths[vi]=.23
        if material in ('glass','garageglass'):
            for vi in p.vertices:strengths[vi]=.13
    for i,v in enumerate(m.vertices):
        pt=M@v.co;n=normalM@v.normal;n.normalize()
        if n.length<.1:attr.data[i].color=(1,1,1,1);continue
        ref=Vector((0,0,1)) if abs(n.z)<.88 else Vector((1,0,0));t=n.cross(ref).normalized();b=n.cross(t).normalized()
        oc=0
        for j in range(7):
            theta=j*2*pi/7;di=(n*.72+t*cos(theta)*.69+b*sin(theta)*.69).normalized()
            hit,no,ind,dist=bvh.ray_cast(pt+n*.018,di,.50)
            if hit is not None:oc+=max(0,1-dist/.50)
        # Lätt kontaktskugga, inte riktad ljusbakning.
        a=max(.54,1-strengths[i]*oc/7);attr.data[i].color=(a,a,a,1)
    print(o.name,len(m.vertices),flush=True)
# Spara Blender-modell och exportera glTF utan kameror eller ljus.
S.world=bpy.data.worlds.new('Studio sky');S.world.color=(.3,.3,.3)
bpy.ops.wm.save_as_mainfile(filepath=str(P/'Home3_Blender.blend'))
bpy.ops.export_scene.gltf(filepath=str(P/'Home3_Blender.glb'),export_format='GLB',export_apply=True,export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_materials='EXPORT',export_yup=True)
print('DONE',flush=True)
