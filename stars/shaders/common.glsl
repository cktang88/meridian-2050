precision highp float;
precision highp sampler3D;
uniform vec2 center, span, resolution;
uniform vec3 eye;
uniform float time;
const float halfWidth = 1365.0/4096.0;
const vec2 plate = vec2(2730.,3200.)/4096.;
// The image plane is at z=1. Coordinates increase down and to the right.
vec2 film(vec2 xy) { return center + span * (xy - .5) * vec2(1,-1); }
vec2 uv(vec2 q) { return vec2(q.x/plate.x+.5, q.y/plate.y); }
float gate(vec2 q) {
    vec2 edge = min(q,1.-q);
    return smoothstep(.0,.057,edge.x)*smoothstep(.0,.054,edge.y);
}
