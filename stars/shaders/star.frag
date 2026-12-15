in float support, sigma, brilliant;
in vec3 peak;
out vec4 color;
void main(){
    vec2 r = (gl_PointCoord-.5)*support/sigma;
    vec2 d = r*vec2(.90,1.11);
    float r2 = dot(d,d);
    float core = exp(-.5*r2);
    // Moffat-like outer skirt and very faint crossed diffraction rays.
    float halo = .062/pow(1.+r2*.14,1.25);
    float streak = exp(-min(abs(r.x+r.y*.24),abs(r.y-r.x*.24))*2.-.25*length(r));
    color = vec4(peak*(core + brilliant*(halo+.095*streak)),1.);
}
