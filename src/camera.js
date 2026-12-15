import {Fn,If,Loop,cos,sin,float,vec2,vec3,mix,uniform,perspectiveDepthToViewZ,screenSize,smoothstep} from 'three/tsl'

// Full-frame gate, focal length in mm. The depth pass measures metres.
export const stops=[4.5,3.5,2.8,2]
export const focalLengths=[24,28,35,50,80,100]
export const aperture=uniform(4.5),focal=uniform(18.4),focus=uniform(0)
export const toFov=mm=>2*Math.atan(11.95/mm)*180/Math.PI
export const toMillimetres=fov=>11.95/Math.tan(fov*Math.PI/360)

export function photograph(view,camera,uv,fringe){
  const z=view.getTextureNode('depth'),colour=view.getTextureNode('output')
  const distance=p=>perspectiveDepthToViewZ(z.sample(p).r,float(camera.near),float(camera.far)).negate()
  // Meter a small central patch in dioptres. A manual shot can designate
  // the focus plane explicitly. Keep the walking lens stopped down.
  const dioptre=p=>distance(p).max(.39).reciprocal()
  const measured=dioptre(vec2(.5)).mul(4).add(dioptre(vec2(.482,.5)),dioptre(vec2(.518,.5)),
    dioptre(vec2(.5,.476)),dioptre(vec2(.5,.524))).mul(.125)
  const subject=mix(measured.max(.004).reciprocal(),focus,focus.greaterThan(0).toFloat())
  const f=focal.div(1000)
  // Radius = f² |1 - subject/z| / (2 N (subject - f) sensorHeight).
  const factor=f.mul(f).div(aperture.mul(.0478,subject.sub(f).max(.2)))
  const depth=distance(uv),radius=factor.mul(subject.div(depth).oneMinus().abs()).min(.019)
  const aspect=vec2(screenSize.y.div(screenSize.x),1)
  const registered=vec3(colour.sample(uv.add(fringe)).r,colour.sample(uv).g,colour.sample(uv.sub(fringe)).b)
  return Fn(()=>{
    const result=registered.toVar()
    If(radius.mul(screenSize.y).greaterThan(.55),()=>{
      const sum=registered.mul(.65).toVar(),count=float(.65).toVar()
      // Golden-angle samples on a circular pupil. Far surfaces reject
      // nearer samples so a face in focus stays sharp against bright signs.
      Loop(16,({i})=>{
        const phase=float(i).mul(2.399963)
        const off=vec2(cos(phase),sin(phase)).mul(float(i).add(.5).div(16).sqrt(),aspect,radius)
        const p=uv.add(off)
        const other=distance(p),sample=colour.sample(p).level(0).rgb
        const weight=smoothstep(.64,.97,other.div(depth)).mul(.96).add(.04)
        sum.addAssign(sample.mul(weight))
        count.addAssign(weight)
      })
      result.assign(mix(registered,sum.div(count),smoothstep(.55,1.45,radius.mul(screenSize.y))))
    })
    return result
  })()
}
