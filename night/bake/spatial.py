"""Geometry checks for the street export, including occlusion from the overhead lamp."""

import numpy as np
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh


def check(pos, indices, vehicles, lamps, centers):
    assert np.isfinite(pos).all(), "Non-finite vertex in scene"
    assert indices.min() >= 0 and indices.max() < len(pos)
    print(f"Checked {len(indices):,} triangles")
    car_boxes = []
    for i, center in enumerate(centers):
        faces = indices[vehicles == i]
        vertices = pos[np.unique(faces)]
        low = vertices.min(0)
        high = vertices.max(0)
        car_boxes.append((low, high))
        dims = high - low
        print(f"Vehicle {i} dimensions (X,Y,Z) {dims.round(3)}")
        assert 1.7 < min(dims[0], dims[2]) < 2.35 and 4.6 < max(dims[0], dims[2]) < 5.3
        assert 1.30 < dims[1] < 1.94
        floor = center[1] - 1.12
        # Every tyre contact patch must be on the driveway or road.
        for sx in (-1, 1):
            for sz in (-1, 1):
                quadrant = (vertices[:, 0] - center[0]) * sx > 0.45
                quadrant &= (vertices[:, 2] - center[2]) * sz > 0.45
                assert abs(vertices[quadrant, 1].min() - floor) < 0.006
        if i == 0:
            scene = EmbreeScene()
            mesh = TriangleMesh(scene, pos, faces)
            x, z = np.mgrid[-0.70:0.70:101j, -2.27:2.27:251j].astype("f")
            grid = np.stack([x + center[0], x * 0, z + center[2]], -1).reshape(-1, 3)
            lamp = lamps[np.argmin(np.abs(lamps[:8, 2] - center[2])), :3].copy()
            lamp[1] += 0.16
            origin = np.tile(lamp, (len(grid), 1))
            d = grid - origin
            distances = np.linalg.norm(d, axis=1)
            blocked = scene.run(origin, d / distances[:, None], query="DISTANCE") < distances
            print(f"Light rays intercepted inside sedan footprint {blocked.mean():.2%}")
            assert blocked.mean() > 0.995
    (a, b), (c, d) = car_boxes
    assert np.any((b < c) | (d < a)), "Overlapping vehicle bounds"
