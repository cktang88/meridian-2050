// Walkable ground in metres. Circle vs rectangle projection lets the body
// slide along walls while the gaze can turn through a full revolution.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const walls=[
  [-8,-12.6,-5.08,2.41],[-8,2.33,-4.44,6.52],[-6.18,6.49,-4.42,7.61],
  [-4.46,.59,-3.1,1.33],[-4.84,-1.39,-4.45,-.85],
  [-4.49,6.29,-3.61,7.97],[3.84,5.46,5.92,7.66],
  [2.86,-12.75,4.77,-11.67],[6.25,1.21,7,2.35],
  [-5.73,12.92,-4.74,14.02],[4.22,13.14,6.63,14.78],[5.31,14.84,6.23,15.92],[-5.09,8.16,-4.07,9.31],[6.32,-8.83,7.33,-7.68],
  [-18,7.51,-7.03,18],[8.65,7.5,18,18],[7.56,-12.4,18,7.5],
  [-18,-12.6,-6.3,6.52],[-18,-18,-9.35,-12.6],[9.4,-18,18,-12.4]
]
const posts=[[3.55,0,2.37],[-5.7,-6,.12],[5.7,-6,.12],[6.63,-12,.12],[5.84,-15.6,1.2],[-6.8,-18.66,1.2],[-3.85,5.97,.19]]
for(const s of [-1,1]){
  for(let k=0;k<4;k++)posts.push([s*(3.26+k*.73),15.28,.1])
  for(let i=0;i<10;i++)posts.push([s*(i%2?7.68:9.66),6-i*2.68,.15])
}
for(let i=0;i<4;i++)for(const s of [-1,1])posts.push([7.4+s*.334,3.85-i*4.58+s*2.063,.079])
// The projection is a physical plinth. There is space to pass behind it.
// The outer limits follow the traffic curb and the bus entrance.
const bounds=[-9.04,9.1,-17.71,17.47]
export function resolve(p,people=[]){
  for(let n=0;n<3;n++){
    p.x=clamp(p.x,bounds[0],bounds[1])
    p.z=clamp(p.z,bounds[2],bounds[3])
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
export function advance(p,keys,yaw,dt,people,stick={x:0,y:0}){
  const forward=Number(keys.has('w'))-Number(keys.has('s'))-stick.y
  const right=Number(keys.has('d'))-Number(keys.has('a'))+stick.x
  const magnitude=Math.hypot(right,forward)
  if(!magnitude)return 0
  const distance=Math.min(dt,.25)*Math.min(1,magnitude)*(keys.has('shift')?3.55:1.79)
  const n=Math.max(1,Math.ceil(distance/.09))
  const step=distance/n/magnitude,x0=p.x,z0=p.z
  for(let i=0;i<n;i++){
    p.x+=step*(right*Math.cos(yaw)-forward*Math.sin(yaw))
    p.z-=step*(right*Math.sin(yaw)+forward*Math.cos(yaw))
    resolve(p,people)
  }
  return Math.hypot(p.x-x0,p.z-z0)
}

// Floor taps can reach the far side of obstacles. The grid is built only
// on demand, then the path is simplified by testing clear straight lines.
export function routeTo(from,goal,people=[]){
  const step=.225,w=Math.ceil((bounds[1]-bounds[0])/step),h=Math.ceil((bounds[3]-bounds[2])/step)
  const id=p=>clamp(Math.round((p.x-bounds[0])/step),0,w-1)+w*clamp(Math.round((p.z-bounds[2])/step),0,h-1)
  const xy=i=>({x:bounds[0]+(i%w)*step,z:bounds[2]+Math.floor(i/w)*step})
  const free=(x,z)=>{
    if(x<bounds[0]||x>bounds[1]||z<bounds[2]||z>bounds[3])return false
    for(const [a,b,c,d] of walls)if((x-clamp(x,a,c))**2+(z-clamp(z,b,d))**2<.29**2)return false
    for(const [a,b,r] of posts)if((x-a)**2+(z-b)**2<(r+.29)**2)return false
    return !people.some(p=>(p.x-x)**2+(p.z-z)**2<.50**2)
  }
  const clear=(a,b)=>{
    const dx=b.x-a.x,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dz)/.08)
    for(let i=1;i<=n;i++)if(!free(a.x+dx*i/n,a.z+dz*i/n))return false
    return true
  }
  if(clear(from,goal))return [goal]
  const start=id(from),seen=new Int32Array(w*h).fill(-1),q=[start]
  seen[start]=start
  let best=start,dist=Infinity
  for(let k=0;k<q.length;k++){
    const i=q[k],p=xy(i),d=(p.x-goal.x)**2+(p.z-goal.z)**2
    if(d<dist){best=i;dist=d}
    if(dist<step*step*.51)break
    for(const j of [i-1,i+1,i-w,i+w]){
      if(seen[j]!==-1||Math.abs(i%w-j%w)>1)continue
      const v=xy(j)
      if(!free(v.x,v.z)){seen[j]=-2;continue}
      seen[j]=i;q.push(j)
    }
  }
  const path=[]
  for(let k=best;k!==start;k=seen[k])path.push(xy(k))
  const route=[]
  let p=from
  while(path.length){
    let i=0
    while(i<path.length-1&&!clear(p,path[i]))i++
    p=path[i];route.push(p);path.length=i
  }
  return route
}
export function follow(p,route,dt,people){
  if(!route.length)return 0
  const next=route[0],dx=next.x-p.x,dz=next.z-p.z,dist=Math.hypot(dx,dz)
  if(dist<.048){route.shift();return 0}
  const speed=Math.min(dt*2.13,.5,dist)
  const startX=p.x,startZ=p.z,n=Math.ceil(speed/.075)
  for(let i=0;i<n;i++){
    p.x+=dx*speed/(n*dist);p.z+=dz*speed/(n*dist)
    resolve(p,people)
  }
  const d=Math.hypot(p.x-startX,p.z-startZ)
  if(d<1e-5&&dt>0)route.length=0
  return d
}
