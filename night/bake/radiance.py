"""Trace HDR environment probes from Night Walk geometry. Run in night/ after bake/export.js."""

import json
import sys
import numpy as np
from scipy.ndimage import gaussian_filter
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
from PIL import Image

rng = np.random.default_rng(9329)
with open("frames/street.bin", "rb") as source:
    meta = json.loads(source.readline())
    pos, indices, albedo, emits, cars = [], [], [], [], []
    offset = 0
    for obj in meta["objects"]:
        n, m = obj["n"], obj["indices"]
        points = np.fromfile(source, "<f4", n * 3).reshape(-1, 3)
        faces = (np.fromfile(source, "<u4", m) if m else np.arange(n, dtype=np.int32)).reshape(-1, 3)
        rgb = np.broadcast_to(np.array(obj["c"], "f"), faces.shape)
        if obj["colors"]:
            colors = np.fromfile(source, "<f4", n * 3).reshape(-1, 3)
            rgb = rgb * colors[faces].mean(axis=1)
        pos.append(points)
        indices.append(faces + offset)
        offset += n
        albedo.append(rgb)
        emits.append(np.broadcast_to(np.array(obj["e"], "f"), faces.shape))
        cars.append(np.full(len(faces), obj["vehicle"], dtype=np.int16))
    assert source.tell() == source.seek(0, 2)
pos = np.concatenate(pos)
idx = np.concatenate(indices).astype("i")
albedo = np.concatenate(albedo).clip(0, 0.95)
emits = np.concatenate(emits)
cars = np.concatenate(cars)
lamps = np.array(meta["lamps"], "f")


if "--check" in sys.argv:
    from spatial import check

    check(pos, idx, cars, lamps, meta["centers"])
    sys.exit(0)


def dot(a, b):
    return np.einsum("ij,ij->i", a, b)


def unit(a):
    return a / np.sqrt(dot(a, a)).clip(1e-10)[:, None]


def sky(d):
    # Hemispheric city glow falls toward the zenith.
    glow = 0.7 + 0.3 * np.cos(d[:, 1] * 2.3)
    return glow[:, None] * np.array([0.034, 0.04, 0.062], "f")


def trace(origin, rays, depth):
    hit = scene.run(origin, rays, output=1)
    mask = hit["primID"] != -1
    out = sky(rays)
    p = origin[mask] + rays[mask] * hit["tfar"][mask, None]
    n = unit(hit["Ng"][mask])
    n[dot(n, rays[mask]) > 0] *= -1
    p += n * 0.0025
    ids = faces[hit["primID"][mask]]
    irradiance = np.zeros_like(p)
    # Next-event estimation for the real street and porch lights, with
    # finite shadow segments so geometry behind the bulb won't block it.
    for lamp in lamps:
        delta = lamp[:3] - p
        r2 = dot(delta, delta)
        visible = (r2 < lamp[7] ** 2) & (dot(n, delta) > 0)
        if not visible.any():
            continue
        v = np.flatnonzero(visible)
        dist = np.sqrt(r2[v])
        toward = delta[v] / dist[:, None].clip(0.01)
        shadow = scene.run(p[v], toward, query="DISTANCE")
        cos = dot(toward, n[v]).clip(0, 1)
        decay = lamp[3] * (1 - (dist / lamp[7]) ** 4) ** 2 / r2[v].clip(0.15)
        energy = cos * decay * (shadow > dist - 0.14)
        irradiance[v] += energy[:, None] * lamp[4:7]
    if depth:
        # A uniform random unit sphere direction translated by the surface
        # normal gives a cosine-distributed hemisphere after renormalization.
        bounce = unit(unit(rng.standard_normal(p.shape, dtype=np.float32)) + n)
        incoming = trace(p, bounce, depth - 1).clip(0, 1.5)
    else:
        incoming = sky(n) * 0.36
    radiance = emits[ids] + albedo[ids] * (irradiance / np.pi + incoming)
    out[mask] = radiance
    return out


def directions(width, jx, jy):
    yy, xx = np.mgrid[: width // 2, :width]
    el = ((yy + jy) * 2 / width - 0.5) * np.pi
    az = ((xx + jx) / width - 0.5) * 2 * np.pi
    return (
        np.stack((np.cos(az) * np.cos(el), np.sin(el), np.sin(az) * np.cos(el)), axis=-1)
        .astype("f")
        .reshape(-1, 3)
    )


width = 512
for i, center in enumerate(meta["centers"]):
    scene = EmbreeScene()
    faces = np.flatnonzero(cars != i)
    mesh = TriangleMesh(scene, pos, idx[faces])
    origins = np.tile(np.array(center, "f"), (width * width // 2, 1))
    light = np.zeros_like(origins)
    for j in range(4):
        light += trace(origins, directions(width, 0.25 + 0.5 * (j % 2), 0.25 + 0.5 * (j // 2)), 1) / 4
    print("Probe", i, center, "range", light.min(), light.max(), "mean", light.mean(axis=0), flush=True)
    # Thirteen stops above 1/64 plus the near-black toe. Store RGB separately
    # to avoid browser alpha premultiplication and PNG color conversion.
    pixels = np.log2(1 + light.reshape(width // 2, width, 3) * 64) / 13
    Image.fromarray((pixels.clip(0, 1) * 255 + 0.5).astype("uint8")).save(f"bake/probe{i}.png")

# Directional visibility and secondary diffuse irradiance at grade, registered
# to the actual top surface of the curb, driveway and turf by a downward ray.
scene = EmbreeScene()
faces = np.arange(len(idx))
mesh = TriangleMesh(scene, pos, idx)
w, h = 320, 1152
j, k = np.mgrid[:h, :w]
start = np.stack(((k + 0.5) / 10 - 16, np.full_like(j, 0.186, dtype=float), (j + 0.5) / 10 - 85), -1)
start = start.astype("f").reshape(-1, 3)
down = np.zeros_like(start)
down[:, 1] = -1
dist = scene.run(start, down, query="DISTANCE")
start[:, 1] += 0.009 - np.minimum(0.24, dist)
visible = np.zeros(len(start), "f")
irradiance = np.zeros_like(start)
n = 12
for i in range(n):
    rays = unit(unit(rng.standard_normal(start.shape, dtype=np.float32)) - down)
    segment = scene.run(start, rays, query="DISTANCE")
    visible += np.minimum(1, segment / 1.25) / n
    rgb = trace(start, rays, 0)
    # Separate indirect light from direct hits on emitters and sky.
    irradiance += np.where((segment < 14)[:, None], rgb.clip(0, 1.1), 0) / n
    if i % 3 == 0:
        print("Ground sample", i + 1, flush=True)


def smooth(v, radius):
    return gaussian_filter(v.reshape(h, w), radius)


ambient = smooth(visible, 0.84)
energy = smooth(irradiance[:, 1], 1.83)
warm = smooth(irradiance[:, 0] - irradiance[:, 2], 2.1)
field = np.stack((ambient, np.sqrt(energy.clip(0)), np.sqrt(warm.clip(0))), -1)
Image.fromarray((field.clip(0, 1) * 255 + 0.5).astype("uint8")).save("bake/grade.png")

# Octahedral projection of the lower hemisphere per streetlamp. Trace
# distance to the first blocker in metres (columns traverse X+Z, rows X-Z).
w = 256
rows = []
v, u = (np.mgrid[:w, :w].astype("f") + 0.5) * (2 / w) - 1
x, z = (u + v) * 0.5, (u - v) * 0.5
d = unit(np.stack([x, np.abs(x) + np.abs(z) - 1, z], -1).reshape(-1, 3))
for lamp in lamps[:8]:
    origin = np.broadcast_to(lamp[:3], d.shape).copy()
    distance = scene.run(origin, d, query="DISTANCE")
    rows.append(distance.reshape(w, w))
chart = np.clip(np.vstack(rows) / 28, 0, 1)
Image.fromarray(np.round(chart * 255).astype("uint8")).save("bake/visibility.png")

# A directional ambient cube at each probe. Keep the three radiance
# channels separate. Each texel integrates L_i max(N.L,0)/pi on its
# hemisphere. Reject direct hits on emitters to avoid counting them twice.
nz, ny, nx = 184, 14, 56
z, y, x = np.mgrid[:nz, :ny, :nx]
points = (
    np.stack([(x + 0.5) * 0.625 - 17.5, (y + 0.5) * 0.5, (z + 0.5) * 0.625 - 85], -1)
    .reshape(-1, 3)
    .astype("f")
)
E = np.zeros((len(points), 6, 3), "f")
N = 64
# Scrambled Fibonacci directions reduce striping without clusters of
# adjacent missing directions in the lower hemisphere.
spin = rng.uniform(0, 2 * np.pi, len(points)).astype("f")
jitter = rng.random(len(points), dtype=np.float32)
for i in range(N):
    a = spin + i * 2.39996323
    h = (i + jitter) * (2 / N) - 1
    r = np.sqrt(np.maximum(0, 1 - h * h))
    ray = np.stack([r * np.cos(a), h, r * np.sin(a)], -1).astype("f")
    light = trace(points, ray, 0)
    valid = light.max(axis=1) < 2.5
    light[~valid] = 0
    weights = np.concatenate([ray, -ray], axis=-1).clip(0)
    E += weights[:, :, None] * light[:, None, :] * (4 / N)
    if i % 8 == 0:
        print("Diffuse probe directions", i, flush=True)
E = E.reshape(nz, ny, nx, 6, 3)
# Keep the directional lobes separate through filtering and packing.
E = gaussian_filter(E, (0.46, 0.38, 0.46, 0, 0))
print("Volume RGB", E.mean(axis=(0, 1, 2, 3)), flush=True)
atlas = E.transpose(0, 1, 3, 2, 4).reshape(nz * ny, nx * 6, 3)
Image.fromarray(np.round(np.sqrt(atlas.clip(0, 1)) * 255).astype("uint8")).save("bake/irradiance.png")
