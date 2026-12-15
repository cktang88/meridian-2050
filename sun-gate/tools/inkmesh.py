#!/usr/bin/env python3
"""Turn static meshes into Sun Gate reliefs with baked, palette-limited color."""
import argparse
from dataclasses import dataclass
from pathlib import Path
import re

import fast_simplification
import numpy as np
from scipy.spatial import cKDTree
import trimesh

SRC = Path(__file__).resolve().parents[1] / 'src'
UP = {'Y': (0, [1, 0, 0]), '-Y': (180, [1, 0, 0]),
      'Z': (-90, [1, 0, 0]), '-Z': (90, [1, 0, 0]),
      'X': (90, [0, 0, 1]), '-X': (-90, [0, 0, 1])}


def inks(src=SRC):
    """Read the ordered ink IDs and their lit swatches from the renderer."""
    api = (src / 'api.hpp').read_text()
    table = (src / 'press.hpp').read_text()
    fields = re.search(r'enum\s*\{([^}]*\bWHITE\b[^}]*)\}', api)
    body = re.search(r'Ink\s+inks\[\]\s*=\s*\{(.*?)\};', table, re.S)
    if fields is None or body is None:
        raise ValueError("Can't locate the renderer ink enum and swatch table")
    names = [k.strip() for k in fields[1].strip(', ').split(',')]
    rgb = re.findall(r'\{\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\}', body[1])
    if len(rgb) != len(names) * 2:
        raise ValueError("Inconsistent ink swatches in press.hpp")
    return dict(zip(names, np.asarray(rgb[1::2], float)))


def unit(a):
    return a / np.maximum(1e-15, np.linalg.norm(a, axis=-1, keepdims=True))


def srgb(linear):
    x = np.maximum(0., linear)
    return 255 * np.where(x <= .0031308, x * 12.92, 1.055 * x**(1 / 2.4) - .055)


def linear(rgb):
    x = rgb / 255
    return np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055)**2.4)


def oklab(rgb):
    # Nearest ink in perceptual space. The two hue axes carry extra weight
    # to keep scarlet and brass trims legible against a warm marble palette.
    lms = np.cbrt(linear(np.asarray(rgb, float)) @ np.array([
        [.41222147, .53633254, .05144599],
        [.21190350, .68069955, .10739696],
        [.08830246, .28171884, .62997870]]).T)
    return (lms @ np.array([
        [.21045426, .79361779, -.00407205],
        [1.97799850, -2.42859221, .45059371],
        [.02590404, .78277177, -.80867577]]).T) * [1, 1.45, 1.45]


def colors(mesh, ids, bary, fallback):
    """Sample the source face in UV space, with vertex and material fallback."""
    vis, corners = mesh.visual, mesh.faces[ids]
    if vis.kind == 'texture':
        material = vis.material
        if hasattr(material, 'materials'):
            result = np.empty((len(ids), 3))
            channel = np.asarray(vis.face_materials)[ids]
            for i, mat in enumerate(material.materials):
                mask = channel == i
                if np.any(mask):
                    result[mask] = texel(mat, vis.uv, corners[mask], bary[mask], fallback)
            return result
        return texel(material, vis.uv, corners, bary, fallback)
    if vis.kind == 'vertex':
        value = (vis.vertex_colors[corners, :3] * bary[:, :, None]).sum(axis=1)
        # glTF vertex colors are linear multipliers, while OBJ colors and
        # the renderer's swatches are treated as display-referred values.
        return srgb(value / 255.) if 'from_gltf_primitive' in mesh.metadata else value
    if vis.kind == 'face':
        return vis.face_colors[ids, :3]
    return np.broadcast_to(fallback, (len(ids), 3))


def texel(mat, uv, corners, bary, fallback):
    is_pbr = isinstance(mat, trimesh.visual.material.PBRMaterial)
    image = mat.baseColorTexture if is_pbr else getattr(mat, 'image', None)
    diffuse = mat.baseColorFactor if is_pbr else getattr(mat, 'diffuse', None)
    if uv is not None and image is not None:
        point = (uv[corners] * bary[:, :, None]).sum(axis=1)
        base = trimesh.visual.color.uv_to_color(point, image)[:, :3]
        if is_pbr and diffuse is not None:
            base = srgb(linear(base) * (diffuse[:3] / 255.))
        return base
    rgb = fallback if diffuse is None else (srgb(diffuse[:3] / 255.) if is_pbr else diffuse[:3])
    return np.broadcast_to(rgb, (len(corners), 3))


@dataclass
class Relief:
    vertices: np.ndarray
    normals: np.ndarray
    faces: np.ndarray
    pigment: np.ndarray

    def header(self, stream, name):
        # Store unit-height positions to 1/100000 and normals to 1/32767.
        # The compact indexed tables avoid thousands of per-face C++ statements.
        print(f'inline void {name}(int tint = -1) {{', file=stream)
        print('    static constexpr int points[][6] = {', file=stream)
        data = np.rint(np.hstack([self.vertices * 100000, self.normals * 32767])).astype(int)
        np.savetxt(stream, data, fmt='        {%d,%d,%d,%d,%d,%d},')
        print('    };\n    static constexpr int faces[][4] = {', file=stream)
        for (a, b, c), ink in zip(self.faces, self.pigment):
            print(f'        {{{a},{b},{c},{ink}}},', file=stream)
        print('''    };
    auto p = [](int i) {
        return V(points[i][0], points[i][1], points[i][2]) / 100000.f;
    };
    auto n = [](int i) {
        return V(points[i][3], points[i][4], points[i][5]) / 32767.f;
    };
    for (const auto &[a,b,c,ink] : faces)
        smoothTri(p(a), p(b), p(c), tint < 0 ? ink : tint, n(a), n(b), n(c));
}
''', file=stream)

    def glb(self, dest, palette):
        # Independent face corners keep the sharp borders between pigments.
        v = self.faces.ravel()
        rgb = np.array([palette[key] for key in self.pigment])
        rgba = np.column_stack((linear(rgb), np.ones(len(rgb))))
        model = trimesh.Trimesh(self.vertices[v], np.arange(len(v)).reshape(-1, 3),
                                vertex_normals=self.normals[v],
                                vertex_colors=np.rint(255 * rgba.repeat(3, axis=0)).astype('uint8'),
                                process=False)
        model.export(str(dest), file_type='glb')


def part(mesh, target, palette):
    """Transfer attributes after simplifying. Weld UV splits for topology only."""
    v, f = np.asarray(mesh.vertices), np.asarray(mesh.faces)
    if not np.isfinite(v).all():
        raise ValueError("Non-finite vertices")
    reduced = len(f) > target
    if reduced:
        source = v
        if mesh.visual.kind == 'texture' or len(v) > 1.5 * len(f):
            source, inv = np.unique(v, axis=0, return_inverse=True)
            f = inv.ravel()[f]
        points, faces = fast_simplification.simplify(source, f.astype(np.int32),
                                                       target_count=target, agg=7)
        if not len(faces):
            raise ValueError("Simplification erased a component. Increase --faces.")
        # Keep the source's shading at newly collapsed vertices.
        dist, match = cKDTree(v).query(points, k=min(3, len(v)))
        normals = unit((mesh.vertex_normals[match] / np.maximum(1e-12, dist[:, :, None])).sum(axis=1))
    else:
        points, faces, normals = v, f, mesh.vertex_normals
    if len(palette) == 1:
        labels = np.repeat(list(palette), len(faces))
    else:
        if reduced:
            centers = points[faces].mean(axis=1)
            ids = cKDTree(mesh.triangles_center).query(centers)[1]
            bary = trimesh.triangles.points_to_barycentric(v[mesh.faces[ids]], centers)
            bary = np.clip(np.nan_to_num(bary, nan=1/3), 0., 1.)
            bary /= np.maximum(1e-12, bary.sum(axis=1, keepdims=True))
        else:
            ids = np.arange(len(faces))
            bary = np.full((len(faces), 3), 1/3)
        fallback = palette.get('STONE', next(iter(palette.values())))
        rgb = colors(mesh, ids, bary, fallback)
        indices = cKDTree(oklab(list(palette.values()))).query(oklab(rgb))[1]
        labels = np.asarray(list(palette))[indices]
    return Relief(points, normals, faces, labels)


def convert(path, palette, target=12000, yaw=0, up='Y'):
    scene = trimesh.load_scene(path, process=False)
    parts = []
    for node in scene.graph.nodes_geometry:
        matrix, key = scene.graph[node]
        mesh = scene.geometry[key]
        if not isinstance(mesh, trimesh.Trimesh) or not len(mesh.faces):
            continue
        # Explicit inverse-transpose handles nonuniform node scales.
        rotation = trimesh.transformations.rotation_matrix(np.radians(yaw), [0, 1, 0])
        angle, axis = UP[up]
        if angle:
            rotation = rotation @ trimesh.transformations.rotation_matrix(np.radians(angle), axis)
        xf = rotation @ matrix
        normals = unit(mesh.vertex_normals @ np.linalg.inv(xf[:3, :3]))
        posed = mesh.copy()
        posed.apply_transform(xf)
        posed.vertex_normals = normals
        parts.append(posed)
    if not parts:
        raise ValueError(f'No triangle mesh in {path.name}')
    count = sum(len(m.faces) for m in parts)
    pieces = [part(m, max(12, round(target * len(m.faces) / count)), palette) for m in parts]
    vertices = np.vstack([m.vertices for m in pieces])
    normals = np.vstack([m.normals for m in pieces])
    indices = np.cumsum([0] + [len(m.vertices) for m in pieces[:-1]])
    faces = np.vstack([m.faces + start for m, start in zip(pieces, indices)])
    pigment = np.concatenate([m.pigment for m in pieces])
    lo, hi = vertices.min(axis=0), vertices.max(axis=0)
    if hi[1] <= lo[1]:
        raise ValueError('The model has zero height. Check --up.')
    vertices = (vertices - [(hi[0]+lo[0])/2, lo[1], (hi[2]+lo[2])/2]) / (hi[1] - lo[1])
    # Cull triangles collapsed by the integer quantization used in C++.
    p = np.rint(vertices * 100000)[faces]
    cross = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
    valid = np.any(cross != 0, axis=1)
    if not valid.any():
        raise ValueError('No triangles left at the output precision')
    if np.any(np.linalg.norm(normals, axis=1) < 1e-6):
        normals = normals.copy()
        weak = np.linalg.norm(normals, axis=1) < 1e-6
        aggregated = np.zeros_like(normals)
        for corner in faces.T:
            np.add.at(aggregated, corner, cross)
        normals[weak] = unit(aggregated[weak])
        normals[np.linalg.norm(normals, axis=1) < 1e-6] = [0, 1, 0]
    if not np.isfinite(normals).all():
        raise ValueError('Invalid normals')
    print(f'{path.name}: {count:,} → {valid.sum():,} triangles, {", ".join(np.unique(pigment))}')
    return Relief(vertices, normals, faces[valid], pigment[valid])


def main():
    cli = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    cli.add_argument('models', nargs='+', type=Path, help='Local OBJ, GLB or glTF files')
    cli.add_argument('-o', '--output', type=Path, required=True, help='Output .hpp file')
    cli.add_argument('--name', nargs='+', help='One C++ function name per model')
    cli.add_argument('--up', choices=list(UP), default='Y')
    cli.add_argument('--yaw', nargs='+', type=float, default=[0], help='Rotation about Y in degrees')
    cli.add_argument('--faces', type=int, default=12000, help='Approximate triangle budget per model')
    cli.add_argument('--inks', help='Comma-separated subset of press inks, or a single ink')
    cli.add_argument('--src', type=Path, default=SRC, help='Renderer headers')
    cli.add_argument('--glb-dir', type=Path, help='Also write a colored GLB for each model')
    cli.add_argument('--credit', help='Add a single-line source credit to the header')
    args = cli.parse_args()
    if args.faces < 12:
        cli.error('Use --faces 12 or higher')
    names = args.name or [p.stem for p in args.models]
    yaws = args.yaw * len(names) if len(args.yaw) == 1 else args.yaw
    if len(names) != len(args.models) or len(yaws) != len(names) or len(set(names)) != len(names):
        cli.error('Give each model a unique name, and one yaw or one per model')
    if any(not re.fullmatch('[A-Za-z][A-Za-z_0-9]*', n) for n in names):
        cli.error('Pass --name with simple C++ identifiers')
    palette = inks(args.src)
    if args.inks:
        requested = [s.strip().upper() for s in args.inks.split(',')]
        if not all(k in palette for k in requested):
            cli.error('Valid inks are ' + ', '.join(palette))
        palette = {k: palette[k] for k in requested}
    else:
        palette.pop('GLOW', None)
    if args.output.suffix != '.hpp':
        cli.error('Output should end in .hpp')
    if args.glb_dir:
        args.glb_dir.mkdir(parents=True, exist_ok=True)
        if any((args.glb_dir / f'{name}.glb').resolve() in {p.resolve() for p in args.models}
               for name in names):
            cli.error('Choose a separate GLB output directory to preserve your source')
    reliefs = [convert(p, palette, args.faces, yaw, args.up) for p, yaw in zip(args.models, yaws)]
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open('w') as target:
        print('#pragma once\n#include "api.hpp"\n// Generated by tools/inkmesh.py', file=target)
        if args.credit:
            print('// ' + ' '.join(args.credit.splitlines()) + '.', file=target)
        print('namespace inkmesh {', file=target)
        for name, model in zip(names, reliefs):
            model.header(target, name)
            if args.glb_dir:
                model.glb(args.glb_dir / f'{name}.glb', palette)
        print('} // namespace inkmesh', file=target)


if __name__ == '__main__':
    main()
