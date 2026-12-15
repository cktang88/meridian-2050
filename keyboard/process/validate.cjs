// Run after npm run export:keyboard. See README.md for the validator version.
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { validateBytes } = require('gltf-validator')

async function validate() {
  const bytes = readFileSync(process.argv[2] || 'dist/keyboard/MOJO68.glb')
  const { issues } = await validateBytes(bytes, { maxIssues: 2000 })
  console.log('Errors', issues.numErrors, 'warnings', issues.numWarnings, 'info', issues.numInfos)
  for (const issue of issues.messages.slice(0, 5)) console.log(issue.message, issue.pointer)
  assert.equal(issues.numErrors, 0)
  assert.equal(issues.numWarnings, 0)
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
  const keys = json.nodes.filter(node => node.extras?.role === 'key')
  const { keys: layout } = await import('../layout.js')
  assert.equal(keys.length, 68)
  assert.deepEqual(keys.map(node => node.extras.code).sort(), layout.map(k => k.code).sort())
  for (const key of keys) assert.ok(json.meshes[key.mesh], 'Missing key mesh ' + key.name)
  console.log('Keycaps', keys.length, 'meshes', json.meshes.length, 'materials', json.materials.length)
}

validate().catch(error => {
  console.error(error)
  process.exitCode = 1
})
