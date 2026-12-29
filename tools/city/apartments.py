"""Run with Python 3 and Shapely 2. Regenerate after updating city.js or roads.js."""
import json
from collections import Counter
from pathlib import Path

from shapely import LineString, Point, Polygon, STRtree, box
from shapely.ops import nearest_points

GAME = Path(__file__).resolve().parents[2] / "public/game"
# The centre uses PanevezysBuilder and the Ramygalos 65 site is hand-authored.
reserved = [box(-1570, -890, 942, 668), box(260, 1146, 436, 1255)]


def read_array(name):
    text = (GAME / name).read_text(encoding="utf-8")
    return json.JSONDecoder().raw_decode(text.split("=", 1)[1])[0]


def coordinates(point):
    return [round(point.x, 2), round(point.y, 2)]


def path_allowed(tags):
    return (tags.get("highway") in ("path", "footway", "pedestrian")
            and tags.get("access") not in ("private", "no")
            and tags.get("footway") != "crossing"
            and not any(k in tags for k in ("bridge", "tunnel", "layer")))


def generate():
    data = read_array("city.js")
    extras = read_array("roads.js")
    tags = {tuple(map(tuple, row[1])): row[2] for row in extras
            if row[0] in ("building", "road")}
    buildings, paths, drives, obstacles = [], [], [], list(reserved)
    candidates = []
    counts = Counter()
    seen = set()
    duplicates = 0
    for index, (kind, _, points) in enumerate(data):
        key = tuple(map(tuple, points))
        t = tags.get(key, {})
        if kind == "h":
            poly = Polygon(points)
            buildings.append(poly)
            if (len(points) == 5 and points[0] == points[-1] and poly.is_valid
                    and t.get("building") in ("apartments", "yes", "residential")
                    and t.get("building:levels") == "5"
                    and t.get("roof:shape", "flat") == "flat"
                    and not any(k in t for k in ("shop", "amenity", "office"))
                    and t.get("height", "15") in ("15", "16")
                    and not any(poly.intersects(area) for area in reserved)):
                candidates.append((index, points, poly))
        elif kind == "p":
            unique = min(key, key[::-1])
            if unique in seen:
                duplicates += 1
                continue
            seen.add(unique)
            if path_allowed(t):
                paths.append(LineString(points))
            else:
                obstacles.append(LineString(points).buffer(1))
        elif kind == "s" and t.get("access") not in ("private", "no"):
            drives.append(LineString(points))
        elif kind in ("r", "m", "s", "v", "t"):
            obstacles.append(LineString(points).buffer({"r": 3.5, "m": 6}.get(kind, 2)))
        elif kind == "w":
            obstacles.append(Polygon(points))
    for kind, points, *_ in extras:
        if kind in ("parking", "court", "industry"):
            obstacles.append(Polygon(points))
    footprints = STRtree(buildings)
    barriers = STRtree(obstacles)
    walking = STRtree(paths)
    service = STRtree(drives)
    links = []
    models = {}

    def nearby(tree, point, radius):
        for i in sorted(tree.query(point, predicate="dwithin", distance=radius)):
            yield tree.geometries[i]

    def blocked(line, owner=None):
        corridor = line.buffer(.82, cap_style="flat")
        if len(barriers.query(corridor, predicate="intersects")):
            return True
        return any(buildings[i] is not owner for i in footprints.query(corridor, predicate="intersects"))

    def add_link(segment, reason):
        if any(segment.hausdorff_distance(old) < 1.4 or segment.crosses(old) for old in links):
            return
        links.append(segment)
        counts[reason] += 1

    # Extend only a dangling end that points directly at an existing nearby path.
    for path in paths:
        for end, previous in [(0, 1), (-1, -2)]:
            p = Point(path.coords[end])
            q = Point(path.coords[previous])
            if p.distance(q) < .5:
                continue
            near = [other for other in nearby(walking, p, 8) if other is not path]
            if not near or any(other.distance(p) < .8 for other in near):
                continue
            target = min(near, key=p.distance)
            hit = nearest_points(p, target)[1]
            link = LineString([p, hit])
            dot = (p.x-q.x)*(hit.x-p.x)+(p.y-q.y)*(hit.y-p.y)
            if dot < .94*p.distance(q)*link.length or link.length < 1.5:
                continue
            if blocked(link) or len(service.query(link, predicate="dwithin", distance=2)):
                continue
            if any(link.crosses(other) for other in near) or link.crosses(path):
                continue
            add_link(link, "gap")

    for index, points, poly in candidates:
        edges = [LineString([a,b]) for a,b in zip(points, points[1:])]
        length = max(edge.length for edge in edges)
        width = poly.area / length
        if not (35 <= length <= 125 and 10 <= width <= 17):
            continue
        if any(abs(edge.length - (length if edge.length > 30 else width)) > .45 for edge in edges):
            continue
        sections = round(length/19)
        fronts = []
        for edge_index, edge in enumerate(edges):
            if edge.length < 30:
                continue
            proposals = []
            for i in range(sections):
                p = edge.interpolate((i+.5)/sections, normalized=True)
                options = []
                for tree, radius, penalty in [(walking, 12, 0), (service, 13, 3)]:
                    for other in nearby(tree, p, radius):
                        hit = nearest_points(p, other)[1]
                        link = LineString([p, hit])
                        if link.length < .1 or link.intersection(poly).length > .01:
                            continue
                        a,b = edge.coords
                        dot = (hit.x-p.x)*(b[0]-a[0])+(hit.y-p.y)*(b[1]-a[1])
                        if abs(dot) > .57*link.length*edge.length or blocked(link, poly):
                            continue
                        if any(link.crosses(line) for line in nearby(walking, p, radius)):
                            continue
                        if any(link.crosses(line) for line in nearby(service, p, radius)):
                            continue
                        options.append((link.length+penalty, link))
                if options:
                    proposals.append(min(options, key=lambda pair: pair[0]))
            score = sum(19-cost for cost, _ in proposals)
            fronts.append((score, edge_index, proposals))
        if len(fronts) != 2:
            continue
        fronts.sort(reverse=True)
        score, edge_index, proposals = fronts[0]
        if len(proposals)*2 < sections or score-fronts[1][0] < 3:
            counts["uncertain"] += 1
            continue
        models[index] = [edge_index, sections, int(tags[tuple(map(tuple, points))].get("height", 15))]
        for _, link in proposals:
            if link.length > 1.5:
                add_link(link, "door")

    # Use the full footprint as the lookup key so a changed map cannot select a different building.
    profiles = [[data[index][2], *profile] for index, profile in models.items()]
    output = {"profiles": profiles, "links": [[coordinates(Point(p)) for p in line.coords] for line in links]}
    (GAME / "apartmentData.js").write_text(
        "// Generated by tools/city/apartments.py from OSM game data.\nconst apartmentData = "
        + json.dumps(output, separators=(",", ":")) + "\n", encoding="utf-8")
    print(len(profiles), "buildings,", duplicates, "duplicates,", dict(counts))


if __name__ == "__main__":
    generate()
