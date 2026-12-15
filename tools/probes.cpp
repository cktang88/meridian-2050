// CPU light transport for the stationary architecture. Dimensions are metres.
// Each cell integrates a spherical distribution of incident radiance and
// near-field visibility. A cosine-weighted secondary ray gathers diffuse bounce.
#include <algorithm>
#include <cmath>
#include <vector>
#include <fstream>
#include <cstdio>
#include <cstdint>
using namespace std;
struct V {
  float x,y,z;
  float operator[](int a)const{return a==0?x:a==1?y:z;}
  V operator+(V v)const{return {x+v.x,y+v.y,z+v.z};}
  V operator-(V v)const{return {x-v.x,y-v.y,z-v.z};}
  V operator*(float s)const{return {x*s,y*s,z*s};}
  V operator*(V v)const{return {x*v.x,y*v.y,z*v.z};}
  float dot(V v)const{return x*v.x+y*v.y+z*v.z;}
  V unit()const{return *this*(1.f/sqrtf(max(1e-12f,dot(*this))));}
};
V lo(V a,V b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
V hi(V a,V b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
V abs3(V a){return {fabsf(a.x),fabsf(a.y),fabsf(a.z)};}
struct Box{V p,u[3],paint,extent,emission,albedo;float w[3];};
struct Node{V a,b;int first,count,left,right;};
vector<Box> boxes;
vector<Node> nodes;
int split(int start,int count){
  int index=nodes.size();nodes.emplace_back();
  Node n{}; n.a={1e5f,1e5f,1e5f};n.b=n.a*(-1);
  for(int i=start;i<start+count;i++){
    const auto& b=boxes[i];n.a=lo(n.a,b.p-b.extent);n.b=hi(n.b,b.p+b.extent);
  }
  if(count>4){
    V s=n.b-n.a;int axis=s.x>s.y?0:1;if(s.z>s[axis])axis=2;
    auto it=boxes.begin()+start;
    nth_element(it,it+count/2,it+count,[axis](auto& a,auto& b){return a.p[axis]<b.p[axis];});
    n.left=split(start,count/2);n.right=split(start+count/2,count-count/2);
  }else {n.first=start;n.count=count;}
  nodes[index]=n;return index;
}
struct Hit{int id=-1;float t=50;V normal;};
Hit cast(V p,V d){
  Hit h;
  const V inv={1.f/d.x,1.f/d.y,1.f/d.z};
  int stack[64]={0},depth=1;
  while(depth){
    const Node& n=nodes[stack[--depth]];
    const V a=(n.a-p)*inv,b=(n.b-p)*inv,m=lo(a,b),M=hi(a,b);
    if(max(max(m.x,m.y),max(m.z,0.f))>min(min(M.x,M.y),min(M.z,h.t)))continue;
    if(!n.count){stack[depth++]=n.right;stack[depth++]=n.left;continue;}
    for(int i=n.first;i<n.first+n.count;i++){
      const Box& box=boxes[i];V q=box.p-p;
      float t=-1e4f,far=h.t,sgn=0;int axis=-1;
      for(int j=0;j<3;j++){
        float v=1.f/d.dot(box.u[j]),mid=q.dot(box.u[j])*v,delta=box.w[j]*fabsf(v);
        if(mid-delta>t){t=mid-delta;axis=j;sgn=v>0?-1:1;}
        far=min(far,mid+delta);
        if(t>far)break;
      }
      if(t<=far&&t>.0005f){h.t=t;h.id=i;h.normal=box.u[axis]*sgn;}
    }
  }
  return h;
}
float rng(uint32_t& seed){
  seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;
  return (seed+.5f)*2.3283064e-10f;
}
V sphere(float y,float phase){
  float r=sqrtf(max(0.f,1-y*y));return {r*cosf(phase),y,r*sinf(phase)};
}
V radiance(Hit h,V d){
  if(h.id<0)return V{.043,.098,.172}*(.54f+max(0.f,d.y)*.66f);
  return boxes[h.id].emission;
}
int main(int argc,char** argv){
  if(argc!=3)return 1;
  ifstream file(argv[1],ios::binary);
  float input[15];
  while(file.read((char*)input,sizeof input)){
    auto v=[&](int n){return V{input[n],input[n+1],input[n+2]};};
    Box b{};b.p=v(0);b.paint=v(12);
    for(int j=0;j<3;j++){
      V u=v(3+j*3);b.u[j]=u.unit();b.w[j]=sqrtf(u.dot(u))*.5f;b.extent=b.extent+abs3(u)*.5f;
    }
    const float peak=max({b.paint.x,b.paint.y,b.paint.z});
    b.emission=b.paint*(peak>.84f?2.8f:peak>.48f?.53f:.043f);
    b.albedo=lo(b.paint*1.8f+V{.075,.075,.075},{.76,.76,.76});
    boxes.push_back(b);
  }
  if(boxes.empty())return 2;
  split(0,boxes.size());
  constexpr int W=72,H=32,D=96,N=192;
  vector<unsigned char> out(W*H*D*4);
  #pragma omp parallel for schedule(dynamic,32)
  for(int k=0;k<W*H*D;k++){
    uint32_t seed=uint32_t(k+123)*2654435761u;
    V p={(k%W+.5f)/3-12,(k/W%H+.5f)/3,(k/(W*H)+.5f)/3-20};
    V flux{};float visibility=0,phase=rng(seed)*6.283185f;
    for(int i=0;i<N;i++){
      V d=sphere((i+.5f)*2/N-1,i*2.39996323f+phase);
      auto h=cast(p,d);
      visibility+=min(1.f,h.t*1.21f);
      V sample=radiance(h,d);
      if(h.id>=0){
        V q=p+d*h.t+h.normal*.003f;
        V dir=(h.normal+sphere(2*rng(seed)-1,rng(seed)*6.283185f)).unit();
        auto other=cast(q,dir);
        sample=sample+boxes[h.id].albedo*radiance(other,dir);
      }
      flux=flux+sample;
    }
    for(int ch=0;ch<3;ch++)out[4*k+ch]=min(255.f,roundf(150*sqrtf(flux[ch]/N)));
    out[4*k+3]=roundf(255*visibility/N);
  }
  ofstream(argv[2],ios::binary).write((char*)out.data(),out.size());
  printf("%zu occluders, %d probes, %d primary rays\n",boxes.size(),W*H*D,W*H*D*N);
}
