import * as T from 'three'
import { center } from './layout.js'

// Three overlapping penumbras for the feet, base pan and top shell. A
// transparent plane retains the seamless sweep when orbiting the product.
export function studioShadow() {
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;
      void main(){
        p=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 p;
      float distanceToBase(vec2 point) {
        vec2 q=abs(point)-vec2(621.,184.);
        return min(max(q.x,q.y),0.)+length(max(q,0.))-68.;
      }
      void main() {
        float d=distanceToBase(p);
        float soft=1.-smoothstep(-119.,154.,distanceToBase(p-vec2(28.,-42.)));
        float mid=1.-smoothstep(-40.,72.,distanceToBase(p-vec2(18.,-27.)));
        float close=1.-smoothstep(-15.,33.,d);
        gl_FragColor=vec4(.074,.094,.083,soft*.172+mid*.285+close*.42);
      }`,
  })
  const shadow=new T.Mesh(new T.PlaneGeometry(1980,1110),material)
  shadow.rotation.x=-Math.PI/2
  shadow.position.set(center,-.1,350)
  shadow.renderOrder=-1
  return shadow
}
