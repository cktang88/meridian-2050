layout(location=0) in vec2 coord;
uniform vec4 bounds;
uniform vec3 groundEye;
uniform bool foreground;
out vec2 tex;
void main(){
    tex = coord;
    vec2 p = mix(bounds.xy,bounds.zw,coord);
    float rim = .764-.047*smoothstep(.08,.35,abs(p.x));
    float valley = smoothstep(-.005,.27,p.y-rim);
    float depth = mix(45.,4.,smoothstep(.06,.45,abs(p.x)));
    float inverseD = mix(1./depth,.69,valley);
    if(foreground) {
        float separation = 1.-smoothstep(.286,halfWidth,abs(p.x));
        float slab = smoothstep(.74,.99,p.y+.16*p.x);
        inverseD += separation*(.2+.57*slab);
    }
    // Pin the common edges where meshes join; the nearer slab and its
    // pines have a much larger disparity than Half Dome.
    vec3 pos = vec3(p,1.)/inverseD;
    vec3 view = pos-groundEye;
    vec2 clip = 2.*(view.xy-center*view.z)/span*vec2(1,-1);
    gl_Position = vec4(clip,0.,view.z);
}
