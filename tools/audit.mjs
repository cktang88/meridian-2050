// Inspect generated geometry before rasterization. Count instances, not draw
// calls. The actor assets have a separate GLB test in materials.test.mjs.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:5674,watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined})
try{
  const page=await browser.newPage()
  await page.route('**/inspect',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await page.goto(server.resolvedUrls.local[0]+'inspect')
  const report=await page.evaluate(async()=>{
    const modules=['build','station','market','district','city','patina','windows','growth','mobility']
    const [{group},{station},{market},{district},{skyline,transit},{patina},{neighborhood},{growth},{mobility}]=
      await Promise.all(modules.map(name=>import('/src/'+name+'.js')))
    const scene=group({add(){}})
    skyline(scene);station(scene);market(scene);district(scene);patina(scene)
    growth(scene);neighborhood(scene);transit(scene,[]);mobility(scene)
    const summary={withoutUV:[],instances:0,triangles:0,uv:0,normalAttributes:0,finishes:{},errors:[]}
    const checked=new Set()
    scene.traverse(o=>{
      if(!o.isMesh||o.isSprite)return
      const g=o.geometry,m=o.material,a=g.attributes,count=o.isInstancedMesh?o.count:1
      const key=m.userData.finish||(m.map?'colour map':m.isNodeMaterial?'custom shader':'other')
      summary.finishes[key]=(summary.finishes[key]??0)+count
      summary.instances+=count
      summary.triangles+=(g.index?.count??a.position.count)*count/3
      if(a.uv)summary.uv+=count
      else summary.withoutUV.push({type:g.type,count,vertices:a.position.count,origin:o.position.toArray(),shader:m.type})
      if(a.normal)summary.normalAttributes+=count
      if(m.normalNode&&(!a.uv||!a.normal))summary.errors.push(key+' lacks UVs or normals')
      if(key==='metric box charts'&&a.extent?.count!==count)summary.errors.push('Invalid extent count')
      if(checked.has(g))return
      checked.add(g)
      for(const name of ['uv','normal','position','extent']){
        const attr=a[name]
        if(!attr)continue
        if(!attr.array.every(Number.isFinite))summary.errors.push(key+' invalid '+name)
        if(name!=='extent'&&attr.count!==a.position.count)summary.errors.push(key+' inconsistent '+name)
      }
    })
    return summary
  })
  console.log(JSON.stringify(report,null,2))
  assert.deepEqual(report.errors,[])
  assert.equal(report.uv,report.instances)
  assert.equal(report.normalAttributes,report.instances)
  assert(report.finishes['metric box charts']>0)
}finally{await browser.close();server.httpServer.close()}
