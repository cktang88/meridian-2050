import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { center } from './layout.js'
import { createCaps } from './caps.js'
import { support } from './trim.js'
import { studioShadow } from './studio.js'
import { shell } from './shell.js'
import { createDesk } from './desk.js'
import { bindControls } from './controls.js'

const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})
const canvas=renderer.domElement
canvas.setAttribute('aria-label','Interactive 3D model of a 68-key mechanical keyboard')
document.body.prepend(canvas)
const scene = new T.Scene()
const pm = new T.PMREMGenerator(renderer)
const room = new RoomEnvironment()
scene.environment=pm.fromScene(room,.02,.1,100,{size:64}).texture
room.dispose()
pm.dispose()
scene.environmentIntensity=.56
const light=new T.DirectionalLight(0xfffcef,1.45)
light.position.set(-.35,1,-1.8)
scene.add(light, new T.HemisphereLight(0xf6fffd,0xbbc0b0,.86))
const keyboard=new T.Group()
keyboard.name='MOJO68'
const wrist=support()
const shadow=studioShadow()
scene.add(keyboard,wrist,shadow)
const desk = {value:0}
const caps=await createCaps(keyboard,desk)
shell(keyboard,desk)

const plan=new T.OrthographicCamera(-1,1,1,-1,.1,16000)
const lens=new T.PerspectiveCamera(32,1,1,16000)
const pivot=new T.Vector3()
const pose={yaw:0,tilt:0,zoom:1}
let camera, office, loading, mode
const params=new URLSearchParams(location.search)
const nav=document.querySelector('nav')
if(params.has('clean')) nav.hidden=true

function render() {
  const aspect=innerWidth/innerHeight
  const {yaw,tilt,zoom}=pose
  const distance=(mode==='desk'?2360:3650)/zoom
  let span
  if(camera===plan) {
    span=Math.max(707,436/aspect)/zoom
    plan.top=span/2
    plan.bottom=-plan.top
    plan.right=span*aspect/2
    plan.left=-plan.right
  } else {
    // On a phone, frame the keyboard more tightly and let the desk extend
    // beyond the sides of the screen.
    const deskWidth=1740+600*T.MathUtils.smoothstep(aspect,.55,1.46)
    span=mode==='desk'?Math.max(1000,deskWidth/aspect):Math.max(885,1680/aspect)
    lens.aspect=aspect
    lens.fov=T.MathUtils.radToDeg(2*Math.atan(span/(2*(distance*zoom))))
  }
  camera.updateProjectionMatrix()
  camera.position.set(
    Math.sin(tilt)*Math.sin(yaw),Math.cos(tilt),Math.sin(tilt)*Math.cos(yaw)
  ).multiplyScalar(distance).add(pivot)
  camera.up.set(-Math.sin(yaw),0,-Math.cos(yaw))
  camera.lookAt(pivot)
  wrist.visible=mode==='detail' && Math.abs(tilt)<.13 && zoom>=.95
  shadow.visible=mode==='full'
  renderer.render(scene,camera)
}

async function preset(view) {
  mode=view
  for(const button of nav.querySelectorAll('button')) {
    button.setAttribute('aria-pressed',String(view===button.value))
  }
  const desktop=view==='desk'
  if(desktop && !office) {
    loading ??= createDesk()
    const backdrop=await loading
    if(mode!==view)return
    if(!office) scene.add(office=backdrop)
  }
  if(office)office.visible=desktop
  desk.value=+desktop
  scene.environmentIntensity=desktop?.37:.56
  light.intensity=desktop?1.97:1.45
  light.position.set(desktop?-1.25:-.35,1,desktop?-.84:-1.8)
  const detail=mode==='detail'
  camera=detail?plan:lens
  pivot.set(detail?Math.max(center,436-Math.max(436,707*innerWidth/innerHeight)/2):center,82,detail?353.5:350)
  pose.tilt=detail?0:desktop?.73:.385
  pose.yaw=detail?0:desktop?.035:-.135
  pose.zoom=1
  document.body.dataset.view=mode
  render()
}
function resize() {
  renderer.setPixelRatio(Math.min(Math.max(1.5,devicePixelRatio),2.25,Math.sqrt(6200000/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight)
  if(mode) preset(mode)
}
resize()
const startView=params.get('view')
await preset(['detail','desk','full'].includes(startView)?startView:innerWidth<innerHeight?'detail':'full')
window.addEventListener('resize',resize)
for(const button of nav.querySelectorAll('button'))button.onclick=()=>preset(button.value)
bindControls({canvas,nav,pivot,pose,render,caps,camera:()=>camera,mode:()=>mode})
window.ready=true
