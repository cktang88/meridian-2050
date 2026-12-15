// Right-weighted cover for the player. Render at twice the intended CSS size.
#include "asteria.hpp"
#include "lenses.hpp"
int main(int argc, char **argv) {
    using namespace press;
    using namespace aster;
    t = 111.3f;
    setup(argc > 1 ? atoi(argv[1]) : 2048);
    V target(-.373, 1.724, 0);
    camera(target + V(-.17, -.134, 3.5), target, 76, 2.36, 4.59, 3, {.698, .247, .207});
    sun = normalize(V(-.72, .89, .28));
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
