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
const pages=[['','City archive'],['shops','Shopfronts'],['people','People']]
for(const [name,title] of pages){
  const folder='studies/'+name,dest='dist/review/'+name,root=name?'../':'./'
  await mkdir(dest,{recursive:true})
  const {shots}=JSON.parse(await readFile(folder+'/capture.json','utf8'))
  for(const file of ['comparison.json','capture.json','target.png',...shots.map(s=>s.id+'.jpg')]){
    if(!/^[a-z0-9-]+\.(jpg|png|json)$/.test(file))throw Error('Unexpected study path')
    await copyFile(folder+'/'+file,dest+'/'+file)
  }
  if(name==='people')await copyFile(folder+'/previous.jpg',dest+'/previous.jpg')
  const menu=pages.map(([slug,label])=>slug===name?'<strong>'+label+'</strong>':'<a href="'+root+(slug?slug+'/':'')+'">'+label+'</a>')
  await compare(dest,'<nav><a href="'+root+'../">Explore the plaza</a>'+menu.join('')+'</nav>',title)
}
