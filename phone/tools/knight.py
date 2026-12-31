# Renders the knight of the phone welcome screen (phone/knight.webp) in carved, oiled wood.
# Model: the knight of "A Beautiful Game" (ASWF / Khronos glTF Sample Assets), CC BY 4.0. Changed: lower base, new wood, dark eye.
#   pip install bpy pillow
#   python phone/tools/knight.py path/to/ABeautifulGame.gltf knight.png     then crop it and save it as WebP
import bpy,sys,math
from mathutils import Vector
MODEL, out = sys.argv[1], sys.argv[2]
ang, res, spp, eye = 238, 1100, 64, (.519, .227)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=MODEL)
ks=[o for o in bpy.data.objects if o.type=='MESH' and 'night' in o.name]
print([ (o.name,len(o.data.polygons),[m.name for m in o.data.materials]) for o in ks])
k=next(o for o in ks if 'W1' in o.name or 'white' in o.name.lower()) if any('W1' in o.name or 'white' in o.name.lower() for o in ks) else ks[0]
for o in list(bpy.data.objects):
    if o is not k: bpy.data.objects.remove(o)
k.parent=None
bb=[Vector(c) for c in k.bound_box]; lo=Vector([min(c[i] for c in bb) for i in range(3)]); hi=Vector([max(c[i] for c in bb) for i in range(3)])
print('dims',hi-lo)
from mathutils import Matrix
h=max(hi-lo); up=[i for i in range(3) if (hi-lo)[i]==h][0]
k.data.transform(Matrix.Scale(2/h,4)@Matrix.Translation(-(lo+hi)/2))
k.matrix_world=Matrix.Rotation(math.radians(ang),4,'Z')@(Matrix.Rotation(math.radians(90),4,'X') if up==1 else Matrix())
for p in k.data.polygons:p.use_smooth=True
for m in k.data.materials:
    print([n.type for n in m.node_tree.nodes])
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=spp; sc.cycles.use_denoising=True
sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=res
sc.render.filepath=out; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
sc.view_settings.view_transform='AgX'
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.2,.12,1); w.node_tree.nodes['Background'].inputs[1].default_value=.35
def light(loc,e,s,c):
    d=bpy.data.lights.new('l','AREA'); d.energy=e; d.size=s; d.color=c; o=bpy.data.objects.new('l',d); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
light((-3,-3.5,4),260,1.6,(1,.86,.7)); light((3.5,1.5,2.5),260,1,(1,.5,.22)); light((3,-4,.5),40,3,(1,.75,.55))
c=bpy.data.cameras.new('c'); c.lens=70; co=bpy.data.objects.new('c',c); sc.collection.objects.link(co); co.location=(0,-5.4,.55); co.rotation_euler=(Vector((0,0,0))-co.location).to_track_quat('-Z','Y').to_euler(); sc.camera=co
# lower base: press the turned rings together, so the horse itself is larger
me=k.data; R=k.matrix_world.to_3x3(); Ri=R.inverted(); cut=-.30
for v in me.vertices:
    p=R@v.co
    if p.z<cut: p.z=cut+(p.z-cut)*.72
    v.co=Ri@p
zs=[(R@v.co).z for v in me.vertices]; s=2/(max(zs)-min(zs)); mid=(max(zs)+min(zs))/2
for v in me.vertices:
    p=R@v.co; p.z-=mid; v.co=Ri@(p*s)
me.update()
m=k.data.materials[0]; nt=m.node_tree; N=nt.nodes; L=nt.links
bs=next(n for n in N if n.type=='BSDF_PRINCIPLED'); nm=next(n for n in N if n.type=='NORMAL_MAP')
def n(t,**kw):
    x=N.new(t)
    for a,b in kw.items(): x.inputs[a].default_value=b
    return x
tc=n('ShaderNodeTexCoord'); mp=n('ShaderNodeMapping',Scale=(9,2.2,9) if up==1 else (9,9,2.2),Rotation=(.25,.1,.2)); L.new(tc.outputs['Object'],mp.inputs[0])
big=n('ShaderNodeTexNoise',Scale=.5,Detail=1.5,Distortion=.35); L.new(mp.outputs[0],big.inputs['Vector'])
mp2=n('ShaderNodeMapping',Scale=(75,2.6,75) if up==1 else (75,75,2.6),Rotation=(.25,.1,.2)); L.new(tc.outputs['Object'],mp2.inputs[0])
fine=n('ShaderNodeTexNoise',Scale=1,Detail=5,Roughness=.65); L.new(mp2.outputs[0],fine.inputs['Vector'])
wave=n('ShaderNodeMath'); wave.operation='SINE'; mul=n('ShaderNodeMath'); mul.operation='MULTIPLY'; mul.inputs[1].default_value=26; L.new(big.outputs[0],mul.inputs[0]); L.new(mul.outputs[0],wave.inputs[0])
mix=n('ShaderNodeMath'); mix.operation='MULTIPLY_ADD'; mix.inputs[1].default_value=.09; L.new(wave.outputs[0],mix.inputs[0]); L.new(fine.outputs[0],mix.inputs[2])
r=n('ShaderNodeValToRGB'); L.new(mix.outputs[0],r.inputs[0]); e=r.color_ramp.elements
e[0].position=.2; e[0].color=(.13,.030,.009,1); e[1].position=.8; e[1].color=(.44,.125,.030,1); q=e.new(.5); q.color=(.30,.078,.019,1)
ao=n('ShaderNodeAmbientOcclusion',Distance=.16); ar=n('ShaderNodeValToRGB'); L.new(ao.outputs['AO'],ar.inputs[0]); ar.color_ramp.elements[0].position=.25; ar.color_ramp.elements[0].color=(.10,.06,.05,1); ar.color_ramp.elements[1].position=.85
cm=N.new('ShaderNodeMix'); cm.data_type='RGBA'; cm.blend_type='MULTIPLY'; cm.inputs[0].default_value=1
L.new(r.outputs[0],cm.inputs[6]); L.new(ar.outputs[0],cm.inputs[7])
for l in list(L):
    if l.to_node==bs and l.to_socket.name in('Base Color','Roughness','Metallic','Normal'): L.remove(l)
L.new(cm.outputs[2],bs.inputs['Base Color']); bs.inputs['Metallic'].default_value=0
rr=n('ShaderNodeMapRange'); L.new(fine.outputs[0],rr.inputs[0]); rr.inputs[3].default_value=.62; rr.inputs[4].default_value=.42; L.new(rr.outputs[0],bs.inputs['Roughness'])
bs.inputs['Specular IOR Level'].default_value=.35
nm.inputs['Strength'].default_value=1.5
b=n('ShaderNodeBump',Strength=.22,Distance=.012); L.new(fine.outputs[0],b.inputs['Height']); L.new(nm.outputs[0],b.inputs['Normal']); L.new(b.outputs[0],bs.inputs['Normal'])
co.location=(0,-5.6,.75); co.rotation_euler=(Vector((0,0,0))-co.location).to_track_quat('-Z','Y').to_euler(); c.lens=80

# a dark polished eye: find where it is seen, colour a small ball around it
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
if eye:
    fx,fy=eye; f=[co.matrix_world@v for v in c.view_frame(scene=sc)]
    P=f[3].lerp(f[0],fx).lerp(f[2].lerp(f[1],fx),fy)
    hit,loc,*_=sc.ray_cast(dg,co.location,(P-co.location).normalized()); print('eye',hit,loc)
    ge=n('ShaderNodeNewGeometry'); d=n('ShaderNodeVectorMath'); d.operation='DISTANCE'; d.inputs[1].default_value=loc; L.new(ge.outputs['Position'],d.inputs[0])
    mk=n('ShaderNodeMapRange'); mk.inputs[1].default_value=.036; mk.inputs[2].default_value=.048; mk.inputs[3].default_value=1; mk.inputs[4].default_value=0; L.new(d.outputs['Value'],mk.inputs[0])
    ec=N.new('ShaderNodeMix'); ec.data_type='RGBA'; ec.inputs[7].default_value=(.008,.004,.003,1); L.new(mk.outputs[0],ec.inputs[0]); L.new(cm.outputs[2],ec.inputs[6]); L.new(ec.outputs[2],bs.inputs['Base Color'])
    er=N.new('ShaderNodeMix'); er.inputs[3].default_value=.07; L.new(mk.outputs[0],er.inputs[0]); L.new(rr.outputs[0],er.inputs[2]); L.new(er.outputs[0],bs.inputs['Roughness'])
light((-2.2,3,2.6),420,.9,(1,.62,.34)); light((3.2,2.2,1),200,.7,(1,.5,.25)); light((-1.2,-4,2.2),18,.25,(1,.95,.88))
bpy.ops.render.render(write_still=True)
