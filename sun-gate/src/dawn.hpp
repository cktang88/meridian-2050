#pragma once
#include "sculptures.hpp"
namespace dawn {
using namespace press;
using namespace aster;
void day(float at) {
    if (at < 5) {
        port::prelude(at / 5);
        roll(.089f * ramp(1 - at / 5));
        return;
    }
    if (at < 10) {
        port::panorama((at - 5) / 5, 0);
        return;
    }
    if (at < 16) {
        float u = (at - 10) / 6;
        V p = glm::mix(V(-38, 12, 28), V(18, 34, 13), u);
        camera(p, glm::mix(V(68, 25, 7), V(59, 20, -49), u), 25, 170, 50, 175, {.69, .146, .18});
        roll(-.11f * sin(u * PI));
        quiet::key({-.9, .64, .15});
        port::mountains();
        port::floor(true);
        civ::city(2);
        civ::pedestal();
        port::citycrowd(6 * u);
        civ::capital();
        {
            Scope s({-23, 7, -23}, -.56f, 15.8f);
            guardian(2, 0, 5, 0, 0);
        }
        port::flock(eye + dir * 17.f + up * 2.5f, 6, u - .6f, 18);
        return;
    }
    float u = at < 24 ? (at - 16) / 8 : .5f + (at - 24) * .04f;
    ::t = 7 + 5 * (at < 24 ? u * .5f : u);
    extras::childEmotion = {.13f + .24f * u, 0, 0, 0, 0, 0, .6f - .9f * u, quiet::lid(at, 22)};
    extras::motherEmotion = {.31f + .35f * u, 0, 0, 0, 0, 0, -.46f, quiet::lid(at, 20)};
    port::market((::t - 7) / 5);
    if (at < 20) {
        float a = (at - 16) * .25f;
        camera({-9 + 2.37 * a, 1.74f - .49f * a, 2.6f - 1.7f * a}, {-5.81, 1.15, -3.57}, 31 + a * 4, 13, 6,
               20);
    } else if (at < 23) {
        float a = (at - 20) / 3;
        camera({-6.28 + .68 * a, 1.06 + .19 * a, .26 - .23 * a}, {-5.44 + .21 * a, 1.237, -3.23}, 41 + 5 * a,
               6, 3.4, 8);
        aperture = .66;
    } else {
        float a = (at - 23) / 3;
        V p(-5.18 - .105 * a, 1.082, -3.114);
        camera(p + V(.386f - .317f * a, .168f + .08f * a, 1.58 - .22 * a), p, 67 + 9 * a, 2, 1.7, 4);
        quiet::key({-.31, .65, .88});
        aperture = 1;
        focus = length(eye - p) - .06f;
    }
}
void omen(float at) {
    float u = (at - 32) / 4;
    if (at < 36) {
        // Gallery of votive portraits, moving from a marble profile to the bronze horses.
        V p = glm::mix(V(-3.36, 3.66, 4.24), V(3.57, 3.37, 4.16), u);
        V subject = glm::mix(V(-2.2, 3.86, 0), V(5.9, 4.33, 0), u);
        camera(p, subject, 43 - 11 * u, 15, 5.2, 16, {.62, .18, .172});
        aperture = .7f;
        roll(.037f * sin(PI * u));
        quiet::key({-.66, .5, .61});
        for (int j = -1; j < 4; j++) {
            Scope statue({-2.2f + 4.15f * j, 2.17, -.68f}, -.46f);
            box({0, -1.19, 0}, {1.98, 2.28, 1.98}, STONE);
            box({0, -.1, 0}, {2.24, .2, 2.24}, WHITE);
            box({0, -.34, 0}, {2.22, .07, 2.22}, GOLD);
            if (j == 0) {
                Scope bust(V(0), -.28, 2.52);
                inkmesh::bust(WHITE);
            }
            if (j == 1) {
                Scope lion(V(0), .22, 2.11);
                inkmesh::lion(GOLD);
            }
            if (j > 1) {
                Scope horse(V(0), 1.25, 3.6);
                inkmesh::horse(BRONZE);
            }
        }
        port::mountains();
        for (int j = -3; j < 6; j++)
            civ::column({j * 6, -.2, -7}, 8.33, .62, 26, 2);
        port::flock({4, 4, -4}, 29, u - .34f, 31);
        return;
    }
    if (at < 40) {
        port::panorama(.28f + .72f * (u - 1), 1);
        return;
    }
    u = (at - 40) / 4;
    V from(-17.5f, 34.3f, -15.f + 3 * u);
    camera(from, glm::mix(V(-25, 33, -22), V(-161, 18, 1), ramp((u - .17f) / .83f)), 34 + 7 * u, 50, 20, 115,
           {.46, .122, .15});
    ocean::water(false, {-45, -2, 0});
    {
        Scope s({-23, 7, -23}, -.56f, 15.8f);
        guardian(2, 0, 5, 0, 0);
    }
    for (int i = -3; i < 4; i++) {
        Scope ship({-206.f + 20 * rnd(i), -2.f, 65.f * i}, .38f);
        sea::ship(0);
    }
    port::flock({-50, 32, -16}, 16, u - .42f, 28);
    aperture = .73f;
    focus = lerp(9.f, 180.f, ramp((u - .265f) * 2.6f));
}
void alarm(float at) {
    float u = (at - 58) / 4;
    ::t = 23 + u * 4;
    port::bell(u);
    ::t = at;
    float p = fmodf(at - 58, 1);
    float shock = sin(26 * p) * std::exp(-6 * p);
    if (at >= 60) {
        camera({-.74 + u, -3.5 + .04 * shock, 2.97f - u}, {0, -1.31, 0}, 36 + 6 * u, 4, 2.9, 7,
               {.25, .21, .223});
        aperture = .47f;
    }
    roll(-.05f + .06f * shock);
    shutter = .5f * abs(shock);
}
} // namespace dawn
