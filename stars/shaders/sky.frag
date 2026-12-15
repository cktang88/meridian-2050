in vec2 screen;
out vec4 color;
uniform sampler2D lightMap, atmosphere, scatter;
uniform float deep;
vec3 filaments(vec2 direction, float z) {
    vec2 t = uv((eye.xy+(z-eye.z)*direction)/z);
    vec3 high = textureLod(lightMap,t,1.15).rgb;
    vec3 local = textureLod(lightMap,t,4.55).rgb;
    vec3 band = clamp(high-local,vec3(-.18),vec3(.14));
    // Keep the pink emission in the volume, not in the foreground dust.
    float hydrogen = smoothstep(.10,.24,min(local.r,local.b)-local.g);
    return band*gate(t)*(1.-hydrogen);
}
void main(){
    vec2 q = film(screen);
    vec2 t = uv(q);
    vec3 air = texture(atmosphere, (q+vec2(1.55,.56))/vec2(3.1,1.56)).rgb;
    vec3 light = texture(lightMap,t).rgb;
    // Frequency separation preserves detail finer than the 3D grid. Sample
    // dust at the two arms the ray crosses and distant unresolved stars at z=1.
    if(deep>0.){
        vec4 gas = texture(scatter,screen);
        vec3 background = textureLod(lightMap,t,2.25).rgb;
        vec2 ray = (q-eye.xy)/(1.-eye.z);
        vec3 mid = filaments(ray,.68);
        vec3 far = filaments(ray,.89);
        vec3 detail = mix(mid,far,.51+.31*gas.a);
        vec3 residual = (light-background)*.58 + detail*.93;
        vec3 resolved = gas.rgb*.95 + max(residual,-gas.rgb*.25);
        float edge = gate(t);
        light = mix(light,resolved,deep*smoothstep(.25,1.,edge));
        // Outside the atmosphere the amber wash disappears.
        float haze = smoothstep(.48,.78,q.y)*deep;
        light *= 1.-.92*haze;
        air *= 1.-.94*haze;
    }
    vec2 random = hash22(gl_FragCoord.xy);
    air += (random.x+random.y-1.)*.017;
    vec3 c = mix(air,light,gate(t));
    color = vec4(c + ditherTPDF(gl_FragCoord.xy, 1),1.);
}
