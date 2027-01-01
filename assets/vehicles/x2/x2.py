"""Installable Blender add-on for the X2 concept exterior."""
bl_info = {
    "name": "Kurjeris X2",
    "author": "Kurjeris",
    "version": (0, 1, 0),
    "blender": (4, 5, 0),
    "location": "Add > Mesh > X2",
    "category": "Add Mesh",
}

from math import cos, pi, sin, sqrt

import bpy
from mathutils import Vector


AXLES = (-1.48, 1.36)
WHEEL_RADIUS = .364
WHEEL_TRACK = .906


def lerp(a, b, t):
    return a + (b - a) * t


def steps(start, end, count):
    return [lerp(start, end, i / count) for i in range(count + 1)]


def profile(stations, x):
    for (a, v), (b, w) in zip(stations, stations[1:]):
        if x <= b:
            return lerp(v, w, max(0, (x - a) / (b - a)))
    return stations[-1][1]


def color(hexcode):
    values = (int(hexcode[i:i+2], 16) / 255 for i in (0, 2, 4))
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055)**2.4
                 for v in values) + (1,)


def palette():
    specs = {
        "Paint": ("C48832", .86, .23), "Glass": ("101922", .45, .12),
        "Carbon": ("202127", .44, .31), "Black": ("0B0B10", .22, .45),
        "Rim": ("32353C", .79, .2), "Tyre": ("212226", .02, .57),
        "Metal": ("BAC2CF", .9, .22), "Disc": ("65666A", .78, .35),
        "Lens": ("AEECFF", .18, .16), "Ruby": ("FF1234", .24, .18),
    }
    materials = {}
    for name, (hexcode, metallic, roughness) in specs.items():
        key = "X2 / " + name
        mat = bpy.data.materials.get(key) or bpy.data.materials.new(key)
        mat.use_nodes = True
        mat.diffuse_color = color(hexcode)
        shader = mat.node_tree.nodes["Principled BSDF"]
        shader.inputs["Base Color"].default_value = mat.diffuse_color
        shader.inputs["Metallic"].default_value = mat.metallic = metallic
        shader.inputs["Roughness"].default_value = mat.roughness = roughness
        if name in ("Paint", "Glass"):
            shader.inputs["Coat Weight"].default_value = .35
            shader.inputs["Coat Roughness"].default_value = .17
        if name in ("Lens", "Ruby"):
            shader.inputs["Emission Color"].default_value = mat.diffuse_color
            shader.inputs["Emission Strength"].default_value = 2.5 if name == "Ruby" else 4
        materials[name] = mat
    return materials


class Mesh:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.styles = []

    def surface(self, material, us, vs, point, outward, smooth=True, wrap=False):
        first = len(self.vertices)
        self.vertices.extend(Vector(point(u, v)) for u in us for v in vs)
        stride = len(vs)
        for i in range(len(us) - (not wrap)):
            row = first + i * stride
            next_row = first + ((i + 1) % len(us)) * stride
            for j in range(stride - 1):
                face = (row+j, next_row+j, next_row+j+1, row+j+1)
                a, b, c, d = (self.vertices[index] for index in face)
                normal = (b-a).cross(c-a) + (c-a).cross(d-a)
                direction = outward(us[i], vs[j]) if callable(outward) else outward
                if normal.dot(Vector(direction)) < 0:
                    face = face[::-1]
                self.faces.append(face)
                self.styles.append((material, smooth))

    def tube(self, material, path, radius, facets=5):
        points = list(map(Vector, path))
        frames = []
        for i, point in enumerate(points):
            tangent = (points[min(i+1, len(points)-1)]-points[max(0, i-1)]).normalized()
            axis = frames[-1][1].cross(tangent) if i else tangent.orthogonal()
            axis.normalize()
            frames.append((axis, tangent.cross(axis)))

        def radial(a, i):
            return frames[i][0]*cos(a)+frames[i][1]*sin(a)

        self.surface(material, steps(0, 2*pi, facets)[:-1], range(len(points)),
                     lambda a, i: points[i]+radius*radial(a, i), radial, wrap=True)

    def lathe(self, material, rings, segments=40):
        def point(a, i):
            r, y = rings[i]
            return r*cos(a), y, r*sin(a)

        def outward(a, i):
            r, y = rings[i]
            nr, ny = rings[i+1]
            return (ny-y)*cos(a), r-nr, (ny-y)*sin(a)

        self.surface(material, steps(0, 2*pi, segments)[:-1], list(range(len(rings))),
                     point, outward, wrap=True)

    def object(self, name, materials, collection, root):
        data = bpy.data.meshes.new(name)
        data.from_pydata(self.vertices, [], self.faces)
        indices = {}
        for face, (style, smooth) in zip(data.polygons, self.styles):
            if style not in indices:
                indices[style] = len(indices)
                data.materials.append(materials[style])
            face.material_index = indices[style]
            face.use_smooth = smooth
        data.update()
        obj = bpy.data.objects.new(name, data)
        collection.objects.link(obj)
        obj.parent = root
        return obj

    def panel(self, material, points, outward):
        points = list(map(Vector, points))
        if (points[1]-points[0]).cross(points[2]-points[0]).dot(Vector(outward)) < 0:
            points.reverse()
        start = len(self.vertices)
        self.vertices.extend(points)
        self.faces.append(tuple(range(start, start+len(points))))
        self.styles.append((material, False))


# Longitudinal sections: X, half width, spine, fender crown, crease.
SECTIONS = [
    (-2.28, 1.045, .742, .746, .735),
    (-2.04, 1.065, .756, .773, .725),
    (-1.78, 1.074, .742, .813, .737),
    (-1.49, 1.075, .722, .855, .809),
    (-1.22, 1.055, .715, .819, .742),
    (-.94, 1.01, .693, .722, .618),
    (-.46, .944, .675, .645, .579),
    (.26, .914, .656, .619, .551),
    (.71, .967, .643, .66, .584),
    (.98, 1.035, .625, .769, .666),
    (1.19, 1.061, .602, .837, .779),
    (1.36, 1.065, .58, .851, .812),
    (1.54, 1.062, .558, .828, .774),
    (1.77, 1.044, .524, .726, .636),
    (2.01, 1.012, .478, .618, .543),
    (2.24, .977, .438, .555, .534),
]
PROFILES = list(zip(*SECTIONS))


def section(x):
    return [profile(list(zip(PROFILES[0], values)), x) for values in PROFILES[1:]]


def deck(x, t, s):
    w, h, crown, edge = section(x)
    z = profile([(0, h), (.32, h-.009), (.57, h-.035), (.63, h-.041),
                 (.704, lerp(h, crown, .81)), (.79, crown-.01), (.866, crown),
                 (.94, lerp(crown, edge, .24)), (1, edge)], t)
    return (x - .144*t*t*max(0, (x-1.77)/.47), s*w*t, z)


def body(m):
    xs = sorted(set(PROFILES[0]) | {a+.403*cos(i*pi/32) for a in AXLES for i in range(33)})
    for s in (-1, 1):
        for ts in ([0, .32, .57, .63], [.63, .704, .79, .866, .94, 1]):
            m.surface("Paint", xs, ts, lambda x, t: deck(x, t, s), (0, 0, 1))
        for a in AXLES:
            arc = [(a+.403*cos(i*pi/32), .364+.403*sin(i*pi/32)) for i in range(33)]
            arc = [(a+.403, .105)] + arc + [(a-.403, .105)]
            def lip(i, d):
                x, z = arc[i]
                return x, s*(section(x)[0]-d), z
            m.surface("Black", range(len(arc)), [0, .307], lip,
                      lambda i, d: (a-arc[i][0], 0, .364-arc[i][1]))
            m.tube("Carbon", [lip(i, 0) for i in range(len(arc))], .009)
            m.panel("Black", [lip(i, .307) for i in range(len(arc))], (0, s, 0))

        for l, r in zip(xs, xs[1:]):
            a = min(AXLES, key=lambda a: abs(a-(l+r)/2))
            arch = abs((l+r)/2-a) < .403
            def side(x, t):
                u, y, z = deck(x, 1, s)
                low = .364+sqrt(max(0, .403**2-(x-a)**2)) if arch else .105
                inset = 0 if arch else max(0, min(1, (x+1.077)*3, (.957-x)*3))
                return u, y-s*inset*profile([(0, 0), (.23, .052), (.81, .187), (1, .02)], t), lerp(z, low, t)
            for i, j in [(0, .23), (.23, .81), (.81, 1)]:
                m.surface("Carbon" if l < -1.89 else "Paint", [l, r], [i, j], side, (0, s, 0), False)
        # Recessed side channel, diagonal blades and sill.
        def flank(mat, pts):
            m.panel(mat, [(x, s*y, z) for x, y, z in pts], (0, s, 0))
        flank("Black", [(-1.073, 1.041, .575), (.85, .987, .545), (.86, .945, .134), (-1.073, 1.041, .112)])
        flank("Paint", [(-1.073, 1.056, .577), (.74, .994, .552), (-.34, 1, .465)])
        flank("Paint", [(-1.073, 1.06, .115), (-1.062, 1.064, .334), (.009, .999, .391), (-.577, 1.064, .123)])
        flank("Paint", [(-1.062, 1.064, .334), (-1.073, 1.056, .577), (-.34, 1, .465), (.009, .999, .391)])
        flank("Rim", [(.009, .999, .391), (.5, 1.02, .557), (.813, 1.05, .165)])
        flank("Paint", [(.5, 1.02, .557), (.947, 1.04, .612), (.946, 1.056, .114), (.813, 1.05, .165)])
        flank("Carbon", [(-1.087, 1.066, .085), (.958, 1.066, .085), (.935, 1.049, .151), (-1.065, 1.042, .136)])
        # Recesses along the hood creases and above the rear wheels.
        for start, count, t, span in [(1.26, 4, .642, .042), (-1.89, 5, .744, .126)]:
            for i in range(count):
                x = start + i*.103
                def vent(u, v):
                    a, b, c = deck(u, v, s)
                    return a, b, c+.004
                m.surface("Carbon", [x,x+.068], [t,t+span*.5,t+span], vent, (0,0,1))
                m.tube("Paint", [vent(x,v) for v in steps(t,t+span,4)], .005)
        m.tube("Carbon", [deck(x, .63, s) for x in xs if x >= .71], .005)
    m.panel("Black", [(x, y, .104) for x, y in [(-2.2,-.7), (2.1,-.7), (2.1,.7), (-2.2,.7)]], (0,0,-1))


def cabin(m):
    # Base width, roof width, roof height and belt height along the canopy.
    rows = [(-1.91,.56,.47,.772,.712), (-1.19,.705,.49,1.022,.669),
            (-.81,.722,.508,1.121,.622), (-.49,.733,.524,1.146,.606),
            (-.08,.738,.532,1.141,.607), (.134,.731,.53,1.107,.608),
            (.51,.716,.564,.927,.61), (.92,.692,.598,.668,.588)]
    def point(i, j, s):
        x,w,r,h,b = rows[i]
        y,z = [(0,h), (r*.68,h-.009), (r,h-.038),
               (lerp(r,w,.19),lerp(h,b,.16)), (w,b), (w,.539)][j]
        return x, s*y, z
    for s in (-1,1):
        for start,end,top,side in [(0,2,"Glass","Paint"), (2,5,"Paint","Glass"), (5,7,"Glass","Glass")]:
            for lo,hi,mat in [(0,2,top),(2,3,"Paint"),(3,4,side),(4,5,"Carbon")]:
                m.surface(mat, range(start,end+1), range(lo,hi+1),
                          lambda i,j: point(i,j,s), (0,s,1))
        for i in (2,5):
            m.tube("Carbon", [point(i,j,s) for j in range(5)], .014)
        m.tube("Carbon", [point(i,4,s) for i in range(1,8)], .018)
        m.panel("Glass", [point(7,j,s) for j in (0,1,2,3,4,5)]+[(.92,0,.54)], (1,0,0))
        for x,z in [(-1.76,.835),(-1.59,.897),(-1.42,.959),(-1.25,1.018)]:
            m.panel("Carbon", [(x,0,z),(x,s*.444,z-.017),(x+.083,s*.444,z+.003),(x+.083,0,z+.02)], (0,0,1))


def fascia(m):
    for s in (-1, 1):
        def front(y, z, d=0):
            return 2.24-.144*(y/.977)**2+d, s*y, z
        def strip(mat, pts, d, radius):
            m.tube(mat, [front(y,z,d) for y,z in pts], radius, 8)
        m.surface("Black", [0,.32,.57,.63,.704,.79,.866,.94,1], [0,1],
                  lambda t,v: front(.977*t, lerp(.104,deck(2.24,t,s)[2],v)), (1,0,0))
        brow = [(0,.421),(.35,.404),(.548,.387),(.932,.522),(.976,.53)]
        strip("Paint", brow, .012, .015)
        strip("Paint", [(0,.209),(.441,.207),(.55,.387)], .036, .018)
        intake = [(.464,.184),(.558,.363),(.926,.491),(.902,.166),(.464,.184)]
        strip("Carbon", intake, .044, .035)
        strip("Paint", intake, .075, .009)
        strip("Carbon", [(.923,.49),(.977,.529),(.996,.113)], .04, .023)
        strip("Lens", [(.494,.23),(.563,.363),(.927,.493)], .087, .008)
        m.tube("Lens", [front(.927,.493,.087),(2.12,s*.993,.512),(1.834,s*1.04,.57)], .007)
        m.panel("Paint", [front(y,z,.055) for y,z in [(.929,.508),(.974,.534),(.99,.106),(.882,.13)]], (1,0,0))
        m.panel("Carbon", [front(y,z,.05) for y,z in [(0,.19),(.438,.192),(.543,.119),(0,.111)]], (1,0,0))
        m.surface("Carbon", [.062,.25,.58,.963,1.023], [0,1],
                  lambda y,t: (lerp(1.789,2.411-.22*y*y,t),s*y,.091+.017*y), (0,0,1))
        m.tube("Carbon", [(2.411-.22*y*y,s*y,.092+.017*y) for y in steps(.062,1.023,12)], .017)

        def rear(mat, pts):
            m.panel(mat, [(x,s*y,z) for x,y,z in pts], (-1,0,0))
        rear("Black", [(-2.28,0,.746),(-2.28,1.045,.735),(-2.28,1.045,.105),(-2.28,0,.104)])
        rear("Carbon", [(-2.322,0,.67),(-2.336,.791,.686),(-2.383,1.077,.762),(-2.314,0,.754)])
        rear("Paint", [(-2.314,0,.754),(-2.383,1.077,.762),(-2.044,1.065,.771),(-2.04,0,.755)])
        m.tube("Ruby", [(-2.334,0,.704),(-2.35,s*.65,.714),(-2.38,s*1.059,.747),
                        (-2.32,s*.67,.589),(-2.342,s*.589,.708)], .011, 8)
        rear("Carbon", [(-2.29,.35,.513),(-2.33,.68,.607),(-2.489,.78,.093),(-2.334,.61,.173)])
        rear("Carbon", [(-2.29,.34,.492),(-2.489,.78,.093),(-2.29,1.04,.101),(-2.285,.956,.606)])
        rear("Rim", [(-2.314,.034,.29),(-2.305,.419,.303),(-2.442,.658,.146),(-2.331,.034,.228)])
        rear("Rim", [(-2.34,.687,.603),(-2.515,.779,.091),(-2.345,1.046,.108)])
        m.tube("Disc", [(-2.299,s*.383,.486),(-2.49,s*.765,.1),(-2.361,s*1.049,.101)], .009)
        m.tube("Ruby", [(-2.473,s*.713,.106),(-2.37,s*.48,.176)], .008)
        m.tube("Carbon", [(-2.493,s*.78,.093),(-2.36,s*1.057,.092),(-1.9,s*1.062,.103)], .019)
        pipe = [(-2.368,s*(.236+y),z) for y,z in [(-.112,.38),(-.088,.459),(.082,.459),(.109,.38),(.085,.325),(-.085,.325)]]
        m.panel("Black", pipe, (-1,0,0))
        m.surface("Rim", range(len(pipe)), [0,.083],
                  lambda i,d: (pipe[i][0]+d,*pipe[i][1:]), (0,s,1), False, True)
        m.tube("Disc", pipe+[pipe[0]], .014, 8)
        for y in (.075,.198,.315):
            m.panel("Carbon", [(-2.29,s*y,.273),(-2.478,s*y,.092),(-2.02,s*y,.099)], (0,s,0))


def wheel(m):
    m.lathe("Tyre", [(.296,-.143),(.339,-.141),(.36,-.114),(.364,-.085),
                     (.364,.088),(.357,.121),(.337,.141),(.30,.147)], 64)
    m.lathe("Rim", [(.286,.135),(.286,-.143),(.301,-.144),(.308,.145),(.286,.135)], 64)
    m.lathe("Metal", [(.303,.145),(.3,.15),(.296,.15)], 64)
    m.lathe("Disc", [(.227,.05),(.226,.06),(.052,.06)], 48)
    m.lathe("Rim", [(.059,.046),(.063,.142),(.046,.16),(.001,.16)])
    m.lathe("Paint", [(.035,.161),(.032,.163),(.001,.163)])
    for a in steps(0, 2*pi, 12)[:-1]:
        for sign in (-1,1):
            def spoke(t, w):
                r = lerp(.052,.295,t)
                angle = a+sign*.136*t+w*.009/r
                return r*cos(angle), .136+.021*sin(t*pi), r*sin(angle)
            m.surface("Rim", steps(0,1,5), [-1,1], spoke, (0,1,0))
            m.tube("Metal" if sign == 1 else "Rim", [spoke(t,sign) for t in steps(0,1,5)], .003)


def create(context):
    collection = bpy.data.collections.new("X2")
    context.scene.collection.children.link(collection)
    root = bpy.data.objects.new("X2", None)
    root.empty_display_size = .22
    collection.objects.link(root)
    materials = palette()
    for name, builder in (("Body", body), ("Cabin", cabin), ("Aero and lights", fascia)):
        mesh = Mesh()
        builder(mesh)
        mesh.object(name, materials, collection, root)
    rim = Mesh()
    wheel(rim)
    first = rim.object("Wheel_FL", materials, collection, root)
    first.location = (AXLES[1], WHEEL_TRACK, WHEEL_RADIUS)
    for name, x, side in (("Wheel_FR", AXLES[1], -1), ("Wheel_RL", AXLES[0], 1),
                          ("Wheel_RR", AXLES[0], -1)):
        obj = first.copy()
        collection.objects.link(obj)
        obj.name = name
        obj.location = (x, WHEEL_TRACK*side, WHEEL_RADIUS)
        obj.rotation_euler.z = pi if side < 0 else 0
    return root


class X2_OT_create(bpy.types.Operator):
    bl_idname = "mesh.add_x2"
    bl_label = "X2"
    bl_options = {'REGISTER', 'UNDO'}

    def execute(self, context):
        root = create(context)
        root.location = context.scene.cursor.location
        bpy.ops.object.select_all(action='DESELECT')
        root.select_set(True)
        context.view_layer.objects.active = root
        return {'FINISHED'}


def menu(self, _context):
    self.layout.operator(X2_OT_create.bl_idname, icon='AUTO')


def register():
    bpy.utils.register_class(X2_OT_create)
    bpy.types.VIEW3D_MT_mesh_add.append(menu)


def unregister():
    bpy.types.VIEW3D_MT_mesh_add.remove(menu)
    bpy.utils.unregister_class(X2_OT_create)
