// The camera moves through a frustum grid. Slices in the asset are samples
// of a continuous 3D density field in the original camera's coordinates.
in vec2 screen;
out vec4 color;
uniform sampler3D medium;
uniform sampler2D lightMap;
uniform int samples;
// Local H II emission sits at finite distance. In particular, a camera
// crossing the Lagoon sees the surrounding gas, then leaves it behind.
float ionized(vec2 p, float z, vec2 pixel, float depth, float radius) {
    vec2 delta = (p - (pixel-vec2(1365,0))*(z/4096.)) / (radius*depth/4096.);
    vec3 d = vec3(delta,(z-depth)*54.);
    return exp(-dot(d,d));
}
void main() {
    vec2 direction = (film(screen)-eye.xy)/(1.-eye.z);
    vec3 L = vec3(0), T = vec3(1);
    float dz = (1.-eye.z)/float(samples);
    float ds = dz*64.;
    // Midpoint integration at rest, decorrelated offsets on longer steps.
    float jitter = .5 + (hash22(gl_FragCoord.xy).x-.5)*clamp(ds-1., 0., .7);
    for(int i=0; i<samples; ++i) {
        float z = eye.z+(float(i)+jitter)*dz;
        vec2 p = eye.xy + (z-eye.z)*direction;
        vec2 tc = uv(p/z);
        float cover = gate(tc);
        if (cover == 0.) continue;
        vec2 field = textureLod(medium,vec3(tc,z),0.).rg;
        field *= field;
        vec2 turbulent = tc + (field.gr - .035) * .046 * sin(z*31.);
        vec3 source = textureLod(lightMap,turbulent,3.55).rgb;
        // Interstellar extinction is slightly stronger at shorter wavelengths.
        vec3 k = field.g*vec3(.94,1.,1.08);
        vec3 j = source*source*field.r;
        if (z>.13 && z<.34) {
            float glow = ionized(p,z,vec2(1355,1455),.2,24.)
                + .66*ionized(p,z,vec2(1424,1371),.193,11.)
                + .73*ionized(p,z,vec2(1331,711),.212,16.)
                + .72*ionized(p,z,vec2(1445,546),.269,15.);
            j += vec3(.26,.055,.18)*glow*(.61+field.r*4.);
        }
        volumeStep(L, T, k, j, ds*cover);
    }
    color = vec4(sqrt(max(vec3(0),L)), T.g);
}
