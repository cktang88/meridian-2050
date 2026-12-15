layout(location=0) in vec3 position;
layout(location=1) in vec4 profile;
uniform sampler3D medium;
uniform float deep;
uniform bool economy;
out vec3 peak;
out float support, sigma, brilliant;
void main(){
    vec3 v = position-eye;
    float z = max(.0001,v.z);
    vec2 proj = eye.xy + v.xy*((1.-eye.z)/z);
    vec2 clip = 2.*(proj-center)/span*vec2(1,-1);
    if(v.z<=0. || any(greaterThan(abs(clip),vec2(1.1)))) {
        gl_Position = vec4(2,2,2,1);
        gl_PointSize = 1.;
        return;
    }
    float proximity = position.z/z;
    float scale = resolution.y/(4096.*span.y);
    float magnify = proximity*(1.-eye.z);
    // Fit the original elliptical PSF. Convolve the detector with a pixel
    // footprint, keeping subpixel stars stable as the camera moves.
    float nativeWidth = profile.a * min(scale, 1.45) * min(magnify,3.25);
    sigma = sqrt(.174 + nativeWidth*nativeWidth);
    float power = nativeWidth*nativeWidth/(sigma*sigma);
    float flux = max(profile.r,max(profile.g,profile.b))*profile.a*profile.a;
    brilliant = smoothstep(.88,2.1,flux);
    peak = profile.rgb*power*mix(1.,pow(max(1.,1./scale),.38),.66);
    if(!economy && deep>0. && position.z < 1.6) {
        // Dust in front of this particular star, never the dust behind it.
        // The catalog already includes attenuation from the reference eye.
        float tau = 0.;
        float end = min(1.,position.z);
        float stepZ = (end-eye.z)/6.;
        for(int i=0; i<6; i++){
            float depth = eye.z+(float(i)+.5)*stepZ;
            vec2 p = (eye.xy+v.xy*((depth-eye.z)/z))/depth;
            vec2 t = uv(p);
            float k = textureLod(medium,vec3(t,depth),0.).g;
            tau += k*k*gate(t);
        }
        vec2 t0 = uv(position.xy/position.z);
        float T0 = textureLod(medium,vec3(t0,end),0.).b;
        float transmission = exp(-tau*stepZ*64.) / max(.24, mix(1.,T0,gate(t0)));
        peak *= mix(1.,clamp(transmission,.25,2.3),deep);
    }
    float id = float(gl_VertexID%4079);
    peak *= (1.+.038*sin(time*(1.7+fract(id*.31)*2.9)+id*12.7)*(1.-deep));
    peak *= smoothstep(.0,.065,z/position.z);
    brilliant = max(brilliant,smoothstep(2.,6.,proximity));
    support = ceil(clamp((7.+brilliant*23.)*sigma,3.,86.));
    gl_PointSize = support;
    gl_Position = vec4(clip,0.,1.);
}
