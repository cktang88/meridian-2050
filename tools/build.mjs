import {compare} from './compare.mjs'
import { build } from 'vite'
import { copyFile, mkdir, writeFile, readFile } from 'node:fs/promises'
import { cast } from '../src/cast.js'

for(const file of ['scan',...[...cast,'rocketbox-anims-male','rocketbox-anims-female'].map(n=>'people/'+n)]){
  const data=await readFile('public/'+file+'.glb')
  if(data.subarray(0,4).toString()!=='glTF'||data.readUInt32LE(8)!==data.length)throw Error('Invalid model '+file)
}
await build({base:'./'})
await copyFile('NOTICE.md','dist/NOTICE.md')
await writeFile('dist/.nojekyll','')

// Serve an independent comparison page. These files are never requested
// by the scene, including in the self-contained build.
await mkdir('dist/review',{recursive:true})
const {shots}=JSON.parse(await readFile('studies/capture.json','utf8'))
for(const file of ['comparison.json','capture.json','target.png',...shots.map(s=>s.id+'.jpg')]){
  if(!/^[a-z0-9-]+\.(jpg|png|json)$/.test(file))throw Error('Unexpected study path')
  await copyFile('studies/'+file,'dist/review/'+file)
}
await compare('dist/review')
