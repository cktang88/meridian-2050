#pragma once
#include "city.hpp"

namespace civ {
namespace valley {
// World units are metres. The decumanus runs east from the port and the
// cardo crosses it at the forum. A branch of the river divides the north bank.
constexpr float bed = -.082f;
static void plot(float x, float y, float z, float w, float d, int ink) {
    quad({x - w / 2, y, z - d / 2}, {x - w / 2, y, z + d / 2}, {x + w / 2, y, z + d / 2},
         {x + w / 2, y, z - d / 2}, ink);
}
static void ridge(int n, int side, float depth, float height, float shift) {
    auto point = [&](int i, int row) {
        float x = -48.f + i * 20.7f, r = row / 9.f;
        float j = i * .12f + n * 44.1f;
        float crag = 1.08f * noise(j * .55f, 19.2f) + .51f * noise(j * 1.7f, 113.f) +
                     .32f * noise(j * 4.23f, 1.88f) + .13f * rnd(n + 59 * i);
        float y = height * crag * powf(r, 1.27f) + .37f * height * r * noise(j * 2, row * .49f) +
                  r * height * .062f * rnd(n * 813 + i * 203 + row) - 6.f;
        float lip = shift + depth * (r + .13f * noise(i * .13f, n * 2.67f)) +
                    .12f * depth * r * rnd(31 * n + row * 92 + i);
        if (side == 0)
            return V(lip, y, x - 1400);
        return V(x, y, (float)side * lip);
    };
    for (int i = 0; i < 122; i++)
        for (int j = 0; j < 9; j++) {
            V a = point(i, j), b = point(i + 1, j), c = point(i + 1, j + 1), d = point(i, j + 1);
            int ink = j >= 7 && c.y > height ? WHITE : j > 4 ? GREY : NAVY;
            tri(a, b, c, ink);
            tri(a, c, d, j == 8 ? STONE : ink);
        }
}
static float channel(float x) {
    return -417.f + 22.f * sin(x * .0101f) - .036f * x + 3.f * sin(.073f * x);
}
static void ground() {
    // Separate ground panels are stable in steep, moving camera projections.
    for (int i = 0; i < 28; i++)
        for (int j = -17; j < 17; j++)
            plot(-5 + 80 * i, bed, 40 + j * 80.f, 80.1f, 80.03f, STONE);
    box({-45.6f, -1.1f, 0}, {1.4f, 2.19f, 1970}, GREY);
    for (int i = 0; i < 90; i++) {
        float x = -45.f + 20.f * i;
        V p(x, .14f, channel(x)), q(x + 20, .14f, channel(x + 20));
        V v(0, 0, 22.f + 4.f * sin(.016f * x)), w(0, 0, 22.f + 4.f * sin(.016f * (x + 20)));
        quad(p - v, p + v, q + w, q - w, NAVY);
        for (float f : {-1.f, 1.f}) {
            V a = p + v * f, b = q + w * f;
            quad(a, b, b + w * .19f * f, a + v * .19f * f, GREY);
            quad(a, b, b + w * .044f * f, a + v * .044f * f, WHITE);
        }
        for (int j = 0; j < 3; j++) {
            V a = p + v * (1.77f * rnd(i * 329 + j) - .9f);
            plot(x + 4 + 6 * j, .28f, a.z, 2.8f + .3f * j, .6f, STEEL);
        }
    }
    for (float x : {71.f, 216.f, 475.f, 749.f, 1001.f}) {
        float z = channel(x);
        box({x, 1.25f, z}, {14, 2.55f, 78}, WHITE);
        for (float f : {-1.f, 1.f}) {
            box({x + 6.7f * f, 3.31f, z}, {1.04f, 1.8f, 78}, STONE);
            for (int j = -2; j <= 2; j++)
                box({x + 6.7f * f, 2.21f, z + j * 17.f}, {2.6f, 5.63f, 3.08f}, GREY);
        }
    }
    ridge(33, -1, 290, 104, 865);
    ridge(13, -1, 548, 211, 1110);
    ridge(86, 1, 390, 157, 886);
    ridge(78, 1, 640, 264, 1130);
    ridge(15, 0, 424, 129, 1260);
    ridge(12, 0, 791, 356, 1564);
}

// A complete oval cavea, continuous galleries and three superimposed
// orders of arches. Its roof sails leave the orchestra open to sunlight.
static void arena() {
    Scope s({311, 0, 173}, -.17f);
    const int bays = 72;
    auto P = [](float a, float dr, float y) { return V((94.f + dr) * cos(a), y, (78.f + dr) * sin(a)); };
    for (int i = 0; i < bays; i++) {
        float a = TAU * i / bays, b = TAU * (i + 1) / bays, m = (a + b) * .5f;
        auto belt = [&](float d, float y, float e, float h, int ink) {
            quad(P(a, d, y), P(b, d, y), P(b, e, h), P(a, e, h), ink);
        };
        belt(-1.f, 0, -1, 44, NAVY);
        belt(1.f, 0, 1, 2, STONE);
        belt(1, 2, 0, 2, WHITE);
        for (int j = 0; j < 3; j++) {
            float y0 = j * 12.f + 1.7f;
            V p = P(m, 0, y0);
            float bay = length(P(b, 0, 0) - P(a, 0, 0));
            float yaw = atan2f(cos(m) * 78.f, sin(m) * 94.f);
            Scope f(p, yaw);
            box({bay * .5f, 5.91f, 0}, {bay * .31f, 11.85f, 1.93f}, STONE);
            span(0, 6.1f, bay * .348f, 10.95f, 1.4f, 5, 0, false);
            column({bay * .5f, 0, 1.12f}, 10.85f, .58f, 5, -1);
            box({0, 11.43f, 0}, {bay + .15f, 1.22f, 3.19f}, WHITE);
        }
        belt(0, 37.65f, 0, 44.8f, STONE);
        belt(.77f, 44.54f, .77f, 45.83f, WHITE);
        belt(.77f, 45.83f, -7.f, 45.83f, WHITE);
        belt(-7, 45.83f, -7, 39.8f, GREY);
        belt(-7, 39.8f, -52, 4.f, STONE);
        belt(-52, 4.f, -52, 0, BRONZE);
        for (int j = 0; j < 15; j++) {
            float d = -7 - j * 3.f, y = 39.8f - j * 2.38f;
            belt(d, y, d - 3, y, j % 5 ? STONE : WHITE);
            belt(d - 3, y, d - 3, y - 2.386f, GREY);
        }
        tri(P(a, -52, .09f), P(b, -52, .09f), {0, .09f, 0}, LINEN);
        // Dense spectator marks in the stands. Each occupies one bench.
        for (int j = 0; j < 15; j++)
            for (int k = 0; k < 9; k++) {
                int seed = i * 791 + j * 37 + k;
                if (rnd(seed) < .24f)
                    continue;
                float th = a + (b - a) * (k + .5f) / 9;
                V c = P(th, -8.5f - j * 3.f, 39.8f - j * 2.38f);
                int ink = seed % 4 == 0 ? RED : seed % 3 ? BRONZE : NAVY;
                V half(.326f * sin(th), 0, -.326f * cos(th));
                tri(c - half, c + half, c + V(0, 1.4f + rnd(seed + 145) * .33f, 0), ink);
            }
        if (i % 3 == 0)
            quad(P(a, -7, 40.18f), P(a + .017f, -7, 40.18f), P(a + .017f, -52, 5), P(a, -52, 5), WHITE);
        rod(P(a, 0, 44.5f), P(a, 0, 53.5f), .24f, WOOD, 4);
        if (i < 27 || i > 66) {
            int cloth = (i / 3) % 2 ? LINEN : WINE;
            quad(P(a, 0, 52), P(b, 0, 52), P(b, -13, 49), P(a, -13, 49), cloth);
            quad(P(a, -13, 49), P(b, -13, 49), P(b, -26, 48.4f), P(a, -26, 48.4f), cloth);
        }
        if (i % 5 == 0) {
            Scope f(P(m, 2.12f, 44), atan2f(cos(m), sin(m)));
            banner({0, 0, 0}, 5.22f, 17.55f, 823 + i);
        }
    }
}
static void circus() {
    Scope s({531, 0, -228});
    plot(0, .12f, 0, 456, 99, LINEN);
    for (float f : {-1.f, 1.f}) {
        // Stepped banks along both long sides.
        box({0, 9, f * 64}, {457, 18, 3.1f}, GREY);
        box({0, 18.52f, f * 64}, {458, 1.22f, 4.1f}, WHITE);
        for (int j = 0; j < 10; j++) {
            box({0, .82f * j + 1.1f, f * (44 + 2 * j)}, {457, 1.64f * j + 2, 2.03f}, j % 3 ? STONE : WHITE);
        }
        for (int j = -28; j <= 28; j++) {
            float x = j * 8.f;
            box({x, 10, f * 66}, {1.7f, 20, 3}, STONE);
            column({x, 19, f * 60.5f}, 7.3f, .71f, 6, -1);
            if (j % 6 == 0) {
                Scope cloth({x, 23, f * 67.6f}, f > 0 ? 0 : PI);
                banner({0, 0, 0}, 4.55f, 14.9f, 411 + j);
            }
        }
        box({0, 26.8f, f * 60.5f}, {457, 1.63f, 10.9f}, WINE);
        // Ceremonial boxes above the central bays.
        box({0, 18.6f, f * 65.f}, {44, 4.44f, 21.3f}, WHITE);
        for (int j = -4; j <= 4; j++)
            column({j * 4.8f, 20.8f, 57.f * f}, 12.8f, 1.16f, 6, 0);
        box({0, 34.3f, f * 65.f}, {46, 1.5f, 22}, WHITE);
        box({0, 35.62f, f * 65.f}, {43, 1.38f, 21}, WINE);
        obelisk({f * 110.f, 3.4f, 0}, 36);
    }
    box({0, 1.91f, 0}, {365, 3.71f, 10}, WHITE);
    box({0, 3.94f, 0}, {360, .49f, 7.32f}, NAVY);
    for (int j = -7; j <= 7; j++) {
        if (abs(j) == 5)
            continue;
        cypress(j * 23.21f, 4, 0, 6.63f + rnd(j) * 5.5f, 73 + j);
    }
    for (int i = 0; i < 32; i++) {
        float a = i * PI / 32, b = (i + 1) * PI / 32;
        auto Q = [](float th, float r, float h) { return V(228.f + r * sin(th), h, r * cos(th)); };
        tri({228, .14f, 0}, Q(a, 45, .14f), Q(b, 45, .14f), LINEN);
        for (int j = 0; j < 10; j++) {
            float r = 44.f + 2 * j, y = 1.64f * j + 2.f;
            quad(Q(a, r, y), Q(b, r, y), Q(b, r + 2, y), Q(a, r + 2, y), j % 3 ? STONE : WHITE);
            quad(Q(a, r, y), Q(b, r, y), Q(b, r, y - 2.03f), Q(a, r, y - 2.03f), GREY);
        }
        quad(Q(a, 64, 0), Q(b, 64, 0), Q(b, 64, 18), Q(a, 64, 18), STONE);
        column(Q(a, 61, 17.4f), 8.46f, .68f, 5, -1);
        quad(Q(a, 57, 26), Q(b, 57, 26), Q(b, 65, 26), Q(a, 65, 26), WINE);
    }
    arcade({-227, 0, 0}, 12, 10.5f, 16, seaFace, true);
    for (float z : {-53.f, 53.f}) {
        box({-229, 11.8f, z}, {18, 23.72f, 18}, STONE);
        rotunda({-229, 23.6f, z}, 8.61f, 7.94f, 10, true);
    }
}

// Each insula is several pitched-roof townhouses around a light court.
// House width, the depth of the eaves and the number of storeys are
// independent, so the ridge lines break up even on the cardinal grid.
static void domus(float x, float y, float z, float w, float h, float d, int seed, bool near) {
    float u = w * .5f, v = d * .5f, top = y + h;
    int plaster = rnd(seed + 43) < .36f ? WHITE : STONE;
    int tile = rnd(seed + 79) < .26f    ? GREY
               : rnd(seed + 91) < .32f  ? WINE
               : rnd(seed + 931) < .51f ? BRONZE
                                        : STONE;
    V a(x - u, top, z - v), b(x - u, top, z + v), c(x + u, top, z + v), e(x + u, top, z - v),
        base(0, -h - .26f, 0);
    quad(a, b, b + base, a + base, plaster);
    quad(b, c, c + base, b + base, plaster);
    quad(c, e, e + base, c + base, plaster);
    quad(e, a, a + base, e + base, plaster);
    float slope = min(w, d) * .18f;
    if (w > d) {
        V left(x - u + .46f * d, top + slope, z), right(x + u - .46f * d, top + slope, z);
        tri(a, b, left, tile);
        quad(b, c, right, left, tile);
        tri(c, e, right, tile);
        quad(e, a, left, right, tile);
    } else {
        V left(x, top + slope, z - v + .46f * w), right(x, top + slope, z + v - .46f * w);
        quad(a, b, right, left, tile);
        tri(b, c, right, tile);
        quad(c, e, left, right, tile);
        tri(e, a, left, tile);
    }
    if (near) {
        for (float side : {-1.f, 1.f}) {
            float a1 = x + u * .5f * side, b1 = z + v * .5f * side;
            quad({a1 - 1, top - 1, z + v + .1f}, {a1 + 1, top - 1, z + v + .1f},
                 {a1 + 1, top - 4, z + v + .1f}, {a1 - 1, top - 4, z + v + .1f}, NAVY);
            quad({x - u - .1f, top - 1, b1 - 1}, {x - u - .1f, top - 1, b1 + 1},
                 {x - u - .1f, top - 4, b1 + 1}, {x - u - .1f, top - 4, b1 - 1}, NAVY);
        }
    }
}
static void street(float x, float z, float y, int seed, bool near, int type) {
    // Court groups measure 44 x 44. Leave a lane and a narrow interval
    // between roof masses even at their largest size.
    if (y > .2f) {
        box({x, y * .5f - .18f, z}, {50.2f, y + .35f, 50.2f}, GREY);
        plot(x, y + .09f, z, 50, 50, STONE);
    }
    plot(x, y + .13f, z, 45.f, 45.f, GREY);
    float h0 = 5.8f + 6.f * rnd(seed * 37);
    if (near && rnd(seed + 95) < .76f) {
        int count = 2 + int(4 * rnd(seed + 78));
        for (int m = 0; m < count; m++) {
            float edge = 44.f * (rnd(seed + 22 * m) - .5f);
            V p = x < 700 ? V(x - 22.2f, y, z + edge) : V(x + edge, y, z + 22.36f);
            cypress(p.x, p.y, p.z, 7 + 9 * rnd(seed + 39 * m), seed + m);
        }
    }
    if (type == 1) {
        for (int i = 0; i < 4; i++) {
            domus(x + (i % 2 ? 11 : -11), y, z + (i > 1 ? 11 : -11), 20.8f, h0 + 9 * rnd(seed + i * 47),
                  19.91f, seed + i * 193, near);
        }
    } else if (type == 2) {
        domus(x + 2, y, z, 36, h0 + 4, 26, seed + 43, near);
        for (int i = -2; i <= 2; i++)
            column({x - 17.f, y, z + i * 5.72f}, h0 + 2.92f, 1.08f, 4, -1);
        box({x - 17.f, y + h0 + 3.5f, z}, {7.9f, 1.3f, 28.7f}, WHITE);
        for (int k = 0; k < 3; k++)
            cypress(x + k * 9 - 9, y, z + 17.7f, 11 + 5 * rnd(seed + k), seed + k);
    } else if (type == 3) {
        plot(x, y + .17f, z, 39, 39, NAVY);
        plot(x, y + .24f, z, 36, 36, STONE);
        for (int i = -1; i <= 1; i++)
            for (int j = -1; j <= 1; j++)
                if (i || j)
                    cypress(x + i * 13.7f, y, z + j * 13.7f, 12 + 5 * rnd(i * 874 + j), seed + i);
        obelisk({x, y + .3f, z}, 18.f);
    } else {
        for (int i = -1; i <= 1; i++)
            for (int j = -1; j <= 1; j++) {
                if (!i && !j)
                    continue;
                int n = seed + i * 241 + j * 864;
                domus(x + i * 14.7f, y, z + j * 14.7f, 11.7f + 2.6f * rnd(n), h0 + 9.f * rnd(n + 200),
                      11.2f + 3.f * rnd(n + 11), n, near);
            }
    }
}
static void districts() {
    for (int i = 0; i < 25; i++)
        for (int j = -17; j <= 16; j++) {
            float x = -25 + i * 50.f, z = 25 + 50.f * j;
            if (x < 200 && abs(z) < 260)
                continue; // existing bay
            if (abs(z - channel(x)) < 57.f)
                continue; // riverbank
            if (abs(z) < 50 || (x == 475 && abs(z) < 325))
                continue;
            if (abs(x - 311) < 126 && abs(z - 173) < 112)
                continue;
            if (z == 275 && x > 39 && x < 101)
                continue;
            if (abs(x - 546) < 306 && abs(z + 228) < 94)
                continue;
            if (abs(x - 109) < 38 && abs(z + 351) < 25)
                continue;
            if (abs(x - 501) < 130 && abs(z) < 105)
                continue;
            if (abs(x - 858) < 110 && abs(z) < 130)
                continue;
            if (abs(x - 258) < 74 && abs(z - 430) < 97)
                continue;
            if (abs(x - 961) < 110 && abs(z + 235) < 112)
                continue;
            if (abs(x - 603) < 105 && abs(z - 455) < 88)
                continue;
            int seed = i * 7701 + 125 * j;
            float p = rnd(seed);
            int type = p < .46f ? 0 : p < .88f ? 1 : p < .96f ? 2 : 3;
            float y = 0;
            if (x > 626)
                y += floorf((x - 626) / 55.f) * 6.8f;
            if (z > 312)
                y += floorf((z - 311) / 51) * 6.21f;
            if (z < -544)
                y += floorf((-z - 544) / 58) * 7.71f;
            if (i < 3)
                y *= .33f;
            if (x > 1100 || abs(z) > 760) {
                if (rnd(seed + 185) < .31f)
                    continue;
            }
            street(x, z, y, seed, x < 915 && abs(z) < 710, type);
        }
}
// The colonnaded way follows the first rising axis out of the old town.
static void forum() {
    plot(479, .16f, 0, 574, 65, WHITE);
    plot(480, .21f, 0, 536, 18, STONE);
    plot(482, .26f, 0, 216, 91, LINEN);
    for (float f : {-1.f, 1.f}) {
        for (int row = 0; row < 2; row++) {
            float a = row ? 588 : 201;
            int n = row ? 21 : 21;
            for (int j = 0; j <= n; j++) {
                float x = a + 8 * j;
                column({x, .16f, f * 28.f}, 13.6f, 1.39f, 7, 0);
                if (j % 4 == 0)
                    cypress(x, .14f, 17.f * f, 12.f + rnd(j) * 6.f, 33 + j);
            }
            box({a + 4 * n, 14.54f, f * 28}, {8.f * n + 6, 1.82f, 5.8f}, WHITE);
            box({a + 4 * n, 15.92f, f * 28}, {8.f * n + 7, .98f, 7.1f}, WINE);
        }
        for (int i = 0; i < 8; i++) {
            float x = 381 + 29 * i;
            box({x, .97f, f * 40}, {7.3f, 2.f, 7.3f}, STONE);
            acroterion({x, 2, f * 40}, 9.68f, -PI / 2);
        }
        for (float side : {-1.f, 1.f}) {
            float x = 479 + side * 57;
            box({x, 7, f * 71}, {81, 14, 33}, GREY);
            box({x, 15, f * 71}, {85, 2.51f, 38}, WINE);
            for (int i = 0; i < 11; i++)
                column({x - 40.f + 8.f * i, 0, 49.f * f}, 16.1f, 1.73f, 7, 0);
            box({x, 17, 49.f * f}, {87, 2.4f, 7.24f}, WHITE);
            obelisk({479 + side * 90, .28f, f * 16.f}, 32.f);
        }
        for (int j = 0; j < (f < 0 ? 6 : 26); j++) {
            float z = 97 + 8 * j;
            column({462, .05f, z * f}, 12, 1.13f, 7, 0);
            column({488, .05f, z * f}, 12, 1.13f, 7, 0);
        }
    }
    column({479, 0, 0}, 48, 3.63f, 12, 2);
    acroterion({479, 48, 0}, 11, seaFace);
    for (float x : {367.f, 591.f}) {
        Scope archway({x - 18.f, 0, 0});
        gate();
    }
}
// The royal complex crowns the processional stair at the far end of the road.
static void citadel() {
    box({874, 26, 0}, {184, 52, 241}, GREY);
    box({874, 53, 0}, {187, 3, 244}, STONE);
    stairs({727, 0, 0}, 48, 54, 60, 96);
    for (float f : {-1.f, 1.f}) {
        arcade({778, 0, 72.f * f}, 6, 14, 51, seaFace, true);
        palace({826, 54.5f, 80.f * f}, seaFace, 1.31f, 8);
        rotunda({908, 54.5f, 82.f * f}, 27, 18, 18, true);
        for (int j = 0; j < 7; j++)
            cypress(798.f + j * 21.f, 54.2f, 48.f * f, 16 + rnd(j) * 6, 866 + j);
        obelisk({795, 54.37f, f * 31}, 46.f);
    }
    sanctuary({872, 54.6f, 0}, 2.71f);
    terrace({970, 0, -234}, 186, 164, 43);
    sanctuary({958, 43, -232}, 2.52f);
    for (float f : {-1.f, 1.f}) {
        obelisk({902, 43, -232 + f * 57}, 43.f);
        arcade({958, 39, -232 + f * 75}, 11, 15, 22, 0, true);
    }
    terrace({601, 0, 450}, 173, 140, 31);
    palace({597, 31, 443}, -.82f, 2.32f, 8);
    pharos({551, 31, 496}, 83.f, -.62f);
    terrace({253, 0, 434}, 118, 174, 21.f);
    rotunda({256, 21, 437}, 45, 29, 18, true);
    obelisk({233, 21, 368}, 34.f);
    obelisk({233, 21, 500}, 34.f);
}
static void watercourse() {
    // Carries water from the northern gorge across the river.
    for (int i = 0; i < 2; i++) {
        float x = 637 + 370.f * i;
        arcade({x, 0, -600}, 20, 25.f, 63.f, seaFace, false);
        arcade({x, 64, -600}, 40, 12.5f, 15.f, seaFace, false);
        arcade({x, 80, -600}, 80, 6.25f, 8.f, seaFace, false);
    }
    arcade({822, 0, -351}, 15, 24.66f, 66.f, 0, false);
    arcade({822, 67, -351}, 30, 12.33f, 14.f, 0, false);
    arcade({822, 82, -351}, 60, 6.16f, 6.f, 0, false);
}
// A second public space occupies the old basin south of the landing.
// Marbled flights lead up to a semicircular theatre built into its slope.
static void theatre() {
    Scope st({75, 0, 226}, -.12f, .88f);
    for (int i = 0; i < 32; i++) {
        auto Q = [](float a, float r, float h) { return V(-r * cos(a), h, -r * sin(a)); };
        float a = (i - 16) * PI / 32, b = (i - 15) * PI / 32;
        for (int j = 0; j < 12; j++) {
            float r = 14 + 2.82f * j, y = 2 + 1.67f * j;
            quad(Q(a, r, y), Q(b, r, y), Q(b, r + 2.82f, y), Q(a, r + 2.82f, y), j % 4 ? WHITE : STONE);
            quad(Q(a, r, y), Q(b, r, y), Q(b, r, y - 2), Q(a, r, y - 2), GREY);
        }
        tri({0, .15f, 0}, Q(a, 15, .15f), Q(b, 15, .15f), LINEN);
        quad(Q(a, 47.85f, 0), Q(b, 47.85f, 0), Q(b, 47.85f, 20.5f), Q(a, 47.85f, 20.5f), STONE);
        column(Q(a, 47.82f, 0), 21.7f, 1.04f, 6, 0);
        column(Q(a, 47.82f, 21.6f), 7.7f, .61f, 5, 0);
        quad(Q(a, 46, 29.41f), Q(b, 46, 29.41f), Q(b, 50, 29.41f), Q(a, 50, 29.41f), WHITE);
        quad(Q(a, 50, 29.41f), Q(b, 50, 29.41f), Q(b, 50, 27.8f), Q(a, 50, 27.8f), WINE);
        if (i % 6 == 0) {
            Scope cloth(Q(a, 49.64f, 21.2f), -PI * .5f - a);
            banner({0, 0, 0}, 3.39f, 14.f, i + 53);
        }
    }
    box({10, 1.05f, 0}, {17, 2.1f, 84}, WHITE);
    box({15, 11.05f, 0}, {6, 18.1f, 84}, GREY);
    for (int i = -6; i <= 6; i++)
        column({8, 2, 6.44f * i}, 18.71f, 1.22f, 6, 0);
    box({11.8f, 21.8f, 0}, {14.1f, 2.23f, 84}, WHITE);
}
static void precincts() {
    theatre();
    // A court of trees on either side of the theatre.
    for (float f : {-1.f, 1.f}) {
        for (int i = 0; i < 7; i++) {
            V v(17 + 13 * i, 0, 226 + f * 46.12f);
            cypress(v.x, 0, v.z, 10.f + rnd(i + 512) * 8, 76 + i);
            cypress(v.x + 4.3f, 0, v.z + f * 3.41f, 11.f + rnd(i + 128) * 5, 83 + i);
        }
    }
    for (int j = 0; j < 3; j++)
        for (int k = 0; k < 5; k++)
            domus(112 + j * 14, 0, 175 + 14 * k, 13, 8 + rnd(31 * j + k) * 6, 12.f, 32 * j + k, true);
    arcade({173, 0, 176}, 8, 16, 26, seaFace, true);
    arcade({172, 0, -162}, 9, 16, 25, seaFace, true);
    for (int i = -5; i <= 5; i++) {
        float x = 50 + 16.f * i;
        domus(x, 0, -98, 13, 12 + rnd(i) * 6, 17, 223 + i, true);
        if (i % 2)
            domus(x, 0, -118, 14, 15 + rnd(i + 99) * 7, 15.f, 318 + i, true);
        cypress(x + 7, 0, -88, 10 + 6 * rnd(i + 31), 26 + i);
    }
    // Processional courtyards at the crossings and around the arena.
    for (float side : {-1.f, 1.f}) {
        for (int i = 0; i < 22; i++) {
            float x = 262 + i * 9.f;
            float z = side * 34.f;
            cypress(x, .1f, z, 9 + 5 * rnd(i), i + 14);
        }
        for (int i = 0; i < 14; i++) {
            float z = 84 + 14.1f * i;
            cypress(438 + side * 9, .03f, z, 8 + 8 * rnd(i * 341), i + 19);
        }
        for (int j = -4; j <= 4; j++) {
            float x = 312 + 19.4f * j;
            cypress(x, 0, 174 + side * 101, 10 + 5 * rnd(j + 746), j + 227);
            column({x, 0, 174 + side * 96}, 10, 1.25f, 5, 0);
        }
        box({312, 10.83f, 174 + side * 96}, {164, 1.81f, 6.72f}, STONE);
        box({312, 11.97f, 174 + side * 96}, {165, .88f, 7.1f}, WINE);
        obelisk({422, .14f, 174 + side * 57}, 28.f);
        for (int k = 0; k < 15; k++) {
            float x = 222.f + k * 40.f;
            cypress(x, 0, -111, 12 + 7 * rnd(k + 73), 71 + k);
            if (k < 13)
                cypress(x, 0, -335, 9 + 8 * rnd(k + 75), 139 + k);
        }
    }
    for (int k = 0; k < 5; k++) {
        domus(246 + k * 18.5f, 0, -66, 16.7f, 11 + 4 * rnd(k), 23.f, k + 43, true);
        domus(246 + k * 18.5f, 0, -93, 17, 13 + 4 * rnd(k + 1), 24.f, k + 449, true);
    }
    // Four venues at district centres offset the repeated roofs.
    for (V p : {V(119, 0, -630), V(390, 0, -664), V(701, 0, 273), V(256, 0, 630)}) {
        terrace(p, 68, 78, 36);
        rotunda(p + V(0, 36, 0), 26, 24, 14, p.x != 390);
        for (float f : {-1.f, 1.f})
            obelisk(p + V(-20, 36, 30 * f), 26.f);
    }
    for (V p : {V(227, 0, -570), V(705, 0, -598), V(491, 0, 618)}) {
        terrace(p, 62, 65, 43);
        palace(p + V(0, 43, 0), seaFace, 1.57f, 6);
    }
    for (V p : {V(673, 0, 153), V(783, 0, 381), V(522, 0, -681), V(109, 0, -351)}) {
        terrace(p, 29, 32, 25);
        pharos(p + V(0, 25, 0), 73, seaFace);
    }
}
static void strand() {
    for (int i = -42; i < 42; i++) {
        float z = i * 19.f;
        if (abs(z) < 85 || abs(z + 414) < 47)
            continue;
        box({-42, 2.1f, z}, {7.21f, 4.2f, 19.01f}, GREY);
        box({-42, 4.3f, z}, {8.46f, .69f, 19.02f}, WHITE);
        if (i % 9 == 0) {
            box({-43, 4.27f, z}, {12, 8.6f, 13}, STONE);
            rotunda({-43, 8.6f, z}, 5.4f, 8.43f, 8, false);
            box({-51, -.63f, z}, {18, 1.8f, 11}, GREY);
            box({-51, .44f, z}, {18.98f, .64f, 11.28f}, WHITE);
        }
        if (i % 3 == 0)
            cypress(-40, 4.59f, z + 6.41f, 10 + 4 * rnd(i + 67), 175 + i);
        if (abs(z) < 246) {
            for (int k = -1; k <= 1; k++)
                column({-42, 4.5f, z + 6.31f * k}, 8.3f, .72f, 5, 0);
            box({-42, 13.3f, z}, {7, 1.23f, 19.04f}, STONE);
            box({-42, 14.19f, z}, {7.36f, .75f, 19.04f}, WINE);
            if (i % 4 == 1) {
                Scope bannerhead({-45.91f, 13.94f, z}, seaFace);
                banner(V(0), 3.7f, 9.f, i);
            }
        }
    }
    // Lines of pale roofs along the canal and colonnaded crossing halls.
    for (int i = 0; i < 30; i++) {
        float x = 4 + i * 27.f;
        if (i % 5 == 1)
            continue;
        float z = channel(x);
        for (float sign : {-1.f, 1.f}) {
            if (sign > 0 && x > 252)
                continue;
            domus(x, 0, z + sign * 37, 22, 10 + 6 * rnd(i + 594), 13, i + 967, true);
            cypress(x + 11.5f, 0, z + sign * 31, 8 + 5 * rnd(i + 496), 157 + i);
        }
    }
}

} // namespace valley
inline void capital() {
    int old = lod;
    lod = 1;
    valley::ground();
    valley::districts();
    valley::arena();
    valley::circus();
    valley::forum();
    valley::citadel();
    valley::watercourse();
    valley::precincts();
    valley::strand();
    lod = old;
}
} // namespace civ
