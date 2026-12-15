import * as T from 'three'
import { part, block, pin, slab } from './geometry.js'
import { center } from './layout.js'

// Silkscreen printed directly on the two angled edges of the polycarbonate.
export function markings(group) {
  for(const rear of [true,false]) {
    const canvas=document.createElement('canvas')
    canvas.width=2048
    canvas.height=128
    const ctx=canvas.getContext('2d')
    ctx.font='bold 118px Arial, sans-serif'
    ctx.fillStyle='white'
    ctx.textBaseline='middle'
    ctx.fillText(rear?'"PLASTIC"':'"CLEAR"',14,70)
    if(!rear) {
      ctx.font='bold 44px Arial, sans-serif'
      ctx.fillText('MOJO 68',619,96)
    }
    const map=new T.CanvasTexture(canvas)
    map.anisotropy=8
    const print=part(group,'Silkscreen',new T.PlaneGeometry(rear?1040:668,42),new T.MeshBasicMaterial({
      map, transparent:true, opacity:rear?.74:.88,depthWrite:false,
    }),center+(rear?97:-246),rear?55:39,rear?92.4:611.5)
    print.rotation.order='YXZ'
    print.rotation.y=rear ? Math.PI:0
    print.rotation.x=rear ? -.228:0
    print.renderOrder=5
  }
}

// Only a corner of this support is visible in the supplied detail view.
export function support() {
  const obj=new T.Group()
  const plastic=new T.MeshStandardMaterial({color:0x5d6a61,roughness:.56})
  const dark=new T.MeshStandardMaterial({color:0x040705})
  const edge=new T.MeshStandardMaterial({color:0x34443e,metalness:.37})
  const glass=new T.MeshPhysicalMaterial({color:0x78847c,transparent:true,opacity:.34,clearcoat:1})
  part(obj,'Palm support',slab(911,360,41,12,6),plastic,-377,21,775)
  for(const side of [-1,1]){
    const x=-377+side*474
    block(obj,'Gutter',dark,x,17,780,36,28,350,4)
    block(obj,'Wall',edge,x+side*11,19,780,15,36,350,4)
    block(obj,'Acrylic',glass,x+side*10,24,780,19,34,350,6)
    for(let j=0;j<7;j++)block(obj,'Web',edge,x,18,642+44*j,28,35,4,1.5)
  }
  const recess = new T.ShaderMaterial({
    vertexShader:`varying vec2 p;
      void main(){p=position.xz/8.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      void main(){gl_FragColor=vec4(vec3(.445,.498,.454)+(.092*p.y+.037*p.x)*length(p),1.);}`
  })
  for(let j=0;j<9;j++)for(let i=0;i<11;i++)
    pin(obj,'Dimple',recess,54-i*76-(1-j%2)*38,41.6,620+j*38,8.3,.23)
  return obj
}
