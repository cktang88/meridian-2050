"""Offline tests for the mesh-to-film conversion pipeline."""
import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image
import trimesh
import inkmesh


class TestImports(unittest.TestCase):
    def setUp(self):
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        self.folder = Path(root.name)
        self.palette = inkmesh.inks()
        self.palette.pop("GLOW")

    def test_textured_obj_to_glb(self):
        # A UV seam separates two otherwise equal panels.
        colors = ['RED', 'GOLD']
        pixels = np.array([self.palette[k] for k in colors], dtype=np.uint8)
        Image.fromarray(np.repeat(pixels, 16, axis=0)[None, :, :]).save(self.folder / 'panel.png')
        (self.folder / 'panel.mtl').write_text("newmtl paper\nKd 1 1 1\nmap_Kd panel.png\n")
        obj = self.folder / 'panel.obj'
        obj.write_text("""mtllib panel.mtl
v -1 0 0
v 0 0 0
v 0 1 0
v -1 1 0
v 1 0 0
v 1 1 0
vt 0.25 0.5
vt 0.75 0.5
vn 0 0.6 0.8
usemtl paper
f 1/1/1 2/1/1 3/1/1
f 3/1/1 4/1/1 1/1/1
f 2/2/1 5/2/1 6/2/1
f 6/2/1 3/2/1 2/2/1
""")
        relief = inkmesh.convert(obj, self.palette)
        np.testing.assert_array_equal(relief.pigment, ['RED', 'RED', 'GOLD', 'GOLD'])
        np.testing.assert_allclose(relief.normals.mean(axis=0), [0., .6, .8], atol=1e-6)
        glb = self.folder / 'result.glb'
        relief.glb(glb, self.palette)
        loaded = inkmesh.convert(glb, self.palette)
        np.testing.assert_array_equal(loaded.pigment, relief.pigment)
        np.testing.assert_allclose(loaded.normals.mean(axis=0), [0., .6, .8], atol=1e-6)

    def test_gltf_nodes_and_decimation(self):
        scene = trimesh.Scene()
        orb = trimesh.creation.icosphere(subdivisions=3)
        orb.visual.vertex_colors = [255, 255, 255, 255]
        for x in [-2, 2]:
            xf = np.diag([1., 2., 1., 1.])
            xf[0, 3] = x
            scene.add_geometry(orb, transform=xf)
        for k, data in scene.export(file_type='gltf').items():
            (self.folder / k).write_bytes(data)
        result = inkmesh.convert(self.folder / 'model.gltf', self.palette, target=500)
        self.assertLessEqual(len(result.faces), 502)
        self.assertGreater(len(result.faces), 480)
        self.assertAlmostEqual(result.vertices[:, 1].min(), 0.)
        self.assertAlmostEqual(result.vertices[:, 1].max(), 1.)
        self.assertAlmostEqual(float(np.ptp(result.vertices[:, 0])), 1.5, delta=.06)
        np.testing.assert_allclose(np.linalg.norm(result.normals, axis=1), 1., atol=1e-5)
        self.assertEqual(set(result.pigment), {'WHITE'})

    def test_custom_swatches(self):
        (self.folder / 'api.hpp').write_text('enum { WHITE, RUBY };')
        (self.folder / 'press.hpp').write_text(
            'const Ink inks[] = {{{12,13,14},{255,255,255},0},{{32,2,2},{184,24,36},0}};')
        colors = inkmesh.inks(self.folder)
        self.assertEqual(list(colors), ['WHITE', 'RUBY'])
        np.testing.assert_array_equal(colors['RUBY'], [184, 24, 36])


if __name__ == '__main__':
    unittest.main()
