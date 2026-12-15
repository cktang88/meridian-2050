import { readFile, writeFile, copyFile } from 'node:fs/promises'
const html = await readFile('dist/index.html', 'utf8')
const moduleTag = /<script type="module" crossorigin src="\.\/([^"]+)"><\/script>/
const [, bundle] = html.match(moduleTag)
const code = await readFile('dist/' + bundle, 'utf8')
const license = await readFile('node_modules/three/LICENSE', 'utf8')
const page = html.replace(
  moduleTag,
  () =>
    '<script type="module">\n/*\n' +
    license +
    '*/\n' +
    code.replace(/<\/script/gi, '<\\/script') +
    '\n</script>',
)
await writeFile('dist/Night-Walk.html', page)
let comparison = await readFile('reference/compare.html', 'utf8')
for (const [, path] of comparison.matchAll(/'((?:\.\.\/)+[\w\/-]+\.jpg)'/g)) {
  const bytes = await readFile('reference/' + path)
  comparison = comparison.replace(path, () => 'data:image/jpeg;base64,' + bytes.toString('base64'))
}
await writeFile('dist/Compare.html', comparison)

await copyFile('review/walk.jpg', 'dist/Angles.jpg')
