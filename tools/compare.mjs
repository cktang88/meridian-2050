import {readFile,writeFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {join} from 'node:path'

// Write a portable review page with no dependencies on a running server.
// Target quadrants are normalized to the aspect of the original capture.
export async function compare(dir,menu='',title='Camera review'){
  const {backend,width,height,shots}=JSON.parse(await readFile(join(dir,'capture.json'),'utf8'))
  const stats=JSON.parse(await readFile(join(dir,'comparison.json'),'utf8'))
  const target=existsSync(join(dir,'target.png'))?'target.png':'target.jpg'
  const alternate=existsSync(join(dir,'previous.jpg'))
  const choice=alternate?`<label>Compare the engine on the left with <select aria-label="Right side of comparison"><option>Generated target</option><option>Earlier engine render</option></select></label>`:''
  const panels=shots.map(({id,mm,t},i)=>{
    if(!/^[a-z0-9-]+$/i.test(id))throw Error('Invalid camera name')
    const {render:r,target:s}=stats[i]
    const number=n=>Number(n).toFixed(3)
    const data=(title,a,b)=>`<tr><th>${title}</th><td>${number(a)}</td><td>${number(b)}</td></tr>`
    return `<section>
      <h2>${id} <small>${Number(mm)} mm · ${Number(t)} s</small></h2>
      <div class="camera" style="aspect-ratio:${Number(width)}/${Number(height)}">
        <img src="${id}.jpg" alt="Engine capture of ${id}">
        <div class="reference" style="background-position:${i%2*100}% ${Math.floor(i/2)*100}%"></div>
        <i></i><input aria-label="Reveal more of the ${id} render" type="range" min="0" max="100" value="50">
      </div>
      <table><thead><tr><th></th><th>Engine</th><th>Target</th></tr></thead><tbody>
        ${data('Mean luma',r.mean,s.mean)}${data('Deep shadows',r.dark,s.dark)}
        ${data('Bright highlights',r.hot,s.hot)}${data('Local contrast',r.localContrast,s.localContrast)}
      </tbody></table>
    </section>`
  })
  const html=`<!doctype html><html lang="en"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1"><title>Meridian · Camera review</title>
  <style>
  nav{display:flex;gap:1.5em;flex-wrap:wrap;font-size:14px;margin-bottom:18px}a{color:#b2dcdf;text-underline-offset:4px}strong{color:#ffc576}
  body{background:#111516;color:#dedcd8;margin:3vw;font:16px/1.5 system-ui}
  h1,h2{font-weight:510;letter-spacing:-.02em;margin:0}h2{text-transform:capitalize;margin-bottom:9px}
  p,small{color:#aeb8b8}small{font:14px monospace;margin-left:9px;text-transform:none}
  main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(560px,100%),1fr));gap:3vw;margin-top:28px}
  .camera{position:relative;--split:50%;overflow:hidden}
  img,.reference,input{position:absolute;inset:0;width:100%;height:100%;margin:0}
  .reference{background-image:url(${target});background-size:200% 200%;clip-path:inset(0 0 0 var(--split))}
  select{border:1px solid #698180;padding:7px;border-radius:5px;background:#1b2628;color:white;font-size:1rem}
  .previous .reference{background-image:url(previous.jpg)}.previous table{display:none}
  i{position:absolute;left:var(--split);height:100%;border-left:1px solid white;box-shadow:0 0 7px #000}
  input{opacity:0;cursor:ew-resize}.camera:focus-within{outline:2px solid #ffc576}
  table{width:100%;font:14px/1.65 monospace;text-align:right;border-collapse:collapse;margin-top:8px}
  th{font-weight:normal;color:#aeb8b8}th:first-child{text-align:left}td{width:18%}tr{border-bottom:1px solid #283132}
  </style>${menu}<h1>Meridian · ${title} <small>${backend==='WebGPU'?'WebGPU':'WebGL 2'} · ${Number(width)} × ${Number(height)}</small></h1>
  <p>Drag the divider to reveal the engine on the left or the reference on the right. Use Tab and the arrow keys for fine adjustments.</p>${choice}
  <main>${panels.join('')}</main><script>
  const option=document.querySelector('select')
  if(option)option.onchange=()=>document.body.classList.toggle('previous',option.selectedIndex===1)
  for(const s of document.querySelectorAll('input'))s.oninput=()=>s.parentElement.style.setProperty('--split',s.value+'%')</script></html>`
  await writeFile(join(dir,'index.html'),html)
}
