// Bake a world-space light volume from the same transforms the renderer uses.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {gzipSync} from 'node:zlib'
const dir='node_modules/.lighting'
mkdirSync(dir,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5654,strictPort:true}})
await server.listen()
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined})
try{
  const page=await browser.newPage()
  await page.route('**/capture',route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await page.goto('http://127.0.0.1:5654/capture')
  const geometry=await page.evaluate(async()=>{
    const [{group},{station},{market},{district},{skyline,transit},{patina},{neighborhood},{growth}]=await Promise.all(
      ['build','station','market','district','city','patina','windows','growth'].map(n=>import('/src/'+n+'.js')))
    const scene=group({add(){}})
    skyline(scene);station(scene);district(scene);market(scene);patina(scene);growth(scene)
    neighborhood(scene);transit(scene,[])
    scene.updateMatrixWorld(true)
    const data=[]
    function record(matrix,color){
      const v=matrix.elements
      if(Math.abs(v[12])>29||v[14]<-39||v[14]>23||v[13]>15)return
      if(v[13]>4&&Math.max(Math.hypot(...v.slice(0,3)),Math.abs(v[5]),Math.hypot(...v.slice(8,11)))<.8)return
      data.push(...v.slice(12,15),...v.slice(0,3),...v.slice(4,7),...v.slice(8,11),...color)
    }
    function visit(o){
      if(o.userData.mobile)return
      if(o.isInstancedMesh){
        const m=o.matrix.clone()
        for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,m);m.premultiply(o.matrixWorld)
          record(m,o.instanceColor.array.subarray(i*3,i*3+3))
        }
      }else if(o.geometry?.type==='PlaneGeometry'&&!o.material.transparent){
        const {width:w,height:h}=o.geometry.parameters
        const m=o.matrixWorld.clone()
        for(let k=0;k<3;k++){
          m.elements[k]*=w;m.elements[4+k]*=h;m.elements[8+k]*=.04
        }
        const color=[1.8,.14,.026]
        if(o.material.map){
          const c=document.createElement('canvas');c.width=c.height=1
          const g=c.getContext('2d');g.drawImage(o.material.map.image,0,0,1,1)
          const pixel=g.getImageData(0,0,1,1).data
          o.material.color.toArray().forEach((f,i)=>color[i]=f*(pixel[i]/255)**2.2)
        }
        record(m,color)
      }
      o.children.forEach(visit)
    }
    visit(scene)
    data.push(0,-.15,0,80,0,0,0,.3,0,0,0,100,.068,.078,.092)
    return data
  })
  writeFileSync(dir+'/boxes',Buffer.from(new Float32Array(geometry).buffer))
  console.log(geometry.length/15,'oriented boxes')
}finally{
  await browser.close()
  await server.close()
}
execFileSync('g++',['-O3','-ffast-math','-fopenmp','-std=c++17','tools/probes.cpp','-o',dir+'/trace'])
execFileSync(dir+'/trace',[dir+'/boxes',dir+'/grid'],{stdio:'inherit'})
writeFileSync('public/light.bin',gzipSync(readFileSync(dir+'/grid'),{level:9}))
