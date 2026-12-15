#include "asteria.hpp"
#include "lenses.hpp"
int main(int argc, char **argv) {
    using namespace press;
    using namespace aster;
    t = 111.3f;
    int width = argc > 1 ? atoi(argv[1]) : 2400;
    if (width < 320 || width > 8192 || width % 16 != 0)
        return 2;
    setup(width);
    // Orbit the same portrait subject while reserving the left half for lettering.
    float theta = .72f;
    V target(-.394 * cos(theta), 1.688, -.394 * sin(theta));
    camera(target + V(-3.5 * sin(theta), -.34, 3.5 * cos(theta)), target, 72, 2.36, 4.59, 3,
           {.738, .24, .206});
    sun = normalize(V(-.47, .88, .45));
    lightX = normalize(cross(Y, sun));
    lightY = cross(sun, lightX);
    guardian(2, 0, 0, .083, .71);
    aperture = .33;
    focus = 3.37;
    render();
    expose();
    printf("P6\n%d %d\n255\n", W, H);
    fwrite(output.data(), 1, output.size(), stdout);
}
