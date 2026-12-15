import * as T from 'three/webgpu'

// Equal three-second intervals. Slow down to look into the kitchen, then
// look up through the projection before following the train to the right.
const marks=[
  [0,1.57,11.28,0,3.13,0],
  [-.34,1.59,10.1,-.52,2.84,.14],
  [-.85,1.55,8.11,-4.61,1.87,3.65],
  [-1.09,1.54,7.39,-5.06,1.84,3.83],
  [-.61,1.59,6.15,-1.64,2.38,-1.91],
  [-.28,1.61,4.58,2.91,3.47,-.76],
  [-.22,1.57,3.37,3.55,4.07,.05],
  [-.58,1.58,1.81,3.55,4.18,-.28],
  [-.6,1.62,1.07,3.61,3.53,-3.17],
  [-.55,1.65,-.47,-.03,3.45,-13.47],
  [-.48,1.68,-1.84,1.04,4.63,-15],
  [-.43,1.72,-2.13,2.5,3.74,-15]
]
export const duration=(marks.length-1)*3
const curve=index=>new T.CatmullRomCurve3(marks.map(m=>new T.Vector3().fromArray(m,index)),false,'catmullrom',.39)
const travel=curve(0),gaze=curve(3)
export function walk(t,position,look,motion,mobile){
  const u=T.MathUtils.clamp(t/duration,0,1)
  travel.getPoint(u,position)
  gaze.getPoint(u,look)
  if(mobile){
    const end=T.MathUtils.smoothstep(u,.77,1)
    const start=1-T.MathUtils.smoothstep(u,0,.185)
    position.z+=1.52*start
    look.x+=1.94*start-2.14*end
  }
  if(!motion)return
  const next=travel.getPoint(Math.min(u+.002,1))
  const prev=travel.getPoint(Math.max(u-.002,0))
  const gait=motion*Math.min(1,next.distanceTo(prev)/.089)
  const phase=t*4.2+.36*Math.sin(t*.87)
  position.x+=.028*gait*Math.sin(phase)
  position.y+=.021*gait*Math.sin(phase*2-.48)
}
