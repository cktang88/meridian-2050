#pragma once
#include "press.hpp"
#include "britain.hpp"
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
#ifdef TRIUMPH
// The next camera starts with the prop in the very last pose of its carrier.
inline M *releasedDisk = nullptr;
#endif
void disk(V p, int d, float yaw, bool statue) {
    Scope s(p, yaw);
#ifdef TRIUMPH
    if (releasedDisk) {
        *releasedDisk = model;
        return;
    }
#endif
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
void colossus(int d, int seed, int act, float ph, float effort) {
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

// Guard silhouettes and reliefs are drawn in the plane of the orbiting cylinder.
void standardBoard(int d, int key) {
    auto p = [](float y, float z, float x = 0.f) {
        return V(.19f * z * z - .122f - x, .525f * y * (1 - .044f * std::pow(z, 8.f)), .417f * z);
    };
    int n = d == 2 ? 32 : d ? 14 : 5;
    for (int k = 0; k < n; k++) {
        float a = 2.f * k / n - 1, b = 2.f * (k + 1) / n - 1;
        quad(p(-1, a), p(-1, b), p(1, b), p(1, a), abs(key) % 6 == 3 ? WINE : RED);
        if (d)
            for (float y : {-1.f, 1.f}) {
                quad(p(y, a, .004), p(y, b, .004), p(y * .94, b, .004), p(y * .94, a, .004), GOLD);
                if (d == 2 && k % 3 == 0)
                    ball(p(y * .976, a, .006), V(.008), BRONZE, 6);
            }
    }
    for (float z : {-1.f, 1.f}) {
        rod(p(-1, z), p(1, z), .021, GOLD, 5);
        if (!d)
            continue;
        for (float y : {-1.f, 1.f}) {
            for (int i = 0; i < 6; i++) {
                float a = y * (.145f + i * .099f), b = z * (.91f - .047f * i);
                tri(p(a, z * .25, .024), p(a + y * .052, z * .266, .024), p(a + y * .151, b, .029), GOLD);
            }
        }
    }
    box({-.13, 0, 0}, {.036, .23, .26}, BRONZE);
    ball({-.167, 0, 0}, {.095, .118, .117}, GOLD, d ? 16 : 5);
}
V mirror(V p) {
    return V(-p.x, p.y, p.z);
}
void greave(int d, V hip, V knee, V ankle, float pitch, float side) {
    int n = d >= 2 ? 18 : d ? 8 : 5;
    cone(hip, knee, .117, .082, LINEN, n);
    ball(knee, V(.091, .098, .094), BRONZE, n);
    V v = normalize(knee - ankle);
    cone(ankle - .025f * v, knee, .061, .083, INK, n);
    {
        Scope boot;
        scaleBy({-1, 1, 1});
        V a = mirror(ankle) - Y * .045f;
        a.y = max(a.y, brit::footFloor(pitch));
        brit::shoe(d == 2 ? 3 : d, a, pitch);
    }
    for (float f : {.09f, .73f}) {
        V a = glm::mix(ankle, knee, f);
        cone(a, a + .038f * v, .077f + .026f * f, .079f + .026f * f, BRONZE, n);
    }
    if (d) {
        cone(ankle + .075f * v, knee - .094f * v, .069, .098, GOLD, n);
        V h = normalize(cross(Z, v));
        rod(ankle + h * .065f, knee + h * .093f, .012, BRONZE, 6);
        if (d > 1)
            for (int i = 0; i < 6; i++) {
                V a = glm::mix(ankle, knee, .127f + i * .105f) + side * (.076f + .0042f * i) * Z;
                ball(a, V(.008), BRONZE, 7);
            }
    }
}
void drape(int d, float moving, float life, float impact, float collapse, float kneel, float angle, V hips) {
    int n = d == 2 ? 42 : d ? 12 : 5, m = d == 2 ? 32 : d ? 9 : 4;
    auto cloth = [&](float a, float v) {
        float u = a * 2 - 1, wave = sin(10 * v - life + 3 * u), fold = sin(21 * u + v * 4 + .5 * wave);
        V q(.08 + .102 * (1 - u * u) + (.038 + .028 * v) * fold + (.44 + .65 * moving + .22 * impact) * v +
                .086 * wave * v,
            .566f - v * (1.17 - .44 * moving) + .126 * wave * v + .036 * fold - .048 * abs(u),
            u * (.27f + .255f * v) + .166f * v * sin(6 * v - life));
        V home = hips + brit::turn(q, angle);
        V flat = hips + V(.50f - .84f * v, .058f - hips.y + .039f * fold + .026f * wave,
                          u * (.33f + .201f * v) + .18f * v);
        home = glm::mix(home, flat, collapse);
        home.y = max(.028f + .016f * fold, home.y);
        return home;
    };
    V row[48], a, b;
    for (int j = 0; j <= m; j++)
        for (int i = 0; i <= n; i++) {
            V p = cloth(float(i) / n, float(j) / m);
            if (i && j)
                quad(b, row[i], p, a, (j == m - 1 && d == 2) ? GOLD : ((i % 11) == 1 || i == n) ? WINE : RED);
            if (j)
                b = row[i];
            row[i] = a = p;
        }
}
void breast(int d, float life, float swing, int trim) {
    int n = d == 2 ? 24 : d ? 10 : 5;
    {
        Scope suit;
        scaleBy({.82, 1, 1});
        cone({0, -.035, 0}, {0, .44, 0}, .18, .237, trim, n);
        ball({0, .414, 0}, {.249, .175, .273}, trim, n);
        if (d)
            for (int i = 0; i < 5; i++) {
                float y = .012f + .054f * i;
                cone(Y * y, Y * (y + .052f), .198 + i * .011, .185 + i * .012, i ? trim : WOOD, n);
                rod(Y * y, Y * (y + .012f), .201 + i * .011, i ? BRONZE : GOLD, n);
            }
    }
    cone(.44f * Y, .725f * Y, .118, .089, INK, n);
    ball({0, .557, 0}, {.172, .087, .236}, WINE, n);
    if (d == 2) {
        for (int j : {-1, 1}) {
            for (int i = 0; i < 7; i++) {
                float k = i / 6.f;
                V a(-.135 + .095 * k, .514 + .031 * k, j * (.21 - .018 * k));
                V b(-.024 + .039 * k, .606 + .024 * k, j * (.204 - .021 * k));
                V c(.198 + .024 * k, .552 - .078 * k, j * (.236 - .019 * k));
                cone(a, b, .023, .031, i % 3 ? WINE : RED, 10);
                cone(b, c, .031, .026, i % 3 ? RED : WINE, 10);
            }
            ball({-.113, .535, .197 * j}, V(.048), GOLD, 12);
            for (int i = 0; i < 10; i++) {
                float f = i * .1f;
                V a(-.21 + .044 * f, .446 - .021 * f, .182 * f * j);
                cone(a, a + V(.035, .048 - .144 * f, .063 * j), .021, .002, BRONZE, 8);
            }
        }
        ball({-.214, .443, 0}, V(.017, .046, .046), BRONZE, 18);
        ball({-.229, .443, 0}, V(.013, .027, .027), GOLD, 14);
    }
    ball({-.171, .034, 0}, V(.026, .058, .054), GOLD, d ? 10 : 5);
    int count = d == 2 ? 22 : d ? 16 : 9;
    for (int i = 0; i < count; i++) {
        float a = TAU * i / count, w = .482f * TAU / count;
        Scope panel({0, 0, 0}, a);
        float k = max(0.f, cos(a) * swing * sin(a * 2) + .19f * sin(life * 1.7f + i));
        V b(.193, 0, -w * .2), c(.193, 0, w * .2), e(.267 + .12 * k, -.316 + .108 * k, w * .278),
            h(e.x, e.y, -w * .278);
        quad(b, c, e, h, i % 2 ? WINE : BRONZE);
        if (d) {
            rod(e, h, .011, GOLD, 4);
            if (d == 2)
                ball((e + h) * .5f + .032f * Y, V(.009), GOLD, 6);
        }
    }
}
void arm(int d, V shoulder, V hand, V axis, float sign, bool open, float drop, int trim) {
    V elbow = brit::joint(shoulder, hand, .343, V(.25, -.78, sign * .59));
    V u = normalize(hand - elbow), wrist = hand - u * .072f;
    int n = d == 2 ? 18 : d ? 9 : 5;
    cone(shoulder, elbow, .102, .074, INK, n);
    ball(elbow, V(.078), WOOD, n);
    cone(elbow, wrist, .091, .05, BRONZE, n);
    {
        Scope handspace;
        scaleBy({-1, 1, 1});
        brit::handForm(d == 2 ? 3 : d, mirror(hand), mirror(wrist), sign, SKIN, mirror(axis), .24f, open);
    }
    int layers = d ? 4 : 1;
    for (int i = 0; i < layers; i++) {
        V off = glm::mix(shoulder, elbow, i * .135f);
        ball(off, V(.145 - i * .008, .119 - i * .014, .149 - i * .008), trim, n);
        if (d)
            cone(off - Y * .046f, off - Y * .029f, .145 - i * .009, .141 - i * .009, BRONZE, n);
    }
    if (d) {
        for (float k : {.065f, .19f, .77f, .91f}) {
            V p = glm::mix(elbow, wrist, k);
            rod(p, p + u * .014f, .098f - .039f * k, trim, n);
        }
        ball(shoulder + V(-.088, .048, .097 * sign), V(.035), GOLD, 9);
    }
}

// 0 watch · 1 measured walk · 2 rank · 3 run · 4 struggle · 5 colossus
// 6 gift · 7 fall · 8 thrown to a knee · 9 from the knee · 10 gesture
void guardian(int d, int seed, int act, float ph, float effort) {
    if (act == 5) {
        colossus(d, seed, act, ph, effort);
        return;
    }
    bool moving = act == 1 || act == 3, running = act == 3, fight = act == 4, gift = act == 6;
    bool roman = seed >= 1000, rank = act == 1 || act == 2 || act == 3;
    float f = act == 7 ? sat(effort) : 0, e = sat(effort);
    float drop = ramp((f - .09f) / .7f), sink = ramp((f - .31f) / .56f),
          bounce = ramp((f - .74f) / .11f) - ramp((f - .85f) / .15f);
    float winded = act == 8 ? e : act == 9 ? 1 - e : 0;
    float kneel = gift ? 1 : winded;
    float blow = fight ? e : 0, recoil = act == 2 ? e : fight ? sat(-ph) : 0;
    float life = (t * 4.48f + .79f * seed) * (1 - ramp(f));
    if (act == 7)
        life = 4.48f * (t - .81f * f) + .79f * seed;
    int trim = roman ? STEEL : GOLD;
    auto gait = mocap::sample(ph, running);
    float turn = moving ? -gait.yaw : fight ? .30f * blow - .17f : .03f * sin(.58 * life);
    float lean = moving ? gait.lean : .018f + .009f * sin(life);
    lean += .123f * blow - .45f * recoil - 1.58f * sink + .135f * bounce + .23f * sin(PI * drop) +
            winded * .86f + .086f * kneel;
    V hips = moving ? mirror(gait.hips) : V(0, .943f + .006f * sin(life * .64f), 0);
    hips += V(-.15f * blow + .128f * recoil + .45f * drop - .13f * kneel,
              -.098f * recoil - (fight ? .11f : 0.f) - .075f * blow - .734f * drop + .021f * bounce -
                  .413f * kneel,
              .04f * drop);
    for (float side : {1.f, -1.f}) {
        V hip = hips + Z * (side * .096f);
        float pitch = 0;
        V ankle(-side * (fight ? .361f : rank ? .221f : .137f), .128, .14 * side);
        ankle += V(drop * (side > 0 ? -.20f : .052f), -.027f * drop, side * .139f * drop);
        pitch += drop * (.91f + .17f * side);
        ankle = glm::mix(ankle, V(side > 0 ? -.545f : .39f, .128, .17f * side), kneel);
        V knee = brit::joint(hip, ankle, .451, V(-1, .04, .12 * side + .73 * side * drop));
        knee = glm::mix(knee, V(side > 0 ? -.566f : -.068f, side > 0 ? .529f : .109f, .161 * side), kneel);
        if (moving) {
            auto leg = gait.leg(side);
            hip = mirror(leg.hip);
            ankle = mirror(leg.ankle);
            knee = mirror(leg.knee);
            pitch = leg.pitch;
        }
        greave(d, hip, knee, ankle, pitch, side);
    }
    drape(d, moving ? (running ? 1 : .4) : 0, life, recoil, sink, kneel, lean, hips);
    Scope body(hips);
    rotate(lean, Z);
    rotate(turn, Y);
    rotate(moving ? gait.roll : .09f * drop, X);
    breast(d, life, moving ? gait.swing : 0, trim);
    {
        float yaw = act == 0 ? ph : gift ? .22f : turn * -.7f + .026f * sin(.79 * life) + .32f * drop;
        Scope head({-.011, .788, 0}, yaw);
        rotate((gift       ? .35f - .24f * e
                : act == 0 ? .19f - .29f * e
                           : .024f) +
                   .12f * recoil + .14f * drop - .48f * lean * (1 - sink),
               Z);
        helm(d, false, life);
        if (d == 2)
            for (float j : {1.f, -1.f}) {
                ball({-.126, -.001, .058 * j}, {.012, .006, .019}, BRONZE, 14);
                ball({-.138, .001, .058 * j}, {.0024, .0025, .003}, GLOW, 8);
            }
    }
    for (float j : {1.f, -1.f}) {
        V shoulder(0, .476, .243 * j);
        V hand(-.117 - .055 * sin(.61 * life), -.098, .322 * j);
        V axis(0);
        bool board = j > 0 && (rank || fight || act == 7 || act == 8 || act == 9);
        if (moving)
            hand += V(-.205 * gait.swing * j, .118f * abs(gait.swing), 0);
        if (board) {
            hand = {-.414 - .091 * blow + .103 * recoil, .204f + .081f * recoil + .044f * sin(ph) * moving,
                    .191f + .2f * blow};
            axis = Y;
        } else if (fight) {
            hand = glm::mix(V(-.081, .711, -.313), V(-.514, .703f - .193f * ph, .141), blow);
            hand += V(-.1, .188, .024) * sin(PI * blow);
            axis = normalize(V(.26 - .93 * blow, 1 - .56 * blow - .29 * ph, .09));
        } else if (rank) {
            hand = V(-.183 - (moving ? .117f * gait.swing : 0), .108 + .106 * recoil, -.314);
            axis = normalize(V(-.226 - .097 * sin(life * .4), .92, 0));
        } else if (gift && j > 0) {
            hand = glm::mix(hand, V(-.583, .465, .064), ramp(e * 1.56f));
        } else if (act == 10 && j > 0) {
            hand = glm::mix(hand, V(-.424, .879, .27), ramp(e));
        }
        if (drop > 0)
            hand = glm::mix(hand, V(j > 0 ? -.203f : -.117f, j > 0 ? .13f : .756f, .494 * j), drop);
        if (winded > 0)
            hand = glm::mix(hand, V(-.609, .14, .29 * j), winded);
        arm(d, shoulder, hand, axis, j, gift && j > 0, drop, trim);
        if (board) {
            Scope shield(hand + V(-.071, .01, .023));
            rotate(-lean * .75f - .065f * recoil - .48f * drop, Z);
            rotate(.44f + .66f * blow + .12f * recoil + .094f * winded + .17f * drop, Y);
            rotate(.13f * drop, X);
            if (roman)
                standardBoard(d, seed);
            else
                disk(V(0), d, 0, false);
        } else if (fight) {
            V a = normalize(cross(axis, Z)), base = hand + axis * .12f, tip = base + .72f * axis;
            rod(hand - .137f * axis, base, .021, WOOD, 9);
            rod(base - .109f * a, base + .109f * a, .017, GOLD, 8);
            ball(hand - .146f * axis, V(.036), GOLD, 9);
            for (float m : {1.f, -1.f})
                for (float n : {1.f, -1.f})
                    tri(base + .036f * m * a, base + .017f * n * Z, tip, n == m ? WHITE : STEEL);
        } else if (rank) {
            float h = roman ? 1.02f : 1.57f;
            rod(hand - axis * .775f, hand + axis * h, .015f, WOOD, d ? 7 : 4);
            cone(hand + axis * h, hand + axis * (h + .174f), .036, 0, STEEL, 6);
            rod(hand + axis * (h - .04f), hand + axis * h, .022, GOLD, 5);
        }
    }
}
} // namespace aster
