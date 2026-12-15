#pragma once
#include "harbour.hpp"
namespace bridge {
constexpr V X(1, 0, 0), Y(0, 1, 0), Z(0, 0, 1);
constexpr float waterline = 0, quay = 1.24f, impact = 3.8f, duration = 4.2f;
inline float height(float x) {
    return quay + 1.70f * sin(PI * std::clamp(x / 24.f, 0.f, 1.f));
}
// The shore faces share the ferry team's waterline and stay open for mooring.
void land(int detail = 1) {
    int saved = civ::lod;
    civ::lod = detail ? 1 : 0;
    for (float s : {-1.f, 1.f}) {
        Scope bank({s < 0 ? 0 : 24, 0, 0});
        scaleBy({s, 1, 1});
        // Small paving runs keep near-plane clipping stable during the crane move.
        for (int i = -17; i < 17; i++) {
            for (int j = 0; j < 15; j++) {
                float x = 6.038f + 12.f * j;
                box({x, -2.414, i * 12 + 6}, {12, 7.25, 12}, GREY);
                box({x, 1.201, i * 12 + 6}, {12, .062, 12}, STONE);
            }
        }
        for (int i = -47; i <= 47; i++) {
            float z = i * 2.22f;
            int stone = i % 4 ? STONE : WHITE;
            box({.486, .941, z}, {.972, .598, 2.205}, stone);
            box({.561, .386, z + 1.11}, {1.118, .478, 2.207}, i % 5 ? GREY : STONE);
            box({.513, .758, z}, {1.024, .098, 2.218}, WHITE);
            if (abs(i) % 4 == 1) {
                box({.003, .543, z}, {.011, .287, .287}, BRONZE);
                for (int q = 0; q < 12; q++) {
                    float a = q * PI / 6.f, b = (q + 1) * PI / 6.f;
                    rod({-.034, .45 + .139 * cos(a), z + .139 * sin(a)},
                        {-.034, .45 + .139 * cos(b), z + .139 * sin(b)}, .028, INK, 5);
                }
            }
            if (detail && abs(i) < 26)
                for (int j = 0; j < 10; j++) {
                    float x = .99 + j * 1.173;
                    V p(x, 1.24, z + (j % 2) * 1.11);
                    quad(p, p + 1.154f * X, p + 1.154f * X + 2.198f * Z, p + 2.198f * Z,
                         rnd(j * 931 + i) < .14f ? WHITE : STONE);
                }
        }
        for (int sign : {-1, 1}) {
            civ::obelisk({8, quay, 6.8 * sign}, 9, civ::seaFace);
            for (int k = 0; k < 5; k++) {
                float z = sign * (11.5f + 8.8f * k);
                civ::column({8, quay, z}, 6.26, .53, detail ? 12 : 6, detail);
                box({8, 7.703, z}, {1.66, .53, 1.66}, WHITE);
                civ::ring({8, 7.967, z}, .45, .22, .49, GOLD, 9);
                if (detail)
                    civ::cypress(10, quay, z + 1.918, 6.9 + 2 * rnd(k + sign * 19), k + 84);
            }
        }
    }
    {
        Scope city({24, quay, 0});
        civ::gate();
        civ::curtain();
        civ::heights();
        civ::insulae();
    }
    {
        Scope aqueduct({46, quay, -28});
        civ::aqueduct();
    }
    civ::arcade({-29, quay, -27}, 9, 5.1, 8, 0, false);
    civ::pharos({-18, quay, -22}, 33, .14);
    civ::house({-32, quay, 22}, 19, 15, 12, 14, 0);
    if (detail)
        port::mountains();
    civ::lod = saved;
}
void pennant(V root, float n, int d) {
    Scope base(root);
    box({0, .174, 0}, {.594, .349, .594}, WHITE);
    civ::ring({0, .35, 0}, .23, .128, .452, BRONZE, 8);
    rod(Y * .762f, Y * 5.056f, .049, BRONZE, 8);
    for (float y : {.93f, 3.17f, 4.98f})
        rod(Y * y, Y * (y + .104f), .079, GOLD, 8);
    ball(Y * 5.23f, {.109, .146, .109}, GOLD, 9);
    auto cloth = [&](float a, float b) {
        float p = 7 * a - 4.97f * t + 1.34f * b + n;
        return V(.036 + 2.823 * a - .488 * b * a * abs(1 - 2 * b),
                 4.94 - 1.47 * b + .139 * a * sin(p - 1.7) - .122 * a,
                 .119 * a + .202 * sin(p) * a + .062 * sin(p * 2.21f) * a);
    };
    int m = d ? 26 : 9;
    for (int i = 0; i < m; i++)
        for (int j = 0; j < 12; j++) {
            float a = float(i) / m, b = float(j) / 12, c = (i + 1.f) / m, e = (j + 1.f) / 12;
            int ink = (abs(a - .336) < .066 || j == 5 || j == 6) ? WHITE
                      : (i == m - 1 || !j || j == 11)            ? GOLD
                                                                 : NAVY;
            quad(cloth(a, b), cloth(c, b), cloth(c, e), cloth(a, e), ink);
        }
}
// A stone travels with its moulding and its gilding. Stagger the moment
// when each piece comes free, then let the pieces rotate about their own centres.
struct Piece {
    Scope base;
    bool sunk = false;
    Piece(V p, float dt, int seed, float lift = 1) : base() {
        float r = abs(p.x - 12);
        if (r > 3.68f || dt <= 0)
            return;
        float age = dt - .132f * r - .108f * rnd(seed) - .028f * abs(p.z);
        if (age <= 0)
            return;
        float v = (.7f + 3.98f * rnd(seed + 332)) * expf(-.39f * r) * lift;
        float y = v * age - 4.905f * age * age;
        if (p.y + y < -2) {
            sunk = true;
            return;
        }
        V shift = V((12 - p.x) * .29f + 1.45f * (rnd(seed + 75) - .5f), 0,
                    .51f * p.z + 2.19f * (rnd(seed + 17) - .5f)) *
                  age;
        model = glm::translate(model, p + shift + y * Y);
        rotate(age * (rnd(seed + 87) - .5f) * 3.98f, X);
        rotate(age * (.9f * std::copysign(1.f, p.x - 12) + 3.1f * (rnd(seed + 61) - .5f)), Z);
        rotate(age * (rnd(seed + 12) - .5f) * 2.93f, Y);
        model = glm::translate(model, -p);
    }
};
void block(V a, V b, V c, V e, float depth, int material) {
    V off = depth * Z;
    quad(a, b, c, e, material);
    quad(a - off, b - off, c - off, e - off, material);
    quad(a, b, b - off, a - off, GREY);
    quad(c, e, e - off, c - off, WHITE);
    quad(a, e, e - off, a - off, STONE);
    quad(b, c, c - off, b - off, STONE);
}
void arch(float xc, float dt, int detail) {
    int sectors = 21;
    float crown = xc == 12 ? 2.03f : 1.205f;
    auto arc = [&](float a, float z) { return V(xc + 3.516 * cos(a), .114 + crown * sin(a), z); };
    for (int i = 0; i < sectors; i++) {
        float a = PI * i / sectors, b = PI * (i + 1) / sectors;
        for (int lane = 0; lane < 4; lane++) {
            float z = 1.423f * (lane - 1);
            V p = arc(a, z), q = arc(b, z), r(q.x, height(q.x) - .22, z), s(p.x, height(p.x) - .22, z);
            V center = (p + q + r + s) * .25f - Z * .7115f;
            Piece chisel(center, dt, i + lane * 113, .647f);
            if (chisel.sunk)
                continue;
            block(p, q, r, s, 1.423, i % 3 ? STONE : WHITE);
            if (lane == 0 || lane == 3) {
                float sign = lane == 0 ? -1 : 1;
                V side = Z * (sign < 0 ? -1.437f : .014f);
                V lipA = arc(a + .003, z) + side, lipB = arc(b - .003, z) + side;
                V upperA = lipA + V(.266 * cos(a), .298 * sin(a), 0),
                  upperB = lipB + V(.266 * cos(b), .298 * sin(b), 0);
                block(lipA + Z * .047f, lipB + Z * .047f, upperB + Z * .047f, upperA + Z * .047f, .094,
                      i % 4 ? WHITE : LINEN);
                rod(upperA + .041f * Z * sign, upperB + .041f * Z * sign, .033, BRONZE, 6);
                if (detail)
                    rod(lipA + .041f * Z * sign, lipB + .041f * Z * sign, .025, WHITE, 6);
            }
        }
    }
}
void medal(V p, float r, int detail) {
    Scope badge(p);
    rod(V(0), .071f * Z, r, BRONZE, detail ? 32 : 12);
    civ::disk(0, 0, .074, r * .89f, NAVY, 24);
    civ::sun({0, 0, .08}, r * .88f, 20);
    if (detail)
        for (int i = 0; i < 24; i++)
            ball(civ::arc(i * TAU / 24.f, r * .934f, .078f), V(.018f), GOLD, 6);
}
void roadway(float dt, int detail) {
    for (int i = 0; i < 36; i++) {
        float a = i * 2.f / 3.f, b = a + 2.f / 3.f, x = (a + b) * .5f;
        float ya = height(a), yb = height(b), y = height(x);
        for (int j = 0; j < 6; j++) {
            float z = (j - 2) * .969f;
            Piece plank({x, y - .121, z - .487}, dt, 154 + i * 273 + j, 1.28f);
            if (plank.sunk)
                continue;
            block({a, ya - .252, z}, {b, yb - .252, z}, {b, yb, z}, {a, ya, z}, .97f, WHITE);
            if (detail) {
                V p(a + .009, ya + .002, z - .011), v(.647, yb - ya, 0);
                quad(p, p + v, p + v - .944f * Z, p - .944f * Z, rnd(i * 113 + j) < .18f ? WHITE : STONE);
            }
        }
        for (float sign : {-1.f, 1.f}) {
            Piece rail({x, y + .26, 2.876 * sign}, dt, 741 + i * 67 + int(sign), 1.07);
            if (rail.sunk)
                continue;
            Scope local({x, y, 2.876 * sign});
            rotate(atan2f(yb - ya, b - a), Z);
            box({0, -.091, 0}, {.691, .218, .518}, WHITE);
            box({0, -.198, 0}, {.694, .057, .541}, GOLD);
            if (i % 3 == 0) {
                box({0, .357, 0}, {.402, .709, .371}, WHITE);
                box({0, .402, .189 * sign}, {.238, .409, .026}, STONE);
                if (detail)
                    civ::sun({0, .411, .218 * sign}, .134, 10);
            } else
                for (float x0 : {-.158f, .158f}) {
                    civ::ring({x0, 0, 0}, .092, .057, .245, WHITE, 7);
                    civ::ring({x0, .245, 0}, .057, .116, .138, WHITE, 7);
                    civ::ring({x0, .383, 0}, .116, .062, .251, STONE, 7);
                    if (detail)
                        civ::ring({x0, .122, 0}, .092, .092, .045, GOLD, 7);
                }
            box({0, .677, 0}, {.69, .174, .389}, WHITE);
            box({0, .621, 0}, {.69, .04, .423}, STONE);
        }
    }
}
void masonry(float dt, int d) {
    for (float x : {0.f, 8.f, 16.f, 24.f}) {
        float h = height(x);
        box({x, h * .5f - .612f, 0}, {1.043, h + .816, 5.87}, STONE);
        for (float s : {-1.f, 1.f}) {
            Scope face({x, 0, 2.912 * s}, s < 0 ? PI : 0);
            for (int j = 0; j < 5; j++) {
                float y = h * j * .2f;
                box({0, y + .088, 0}, {1.225, .235, .479}, j ? WHITE : GREY);
                box({0, y + .262, 0}, {1.132, .275, .454}, STONE);
            }
            if (x == 8 || x == 16) {
                medal({0, h * .544, .238}, .537, d);
                box({0, h + .363, 0}, {.703, .89, .64}, WHITE);
                civ::ring({0, h + .765, 0}, .341, .173, .475, GOLD, 9);
                ball({0, h + 1.279, 0}, V(.169), BRONZE, 8);
            } else
                pennant({0, h, 0}, s * 2 + x, d);
        }
    }
    for (float c : {4.f, 12.f, 20.f})
        arch(c, dt, d);
    roadway(dt, d);
    for (float sign : {-1.f, 1.f}) {
        V center(12, 2.909, sign * 2.98f);
        Piece key(center, dt, 19 + int(sign), .89f);
        if (!key.sunk) {
            Scope face(center, sign < 0 ? PI : 0);
            box({0, .041, -.035}, {1.113, 1.128, .264}, WHITE);
            medal({0, 0, .091}, .533, d);
        }
    }
}
void fleck(V p, float r, float spin, int ink) {
    V a = p + r * V(cos(spin), sin(spin), .06), b = p + r * V(-cos(spin), -sin(spin), -.18),
      c = p + r * V(sin(spin) * .79, -cos(spin) * .79, .27),
      e = p - r * V(sin(spin) * .23, -cos(spin) * .23, .61);
    tri(a, b, c, ink);
    tri(b, c, e, ink);
    tri(a, c, e, STONE);
    tri(a, b, e, GREY);
}
void rubble(float dt) {
    // Jagged, weathered breaks at the two surviving piers.
    if (dt < .40)
        return;
    float reveal = ramp((dt - .40f) / .64f);
    for (float s : {-1.f, 1.f}) {
        for (int j = 0; j < 7; j++)
            for (int i = 0; i < 14; i++) {
                int id = j * 338 + i * 23 + int(s);
                float h = j * .348f + .217f;
                V p(12 + s * (3.478 - .099 * rnd(id)), h, -2.801f + i * .424f);
                float r = .083f + .252f * rnd(id + 94);
                fleck(p, r * reveal, rnd(id + 8) * 6, i % 4 ? GREY : STONE);
            }
        for (int j = 0; j < 145; j++) {
            int seed = int(s) * 319 + j;
            float dist = 3.587f + 2.02f * powf(rnd(seed + 3191), 2.82f);
            float x = 12 + s * dist, z = 5.41f * (rnd(seed + 34) - .5f);
            float size = (.012f + .195f * rnd(seed + 78)) / (1 + .97f * (dist - 3.585));
            fleck({x, height(x) + .12 * size, z}, size * reveal, 17.21f * j, j % 3 ? GREY : WHITE);
        }
        for (float z : {-2.85f, 2.85f}) {
            Scope fragment({12 + s * 3.635, height(12 + s * 3.635) + .043f, z});
            rotate(s * .39, Z);
            rotate(.41, X);
            box(V(0), {.514, .223, .283}, WHITE);
        }
    }
}
void foam(V root, float age, float scale, int seed) {
    if (age <= 0 || age > 2.68f)
        return;
    float swell = 1 - expf(-5 * age);
    float radius = (.52f + 2.32f * age) * scale;
    int n = 40;
    for (int j = 0; j < n; j++) {
        float a = j * TAU / n, b = (j + 1) * TAU / n;
        auto lip = [&](float angle, float r) {
            V p = root + r * (1 + .075f * sin(angle * 9 + seed)) * V(cos(angle), 0, sin(angle));
            p.y = ocean::height(p) + .038f + .022f * sin(8 * angle + 7 * t);
            return p;
        };
        if (rnd(j + seed + 23) < 1.f - age * .48f) {
            float width = (.012f + .093f * rnd(seed - j)) * scale * expf(-age * .82f);
            quad(lip(a, radius), lip(b, radius), lip(b, radius - width), lip(a, radius - width),
                 j % 2 ? STONE : GREY);
        }
        if (age > 1.12f)
            continue;
        float liftage = age * 1.18f;
        auto edge = [&](float angle, float v) {
            V dir(cos(angle), 0, sin(angle));
            float strength = .62f + .23f * sin(5 * angle + seed) + .32f * cos(9 * angle + seed);
            float y = liftage * (6.41f - 5.86f * liftage) * swell * strength;
            return root + dir * ((.46f + age * .865f + v * v * .442f) * scale) + Y * (v * y * scale);
        };
        if (liftage < 1.1f) {
            for (int k = 0; k < 3; k++) {
                float u = k / 3.f, v = (k + 1.f) / 3.f;
                quad(edge(a, u), edge(b, u), edge(b, v), edge(a, v), k == 2 ? WHITE : (j % 4 ? STEEL : GREY));
            }
        }
    }
    for (int i = 0; i < 68; i++) {
        int n = seed + 37 * i;
        float a = TAU * rnd(n), r = .18f + rnd(643 + n) * 2.44f;
        float start = age - .215f * rnd(79 + n);
        if (start < 0)
            continue;
        V p = root + start * V(r * cos(a), scale * (1.71 + 5.64 * rnd(360 + n)), r * sin(a)) -
              Y * (4.905f * start * start);
        if (p.y <= .02f)
            continue;
        float w = .014f + .069f * rnd(n + 53);
        tri(p - X * w, p + w * Y * 1.8f, p + w * Z, i % 4 ? WHITE : GLOW);
    }
}
void effects(float dt, int d) {
    using namespace press;
    // Gold flash, drifting mortar, then a second wave of spray from the falling stone.
    flash = max(flash, 1.54f * expf(-11.7f * dt));
    V center(12, 2.85, .08);
    for (int j = 0; j < 92; j++) {
        float age = dt - rnd(228 + j) * .235f;
        if (age <= 0)
            continue;
        float a = TAU * rnd(97 + j), f = 1 - expf(-3 * age);
        V p = center + V(cos(a) * 3.82 * f + 1.56 * age, (1.23 + 4.28 * rnd(j + 813)) * f + .758 * age,
                         sin(a) * 3.49 * f);
        float heat = expf(-4.69f * age);
        V shade = glm::mix(V(39, 37, 37), V(189, 171, 138), rnd(34 + j));
        V color = glm::mix(shade, V(461, 236, 58), heat);
        float fade = expf(-.71f * age) * (1 - ramp((age - 2.91f) / 1.031f));
        clouds.push_back({p, .48f + (.69f + 1.03f * rnd(135 + j)) * f, .89f * fade, color});
    }
    if (dt < .51f)
        for (int i = 0; i < 55; i++) {
            float life = 1 - dt / .51f, r = .16f + .472f * rnd(i);
            V p = center + (1 - life) * V(6 * (rnd(i + 731) - .5), 7 * rnd(i + 78), 4 * (rnd(i + 6) - .5));
            clouds.push_back({p, r * (.68f + life), life, V(450, 223, 58)});
            if (i % 4 == 0)
                clouds.push_back({p, r * life * .81f, 1.8f, V(507, 342, 137)});
        }
    for (int i = 0; i < (d ? 738 : 310); i++) {
        int h = 37 * i + 1237;
        float a = TAU * rnd(h), r = 1.08f + 4.19f * rnd(h + 3);
        float age = dt - .261f * rnd(h + 72);
        if (age <= 0)
            continue;
        V v(r * cos(a), .051f + 10.84f * rnd(h + 94), r * sin(a));
        V p = center + v * age - Y * (4.905f * age * age);
        float size = (.015f + .219f * powf(rnd(h + 13), 4));
        if (p.y > .03f && p.x > 6 && p.x < 18) {
            fleck(p, size, age * (1 + 9 * rnd(h + 1)) + i,
                  i % 8 == 0 && age < .481 ? GLOW
                  : i % 4                  ? STONE
                                           : GREY);
            if (i % 7 == 0 && age < 1.42f)
                clouds.push_back({p - .037f * v, size * 1.45f, .43f, V(66, 56, 40)});
        }
    }
    auto previous = ocean::sea;
    ocean::sea = {false, false, 0, 0, {24, 0, 0}};
    for (int j = 0; j < 25; j++) {
        float delay = .664f + .798f * rnd(43 + j);
        float a = (j % 2) ? 1 : -1;
        V p(12 + 5.41 * (rnd(j + 342) - .5), .041, a * (.41 + 3.72 * rnd(j)));
        float age = dt - delay, mag = .54f + .633f * rnd(j + 62);
        foam(p, age, mag, 139 * j);
        if (age > 0 && age < 1.85f)
            clouds.push_back({p + Y * (.342f + .671f * age), mag * (1.84f + age * .38f), .78f * expf(-age),
                              V(231, 216, 177)});
    }
    ocean::sea = previous;
}

void span(float u, int detail = 1) {
    float dt = duration * sat(u);
    masonry(dt, detail);
    rubble(dt);
    if (dt > 0 && dt < duration)
        effects(dt, detail);
}
void men(float u) {
    for (int direction : {-1, 1}) {
        float side = direction;
        for (int row = 0; row < 7; row++)
            for (int lane = -1; lane <= 1; lane++) {
                int seed = 1057 + direction * 31 + row * 8 + lane;
                float stop = 3.91f + .141f * rnd(seed + 111) + row * .082f;
                float advance = min(u, stop);
                float stride = 2.338f + .433f * rnd(seed + 47);
                float travel = stride * advance;
                float target =
                    12 + side * (4.53f + 1.126f * row + .292f * rnd(seed + 65) + .197f * abs(lane));
                float reaction = ramp((u - stop) / .19f) * (1 - .73f * ramp((u - stop - .31f) / .84f));
                float x = target + side * (stride * stop - travel + .184f * reaction);
                Scope step({x, height(x), lane * 1.27 + .29 * (rnd(seed + 7) - .5)}, side < 0 ? PI : 0,
                           .995f + .034f * rnd(seed));
                aster::guardian(row < 2 ? 1 : 0, seed, u < stop ? 3 : 2,
                                mocap::phase(travel, 2.09) + rnd(seed) * TAU, reaction);
            }
    }
}
void cut(float u) {
    using namespace press;
    float hit = u - impact, beat = sat(hit / duration);
    float response = hit < 0 ? 0 : expf(-2.444f * hit);
    if (u < 2.46f) {
        float k = u / 2.46f;
        camera({-9.13 + 5.81 * k, 8.4 - 1.91 * k, 27.6 - 2.3 * k}, {12, 4.1 - .65 * k, 0}, 30.2, 38, 34, 76,
               {.331, .206, .156});
    } else if (u < 5.67f) {
        float k = (u - 2.46f) / 3.21f, shift = ramp((hit + .125f) / 1.45f);
        V eye(16.8 - 4.09 * k, 2.61 - .69 * k, 14.94 + 3.79 * shift);
        V aim(12, 2.91 + .441 * shift, 0);
        eye += response * V(.218 * sin(88 * hit), .247 * sin(57 * hit), -.21 * cos(119 * hit));
        camera(eye, aim, 34.7f - 6.2f * shift, 24, 20, 55, {.375, .146, .231});
        roll(.015f * sin(64 * hit) * response);
    } else {
        float k = (u - 5.67f) / 2.33f;
        camera({3.12 - 1.31 * k, 12.37 + 5.43 * k, 19.44 + 4.31 * k}, {12, 1.026, -.61}, 34.92, 32, 39, 60,
               {-1, -1, -1});
    }
    sun = normalize(V(-.502, .701, .447));
    lightX = normalize(cross(Y, sun));
    lightY = cross(sun, lightX);
    land(1);
    span(beat, 1);
    men(u);
    ocean::water(false, {24, 0, 0});
}

} // namespace bridge
