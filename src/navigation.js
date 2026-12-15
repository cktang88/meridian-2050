// Walkable ground in metres. Circle vs rectangle projection lets the body
// slide along walls while the gaze can turn through a full revolution.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const walls=[
  [-8,-12.6,-5.08,2.41],[-8,2.33,-4.44,6.52],[-8,6.49,-4.42,7.61],
  [-4.46,.59,-3.1,1.33],[-4.84,-1.39,-4.45,-.85],
  [-4.49,6.29,-3.61,7.97],[3.84,5.46,5.92,7.66],
  [2.86,-12.75,4.77,-11.67],[6.25,1.21,7,2.35],
  [-8,12.86,-4.67,18],[4.12,12.51,8,18],[-5.09,8.16,-4.07,9.31],[6.32,-8.83,7.33,-7.68]
]
const posts=[[3.55,0,2.37],[-5.7,-6,.12],[5.7,-6,.12],[6.63,-12,.12],[5.84,-15.6,1.2]]
export function resolve(p,people=[]){
  for(let n=0;n<3;n++){
    p.x=clamp(p.x,-5.97,6.57)
    p.z=clamp(p.z,-16.89,14.85)
    for(const [a,b,c,d] of walls){
      const x=p.x-clamp(p.x,a,c),z=p.z-clamp(p.z,b,d),l=Math.hypot(x,z)
      if(l>0&&l<.28){p.x+=x*(.28/l-1);p.z+=z*(.28/l-1)}
      if(!l){
        const nearest=Math.min(p.x-a,c-p.x,p.z-b,d-p.z)
        if(nearest===p.x-a)p.x=a-.28
        else if(nearest===c-p.x)p.x=c+.28
        else if(nearest===p.z-b)p.z=b-.28
        else p.z=d+.28
      }
    }
    for(const [x,z,r] of posts)repel(p,x,z,r+.28)
    for(const q of people)repel(p,q.x,q.z,.49)
  }
}
function repel(p,x,z,r){
  const dx=p.x-x,dz=p.z-z,dist=Math.hypot(dx,dz)
  if(dist>=r)return
  if(dist<1e-6){p.x+=r;return}
  p.x+=dx*(r/dist-1);p.z+=dz*(r/dist-1)
}
export function advance(p,keys,yaw,dt,people){
  const forward=Number(keys.has('w'))-Number(keys.has('s'))
  const right=Number(keys.has('d'))-Number(keys.has('a'))
  const magnitude=Math.hypot(right,forward)
  if(!magnitude)return 0
  const distance=Math.min(dt,.25)*(keys.has('shift')?3.55:1.79)
  const n=Math.max(1,Math.ceil(distance/.09))
  const step=distance/n/magnitude,x0=p.x,z0=p.z
  for(let i=0;i<n;i++){
    p.x+=step*(right*Math.cos(yaw)-forward*Math.sin(yaw))
    p.z-=step*(right*Math.sin(yaw)+forward*Math.cos(yaw))
    resolve(p,people)
  }
  return Math.hypot(p.x-x0,p.z-z0)
}
