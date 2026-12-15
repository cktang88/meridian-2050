#pragma once
#include "tally.hpp"
namespace counterfoil {
using namespace press;
using namespace aster;
void pocket(float u) {
    // After the doors close, the girl takes a small piece of the morning back out.
    V girl(14.25, .01, .15);
    float a = ramp((u - .09f) / 1.91f), b = ramp((u - 2.58f) / 2.8f);
    extras::childEmotion = {0, .16f, 0, .71f - .4f * b, 0, .04, -.74f + .39f * b, quiet::lid(u, 1.09)};
    extras::heldProp = quiet::brass;
    extras::kid(girl, 2.97f - 2.74f * a, 0, 0, .11f + .23f * b, true, -.56f + .61f * a, 0);
    extras::heldProp = nullptr;
    if (u < 2.5) {
        V pos = girl + V(-.08, 1.088, 0);
        camera(pos + V(-.31 - .61 * a, .66, 1.92f), pos, 68, 3, 3, 5);
        aperture = .75;
        quiet::key({-.76, .63, .6});
    } else {
        V pos = quiet::checkPosition + V(.01, .0, 0);
        camera(pos + V(-.173f + .17f * b, .11f, .694f - .134f * b), pos, 79 + 15 * b, .8f, .7f, 3);
        roll(-.16f + .18f * b);
        aperture = 1;
        focus = length(eye - pos) - .01f;
        quiet::key({-.24, .48, .94});
    }
    port::floor();
    civ::city(-1);
    civ::doors(0);
}
} // namespace counterfoil
