// Run after npm run build. Produce a single HTML file with all GLBs and fonts.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
const read=file=>readFileSync('dist/'+file)
const data=(file,type)=>'data:'+type+';base64,'+read(file).toString('base64')
const assets=['scan.glb',...readdirSync('dist/people').filter(f=>f.endsWith('.glb')).map(f=>'people/'+f)]
const table=Object.fromEntries(assets.map(f=>['./'+f,data(f,'model/gltf-binary')]))
table['./light.bin']=data('light.bin','application/octet-stream')
const html=read('index.html').toString()
  .replace(/<script [^>]*src="\.\/(assets\/[^"]+.js)"><\/script>/,(_,file)=>
    '<script type="module">window.meridianAssets='+JSON.stringify(table)+';\n'+read(file).toString().replaceAll('</script','<\\/script')+'</script>')
  .replace(/<link rel="stylesheet" [^>]*href="\.\/(assets\/[^"]+.css)">/,(_,file)=>
    '<style>'+read(file).toString().replace(/url\(\.\/([^)]+\.woff2)\)/g,(_,f)=>'url('+data('assets/'+f,'font/woff2')+')')+'</style>')
  .replaceAll(/\.\/(assets\/mark-[\w-]+\.svg)/g,(_,f)=>data(f,'image/svg+xml'))
  .replace('./NOTICE.md',data('NOTICE.md','text/plain'))
const notices=['NOTICE.md',...readdirSync('dist/people').filter(f=>f.startsWith('LICENSE')).map(f=>'people/'+f)]
if(!html.includes('window.meridianAssets=')||html.includes('rel="stylesheet"'))throw Error('Could not inline Vite output')
writeFileSync('dist/Meridian-2050.html',html+'\n<!--\n'+notices.map(f=>read(f).toString()).join('\n')+'\n-->')
