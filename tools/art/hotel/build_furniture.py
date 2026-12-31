import bpy, bmesh, math, random, os, sys
from mathutils import Vector, Quaternion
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
    mat(nm,rough=.95 if nm in ('HotelTint','sofa','sofalight','pillow','throw','rug','rugborder','duvet','linen') else .7 if nm.startswith('floor') or nm in ('wood','wood2','wood3','darkwood','goldwood') else .82)
mat('steel',(137,147,147),.34,.68);mat('blackmetal',(54,64,63),.39,.58);mat('bronze',(182,140,68),.34,.67)
mat('glass',(151,183,193),.17,.04,.26);mat('garageglass',(145,168,173),.23,.10)
mat('darkglass',(31,42,45),.21,.12);mat('rubber',(46,48,46),.92);mat('ceramic',(231,229,222),.32)
mat('lampglow',(255,223,159),.44,0,1,.45);mat('wine',(132,75,64),.8);mat('bookblue',(85,118,132),.9)
mat('paper',(241,232,210),.88);mat('yellow',(206,168,88),.65);mat('green',(88,118,85),.72)
def conv(v):return (v[0],-v[2],v[1])
root=bpy.data.objects.new('Hotel_Furniture',None);S.collection.objects.link(root)
def empty(name,position=(0,0,0)):
    o=bpy.data.objects.new(name,None);S.collection.objects.link(o);o.parent=root;o.location=conv(position);return o
STATIC=empty('Unused');groups=[]
def setuv(mesh,scale=1.0,offset=(0,0)):
    uv=mesh.uv_layers.new(name='UVMap')
    for p in mesh.polygons:
        n=p.normal;axis=max(range(3),key=lambda j:abs(n[j]));a,b=[i for i in [0,1,2] if i!=axis]
        for li in p.loop_indices:
            co=mesh.vertices[mesh.loops[li].vertex_index].co;uv.data[li].uv=((co[a]*scale+offset[0]),(co[b]*scale+offset[1]))
def obj(name,me,loc,mt,group=STATIC,rot=(0,0,0),scale=(1,1,1),uvscale=1,smooth=False):
    o=bpy.data.objects.new(name,me);S.collection.objects.link(o);o.parent=group
    o.location=Vector(conv(loc))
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
# Möbler i spelmeter. Varje rot har origo i golvet/mittpunkten; spelets befintliga kollisioner behålls.
def asset(name):
    g=empty(name)
    groups.append(g)
    return g
def B(g,n,x,y,z,w,h,d,m,r=.018,seg=2,rot=(0,0,0)):
    return box(n,(x,y,z),(w,h,d),m,r,g,rot=rot,seg=seg,smooth=bool(r))
def CY(g,n,x,y,z,r,h,m,r2=None,rot=(0,0,0),nseg=20):
    return cylinder(n,(x,y,z),r,h,m,g,r2,rot,nseg)
def EL(g,n,x,y,z,w,h,d,m,rot=(0,0,0),sub=2):
    return ellipsoid(n,(x,y,z),(w,h,d),m,g,rot,sub)
def T(g,n,pts,r,m):return tube(n,pts,r,m,g)
def legs(g,w,d,h):
    for sx in [-1,1]:
        for sz in [-1,1]:
            B(g,'Tapered oak foot',sx*(w/2-.09),h/2,sz*(d/2-.075),.07,h,.07,'wood3',.012)
def bed(name,w):
    g=asset(name)
    legs(g,w,1.9,.16)
    B(g,'Deep shaped bed frame',0,.23,0,w,.27,1.95,'wood3',.026)
    B(g,'Bed frame inset',0,.37,0,w-.06,.09,1.87,'wood2',.025)
    B(g,'Piped mattress',0,.49,0,w-.045,.23,1.87,'linen',.068,3)
    for sx in [-1,1]:
        B(g,'Headboard stile',sx*(w/2+.014),.61,-.95,.075,1.17,.145,'wood3',.018)
    B(g,'Headboard panel',0,.72,-.95,w+.02,.82,.11,'wood2',.028)
    B(g,'Raised headboard panel',0,.75,-.878,w-.10,.62,.045,'wood',.025)
    B(g,'Crown moulding',0,1.17,-.95,w+.13,.085,.174,'wood3',.024)
    B(g,'Quilted cover',0,.635,.37,w-.015,.17,1.135,'HotelTint',.077,3)
    for sx in [-1,1]:
        B(g,'Draped quilt side',sx*(w/2-.025),.53,.39,.065,.28,1.03,'HotelTint',.027,3)
    B(g,'Folded white top sheet',0,.68,-.215,w-.07,.065,.24,'linen',.025)
    # Piping and recessed quilting rather than disconnected bars.
    for j in range(5):
        z=-.08+j*.20
        T(g,'Quilt stitching',[(-w/2+.085,.722,z),(0,.726,z+.012),(w/2-.085,.722,z)],.005,'linen')
    n=2 if w>1.0 else 1
    for i in range(n):
        xx=(i-(n-1)/2)*(w/2-.05)
        pwidth=min(.58,w/n-.11)
        B(g,'Soft linen sleeping pillow',xx,.67,-.62,pwidth,.16,.43,'linen',.075,4,rot=(.04,0,(i-.5)*.045))
    B(g,'Folded bath towel',0,.744,.61,.42,.045,.24,'linen',.018,3)
    B(g,'Folded bath towel upper',0,.773,.61,.37,.036,.20,'linen',.016,3)
    return g
bed('BedSingle',.78);bed('BedDouble',1.50)
g=asset('Sofa')
w=1.7;legs(g,w,.65,.16)
B(g,'Wood plinth',0,.19,0,w-.05,.11,.62,'wood3',.026)
B(g,'Soft upholstered base',0,.36,0,w,.33,.72,'HotelTint',.080,4)
B(g,'Rounded upholstered back',0,.68,-.265,w-.08,.61,.23,'HotelTint',.078,4)
for t in [-1,1]:
    B(g,'Rounded sofa arm',t*.73,.54,0,.24,.42,.72,'HotelTint',.098,4)
    B(g,'Seat cushion',t*.30,.56,.065,.59,.19,.52,'HotelTint',.085,4)
    B(g,'Back cushion',t*.30,.80,-.185,.58,.36,.19,'HotelTint',.075,4,rot=(-.10,0,0))
    B(g,'Linen scatter pillow',t*.45,.81,-.085,.30,.31,.16,'linen' if t<0 else 'throw',.072,4,rot=(-.12,0,t*.20))
    T(g,'Cushion piping',[(t*.30-.24,.644,.29),(t*.30,.649,.31),(t*.30+.24,.644,.29)],.007,'linen')
B(g,'Folded throw draped over seat',.37,.685,.24,.28,.044,.33,'throw',.02,3)
g=asset('Chair')
legs(g,.48,.48,.42)
B(g,'Shaped seat apron',0,.415,0,.46,.085,.45,'wood3',.020)
B(g,'Upholstered seat',0,.475,0,.455,.12,.43,'HotelTint',.044,3)
for sx in [-1,1]:
    B(g,'Chair back stile',sx*.177,.72,-.185,.068,.62,.073,'wood3',.018,3,rot=(-.065,0,0))
B(g,'Shaped top rail',0,1.005,-.210,.47,.075,.09,'wood2',.030,3)
B(g,'Wood back panel',0,.79,-.205,.39,.36,.065,'wood2',.023)
B(g,'Padded back',0,.788,-.154,.355,.31,.094,'HotelTint',.041,3)
g=asset('Table')
w,d,h=1.30,.72,.74
legs(g,w,d,.71)
B(g,'Table apron',0,.645,0,w-.17,.13,d-.16,'wood3',.022)
B(g,'Oak table top',0,.74,0,w,.10,d,'wood2',.033,3)
for sx in [-1,1]:
    B(g,'Breadboard edge',sx*(w/2-.055),.74,0,.11,.091,d-.008,'wood',.012)
g=asset('Nightstand')
# Avoided solid box: open cubbies actually contain drawers that can slide out.
for sx in [-1,1]:
    B(g,'Cabinet side',sx*.188,.335,0,.044,.515,.38,'wood3',.012)
    for sz in [-1,1]:B(g,'Little turned foot',sx*.16,.055,sz*.14,.072,.11,.072,'wood3',.018,3)
B(g,'Cabinet back',0,.335,-.174,.34,.50,.035,'wood3',.007)
B(g,'Lower plinth',0,.125,0,.41,.075,.40,'wood2',.016)
B(g,'Drawer divider',0,.345,0,.34,.033,.36,'wood3',.009)
B(g,'Cabinet crown',0,.592,0,.45,.075,.435,'wood2',.024,3)
B(g,'Inset top',0,.636,0,.409,.017,.392,'wood',.008)
g=asset('NightDrawer')
B(g,'Drawer base',0,-.077,-.012,.338,.024,.314,'wood',.006)
for sx in [-1,1]:B(g,'Drawer side',sx*.159,-.008,-.012,.021,.129,.312,'wood2',.006)
B(g,'Drawer rear',0,-.008,-.158,.32,.13,.025,'wood2',.006)
B(g,'Drawer panel',0,0,.157,.377,.169,.045,'wood3',.012,3)
B(g,'Framed face',0,0,.185,.338,.132,.021,'wood2',.011,2)
B(g,'Inset raised face',0,0,.198,.275,.093,.017,'wood',.009,2)
for sx in [-1,1]:CY(g,'Brass pull mounting',sx*.054,0,.219,.015,.025,'bronze',rot=(pi/2,0,0))
T(g,'Rounded brass drawer pull',[(-.055,0,.23),(-.052,0,.253),(0,0,.263),(.052,0,.253),(.055,0,.23)],.011,'bronze')
g=asset('Wardrobe')
# Tom stomme så att det går att se in i garderoben när dörrarna öppnas.
for sx in [-1,1]:
    B(g,'Tall wardrobe side',sx*.30,.99,0,.045,1.75,.46,'wood3',.012)
B(g,'Wood back',0,.99,-.207,.56,1.75,.045,'darkwood',.009)
B(g,'Bottom board',0,.19,0,.57,.058,.44,'wood2',.009)
B(g,'Top board',0,1.80,0,.57,.060,.44,'wood3',.009)
B(g,'Top cornice',0,1.89,0,.70,.09,.51,'wood2',.024)
B(g,'Plinth',0,.12,0,.69,.15,.50,'wood3',.018)
B(g,'Crown inset panel',0,1.82,.227,.57,.047,.03,'wood',.009)
for cy in [.43,1.48]:B(g,'Shelf',0,cy,0,.56,.035,.42,'wood2',.009)
CY(g,'Brass clothing rail',0,1.36,-.015,.014,.54,'bronze',rot=(0,0,pi/2))
for x in [-.17,.08]:
    T(g,'Wood coat hanger',[(x-.095,1.25,-.015),(x,1.30,-.015),(x+.095,1.25,-.015),(x-.095,1.25,-.015)],.011,'wood2')
    T(g,'Hook',[(x,1.30,-.015),(x,1.35,-.015),(x+.022,1.37,-.015),(x+.025,1.347,-.015)],.007,'steel')
# En dörrmodell med origo vid gångjärnet, speglas till den högra.
g=asset('WardrobeDoor')
B(g,'Framed door',.15,.98,0,.295,1.52,.045,'wood2',.016)
for cy,hh in [(.57,.60),(1.38,.67)]:
    B(g,'Door recessed panel',.15,cy,.026,.245,hh,.016,'darkwood',.011)
    B(g,'Raised inset door',.15,cy,.037,.203,hh-.075,.020,'wood',.011)
CY(g,'Small brass knob',.261,1.02,.066,.022,.042,'bronze',rot=(pi/2,0,0))
for cy in [.36,1.60]:B(g,'Brass hinge',.018,cy,.025,.026,.11,.025,'bronze',.005)
g=asset('Lamp')
CY(g,'Ceramic base',0,.075,0,.117,.11,'ceramic',r2=.083,nseg=28)
CY(g,'Brass neck',0,.18,0,.025,.18,'bronze',nseg=20)
CY(g,'Linen shade',0,.37,0,.205,.226,'linen',r2=.128,nseg=32)
CY(g,'Shade underside',0,.261,0,.194,.019,'lampglow',nseg=32)
CY(g,'Brass finial',0,.493,0,.034,.025,'bronze')
g=asset('Reception')
B(g,'Reception counter core',0,.49,0,3.48,.91,.67,'wood3',.030)
B(g,'Plinth',0,.10,0,3.50,.14,.72,'darkwood',.025)
B(g,'Solid oak top',0,1.025,0,3.65,.14,.85,'wood2',.032,3)
for j in range(5):
    x=(j-2)*.665
    B(g,'Reception panel frame',x,.53,.346,.59,.71,.040,'wood3',.018)
    B(g,'Reception inset',x,.53,.376,.49,.59,.025,'wood',.014)
    B(g,'Raised inset panel',x,.53,.395,.42,.49,.024,'wood2',.016)
for x in [-1.68,1.68]:
    B(g,'Fluted pilaster',x,.53,.368,.12,.77,.1,'wood3',.023)
    for off in [-.034,0,.034]:B(g,'Pilaster flute',x+off,.53,.429,.016,.68,.018,'darkwood',.005)
B(g,'Brass kick strip',0,.23,.382,3.44,.045,.027,'bronze',.008)
g=asset('Plant')
CY(g,'Terracotta floor pot',0,.17,0,.15,.34,'terracotta',r2=.21,nseg=24)
CY(g,'Rounded pot rim',0,.33,0,.228,.065,'terracotta',nseg=24)
CY(g,'Potting soil',0,.368,0,.184,.023,'darkwood')
for j in range(11):
    a=j*2.399; rr=.105+(j%3)*.035;xx=sin(a)*rr; zz=cos(a)*rr;yy=.42+(j%4)*.068
    T(g,'Plant stem',[(0,.36,0),(xx*.65,(yy+.36)/2,zz*.65),(xx,yy,zz)],.009,'green3')
    EL(g,'Oval plant leaf',xx,yy+.075,zz,.093,.16,.062,['green1','green2','green3'][j%3],(sin(a)*.35,0,cos(a)*.35),2)
# Sammanfoga material per möbel; grupprötterna har lokala mått och får egna visningsbara platser i Blend.
for i,group in enumerate(groups):
    group.location.x=i*4.5
bpy.context.view_layer.update()
for group in groups:
    children=[o for o in group.children if o.type=='MESH']
    if not children: continue
    bpy.ops.object.select_all(action='DESELECT')
    for o in children:o.select_set(True)
    bpy.context.view_layer.objects.active=children[0]
    bpy.ops.object.join()
    target=bpy.context.object;target.name=group.name+'_Mesh'
    try:
        mod=target.modifiers.new('Weighted normals','WEIGHTED_NORMAL');mod.keep_sharp=True;bpy.ops.object.modifier_apply(modifier=mod.name)
    except Exception:pass
# Samma vertex-AO som referenshuset, bakat på verklig geometri utan realtidskostnad.
bpy.context.view_layer.update()
meshobjs=[o for o in root.children_recursive if o.type=='MESH']
vs=[];faces=[]
for o in meshobjs:
    m=o.data;offset=len(vs);vs.extend([o.matrix_world@v.co for v in m.vertices])
    faces.extend(tuple(offset+i for i in f.vertices) for f in m.polygons)
bvh=BVHTree.FromPolygons(vs,faces,all_triangles=False)
for o in meshobjs:
    m=o.data;attr=m.color_attributes.new(name='AO',type='FLOAT_COLOR',domain='POINT');m.color_attributes.active_color=attr
    M=o.matrix_world; normalM=M.to_3x3().inverted().transposed()
    for i,v in enumerate(m.vertices):
        pt=M@v.co;n=normalM@v.normal
        if n.length<.1:attr.data[i].color=(1,1,1,1);continue
        n.normalize();ref=Vector((0,0,1)) if abs(n.z)<.88 else Vector((1,0,0));t=n.cross(ref).normalized();b=n.cross(t).normalized()
        oc=0
        for j in range(8):
            theta=j*2*pi/8;di=(n*.72+t*cos(theta)*.69+b*sin(theta)*.69).normalized()
            hit,no,ind,dist=bvh.ray_cast(pt+n*.012,di,.32)
            if hit is not None:oc+=max(0,1-dist/.32)
        a=max(.55,1-.48*oc/8);attr.data[i].color=(a,a,a,1)
    print(o.name,len(m.vertices),flush=True)
bpy.ops.wm.save_as_mainfile(filepath=str(P/'Hotel_Furniture.blend'))
bpy.ops.export_scene.gltf(filepath=str(P/'Hotel_Furniture.glb'),export_format='GLB',export_apply=True,export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_materials='EXPORT',export_yup=True)
print('DONE',flush=True)
