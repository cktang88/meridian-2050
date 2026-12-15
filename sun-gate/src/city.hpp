#pragma once
#include "api.hpp"

// The port is organised along the eastbound processional way. Use a local
// coordinate frame with +Z towards the viewer for architectural elevations.
namespace civ {
constexpr float seaFace = -.5f * PI;
static int lod;
static int skin(int seed) {
    return rnd(seed) < .22f ? WHITE : STONE;
}
static V circle(float a, float r, float h = 0.f) {
    return {sin(a) * r, h, cos(a) * r};
}
static V arc(float a, float r, float z = 0.f) {
    return {cos(a) * r, sin(a) * r, z};
}

// Rings share their edges. No internal endcaps in shafts, cornices or cups.
static void ring(V p, float r0, float r1, float h, int ink, int n, float phase = 0) {
    V q = p + V(0, h, 0), a = p + circle(phase, r0), b = q + circle(phase, r1);
    for (int i = 1; i <= n; i++) {
        float th = phase + TAU * i / n;
        V c = p + circle(th, r0), d = q + circle(th, r1);
        if (r1 == 0)
            tri(a, c, d, ink);
        else if (r0 == 0)
            tri(a, d, b, ink);
        else
            quad(a, c, d, b, ink);
        a = c;
        b = d;
    }
}
static void disk(float x, float y, float z, float r, int ink, int n = 12) {
    V p(x, y, z);
    for (int i = 0; i < n; i++)
        tri(p, p + arc(TAU * i / n, r), p + arc(TAU * (i + 1) / n, r), ink);
}
static void sun(V p, float r, int n = 16) {
    Scope s(p);
    for (int i = 0; i < n; i++) {
        float a = i * TAU / n;
        tri(arc(a - .8f * PI / n, .4f * r), arc(a, (i % 2 ? .76f : 1.f) * r), arc(a + .8f * PI / n, .4f * r),
            GOLD);
    }
    disk(0, 0, .012f, .47f * r, GOLD, n);
    disk(0, 0, .023f, .40f * r, WINE, n);
    disk(0, 0, .033f, .32f * r, GOLD, n);
}

// Fill and face masonry between intrados and level crown.
static void span(float x, float y, float r, float top, float depth, int n, float bead, bool detailed) {
    float z = depth * .5f;
    Scope m({x, y, 0});
    for (int i = 0; i < n; i++) {
        float a = PI * i / n, b = PI * (i + 1) / n;
        V u = arc(a, r, z), v = arc(b, r, z), w = arc(b, r, -z), q = arc(a, r, -z);
        V U(u.x, top - y, z), Vv(v.x, top - y, z), W(v.x, top - y, -z), Q(u.x, top - y, -z);
        quad(u, v, Vv, U, STONE);
        quad(w, q, Q, W, STONE);
        quad(q, w, v, u, GREY);
        if (bead > 0) {
            float st = .012f * bead, k = (detailed && i == n / 2) ? 1.45f : 1.f;
            float front = z + bead * .22f * k;
            quad(arc(a + st / r, r, front), arc(b - st / r, r, front), arc(b - st / r, r + bead * k, front),
                 arc(a + st / r, r + bead * k, front), detailed && i == n / 2 ? GOLD : WHITE);
            if (detailed) {
                quad(arc(a, r + bead, front), arc(b, r + bead, front), arc(b, r + bead, z),
                     arc(a, r + bead, z), STONE);
                quad(arc(a, r, z), arc(b, r, z), arc(b, r, front), arc(a, r, front), GREY);
                quad(arc(a, r + bead * .68f, front + .01f), arc(b, r + bead * .68f, front + .01f),
                     arc(b, r + bead * .75f, front + .01f), arc(a, r + bead * .75f, front + .01f), BRONZE);
            }
        }
    }
}
static void column(V foot, float h, float r, int n, int d, int ink = WHITE) {
    Scope s(foot);
    if (d <= 0) {
        ring({0, 0, 0}, r, .84f * r, h, ink, n);
        if (d == 0)
            box({0, h - .18f * r, 0}, {2.45f * r, .38f * r, 2.45f * r}, WHITE);
        return;
    }
    box({0, .20f * r, 0}, {2.6f * r, .4f * r, 2.6f * r}, STONE);
    ring({0, .4f * r, 0}, r * 1.25f, r, .44f * r, ink, n);
    float top = h - 1.12f * r;
    ring({0, .84f * r, 0}, r, .84f * r, top - .84f * r, ink, n);
    ring({0, top, 0}, r * .84f, r * 1.24f, .81f * r, ink, n);
    box({0, h - .155f * r, 0}, {2.56f * r, .31f * r, 2.56f * r}, WHITE);
    if (d > 1) {
        ring({0, top - .19f * r, 0}, .89f * r, .89f * r, .18f * r, GOLD, n);
        ring({0, .82f * r, 0}, 1.15f * r, 1.14f * r, .17f * r, WHITE, n);
        // The shaded fillets are cut on the visible half.
        for (int k = -n / 4; k <= n / 4; k++) {
            float a = k * TAU / n, b = a + .24f / n;
            quad(circle(a, 1.002f * r, r), circle(b, 1.002f * r, r), circle(b, .848f * r, top - .16f * r),
                 circle(a, .848f * r, top - .16f * r), STONE);
        }
    }
}
static void drape(V p, float w, float h, int seed) {
    Scope m(p);
    int N = lod >= 1 ? 14 : 7;
    auto edge = [&](float x, int k) -> V {
        float v = (float)k / N;
        float ripple = sin(5.f * v - 2.f * t + seed + x * .95f);
        return {x * w + .21f * v * sin(2.f * v - 2.f * t + seed), -h * v + .22f * v * v * ripple,
                .1f + .08f * cos(x * 14.f) + v * (.37f + .28f * ripple)};
    };
    const float line[] = {-.5f, -.453f, -.17f, .17f, .453f, .5f};
    for (int k = 0; k < N; k++)
        for (int j = 0; j < 5; j++) {
            float a = line[j], b = line[j + 1];
            quad(edge(a, k), edge(b, k), edge(b, k + 1), edge(a, k + 1),
                 j == 0 || j == 4 || k == N - 2 ? GOLD : (j == 3 ? WINE : RED));
            if (k == N - 1 && j % 2 == 0)
                tri(edge(a, N), edge(b, N), edge((a + b) / 2, N) - V(0, .72f, 0), RED);
        }
    // Bronze laurel leaves, stitched to the animated cloth.
    if (w > 1.52f && lod != 0)
        for (float side : {-1.f, 1.f}) {
            auto onCloth = [&](float u, float v) {
                float a = v * N;
                int i = int(a);
                return glm::mix(edge(u, i), edge(u, i + 1), a - i) + V(0, 0, .119f);
            };
            for (int j = 0; j < 11; j++) {
                float a = .04f + j * .225f, b = a + .27f;
                float q = .278f * w / h;
                V p = onCloth(side * .27f * sin(a), .471f + q * cos(a));
                V v = onCloth(side * .27f * sin(b), .471f + q * cos(b));
                V n = V(side * cos(a), sin(a), 0);
                V m = V(side * sin(a), -cos(a), 0);
                quad(p, v, v - m * (.026f * w), p - m * (.026f * w), GOLD);
                tri(p, p + n * (.114f * w) + m * (.066f * w), v, GOLD);
                tri(p, p + n * (.096f * w) - m * (.091f * w), v, GOLD);
            }
        }
    rod({-.63f * w, 0, 0}, {.63f * w, 0, 0}, .08f, GOLD);
}

static void gate() {
    Scope elevation({18, 0, 0}, seaFace);
    constexpr float d = 7.8f, z = d * .5f;
    int quality = lod >= 1 || lod == -1 ? 2 : 0;
    span(0, 8.9f, 6.f, 16.6f, d, quality ? 35 : 17, .97f, quality);
    box({0, 16.81f, 0}, {36, .42f, d + 1.4f}, WHITE);
    box({0, 17.36f, 0}, {35.45f, .68f, d + .82f}, STONE);
    box({0, 17.83f, 0}, {36.28f, .30f, d + 1.59f}, WHITE);
    box({0, 19.57f, 0}, {34.8f, 3.24f, d + .32f}, STONE);
    box({0, 21.35f, 0}, {35.94f, .39f, d + 1.37f}, WHITE);
    box({0, 21.79f, 0}, {35.13f, .53f, d + .71f}, STONE);
    box({0, 22.11f, 0}, {35.66f, .18f, d + 1.f}, WHITE);
    box({0, 19.53f, z + .18f}, {12.f, 2.5f, .1f}, GREY);
    box({0, 19.53f, z + .25f}, {11.78f, 2.28f, .1f}, WHITE);
    // A bronze solar standard against the sky, with matching civic badges below.
    box({0, 22.27f, 0}, {6.f, .4f, 4.f}, STONE);
    box({0, 22.51f, 0}, {5.5f, .2f, 3.7f}, GOLD);
    sun({0, 23.88f, .3f}, 3.9f, 28);
    sun({0, 19.55f, z + .36f}, 1.14f, 24);
    for (int side : {-1, 1}) {
        float f = float(side);
        span(f * 11.9f, 6, 2.65f, 16.6f, d, quality ? 19 : 9, .58f, quality);
        for (float x : {7.625f, 15.925f}) {
            float a = x * f;
            box({a, 8.26f, 0}, {x < 8 ? 3.25f : 2.75f, 16.68f, d}, STONE);
            box({a, 8.9f, 0}, {x < 8 ? 3.85f : 3.16f, .43f, d + .73f}, WHITE);
            box({a, .68f, 0}, {x < 8 ? 3.5f : 3.04f, 1.52f, d + 1.1f}, GREY);
            box({a, 1.41f, 0}, {x < 8 ? 3.74f : 3.24f, .28f, d + 1.41f}, WHITE);
            box({a, 1.54f, z + .84f}, {3.0f, 3.2f, 2.4f}, STONE);
            box({a, 3.2f, z + 1.f}, {3.18f, .34f, 2.65f}, WHITE);
            column({a, 3.34f, z + 1.f}, 13.3f, 1.1f, quality ? 16 : 7, quality);
            box({a, 17.32f, z + 1.f}, {3.14f, 1.45f, 2.63f}, STONE);
            box({a, 18, z + 1.f}, {3.52f, .32f, 2.88f}, WHITE);
            box({a, 19.73f, z + .71f}, {2.54f, 3.22f, 2.2f}, WHITE);
            box({a, 21.36f, z + .71f}, {3.08f, .4f, 2.6f}, WHITE);
            box({a, 22.12f, z + .71f}, {2.7f, 1.23f, 2.27f}, STONE);
            box({a, 22.79f, z + .71f}, {2.89f, .22f, 2.47f}, WHITE);
            // Ball finials and gilded urns break up the crown.
            ring({a, 22.88f, z + .71f}, .43f, .89f, .95f, GOLD, 8);
            ring({a, 23.83f, z + .71f}, .89f, .53f, .35f, GOLD, 8);
            ring({a, 24.18f, z + .71f}, .53f, .80f, .21f, GOLD, 8);
            ring({a, 24.39f, z + .71f}, .80f, 0, .66f, GOLD, 8);
            if (quality) {
                disk(a, 19.74f, z + 1.85f, 1.08f, GREY, 20);
                sun({a, 19.74f, z + 1.88f}, 1.f, 12);
                for (float y : {.32f, 2.8f, 16.93f, 17.8f})
                    box({a, y, z + 2.31f}, {2.95f, .08f, .1f}, GOLD);
            }
        }
        box({f * 11.9f, 9.79f, z + .1f}, {6.42f, .42f, .92f}, WHITE);
        box({f * 11.9f, 15.89f, z + .1f}, {6.42f, .45f, .92f}, WHITE);
        drape({f * 11.9f, 21.29f, z + .82f}, 3.7f, 10.4f, 14 + side);
        if (quality) {
            for (int i = 0; i < 13; i++) {
                float x = (1.42f + i * .33f) * f;
                box({x, 19.68f, z + .36f}, {.115f, .71f - .11f * (i % 4), .07f}, BRONZE);
                box({x, 19.01f, z + .36f}, {.19f, .08f, .07f}, BRONZE);
            }
            for (int i = 0; i < 25; i++)
                box({(.42f + i * .69f) * f, 17.72f, z + .48f}, {.46f, .31f, .39f}, BRONZE);
            // Ashlar masonry lines in the reveals of the central passage.
            for (int j = 1; j <= 9; j++)
                box({f * 6.f, j * .87f, 0}, {.03f, .025f, d}, GREY);
        }
    }
}

static void cypress(float x, float y, float z, float h, int seed) {
    float r = h * (.061f + .042f * rnd(seed));
    if (lod > 0)
        ring({x, y, z}, r * .25f, r * .19f, h * .23f, WOOD, 4);
    else
        ring({x, y, z}, r, r, h * .23f, NAVY, 4);
    V p(x, y + .22f * h, z);
    ring(p, .37f * r, r, .18f * h, NAVY, 5);
    ring(p + V(0, .18f * h, 0), r, .6f * r, .36f * h, NAVY, 5);
    ring(p + V(0, .54f * h, 0), .6f * r, 0, .24f * h, NAVY, 5);
    if (lod > 1)
        for (int i = 0; i < 5; i++)
            ring(p + circle(i * 1.256f, r * .86f, h * .19f), r * .24f, 0, (.17f + .21f * rnd(i + seed)) * h,
                 INK, 3);
}
static void terrace(V c, float w, float d, float h) {
    box(c + V(0, h * .5f, 0), {w, h, d}, GREY);
    box(c + V(0, h - .32f, 0), {w + .82f, .64f, d + .87f}, STONE);
    if (lod > 0) {
        box(c + V(0, h - 1.f, 0), {w + .42f, .18f, d + .48f}, WHITE);
        int n = roundf(d / 6.f);
        for (int i = 0; i < n; i++) {
            float z = -d * .5f + (i + .5f) * d / n;
            box(c + V(-.5f * w, .5f * h, z), {.82f, h - .3f, 1.42f}, STONE);
        }
    }
}
static void stairs(V front, float width, float h, float run, int n) {
    // Ascend east, i.e. +X.
    for (int i = 0; i < n; i++) {
        float y = (i + 1) * h / n;
        box(front + V((i + .5f) * run / n, .5f * y, 0), {run / n, y, width}, WHITE);
        if (lod > 0)
            box(front + V(i * run / n, y - .061f, 0), {.12f, .115f, width}, GREY);
    }
    if (lod >= 1)
        for (int i : {-1, 1}) {
            Scope s(front + V(run * .5f, h * .5f + .34f, i * (width * .5f + .27f)));
            rotate(atan2f(h, run), V(0, 0, 1));
            box({0, 0, 0}, {sqrt(h * h + run * run), .75f, .71f}, STONE);
        }
}
static void tower(float x, float z, float h) {
    Scope s({x, 0, z});
    box({0, h * .5f, 0}, {8.1f, h, 8.1f}, STONE);
    box({0, h - .57f, 0}, {8.9f, 1.33f, 8.9f}, WHITE);
    box({0, h + .22f, 0}, {9.36f, .36f, 9.36f}, WHITE);
    box({0, h + .7f, 0}, {8.76f, .61f, 8.76f}, STONE);
    for (int i : {-1, 1})
        for (int k = -1; k <= 1; k++) {
            box({i * 3.6f, h + 1.59f, k * 3.6f}, {1.55f, 1.23f, 1.55f}, WHITE);
            if (k == 0)
                box({0, h + 1.59f, i * 3.6f}, {1.55f, 1.23f, 1.55f}, WHITE);
        }
    if (lod >= 1) {
        box({0, h - .95f, 0}, {9.f, .21f, 9.f}, GOLD);
        box({0, h - 1.76f, 0}, {8.56f, .28f, 8.56f}, STONE);
        for (int sign : {-1, 1})
            for (int i = -3; i <= 3; i++) {
                box({sign * 4.2f, h - 1.43f, 1.17f * i}, {.58f, .66f, .47f}, STONE);
                box({1.17f * i, h - 1.43f, sign * 4.2f}, {.47f, .66f, .58f}, STONE);
            }
        if (lod >= 2) {
            Scope f({-4.12f, 0, 0}, seaFace);
            for (int i : {-1, 1})
                box({i * 3.67f, .5f * (h + 3.f), 0}, {.51f, h - 4.f, .51f}, WHITE);
            disk(0, h - 5.82f, .01f, .95f, GREY);
            sun({0, h - 5.82f, .035f}, .81f);
            for (int j = 0; j < 5; j++) {
                float a = .73f + j * .76f;
                box({0, a, .193f}, {8.6f, .055f, .035f}, STONE);
            }
        }
        box({0, 2.14f, 0}, {8.6f, 4.42f, 8.6f}, GREY);
        box({0, 4.54f, 0}, {8.94f, .36f, 8.94f}, WHITE);
        for (float y : {h - 3.8f, h - 7.8f})
            for (int i = -1; i <= 1; i++) {
                box({-4.09f, y, i * 2.34f}, {.12f, 2.08f, .46f}, INK);
                box({i * 2.34f, y, 4.09f}, {.46f, 2.08f, .12f}, INK);
                box({-4.13f, y - 1.04f, i * 2.34f}, {.31f, .17f, .9f}, WHITE);
                box({-4.15f, y + 1.04f, i * 2.34f}, {.29f, .17f, .9f}, WHITE);
            }
    }
}
static void curtain() {
    for (int i : {-1, 1}) {
        box({20, 4.86f, i * 39.25f}, {4.f, 9.9f, 44.f}, STONE);
        box({20, 9.8f, i * 39.25f}, {5.2f, .65f, 44.f}, WHITE);
        for (int k = 0; k < 16; k++)
            box({18.4f, 10.59f, i * (18.5f + k * 2.68f)}, {1.72f, 1.04f, 1.31f}, STONE);
        if (lod > 0) {
            for (float y : {1.2f, 4.61f, 8.79f})
                box({17.94f, y, i * 39.25f}, {.48f, .32f, 44.f}, WHITE);
            for (int j = 0; j < 10; j++) {
                float z = i * (18.94f + j * 4.52f);
                box({17.69f, 4.72f, z}, {.88f, 9.67f, .92f}, STONE);
                box({17.55f, 1.58f, z}, {1.35f, 3.2f, 1.22f}, GREY);
            }
            for (int j = 0; j < 7; j++)
                cypress(14.62f, 0, i * (29.9f + j * 1.4f), 4.3f + 6 * rnd(i + j * 27), j + 144);
        }
        tower(18.7f, i * 25.f, 15.5f);
        tower(18.7f, i * 43.6f, 14.3f);
    }
}

static void aqueduct() {
    Scope s({-44, 0, -48});
    int quality = lod > 0;
    // Reservoir pavilion at the western outlet.
    {
        Scope pavilion({1.6f, 0, 0}, seaFace);
        box({0, 11.95f, 0}, {8.32f, 24.2f, 6.48f}, STONE);
        box({0, 1.6f, 0}, {9.18f, 3.41f, 7.04f}, GREY);
        for (float y : {3.32f, 11.81f, 18.45f, 23.9f})
            box({0, y, 0}, {9.13f, .52f, 7.02f}, WHITE);
        for (int i : {-1, 1})
            box({i * 3.68f, 12.f, 3.23f}, {.91f, 23.67f, .54f}, WHITE);
        box({0, 24.64f, 0}, {8.78f, .92f, 6.84f}, STONE);
        if (lod > 0) {
            disk(0, 21.15f, 3.3f, 2.f, GREY);
            sun({0, 21.15f, 3.37f}, 1.74f);
            for (int i = -1; i <= 1; i++) {
                box({2.f * i, 7.6f, 3.24f}, {.64f, 4.25f, .18f}, INK);
                box({2.f * i, 14.87f, 3.24f}, {.64f, 3.72f, .18f}, INK);
            }
        }
    }
    // Widely spaced lower piers, three short bays above each.
    for (int i = 0; i <= 6; i++) {
        float x = i * 14.f;
        box({x, 5.91f, 0}, {3.1f, 12.3f, 5.7f}, STONE);
        box({x, 1.11f, 0}, {4.2f, 2.5f, 6.86f}, GREY);
        box({x, 11.74f, 0}, {3.64f, .48f, 6.26f}, WHITE);
        if (i == 6)
            break;
        span(x + 7.f, 11.91f, 5.45f, 18.13f, 5.7f, quality ? 15 : 7, quality ? .54f : 0.f, false);
        for (int j = 0; j < 3; j++) {
            float u = x + 14.f / 3 * j;
            box({u, 21.2f, 0}, {1.2f, 5.24f, 3.78f}, STONE);
            span(u + 7.f / 3, 21.5f, 14.f / 6 - .6f, 23.78f, 3.78f, quality ? 7 : 5, 0, false);
        }
    }
    box({84, 21.2f, 0}, {1.2f, 5.24f, 3.78f}, STONE); // terminus by the hill
    box({42, 18.36f, 0}, {87, .63f, 6.12f}, WHITE);
    box({42, 23.97f, 0}, {85.7f, .55f, 4.42f}, WHITE);
    if (quality)
        box({42, 24.65f, 0}, {85.7f, .83f, 3.97f}, STONE);
}

static void rotunda(V p, float r, float colH, int n, bool lead) {
    Scope s(p);
    int q = lod > 0 ? 2 * n : n;
    ring({0, 0, 0}, 1.15f * r, 1.15f * r, .07f * r, STONE, q);
    ring({0, .07f * r, 0}, 1.15f * r, 0, 0, WHITE, q);
    float y = colH + .07f * r;
    ring({0, .07f * r, 0}, .64f * r, .64f * r, colH, GREY, n);
    for (int i = 0; i < n; i++)
        column(circle(TAU * i / n, .91f * r, .07f * r), colH, .094f * r, lod >= 1 ? 7 : 4, lod >= 2 ? 1 : -1);
    ring({0, y, 0}, 1.10f * r, 1.10f * r, .11f * r, STONE, q);
    y += .11f * r;
    ring({0, y, 0}, 1.14f * r, 1.14f * r, .048f * r, WHITE, q);
    y += .048f * r;
    ring({0, y, 0}, 1.14f * r, .94f * r, .021f * r, WHITE, q);
    y += .021f * r;
    int rows = lod >= 1 ? 6 : 3;
    for (int i = 0; i < rows; i++) {
        float a = i * PI * .5f / rows, b = (i + 1) * PI * .5f / rows;
        float ra = r * .94f * cos(a), rb = i == rows - 1 ? 0 : r * .94f * cos(b);
        float ha = y + .69f * r * sin(a), hb = y + .69f * r * sin(b);
        ring({0, ha, 0}, ra, rb, hb - ha, lead ? NAVY : WHITE, q);
        if (lod > 0)
            for (int k = 0; k < n; k++) {
                float d = k * TAU / n;
                quad(circle(d, ra + .04f, ha), circle(d + .041f, ra + .066f, ha),
                     circle(d + .041f, rb + .066f, hb), circle(d, rb + .04f, hb), GOLD);
            }
    }
    y += .68f * r;
    if (lead && lod > 0) {
        ring({0, y - .28f, 0}, .19f * r, .16f * r, .42f, GOLD, 18);
        for (int i = 0; i < 10; i++)
            column(circle(TAU * i / 10, .136f * r, y), 2.48f, .22f, 7, 0);
        y += 2.46f;
        ring({0, y - .2f, 0}, .16f * r, .16f * r, .31f, GOLD, 16);
    }
    ring({0, y, 0}, .12f * r, .12f * r, .08f * r, GOLD, 8);
    ring({0, y + .08f * r, 0}, .12f * r, 0, .33f * r, GOLD, 8);
}

// Octastyle temple with a recessed cella, pediment, gilt ridge and corner acroteria.
static void sanctuary(V center, float scale = 1.f) {
    Scope s(center, seaFace, scale);
    int sides = lod < 1 ? 5 : lod < 2 ? 8 : 12;
    for (int k = 0; k < 4; k++)
        box({0, .21f + .42f * k, 0}, {35.f - k * .89f, .43f, 46.f - k * .89f}, WHITE);
    box({0, 7.5f, -1.4f}, {21.f, 12.45f, 29.f}, GREY);
    box({0, 6.1f, 13.18f}, {6.f, 9.3f, .21f}, BRONZE);
    for (int sign : {-1, 1}) {
        for (int i = 0; i < 8; i++)
            column({(i - 3.5f) * 4.1f, 1.68f, 19.72f * sign}, 12.f, 1.03f, sides, sign < 0 ? lod - 2 : lod);
        for (int k = 0; k < 9; k++)
            column({14.35f * sign, 1.68f, (k - 4.f) * 3.944f}, 12.f, 1.03f, sides, sign < 0 ? lod - 2 : lod);
    }
    box({0, 14.22f, 0}, {31.44f, 1.08f, 42.52f}, WHITE);
    box({0, 15.51f, 0}, {31.4f, 1.52f, 42.48f}, STONE);
    box({0, 16.42f, 0}, {32.7f, .39f, 43.2f}, WHITE);
    if (lod > 0) {
        box({0, 14.73f, 0}, {31.95f, .28f, 42.79f}, GOLD);
        for (int i = -7; i <= 7; i++)
            box({i * 2.05f, 15.51f, 21.28f}, {.77f, 1.41f, .28f}, GREY);
        for (int i = -10; i <= 10; i++)
            box({15.75f, 15.51f, i * 1.982f}, {.28f, 1.41f, .77f}, GREY);
        for (int i : {-1, 1})
            drape({i * 8.2f, 14.1f, 20.94f}, 1.76f, 9.f, i);
    }
    for (int i : {-1, 1}) {
        tri({-16, 16.53f, i * 21.44f}, {16, 16.53f, i * 21.44f}, {0, 20.76f, i * 21.44f}, STONE);
        Scope half({8.26f * i, 18.79f, 0});
        rotate(-i * .256f, {0, 0, 1});
        box({0, 0, 0}, {17.31f, .71f, 43.87f}, WHITE);
        box({0, .49f, 0}, {17.23f, .24f, 43.79f}, WINE);
        if (lod > 0)
            box({0, -.4f, 21.58f}, {16.42f, .13f, .49f}, GOLD);
    }
    box({0, 21.61f, 0}, {1.05f, .46f, 44.04f}, GOLD);
    sun({0, 18.25f, 21.5f}, 1.55f, 16);
    if (lod > 0) {
        for (int sign : {-1, 1}) {
            for (int k = 0; k < 6; k++) {
                float h = 1.88f - k * .23f;
                tri({(2.12f + k * 1.4f) * sign, 16.61f, 21.55f}, {(3.2f + k * 1.4f) * sign, 16.61f, 21.55f},
                    {(2.27f + k * 1.4f) * sign, 16.61f + h, 21.55f}, BRONZE);
            }
            for (int front : {-1, 1}) {
                ring({15.43f * sign, 17.4f, 21.43f * front}, .68f, .52f, .45f, GOLD, 6);
                ring({15.43f * sign, 17.85f, 21.43f * front}, .32f, .7f, 1.f, GOLD, 7);
                ring({15.43f * sign, 18.85f, 21.43f * front}, .7f, 0, .88f, GOLD, 7);
            }
        }
    }
}

static void house(V p, float w, float d, float h, int seed, int detail) {
    Scope m(p, seaFace + .24f * (rnd(seed) - .5f));
    float u = w * .5f, v = d * .5f, rh = w * .19f;
    int tile = rnd(seed + 14) < .31f ? WINE : rnd(seed + 14) < .64f ? GREY : STONE;
    int wall = skin(seed + 192);
    box({0, h * .5f, 0}, {w, h, d}, wall);
    tri({-u, h, v}, {u, h, v}, {0, h + rh, v}, wall);
    tri({-u, h, -v}, {u, h, -v}, {0, h + rh, -v}, wall);
    for (float f : {-1.f, 1.f}) {
        float x = f * (u + .2f);
        quad({0, h + rh, v + .22f}, {0, h + rh, -v - .22f}, {x, h - .08f, -v - .22f}, {x, h - .08f, v + .22f},
             tile);
        if (detail > 0) {
            box({x, h - .1f, 0}, {.14f, .2f, d + .42f}, GREY);
            box({f * u * .5f, h - 1.74f, v + .03f}, {.88f, 1.55f, .08f}, NAVY);
            box({u + .04f, h - 1.74f, f * v * .46f}, {.11f, 1.55f, .76f}, NAVY);
            if (detail > 1) {
                box({f * u * .5f, h - 2.51f, v + .17f}, {1.12f, .19f, .37f}, WHITE);
                box({u + .16f, h - 2.51f, f * v * .46f}, {.37f, .19f, 1.1f}, WHITE);
                if (h > 7.f)
                    box({u + .04f, h - 5.11f, f * v * .46f}, {.11f, 1.55f, .76f}, NAVY);
            }
        }
    }
    if (detail > 0) {
        if (rnd(seed + 45) < .43f)
            box({u * .48f, h + .36f, -v * .54f}, {.58f, 2.9f, .6f}, STONE);
        box({0, 1.47f, v + .031f}, {1.4f, 2.94f, .09f}, WOOD);
    }
    if (detail > 1) {
        box({0, h + rh, 0}, {.27f, .18f, d + .59f}, STONE);
        box({0, h - .21f, 0}, {w + .32f, .31f, d + .27f}, STONE);
        if (h > 7.f)
            box({0, h - 3.29f, 0}, {w + .25f, .2f, d + .28f}, WHITE);
        if (rnd(seed + 141) < .61f) {
            box({0, h - 2.84f, v + .58f}, {w + .11f, .21f, 1.51f}, WHITE);
            box({0, h - 1.9f, v + 1.2f}, {w, .12f, .13f}, WOOD);
            for (int i = -4; i <= 4; i++)
                box({u * .23f * i, h - 2.43f, v + 1.2f}, {.1f, .96f, .1f}, WOOD);
        }
    }
}
static void insulae() {
    // Successive rows carry the eye up to the sanctuary and the old rotunda.
    for (int side : {-1, 1}) {
        for (int k = 0; k < 2; k++) {
            float x = 27.6f + k * 9.2f, y = 5.5f + k * 6.7f;
            terrace({x, 0, side * 32.3f}, 9.2f, 51.f, y);
            for (int j = 0; j < 7; j++) {
                int seed = 538 + k * 65 + j * 430 + side * 309;
                float z = side * (11.f + j * 7.22f);
                float h = 6.82f + 5.1f * rnd(seed + 88);
                if ((k == 1 && side < 0 && abs(z + 35.f) < 7.f) ||
                    (lod > 1 && side < 0 && abs(z + 35.f) < 24.f))
                    continue;
                house({x, y, z}, 5.7f + 1.12f * rnd(seed + 5), 6.f + 1.52f * rnd(seed + 2), h, seed, lod);
                cypress(x - 3.5f, y, z + 3.47f, 6.f + 8.f * rnd(seed + 278), seed);
            }
        }
    }
    if (lod > 0) {
        for (int k = 0; k < 4; ++k) {
            int seed = 2573 + k * 391;
            float x = 45.61f + 15.f * k;
            for (float f : {-1.f, 1.f}) {
                float y = f < 0 ? 24.f : 13.f;
                terrace({x, 0, f * 62.f}, 15.f, 10.f, y);
                for (int j = -1; j <= 1; j += 2) {
                    house({x + j * 3.66f, y, f * 62.38f}, 6.56f, 6.33f, 6.7f + rnd(seed + 61 * j) * 9.f,
                          seed + 151 * j, lod - 1);
                    cypress(x - 3.f * j, y, f * 58.f, 10.f + rnd(seed + 11 * j) * 6.f, seed + 35 * j);
                }
            }
        }
        for (int j = 0; j < 8; ++j) {
            int seed = 9611 + j * 19;
            float h = 23.f + rnd(seed) * 8.f;
            terrace({102.f, 0, -56.f + j * 15.f}, 15.f, 14.96f, h);
            for (int k = -1; k <= 1; k += 2)
                house({102, h, -56.f + j * 15.f + k * 3.51f}, 6.14f, 8.95f, 7.2f + 7.f * rnd(seed + k),
                      seed + 7 * k, 0);
        }
    }
}
static void heights() {
    terrace({67.6f, 0, -35}, 55, 42.3f, 26);
    terrace({70.5f, 26, -35}, 52, 39, 5.6f);
    terrace({70.2f, 31.6f, -35}, 47, 36, 2.4f);
    sanctuary({70, 34, -35});
    terrace({67.6f, 0, 35}, 55, 42, 14);
    terrace({67.6f, 14, 35}, 47, 37.6f, 4);
    rotunda({67, 18, 34}, 15.34f, 13.f, 24, true);
    for (int i : {-1, 1}) {
        if (i == 1)
            for (int j = 0; j < 6; j++)
                cypress(44.f + 8.f * j, 26, -15.6f, 7.5f + 3.f * rnd(511 + j), 552 + j);
        for (int j = 0; j < 4; j++)
            cypress(47.5f + 10.f * j, 18, 34 + i * 15.6f, 10.f + 3.f * rnd(538 + j), 517 + j);
        for (int j = 0; j < 3; j++)
            cypress(42, 26, -35 + i * (8.f + 5.f * j), 9.f + 4.f * rnd(74 * j), 711 + j);
    }
    stairs({30, 0, 0}, 12, 10.f, 21.f, lod > 0 ? 51 : 14);
    stairs({51, 0, 0}, 12, 8.f, 17.f, lod > 0 ? 41 : 11);
    terrace({79, 0, 0}, 22, 17, 18);
    rotunda({79, 18, 0}, 6.4f, 9.7f, 10, false);
    // The west face of the citadel, buttressed and pierced by a covered ascent.
    if (lod > 0) {
        stairs({31.f, 12.2f, -35}, 10.21f, 13.8f, 8.6f, 38);
        stairs({39.6f, 26, -35}, 10.21f, 5.6f, 4.15f, 16);
        stairs({43.75f, 31.6f, -35}, 10.21f, 2.4f, 2.42f, 7);
        for (int side : {-1, 1}) {
            for (int j = 0; j < 3; j++) {
                float z = -35.f + side * (8.8f + j * 4.61f);
                column({39.5f, 12.2f, z}, 12.4f, .78f, 7, 1);
            }
            box({39.83f, 25.04f, -35.f + side * 13.7f}, {2.1f, .95f, 14.66f}, WHITE);
            for (int k = 0; k < 6; k++) {
                float x = 43.42f + 4 * k;
                box({x, 5.76f + 1.01f * k, side * 9.2f}, {4.f, 12.f + 2.01f * k, 6.f}, GREY);
                float level = 11.76f + 2.015f * k;
                box({x, level, side * 9.2f}, {4.3f, .62f, 6.41f}, WHITE);
                cypress(x, level, side * 9.f, 8 + 2 * rnd(k * 39), 355 + k);
            }
        }
    }
}
static void stoa() {
    Scope portico({0, 0, -15.73f});
    box({0, .23f, -4.f}, {27, .48f, 9.21f}, WHITE);
    box({0, .47f, -4.f}, {26.8f, .45f, 8.8f}, STONE);
    box({0, .75f, -4.f}, {26.4f, .22f, 8.42f}, WHITE);
    box({0, 4.61f, -6.f}, {25.72f, 8.31f, 2.f}, GREY);
    for (int k = -4; k <= 4; k++) {
        float x = k * 3.f;
        column({x, .86f, -.55f}, 7.42f, .58f, lod > 0 ? 12 : 5, lod);
        box({x, 3.37f, -4.97f}, {1.77f, 5.15f, .14f}, WOOD);
        if (lod > 0) {
            box({x, 5.98f, -4.72f}, {2.28f, .41f, .73f}, STONE);
            column({x, 1, -4.07f}, 7.12f, .51f, 8, lod - 1);
        }
    }
    box({0, 8.67f, -4.f}, {26.f, .82f, 8.6f}, WHITE);
    box({0, 9.48f, -4.f}, {26.5f, .89f, 9.f}, STONE);
    box({0, 10.07f, -4.f}, {26.96f, .37f, 9.35f}, WHITE);
    if (lod > 0) {
        for (int j = -8; j <= 8; j++)
            box({1.5f * j, 9.5f, .53f}, {.48f, .81f, .24f}, GREY);
    }
    for (int i : {-9, -3, 3, 9})
        drape({float(i), 9.f, .16f}, 1.08f, 4.1f, 319 + i);
    terrace({0, 0, -15}, 23, 15.6f, 9.f);
    if (lod > 0) {
        // Also face the portico towards the ships.
        for (int j = 0; j < 3; j++)
            column({-12.f, .86f, -2.77f - 2.18f * j}, 7.42f, .58f, 9, lod - 1);
        for (int j = 0; j < 3; j++) {
            float z = -9.f - 5.1f * j;
            box({-11.97f, 4.14f, z}, {.22f, 7.65f, 2.89f}, STONE);
            box({-12.1f, 4.14f, z}, {.19f, 6.6f, 2.19f}, GREY);
            box({-12.13f, 4.14f, z}, {.28f, 5.8f, 1.57f}, NAVY);
        }
    }
    rotunda({0, 9, -15}, 7.2f, 8.1f, 12, false);
    for (int j : {-1, 1}) {
        cypress(j * 9.f, 9, -13, 8.88f, 944 + j);
        cypress(j * 8.53f, 9, -11.27f, 6.88f, 945 + j);
    }
}
// The old imperial road leads up the eastern ridge. Rows of
// narrower houses and cliffside galleries give the large orders their scale.
static void acroterion(V p, float h, float azimuth) {
    Scope s(p, azimuth, h);
    ring({0, 0, 0}, .19f, .19f, .044f, STONE, 7);
    ring({0, .044f, 0}, .19f, .12f, .08f, BRONZE, 7);
    ring({0, .12f, 0}, .163f, .084f, .395f, GOLD, 8);
    ring({0, .51f, 0}, .085f, .132f, .22f, GOLD, 7);
    ring({0, .73f, 0}, .132f, .06f, .05f, GOLD, 7);
    ball({0, .856f, 0}, {.065f, .09f, .072f}, GOLD, 6);
    rod({0, .739f, 0}, {0, .82f, 0}, .04f, BRONZE, 5);
    for (float a : {-1.f, 1.f}) {
        rod({.098f * a, .73f, 0}, {a * .19f, .65f, .022f}, .046f, GOLD, 5);
        rod({a * .19f, .65f, .022f}, {a * .176f, .784f, .107f}, .034f, GOLD, 5);
        // Gilded wings carved in stepped feathers
        for (int k = 0; k < 5; k++) {
            V end((.59f - .062f * k) * a, 1.07f - .101f * k, -.18f);
            tri({a * .07f, .67f, -.025f}, {a * .31f, .88f - .06f * k, -.13f}, end, GOLD);
            tri({a * .084f, .59f, -.035f}, {a * .35f, .83f - .08f * k, -.14f}, end, GOLD);
        }
    }
}
static void obelisk(V p, float h, float yaw = seaFace) {
    Scope s(p, yaw, h);
    constexpr float r = .064f;
    box({0, .031f, 0}, {.23f, .064f, .23f}, GREY);
    box({0, .137f, 0}, {.17f, .161f, .17f}, WHITE);
    box({0, .214f, 0}, {.193f, .027f, .193f}, GOLD);
    for (int i = 0; i < 4; i++) {
        Scope m(V(0), i * PI / 2);
        quad({-r, .22f, r}, {r, .22f, r}, {.026f, .9f, .026f}, {-.026f, .9f, .026f}, STONE);
        tri({-.026f, .9f, .026f}, {.026f, .9f, .026f}, {0, 1, 0}, GOLD);
        if (lod > 1) {
            sun({0, .132f, .086f}, .066f, 12);
            quad({-.016f, .25f, r}, {.016f, .25f, r}, {.008f, .86f, .031f}, {-.008f, .86f, .031f}, GREY);
            for (int j = 0; j < 9; j++) {
                float y = .305f + .062f * j, z = r - (y - .22f) * .055f + .005f;
                tri({-.011f, y, z}, {.011f, y, z}, {0, y + .028f, z - .001f}, GOLD);
            }
        }
    }
}
static void banner(V p, float width, float h, int seed) {
    Scope s(p, 0, width / 3.7f);
    drape({0, 0, 0}, 3.7f, h * 3.7f / width, seed);
}
// A covered ambulatory on top of a giant vaulted platform.
static void arcade(V p, int bays, float bay, float h, float yaw, bool cloth) {
    Scope s(p, yaw);
    float r = bay * .39f, spring = h - r - .12f * bay;
    int d = lod;
    float w = bays * bay;
    for (int i = 0; i <= bays; i++) {
        float x = bay * i - w * .5f;
        box({x, h * .5f, 0}, {bay - 2 * r, h, 4.85f}, STONE);
        if (d > 1) {
            box({x, spring, 0}, {bay * .31f, .54f, 5.55f}, WHITE);
            box({x, spring * .13f, 0}, {bay * .32f, spring * .26f, 5.89f}, GREY);
        }
        if (i < bays)
            span(x + bay * .5f, spring, r, h, 4.85f, d > 1 ? 9 : 5, d > 1 ? .44f : 0, false);
        if (cloth && i > 0 && i < bays && i % 2 == 1)
            banner({x, h + .45f, 3.11f}, bay * .36f, h * .76f, 23 * i + bays);
    }
    box({0, h + .38f, 0}, {w + bay * .33f, .82f, 6.02f}, WHITE);
    box({0, h + 1.f, 0}, {w + bay * .26f, .58f, 5.25f}, GREY);
    if (d > 1) {
        box({0, h + 1.45f, 0}, {w + bay * .35f, .38f, 5.88f}, WHITE);
        for (int i = 0; i < 2 * bays + 1; i++)
            box({-.5f * w + .5f * bay * i, h + 1.99f, 2.2f}, {1.06f, .96f, .94f}, STONE);
    }
}
static void pharos(V p, float h, float azimuth) {
    Scope plinth(p, azimuth, h / 60.f);
    box({0, 1.7f, 0}, {16.4f, 3.5f, 16.4f}, GREY);
    box({0, 4, 0}, {15.53f, 1.2f, 15.53f}, WHITE);
    box({0, 15.12f, 0}, {13.6f, 21.1f, 13.6f}, STONE);
    box({0, 25.54f, 0}, {16.2f, 1.14f, 16.2f}, WHITE);
    box({0, 26.48f, 0}, {15.75f, .78f, 15.75f}, GOLD);
    box({0, 27.56f, 0}, {14.46f, 1.43f, 14.46f}, WHITE);
    for (int i = 0; i < 4; i++) {
        Scope s(V(0), i * PI * .5f);
        box({6.62f, 14.8f, 6.62f}, {1.44f, 20.88f, 1.44f}, WHITE);
        if (lod > 1) {
            for (int j = 0; j < 3; j++)
                for (int k : {-1, 1})
                    box({k * 4.25f, 8.4f + 6.4f * j, 6.83f}, {1.11f, 3.51f, .17f}, NAVY);
            box({0, 23.79f, 6.89f}, {13.f, .44f, .36f}, WHITE);
        }
        if (i < 2)
            banner({0, 25.4f, 7.88f}, 5.6f, 18.6f, 771 + i);
    }
    ring({0, 28.22f, 0}, 6.71f, 5.91f, 13.8f, WHITE, 8, PI / 8);
    for (int k = 0; k < 8; k++) {
        Scope s(V(0), k * PI / 4);
        column({2.55f, 28, 5.92f}, 14.12f, .55f, 6, 0);
        box({0, 34.87f, 5.93f}, {1.61f, 10.24f, .19f}, NAVY);
    }
    ring({0, 42, 0}, 6.21f, 7.5f, 1.7f, WHITE, 8, PI / 8);
    ring({0, 43.7f, 0}, 7.5f, 7.5f, .6f, GOLD, 8, PI / 8);
    ring({0, 44.3f, 0}, 7.9f, 7.9f, .61f, STONE, 8, PI / 8);
    ring({0, 44.91f, 0}, 7.9f, 0, 0, WHITE, 8, PI / 8);
    rotunda({0, 44.88f, 0}, 4.73f, 6.92f, 10, false);
    acroterion({0, 56.8f, 0}, 5.9f, 0);
}
// Rhythmic roof masses on the slopes. Every block has a gable and cornice,
// but only windows large enough to read in a harbour view are modelled.
static void quarter(V p, int count, float yaw, float y0, float falloff, int seed, bool near) {
    Scope s(p, yaw);
    int rows = lod > 1 ? 3 : 1;
    for (int i = 0; i < count; i++) {
        float x = i * 7.2f;
        float y = y0 + falloff * sin(PI * (i + .5f) / count) + 3.4f * rnd(seed + i);
        float height = y + 4.7f * rows - 4.7f;
        box({x, y * .5f, -4}, {7.22f, y, 8.f}, GREY);
        box({x, y, -3.87f}, {7.39f, .66f, 8.61f}, STONE);
        for (int j = 0; j < rows; j++) {
            int n = seed + 103 * i + j * 391;
            float z = -3.69f - j * 8.f, h = 6.f + 8.f * rnd(n + 3);
            V q(x, y + j * 4.7f, z);
            if (j)
                box({x, q.y * .5f, z}, {7.24f, q.y, 8.23f}, STONE);
            {
                Scope facade(q, PI * .5f);
                house(V(0), 5.93f + .91f * rnd(n), 6.1f + .89f * rnd(n + 4), h, n, near && lod > 1 ? 1 : 0);
            }
            if (j == 0 && i % 3 == 0)
                cypress(x + 2.99f, y, .18f, 11.91f + rnd(n) * 4.1f, n);
        }
        if (i % 9 == 0 && (i || !near)) {
            box({x, height + 7.f, 3.6f - 8.f * rows}, {6.26f, 16.04f, 6.28f}, STONE);
            box({x, height + 15.f, 3.6f - 8.f * rows}, {7.1f, .72f, 7.1f}, WHITE);
            ring({x, height + 15.19f, 3.6f - 8.f * rows}, 4.96f, 0.f, 4.11f, GREY, 4, PI / 4);
        }
    }
}
// Colonnaded palaces belong to the far ridge. Their broad architraves and
// triangular pediments are designed for oblique views from the coast.
static void palace(V p, float yaw, float scale, int count) {
    Scope s(p, yaw, scale);
    float w = 6.f * count;
    box({0, 4.82f, 0}, {w + 2.f, 9.73f, 25.51f}, STONE);
    box({0, 9.93f, 0}, {w + 3.32f, .93f, 26.9f}, WHITE);
    box({0, 17.13f, -.68f}, {w - 7.f, 14.01f, 14.45f}, GREY);
    for (int j = 0; j < count; j++) {
        float x = (j - (count - 1) * .5f) * 6.f;
        column({x, 10.3f, 10.3f}, 13.67f, 1.25f, 6, 0);
        if (j % 3 == 1)
            banner({x, 24, 12.52f}, 3.42f, 15.f, 390 + j);
    }
    for (int i : {-1, 1})
        for (int k = 0; k < 4; k++) {
            column({i * (.5f * w - 3), 10.3f, 4.93f - 5.08f * k}, 13.67f, 1.23f, 6, 0);
        }
    box({0, 25.f, 0}, {w, 2.3f, 25.6f}, WHITE);
    box({0, 26.29f, 0}, {w + 1.44f, .58f, 26.4f}, STONE);
    tri({-w * .5f, 26.51f, 13.f}, {w * .5f, 26.51f, 13.f}, {0, 32.68f, 13.f}, STONE);
    for (int i : {-1, 1}) {
        quad({0, 32.68f, 13.42f}, {i * .51f * w, 26.53f, 13.42f}, {i * .51f * w, 26.53f, -13.42f},
             {0, 32.68f, -13.42f}, GREY);
        rod({0, 32.68f, 13.42f}, {i * .51f * w, 26.53f, 13.42f}, .46f, WHITE, 4);
        acroterion({i * .44f * w, 27.3f, 11.2f}, 4.f, 0);
    }
    sun({0, 28.65f, 13.11f}, 2.16f, 14);
}
static void upperCity() {
    // The water comes down along the north cliffs, then crosses the ravine.
    terrace({56, 0, -79}, 33, 30, 16);
    palace({56, 16, -79}, -.83f, .7f, 7);
    arcade({-4.f, 0, -70}, 5, 16.f, 24.f, .04f, true);
    arcade({-4.f, 25.51f, -70}, 15, 16.f / 3, 6.6f, .04f, false);
    pharos({-39.3f, 0, -69}, 37.f, -.71f);
    pharos({35.24f, 0, -71.2f}, 35.5f, -.76f);
    // Opposite hill and rising neighbourhoods between bridges.
    quarter({22, 0, -161}, 12, seaFace, 4, 8, 3455, true);
    quarter({33, 0, 62}, 17, seaFace, 9, 9, 9125, true);
    terrace({82, 0, 84}, 28, 28, 31);
    palace({82, 31, 84}, seaFace, .84f, 7);
    terrace({112, 0, 9}, 36, 35, 28);
    pharos({112, 28, 9}, 38, seaFace);
    terrace({105, 0, -32}, 23, 16, 34);
    obelisk({105, 34, -32}, 18.f);
    arcade({106, 23.f, 45}, 4, 15.f, 19.6f, seaFace, true);
    terrace({108, 0, 45}, 12, 62, 23);
    pharos({104, 23, 69}, 38.5f, seaFace);
    if (lod > 1) {
        quarter({108, 0, -183}, 19, seaFace, 8, 7, 9413, false);
        quarter({161, 0, -247}, 75, seaFace, 5, 21, 3241, false);
        quarter({74, 0, -219}, 20, seaFace, 2, 12, 3872, false);
        quarter({-18, 0, 71}, 24, seaFace, 1, 9, 1442, true);
        for (int i = -3; i < 4; i++) {
            if (i == 0 || i == -2)
                continue;
            float z = i * 59.f + 11.f * rnd(i * 30);
            float y = 23 + 9 * rnd(i * 52);
            terrace({150, 0, z}, 32, 48, y);
            palace({150, y, z}, seaFace, .62f + .4f * rnd(i * 9), 8);
        }
        arcade({133, 14, -38}, 8, 16.f, 18.7f, seaFace, false);
        terrace({133, 0, -38}, 8, 135, 14);
        quarter({-19, 0, -206}, 16, seaFace, 1, 6, 7733, false);
    }
}
static void promontory() {
    Scope court({-11, 0, 42});
    terrace({3, 0, 1.f}, 23.6f, 19.6f, 3.22f);
    stairs({-16.2f, 0, 1}, 10.32f, 3.22f, 7.72f, 17);
    obelisk({-3.2f, 3.2f, 1.f}, 20.6f);
    for (float f : {-1.f, 1.f}) {
        for (int j = 0; j < 5; j++) {
            float x = -6.f + j * 4.31f;
            column({x, 3.2f, 1 + 8 * f}, 9.42f, .84f, 9, 1);
        }
        box({2.7f, 13.1f, 1 + 8 * f}, {19.91f, 1.21f, 2.21f}, STONE);
        box({2.7f, 13.94f, 1 + 8 * f}, {20.4f, .57f, 2.48f}, WHITE);
        for (int i : {-1, 1})
            acroterion({2.7f + 8.63f * i, 14.19f, 1 + 8 * f}, 4.18f, seaFace);
        for (int j = 0; j < 4; j++)
            cypress(-12.f + j * 4.91f, 0, 1 + 11 * f, 6.32f + 2.41f * rnd(j + 79), j);
    }
    for (float z : {-8.f, 10.f}) {
        Scope m({-6.99f, 13.69f, z}, seaFace);
        drape({0, 0, 0}, 2.41f, 8.46f, 433 + int(z));
    }
}

static void arbor(V p, float r, int n) {
    Scope s(p, 0, r);
    const float sway = .72f * sin(13.f * p.x + .81f * p.z);
    for (int i = 0; i < n; i++) {
        float u = (i + .5f) / n;
        float l = (.52f + .51f * sin(u * PI)) * (.48f + .49f * rnd(n + 787 * i));
        float x = 1.55f * u - .77f;
        V a(x, 0.f, 0.f), b = a + V(sway * .17f, -l, .14f);
        rod(a, b, .014f, NAVY, 3);
        for (int k = 0; k < 8; k++) {
            V c = glm::mix(a, b, k * .122f);
            float side = k % 2 ? 1.f : -1.f;
            int ink = k % 3 ? NAVY : (i + k) % 3 ? RED : WINE;
            quad(c, c + V(.11f * side, 0, .07f), c + V(.18f * side, -.19f, .1f),
                 c + V(.027f * side, -.11f, .12f), ink);
        }
    }
}
static void colonnades() {
    // Flowered galleries soften the juncture of old and new stone.
    {
        Scope s({18, 0, 0}, seaFace);
        for (int i : {-1, 1}) {
            acroterion({i * 5.32f, 22.17f, 1.f}, 3.94f, 0);
            acroterion({i * 11.91f, 22.17f, 1.f}, 3.33f, 0);
            for (int j = 0; j < 2; j++) {
                float x = (7.6f + 8.25f * j) * i;
                box({x, 17.48f, 6.27f}, {2.61f, .57f, .32f}, BRONZE);
                for (int k = -3; k <= 3; k++)
                    box({x + k * .34f, 17.49f, 6.5f}, {.19f, .52f, .19f}, GOLD);
                arbor({x, 3.26f, 6.45f}, 1.07f, 7);
            }
        }
        // Coffer borders along the visible intrados.
        {
            for (int j = 0; j < 18; j++) {
                float a = j * PI / 18, b = (j + 1) * PI / 18;
                for (float z : {2.65f, 1.23f, -.19f, -1.61f, -3.03f}) {
                    V u = arc(a, 5.97f, z) + V(0, 8.9f, 0), v = arc(b, 5.97f, z) + V(0, 8.9f, 0);
                    quad(u, v, v + V(0, 0, .11f), u + V(0, 0, .11f), BRONZE);
                    quad(u, u + V(0, 0, 1.41f), glm::mix(u, v, .092f) + V(0, 0, 1.41f), glm::mix(u, v, .092f),
                         GOLD);
                }
            }
        }
    }
    // Two rows of vaulted colonnades above the temple approach.
    arcade({24, 5.51f, 35}, 6, 7.49f, 9.61f, seaFace, false);
    arcade({26.13f, 16.71f, 35}, 6, 7.49f, 6.6f, seaFace, true);
    terrace({31.4f, 0, 35}, 13.5f, 47.61f, 15.9f);
    for (int i = -3; i <= 3; i++) {
        float z = 35.f + i * 7.49f;
        if (i != 0)
            cypress(25.f, 24.74f, z, 5.3f + rnd(i * 52) * 4.f, 493 + i);
        if (i % 2 == 0) {
            Scope f({23.19f, 16.27f, z}, seaFace);
            arbor({0, 0, 0}, 2.32f, 17);
        }
    }
    // Sanctuary court. The peak carries a winged bronze victory.
    acroterion({48.71f, 55.82f, 35}, 4.21f, seaFace);
    for (int i : {-1, 1}) {
        acroterion({48.98f, 35.57f, 35 + i * 12.24f}, 4.81f, seaFace);
        Scope f({44.9f, 33.92f, 35 + i * 6.67f}, seaFace);
        drape({0, 0, 0}, 2.3f, 8.f, 311 + i);
    }
    // Continuous portico over the north quay, visible between the guardian
    // and the gate. The small dormers help separate balconies from housetops.
    arcade({0, 10.28f, -19.6f}, 5, 5.f, 5.29f, 0, false);
    for (int i = -2; i <= 2; i++) {
        arbor({6.f * i, 9.62f, -14.97f}, 1.3f, 10);
        cypress(5.77f * i, 16.83f, -20.2f, 5.f + 2.4f * rnd(i + 3), 415 + i);
    }
    // Courtyard gardens protect the inhabited flanks.
    for (int i = 0; i < 4; i++) {
        for (int j = 0; j < 4; j++) {
            float z = -18.f - 9.3f * i;
            cypress(28.2f + j * .9f, 5.47f, z + 1.31f * j, 6.1f + 6.f * rnd(j + 81 * i), 143 * i + j);
        }
    }
}
// Pergolas, dyed cloth and loggias along the adjoining quays enter frame
// in the closing crane move. Their scale is set by the benches below.
static void gardens() {
    {
        Scope q({-24, 0, 70}, seaFace);
        box({0, 2.77f, 0}, {22, 5.63f, 8.42f}, GREY);
        box({0, 5.83f, 0}, {22.93f, .59f, 9.04f}, WHITE);
        for (int k = 0; k < 5; k++) {
            float x = (k - 2) * 4.1f;
            column({x, 6.12f, 3.71f}, 7.72f, .53f, 8, 1);
            box({x, 2.51f, 4.24f}, {2.14f, 5.23f, .27f}, BRONZE);
            box({x, 5.18f, 4.32f}, {2.53f, .3f, .47f}, STONE);
            if (k % 2)
                arbor({x, 5.92f, 4.66f}, 1.66f, 17);
        }
        box({0, 14.37f, 0}, {19.41f, 1.11f, 9.12f}, WHITE);
        box({0, 15.1f, 0}, {20.11f, .51f, 9.54f}, STONE);
        for (float side : {-1.f, 1.f}) {
            for (int j = 0; j < 3; j++)
                column({9.f * side, 6.12f, 1.2f - j * 2.65f}, 7.72f, .55f, 8, 1);
            drape({8.25f * side, 14.47f, 4.52f}, 2.48f, 6.5f, 445 + int(side));
            for (int j = -1; j <= 1; j++)
                cypress(8.51f * side, 15.35f, j * 2.88f, 4.7f + 2.2f * rnd(j * 93), 519 + j);
            for (int j = 0; j < 5; j++)
                cypress(11.14f * side, 0, 2.42f * j - 4.42f, 4.f + 6 * rnd(j * 221), 619 + j);
        }
        for (int i = 0; i < 3; i++) {
            float x = 5.4f * (i - 1);
            house({x, 15.39f, 0}, 4.71f, 6.22f, 5.3f + 2.2f * rnd(i * 6), 145 + i, 2);
        }
    }
    {
        Scope q({-22, 0, -90}, seaFace);
        terrace({0, 0, 0}, 26, 9, 5.48f);
        arcade({0, 5.41f, 3.51f}, 4, 6.f, 9.f, 0, true);
        for (int i = -4; i <= 4; i++)
            cypress(i * 2.73f, 16.f, 3.32f, 4.2f + 2.8f * rnd(110 + i), 299 + i);
        for (int j = -3; j <= 3; j++)
            column({j * 4.f, 0, 5.31f}, 5.68f, .51f, 7, 0);
    }
    // Relieve the blank retaining walls of the lower district.
    for (int i = 0; i < 4; i++) {
        float x = 2.f + i * 5.5f;
        float h = 11 + 3.f * rnd(i + 111);
        box({x, h * .5f, 59.f}, {5.5f, h, 12.f}, GREY);
        box({x, h, 59.f}, {5.77f, .58f, 12.7f}, STONE);
        for (int j = -1; j <= 1; j++)
            column({x + 1.68f * j, 0, 52.51f}, h, .5f, 7, 1);
        if (i % 2) {
            cypress(x, h + .21f, 54.82f, 8.1f + 3.f * rnd(i), 19 + i);
            cypress(x - 1.69f, h + .21f, 55.98f, 5.5f + 3.f * rnd(i), 29 + i);
        }
    }
    arcade({-1.2f, 0, 67.82f}, 4, 7.f, 9.54f, seaFace, true);
    // Pilgrims ascending the processional stair appear through the arch.
    for (int i = 0; i < 61; i++) {
        float u = .8f + 35.f * rnd(536 + i) + .76f * sin(t * .91f + i * 1.28f);
        int ink = i % 4 ? i % 7 ? LINEN : RED : NAVY;
        float y = (u < 21 ? ceilf(u * 51 / 21) * 10 / 51 : 10 + ceilf((u - 21) * 41 / 17) * 8 / 41);
        V foot(30 + u, y, 10 * (rnd(198 + i) - .5f));
        rod(foot + V(0, .62f, 0), foot + V(0, 1.39f, 0), .22f, ink, 4);
        ring(foot, .23f, .21f, .9f, ink, 5);
        ball(foot + V(0, 1.55f, 0), {.151f, .182f, .145f}, BRONZE, 4);
    }
}
static void city(int detail) {
    lod = detail;
    gate();
    if (detail < 0)
        return;
    curtain();
    aqueduct();
    // Looking in from the water, the sanctuary stands on the right and
    // the bronze dome on the left. Both align with the rising central stair.
    {
        Scope s;
        scaleBy({1, 1, -1});
        heights();
        insulae();
    }
    stoa();
    if (detail > 0)
        upperCity();
    if (detail > 1) {
        promontory();
        colonnades();
        gardens();
    }
}

// A row of shops on the south edge of the way. Keep the recess behind
// each bench clear for the actors, the display and the public aisle separate.
static void amphora(V p, float h, int clay, int band, float a) {
    Scope s(p, a, h);
    constexpr float profile[][2] = {
        {.097f, 0},     {.116f, .056f}, {.089f, .068f}, {.143f, .23f}, {.209f, .43f}, {.228f, .596f},
        {.226f, .63f},  {.21f, .68f},   {.183f, .723f}, {.117f, .77f}, {.082f, .8f},  {.071f, .917f},
        {.096f, .943f}, {.112f, .95f},  {.11f, 1.f},    {.086f, 1.f},  {.078f, .95f}, {0, .935f}};
    for (int i = 1; i < 18; i++) {
        auto [r0, y0] = profile[i - 1];
        auto [r1, y1] = profile[i];
        bool painted = i == 1 || i == 4 || i == 6 || i == 9 || i == 14;
        ring({0, y0, 0}, r0, r1, y1 - y0, i > 15 ? INK : painted ? band : clay, 12);
    }
    for (float f : {-1.f, 1.f}) {
        V m(f * .186f, .924f, 0), v(f * .256f, .848f, 0);
        rod({f * .072f, .878f, 0}, m, .022f, band, 5);
        rod(m, v, .022f, band, 5);
        rod(v, {f * .19f, .707f, 0}, .022f, band, 5);
    }
    for (int i = 0; i < 8; i++) {
        float q = i * TAU / 8;
        tri(circle(q - .216f, .218f, .453f), circle(q + .216f, .218f, .453f), circle(q, .234f, .58f), band);
    }
}
static void basket(V p, float r, int fruit, int seed) {
    Scope s(p, 0, r);
    ring({0, 0, 0}, .7f, 1.f, .52f, WOOD, 12);
    for (int k = 1; k <= 4; k++) {
        float y = .113f * k;
        ring({0, y, 0}, .72f + .59f * y, .745f + .59f * y, .044f, GOLD, 12);
    }
    ring({0, .52f, 0}, 1.016f, 1.018f, .094f, LINEN, 12);
    ring({0, .61f, 0}, 1.016f, .88f, .007f, STONE, 12);
    ring({0, .36f, 0}, .91f, 0, 0, INK, 12);
    for (int i = 0; i < 16; i++) {
        float dist = .77f * sqrt(i / 15.f), a = i * 2.4f;
        V spot = circle(a, dist, .89f - .44f * dist + .07f * rnd(seed + i));
        ball(spot, V(.23f, .24f, .23f), i % 7 == 0 ? STONE : fruit, 9);
        V stem = spot + V(.016f, .18f, 0);
        if (i % 3 == 1) {
            V tip = stem + circle(1.1f * a, .31f, .19f);
            tri(stem, tip, stem + circle(a * 1.1f + .5f, .15f, .2f), NAVY);
        }
    }
}
static V cloth(float x, float v, float h, float seed) {
    float w = sin(x * 9.f + v * 1.63f + seed + .7f * t);
    return {x, h + (1 - v) * .97f - .37f * sin(PI * v) + .036f * w, -1.61f + v * 2.67f};
}
static void stall(int j) {
    float phase = 2.71f * j;
    Scope booth({-9.f + j * 4.2f, 0, -5.f});
    float h = 2.49f + .05f * sin(phase);
    int ink[] = {WINE, RED, NAVY, RED};
    int stripe = ink[j];
    // Wind ripples move along the valance.
    for (int i = 0; i < 13; i++) {
        float left = (i - 6.5f) * .305f, right = left + .305f;
        int pigment = i % 2 == 1 ? LINEN : stripe;
        for (int k = 0; k < 8; k++) {
            float a = k * .125f, b = a + .125f;
            quad(cloth(left, a, h, phase), cloth(right, a, h, phase), cloth(right, b, h, phase),
                 cloth(left, b, h, phase), pigment);
        }
        V v = cloth(left, 1, h, phase), w = cloth(right, 1, h, phase);
        auto end = [&](V a) {
            float q = sin(a.x * 1.48f + phase + 3.21f * t);
            return a + V(.015f * q, -.158f + .022f * q, .071f + .06f * q);
        };
        V u = end(v), q = end(w);
        quad(v, w, q, u, pigment);
        tri(u, q, (q + u) * .5f + V(0, -.054f, .015f), pigment);
        quad(u, q, q + V(0, .021f, .001f), u + V(0, .021f, .001f), GOLD);
    }
    for (float f : {-1.f, 1.f}) {
        float x = f * 1.76f;
        for (int k = 0; k < 2; k++) {
            float z = k == 0 ? -1.45f : .84f, top = k == 0 ? h + .94f : h - .04f;
            rod({x, 0, z}, {x, top + .22f, z}, .043f, WOOD);
            rod({x, top + .14f, z}, {x, top + .25f, z}, .066f, GOLD);
            rod({x, top - .39f, z}, {x - f * .4f, top - .06f, z}, .027f, WOOD);
            for (float hh : {.62f, 1.16f, top - .27f})
                rod({x, hh, z}, {x, hh + .084f, z}, .058f, LINEN);
        }
        rod({x, .09f, .72f}, {x, .09f, .03f}, .068f, WOOD);
    }
    rod({-1.98f, h - .04f, .84f}, {1.98f, h - .04f, .84f}, .036f, WOOD);
    rod({-1.98f, h + .89f, -1.45f}, {1.98f, h + .89f, -1.45f}, .042f, WOOD);
    box({0, .82f, .66f}, {3.53f, .107f, .72f}, WOOD);
    box({0, .762f, .67f}, {3.49f, .034f, .74f}, GOLD);
    for (int i = -7; i <= 7; i++)
        box({i * .229f, .405f, .87f}, {.222f, .751f, .062f}, i % 6 == 3 ? BRONZE : WOOD);
    for (float y : {.08f, .693f})
        box({0, y, .921f}, {3.44f, .08f, .068f}, BRONZE);
    box({0, .891f, .66f}, {1.44f, .032f, .81f}, LINEN);
    box({0, .572f, 1.046f}, {1.44f, .65f, .024f}, LINEN);
    for (float x : {-.62f, .62f})
        box({x, .57f, 1.065f}, {.052f, .647f, .018f}, stripe);
    box({0, .322f, 1.064f}, {1.44f, .043f, .02f}, stripe);
    for (int i = 0; i < 5; i++) {
        float x = (i - 2) * .66f, z = .646f + .044f * sin(phase + i);
        int variety = (j * 2 + i) % 4;
        if (j == 0 || j == 3 || i == 3) {
            int palette[] = {RED, WHITE, NAVY, STONE};
            amphora({x, .893f, z}, .51f + .39f * rnd(882 + j * 819 + i), palette[variety],
                    variety == 2 ? GOLD : BRONZE, phase + i);
        } else {
            int crop[] = {RED, LINEN, WINE, GOLD};
            basket({x, .892f, z}, .315f, crop[variety], 512 + j * 236 + i);
        }
    }
    // Tall storage jars and bunches of drying herbs.
    for (float side : {-1.f, 1.f}) {
        float x = 1.51f * side;
        amphora({x, 0, .018f}, .91f + .24f * side, STONE, BRONZE, .61f * side);
        amphora({1.91f * side, 0, .21f + (side > 0 ? .38f : 0)}, .67f, RED, WINE, .3f * side);
        for (int k = 0; k < 3; k++) {
            V a(x - .15f * side * k, h - .068f, .86f),
                b = a + V(.036f * sin(phase + t), -.19f - .07f * (k % 2), .034f);
            rod(a, b, .008f, LINEN, 4);
            for (int l = 0; l < 7; l++) {
                float a = l * 2.39f;
                V tip =
                    b + circle(a, .069f + .053f * rnd(335 + l), -.137f - .18f * rnd(k * 153 + j * 144 + l));
                V base = glm::mix(b, tip, .31f), u = glm::mix(b, tip, .77f);
                V side = circle(a + PI * .5f, .033f);
                int bio = k == 0 ? RED : NAVY;
                rod(b, base, .006f, WOOD, 4);
                quad(base, u + side, tip, u - side, bio);
                tri(base, u, tip, k == 0 ? WINE : INK);
            }
        }
    }
}
inline void pedestal() {
    Scope s({-23, 0, -23}, seaFace);
    box({0, 3.41f, 0}, {14.1f, 6.8f, 14.1f}, GREY);
    for (int k = 0; k < 4; k++) {
        float span = 17.44f - .77f * k;
        box({0, .15f + .30f * k, 0}, {span, .31f, span}, WHITE);
    }
    box({0, 1.35f, 0}, {14.78f, .33f, 14.78f}, STONE);
    box({0, 6.14f, 0}, {14.77f, .39f, 14.77f}, STONE);
    box({0, 6.41f, 0}, {14.85f, .19f, 14.85f}, GOLD);
    box({0, 6.75f, 0}, {15.3f, .52f, 15.3f}, WHITE);
    for (int k = 0; k < 4; k++) {
        Scope m(V(0), k * PI * .5f);
        box({0, 3.72f, 7.1f}, {10.46f, 3.91f, .21f}, WHITE);
        box({0, 3.72f, 7.22f}, {9.98f, 3.43f, .12f}, BRONZE);
        sun({0, 3.72f, 7.3f}, 1.56f, 16);
        for (float f : {-1.f, 1.f}) {
            box({f * 6.33f, 3.72f, 7.06f}, {.91f, 4.62f, .54f}, STONE);
            for (int j = 0; j < 4; j++) {
                float y = 4.84f - .51f * j;
                tri({1.11f * f, y - .42f, 7.32f}, {4.56f * f, y + .06f, 7.32f},
                    {(3.71f - .36f * j) * f, y - .56f, 7.32f}, GOLD);
            }
        }
    }
}
static void market() {
    for (int j = 0; j < 4; j++)
        stall(j);
}
} // namespace civ
