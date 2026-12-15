import { build } from 'vite'
import { copyFile, writeFile, readFile } from 'node:fs/promises'
import { cast } from '../src/cast.js'

for(const file of ['scan',...[...cast,'rocketbox-anims-male','rocketbox-anims-female'].map(n=>'people/'+n)]){
  const data=await readFile('public/'+file+'.glb')
  if(data.subarray(0,4).toString()!=='glTF'||data.readUInt32LE(8)!==data.length)throw Error('Invalid model '+file)
}
await build({base:'./'})
await copyFile('NOTICE.md','dist/NOTICE.md')
await writeFile('dist/.nojekyll','')
