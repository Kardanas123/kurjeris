"""Installable Blender add-on for the Šilas R street-build exterior."""
bl_info = {
    "name": "Kurjeris Šilas R",
    "author": "Kurjeris",
    "version": (1, 2, 0),
    "blender": (4, 5, 0),
    "location": "Add > Mesh > Šilas R",
    "category": "Add Mesh",
}

from math import cos, pi, sin, sqrt

import bpy
from mathutils import Vector


REAR, FRONT = -1.938, 1.917
AXLES = (-1.315, 1.185)
WHEEL_RADIUS = .285
WHEEL_TRACK = .735
ARCH_RADIUS = .308
SILL = .099
STRIPE = .419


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
        "Paint": ("E4EBF3", .24, .225), "Edge": ("B3BFCA", .24, .30),
        "Seal": ("181A20", .08, .46), "Glass": ("18202D", .28, .165),
        "Rubber": ("16191F", .03, .55), "Intake": ("0B1017", .08, .51),
        "Lamp": ("909DA9", .63, .23), "Reflector": ("CCD8DF", .67, .21),
        "Amber": ("EA860F", .16, .26), "Red": ("BD1022", .23, .21),
        "Alloy": ("C5CED8", .68, .245), "Brake": ("686D75", .73, .36),
        "Metal": ("E2E9F0", .85, .17), "Decal": ("444B57", .22, .32),
        "Caliper": ("BB1524", .34, .26), "Sidewall": ("272A30", .03, .48),
        "Shadow": ("515D6F", .47, .28), "Recess": ("13171B", .23, .42),
        "Crystal": ("B5D2E6", .58, .166), "Ruby": ("D51826", .3, .215),
        "Cherry": ("6B0D1C", .32, .195), "Lens": ("F0F6FF", .36, .15),
        "Barrel": ("323942", .58, .34), "Indicator": ("B8490F", .22, .25),
    }
    materials = {}
    for name, (hexcode, metallic, roughness) in specs.items():
        key = "Šilas R / " + name
        mat = bpy.data.materials.get(key) or bpy.data.materials.new(key)
        mat.use_nodes = True
        mat.diffuse_color = color(hexcode)
        shader = mat.node_tree.nodes["Principled BSDF"]
        shader.inputs["Base Color"].default_value = mat.diffuse_color
        shader.inputs["Metallic"].default_value = mat.metallic = metallic
        shader.inputs["Roughness"].default_value = mat.roughness = roughness
        if name in ("Paint", "Glass", "Cherry", "Red"):
            shader.inputs["Coat Weight"].default_value = .35
            shader.inputs["Coat Roughness"].default_value = .17
        if name in ("Lens", "Ruby", "Amber"):
            shader.inputs["Emission Color"].default_value = mat.diffuse_color
            shader.inputs["Emission Strength"].default_value = .055 if name == "Ruby" else .16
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


def smooth(t):
    t = min(1, max(0, t))
    return t*t*(3-2*t)


def contour(keys, x):
    # Hermite interpolation with monotone slopes keeps the silhouette smooth.
    def slope(i):
        if i == 0 or i == len(keys)-1:
            return 0
        (a, b), (c, d), (e, f) = keys[i-1:i+2]
        u, v = (d-b)/(c-a), (f-d)/(e-c)
        return 2*u*v/(u+v) if u*v > 0 else 0
    for i, ((a, b), (c, d)) in enumerate(zip(keys, keys[1:])):
        if x <= c:
            t = max(0, (x-a)/(c-a))
            return lerp(b, d, smooth(t))+(c-a)*t*(1-t)*((1-t)*slope(i)-t*slope(i+1))
    return keys[-1][1]


def width(x):
    return contour(((REAR, .77), (-1.68, .812), (-1.32, .828), (-.8, .811),
                    (.52, .808), (1.18, .83), (1.61, .811), (FRONT, .788)), x)


def belt(x):
    return contour(((REAR, .778), (-1.70, .802), (-1.32, .809), (-.61, .790),
                    (.58, .753), (1.12, .726), (1.60, .673), (FRONT, .606)), x)


# The bumpers and lower rocker share the pinstripe datum and sill height.
BUMPER = ((SILL, .025), (.107, .086), (.117, .101), (.133, .102), (.148, .091),
          (.157, .067), (.177, .047), (.197, .041), (.226, .037), (.255, .050),
          (.310, .049), (.345, .045),
          (.364, .054), (.382, .080), (.397, .085), (.441, .085),
          (.454, .080), (.467, .066), (.472, .029), (.481, .009),
          (.504, .004), (.56, .001), (.65, 0), (.81, 0))
ROCKER = ((SILL, -.016), (.13, .004), (.151, .005), (.161, -.006),
          (.167, -.023), (.2, -.028), (.237, -.024), (.295, -.005),
          (.354, .003), (.49, .010), (.61, .013), (.70, .008), (.85, -.023))


def plan(x, t, z):
    # Wrap the same bumper section around both corners.
    nose = smooth((x-1.52)/.397)
    tail = smooth((-x-1.65)/.288)
    projection = profile(BUMPER, z)
    bend = .052*t*t + .099*abs(t)**6
    return x+(nose-tail)*(projection*(1-.80*abs(t)**6)-bend)


def side_width(x, z):
    edge = smooth((abs(x)-1.51)/.24)
    section = lerp(contour(ROCKER, z), profile(BUMPER, z)*.42, edge)
    # Flare the metal around the openings, tapering into the door skin.
    distance = min(abs(x-axle) for axle in AXLES)
    flare = smooth(1-(sqrt(distance**2+max(0, z-WHEEL_RADIUS)**2)-ARCH_RADIUS)/.092)
    shoulder = .026*smooth((z-belt(x)+.075)/.094)
    return width(x)+section+.019*flare-shoulder


def flank(x, z, side, offset=0):
    return Vector((plan(x, 1, z), side*(side_width(x, z)+offset), z))


def deck(x, t):
    z = belt(x)
    crown = .034*(1-t*t)+.036*(1-t**12)
    ridge = .013*smooth((x-.56)/.20)*smooth((FRONT-x)/.16)
    ridge *= smooth((abs(t)-.54)/.09)*(1-smooth((abs(t)-.68)/.25))
    return Vector((plan(x, t, z), side_width(x, z)*t, z+crown+ridge))


def band(mesh, material, xs, start, end, outward):
    mesh.surface(material, xs, (0, 1), lambda x, t: start(x) if not t else end(x), outward)


def arch_floor(x):
    dx = min(abs(x-axle) for axle in AXLES)
    return WHEEL_RADIUS+sqrt(max(0, ARCH_RADIUS**2-dx**2))


def body(mesh):
    spans = ((REAR, AXLES[0]-ARCH_RADIUS), (AXLES[0]+ARCH_RADIUS, AXLES[1]-ARCH_RADIUS),
             (AXLES[1]+ARCH_RADIUS, FRONT))
    xs = set()
    for start, end in spans:
        xs.update(steps(start, end, max(10, int((end-start)*9))))
    angles = steps(0, pi, 26)
    for axle in AXLES:
        xs.update(axle+ARCH_RADIUS*cos(a) for a in angles)
    xs = sorted({round(x, 7) for x in xs})
    ts = (0, .28, .51, .55, .60, .64, .70, .78, .85, .91, .95, .98, 1)
    mesh.surface("Paint", xs, [-t for t in ts[:0:-1]]+list(ts), deck, (0, 0, 1))
    for side in (-1, 1):
        normal = (0, side, 0)
        # Follow the arch with each row of the shoulder. At the ends the
        # same rows meet the bumper at its exact extrusion heights.
        levels = [WHEEL_RADIUS]+[z for z, _ in BUMPER if WHEEL_RADIUS < z <= .56]
        levels += [.61, .71, .81, .91, .965, 1]

        def upper(x, z):
            floor = arch_floor(x)
            h = belt(x)
            fixed = z if z <= .56 else lerp(.56, h, (z-.56)/.44)
            arch = lerp(floor, h, (z-WHEEL_RADIUS)/(1-WHEEL_RADIUS))
            clearance = min(abs(x-axle) for axle in AXLES)-ARCH_RADIUS
            near_wheel = 1-smooth(clearance/.11)
            return flank(x, lerp(fixed, arch, near_wheel), side)
        mesh.surface("Paint", xs, levels, upper, normal)
        for start, end in spans:
            stations = [x for x in xs if start-.00001 <= x <= end+.00001]
            levels = sorted({z for z, _ in ROCKER+BUMPER if z < WHEEL_RADIUS} | {WHEEL_RADIUS})
            mesh.surface("Paint", stations, levels, lambda x, z: flank(x, z, side), normal)

        for axle in AXLES:
            path = [(1, 0, SILL), (1, 0, .197)]
            path.extend((cos(a), sin(a), WHEEL_RADIUS) for a in angles)
            path.extend([(-1, 0, .197), (-1, 0, SILL)])

            def arch(q, section):
                u, v, height = q
                r, depth = section
                return flank(axle+(ARCH_RADIUS+r)*u, height+(ARCH_RADIUS+r)*v, side, depth)

            mesh.surface("Paint", path, ((.036, .0005), (.019, .003), (.009, .008),
                                         (0, .007), (-.002, -.005)), arch, normal)
            mesh.surface("Rubber", path, ((-.002, -.005), (-.002, -.25)), arch,
                         lambda q, d: (-q[0], 0, -q[1]))
            shadow = Vector((axle, side*.57, .139))
            mesh.surface("Intake", path, (0, .999),
                         lambda q, t: arch(q, (-.002, -.25)).lerp(shadow, t), normal)
        skirt = ((.185, -.004), (.164, .017), (.148, .021), (.127, .025),
                 (.105, .018), (.101, -.048))
        mesh.surface("Paint", steps(spans[1][0], spans[1][1], 29), skirt,
                     lambda x, q: flank(x, q[0], side, q[1]), normal)
        for end in spans[1]:
            mesh.surface("Edge", skirt, (0, .999),
                         lambda q, v: flank(end, q[0], side, q[1]).lerp(
                             flank(end, .138, side, -.048), v), (end, 0, 0))
        mesh.tube("Recess", [flank(x, .106, side, .015)
                             for x in steps(spans[1][0], spans[1][1], 14)], .004)
        for x in (-.699, .578):
            def door(z):
                return x+.027*smooth((z-.60)/.19)+.034*smooth((.29-z)/.12)
            zs = [.162, .167, .2, .237, .295, .354, .376, .475, .55, .61, .636, .699,
                  .75, belt(x)-.042, belt(x)-.021, belt(x)-.002]
            zs = sorted(set(zs))
            line = [flank(door(z), z, side, .003) for z in zs]
            line.extend(deck(door(zs[-1]), side*t)+Vector((0, 0, .002))
                        for t in (1, .982, .963))
            mesh.tube("Decal", line, .003)
        for z, h, start, end, mat, d in (
            (.493, .036, .699, .776, "Seal", .006),
            (.498, .026, .705, .770, "Indicator", .009),
        ):
            band(mesh, mat, steps(start, end, 6), lambda x: flank(x, z, side, d),
                 lambda x: flank(x, z+h, side, d), normal)
        # A pocket below the lift handle and a small barrel lock.
        for mat, w, h, depth in (("Shadow", .079, .026, .004),
                                  ("Edge", .076, .024, .006),
                                  ("Recess", .061, .016, .008)):
            mesh.surface(mat, steps(-1, 1, 9), (0, .05, .2, .8, .95, 1),
                         lambda t, v: flank(-.55+t*(w-.009*round_edge(v)),
                                            .695+h*(2*v-1), side, depth), normal)
        mesh.surface("Paint", steps(-1, 1, 10), ((.718, .007), (.715, .016),
                                                (.705, .019), (.695, .016), (.694, .011)),
                     lambda t, q: flank(-.55+t*.071, q[0], side, q[1]-.006*t**6), normal)
        mesh.surface("Metal", steps(0, 2*pi, 14)[:-1], (.0001, .007),
                     lambda a, r: flank(-.601+r*cos(a), .683+r*sin(a), side, .013),
                     normal, wrap=True)
        if side > 0:
            def rounded(v):
                return (1 if v >= 0 else -1)*abs(v)**.47
            mesh.tube("Decal", [flank(-1.005+.082*rounded(cos(a)), .658+.065*rounded(sin(a)),
                                       side, .002) for a in steps(0, 2*pi, 32)], .0023, 5)
        mesh.tube("Seal", [deck(x, side*(.963-.22*smooth((x-.55)/1.48)))+Vector((0, 0, .002))
                           for x in steps(.57, FRONT, 35)], .0036)
    mesh.surface("Intake", (REAR, FRONT), (-.599, .599),
                 lambda x, y: (x, y, .158), (0, 0, -1), False)


def mouldings(mesh):
    # Leave space for the wheel openings and breaks at the door edges.
    for side in (-1, 1):
        for start, end in ((REAR, -1.60), (-1.032, -.703), (-.695, .574),
                           (.582, .901), (1.47, FRONT)):
            xs = steps(start, end, max(5, int((end-start)*18)))
            section = ((-.034, .000), (-.030, .009), (-.025, .013), (.025, .013),
                       (.030, .010), (.033, .000))
            mesh.surface("Paint", xs, section,
                         lambda x, q: flank(x, STRIPE+q[0], side, q[1]), (0, side, 0))
            band(mesh, "Red", xs, lambda x: flank(x, STRIPE-.005, side, .014),
                 lambda x: flank(x, STRIPE+.005, side, .014), (0, side, 0))
            mesh.tube("Decal", [flank(x, STRIPE-.032, side, .005) for x in xs], .0024, 4)
    for sign, x in ((1, FRONT), (-1, REAR)):
        for side in (-1, 1):
            band(mesh, "Red", (STRIPE-.005, STRIPE+.005),
                 lambda z: flank(x, z, side, .014), lambda z: face(sign, side, z, .004),
                 (sign, side, 0))


# Each side window follows the same curved shell as the roof pillars.
def glass_side(x, v, side):
    rear, front = -1.805+.313*v, .613-.724*v
    t = (x-rear)/(front-rear)
    y = lerp(.765, .626, v)+.036*sin(pi*v)+.026*sin(pi*t)-.009*v**12
    z = lerp(.838-.043*t, 1.252+.029*sin(pi*t), v)
    return Vector((x, side*y, z))


def roof_point(t, u):
    x = lerp(-1.492, -.111, t)
    position = glass_side(x, 1, 1)
    position.y *= u
    position.z += .029*(1-u*u)+.016*(1-u**12)
    return position


def round_edge(v):
    edge = max(0, 1-min(v, 1-v)*6)
    return 1-sqrt(max(0, 1-edge*edge))


def cabin(mesh):
    us = steps(-1, 1, 22)
    levels = (0, .018, .06, .15, .31, .5, .69, .85, .94, .982, 1)
    for side in (-1, 1):
        normal = (0, side, .3)
        def panel(t, v):
            return glass_side(lerp(-1.805+.313*v, .613-.724*v, t), v, side)
        mesh.surface("Paint", steps(0, 1, 16), levels, panel, normal)
        def sill(t, v):
            p = panel(t, 0)
            return p.lerp(deck(p.x, side*.98), v)
        mesh.surface("Paint", steps(0, 1, 28), (0, 1), sill, normal)
        rear_corner = panel(0, 0)
        edge = rear_corner.y/side_width(REAR, belt(REAR))
        mesh.surface("Paint", steps(0, 1, 10), (0, 1),
                     lambda t, v: rear_corner.lerp(
                         deck(lerp(REAR, rear_corner.x, t), lerp(edge, side*.98, t)), v),
                     normal)
        for front in (False, True):
            for material, margin, depth in (("Seal", 0, .004), ("Glass", .016, .006)):
                def window(t, h):
                    v = lerp(.028+margin*2, .957-margin*2, h)
                    b_pillar = -.68+.13*v
                    rear_corner = .064*round_edge(h)
                    if front:
                        lo = b_pillar+.004+.013*round_edge(h)
                        hi = .588-.731*v-.06*round_edge(h)
                    else:
                        lo = -1.758+.316*v+rear_corner
                        hi = b_pillar-.008-.013*round_edge(h)
                    point = glass_side(lerp(lo+margin, hi-margin, t), v, side)
                    return point+Vector((0, side*depth, .3*depth))
                mesh.surface(material, steps(0, 1, 12), levels, window, normal)
                if material == "Seal":
                    outline = [window(t, 0) for t in steps(0, 1, 10)[:-1]]
                    outline.extend(window(1, h) for h in levels[:-1])
                    outline.extend(window(t, 1) for t in steps(1, 0, 10)[:-1])
                    outline.extend(window(0, h) for h in reversed(levels))
                    mesh.tube("Recess", outline, .005, 5)
        # Continuous black B-pillar and window sill trim.
        def divider(v, offset):
            return glass_side(-.68+.13*v+offset, v, side)+Vector((0, side*.008, .002))
        band(mesh, "Seal", steps(.025, .962, 12), lambda v: divider(v, -.028),
             lambda v: divider(v, .024), normal)
        band(mesh, "Seal", steps(-1.677, .535, 22),
             lambda x: glass_side(x, .024, side)+Vector((0, side*.007, .002)),
             lambda x: glass_side(x, .05, side)+Vector((0, side*.007, .002)), normal)
    for sign in (-1, 1):
        outward = (sign, 0, .75)
        def screen(u, v):
            p = glass_side(.613-.724*v if sign == 1 else -1.805+.313*v, v, 1)
            p.y *= u
            p.z += lerp(.03, .029, v)*(1-u*u)+.016*v*(1-u**12)
            curve = .041*sin(pi*v)
            if sign < 0:
                curve += .12*(1-v)
            p.x += sign*curve*(1-u*u)
            return p
        mesh.surface("Paint", us, levels, screen, outward)
        def threshold(u, v):
            p = screen(u, 0)
            base_x = REAR if sign < 0 else p.x
            return p.lerp(deck(base_x, p.y/side_width(base_x, belt(base_x))), v)
        mesh.surface("Paint", us, (0, 1), threshold, outward)
        for material, margin, depth in (("Seal", 0, .004), ("Glass", .038, .006)):
            def glazing(u, h):
                v = lerp(.017+margin, .963-margin, h)
                p = screen(u*(.977-margin-.039*round_edge(h)), v)
                return p+Vector((sign*depth, 0, depth))
            mesh.surface(material, us, levels, glazing, outward)
        for v in (.028, .948):
            mesh.tube("Seal", [screen(u, v)+Vector((sign*.006, 0, .006))
                               for u in steps(-.95, .95, 26)], .007)
        for center in ((-.44, .39) if sign > 0 else (.12,)):
            mesh.tube("Seal", [screen(u, .092+.035*u)+Vector((sign*.015, 0, .012))
                               for u in steps(center-.342, center+.334, 16)], .009)
            mesh.tube("Recess", [screen(center-.29, .022)+Vector((sign*.014, 0, .012)),
                                  screen(center-.2, .055)+Vector((sign*.024, 0, .016)),
                                  screen(center, .092+.035*center)+Vector((sign*.023, 0, .015))], .009)
        for side in (-1, 1):
            mesh.tube("Seal", [screen(side*.971, v)+Vector((sign*.006, 0, .007))
                               for v in levels], .006)
    mesh.surface("Paint", steps(0, 1, 22), us, roof_point, (0, 0, 1))
    # Flush sunroof, as on the original white street build.
    for mat, margin, depth in (("Seal", 0, .002), ("Glass", .014, .004)):
        mesh.surface(mat, steps(-1, 1, 18), levels,
                     lambda u, h: roof_point(lerp(.415+margin, .815-margin, h),
                                             u*(.664-margin-.047*round_edge(h)))+
                     Vector((0, 0, depth)), (0, 0, 1))
    for sign in (-1, 1):
        mesh.tube("Seal", [roof_point(t, sign*.923)+Vector((0, 0, .003))
                           for t in steps(.002, .996, 20)], .006)
        band(mesh, "Edge", steps(0, 1, 18),
             lambda t: roof_point(t, sign*.923)+Vector((0, 0, .002)),
             lambda t: roof_point(t, sign*.938)+Vector((0, 0, .002)), (0, 0, 1))
    spoiler = ((-1.443, 1.256), (-1.535, 1.272), (-1.638, 1.274),
               (-1.66, 1.269), (-1.65, 1.248), (-1.485, 1.233))
    mesh.surface("Paint", us, spoiler,
                 lambda u, p: (p[0]+.043*u*u, .635*u, p[1]+.036*(1-u*u)),
                 lambda u, p: (-1, 0, 1 if p[0] > -1.66 and p[1] > 1.25 else -1))
def face(sign, u, z, depth=0):
    x = FRONT if sign > 0 else REAR
    y = side_width(x, z)*u
    return Vector((plan(x, u, z)+sign*depth, y, z))


def grille(mesh):
    # The front shell stops at the mouth. Each return turns into the
    # bumper, so the mesh and crossbars sit behind the white rolled lip.
    def mouth(u, v, depth):
        edge = 1-.022*v-.052*abs(v)**6
        return face(1, .53*u*edge, .278+.092*v*(1-.18*u**10), depth)
    us = steps(-1, 1, 20)
    vs = [2*(z-.157)/.225-1 for z, _ in BUMPER if .157 <= z <= .382]
    mesh.surface("Intake", us, vs, lambda u, v: mouth(u, v, -.046), (1, 0, 0))
    for sign in (-1, 1):
        for horizontal in (True, False):
            def rim(t, cross):
                extent, d = cross
                u, v = (t, sign) if horizontal else (sign, t)
                p = mouth(u, v, d)
                p.y *= extent
                p.z = .278+(p.z-.278)*extent
                return p
            span = us if horizontal else vs
            inward = (0, 0, -sign) if horizontal else (0, -sign, 0)
            mesh.surface("Paint", span, ((1.045, -.001), (1.024, .003), (1, .002),
                                         (.996, -.008)), rim, (1, 0, 0))
            mesh.surface("Recess", span, ((.996, -.008), (.992, -.047)), rim, inward)
            def surround(t, f):
                p = rim(t, (1.045, -.001))
                if horizontal:
                    q = face(1, .56*t, .382 if sign > 0 else .157)
                else:
                    q = face(1, .56*sign, lerp(.157, .382, (t+1)/2))
                return p.lerp(q, f)
            mesh.surface("Paint", span, (0, 1), surround, (1, 0, 0))
    for u in steps(-.963, .963, 53):
        band(mesh, "Barrel", (-.96, 0, .96), lambda v: mouth(u, v, -.033),
             lambda v: mouth(u+.007, v, -.033), (1, 0, 0))
    for v in (-.68, -.32, .04, .40, .76):
        mesh.tube("Brake", [mouth(u, v, -.019) for u in us], .0045, 5)
    for u in (-.71, .71):
        mesh.tube("Recess", [mouth(u, v, -.014) for v in vs], .007, 5)


def headlights(mesh, side):
    # Keep the bezel below the hood, including the roll over the fender.
    def lamp(u, v, depth):
        left = .35+.092*v+.029*round_edge(v)
        right = .998-.010*v-.016*round_edge(v)
        t = lerp(left, right, u)
        z = lerp(.490+.014*t**4, deck(FRONT, t).z-.012, v)
        return face(1, side*t, z, depth+.009*(1-v))

    outward = (1, side*.24, .12)
    levels = (0, .03, .085, .17, .35, .63, .82, .92, .97, 1)
    for mat, w, h, depth in (("Seal", 0, 0, .005), ("Metal", .012, .04, .008),
                             ("Shadow", .021, .073, .010)):
        mesh.surface(mat, steps(w, 1-w, 14), levels,
                     lambda u, v: lamp(u, lerp(h, 1-h, v), depth), outward)

    for c, radius in ((.22, .175), (.55, .141)):
        def reflector(a, r):
            def squared(t):
                return (1 if t > 0 else -1)*abs(t)**.64
            return lamp(c+radius*r*squared(cos(a)), .50+.341*r*squared(sin(a)),
                        .014+.010*r*r)
        for mat, inner, outer in (("Lens", .01, .19), ("Crystal", .19, .40),
                                  ("Metal", .40, .78), ("Reflector", .78, 1)):
            mesh.surface(mat, steps(0, 2*pi, 20)[:-1], (inner, outer), reflector,
                         outward, wrap=True)
    for v in (.23, .42, .69):
        band(mesh, "Crystal", steps(.07, .689, 14), lambda u: lamp(u, v, .025),
             lambda u: lamp(u, v+.032, .025), outward)
    mesh.surface("Crystal", steps(.735, .97, 10), levels,
                 lambda u, v: lamp(u, .10+.8*v, .015), outward)
    for u in steps(.752, .96, 9):
        band(mesh, "Reflector", (.15, .41, .83), lambda v: lamp(u, v, .018),
             lambda v: lamp(u+.009, v, .019), outward)
    mesh.tube("Seal", [lamp(.719, v, .016) for v in levels], .004)
    mesh.tube("Lens", [lamp(u, .118, .022) for u in steps(.046, .946, 24)], .003)
    mesh.tube("Seal", [lamp(u, .997, .006) for u in steps(0, 1, 24)], .004)
    mesh.tube("Shadow", [lamp(.993, v, .004) for v in levels], .005)

    # Recessed combination lamp with a clear lens over the amber turn signal.
    def signal(u, v, d):
        t = lerp(.569, .935, u)
        z = .297+(.052-.008*t*t)*(2*v-1)*(1-.18*(2*u-1)**8)
        return face(1, side*t, z, d)
    for name, margin, depth in (("Edge", 0, .004), ("Seal", .043, .006),
                                ("Shadow", .085, .008), ("Metal", .15, .01)):
        mesh.surface(name, steps(.25*margin, 1-.25*margin, 16), (0, .3, .7, 1),
                     lambda u, v: signal(u, lerp(margin, 1-margin, v), depth), outward)
    for u in steps(.06, .934, 30):
        amber = .33 < u < .62
        band(mesh, "Indicator" if amber else "Crystal", (.16, .44, .83),
             lambda v: signal(u, v, .014), lambda v: signal(u+.026, v, .014), outward)
        band(mesh, "Amber" if amber else "Metal", (.22, .68),
             lambda v: signal(u, v, .015), lambda v: signal(u+.008, v, .016), outward)


def fascia(mesh, sign):
    end_x = FRONT if sign > 0 else REAR
    outward = (sign, 0, 0)
    us = steps(-1, 1, 40)
    zs = [z for z, _ in BUMPER if z < belt(end_x)]
    def shell(u, z):
        return face(sign, u, z) if z != 1 else deck(end_x, u)
    if sign > 0:
        mesh.surface("Paint", us, [z for z in zs if z <= .157], shell, outward)
        for side in (-1, 1):
            mesh.surface("Paint", steps(.56*side, side, 16),
                         [z for z in zs if .157 <= z <= .382], shell, outward)
        zs = [z for z in zs if z >= .382]
    mesh.surface("Paint", us, [*zs, belt(end_x), 1], shell, outward)

    def stripe(mat, z, height, d):
        band(mesh, mat, us, lambda u: face(sign, u, z, d),
             lambda u: face(sign, u, z+height, d), outward)
    stripe("Seal", .466, .006, .002)
    stripe("Red", STRIPE-.0055, .011, .004)
    stripe("Decal", .383, .004, .004)

    def lens(mat, start, end, lower, upper, depth, radius=.01, taper=0):
        def sample(t, v):
            edge = radius*round_edge(v)
            u = lerp(start+edge+taper*v, end-edge, t)
            return face(sign, u, lerp(lower, upper, v), depth)
        mesh.surface(mat, steps(0, 1, max(4, int(abs(end-start)*19))),
                     (0, .036, .10, .22, .77, .90, .964, 1),
                     sample, outward)

    if sign > 0:
        grille(mesh)
        lens("Intake", -.427, .427, .505, .523, .009)
        for side in (-1, 1):
            headlights(mesh, side)
    else:
        lens("Seal", -.997, .997, .535, .697, .006, .028)
        lens("Cherry", -.571, .571, .543, .689, .010)
        for side in (-1, 1):
            for start, end, mat in ((.578, .755, "Red"), (.761, .918, "Cherry"),
                                    (.924, .991, "Red")):
                lens(mat, side*start, side*end, .544, .688, .012, .012*side)
            lens("Red", .79*side, .899*side, .565, .663, .016, .027*side)
            for z in (.557, .579, .651, .669):
                mesh.tube("Ruby", [face(-1, t*side, z, .019)
                                   for t in steps(.603, .905, 12)], .004)
            for z in (.559, .575, .648, .663):
                band(mesh, "Cherry", steps(.585, .98, 22),
                     lambda t: face(-1, t*side, z, .018),
                     lambda t: face(-1, t*side, z+.004, .018), outward)
            # Tail lamps continue over the rear quarters.
            for material, offset, depth in (("Seal", .0, .006), ("Cherry", .009, .008)):
                def wrap(z, t):
                    p = face(-1, side*.983, z, depth+.009)
                    q = flank(REAR, z, side, depth)
                    return p.lerp(q, t)
                mesh.surface(material, steps(.535+offset, .697-offset, 6), (0, 1),
                             wrap, (-1, side, 0))
                band(mesh, material, steps(REAR, -1.785-offset, 14),
                     lambda x: flank(x, .535+offset, side, depth),
                     lambda x: flank(x, .697-offset-.03*(x-REAR), side, depth), (0, side, 0))
        stripe("Decal", .511, .005, .005)
        for side in (-1, 1):
            mesh.tube("Seal", [face(-1, side*.578, z, .017)
                               for z in (.535, .595, .659, .695)], .003)
            lens("Reflector", .581*side, .64*side, .593, .628, .024)
            mesh.tube("Shadow", [face(-1, side*.942, z, .003)
                                 for z in (.697, .733, .763, .793)], .003)
        lens("Recess", -.094, .094, .515, .538, .012)
        lens("Metal", -.012, .012, .519, .534, .014)

    # Central silver chevron and a framed plate.
    z = .596 if sign > 0 else .752
    lens("Seal", -.04, .04, z-.026, z+.026, .007)
    for side in (-1, 1):
        band(mesh, "Metal", (0, .03),
             lambda t: face(sign, side*t, z+.006-.79*t, .010),
             lambda t: face(sign, side*t, z+.017-.79*t, .010), outward)
    z = .372 if sign > 0 else .285
    for mat, w, h, depth in (("Seal", .18, .066, .096), ("Edge", .169, .055, .099)):
        depth -= .029 if sign < 0 else 0
        mesh.surface(mat, (-w, w), (-h, h),
                     lambda y, dz: (end_x+sign*(depth+.10*dz), y, z+dz), outward)
    for side in (-1, 1):
        band(mesh, "Seal", (-.066, .066),
             lambda dz: (end_x+sign*((.096 if sign > 0 else .067)+.10*dz), .18*side, z+dz),
             lambda dz: (end_x+sign*.042, .18*side, z+dz), (0, side, 0))


def detail(mesh):
    for side in (-1, 1):
        for axle in AXLES:
            def caliper(a, y):
                return axle-.129+.03*cos(a), side*(WHEEL_TRACK+y), WHEEL_RADIUS+.067*sin(a)
            mesh.surface("Caliper", steps(0, 2*pi, 14)[:-1], (.026, .058),
                         caliper, lambda a, y: (cos(a), 0, sin(a)), wrap=True)
            mesh.surface("Caliper", steps(0, 2*pi, 14)[:-1], (.001, 1),
                         lambda a, t: (axle-.129+.03*t*cos(a), side*(WHEEL_TRACK+.058),
                                       WHEEL_RADIUS+.067*t*sin(a)), (0, side, 0), wrap=True)
        mesh.tube("Seal", [(.47, .754*side, .826), (.45, .803*side, .840),
                           (.413, .863*side, .854)], .024, 8)
        mesh.surface("Seal", steps(0, 1, 8), (0, .5, 1),
                     lambda t, v: glass_side(lerp(.326, .55-.16*v, t), .035+.204*v, side)
                     +Vector((0, side*.011, .004)), (0, side, 0))
        def mirror(a, t):
            scale = sqrt(max(.0001, 1-t*t))
            return .433+.107*t, side*(.844+.115*scale*cos(a)), .861+.055*scale*sin(a)
        mesh.surface("Paint", steps(0, 2*pi, 26)[:-1], steps(-.54, 1, 14), mirror,
                     lambda a, t: (t, side*cos(a), sin(a)), wrap=True)
        mesh.tube("Seal", [mirror(a, -.54) for a in steps(0, 2*pi, 26)], .005)
        for mat, r, x in (("Seal", .857, .374), ("Lamp", .759, .371)):
            mesh.surface(mat, steps(0, 2*pi, 26)[:-1], (.0001, r),
                         lambda a, t: (x, side*(.844+.115*t*cos(a)), .861+.055*t*sin(a)),
                         (-1, 0, 0), wrap=True)
    for mat, start, end, r in (("Metal", -1.94, -2.098, .051),
                               ("Intake", -2.098, -2.101, .046)):
        mesh.surface(mat, steps(0, 2*pi, 32)[:-1], (0, 1),
                     lambda a, t: (lerp(start, end, t), .477+r*cos(a), .132+r*sin(a)),
                     lambda a, t: (0, cos(a), sin(a)), wrap=True)
    mesh.surface("Metal", steps(0, 2*pi, 32)[:-1], (.046, .051),
                 lambda a, r: (-2.102, .477+r*cos(a), .132+r*sin(a)), (-1, 0, 0), wrap=True)
    mesh.surface("Intake", steps(0, 2*pi, 32)[:-1], (.0001, .046),
                 lambda a, r: (-2.100, .477+r*cos(a), .132+r*sin(a)), (-1, 0, 0), wrap=True)


def wheel(mesh):
    mesh.lathe("Rubber", [
        (.195, -.098), (.24, -.1), (.268, -.093), (.282, -.077),
        (WHEEL_RADIUS, -.064), (WHEEL_RADIUS, .063), (.282, .077), (.274, .09),
        (.263, .097), (.241, .103), (.23, .102), (.224, .104), (.213, .102)])
    for r, y in ((.225, .104), (.264, .097)):
        mesh.lathe("Sidewall", [(r+.002, y-.001), (r, y+.002), (r-.002, y)])
    mesh.lathe("Barrel", [(.201, -.092), (.212, -.091), (.212, .096), (.175, .065)])
    mesh.lathe("Metal", [(.213, .096), (.219, .103), (.215, .109), (.207, .109),
                         (.203, .105), (.19, .104), (.182, .098), (.18, .088)])
    mesh.lathe("Brake", [(.023, .035), (.155, .035), (.158, .045), (.155, .047), (.023, .047)])
    mesh.lathe("Alloy", [(.001, .056), (.08, .056), (.086, .071), (.074, .089),
                         (.058, .093), (.034, .095), (.001, .095)])
    mesh.lathe("Recess", [(.029, .093), (.027, .097), (.001, .098)], 18)
    mesh.lathe("Metal", [(.023, .097), (.022, .101), (.018, .103), (.001, .103)], 18)
    mesh.lathe("Barrel", [(.016, .103), (.014, .105), (.001, .105)], 18)
    for i in range(5):
        a = 2*pi*i/5+pi/2
        def spoke(u, t):
            half = contour(((0, .588), (.27, .356), (.63, .224), (.84, .206), (1, .327)), t)
            angle = a+u*half
            r = lerp(.062, .188, t)
            y = .092+.015*sin(pi*t)-.013*abs(u)**5-.005*t
            return r*cos(angle), y, r*sin(angle)
        mesh.surface("Alloy", (-1, -.91, -.64, 0, .64, .91, 1),
                     steps(0, 1, 7), spoke, (0, 1, 0))
        for u in (-1, 1):
            mesh.surface("Alloy", steps(0, 1, 7), (0, 1),
                         lambda t, d: Vector(spoke(u, t))-Vector((0, .025*d, 0)),
                         (-u*sin(a), 0, u*cos(a)))

    def fastener(angle, radius, size, y, material, count):
        x, z = radius*cos(angle), radius*sin(angle)
        mesh.surface(material, steps(0, 2*pi, count)[:-1], (.0001, size),
                     lambda a, r: (x+r*cos(a), y-.28*r, z+r*sin(a)), (0, 1, 0), wrap=True)

    for i in range(4):
        angle = pi*i/2+.24
        fastener(angle, .047, .017, .103, "Barrel", 12)
        fastener(angle, .047, .011, .108, "Metal", 6)
    for i in range(30):
        fastener(pi*i/15, .197, .005, .109, "Recess", 6)
        fastener(pi*i/15, .197, .0032, .110, "Metal", 6)
    for i in range(18):
        fastener(pi*i/9, .141, .0042, .049, "Recess", 6)


def lettering(context, collection, root, material, text, mapping, weight=0):
    curve = bpy.data.curves.new(text, 'FONT')
    curve.body = text
    curve.resolution_u = 4
    curve.offset = weight
    curve.materials.append(material)
    obj = bpy.data.objects.new(text, curve)
    collection.objects.link(obj)
    context.view_layer.objects.active = obj
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    vertices = obj.data.vertices
    left, right = min(v.co.x for v in vertices), max(v.co.x for v in vertices)
    bottom, top = min(v.co.y for v in vertices), max(v.co.y for v in vertices)
    for v in vertices:
        v.co = mapping((v.co.x-left)/(right-left), (v.co.y-bottom)/(top-bottom))
    obj.data.update()
    obj.parent = root


def markings(context, collection, root, materials):
    for side in (-1, 1):
        for text, length, height, z, weight in (("DOHC", .445, .034, .339, .003),
                                                ("VTEC", .185, .038, .294, .026)):
            def graphic(u, v):
                x = -.012-side*(length*u-.214+.004*v)
                return flank(x, z+height*v, side, .003)
            lettering(context, collection, root, materials["Decal"], text, graphic, weight)
    for sign, end, z in ((1, FRONT, .372), (-1, REAR, .285)):
        def plate(u, v):
            return end+sign*((.103 if sign > 0 else .074)+.0056*(v-.5)), sign*.268*(u-.5), z+.056*(v-.5)
        lettering(context, collection, root, materials["Seal"], "ŠILAS R", plate, .014)
    lettering(context, collection, root, materials["Edge"], "Š I L A S",
              lambda u, v: face(-1, -.27*(u-.5), .597+.039*v, .015))


def create(context):
    collection = bpy.data.collections.new("Šilas R")
    context.scene.collection.children.link(collection)
    root = bpy.data.objects.new("Silas_R", None)
    root.empty_display_size = .22
    collection.objects.link(root)
    materials = palette()
    for name, builder in (("Body", body), ("Cabin", cabin), ("Aero and lights", None),
                          ("Pinstripe", mouldings), ("Exterior details", detail)):
        mesh = Mesh()
        if builder:
            builder(mesh)
        else:
            fascia(mesh, 1)
            fascia(mesh, -1)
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
    markings(context, collection, root, materials)
    return root


class SILAS_OT_create(bpy.types.Operator):
    bl_idname = "mesh.add_silas"
    bl_label = "Šilas R"
    bl_options = {'REGISTER', 'UNDO'}

    def execute(self, context):
        root = create(context)
        root.location = context.scene.cursor.location
        bpy.ops.object.select_all(action='DESELECT')
        root.select_set(True)
        context.view_layer.objects.active = root
        return {'FINISHED'}


def menu(self, _context):
    self.layout.operator(SILAS_OT_create.bl_idname, icon='AUTO')


def register():
    bpy.utils.register_class(SILAS_OT_create)
    bpy.types.VIEW3D_MT_mesh_add.append(menu)


def unregister():
    bpy.types.VIEW3D_MT_mesh_add.remove(menu)
    bpy.utils.unregister_class(SILAS_OT_create)
