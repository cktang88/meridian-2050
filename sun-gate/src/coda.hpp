#pragma once
namespace coda {
using namespace press;
using namespace aster;
void passage(float u) {
    // The journey to the gate can finally be completed. This time there
    // is no traffic between them and no need for the running child to stop.
    float v = 1.f - u / 3, distance = 5.8f * (1 - v * v);
    V girl(11.7f + distance, .01, -.41f), mother(19.9, .01, .34);
    float a = ramp(u / 3);
    camera(girl + V(-3.23 - .88 * a, 1.06f + .26f * a, .86 + 1.55 * a), V(18.3, 1.86 - .44 * a, .14),
           24 + 12 * a, 16, 9.46, 34, {.39, .17, .151});
    float open = ramp((5.f + u) / 7.5f);
    roll(.009f * sin(11 * t) * (1 - a));
    quiet::key({-.94, .57, .16});
    extras::childEmotion = {.22, 0, 0, 0, .75, 0, .24};
    extras::motherEmotion = {0, .52, 0, .32, 0, .21, -.24};
    battle::childOnRoad(girl.x, girl.z, PI, distance, 2 * (1 - ramp((u - 2.15f) / .81f)), .34, .14f);
    extras::mother(mother, 0, 0, 0, .66f, -.06f, 0);
    civ::city(-1);
    civ::doors(open);
    port::floor();
    threshold::illuminatedAir(5 + u, open);
    civ::lod = 1;
    civ::heights();
    threshold::fugitives(2 + u);
}
void breakfast(float u) {
    V girl(-5.52, .01, -3.27), mother(-4.66, .01, -3.06), father(-6.43, .01, -3.15);
    float give = ramp((u - .04f) / 2.9f);
    V fruit = girl + V(-.21f - .195f * give, .978f + .21f * give, .043f + .068f * give);
    extras::childEmotion = {.81, 0, 0, 0, .18, .14, .53, quiet::lid(u, 2.83)};
    extras::motherEmotion = {.52, 0, 0, 0, .44, .25, -.44, quiet::lid(u, 5.6)};
    extras::kid(girl, 0, 0, 0, give, true, .076f, 0);
    extras::mother(mother, 0, 0, 0, .19, .14f + .11f * sin(u), 0);
    // Return to the exact side of the counter where she received her breakfast.
    home::Stage scene(3.83f + .51f * give);
    scene.vale = father;
    scene.show = 0;
    scene.look = .20f;
    // Give the father empty hands. The tally is back on the book.
    scene.u = 10.62f;
    home::father(scene);
    if (u < 2.89f) {
        V p = fruit + V(.034, 0, 0);
        camera(p + V(.23 - .42 * give, .18, 1.16 + .34 * give), p, 67, 2, 1.5, 4);
        aperture = .9;
        focus = length(eye - p) - .047f;
    } else {
        float f = ramp((u - 2.9f) / 4.1f);
        V p(-5.49f - .19f * f, 1.17f - .082f * f, -3.17);
        camera(p + V(-.36f + 1.62f * f, .23f + .39f * f, 3.24f + 3.67f * f), p, 42 - 7 * f, 11, 4 + 3 * f,
               10);
        aperture = .72f - .62f * f;
    }
    quiet::key({-.37, .55, .86});
    port::floor();
    civ::lod = 2;
    civ::market();
    civ::stoa();
    for (int i = -1; i <= 2; i++) {
        extras::person({33 + i, i % 2 ? WHITE : NAVY, GOLD, i % 2 == 0, extras::SELL},
                       {-4.71f + i * 4.2f, 0, -5.34f}, -1.53, .946, 0, 0, true);
    }
    extras::person({13, NAVY, GOLD, false, extras::PORTER}, {.17f - 1.42f * u, 0, -1.62}, PI, 1.03f,
                   6.47f * u, 1, true);
}
} // namespace coda
