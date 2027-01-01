"""Build the editable Beržų/Velžio site using Blender + Blosm.

The mesh export is for offline use. The current game does not load it.

blender -b --python-exit-code 1 --python tools/city/autoservisas.py
After saving edits in Blender, open that file in the background to export:
blender -b assets/buildings/autoservisas/autoservisas.blend --python-exit-code 1 \
  --python tools/city/autoservisas.py -- --export-only
"""
import json
import math
import sys
import tempfile
import xml.etree.ElementTree as ET
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
GAME = ROOT / "public/game"
ORIGIN = (1800, 850)
BLEND = ROOT / "assets/buildings/autoservisas/autoservisas.blend"
# OSM outlines used by the game. Dimensions above the ground are visual estimates.
BUILDINGS = {
    (1840.9, 835.8): ("Beržų 54", 6.6, "cladding"),
    (1874.4, 796.5): ("Velžio 48", 5.9, "block"),
    (1725.9, 909.8): ("Beržų 50", 8.0, "brick"),
    (1816.2, 924.7): ("Serviso kiemo dirbtuvės", 4.7, "brick"),
    (1774.2, 771.3): ("Daugiabutis prie sankryžos", 15.9, "block"),
    (1669.9, 845.6): ("Daugiabutis prie Dzūkų gatvės", 15.9, "block"),
}
COLORS = {
    "cladding": 0xA7A7A0, "yellow": 0xE2A62E, "rib": 0xCB9226,
    "block": 0xA49D8B, "brick": 0xBFAD88, "redbrick": 0xA15D48,
    "roof": 0x56595A, "cap": 0x737572, "concrete": 0x9F9786,
    "trim": 0xE2E0D3, "glass": 0x344953, "glass light": 0x5D7177,
    "shadow": 0x252A29, "blue": 0x213B67, "red": 0xAF352C,
    "metal": 0x676E6D, "wood": 0x584939, "spruce": 0x455F51,
    "spruce tips": 0x557366, "willow": 0x587044, "willow shade": 0x465D39,
    "asphalt": 0x827E74, "asphalt repair": 0x656765,
    "tactile": 0xCEAC64, "grass": 0x76834E, "reflection": 0x53646B,
}
BLENDER_MATERIALS = {}


def material(name):
    if name not in BLENDER_MATERIALS:
        rgb = [(COLORS[name] >> shift & 255) / 255 for shift in (16, 8, 0)]
        mat = bpy.data.materials.new(name)
        mat.diffuse_color = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in rgb] + [1]
        BLENDER_MATERIALS[name] = mat
    return BLENDER_MATERIALS[name]


def world(x, south, height):
    return x - ORIGIN[0], ORIGIN[1] - south, height


def imported_shells():
    rows = json.JSONDecoder().raw_decode((GAME / "data/city-layout.js").read_text().split("=", 1)[1])[0]
    outlines = {tuple(p[0]): p[:-1] for kind, _, p in rows if kind == "h" and tuple(p[0]) in BUILDINGS}
    xml = ET.Element("osm", version="0.6")
    node_id = 0
    identifiers = {}
    for way_id, (key, (name, height, finish)) in enumerate(BUILDINGS.items(), 100):
        points = outlines[key]
        identifiers[str(way_id)] = key
        nodes = []
        for x, south in points:
            node_id += 1
            lat = 55.731 - south / 111336
            lon = 24.355 + x / (111570 * math.cos(math.radians(55.731)))
            ET.SubElement(xml, "node", id=str(node_id), lat=str(lat), lon=str(lon))
            nodes.append(node_id)
        way = ET.SubElement(xml, "way", id=str(way_id))
        for ref in nodes + nodes[:1]:
            ET.SubElement(way, "nd", ref=str(ref))
        for tag, value in {"building": "yes", "height": str(height), "roof:shape": "flat"}.items():
            ET.SubElement(way, "tag", k=tag, v=value)

    addon = "bl_ext.user_default.blosm"
    if addon not in bpy.context.preferences.addons:
        bpy.ops.preferences.addon_enable(module=addon)
    prefs = bpy.context.preferences.addons[addon].preferences
    settings = bpy.context.scene.blosm
    with tempfile.TemporaryDirectory() as work:
        source = Path(work) / "autoservisas.osm"
        ET.ElementTree(xml).write(source)
        previous = prefs.dataDir
        try:
            prefs.dataDir = work
            settings.dataType, settings.osmSource = "osm", "file"
            settings.osmFilepath, settings.mode = str(source), "3Dsimple"
            settings.progressiveImport = settings.singleObject = settings.coordinatesAsFilter = False
            for layer in ("highways", "railways", "water", "forests", "vegetation"):
                setattr(settings, layer, False)
            settings.buildings = True
            bpy.ops.blosm.import_data()
        finally:
            prefs.dataDir = previous
            settings.osmFilepath = ""

    shells = {identifiers[obj["id"]]: obj for obj in bpy.context.scene.objects if obj.type == "MESH"}
    if shells.keys() != outlines.keys():
        raise RuntimeError("Blosm did not produce all site buildings")
    for key, obj in shells.items():
        name, _, finish = BUILDINGS[key]
        points = outlines[key]
        positions = [obj.matrix_world @ v.co for v in obj.data.vertices]
        min_x, max_x = min(p.x for p in positions), max(p.x for p in positions)
        min_y, max_y = min(p.y for p in positions), max(p.y for p in positions)
        span_x, span_y = max_x - min_x, max_y - min_y
        # Align the imported local projection with the exact rounded game outline.
        xs, ys = zip(*points)
        for vert, p in zip(obj.data.vertices, positions):
            nearest = min(points, key=lambda point: math.hypot(
                (p.x - min_x) / span_x - (point[0] - min(xs)) / (max(xs) - min(xs)),
                (max_y - p.y) / span_y - (point[1] - min(ys)) / (max(ys) - min(ys))
            ))
            vert.co = world(*nearest, p.z if p.z > .1 else -.8)
        obj.parent = None
        obj.location = (0, 0, 0)
        obj.name = name + " · Blosm"
        obj.data.materials.clear()
        for mat in (finish, "roof"):
            obj.data.materials.append(material(mat))
        obj.data.update()
        for face in obj.data.polygons:
            face.material_index = int(all(obj.data.vertices[i].co.z > 0 for i in face.vertices))
    return shells, outlines


def collection(name, key, anchor, follows_ground=False):
    group = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(group)
    group["game_key"] = key
    group["ground_anchor"] = anchor
    group["follows_ground"] = follows_ground
    return group


class Facade:
    def __init__(self, group, start, end, outward=1):
        self.group = group
        self.outward = outward
        self.x, self.south = start
        dx, dz = end[0] - self.x, end[1] - self.south
        self.length = math.hypot(dx, dz)
        self.dx, self.dz = dx / self.length, dz / self.length

    def point(self, along, depth, height):
        depth *= self.outward
        return world(self.x + along * self.dx + depth * self.dz,
                     self.south + along * self.dz - depth * self.dx, height)

    def mesh(self, name, vertices, faces, finish):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([self.point(*p) for p in vertices], [], faces)
        mesh.materials.append(material(finish))
        obj = bpy.data.objects.new(name, mesh)
        self.group.objects.link(obj)
        return obj

    def box(self, name, x0, x1, d0, d1, y0, y1, finish):
        corners = [(x0,d0), (x1,d0), (x1,d1), (x0,d1)]
        vertices = [(x,d,y) for y in (y0,y1) for x,d in corners]
        faces = [(3,2,1,0), (4,5,6,7), (0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7)]
        if self.outward < 0:
            faces = [face[::-1] for face in faces]
        return self.mesh(name, vertices, faces, finish)

    def text(self, label, x, height, width, size, finish, depth=.27):
        curve = bpy.data.curves.new(label, "FONT")
        curve.body, curve.align_x, curve.align_y = label, "CENTER", "CENTER"
        curve.size, curve.extrude, curve.resolution_u = size, .004, 3
        curve.offset = size * .022 if size >= .5 else 0
        curve.materials.append(material(finish))
        obj = bpy.data.objects.new(label, curve)
        self.group.objects.link(obj)
        obj.location = self.point(x, depth, height)
        right = Vector((-self.dx, self.dz, 0)) * self.outward
        up = Vector((0, 0, 1))
        obj.rotation_euler = Matrix((right, up, right.cross(up))).transposed().to_euler()
        bpy.context.view_layer.update()
        actual_width = abs(obj.dimensions.x * self.dx) + abs(obj.dimensions.y * self.dz)
        if actual_width > width:
            obj.scale.x = width / actual_width

    def window(self, x, w, low, top, finish="glass", depth=0, transom=True):
        self.box("Lango rėmas", x, x+w, depth, depth+.15, low, top, "trim")
        edge = min(.085, w*.09)
        self.box("Stiklas", x+edge, x+w-edge, depth+.15, depth+.173, low+edge, top-edge, finish)
        if transom:
            self.box("Skersinis", x, x+w, depth+.17, depth+.19, top-.72, top-.665, "trim")


def storefront(group):
    # Long public elevation and the glass return facing the service driveway.
    front = Facade(group, (1806.6,851.9), (1839.1,827.7))
    side = Facade(group, (1849.1,909.3), (1806.6,851.9))
    for face, count in [(front, 18), (side, 29)]:
        end = face.length
        face.box("Geltona stogo juosta", 0,end, 0,.24, 5.38,6.6, "yellow")
        face.box("Mėlyna prekybos juosta", .5,end-.5, 0,.26, 4.27,4.7, "blue")
        for i in range(math.ceil(end/.42)):
            x = i*.42
            face.box("Skardos profilis", x,min(end,x+.035), .24,.259, 5.39,6.59, "rib")
        step = (end-1.6)/count
        for i in range(count):
            x = .8+i*step
            door = face is front and i in (6, 9)
            base = .48 if door else .72
            face.box("Cokolis", x-.01,x+step, 0,.24, -.42,base, "concrete")
            if door:
                face.window(x, step-.04, base,4.27, "glass")
                face.box("Durų skersinis", x,x+step-.04, .173,.193, 1.44,1.57, "trim")
                face.box("Durų viršlangis", x,x+step-.04, .173,.193, 2.71,2.81, "trim")
                face.box("Durų rankena", x+.17,x+.30, .193,.24, 1.52,1.58, "metal")
                for stair in range(3):
                    face.box("Įėjimo laiptai", x-1.15,x+step+1.15, .12,1.65-stair*.41,
                             stair*.17,(stair+1)*.17, "concrete")
            else:
                face.window(x, step-.04, base,4.27, "glass light" if i%5==1 else "glass")
                if i%4 in (0, 1):
                    face.box("Vitrinos lentyna", x+.18,x+step-.2, .173,.185, .91,1.01, "reflection")
                    face.box("Vitrinos ekspozicija", x+.3,x+step*.67, .173,.184, 1.01,1.68+(i%3)*.22, "reflection")
        for x in (0, end-.74):
            face.box("Geltona kampinė kolona", x,x+.74, -.12,.3, -.35,5.45, "yellow")
    front.text("Sanistål", 32,5.01,8,.95,"shadow")
    front.text("Husqvarna", 13,5.01,12,1.02,"blue")
    front.text("TECHNIKOS NUOMA", 4,4.49,7,.27,"trim",.29)
    front.text("SODO IR MIŠKO TECHNIKA", 15,4.49,11,.27,"trim",.29)
    front.text("ĮRANKIAI  •  TVIRTINIMAS  •  METALAS", 32,4.49,15,.27,"trim",.29)

    wing = Facade(group, (1834.2,821.5), (1858,803.6))
    wing.box("Geltonas priestatas", 0,wing.length, 0,.22, 2.7,6.6, "yellow")
    for i in range(8):
        wing.window(1+i*3.35, 1.8, .83,2.4, "glass light")
    front.box("Laiptinės antstatas", 37,40, -4,.02, 6.59,8.35, "cladding")
    front.box("Laiptinės vertikalus langas", 37.85,38.85, .02,.07, 6.65,7.88, "glass")

    roof = Facade(group, (1806.6,851.9), (1849.1,909.3))
    for x, depths in [(12,(8,20)), (25,(9,22)), (37,(11,25)), (50,(12,25)), (60,(24,))]:
        for d in depths:
            roof.box("Stoglangio bortelis", x-2.45,x+2.45, d-1.14,d+1.14, 6.58,6.86, "cap")
            roof.mesh("Stoglangio gaubtas", [(x+u,d+v,y) for u in (-2.28,2.28)
                      for v,y in [(-1,6.86),(-.54,7.28),(.54,7.28),(1,6.86)]],
                      [(4,5,1,0),(5,6,2,1),(6,7,3,2),(1,2,3,0),(7,6,5,4)], "glass light")


def auto_parts(group):
    front = Facade(group, (1917.1,814.1), (1958.3,859))
    # Viewed from Velžio kelias, the glazing is left of the shop sign.
    for i in range(11):
        front.window(36.8+i*1.78, 1.24, .69,5.12, "glass light" if i%3==0 else "glass")
    front.box("Parduotuvės pilka apdaila", 20.1,34, 0,.22, -.45,4.72, "cladding")
    for i in range(3):
        front.window(21+i*4.12, 3.65, .92,3.54, "glass", .24, False)
        front.box("Vitrinos ekspozicija", 21.3+i*4.12,24.34+i*4.12, .41,.44, 1.02,1.22, "trim")
    front.box("Iškabos skydas", 20.9,33.2, .22,.25, 3.71,4.54, "trim")
    front.text("AUTO DALYS", 27.1,4.13,11,.73,"red",.265)
    front.box("Plytinis įėjimas", 12.2,20.1, 0,.24, -.38,4.72, "redbrick")
    front.window(15.05, 2.6, .18,3.28, "glass", .25)
    front.box("Durų statramstis", 16.3,16.42, .42,.445, .29,2.53, "trim")
    front.box("Durų skersinis", 15.1,17.6, .42,.445, 1.24,1.35, "trim")
    front.box("Stogelis virš durų", 14.56,18.64, .1,1.02, 3.31,3.48, "concrete")
    for i in range(3):
        front.window(3+i*2.7, 1.74, 1.1,3.32, "glass light")

    # Narrow sawtooth-like roof lights over the two rear repair wings.
    for start,end in [((1882.3,872.5),(1919.1,838.7)),((1921.4,908.4),(1950.7,881.2))]:
        roof = Facade(group, start, end)
        for i in range(8):
            x = 1.7+i*(roof.length-4)/8
            roof.box("Cecho stogo juosta",x,x+.84, -8.1,-1.7, 5.89,6.12, "cap")

    for start, end in [((1882.3,872.5),(1919.1,838.7)), ((1921.4,908.4),(1930.3,907.3)),
                       ((1959,881),(1930.3,907.3))]:
        side = Facade(group, start, end)
        for i in range(int(side.length/5)):
            x = i*5+.9
            side.box("Dirbtuvių vartai", x,x+3.1, 0,.09, -.12,3.4, "metal")
            side.box("Vartų langas", x+.16,x+2.94, .09,.11, 2.6,2.98, "glass")


def offices(group):
    # The long low wing fronts Beržų. The taller slab runs back from the corner.
    front = Facade(group, (1743.1,889.2),(1776.8,864.2))
    side = Facade(group, (1790.3,936.8),(1758.7,894.1),outward=-1)
    side.box("Trečias aukštas", 0,side.length, -22.85,0, 7.99,11.55, "block")
    side.box("Stogo parapetas", 0,side.length, -22.85,0, 11.55,11.77, "roof")
    side.box("Plytų laiptinė", 42,50, -6.1,.64, -.42,13.3, "brick")
    side.window(46.4, 1.04, 2.3,12.95, "glass light", .66, False)
    side.box("Stogo antstatas", 20,27, -16,-10, 11.76,13.25, "brick")
    for face, floors, count in [(front,2,12),(side,3,17),
                                (Facade(group,(1771.4,950.6),(1790.3,936.8),outward=-1),3,7)]:
        for i in range(count):
            x = .7 + i*(face.length-1.4)/count
            for floor in range(floors):
                if face is side and 42 <= x <= 50:
                    continue
                face.window(x, 1.17, 1.15+floor*3.51, 2.89+floor*3.51, "glass light")
    aibe = Facade(group, (1718.3,907.9),(1741.6,890.5))
    aibe.box("Aibės priestatas", 0,17, -8.7,0, -.5,3.72, "cladding")
    aibe.box("Tamsi stogo juosta", -.12,17.1, -8.8,.12, 3.55,4.02, "shadow")
    aibe.window(11.25, 3.9, .18,3.01)
    aibe.text("aibė", 8.9,3.24,5.7,.67,"red",.17)


def flats(group, points):
    x, south = points[0]
    faces = [Facade(group, points[0], points[1]), Facade(group, points[2], points[3])]
    for face in faces:
        for bay in range(12):
            x = 1.06+bay*(face.length-2.1)/12
            for floor in range(5):
                low = 1.25+floor*2.94
                face.window(x, 1.91, low,low+1.36, "glass light", transom=False)
        for x in (7.4,18.5,31,43):
            face.box("Plytų laiptinės juosta", x,x+1.14, -.04,.22, -.38,16.02, "redbrick")
            for floor in range(5):
                low = 1.48+floor*2.94
                face.window(x+.25, .6, low,low+1.12, "glass", .23, False)
    for start,end in [(points[1],points[2]),(points[3],points[0])]:
        face = Facade(group,start,end)
        face.box("Raudonas galinis fasadas", 0,face.length, 0,.08, -.55,15.87, "redbrick")


def cone(face, name, x, d, z, radius, height, finish, phase=0):
    vertices = [(x+math.cos(i*math.tau/11+phase)*radius, d+math.sin(i*math.tau/11+phase)*radius,
                 z+(i%2)*height*.15) for i in range(11)]
    vertices += [(x,d,z+height), (x,d,z+.12)]
    faces = [(i,11,(i+1)%11) for i in range(11)] + [(i,(i+1)%11,12) for i in range(11)]
    return face.mesh(name, vertices, faces, finish)


def spruce(group, point, h):
    face = Facade(group, point, (point[0]+1,point[1]))
    face.box("Eglės kamienas", -.19,.19,-.17,.17, -.35,h*.75, "wood")
    for i in range(8):
        cone(face, "Eglės šakų vainikas", 0,0,h*(.12+i*.108), h*(.258-i*.028), h*.33,
             "spruce" if i%3 else "spruce tips", i*.65)


def foliage(face, name, x, d, z, width, height, finish, phase):
    rings = [(0.01,-1),(.62,-.69),(1,-.14),(.89,.43),(.49,.81),(.01,1)]
    count = 8
    vertices = []
    for layer,(radius,level) in enumerate(rings):
        for i in range(count):
            angle = phase + math.tau*i/count + layer*.23
            r = width*radius*(.86+.25*math.sin(3.41*i+phase+layer))
            vertices.append((x+r*math.cos(angle),d+r*math.sin(angle),z+height*level))
    faces = [(j*count+i,j*count+(i+1)%count,(j+1)*count+(i+1)%count,(j+1)*count+i)
             for j in range(len(rings)-1) for i in range(count)]
    faces += [tuple(reversed(range(count))),tuple(range(len(vertices)-count,len(vertices)))]
    return face.mesh(name, vertices, faces, finish)


def willow(group, point, spread=1, drop=1):
    face = Facade(group, point, (point[0]+1,point[1]))
    face.box("Gluosnio kamienas", -.28,.28,-.26,.26, -.4,6.4, "wood")
    for i in range(10):
        angle = math.tau*i/10
        x,y = spread*3.1*math.cos(angle),spread*3.1*math.sin(angle)
        foliage(face,"Kabančios šakos",x,y,5.9+i%3*.37,spread*(1.56+i%2*.34),
                drop*(2.5+i%3*.24),"willow" if i%3 else "willow shade", angle)
    foliage(face,"Gluosnio viršūnė",0,0,7.36,spread*3.8,2.74,"willow",.2)


def yard():
    front = collection("Beržų gatvė · įvažiavimas ir kiemas", "@berzu", [1795,852], True)
    arch = Facade(front, (1793.6,861.55),(1806.6,851.9))
    arch.box("Geltona arkos koja", -.28,.42, -.49,.42, -.42,6.18, "yellow")
    arch.box("Viršutinė arkos sija", 0,arch.length, -.43,.43, 4.89,6.08, "metal")
    arch.box("Šviesus arkos skydas", .44,arch.length-.62, .43,.48, 5.08,5.9, "trim")
    arch.text("PANEVĖŽIO AUTOSERVISAS", arch.length*.493,5.49,arch.length-1.48,.65,"red",.496)
    for x,z,h in [(1730,871,11.9),(1740,864,12),(1751,856,13.1),(1761,856,15.7),(1718,876,13.3)]:
        spruce(front,(x,z),h)
    willow(front,(1788.8,872.9),1.25,1.2)
    willow(front,(1867,797.5))

    sign = Facade(front,(1888.2,761.5),(1882.9,765.45))
    for x in (1.34,4.15):
        sign.box("Reklamos atrama", x-.06,x+.06, -.06,.06, -.23,6.23, "metal")
    sign.box("Serviso stendas", 1.25,4.25, -.07,.08, .73,6.31, "trim")
    for low,top in [(.79,2.02),(5.12,6.26)]:
        sign.box("Raudona stendo dalis", 1.3,4.2, .08,.107, low,top, "red")
    sign.text("AUTOSERVISAS",2.75,5.66,2.7,.32,"trim",.12)
    for i, line in enumerate(["AUTO DALYS", "REMONTAS", "DAŽYMAS", "RATŲ SUVEDIMAS"]):
        sign.text(line,2.75,4.78-i*.54,2.64,.27,"red",.097)

    street = collection("Velžio kelias · aikštelė", "@velzio", [1947,825], True)
    for x,z,h in [(1917,788,11.3),(1945,817,10.2),(1964,836,12.3)]:
        willow(street,(x,z),h/12,.71)
    for point in [(1948,838),(1959,846),(1941,828)]:
        patch = Facade(street, point,(point[0]+.7,point[1]+1))
        patch.mesh("Asfalto lopas", [(0,0,.065),(2.3,-.48,.065),(3.8,.32,.065),
                   (3.3,1.3,.065),(.7,1.12,.065)], [(0,1,2,3,4)], "asphalt repair")
    rear = collection("Vidinis kiemas · ardymo aikštelė", "@kiemas", [1904,908], True)
    for start,end,finish in [((1874,911),(1879,918),"blue"),((1879,920),(1883,926),"redbrick"),
                              ((1903,920),(1909,917),"metal"),((1909,931),(1915,926),"redbrick")]:
        rack = Facade(rear,start,end)
        rack.box("Kiemo konteineris", 0,rack.length, 0,2.4, .04,2.58, finish)
        for i in range(1,int(rack.length/.49)):
            x = i*.49
            rack.box("Konteinerio standumo briauna", x,x+.055, 2.4,2.47, .19,2.41, "metal")
    for group, points in [(front,[(1775.8,848.5),(1780.8,845.1)]), (street,[(1969.4,854.7)])]:
        for x,z in points:
            border = Facade(group,(x,z),(x+.79,z-.58))
            border.box("Bortas ties įvažiavimu", 0,2.0, -.09,.04,-.03,.12, "concrete")
            border.box("Taktilinės trinkelės", 0,1.96, -.43,-.1,.06,.085, "tactile")


def preview_ground():
    group = bpy.data.collections.new("Žemėlapio pagrindas · Blender peržiūrai")
    bpy.context.scene.collection.children.link(group)
    local = Facade(group, ORIGIN, (ORIGIN[0]+1,ORIGIN[1]))
    local.mesh("Vietovė", [(-190,-160,-.055),(210,-160,-.055),(210,142,-.055),(-190,142,-.055)],
               [(0,1,2,3)], "grass")
    source = (GAME / "city/road-lots.js").read_text(encoding="utf-8")
    surfaces = json.JSONDecoder().raw_decode(source.split("const autoservisasSurfaces = ",1)[1])[0]
    for kind, points, _ in surfaces:
        vertices = [(x-ORIGIN[0],ORIGIN[1]-south,-.02) for x,south in points]
        area = sum(x*vertices[(i+1)%len(vertices)][1] - y*vertices[(i+1)%len(vertices)][0]
                   for i,(x,y,_) in enumerate(vertices))
        order = tuple(range(len(vertices)))
        local.mesh("Kiemo danga", vertices, [order if area > 0 else order[::-1]],
                   "asphalt" if kind == "parking" else "concrete")
    for start,end,width in [((1659,911),(1886,742.8),12.72),((1886,742.8),(2005,868),8.1),
                            ((1688.7,888.8),(1745,963),6.5)]:
        road = Facade(group,start,end)
        road.box("Šaligatviai", 0,road.length,-width/2-2,width/2+2,-.048,-.035,"concrete")
        road.box("Gatvė", 0,road.length,-width/2,width/2,-.034,-.025,"asphalt")


def build():
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for group in list(bpy.data.collections):
        bpy.data.collections.remove(group)
    shells, outlines = imported_shells()
    for key, obj in shells.items():
        name = BUILDINGS[key][0]
        points = outlines[key]
        anchor = [sum(p[i] for p in points) / len(points) for i in range(2)]
        serial = ",".join(format(value, "g") for value in key)
        group = collection(name, serial, anchor)
        for original in list(obj.users_collection):
            original.objects.unlink(obj)
        group.objects.link(obj)
        if name == "Beržų 54":
            storefront(group)
        elif name == "Velžio 48":
            auto_parts(group)
        elif name == "Beržų 50":
            offices(group)
        elif name.startswith("Daugiabutis"):
            flats(group, points)
        else:
            face = Facade(group, points[3],points[2])
            for i in range(5):
                x = 1.5+5*i
                face.box("Dirbtuvių vartai", x,x+3.1, 0,.12, .02,2.92, "redbrick")
    yard()
    preview_ground()
    for obj in list(bpy.data.objects):
        if obj.type == "EMPTY":
            bpy.data.objects.remove(obj, do_unlink=True)
    for group in list(bpy.data.collections):
        if not group.objects and not group.children:
            bpy.data.collections.remove(group)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                view = area.spaces.active.region_3d
                view.view_location = (44,-8,0)
                view.view_distance = 195
                view.view_rotation = (0.82,0.5,-0.13,-0.22)
                area.spaces.active.shading.color_type = "MATERIAL"
    bpy.context.scene["references"] = "OpenStreetMap (ODbL), user-supplied Street View (2025) and Google Earth (2023) visual references."
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND), compress=True)


def export():
    result = {}
    srgb = {}
    for mat in bpy.data.materials:
        rgb = [12.92*v if v <= .0031308 else 1.055*v**(1/2.4)-.055 for v in mat.diffuse_color[:3]]
        srgb[mat.name] = sum(round(v*255) << shift for v, shift in zip(rgb, (16,8,0)))
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for group in bpy.context.scene.collection.children:
        if "game_key" not in group:
            continue
        coords, indices, palette = [], [], []
        unique = {}
        for obj in group.objects:
            evaluated = obj.evaluated_get(depsgraph)
            mesh = evaluated.to_mesh()
            mesh.calc_loop_triangles()
            for face in mesh.loop_triangles:
                mat = mesh.materials[face.material_index]
                color = srgb[mat.name]
                for i in face.vertices:
                    point = evaluated.matrix_world @ mesh.vertices[i].co
                    vertex = tuple(round(v,3) for v in (point.x,point.z,-point.y)) + (color,)
                    index = unique.get(vertex)
                    if index is None:
                        index = unique[vertex] = len(palette)
                        coords.extend(vertex[:3])
                        palette.append(color)
                    indices.append(index)
            evaluated.to_mesh_clear()
        result[group["game_key"]] = [list(group["ground_anchor"]),bool(group["follows_ground"]),coords,palette,indices]
    if not result:
        raise ValueError(f"No autoservisas collections found. Open {BLEND.name} before exporting.")
    target = Path(__file__).with_name("autoservisas-data.js")
    target.write_text("// Generated by tools/city/autoservisas.py from autoservisas.blend.\n"
                      + "const autoservisasData=" + json.dumps(result,separators=(",",":")) + "\n")


if __name__ == "__main__":
    if "--export-only" not in sys.argv:
        build()
    export()
