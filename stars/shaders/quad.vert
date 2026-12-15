out vec2 screen;
void main(){
    screen = vec2((gl_VertexID<<1)&2, gl_VertexID&2);
    gl_Position = vec4(screen*2.-1.,0.,1.);
}
