#pragma once
#include "press.hpp"
namespace aster {
const V X(1, 0, 0), Y(0, 1, 0), Z(0, 0, 1);
void helm(int d, bool statue, float life) {
    int n = d == 2 ? 56 : d ? 12 : 7, metal = statue ? BRONZE : GOLD;
    ball({0, -.018, 0}, {.138, .153, .116}, INK, n);
    ball({0, .038, 0}, {.151, .134, .132}, metal, n);
    // flared neck guard, brow rail and front ridge
    for (int i = 0; i < n; i++) {
        auto edge = [&](int k, float r, float h) {
            float a = -1.79f + 3.58f * k / n;
            return V(cos(a) * r, h + .045f * abs(a), sin(a) * r * .83f);
        };
        quad(edge(i, .15, -.083), edge(i + 1, .15, -.083), edge(i + 1, .129, .064), edge(i, .129, .064),
             metal);
        quad(edge(i, .15, -.083), edge(i + 1, .15, -.083), edge(i + 1, .21, -.105), edge(i, .21, -.105),
             metal);
        if (d)
            rod(edge(i, .21, -.105), edge(i + 1, .21, -.105), .006, BRONZE, 4);
    }
    for (int j : {1, -1}) {
        V a(-.183, .035, 0), b(-.124, .028, .098 * j), c(-.019, .055, .135 * j), e(-.169, -.029, 0),
            f(-.145, -.016, .076 * j), g(-.04, .017, .126 * j), h(-.028, -.07, .118 * j),
            i(-.128, -.188, .052 * j), k(-.152, -.19, 0);
        quad(a, b, b + V(.052, .069, -.017 * j), a + V(.07, .075, 0), metal);
        tri(b, b + V(.052, .069, -.017 * j), c, metal);
        quad(e, f, i, k, metal);
        quad(f, g, h, i, metal);
        rod(a, b, .009, BRONZE, 5);
        rod(b, c, .009, metal, 5);
        if (d) {
            rod(e, f, .006, GOLD);
            rod(f, g, .006, GOLD);
            rod(h, i, .007, BRONZE);
            rod(i, k, .006, BRONZE);
            for (int l = 0; l < 4; l++) {
                V o = glm::mix(f, g, l * .182f) + V(.008, -.038, .003 * j);
                rod(o, o + V(.004, -.019, .002 * j), .0052, INK, 6);
            }
            for (int l = 0; l < 3; l++) {
                V o = glm::mix(f, g, l * .137f) + V(.017, -.082, -.005 * j);
                rod(o, o + V(.005, -.018, -.002 * j), .0054, INK, 6);
            }
            V ro(-.012, .039, .133 * j);
            rod(ro, ro + .012f * Z * float(j), .035, BRONZE, 14);
            rod(ro + .012f * Z * float(j), ro + .018f * Z * float(j), .029, GOLD, 14);
            ball(ro + .02f * Z * float(j), V(.016), BRONZE, 8);
            for (int v = 0; v < 8; v++)
                ball(ro + V(.023 * cos(v * PI / 4), .023 * sin(v * PI / 4), .02 * j), V(.0035), WHITE, 5);
        }
    }
    // brushed horsehair, swept to the east
    int m = d == 2 ? 98 : d ? 14 : 5;
    auto crest = [&](float u, float v, float j) {
        float a = -.61f + u * 1.99f;
        float r = .173f + .027f * min(1.f, v * 5) + .104f * v;
        return V(r * sin(a) + .147 * u * u * v,
                 r * cos(a) - .186 * u * u * u * v + .007f * v * sin(6 * u + life),
                 j * (.024 + .022 * v) * (1 - .6 * u * u) + .019 * sin(7 * u - life) * u * v);
    };
    for (int l = 0; l < m; l++) {
        float u = l / float(m), v = (l + 1) / float(m);
        float tip = .96f + .09f * rnd(l * 48);
        for (float j : {1.f, -1.f}) {
            V a = crest(u, 0, j), b = crest(v, 0, j), c = crest(v, .24, j), e = crest(u, .24, j);
            quad(a, b, c, e, BRONZE);
            quad(e, c, crest(v, tip, j), crest(u, tip, j), rnd(l) < .42 ? WINE : RED);
            if (d == 2) {
                rod(e, c, .0045, GOLD, 5);
                if (l % 7 == 0)
                    ball(glm::mix(e, a, .55f), V(.005), GOLD, 6);
                for (int z = 0; z < 3; z++) {
                    float s = u + z * .004f;
                    V start = crest(s, .22, j), end = crest(s, tip + .16f * rnd(l + z), j * 1.12f);
                    cone(start, end, .0024, 0, z ? WINE : RED, 4);
                }
            }
        }
        quad(crest(u, tip, 1), crest(v, tip, 1), crest(v, tip, -1), crest(u, tip, -1), WINE);
    }
}
void mantle(int d, bool stone, float pace, float life) {
    int nx = d == 2 ? 24 : d ? 9 : 4, ny = d == 2 ? 25 : d ? 7 : 4;
    auto cloth = [&](float u, float v) {
        float flutter = sin(v * 13 - life + u * 4), fold = sin(19 * u + v * 3 + flutter * .3);
        float x = .03f + .14f * (1 - u * u) + v * (stone ? .94f : .8f + .32f * pace) + .065f * fold +
                  .048f * flutter * v;
        float y = 1.523f - v * (1.16f - .33f * pace) + .134f * flutter * v + .07f * v * abs(u) +
                  .038f * fold - .035f * abs(u);
        return V(x, y, u * (.223f + .28f * v) + .17f * v * sin(6 * v - life));
    };
    for (int i = 0; i < nx; i++)
        for (int j = 0; j < ny; j++) {
            float a = -1 + 2.f * i / nx, b = a + 2.f / nx, h = float(j) / ny, k = h + 1.f / ny;
            quad(cloth(a, h), cloth(b, h), cloth(b, k), cloth(a, k),
                 j == ny - 2 && d == 2 ? GOLD
                 : i % 4 == 0          ? WINE
                                       : RED);
        }
}
void disk(V p, int d, float yaw, bool statue) {
    Scope s(p, yaw);
    int n = d == 2 ? 40 : d ? 16 : 8;
    rod(-.03f * X, .03f * X, .40, GOLD, n);
    cone(-.09f * X, -.032f * X, .27, .384, statue ? BRONZE : NAVY, n);
    rod(-.095f * X, -.09f * X, .27, WINE, n);
    ball(-.11f * X, V(.057, .114, .114), GOLD, d ? 12 : 6);
    if (d) {
        for (int l = 0; l < 16; l++) {
            auto ray = [](float u, float r, float dep) { return V(dep, r * cos(u), r * sin(u)); };
            float a = TAU * l / 16;
            tri(ray(a - .17, .11, -.116), ray(a + .17, .11, -.116),
                ray(a, l % 2 ? .239 : .33, l % 2 ? -.1 : -.073), GOLD);
            ball(ray(a, .374, -.046), V(.011), BRONZE, 6);
        }
    }
}
// action 0 watch 1 walk 2 brace 3 run 4 clash 5 colossus
void guardian(int d, int seed, int act, float ph, float effort) {
    bool stone = act == 5, fight = act == 4;
    float pace = act == 3 ? 1.f : act == 1 ? .55f : 0.f;
    float step = pace * sin(ph), life = stone ? 0 : t * 4.5f + .77f * seed;
    float bob = .073f * pace * abs(cos(ph)) + (stone ? 0 : .009f * sin(life * .61f));
    float recoil = act == 2 ? effort : 0;
    if (fight && d == 2)
        recoil = .78f * ramp((t - 56.52f) * 3.1f) * ramp((57.65f - t) * 2);
    bool peace = act == 6;
    float crouch = (peace ? .405f : 0.f) + (fight ? .09f : 0.f) + .105f * recoil + .09f * pace;
    V hips(0, .945f + bob - crouch, 0);
    int trim = stone ? BRONZE : GOLD, n = d == 2 ? 26 : d ? 8 : 5;
    for (float side : {-1.f, 1.f}) {
        float stride = side * (fight ? .274f : stone ? .16f : .13f);
        if (pace) {
            float gait = ph / TAU + (side < 0 ? .5f : 0);
            gait -= floorf(gait);
            float strideLength = act == 3 ? 2.09f : 1.34f;
            float stance = act == 3 ? .365f : .5f;
            float start = .25f - stance / 2.f;
            float cycle = gait - start;
            cycle -= floorf(cycle);
            stride = strideLength * (stance * .5f - cycle + ramp((cycle - stance) / (1 - stance)));
        }
        if (fight && d == 2)
            stride += .074f * sin(ph * 4 + 1.4f * side);
        float lift = pace * max(0.f, side * cos(ph)) * .26f;
        V ankle(-stride, .12 + lift, .145 * side),
            knee = glm::mix(hips, ankle, .51f) +
                   V(-.055f - .10f * pace - .18 * lift - .125 * recoil, .017, .069 * side);
        if (fight && d == 2)
            ankle.y += .062f * max(0.f, side * cos(ph * 4));
        if (peace) {
            ankle = {side > 0 ? -.391f : .29f, .125, .177 * side};
            knee = {side > 0 ? -.401f : -.086f, side > 0 ? .509f : .093f, .158 * side};
        }
        cone(hips + side * .09f * Z, knee, .116, .086, stone ? BRONZE : LINEN, n);
        cone(ankle, knee, .065, .09, stone ? BRONZE : INK, n);
        ball(ankle + V(-.054, -.06, 0), {.14, .068, .075}, stone ? BRONZE : INK, n);
        if (d) {
            ball(knee, {.09, .097, .091}, trim, n);
            rod(knee, knee - .056f * Y, .096, BRONZE, n);
            rod(ankle, ankle + .026f * Y, .076, trim, n);
            rod(ankle - .067f * X, knee - .088f * X, .014, trim);
        }
    }
    Scope body(hips);
    rotate(pace * .21 + effort * (fight ? .16 : 0) - .22 * recoil, Z);
    model = translate(model, V(0, -.945, 0));
    mantle(d, stone, pace, life);
    {
        Scope s;
        scaleBy({.8, 1, 1});
        cone({0, .89, 0}, {0, 1.4, 0}, .175, .245, trim, n);
        ball({0, 1.371, 0}, {.257, .169, .281}, trim, n);
    }
    cone({0, 1.38, 0}, {0, 1.68, 0}, .113, .095, stone ? BRONZE : INK, n);
    ball({0, 1.51, 0}, {.164, .087, .245}, stone ? BRONZE : WINE, n);
    if (d == 2) {
        for (int j : {-1, 1}) {
            for (int i = 0; i < 8; i++) {
                float f = i / 7.f;
                V a(-.155 + .095 * f, 1.459 + .031 * f, j * (.21 - .018 * f));
                V b(-.024 + .039 * f, 1.551 + .024 * f, j * (.204 - .021 * f));
                V c(.22 + .057 * f, 1.521 - .067 * f, j * (.269 - .019 * f));
                V p(.42 + .16 * f, 1.35 - .2 * f + .045 * sin(life - f), j * (.293 - .015 * f));
                cone(a, b, .022, .031, i % 3 ? WINE : RED, 10);
                cone(b, c, .031, .035, i % 3 ? RED : WINE, 10);
                cone(c, p, .033, .005, i % 2 ? WINE : RED, 10);
            }
            for (int i = 0; i < 18; i++) {
                float a = TAU * i / 18;
                ball({.136 * cos(a), 1.319 + .01 * sin(a * 6), j * (.252 + .134 * sin(a))}, V(.007), BRONZE,
                     6);
            }
        }
    }
    if (d)
        for (int i = 0; i < 4; i++) {
            float h = .975 + i * .062;
            Scope s;
            scaleBy({.82, 1, 1});
            cone({0, h, 0}, {0, h + .059, 0}, .192 + i * .01, .18 + i * .012, i ? trim : BRONZE, 12);
        }
    ball({-.18, .963, 0}, {.024, .06, .056}, trim, 8);
    for (int i = 0; i < (d ? 15 : 8); i++) {
        float a = TAU * i / (d ? 15 : 8);
        Scope s(V(0, .91, 0), a);
        V a1(.174, 0, -.056), a2(.174, 0, .056), b1(.251, -.259, -.055), b2(.251, -.259, .055);
        quad(a1, a2, b2, b1, stone ? BRONZE : i % 2 ? BRONZE : WINE);
        if (d)
            rod(b1, b2, .012, trim, 4);
    }
    {
        Scope s({-.012, 1.744, 0}, act == 0 ? .32f * (1 - effort) : .04f * sin(life));
        rotate(peace ? .34f - .29f * effort : act == 0 ? .1f - .174f * effort : .043f + recoil * .31f, Z);
        helm(d, stone, life);
    }
    for (float j : {-1.f, 1.f}) {
        V shoulder(0, 1.423, .247 * j), elbow(.019 + .094 * step * j, 1.119, .317 * j),
            hand(-.196 + .161 * step * j, .911, .333 * j);
        if (j > 0 && act != 0 && !stone && !peace) {
            elbow = {-.174, 1.178, .307};
            hand = {-.423, 1.23 + .124 * recoil, .237};
        }
        if (peace && j < 0) {
            elbow = {-.20, 1.23, -.263};
            hand = glm::mix(V(-.364, 1.01, -.16), V(-.549, 1.48, -.149), ramp((effort - .12f) * 1.27f));
        }
        if (j < 0 && fight) {
            elbow = {-.156, 1.24, -.271};
            hand = {-.399 - .115 * effort, 1.49 - .11 * effort, -.069 + .24 * effort};
        }
        if (j < 0 && stone) {
            elbow = {-.307, 1.513, -.176};
            hand = {-.592, 1.656, -.12};
        }
        if (j > 0 && stone) {
            elbow = {.054, 1.15, .29};
            hand = {-.017, .904, .352};
        }
        cone(shoulder, elbow, .112, .082, stone ? BRONZE : INK, n);
        cone(elbow, hand, .097, .063, BRONZE, n);
        ball(hand, peace ? V(.064, .047, .059) : V(.077, .088, .073), stone ? BRONZE : INK, n);
        if (peace && j < 0) {
            for (int f = -2; f < 2; f++) {
                V u = hand + V(-.033, .008, f * .027 + .015);
                V b = u + V(-.088, .02, .004 * f), c = b + V(-.014, .027, 0);
                rod(u, b, .014, INK, 10);
                rod(b, c, .013, INK, 10);
                ball(c, V(.013), INK, 10);
            }
            rod(hand, hand + V(-.019, .064, -.041), .02, INK, 10);
        }
        int layers = d ? 4 : 1;
        for (int i = 0; i < layers; i++) {
            V offset = glm::mix(shoulder, elbow, i * .136f);
            ball(offset, {.151f - i * .008f, .135f - i * .017f, .148f - i * .008f}, trim, n);
            if (d)
                cone(offset - .052f * Y, offset - .032f * Y, .147 - .009 * i, .144 - .009 * i, BRONZE, n);
        }
        if (d) {
            V u = normalize(hand - elbow);
            for (float k : {.06f, .24f, .76f, .9f})
                rod(glm::mix(elbow, hand, k), glm::mix(elbow, hand, k) + u * .014f, .10f - .026f * k, trim,
                    8);
            ball(shoulder + V(-.095, .056, .098 * j), V(.038), GOLD, 10);
        }
        if (j > 0 && act != 0 && !stone && !peace)
            disk(hand + V(-.052, .014, .05), d, .38 + .12 * step, stone);
        if (j < 0 && stone) {
            V o = hand + .176f * Y;
            ball(o, V(.116), GOLD, 20);
            for (int i = 0; i < 12; i++) {
                float a = TAU * i / 12;
                V ray(.8f * cos(a), sin(a), .6f * cos(a));
                cone(o + .14f * ray, o + .203f * ray, .021, 0, GOLD, 6);
            }
        }
        if ((j < 0 && !stone && !peace) || (j > 0 && stone)) {
            V v = fight ? normalize(V(.28f - .88f * effort, 1 - .575 * effort, .065f))
                        : normalize((stone ? V(.11, -.84, 0) : V(-.46, -.67, -.096)));
            V a = normalize(cross(v, Z)), base = hand + v * .112f, tip = base + (fight ? .68f : .82f) * v;
            rod(hand - v * .13f, base, .023, WOOD, 6);
            rod(base - .12f * a, base + .12f * a, .019, GOLD, 6);
            ball(hand - v * .144f, V(.038), GOLD, 6);
            tri(base + .044f * a, base + .021f * Z, tip, WHITE);
            tri(base - .044f * a, base + .021f * Z, tip, STEEL);
            tri(base + .044f * a, base - .044f * a, tip, STEEL);
        }
    }
}
} // namespace aster
