const half = 1365 / 4096

async function read(path) {
  const res = await fetch(path)
  if (!res.ok) throw new Error(`Could not load ${path} (${res.status})`)
  return res
}

const picture = async (name) =>
  createImageBitmap(await (await read('assets/' + name)).blob(), {
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  })

function sources(bytes) {
  let seed = 4261
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const count = bytes.byteLength / 8
  const buffer = new Float32Array(count * 7 * 5)
  const photo = new DataView(bytes)
  let i = 0
  function point(x, y, k, gain) {
    // Distances follow a broad disk and a much denser, more distant bulge.
    // Some rays extend well beyond the last gas cell.
    const z = random() < 0.55 ? 0.008 + 1.13 * Math.sqrt(random()) : 0.57 + 1.64 * random() ** 2
    buffer[i++] = z * x
    buffer[i++] = z * y
    buffer[i++] = z
    for (let c = 5; c <= 7; ++c) buffer[i++] = (photo.getUint8(k + c) / (255 * 0.65)) * gain
    buffer[i++] = photo.getUint8(k + 4) / 180
  }
  for (let k = 0; k < bytes.byteLength; k += 8) {
    const x = photo.getUint16(k, true) / 65536 - half
    const y = photo.getUint16(k + 2, true) / 65536
    point(x, y, k, 1)
    // Continue the measured luminosity functions at the two lateral edges.
    // Scramble positions rather than repeating patches or constellations.
    if (Math.abs(x) > 0.25) {
      for (let j = 0; j < 14; j++) {
        const d = random()
        const outside = y + (random() - 0.5) * 0.043
        if (random() < 1 - 0.5 * d && outside > 0)
          point(Math.sign(x) * (half + 1.18 * d), outside, k, 1 - 0.34 * d)
      }
    }
    if (y < 0.15) {
      for (let j = 0; j < 7; ++j) point(3 * (random() - 0.5), -0.56 * random(), k, 0.53 + random() * 0.4)
    }
  }
  return tileStars(buffer.subarray(0, i))
}

// A counting sort makes each angular tile one contiguous draw range. Cull
// tiles with both end planes of the viewing frustum before shading any points.
function tileStars(data) {
  const cols = 20,
    rows = 10
  const cell = (i) => {
    const z = data[i + 2]
    const x = Math.floor((data[i] / z + 1.6) / 0.16)
    const y = Math.floor((data[i + 1] / z + 0.64) / 0.16)
    return y * cols + x
  }
  const ends = new Uint32Array(cols * rows + 1)
  for (let i = 0; i < data.length; i += 7) ends[cell(i) + 1]++
  for (let i = 1; i < ends.length; i++) ends[i] += ends[i - 1]
  const sorted = new Float32Array(data.length)
  const cursor = ends.slice()
  for (let i = 0; i < data.length; i += 7) {
    const k = cursor[cell(i)]++ * 7
    for (let j = 0; j < 7; j++) sorted[k + j] = data[i + j]
  }
  function visible({ eye, center, span }, draw) {
    const bounds = []
    for (let axis = 0; axis < 2; axis++) {
      const offset = axis === 0 ? 1.6 : 0.64
      const limit = axis === 0 ? cols : rows
      for (const sign of [-1, 1]) {
        const edge = center[axis] + sign * span[axis] * 0.55
        const ray = (edge - eye[axis]) / (1 - eye[2])
        const near = ray + (eye[axis] - ray * eye[2]) / Math.max(0.008, eye[2])
        const boundary = sign < 0 ? Math.min(near, ray) : Math.max(near, ray)
        bounds.push(
          Math.max(0, Math.min(limit, Math.floor((boundary + offset) / 0.16) + (sign > 0 ? 1 : 0))),
        )
      }
    }
    const [x0, x1, y0, y1] = bounds
    for (let row = y0; row < y1; row++) {
      const start = ends[cols * row + x0]
      draw(start, ends[cols * row + x1] - start)
    }
  }
  return { sorted, visible }
}

function mesh(nx, ny) {
  const grid = []
  for (let j = 0; j < ny; ++j) {
    grid.push(0, j / ny)
    for (let i = 0; i <= nx; ++i) grid.push(i / nx, j / ny, i / nx, (j + 1) / ny)
    grid.push(1, (j + 1) / ny)
  }
  return new Float32Array(grid)
}

export async function renderer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false })
  if (!gl) throw new Error('This view needs WebGL 2. Enable hardware acceleration and reload.')
  const names = [
    'common.glsl',
    'library.glsl',
    'quad.vert',
    'sky.frag',
    'medium.frag',
    'star.vert',
    'star.frag',
    'land.vert',
    'land.frag',
  ]
  const shaders = Promise.all(names.map(async (name) => (await read('shaders/' + name)).text()))
  const images = Promise.all(
    ['light', 'air', 'valley', 'pines', 'west', 'east'].map((n) => picture(n + '.webp')),
  )
  const catalog = read('assets/catalog.bin')
    .then((r) => r.arrayBuffer())
    .then(sources)
  const gas = picture('medium.png')
  const [code, maps, stars] = await Promise.all([shaders, images, catalog])
  const [common, library, quad, skyFS, mediumFS, starVS, starFS, landVS, landFS] = code

  function program(vs, fs) {
    const p = gl.createProgram()
    for (const [type, body] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, '#version 300 es\n' + common + library + body)
      gl.compileShader(shader)
      gl.attachShader(p, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const log = gl
        .getAttachedShaders(p)
        .map((s) => gl.getShaderInfoLog(s))
        .join('\n')
      throw new Error(log || gl.getProgramInfoLog(p))
    }
    const uniforms = {}
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name, type } = gl.getActiveUniform(p, i)
      const set =
        {
          [gl.FLOAT]: 'uniform1f',
          [gl.FLOAT_VEC2]: 'uniform2fv',
          [gl.FLOAT_VEC3]: 'uniform3fv',
          [gl.FLOAT_VEC4]: 'uniform4fv',
        }[type] || 'uniform1i'
      const loc = gl.getUniformLocation(p, name)
      uniforms[name] = (v) => gl[set](loc, v)
    }
    return (state) => {
      gl.useProgram(p)
      for (const key in uniforms) uniforms[key](state[key])
    }
  }
  const sky = program(quad, skyFS)
  const medium = program(quad, mediumFS)
  const star = program(starVS, starFS)
  const land = program(landVS, landFS)

  function texture(unit, type, mip = false) {
    gl.activeTexture(gl.TEXTURE0 + unit)
    const handle = gl.createTexture()
    gl.bindTexture(type, handle)
    gl.texParameteri(type, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texParameteri(type, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(type, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(type, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    if (type === gl.TEXTURE_3D) gl.texParameteri(type, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE)
    return handle
  }
  maps.forEach((map, i) => {
    texture(i, gl.TEXTURE_2D, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map)
    gl.generateMipmap(gl.TEXTURE_2D)
    map.close()
  })
  const scatter = texture(6, gl.TEXTURE_2D)
  const target = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, target)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scatter, 0)
  let targetSize = ''
  texture(7, gl.TEXTURE_3D)
  const w = 256,
    h = Math.min(304, gl.getParameter(gl.MAX_3D_TEXTURE_SIZE))
  gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, w, h, 64)
  let loaded = false
  const ready = gas.then(async (atlas) => {
    if (atlas.height !== h * 8) {
      const resized = await createImageBitmap(atlas, { resizeHeight: h * 8, resizeWidth: w * 8 })
      atlas.close()
      atlas = resized
    }
    gl.activeTexture(gl.TEXTURE7)
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, atlas.width)
    for (let d = 0; d < 64; ++d) {
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, (d % 8) * w)
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, Math.floor(d / 8) * h)
      gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, d, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, atlas)
    }
    for (const key of [gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_ROWS, gl.UNPACK_ROW_LENGTH])
      gl.pixelStorei(key, 0)
    atlas.close()
    loaded = true
  })

  function geometry(data, sizes) {
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    const stride = sizes.reduce((a, b) => a + b)
    let offset = 0
    sizes.forEach((n, i) => {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, offset)
      offset += n * 4
    })
    return (mode, first = 0, count = data.length / stride) => {
      gl.bindVertexArray(vao)
      gl.drawArrays(mode, first, count)
    }
  }
  const points = geometry(stars.sorted, [3, 4])
  const terrain = geometry(mesh(128, 64), [2])
  const strips = [
    [4, -1.5, -half],
    [2, -half, half],
    [5, half, 1.5],
    [3, -half, half],
  ]
  const state = { lightMap: 0, atmosphere: 1, scatter: 6, medium: 7 }
  let slowFrames = 0,
    previous = 0
  function draw({ center, span, eye, groundEye, time, moving }) {
    const now = performance.now()
    if (moving && previous && now - previous > 49) slowFrames++
    previous = moving ? now : 0
    const economy = moving && slowFrames >= 3
    const { width, height } = canvas
    const deep = Math.min(1, eye[2] * 16)
    Object.assign(state, {
      center,
      span,
      eye,
      groundEye,
      time,
      resolution: [width, height],
      economy,
      deep: loaded ? deep : 0,
    })
    gl.disable(gl.BLEND)
    gl.bindVertexArray(null)
    if (state.deep > 0) {
      const ratio = Math.min(
        0.86,
        Math.sqrt((economy ? 47000 : moving ? 155000 : 560000) / (width * height)),
      )
      const a = Math.ceil(width * ratio),
        b = Math.ceil(height * ratio)
      if (targetSize !== a + 'x' + b) {
        targetSize = a + 'x' + b
        gl.activeTexture(gl.TEXTURE6)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, a, b, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, target)
      gl.viewport(0, 0, a, b)
      state.samples = economy ? 20 : moving ? 32 : 64
      medium(state)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, width, height)
    sky(state)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    star(state)
    stars.visible(state, (first, count) => points(gl.POINTS, first, count))
    state.opacity = 1 - deep
    if (state.opacity > 0 && center[1] + span[1] * 0.5 > 0.55) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      for (const [unit, x0, x1] of strips) {
        state.foreground = unit === 3
        state.rocks = unit
        state.bounds = [x0, 1 - (state.foreground ? 1120 : 1696) / 4096, x1, 1]
        land(state)
        terrain(gl.TRIANGLE_STRIP)
      }
    }
  }
  return { draw, ready, count: stars.sorted.length / 7 }
}
