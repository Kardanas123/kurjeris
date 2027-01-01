"""Installable Blender add-on for the X2 concept exterior."""
bl_info = {
    "name": "Kurjeris X2",
    "author": "Kurjeris",
    "version": (0, 4, 0),
    "blender": (4, 5, 0),
    "location": "Add > Mesh > X2",
    "category": "Add Mesh",
}

from math import cos, pi, sin, sqrt

import bpy
from mathutils import Vector


AXLES = (-1.62, 1.41)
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


def carbon_weave(material, shader):
    # Object coordinates keep the weave at the same scale across separate parts.
    graph = material.node_tree
    if graph.nodes.get("X2 weave"):
        return
    coords = graph.nodes.new("ShaderNodeTexCoord")
    mapping = graph.nodes.new("ShaderNodeMapping")
    mapping.inputs["Rotation"].default_value = (.31,.785,.42)
    mapping.inputs["Scale"].default_value = (1,1.8,1)
    weave = graph.nodes.new("ShaderNodeTexChecker")
    weave.name = "X2 weave"
    weave.inputs["Scale"].default_value = 205
    weave.inputs["Color1"].default_value = color("17191E")
    weave.inputs["Color2"].default_value = color("30333A")
    graph.links.new(coords.outputs["Object"],mapping.inputs["Vector"])
    graph.links.new(mapping.outputs["Vector"],weave.inputs["Vector"])
    graph.links.new(weave.outputs["Color"],shader.inputs["Base Color"])
    shader.inputs["Coat Weight"].default_value = .38
    shader.inputs["Coat Roughness"].default_value = .21
    for i,node in enumerate((coords,mapping,weave)):
        node.location = (-1040+i*245,320)


def palette():
    specs = {
        "Paint": ("CE9331", .86, .23), "Glass": ("101922", .45, .12),
        "Carbon": ("202127", .44, .31), "Black": ("0B0B10", .22, .45),
        "Rim": ("191B20", .66, .215), "Tyre": ("212226", .02, .57),
        "Caliper": ("C27C1E", .54, .28),
        "Metal": ("BAC2CF", .9, .22), "Disc": ("65666A", .78, .35),
        "Projector": ("FFF1DB", .27, .12),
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
        if name in ("Lens", "Ruby", "Projector"):
            shader.inputs["Emission Color"].default_value = mat.diffuse_color
            shader.inputs["Emission Strength"].default_value = 2.5 if name == "Ruby" else 4
        if name == "Carbon":
            carbon_weave(mat, shader)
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
    (-1.78, 1.074, .742, .81, .759),
    (-1.62, 1.075, .722, .82, .79),
    (-1.22, 1.055, .715, .819, .742),
    (-.94, 1.01, .693, .722, .618),
    (-.46, .944, .675, .645, .579),
    (.26, .914, .656, .619, .551),
    (.71, .967, .643, .66, .584),
    (.98, 1.035, .625, .769, .666),
    (1.19, 1.061, .602, .837, .779),
    (1.41, 1.065, .58, .851, .812),
    (1.54, 1.062, .567, .844, .791),
    (1.68, 1.055, .546, .798, .722),
    (1.804, 1.044, .524, .726, .636),
    (1.92, 1.031, .507, .666, .591),
    (2.045, 1.008, .487, .608, .563),
    (2.15, .991, .461, .565, .539),
    (2.24, .977, .431, .539, .526),
]
PROFILES = list(zip(*SECTIONS))


def section(x):
    return [profile(list(zip(PROFILES[0], values)), x) for values in PROFILES[1:]]


def deck(x, t, s):
    w, h, crown, edge = section(x)
    z = profile([(0, h), (.32, h-.009), (.57, h-.035), (.63, h-.041),
                 (.704, lerp(h, crown, .81)), (.79, crown-.01), (.866, crown),
                 (.94, lerp(crown, edge, .24)), (1, edge)], t)
    # Narrow the hood at the nose without moving the wheel arches.
    blend = min(1, max(0, (x-.99)/.81))
    t -= blend * profile([(0,0),(.63,.076),(.704,0),(1,0)], t)
    return (x - .144*t*t*max(0, (x-1.804)/.436), s*w*t, z)


def side_channel(m, s):
    back, nose = AXLES[0]+.393, AXLES[1]-.393
    # Match the leading and trailing edges of the wheel openings.
    stations = [back, -1.22, -.94, -.46, -.393, .26, .71, .757, .98, nose]
    outward = (0,s,0)

    def ledge(x,t):
        _,y,z = deck(x,1,s)
        d = profile([(0,0),(.38,.003),(.72,.012),(.9,.021),(1,.042)],t)
        return x, y-s*d, z-.073*t

    lip = [0,.38,.72,.9,1]
    m.surface("Paint",stations,lip,ledge,outward)
    m.tube("Carbon",[ledge(x,1) for x in stations],.006)
    # Each longitudinal rail follows one bend in the concave side skin.
    # Stagger the stations to sweep the lower edges back towards the axle.
    rails = [
        [ledge(x,1) for x in stations],
        [(back,1.022,.567),(-1.215,1.012,.557),(-.95,.876,.473),(-.51,.817,.448),
         (-.434,.814,.443),(.231,.801,.427),(.632,.836,.451),(.674,.849,.46),
         (.948,.917,.512),(nose,1.01,.538)],
        [(back,1.049,.463),(-1.17,1.037,.45),(-.952,.97,.416),(-.549,.896,.385),
         (-.459,.879,.377),(.201,.831,.348),(.545,.797,.335),(.681,.81,.323),
         (.934,.913,.329),(nose,1.028,.324)],
        [(back,1.053,.168),(-1.126,1.059,.175),(-.922,1.057,.171),(-.756,1.043,.164),
         (-.686,1.026,.163),(-.103,.825,.16),(.366,.778,.16),(.697,.796,.16),
         (.94,.977,.16),(nose,1.043,.16)],
        [(x,1.048,.126) for x in stations],
    ]
    for row in rails[1:]:
        row[:] = [(x,s*y,z) for x,y,z in row]

    def skin(i,t):
        j = min(int(t),len(rails)-2)
        point = Vector(rails[j][i]).lerp(Vector(rails[j+1][i]),t-j)
        point.y -= s*.018*sin(pi*(t-j)) if j in (1,2) else 0
        return point

    for j,mat in enumerate(["Black","Paint","Paint","Carbon"]):
        ts = steps(j,j+1,6)
        m.surface(mat,range(len(stations)),ts,skin,(0,s,1 if j == 3 else 0))
        for i in (4,7):
            m.tube("Black",[skin(i,t) for t in ts],.0032)
    for x in (-.393,.757):
        m.tube("Black",[deck(x,t,s) for t in (.73,.79,.866,.94,1)]
               +[ledge(x,t) for t in lip[1:]],.0032)

    def point(x,y,z):
        return Vector((x,s*y,z))

    # Sweep the carbon floor up towards the door crease, following the skin.
    def insert(u,v):
        start = Vector(rails[2][4]).lerp(Vector(rails[2][5]),.6)
        start.y += s*.017
        top = start.lerp(point(.734,.881,.302),u)
        bottom = point(-.651,1.029,.157).lerp(point(.866,.998,.142),u)
        p = top.lerp(bottom,v)
        p.y += s*(.012*sin(pi*v)+.023*sin(pi*u))
        return p

    grid = steps(0,1,8)
    m.surface("Carbon",grid,grid,insert,outward)
    m.tube("Rim",[insert(0,v) for v in grid],.004)
    m.tube("Rim",[insert(u,0) for u in grid],.004)

    # Recessed inlet behind the front wheel. The return is visible from the rear.
    def blade(t,u):
        top = point(.57,.987,.477).lerp(point(nose,1.048,.59),u)
        bottom = point(.871,1.038,.145).lerp(point(nose,1.052,.124),u)
        p = top.lerp(bottom,t)
        p.y += s*(.012*sin(pi*u)-.015*sin(pi*t))
        return p

    m.surface("Paint",grid,grid,blade,outward)
    m.tube("Paint",[blade(t,0) for t in grid],.009,8)
    m.surface("Carbon",grid,[0,1],lambda t,v: blade(t,0).lerp(
              point(.631+.165*t,.822,.449-.295*t),v),(-1,s,0))
    m.surface("Carbon",grid,[0,.25,.75,1],lambda u,v: blade(0,u).lerp(
              Vector(ledge(lerp(.57,nose,u),.68)),v),(0,s,1))
    for t in (.23,.43,.63,.83):
        p = blade(t,0)
        m.tube("Rim",[p+point(-.012,-.018,0),p+point(-.039,-.14,.005)],.005)

    # A thin outer sill, radiused on the upper edge and tucked in underneath.
    def skirt(x,j):
        y,z = [(1.037,.127),(1.058,.125),(1.066,.118),(1.067,.093),
               (1.061,.082),(.692,.09)][j]
        return x,s*(y-.023*sin(pi*(x-back)/(nose-back))),z
    m.surface("Carbon",stations,range(6),skirt,
              lambda x,j: (0,s,1 if j < 2 else -1))
    m.tube("Rim",[skirt(x,2) for x in stations],.003)
    m.tube("Paint",[skin(i,3) for i in range(5)],.005)


def body(m):
    xs = sorted(set(PROFILES[0]) | {a+.393*cos(i*pi/40) for a in AXLES for i in range(41)})
    for s in (-1, 1):
        for ts in ([0, .32, .57, .63], [.63, .704, .79, .866, .94, 1]):
            m.surface("Paint", xs, ts, lambda x, t: deck(x, t, s), (0, 0, 1))
        for a in AXLES:
            arc = [(a+.393*cos(i*pi/40), .364+.393*sin(i*pi/40)) for i in range(41)]
            arc = [(a+.393, .105)] + arc + [(a-.393, .105)]

            def lip(i, d):
                x, z = arc[i]
                return x, s*(section(x)[0]-d), z

            m.surface("Black", range(len(arc)), [0, .305], lip,
                      lambda i, d: (a-arc[i][0], 0, .364-arc[i][1]))
            m.tube("Carbon", [lip(i, 0) for i in range(len(arc))], .009)
            m.panel("Black", [lip(i, .305) for i in range(len(arc))], (0, s, 0))
            arch = [x for x in xs if a-.393 <= x <= a+.393]

            def haunch(x, t):
                _, y, z = deck(x, 1, s)
                low = .364+sqrt(max(0, .393**2-(x-a)**2))
                return x, y+s*.008*sin(t*pi), lerp(z, low, t)

            m.surface("Paint", arch, [0,.45,1], haunch, (0,s,0))

        side_channel(m,s)
        # Panel gap around the front service cover.
        m.tube("Black",[deck(x,.57,s) for x in xs if 1.19 <= x <= 2.045],.0026)
        for x in (1.19,2.045):
            m.tube("Black",[deck(x,t,s) for t in (0,.32,.57)],.0026)
        # Forward fender tapers into the side light recess.
        front = [x for x in xs if x >= AXLES[1]+.393]
        def cheek(x,t):
            u,y,z = deck(x,1,s)
            return u, y-s*.038*sin(t*pi), lerp(z,.115,t)
        m.surface("Paint",front,[0,.24,.71,1],cheek,(0,s,0))
        m.tube("Carbon", [deck(x, .63, s) for x in xs if x >= .71], .004)
        # Slender triangular air reliefs with transverse vanes.
        def slot(x,v):
            width = .017*(1-((x-1.602)/.451)**2)
            a,b,c = deck(x,.632+width*v,s)
            return a,b,c+.004
        m.surface("Black",steps(1.16,2.045,32),[0,1],slot,(0,0,1))
        for x in steps(1.277,1.926,5):
            m.tube("Paint",[slot(x+.022*v,v) for v in steps(0,1,6)],.004)
        for i in range(6):
            x = -1.972+i*.092
            def vent(u,v):
                a,b,c = deck(u,v,s)
                return a,b,c+.005
            m.surface("Black",[x,x+.068],[.742,.811,.88],vent,(0,0,1))
            m.tube("Paint",[vent(x,v) for v in steps(.742,.88,4)],.006)
        m.tube("Carbon", [deck(x,.7,s) for x in xs if -2.04 <= x <= -1.22],.005)
    m.panel("Black", [(x,y,.104) for x,y in [(-1.986,-.7),(2.1,-.7),(2.1,.7),(-1.986,.7)]], (0,0,-1))


def cabin(m):
    # Windshield corners sweep backwards towards the pillars.
    for s in (-1,1):
        def glass(u,v):
            x = lerp(.238,1.043,v)-(.099+.187*v)*u*u
            y = lerp(.542,.713,v)*u
            z = lerp(1.054,.604,v)+.048*sin(pi*v)-.049*u*u
            return x,s*y,z

        grid = steps(0,1,12)
        m.surface("Glass",grid,grid,glass,(1,0,1))
        for v in (0,1):
            m.tube("Black",[glass(u,v) for u in grid],.009)
        m.tube("Carbon",[glass(1,v) for v in grid],.022)
        m.tube("Paint",[(x,s*(abs(y)+.019),z) for x,y,z in [glass(1,v) for v in grid]],.009)
        def roof(u,v):
            return lerp(-.669+.048*u*u,.238-.099*u*u,v),s*.542*u,1.054-.049*u*u+.035*sin(pi*v)
        m.surface("Paint",grid,grid,roof,(0,0,1))
        m.tube("Paint",[roof(1,v) for v in grid],.015)
        def window(u,v):
            x,y,z = glass(1,v)
            return lerp(-.621+.228*v,x,u), y+s*.018*sin(u*pi), lerp(lerp(1.005,.61,v),z,u)+.035*sin(pi*u)*(1-v)
        m.surface("Glass",grid,grid,window,(0,s,0))
        for u in (0,.675):
            m.tube("Carbon",[window(u,v) for v in grid],.012 if u == 0 else .012)
        m.tube("Rim",[(x,y+s*.012,z) for x,y,z in [window(.675,v) for v in grid]],.003)
        m.tube("Black",[window(u,1) for u in grid],.012)
        def hatch(u,v):
            return lerp(-.669+.048*u*u,-1.96,v),s*lerp(.542,.472,v)*u,lerp(1.054,.752,v)-(.049-.026*v)*u*u
        m.surface("Glass",grid,grid,hatch,(0,0,1))
        for i in range(4):
            t = .16+i*.185
            def louvre(u,v):
                x,y,z = hatch(u,v)
                return x,y,z+.008+.026*(v-t)/.119
            m.surface("Carbon",grid,[t,t+.119],louvre,(0,0,1))
            m.tube("Rim",[louvre(u,t+.119) for u in grid],.008)
        def buttress(t,v):
            a = Vector(hatch(1,t))
            b = Vector((lerp(-.393,-1.96,t),s*lerp(.713,.68,t),lerp(.61,.677,t)))
            return a.lerp(b,v)
        m.surface("Paint",grid,grid,buttress,(0,s,1))
        m.tube("Paint",[hatch(1,t) for t in grid],.014)
        m.tube("Carbon",[buttress(t,1) for t in grid],.007)
        m.panel("Paint",[buttress(0,1),buttress(1,1),(-1.96,s*.68,.55),(-.393,s*.713,.55)],(0,s,0))


def front(m):
    for s in (-1,1):
        def face(y,z,d=0):
            return 2.24-.144*(y/.977)**2+d,s*y,z

        def trim(mat,pts,d,r):
            m.tube(mat,[face(y,z,d) for y,z in pts],r,8)

        def duct(outline, center, depth):
            # A rolled edge, the inner walls, and a deep grille.
            def ring(i,j):
                y,z = outline[i]
                scale,d = [(1.112,.003),(1.063,.041),(1,.042),(.932,.018),(.81,-depth)][j]
                return face(lerp(center[0],y,scale),lerp(center[1],z,scale),d)
            for i,mat in enumerate(["Carbon","Paint","Rim","Black"]):
                m.surface(mat,range(len(outline)),[i,i+1],ring,(1,0,0),False,True)
            m.panel("Black",[ring(i,4) for i in range(len(outline))],(1,0,0))
            for z in steps(.21,.41,7):
                m.tube("Rim",[face(.64,z,-depth+.006),face(.858,z,-depth+.006)],.003)
            for y in steps(.651,.853,9):
                m.tube("Carbon",[face(y,.21,-depth+.009),face(y,.384,-depth+.009)],.0025)

        outer = [(.494,.19),(.574,.353),(.917,.478),(.903,.228),(.877,.16),(.57,.158)]
        duct(outer,(.733,.293),.131)
        # The upper eyebrow overhangs a black projector housing.
        def brow(t):
            _,y,z = deck(2.24,t,s)
            return face(abs(y),z-.014,.034)
        ts = [0,.32,.57,.63,.704,.79,.866,.94,1]
        m.surface("Paint",ts,[0,1],lambda t,v: Vector(deck(2.24,t,s)).lerp(
                  Vector(brow(t)),v),(1,0,1))
        for a,b in zip(ts,ts[1:]):
            p,q = brow(a),brow(b)
            def base(point):
                y = abs(point[1])
                return face(y,profile([(0,.399),(.547,.35),(.929,.483),(.977,.49)],y),.024)
            m.panel("Black",[p,q,base(q),base(p)],(1,0,0))

        for y,r in [(.697,.024),(.747,.013)]:
            z = .427+(y-.697)*.36
            def projector(a,t):
                k,d = [(1.42,.033),(1.19,.047),(.87,.048),(.55,.049),(.05,.053)][t]
                return face(y+r*k*cos(a),z+.53*r*k*sin(a),d)
            for i,mat in enumerate(["Rim","Metal","Glass","Projector"]):
                m.surface(mat,steps(0,2*pi,24)[:-1],[i,i+1],projector,(1,0,0),True,True)
        rim = [(.474,.243),(.559,.353),(.917,.482)]
        trim("Lens",rim,.052,.006)
        # Separate white side marker ahead of the wheel.
        side = [(2.157,s*.933,.489),(2.106,s*.982,.497),
                (2.022,s*1.013,.522),(1.915,s*1.035,.558),(1.817,s*1.048,.593)]
        m.surface("Black",range(len(side)),[-.019,.015],
                  lambda i,d: (side[i][0],side[i][1],side[i][2]+d),(0,s,0))
        m.tube("Projector",[(x,y+s*.004,z) for x,y,z in side[1:]],.005)
        # Outer buttress kicks forward towards the floor.
        corners = [(.925,.486,.034),(.975,.515,.008),(1.012,.103,.123),
                   (.926,.103,.106),(.899,.216,.063)]
        m.panel("Paint",[face(*p) for p in corners],(1,0,0))
        m.panel("Paint",[face(*corners[1]),face(*corners[2]),(2.096,s*.977,.106),
                         (2.096,s*.977,.526)],(0,s,0))
        m.tube("Rim",[face(*p) for p in [corners[0],corners[4],corners[3]]],.007)
        m.panel("Carbon",[face(y,z,.023) for y,z in [(.546,.226),(.594,.221),(.847,.217),(.875,.231),(.843,.196),(.589,.194)]],(1,0,1))
        trim("Rim",[(.555,.224),(.806,.22),(.867,.23)],.029,.007)
        # Central opening sinks behind the gold lower lip.
        m.panel("Black",[face(y,z,-.107) for y,z in [(0,.432),(.588,.396),(.458,.178),(0,.178)]],(1,0,0))
        for z in steps(.218,.369,10):
            m.tube("Black",[face(y,z,-.094) for y in steps(0,.328+z*.55,9)],.003)
        mouth = [(0,.399),(.31,.38),(.545,.352),(.45,.207),(0,.207)]
        m.surface("Black",range(len(mouth)),[-.117,.027],lambda i,d: face(*mouth[i],d),(1,0,0),False)
        trim("Paint",mouth[2:],.039,.008)
        m.panel("Carbon",[face(y,z,.028) for y,z in [(.063,.196),(.451,.196),(.566,.12),(.063,.115)]],(1,0,0))
        m.panel("Paint",[face(y,z,.027) for y,z in [(.427,.192),(.555,.38),(.499,.185),(.902,.137),(.92,.11),(.537,.103)]],(1,0,0))
        m.panel("Black",[face(y,z,-.112) for y,z in [(0,.207),(.11,.207),(.11,.1),(0,.1)]],(1,0,0))
        m.panel("Carbon",[face(.063,.196,.028),face(.063,.115,.028),
                          face(.063,.1,-.112),face(.063,.196,-.112)],(0,-s,0))
        # Two rounded splitter blades with a stepped lower edge.
        outline = [(.061,2.346),(.085,2.384),(.173,2.401),(.507,2.396),
                   (.816,2.368),(.977,2.331),(1.039,2.276),(1.057,2.187)]
        def blade(i,j):
            y,x = outline[i]
            offset,z = [(0,.064),(.006,.078),(0,.088),(-.019,.099),(-.042,.103)][j]
            return x+offset,s*y,z+.012*y*y
        for j,mat in enumerate(["Black","Rim","Carbon","Rim"]):
            m.surface(mat,range(len(outline)),[j,j+1],blade,(1,0,1))
        m.surface("Carbon",range(len(outline)),[0,1],
                  lambda i,v: Vector(blade(i,4)).lerp(Vector((1.815,s*outline[i][0],.106)),v),(0,0,1))
        m.panel("Carbon",[blade(0,j) for j in range(5)]+[(1.815,s*.061,.106),(1.815,s*.061,.064)],(0,-s,0))


def rear(m):
    for s in (-1,1):
        def panel(mat,pts,normal=(-1,0,0)):
            m.panel(mat,[(x,s*y,z) for x,y,z in pts],normal)

        def line(mat,pts,r):
            m.tube(mat,[(x,s*y,z) for x,y,z in pts],r,8)

        # Thin swept trailing edge over open channels behind the wheels.
        panel("Paint",[(-2.28,0,.742),(-2.28,1.045,.735),(-2.368,1.087,.748),(-2.314,0,.744)],(0,0,1))
        panel("Carbon",[(-2.314,0,.744),(-2.368,1.087,.748),(-2.328,.975,.671),(-2.297,0,.656)])
        panel("Black",[(-2.31,.593,.675),(-2.355,1.036,.716),(-2.282,.679,.562)])
        line("Ruby",[(-2.329,0,.694),(-2.344,.654,.699),(-2.375,1.073,.73)],.013)
        line("Ruby",[(-2.368,1.059,.726),(-2.295,.684,.579),(-2.341,.594,.699)],.008)
        panel("Carbon",[(-2.28,1.045,.735),(-2.008,1.064,.724),(-2.008,1.065,.51),(-2.322,1.058,.685)],(0,s,0))
        panel("Black",[(-2.021,0,.692),(-2.021,1.028,.727),(-2.021,1.027,.108),(-2.021,0,.106)])
        panel("Carbon",[(-2.294,0,.661),(-2.317,.616,.68),(-2.238,.389,.476),(-2.199,0,.467)])
        panel("Black",[(-2.199,0,.467),(-2.238,.389,.476),(-2.145,.577,.237),(-2.13,0,.267)])
        panel("Rim",[(-2.13,0,.267),(-2.145,.577,.237),(-2.019,.539,.106),(-2.019,0,.106)])
        # Diffuser strakes flare outward, leaving the central tunnel open.
        ribs = [(-2.312,.613,.68),(-2.242,.388,.475),(-2.295,.551,.302),(-2.467,.735,.078)]
        for i,j in zip(ribs,ribs[1:]):
            panel("Carbon",[i,j,(-2.026,j[1]+.112,j[2]),(-2.026,i[1]+.112,i[2])],(0,s,0))
        line("Rim",ribs,.014)
        panel("Carbon",[ribs[0],ribs[1],ribs[2],ribs[3],(-2.213,.856,.114),(-2.145,.903,.587)])
        for y in (.831,.884,.937,.99):
            line("Carbon",[(-2.085,y,.631),(-2.126,y-.032,.324),(-2.129,y-.039,.141)],.009)
        panel("Black",[(-2.147,.903,.587),(-2.211,.855,.112),(-2.017,1.037,.117),(-2.017,1.028,.676)])
        panel("Carbon",[(-2.467,.735,.078),(-2.38,1.089,.079),(-1.999,1.055,.103),(-2.018,.637,.123)],(0,0,1))
        line("Carbon",[(-2.467,.735,.078),(-2.38,1.089,.079),(-2.001,1.058,.094)],.014)
        panel("Carbon",[(-2.465,.735,.084),(-2.253,.435,.194),(-2.019,.382,.15),(-2.021,.72,.125)],(0,0,1))
        line("Ruby",[(-2.436,.69,.096),(-2.255,.456,.189)],.008)
        for y in (.18,.315):
            panel("Carbon",[(-2.124,y,.242),(-2.237,y,.154),(-2.019,y,.111)],(0,s,0))

        pipe = [(.135,.354),(.15,.43),(.168,.444),(.299,.444),(.321,.42),(.333,.348),(.314,.322),(.15,.322)]
        def exhaust(i,j):
            y,z = pipe[i]
            x,k = [(-2.17,1.14),(-2.337,1.14),(-2.352,1.02),(-2.343,.91),(-2.235,.89)][j]
            return x,s*lerp(.234,y,k),lerp(.383,z,k)
        for j,mat in enumerate(["Rim","Metal","Disc","Black"]):
            m.surface(mat,range(len(pipe)),[j,j+1],exhaust,(-1,0,0),False,True)
        m.panel("Black",[exhaust(i,4) for i in range(len(pipe))],(-1,0,0))
        panel("Rim",[(-2.282,0,.566),(-2.282,.201,.566),(-2.287,.193,.505),(-2.287,0,.505)])
        for i in range(7):
            y = .008+i*.025
            line("Ruby",[(-2.292,y,.532),(-2.292,y+.017,.532)],.006)
        line("Lens",[(-2.237,.002,.468),(-2.237,.099,.468)],.004)


def brake_caliper(m):
    # The caliper is fixed to the upright, independent of wheel roll.
    def cast(t,j):
        r,y = [(.176,.019),(.173,.072),(.181,.089),(.196,.094),
               (.245,.094),(.26,.08),(.268,.048),(.264,.008),(.179,.008)][j]
        a = .45*t
        r -= .017*abs(t)**5
        return r*cos(a),y,r*sin(a)

    ts = steps(-1,1,14)
    m.surface("Caliper",ts,range(9),cast,lambda t,j: (-1,1,0) if j < 2 else (1,1,0))
    for t in (-1,1):
        m.panel("Caliper",[cast(t,j) for j in range(9)],(0,0,t))
    for t in (-.68,0,.68):
        m.tube("Caliper",[cast(t,j) for j in range(2,7)],.008,8)
    m.tube("Black",[(.221,.095,z) for z in (-.036,.036)],.005)
    for z in (-.062,.062):
        m.panel("Rim",[(.205+.008*cos(a),.095,z+.008*sin(a))
                       for a in steps(0,2*pi,6)[:-1]],(0,1,0))


def rotor(m):
    m.lathe("Disc",[(.239,.012),(.242,.018),(.242,.044),(.237,.05),(.131,.05)],72)
    m.lathe("Rim",[(.132,.05),(.114,.064),(.055,.064)],48)
    for r in (.135,.148,.214,.232):
        m.lathe("Rim",[(r,.05),(r-.001,.051)],72)
    for a in steps(0,2*pi,24)[:-1]:
        for j,r in enumerate((.161,.179,.197,.222)):
            x,z = r*cos(a+.045*j),r*sin(a+.045*j)
            m.panel("Black",[(x+.004*cos(b),.0504,z+.004*sin(b))
                             for b in steps(0,2*pi,7)[:-1]],(0,1,0))


def wheel(m):
    # Grooved tread and two concentric shoulders on the sidewall.
    tyre = [(.296,-.143),(.339,-.141),(.36,-.114),(.364,-.095)]
    for y in (-.072,-.025,.025,.072):
        tyre.extend([(.364,y-.005),(.356,y-.003),(.356,y+.003),(.364,y+.005)])
    tyre.extend([(.364,.088),(.357,.121),(.337,.141),(.319,.147),(.30,.147)])
    m.lathe("Tyre",tyre,72)
    m.lathe("Black",[(.339,.14),(.335,.145),(.332,.144)],72)
    m.lathe("Rim",[(.286,.135),(.286,-.143),(.301,-.144),(.308,.145),(.286,.135)],72)
    m.lathe("Metal",[(.303,.145),(.3,.15),(.296,.15)],72)
    rotor(m)
    m.lathe("Rim",[(.068,.046),(.073,.124),(.049,.153),(.001,.153)])
    m.lathe("Metal",[(.036,.153),(.034,.156),(.031,.156)])
    m.lathe("Black",[(.031,.156),(.001,.156)])
    for a in steps(0,2*pi,6)[:-1]:
        def bolt(t,r):
            return .051*cos(a)+r*cos(t),.154-r*.25,.051*sin(a)+r*sin(t)
        m.surface("Disc",steps(0,2*pi,6)[:-1],[.001,.008],bolt,(0,1,0),False,True)
    # Forked spokes have a recessed web and polished leading edge.
    for a in steps(0,2*pi,10)[:-1]:
        for sign in (-1,1):
            def spoke(t,j):
                r = lerp(.058,.297,t)
                w,depth = [(-1,-.027),(-1,0),(.54,.002),(1,-.003),(1,-.027)][j]
                angle = a+sign*(.026+.126*t**1.7)+.035*t+w*lerp(.013,.0075,t)/r
                return r*cos(angle),.114+.032*t+.011*sin(t*pi)+depth,r*sin(angle)
            ts = steps(0,1,7)
            for j in range(4):
                mat = "Disc" if j == 2 and sign == 1 else "Rim"
                m.surface(mat,ts,[j,j+1],spoke,(0,1,0))
            if sign == 1:
                m.tube("Metal",[spoke(t,2) for t in ts[1:]],.0028)
        m.tube("Rim",[(.27*cos(a+b),.142,.27*sin(a+b)) for b in (-.128,0,.128)],.006)
        m.tube("Metal",[(.27*cos(a+b),.148,.27*sin(a+b)) for b in (-.128,0,.128)],.0016)


def create(context):
    collection = bpy.data.collections.new("X2")
    context.scene.collection.children.link(collection)
    root = bpy.data.objects.new("X2", None)
    root.empty_display_size = .22
    collection.objects.link(root)
    materials = palette()
    for name, builder in (("Body", body), ("Cabin", cabin), ("Front", front), ("Rear", rear)):
        mesh = Mesh()
        builder(mesh)
        mesh.object(name, materials, collection, root)
    rim = Mesh()
    wheel(rim)
    brake = Mesh()
    brake_caliper(brake)
    wheel_source = rim.object("Wheel_FL",materials,collection,root)
    brake_source = brake.object("Caliper_FL",materials,collection,root)
    for suffix,x,side in (("FL",AXLES[1],1),("FR",AXLES[1],-1),
                          ("RL",AXLES[0],1),("RR",AXLES[0],-1)):
        for source in (wheel_source,brake_source):
            obj = source
            if suffix != "FL":
                obj = source.copy()
                collection.objects.link(obj)
                obj.name = source.name.replace("_FL","_"+suffix)
            obj.location = (x,WHEEL_TRACK*side,WHEEL_RADIUS)
            obj.rotation_euler.z = pi if side < 0 else 0
            obj.rotation_euler.y = pi if source == brake_source and x*side > 0 else 0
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
