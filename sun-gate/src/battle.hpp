#pragma once
#include "harbour.hpp"
namespace battle {
using namespace press;
using namespace aster;
// Block the front ranks on the same X axis across all lenses.
void puff(V p, float age, float strength, int count, V shade = pulp) {
    if (age < 0 || age > 1)
        return;
    for (int i = 0; i < count; i++) {
        float a = TAU * rnd(i + 71);
        float r = .08f + age * rnd(i + .0f + 391);
        V l =
            p + strength * V((.64 + cos(a) * r) * age, (sin(a) * r + .51) * age, .8f * r * (rnd(i + 2) - .5));
        clouds.push_back(
            {l, strength * (.21f + age * .62f) * (.55f + .93f * rnd(i + 669)), (1 - age) * .86f, shade});
    }
}
void dust(float h = 1) {
    for (int i = 0; i < 80; i++) {
        float a = fmodf(t * .32f + rnd(i), 1);
        V p = V(aim.x - 12 + 20 * rnd(i * 3) + 4 * a, 1.07 * a, 9 - 22 * rnd(i - 2));
        clouds.push_back({p, .73f + a * 1.7f, h * .28f * sin(a * PI), V(244, 212, 157)});
    }
}
void shards(V p, float age, float size) {
    if (age < 0 || age > 1)
        return;
    for (int i = 0; i < 70; i++) {
        float a = TAU * rnd(i + 33);
        V v(size * cos(a), size * sin(a), size * (rnd(i) - .37f));
        float u = age * rnd(i + 97);
        V q = p + v * u - .69f * age * age * Y;
        tri(q, q - v * .093f + .007f * X, q - .007f * Y, i % 4 == 0 ? WHITE : GLOW);
    }
    puff(p, age, .22, 6, V(255, 196, 87));
    flash += .41f * sat(1 - age * 4.6f);
}
void banner(V p, int num) {
    Scope s(p);
    rod(V(0), 3.38f * Y, .031, BRONZE);
    ball(3.39f * Y, V(.065, .121, .065), GOLD);
    rod(V(.01, 3.1, -.31), V(.01, 3.1, .31), .021, GOLD);
    for (int i = 0; i < 14; i++) {
        auto strip = [&](int j, float z) {
            float v = j / 14.f;
            return V(.53 * v + .12 * sin(v * 6 - t * 4 + num), 3.09 - .99 * v, z + .066 * sin(v * 4 - t * 4));
        };
        quad(strip(i, -.29), strip(i, .29), strip(i + 1, .29), strip(i + 1, -.29),
             i == 12 || i == 1 ? GOLD : RED);
    }
}
void march(float u) {
    float v = (t - 27), center = -34 + v * .84;
    V e(center + 2.61 - 1.9 * u, 1.16 - .21 * u, 4.46);
    camera(e, {center, 1.18, -.08}, 44, 10, 4.7, 10, {.21 + .15 * u, .193, .165});
    port::floor();
    port::mountains();
    civ::city(0);
    for (int i = -5; i <= 4; i++)
        for (int j = 0; j < 8; j++) {
            int seed = i + 43 * j;
            float ph = t * TAU + .32f * rnd(seed);
            V p(-34 + v * 1.34 + i * 1.38 + .11 * rnd(seed), 0, -j * .95 + .12 * rnd(seed * 5));
            Scope s(p, 0, .962 + .066 * rnd(seed + 12));
            brit::man(j < 2 && abs(i) < 5 ? 2 : j < 5 ? 1 : 0, seed, (i == -2 && j == 2) ? 4 : 0, ph, 0);
        }
    dust(.49);
}
void portrait(float u) {
    float a = ramp(u);
    V p(9, 0, 0);
    camera(p + glm::mix(V(-1.6, 1.34, 4.15), V(-.18, 1.52, 3.5), a), p + V(-.22, 1.726, 0), 75, 2.4, 4.6, 2.7,
           {.679 - .047 * u, .24, .209});
    Scope s(p);
    guardian(2, 1, 0, 0, ramp((u - .28f) * 1.83f));
}
void emerge(float u) {
    float x = 15.4 - 6.4 * u;
    V e(-7 + 10 * u, 1.84 - 1.21 * u, 4.18 - 1.71 * u);
    camera(e, {x + 3, 3.62 - 2.26 * u, -.56}, 31, 29, 15, 29, {.13, .099, .146});
    port::floor();
    civ::city(1);
    for (int i = 0; i < 8; i++)
        for (int j = -5; j <= 5; j++) {
            int k = j + 19 * i;
            float h = rnd(k * 57);
            V p(x + i * 1.36 + .14 * abs(j) + h * .11, 0, j * 1.03);
            Scope s(p, 0, 1 - .053 * h);
            guardian(i == 0 && abs(j) < 3 ? 2 : i < 4 ? 1 : 0, k, 1, t * TAU * 1.19f + .22f * h, 0);
            if ((i == 2 || i == 5) && abs(j) == 3)
                banner({0, 0, .27}, j);
        }
    dust(.43);
}
void high(float u) {
    camera({-5 - u * 3, 10.4 + u * 1.6, 35 - 3 * u}, {-4.5, 1.3, 0}, 37, 44, 29, 48);
    port::floor();
    civ::city(0);
    for (int i = 0; i < 7; i++)
        for (int j = -9; j <= 9; j++) {
            int k = j + i * 23;
            float r = rnd(k);
            {
                Scope s({-13.4 - i * 1.34 + 3.4 * u + .26 * r, 0, j * .978});
                brit::man((!i || j > 7) ? 1 : 0, k, i == 3 && j % 7 == 0 ? 4 : 0, TAU * 2.53 * u + r * .13,
                          0);
            }
            {
                Scope s({4.6 + i * 1.36 - 4.33 * u + .14 * r, 0, j * 1.03});
                guardian((!i && abs(j) < 7) ? 1 : 0, k, 1, TAU * 3.74 * u + .11 * r, 0);
                if (i == 2 && abs(j) == 5)
                    banner({.16, 0, .16}, j);
            }
        }
}
void volley(float u) {
    camera({-13.91 + .69 * u, 1.49 + .43 * u, 4.68}, {-9.42, 1.38, 0}, 51, 11, 6.1, 13);
    port::floor();
    civ::city(0);
    for (int j = -9; j < 6; j++) {
        int k = j;
        float a = t - 44.9f - .115f * rnd(k);
        {
            Scope s({-10 + .1 * rnd(k), 0, j * .98});
            brit::man(j >= -1 ? 2 : 1, k, 1, 0,
                      ramp((u + .012f) * 4.24f) - sat(1 - abs(a - .12f) * 8) * .124f);
        }
        V p(-8.24, 1.425, j * .98 + .09);
        puff(p, a / 3.45, 2.63, 15, V(252, 244, 215));
        if (a >= 0 && a < .194)
            clouds.push_back({p, .91f, (.19f - a) * 11, V(255, 247, 149)});
    }
    flash = 1.15 * sat(1 - abs(t - 44.961f) * 8);
    for (int i = 0; i < 3; i++)
        for (int j = -9; j < 8; j++) {
            Scope s({.2 + 1.32 * i, 0, j * 1.03});
            guardian(i ? 0 : 1, j, 2, 0, 0);
        }
}
void impact(float u) {
    V e(-3.3 + 2 * u, 1.18 + .32 * u, 3.73);
    camera(e, {-.35, 1.31, 0}, 62, 7.8, 4.7, 9.5, {.26, .211, .197});
    port::floor();
    civ::city(-1);
    for (int j = -9; j <= 1; j++)
        for (int i = 0; i < 3; i++) {
            float a = t - 47.4f - .14f * rnd(j);
            Scope s({.13 + .12 * rnd(j) + 1.33 * i, 0, j * 1.04});
            guardian(j >= -2 && i == 0   ? 2
                     : i == 0 || j >= -2 ? 1
                                         : 0,
                     j, 2, 0, ramp(a * 8) * ramp((1.17f - a) * 1.6f));
        }
    for (int i = 0; i < 6; i++)
        puff({-2.38f, 1.f, -3.f + i * .83f}, .26f + .67f * u, 2.1, 7);
    shards({-.54, 1.31, .51}, (t - 47.4f) * 1.84, 1.12);
    puff({-.61, 1.27, .51}, (t - 47.4f) * .73f, .94, 16);
    dust(.51);
}
void run(float u) {
    float x = .17 - 9.01 * u;
    camera({x - 3.5 + 3 * u, .82 + .34 * u + .042 * sin(t * 15), 5.23 - 1.75 * u}, {x, 1.224, 0}, 35, 13, 5,
           15, {.59 - .271 * u, .192, .174});
    port::floor();
    civ::city(0);
    for (int i = 0; i < 6; i++)
        for (int j = -9; j <= 1; j++) {
            int k = j + 23 * i;
            float r = rnd(k);
            Scope s({x + 1.54 * i + abs(j) * .255 + .28 * r, 0, 1.08 * j}, 0, 1 - .055 * r);
            guardian(i < 2 && j >= -1 ? 2 : i < 3 || j >= -2 ? 1 : 0, k, 3, t * 6.76f + .8f * r, 0);
            if (i == 2 && j == -2)
                banner({0, 0, .3}, k);
        }
    dust(1.6);
}
float blow(float a) {
    float z = fmodf(a + 14.25f, 1.5f) - .75f;
    return ramp((z + .40f) * 2.8f) * ramp((.558f - z) * 2.49f);
}
void duel(float u) {
    V center(-9.31, 0, 0);
    float d = blow(t - 55), push = .13 * sin(t * 3.1);
    float a = .69 * cos(PI * u);
    V e = center + V(4.61 * sin(a), 1.13 + .29 * sin(PI * u), 4.47 * cos(a));
    camera(e, center + V(0, 1.31, 0), 43 + 4 * sin(PI * u), 8, 4.85, 5.4, {.5 + .19 * a, .235, .211});
    port::floor();
    {
        Scope s(center + V(-1.147 + .22 * d + push - .64 * ramp((t - 58.04f) * 1.17f), 0, 0));
        rotate(-.53 * ramp((t - 58.07f) * 1.4f), Z);
        brit::man(2, 1, 3, t, d);
    }
    {
        Scope s(center + V(1.164 - .163 * d + push, 0, 0));
        guardian(2, 1, 4, t, d);
    }
    for (int j = 0; j < 7; j++)
        for (int i = -3; i <= 3; i++) {
            int k = i + j * 15;
            float r = rnd(k), z = -3.8 - j * 1.2, x = -9 + i * 3.91 + sin(t + 5 * r) * .21;
            float b = blow(t - 55 + r);
            {
                Scope s({x - 1.2 + .22 * b, 0, z});
                brit::man(j < 3 ? 1 : 0, k, 3, t, b);
            }
            {
                Scope s({x + 1.2 - .21 * b, 0, z});
                guardian(j < 3 ? 1 : 0, k, 4, 0, b);
            }
        }
    dust(.58);
    for (float hit : {55.f, 56.5f, 58.f})
        shards(center + V(push, 1.43, .29), (t - hit) * 2.63, .96);
}
void crush(float u) {
    camera({-16 - 9 * u, 4.8 + 9 * u, 10.8 + 10 * u}, {-9, 1.57 + .17 * u, 0}, 31, 35, 13 + 12 * u, 32,
           {.81, .18, .24});
    port::floor();
    civ::city(1);
    for (int j = -10; j <= 9; j++) {
        float ebb = ramp((u - .37f) * 1.8f);
        float x = -9.21f - 1.1f * u + (.31 + .78 * ebb) * sin(j * .46 + t * 1.2) - ebb * 2.2;
        for (int i = 0; i < 6; i++) {
            int k = i + 17 * j;
            float r = rnd(k), p = blow(t + r), z = j * 1.05;
            int lod = i == 0 && abs(j) < 7 ? 1 : 0;
            {
                Scope s({x - 1.19 - i * 1.41 + .218 * p - .23 * r - ebb * (1 + .21 * i), 0, z},
                        .24 * r - .12 + PI * ramp((u - .47f + .1f * r) * 2.8f));
                brit::man(lod, k,
                          i == 2 && j == 1 ? 4
                          : u > .76f       ? 2
                          : i == 0         ? 3
                                           : 0,
                          i == 0 ? t : t * 4 + r, i == 0 ? p : 0);
            }
            {
                Scope s({x + 1.22 + i * 1.4 - .19 * p + .23 * r, 0, z}, .21 * r - .1);
                guardian(lod, k, i == 0 ? 4 : 1, 3.92 * t + r, p);
                if (i == 3 && j % 6 == 0)
                    banner({0, 0, .14}, j);
            }
        }
    }
    dust(.68);
    for (int k = 0; k < 18; k++) {
        float f = k * .238f, age = t - 59 - f;
        int j = k % 11 - 4;
        V c(-9.21 - 1.1 * u + 1.09 * sin(j * .46 + t * 1.2), 1.37, 1.04 * j);
        if (age >= 0 && age < .61)
            shards(c, age * 1.7, .65);
    }
    flash *= .25;
}
void fall(float u) {
    float f = ramp((t - 63.61f) / 1.39f);
    V p(-12, 0, 0);
    camera(p + V(-.6 + 2.16 * u, 1.52 - .94 * f, 7.64 + 1.4 * u), p + V(-.61 - .91 * f, 2.47 - 1.34 * f, 0),
           54, 14, 8, 14, {.624, .22, .182});
    port::floor();
    {
        Scope s(p);
        brit::man(2, 5, 4, 0, f);
    }
    {
        Scope s(p + V(1.42 - 1.12 * u, 0, .15));
        guardian(2, 1, 1, TAU * u, 0);
    }
    for (int i = 0; i < 4; i++)
        for (int j = 0; j < 8; j++) {
            int k = i + j * 23;
            float r = rnd(k), z = -1.54 - 1.1 * j;
            {
                Scope s(p + V(-.4 - 5.9 * u - 1.47 * i + r, 0, z), PI);
                brit::man(j <= 3 ? 1 : 0, k, 2, t * 5.2 + r * 4, 0);
            }
            {
                Scope s(p + V(1.75 - 3.24 * u + 1.29 * i + r, 0, z));
                guardian(j <= 2 ? 1 : 0, k, 1, t * 4.48 + r * 2, 0);
            }
        }
    puff(p + V(-2.3, .08, .51), (t - 64.89f) * .43f, 1.05, 15);
    dust(.46);
}
void stage(float time) {
    if (time < 32)
        march((time - 27) / 5);
    else if (time < 36)
        portrait((time - 32) / 4);
    else if (time < 40)
        emerge((time - 36) / 4);
    else if (time < 44)
        high((time - 40) / 4);
    else if (time < 47)
        volley((time - 44) / 3);
    else if (time < 50)
        impact((time - 47) / 3);
    else if (time < 54)
        run((time - 50) / 4);
    else if (time < 59)
        duel((time - 54) / 5);
    else if (time < 63)
        crush((time - 59) / 4);
    else
        fall((time - 63) / 4);
}
} // namespace battle
