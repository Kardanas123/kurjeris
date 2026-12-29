"""Generate candidate surface polygons from the Katedros ORT10LT pilot."""
import argparse
import json
import math
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / ".ortofoto" / "katedros"
SERVICE = "https://www.geoportal.lt/mapproxy/nzt_ort10lt_2024_2026/MapServer"
BOUNDS = (-540, 360, -300, 600)  # west, north, east, south in game metres
SIZE = 1200
RADIUS = 6378137
ATTRIBUTION = "ORT10LT 2024–2026 © NŽT, SSVA"


def game_to_mercator(x, z):
    lat = math.radians(55.73 - z / 111336)
    lon = math.radians(24.36 + x / (111570 * math.cos(lat)))
    return RADIUS * lon, RADIUS * math.asinh(math.tan(lat))


def mercator_to_game(east, north):
    lat = math.atan(math.sinh(north / RADIUS))
    x = (math.degrees(east / RADIUS) - 24.36) * 111570 * math.cos(lat)
    return x, (55.73 - math.degrees(lat)) * 111336


def download():
    west, north, east, south = BOUNDS
    corners = [game_to_mercator(x, z) for x in (west, east) for z in (north, south)]
    xs, ys = zip(*corners)
    params = {
        "bbox": f"{min(xs)},{min(ys)},{max(xs)},{max(ys)}",
        "bboxSR": 3857, "imageSR": 3857, "size": f"{SIZE},{SIZE}",
        "format": "png",
    }
    export = SERVICE + "/export?" + urlencode(params, safe=",")
    headers = {"User-Agent": "curl/8.5.0"}
    with urlopen(Request(export + "&f=json", headers=headers), timeout=30) as response:
        metadata = json.load(response)
    if "extent" not in metadata:
        raise ValueError(f"ORT10LT export failed: {metadata}")
    # The proxy returns a temporary image URL on the underlying ArcGIS server.
    # Request the bytes directly from the proxy with the same export parameters.
    with urlopen(Request(export + "&f=image", headers=headers), timeout=30) as response:
        image = response.read()
    validate_export(metadata, image)
    (CACHE / "source.png").write_bytes(image)
    (CACHE / "source.json").write_text(json.dumps(metadata), encoding="utf-8")


def validate_export(metadata, source):
    extent = metadata["extent"]
    sr = extent["spatialReference"]
    if sr.get("latestWkid", sr.get("wkid")) not in (3857, 102100):
        raise ValueError("Expected Web Mercator export")
    image = cv2.imdecode(np.frombuffer(source, dtype=np.uint8), cv2.IMREAD_COLOR)
    if image is None or image.shape[:2] != (metadata["height"], metadata["width"]):
        raise ValueError("Image dimensions differ from ArcGIS export metadata")
    if image.std() < 3:
        raise ValueError("ORT10LT export has no usable imagery")
    return image


def polygons(mask):
    contours, hierarchy = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    if hierarchy is None:
        return
    hierarchy = hierarchy[0]

    def ring(index):
        contour = cv2.approxPolyDP(contours[index], 1.5, True)
        return contour[:, 0]

    for index, (_, _, child, parent) in enumerate(hierarchy):
        if parent != -1 or cv2.contourArea(contours[index]) < 100:
            continue
        outer = ring(index)
        if len(outer) < 3:
            continue
        holes = []
        while child != -1:
            inner = ring(child)
            if len(inner) >= 3:
                holes.append(inner)
            child = hierarchy[child][0]
        yield [outer, *holes]


def analyze(metadata, image):
    height, width = image.shape[:2]
    extent = metadata["extent"]
    dx = (extent["xmax"] - extent["xmin"]) / width
    dy = (extent["ymax"] - extent["ymin"]) / height

    def to_game(col, row):
        return mercator_to_game(extent["xmin"] + (col + .5) * dx,
                                extent["ymax"] - (row + .5) * dy)

    def pixel(east, north):
        return (round((east - extent["xmin"]) / dx - .5),
                round((extent["ymax"] - north) / dy - .5))

    west, north, east, south = BOUNDS
    pilot = np.zeros((height, width), np.uint8)
    corners = [(west, north), (east, north), (east, south), (west, south)]
    cv2.fillPoly(pilot, [np.array([pixel(*game_to_mercator(*p)) for p in corners])], 255)
    osm = json.loads((ROOT / "public/data/panevezys_city.json").read_text(encoding="utf-8"))
    lat0, lon0 = osm["center"]

    def osm_pixels(ring):
        coords = []
        for u, v in ring:
            lat = math.radians(lat0 - v / 111336)
            lon = math.radians(lon0 + u / (111570 * math.cos(math.radians(lat0))))
            coords.append(pixel(RADIUS * lon, RADIUS * math.asinh(math.tan(lat))))
        return np.array(coords, dtype=np.int32)

    excluded = np.zeros_like(pilot)
    for feature in osm["buildings"] + osm["surfaces"]:
        tags = feature["t"]
        if "building" not in tags and not (feature.get("closed") and
                (tags.get("natural") == "water" or tags.get("amenity") == "parking")):
            continue
        rings = [osm_pixels(r) for r in [feature["p"], *feature.get("holes", [])]]
        cv2.fillPoly(excluded, rings, 255)
    allowed = cv2.bitwise_and(pilot, cv2.bitwise_not(cv2.dilate(excluded, np.ones((9, 9), np.uint8))))

    blurred = cv2.GaussianBlur(image, (5, 5), 0)
    hsv = cv2.cvtColor(blurred, cv2.COLOR_BGR2HSV)
    lab = cv2.cvtColor(blurred, cv2.COLOR_BGR2LAB)
    neutral = cv2.inRange(lab[:, :, 2], 0, 132)
    paved = cv2.bitwise_and(cv2.inRange(hsv, (0, 0, 140), (179, 34, 248)), neutral)
    candidates = {
        "green": (cv2.inRange(hsv, (28, 35, 55), (92, 255, 255)), (30, 190, 50)),
        "paved": (paved, (30, 165, 255)),
    }
    preview = image.copy()
    surfaces = []
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    for kind, (raw, color) in candidates.items():
        mask = cv2.morphologyEx(raw, cv2.MORPH_OPEN, kernel)
        mask = cv2.bitwise_and(mask, allowed)
        accepted = np.zeros_like(mask)
        for rings in polygons(mask):
            cv2.fillPoly(accepted, rings, 255)
            game_rings = [
                [[round(v, 3) for v in to_game(x, y)] for x, y in ring]
                for ring in rings
            ]
            surfaces.append({"kind": kind, "rings": game_rings})
        preview[accepted > 0] = color
    return surfaces, cv2.addWeighted(image, .58, preview, .42, 0), osm["attribution"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", help="refresh the local ORT10LT image")
    args = parser.parse_args()
    CACHE.mkdir(parents=True, exist_ok=True)
    if args.download:
        download()
    metadata = json.loads((CACHE / "source.json").read_text(encoding="utf-8"))
    image = validate_export(metadata, (CACHE / "source.png").read_bytes())
    surfaces, preview, osm_attribution = analyze(metadata, image)
    output = {
        "version": 1,
        "bounds": BOUNDS,
        "source": ATTRIBUTION,
        "sourceUrl": SERVICE,
        "osmAttribution": osm_attribution,
        "surfaces": surfaces,
    }
    (CACHE / "surfaces.json").write_text(json.dumps(output, separators=(",", ":")) + "\n",
                                         encoding="utf-8")
    if not cv2.imwrite(str(CACHE / "preview.png"), preview):
        raise OSError("Could not write preview")
    print(f"{len(surfaces)} candidate surfaces in {CACHE.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
