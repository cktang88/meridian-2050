// Inspect the geometry after batching. The GPU's derivative tangent frame can
// silently collapse on an otherwise valid triangle when UV area is zero.
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'
const server = await createServer({ server: { host: '127.0.0.1', port: 3198, open: false } })
await server.listen()
const browser = await chromium.launch({ args: ['--no-sandbox'] })
try {
  const p = await browser.newPage()
  const errors = []
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.route('**/audit.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Geometry check</title>' }),
  )
  await p.goto(server.resolvedUrls.local[0] + 'audit.html')
  const report = await p.evaluate(async () => {
    const [{ scene }, { measure }, { ground }, { houses }, { utilities, sky }, { cars }, { plants }] =
      await Promise.all(
        ['world', 'survey', 'ground', 'houses', 'lighting', 'cars', 'plants'].map(
          (file) => import('/' + file + '.js'),
        ),
      )
    await measure()
    const groups = {},
      totals = { triangles: 0, withUV: 0, withRelief: 0, missing: 0, invalid: 0 }
    for (const build of [sky, houses, utilities, plants, cars, ground]) {
      const start = scene.children.length
      build()
      for (const parent of scene.children.slice(start))
        parent.traverse((o) => {
          if (!o.isMesh) return
          const g = o.geometry,
            m = o.material
          const { position: v, normal, uv, tangent } = g.attributes,
            idx = g.index
          const n = (idx?.count || v.count) / 3
          totals.triangles += n
          if (uv) totals.withUV += n
          for (const attr of [v, normal, uv, tangent]) {
            if (!attr) continue
            if (attr.count !== v.count) totals.invalid++
            for (const x of attr.array) if (!Number.isFinite(x)) totals.invalid++
          }
          const mapped = !!(m.normalNode || m.normalMap)
          if (mapped) totals.withRelief += n
          const name = build.name + ' / ' + (mapped ? m.name || m.normalMap?.name || m.type : 'geometry')
          const row = (groups[name] ??= { triangles: 0, noUV: 0, collapsed: 0, zeroTangent: 0 })
          row.triangles += n
          if (!uv) {
            row.noUV += n
            totals.missing += n
            return
          }
          if (tangent) {
            for (let j = 0; j < tangent.count; j++)
              if (Math.hypot(tangent.getX(j), tangent.getY(j), tangent.getZ(j)) < 0.5) row.zeroTangent++
          }
          for (let i = 0; i < 3 * n; i += 3) {
            const a = idx ? idx.getX(i) : i,
              b = idx ? idx.getX(i + 1) : i + 1,
              c = idx ? idx.getX(i + 2) : i + 2
            const area =
              (uv.getX(b) - uv.getX(a)) * (uv.getY(c) - uv.getY(a)) -
              (uv.getY(b) - uv.getY(a)) * (uv.getX(c) - uv.getX(a))
            if (Math.abs(area) > 1e-13) continue
            const x = v.getX(b) - v.getX(a),
              y = v.getY(b) - v.getY(a),
              z = v.getZ(b) - v.getZ(a)
            const X = v.getX(c) - v.getX(a),
              Y = v.getY(c) - v.getY(a),
              Z = v.getZ(c) - v.getZ(a)
            if (Math.hypot(y * Z - z * Y, z * X - x * Z, x * Y - y * X) > 1e-10) row.collapsed++
          }
        })
    }
    return { groups, totals }
  })
  console.table(report.groups)
  console.log(report.totals)
  assert.deepEqual(errors, [])
  assert.equal(report.totals.invalid, 0)
  assert.equal(report.totals.missing, 0)
  assert.equal(report.totals.withUV, report.totals.triangles)
  for (const [label, row] of Object.entries(report.groups)) {
    assert.equal(row.collapsed, 0, label + ' collapsed UV triangles')
    assert.equal(row.zeroTangent, 0, label + ' degenerate tangents')
  }
} finally {
  await browser.close()
  await server.close()
}
