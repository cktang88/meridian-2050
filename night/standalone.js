import { readFile, writeFile } from 'node:fs/promises'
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
