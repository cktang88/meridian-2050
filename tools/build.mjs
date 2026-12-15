import { build } from 'vite'
import { copyFile, mkdir, writeFile, readFile, readdir } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { cast } from '../src/cast.js'

await build({base:'./',define:{'__BUNDLED__':'true'},plugins:[{
  name:'local-production-dependencies',
  transformIndexHtml:{order:'pre',handler:html=>html.replace(/<script type="importmap">[\s\S]*?<\/script>/,'')},
  transform(code,id){if(id.endsWith('/src/main.js'))return "import '@fontsource-variable/manrope';\n"+code}
}]})
await mkdir('dist/people',{recursive:true})
async function get(url, target) {
  execFileSync('curl',['-fsSL','--retry','3',url,'-o',target],{stdio:'inherit'})
}
await get('https://raw.githubusercontent.com/mrdoob/three.js/r180/examples/models/gltf/LeePerrySmith/LeePerrySmith.glb','dist/scan.glb')
const release = 'https://github.com/ch-bas/rocketbox-threejs/releases/download/v0.1.3/rocketbox-threejs-'
for (const level of ['low','mid','high','animations']) {
  const files = level==='animations' ? ['rocketbox-anims-male.glb','rocketbox-anims-female.glb','LICENSE-ROCKETBOX.md','CREDITS.md'] :
    cast.filter(n=>n.endsWith('.'+level)).map(n=>n+'.glb')
  await get(release+level+'.zip','models.zip')
  execFileSync('unzip',['-qo','models.zip',...files,'-d','dist/people'],{stdio:'inherit'})
}
for (const name of await readdir('dist/people')) {
  if(name.endsWith('.glb') && (await readFile('dist/people/'+name)).subarray(0,4).toString()!=='glTF') throw Error(name)
}
for(const dep of ['three','rocketbox-threejs','@fontsource-variable/manrope']){
  await copyFile('node_modules/'+dep+'/LICENSE','dist/people/LICENSE-'+dep.split('/').pop()+'.txt')
}
await copyFile('NOTICE.md','dist/NOTICE.md')
await writeFile('dist/.nojekyll','')
