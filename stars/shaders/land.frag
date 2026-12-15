in vec2 tex;
out vec4 color;
uniform sampler2D rocks;
uniform float opacity;
void main(){
    vec4 c = texture(rocks,tex,-.55);
    color = vec4(c.rgb, c.a*opacity);
}
