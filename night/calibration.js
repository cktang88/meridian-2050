// Camera and world coordinates in metres. Yaw and pitch are in radians,
// vertical field of view in degrees and focal length in reference pixels.
export const eye = [1.48, 1.78, 0]
export const wide = { yaw: 0.15926, pitch: 0.0413, fov: 50.29, focal: 1022.5 }
export const tight = { yaw: 0.22879, pitch: 0.03397, fov: 23.566, focal: 2301 }

export function referenceCamera(camera, lens) {
  camera.position.set(...eye)
  camera.rotation.set(lens.pitch, -lens.yaw, 0, 'YXZ')
  camera.fov = lens.fov
  camera.updateProjectionMatrix()
}

// Pole X and Z, then lens X and mounting height.
export const poles = [
  [5.33, -105, 2.4, 7.26],
  [5.12, -82.49, 2.14, 7.66],
  [4.76, -59.2, 4.07, 7.1],
  [6.19, -39.7, 4.58, 7.14],
  [5.325, -11.45, 2.86, 8.61],
  [5.48, 13.4, 2.67, 7.26],
  [5.44, 36, 3.1, 7.23],
  [5.4, 61, 2.7, 7.36],
]
