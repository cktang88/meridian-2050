import { build } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'

// Standalone, relative web build. Also produce a drag-and-drop offline viewer.
const dir = 'dist/keyboard'
await build({
  root:'keyboard', base:'./',
  build:{ outDir:'../'+dir, target:'es2022', emptyOutDir:true, chunkSizeWarningLimit:700 },
})
const read = f=>readFile(dir+'/'+f)
let html=(await read('index.html')).toString()
const script=html.match(/<script [^>]*src="\.\/(assets\/[^"]+.js)"><\/script>/)
if(!script)throw new Error('Missing entry script')
let js=(await read(script[1])).toString()
for(const match of js.matchAll(/"([^"]+\.(png|jpg))",import\.meta\.url/g)) {
  const file=match[1]
  if(!file.startsWith('data:')) {
    const data=await read('assets/'+file)
    const type=match[2]==='png'?'png':'jpeg'
    js=js.replace(match[0],'"data:image/'+type+';base64,'+data.toString('base64')+'",import.meta.url')
  }
}
html=html.replace(script[0],()=>'<script type="module">'+js.replaceAll('</script','<\\/script')+'</script>')
if(!html.includes('data:image/jpeg;base64')||!html.includes('data:image/png;base64')) throw new Error('Texture not inlined')
await writeFile(dir+'/MOJO68.html',html)
