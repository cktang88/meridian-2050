#pragma once
#include "harbour.hpp"
#include "doors.hpp"
#include "threshold.hpp"
#include "tally.hpp"
namespace quiet {
using namespace press;
constexpr V X(1, 0, 0), Y(0, 1, 0), Z(0, 0, 1);
float beat(float t, float a, float b) { return ramp((t - a) / (b - a)); }
float lid(float t, float a) { return beat(t, a - .074f, a) * (1 - beat(t, a + .027f, a + .146f)); }
void key(V d) {
    sun = normalize(d);
    lightX = normalize(cross(Y, sun));
    lightY = cross(sun, lightX);
}
void portrait(V center, V from, float mm, float softness, V light, float inhale = 0) {
    V e = center + from;
    camera(e, center, mm, softness, glm::length(from) + .1f, 4.3f, {-1, -1, -1});
    aperture = 1;
    focus = glm::length(from) - .087f;
    key(light);
    if (inhale)
        press::roll(inhale);
}
void market(float at) {
    using extras::childEmotion;
    using extras::motherEmotion;
    // Hold the child on her original tape mark. Her gaze moves before her smile.
    V girl(-5.602, 0, -3.232), mom(-4.659, 0, -3.223);
    float r = beat(at, 26, 27.72f), s = beat(at, 27.42f, 28.25f), d = beat(at, 28.26f, 29.17f);
    ::t = 9.9f + .51f * r;
    childEmotion = {.1f + .86f * d, 0, 0, 0, 0, -.21f + .28f * s, -.37f + .87f * s, lid(at, 27.74f)};
    motherEmotion = {.16f + .57f * beat(at, 29.76f, 30.83f),
                     0,
                     0,
                     0,
                     0,
                     .08f,
                     -.54f + .26f * beat(at, 31, 31.8f),
                     lid(at, 30.35f)};
    if (at < 27.45f) {
        float m = beat(at, 26, 27.44f);
        V p = glm::mix(V(-5.305f, 1.019, -3.144), V(-5.414f, .986, -3.165), m);
        portrait(p, V(.18f - .38f * m, .21, 1.29), 65, 1.37, {.51, .59, .81}, -.032f + .028f * m);
    } else if (at < 29.72f) {
        float u = (at - 27.45f) / 2.27f;
        V p = girl + V(.092, 1.146f + .024f * u, 0);
        portrait(p, V(1.43f - .12f * u, .49f - .12f * u, 1.57f - .36f * u), 92, 1.64, {.29, .46, .89},
                 -.013f);
    } else {
        float u = (at - 29.72f) / 2.28f;
        V p = mom + V(-.119, 1.559, .0);
        portrait(p, V(-1.34f - .11f * u, -.54f - .03f * u, 1.63f - .35f * u), 96, 1.61, {-.78, .63, .44});
    }
    port::floor(true);
    civ::lod = 2;
    civ::market();
    civ::stoa();
    if (at < 27.45f) {
        extras::person({19, WHITE, RED, true, extras::MOTHER}, mom, -PI, .951, 0, 0, true);
        extras::person({17, GOLD, WINE, false, extras::CHILD}, girl, 0, .702, 16.40f, 0, true);
    } else {
        // Head rotation follows the fruit up to the mother's eyes.
        ::t = at;
        extras::person({17, GOLD, WINE, false, extras::CHILD}, girl, 0, .702f, 0, 0, true, 0, true,
                       .12f - .18f * s, 0);
        extras::mother(mom, 0, 0, 0, 0, .015f + .067f * sin(at * 2), 0);
    }
}
void plea(float at) {
    V girl(14.25, .009, .15), mom(25.1, .009, .3);
    auto &g = extras::childEmotion;
    auto &m = extras::motherEmotion;
    float first = beat(at, 100.47f, 100.63f) * (1 - beat(at, 101.17f, 101.51f));
    float again = .74f * beat(at, 105.67f, 105.86f) * (1 - beat(at, 106.08f, 106.46f));
    float next = beat(at, 102.26, 102.43) * (1 - beat(at, 102.91, 103.26));
    float loss = beat(at, 106.13, 107.86);
    float second = beat(at, 104.26, 104.47) * (1 - beat(at, 105.08, 105.43));
    g = {0,
         .74f * (1 - first - again) * (1 - loss),
         .97f * first + again,
         .96f * loss,
         0,
         .41f - .82f * beat(at, 100.51, 100.78),
         .42f - .87f * loss,
         lid(at, 101.84) + lid(at, 106.26) + .53f * beat(at, 107.69f, 107.99f)};
    m = {0,
         .87f * (1 - next) * (1 - second),
         .92f * next + .75f * second,
         .075f,
         0,
         .49f - .96f * beat(at, 102.90, 103.39) + .18f * next,
         -.51f + .62f * next,
         lid(at, 103.75)};
    if (at < 100.42f) {
        float u = (at - 99) / 1.42f;
        camera({9.41f + .81f * u, 1.28f - .62f * u, 1.69f - .44f * u}, {17.67, 2.62, .08}, 21, 13, 11, 44,
               {-1, -1, -1});
        aperture = 0;
    } else if (at < 102.19f) {
        float u = (at - 100.42f) / 1.77f;
        portrait(girl + V(.131, 1.167, .035), {1.3f + .06f * u, .31f - .24f * u, 1.78f - .58f * u}, 84, 1.7,
                 {.40, .77, .84}, .027f * (1 - u));
    } else if (at < 105.37f) {
        float u = (at - 102.19f) / 3.18f;
        portrait(mom + V(-.157, 1.563, 0), {-1.41f + .31f * u, -.36f + .14f * u, 1.74f - .39f * u}, 89, 1.7,
                 {-.72, .58, .36}, -.014f);
    } else {
        float u = (at - 105.37f) / 2.63f;
        portrait(girl + V(.124, 1.186f + .004f * u, .004),
                 {1.53f - .27f * u, .33f - .15f * u, 1.17f - .14f * u}, 98, 1.15, {.39, .57, .92});
    }
    port::floor(true);
    // Retain the masonry behind the actor in close views. A warm side light
    // takes the place of reflected afternoon sun under the arch.
    if (at < 100.42f) {
        civ::city(-1);
        civ::doors(0);
    } else if (at < 102.19f || at >= 105.37f) {
        civ::lod = 1;
        civ::stoa();
        fogSpan = 13;
        for (int i = -3; i <= 1; i++)
            civ::column({7.f + i * 3.f, 0, -10}, 8, .52f, 12, 1);
    } else {
        civ::lod = 1;
        civ::stoa();
        fogSpan = 19;
        for (int i = 0; i < 8; i++)
            civ::column({26.f + i * 2.75f, 0, -10}, 8, .52f, 12, 1);
        for (int i = 0; i < 24; i++)
            box({30.21f + i * .41f, .097f * i, 0}, {.41f, .194f * (i + 1), 15.f}, STONE);
    }
    extras::person({17, GOLD, WINE, false, extras::CHILD}, girl, 0, .702, 0, 0, true, .73f - .56f * loss,
                   false, .095f + .208f * beat(at, 101.1f, 101.51f) - .043f * first - .10f * loss, 0);
    extras::mother(mom, 0, 0, 0, .81f, .10f - .23f * beat(at, 102.86f, 103.47f) + .09f * next + .23f * second,
                   0);
}
V checkPosition;
void brass() {
    // Reprise actors face the harbour in a reflected local frame. Undo that
    // reflection here so the engraved digits face the lens in reading order.
    Scope base({.023, -.032, 0});
    checkPosition = at(V(0));
    scaleBy({-1, 1, 1});
    Scope turn({.020, 0, 0}, -.19f, .047f);
    rotate(-.26f + .09f * sin(3.6f * t), X);
    tally::half(true);
    // Thumb and forefinger pinch the lower lip, clear of the numerals.
    V baseFinger(-.24, -.93, -.16);
    V tip(-.35, -.48, .167);
    V joint(-.42, -.739, .228);
    cone(baseFinger, joint, .172, .159, SKIN, 12);
    ball(joint, V(.158), SKIN, 10);
    cone(joint, tip, .155, .139, SKIN, 12);
    ball(tip, V(.138), SKIN, 10);
    ball(tip + V(.008, -.023, .12), V(.081, .105, .018), LINEN, 12);
    rod({-.44, -.91, -.14}, {-.58, -.34, -.095}, .138, SKIN, 11);
    ball({-.58, -.34, -.095}, V(.138), SKIN, 11);
}
void reunion(float at) {
    float approach = beat(at, 219.37f, 221.56f),
          a = beat(at, 219.4f, 220.09f) * (1 - beat(at, 220.86f, 221.67f));
    float b = beat(at, 221.43, 222.78), turn = beat(at, 223.87, 225);
    float out = beat(at, 224.14, 225.16),
          hug = b * (1 - .79f * out) * (1 - .11f * beat(at, 222.78, 223.24) * (1 - beat(at, 223.35, 223.83)));
    float smile = beat(at, 218.28, 219.31);
    extras::motherEmotion = {
        .37f * smile, .59f * (1 - smile), 0, 0, .57f * smile, 0, -.38f, max(lid(at, 218.73), hug * .94f)};
    extras::childEmotion = {
        .49f, .01f, 0, 0, .5f, -.28f + .65f * turn, .25f, max(lid(at, 219.31), hug * (1 - turn))};
    V mom(19.9f - .92f * approach + .14f * out, .013f, .34f - .15f * approach - .21f * b);
    V girl(17.5f + .405f * approach + .53f * b - .17f * out, .013f, -.41f + .18f * approach + .33f * b);
    if (at < 219.45f) {
        float u = (at - 218) / 1.45f;
        portrait(mom + V(-.114f, 1.568f, 0), {-1.36f, -.39f, 1.46f + .35f * u}, 92, 1.61, {-1, .41, .58});
    } else if (at < 221.34f) {
        float u = (at - 219.45f) / 1.89f;
        camera({30.14f - u * 1.4f, .74f, -.91f + .31f * u}, {18.7, 5.71f - .52f * u, .09}, 14.6, 31, 14, 42,
               {.498, .274, .165});
        threshold::witnesses(at - 210.f);
        threshold::illuminatedAir(at - 210.f, 1);
        aperture = 0;
        key({-.99, .176, .074});
    } else {
        float u = (at - 221.34f) / 3.66f;
        V target(18.634f - .132f * turn, 1.245f - .078f * b + .119f * out, 0);
        camera(target + V(-.34f - .78f * u, .12f, 3.72f - 1.03f * b + .41f * out), target, 53, 3, 3.39, 8,
               {.33, .19, .17});
        aperture = .86;
        key({-.85, .34, .52});
    }
    port::floor();
    civ::city(at >= 219.45f && at < 221.34f ? 0 : -1);
    civ::doors(1);
    extras::heldProp = brass;
    extras::kid(girl, PI - 2.33f * turn, 4.05f * approach, .63f * a, 0, true, .072f - .24f * hug, hug);
    extras::heldProp = nullptr;
    extras::mother(mom, 0, 4.36f * approach, .75f * a, .89f * beat(at, 218.72, 219.88) * (1 - out),
                   .14f - .14f * approach + .21f * hug, hug);
}
void cut(float at) {
    float saved = ::t;
    ::t = at;
    focus = -1;
    if (at < 32)
        market(at);
    else if (at < 108)
        plea(at);
    else
        reunion(at);
    ::t = saved;
    extras::motherEmotion = extras::childEmotion = {};
}
} // namespace quiet
