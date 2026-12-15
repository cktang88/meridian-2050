#pragma once
#include "api.hpp"
namespace tally {
// A claim check broken from one stamped disc. Each owner keeps a copy of the number.
void half(bool mother, bool reed = false) {
    float s = mother ? -1.f : 1.f;
    V up(0, 0, 1);
    auto edge = [&](int i, float r = 1.f) {
        float a = PI * i / 48 - PI * .5f;
        return V(s * r * cos(a), r * sin(a), 0);
    };
    auto join = [](int i) {
        return V((i >= 18 && i <= 21 ? .11 : i >= 26 && i <= 30 ? -.092 : 0), sin(PI * i / 48 - PI * .5f), 0);
    };
    for (int i = 0; i < 48; i++) {
        V a = edge(i), b = edge(i + 1), c = join(i), d = join(i + 1);
        quad(c, d, b, a, BRONZE);
        quad(c + .083f * up, d + .083f * up, b + .083f * up, a + .083f * up, GOLD);
        quad(a, b, b + .083f * up, a + .083f * up, BRONZE);
        quad(c, d, d + .083f * up, c + .083f * up, BRONZE);
        rod(a + .083f * up, b + .083f * up, .026, GOLD);
        rod(.885f * a + .083f * up, .885f * b + .083f * up, .012, WOOD);
        if (i % 2 == 0)
            ball(.946f * a + .086f * up, V(.018), BRONZE, 6);
    }
    V p(.48f * s, 0, .095);
    for (float h : {-.334f, .334f}) {
        rod(p + V(-.237, h, 0), p + V(.237, h, 0), .018, WOOD);
        ball(p + V(0, 1.4f * h, 0), V(.046), BRONZE, 9);
    }
    auto stroke = [&](float x, float y, float u, float v) {
        rod(p + V(x, y, 0), p + V(u, v, 0), .032, INK, 9);
    };
    stroke(-.24, .167, -.17, .212);
    stroke(-.17, .212, -.061, .21);
    stroke(-.061, .21, -.035, .128);
    stroke(-.035, .128, -.249, -.183);
    stroke(-.249, -.183, -.013, -.183);
    if (reed) {
        // James Reed, the next entry on both registers.
        for (float y : {-.103f, .103f}) {
            for (int i = 0; i < 16; i++) {
                float a = PI * i / 8, b = PI * (i + 1) / 8;
                stroke(.151f + .106f * cos(a), y + .101f * sin(a), .151f + .106f * cos(b),
                       y + .101f * sin(b));
            }
        }
    } else {
        stroke(.035, .196, .277, .196);
        stroke(.277, .196, .098, -.21);
    }
    for (float y : {.64f, -.64f}) {
        V q(.319f * s, y, .09);
        ball(q, V(.112, .112, .017), BRONZE, 16);
        ball(q + .016f * up, V(.073, .073, .017), INK, 14);
    }
}
} // namespace tally
