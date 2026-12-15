#pragma once
#include "city.hpp"
namespace civ {
namespace portal {
constexpr float width = 5.58f, centre = 4.24f, half = PI * .5f;
static const V depth(0, 0, 1);
static void plane(V p, float w, float h, int ink) {
    V a(w * .5f, 0, 0), b(0, h * .5f, 0);
    quad(p - a - b, p + a - b, p + a + b, p - a + b, ink);
}
static void bevel(V p, float w, float h, float lip, float rise, int metal) {
    V corners[] = {{-1, -1, 0}, {1, -1, 0}, {1, 1, 0}, {-1, 1, 0}};
    V size(w * .5f, h * .5f, 0), inner = size - V(lip, lip, 0);
    for (int i = 0; i < 4; i++) {
        V u = corners[i], v = corners[(i + 1) % 4];
        quad(p + u * size, p + v * size, p + v * inner + depth * rise, p + u * inner + depth * rise, metal);
    }
}
static void nail(V p, float r, int ink) {
    for (int i = 0; i < 7; i++) {
        V a = arc(i * TAU / 7, r), b = arc((i + 1) * TAU / 7, r), z = depth * (r * .53f);
        quad(p + a, p + b, p + b * .68f + z, p + a * .68f + z, ink);
        tri(p + z, p + a * .68f + z, p + b * .68f + z, ink);
    }
}
// A forged lion ring, polished at the edge by generations of hands.
static void lion(V p) {
    Scope here(p);
    disk(0, 0, 0, .438f, INK, 26);
    disk(0, 0, .013f, .405f, GOLD, 26);
    disk(0, 0, .019f, .387f, NAVY, 26);
    for (int i = 0; i < 23; i++) {
        float a = TAU * i / 23.f;
        V inner = arc(a, .165f, .089f), tip = arc(a + .09f, .375f - .071f * rnd(i), .038f);
        V u = arc(a - .16f, .26f, .043f), v = arc(a + .19f, .26f, .044f), m = arc(a + .02f, .286f, .075f);
        tri(inner, u, m, BRONZE);
        tri(inner, v, m, i % 4 == 1 ? GOLD : STEEL);
        tri(tip, u, m, STEEL);
        tri(tip, v, m, BRONZE);
    }
    ball({0, .011f, .071f}, {.205f, .22f, .058f}, BRONZE, 12);
    for (float f : {-1.f, 1.f}) {
        ball({.152f * f, .169f, .066f}, {.074f, .081f, .026f}, BRONZE, 8);
        ball({.154f * f, .17f, .085f}, {.047f, .049f, .021f}, INK, 7);
        ball({.106f * f, -.021f, .106f}, {.104f, .096f, .034f}, STEEL, 8);
        ball({.092f * f, .056f, .134f}, {.058f, .023f, .021f}, INK, 8);
        ball({.089f * f, .056f, .151f}, {.018f, .018f, .009f}, GOLD, 7);
        tri({.021f * f, .04f, .168f}, {.194f * f, .109f, .109f}, {.113f * f, .151f, .123f}, GOLD);
        tri({.021f * f, .04f, .168f}, {.194f * f, .109f, .109f}, {.112f * f, .074f, .164f}, BRONZE);
        ball({.056f * f, -.079f, .135f}, {.077f, .068f, .042f}, BRONZE, 8);
        tri({.02f * f, .112f, .138f}, {0, -.06f, .172f}, {.073f * f, -.044f, .159f}, GOLD);
    }
    ball({0, -.036f, .164f}, {.061f, .034f, .026f}, INK, 7);
    ball({0, -.161f, .113f}, {.118f, .045f, .037f}, BRONZE, 9);
    V c(0, -.352f, .164f);
    for (int i = 0; i < 24; i++)
        rod(c + arc(TAU * i / 24, .204f), c + arc(TAU * (i + 1) / 24, .204f), .032f,
            i >= 16 && i <= 19 ? GOLD : STEEL, 6);
    rod({-.083f, -.147f, .166f}, {.083f, -.147f, .166f}, .045f, GOLD, 8);
}
// Each leaf carries a semicircle. The pivot is static, with the origin
// of this crest on the moving edge at the centre of the shut door.
static void halfSun() {
    Scope s({width - .010f, centre, 0});
    auto P = [](float a, float r, float z) { return V(-r * cos(a), r * sin(a), z); };
    for (int j = 0; j < 72; j++) {
        float a = -half + PI * j / 72, b = -half + PI * (j + 1) / 72;
        auto band = [&](float r, float z, float r1, float z1, int ink) {
            quad(P(a, r, z), P(b, r, z), P(b, r1, z1), P(a, r1, z1), ink);
        };
        band(3.334f, .137f, 3.334f, .178f, BRONZE);
        band(3.334f, .178f, 3.267f, .224f, GOLD);
        band(3.267f, .224f, 3.221f, .187f, BRONZE);
        band(3.221f, .187f, 3.021f, .187f, INK);
        band(3.021f, .187f, 2.982f, .218f, GOLD);
        band(2.982f, .218f, 2.941f, .181f, BRONZE);
        band(2.941f, .181f, 1.14f, .181f, WINE);
        band(1.173f, .181f, 1.151f, .265f, BRONZE);
        band(1.151f, .265f, 1.045f, .26f, GOLD);
        band(1.045f, .26f, .993f, .226f, BRONZE);
        band(.993f, .226f, .911f, .226f, INK);
        band(.911f, .226f, .868f, .26f, GOLD);
        band(.868f, .26f, .598f, .299f, GOLD);
        band(.598f, .299f, .302f, .318f, GOLD);
        tri(P(a, .302f, .318f), P(b, .302f, .318f), {0, 0, .328f}, GOLD);
        if (j % 3 == 0)
            nail(P((a + b) * .5f, 3.122f, .189f), .057f, GOLD);
        if (j % 2 == 0)
            band(.985f, .234f, .927f, .234f, GOLD);
    }
    for (int i = 0; i < 16; i++) {
        float a = (i - 7.5f) * PI / 16;
        auto ray = [&](float off, float r, float z) { return P(a + off, r, z); };
        V base = ray(0, 1.13f, .264f), tip = ray(0, i % 2 ? 2.24f : 2.86f, .227f);
        V spine = ray(0, 1.54f, .297f);
        for (float f : {-1.f, 1.f}) {
            V shoulder = ray(f * .089f, 1.43f, .196f), root = ray(f * .071f, 1.09f, .194f);
            tri(base, spine, shoulder, GOLD);
            tri(root, shoulder, base, BRONZE);
            tri(tip, spine, shoulder, GOLD);
            quad(shoulder, tip, tip - .046f * depth, shoulder - .015f * depth, BRONZE);
            tri(ray(f * .082f, 1.68f, .19f), ray(f * .093f, 2.51f, .197f), ray(f * .062f, 2.f, .23f), GOLD);
        }
        if (i % 2)
            nail(ray(0, 2.59f, .195f), .093f, GOLD);
    }
    for (float f : {-1.f, 1.f}) {
        quad({0, 0, .328f}, {0, f * .88f, .26f}, {0, f * 1.15f, .26f}, {0, 0, .128f}, BRONZE);
        quad({0, f * 1.15f, .26f}, {0, f * 3.33f, .186f}, {0, f * 3.33f, .13f}, {0, 0, .128f}, BRONZE);
    }
}
static void meander(float x, float y, float len, int n, float z) {
    float pitch = len / n;
    for (int j = 0; j < n; j++) {
        V p(x + j * pitch, y, z);
        auto cut = [&](float x0, float y0, float w, float h) {
            plane(p + V(x0 * pitch, y0 * .231f, 0), w * pitch, h * .231f, GOLD);
        };
        cut(.31f, 0, .66f, .18f);
        cut(.58f, .405f, .115f, .85f);
        cut(.46f, .78f, .27f, .19f);
        cut(.38f, .60f, .106f, .4f);
        cut(.75f, .5f, .106f, 1.19f);
        cut(.96f, 1, .49f, .19f);
        cut(.164f, .71f, .11f, .61f);
    }
}
static void leafFace(int seed) {
    for (int j = 0; j < 9; j++) {
        float x = .36f + j * .59f;
        plane({x, 4.27f, .112f}, .566f, 8.41f, j % 4 == 0 ? WINE : WOOD);
        for (int k = 0; k < 17; k++) {
            float px = x + .52f * (rnd(k + 45 * j + seed) - .5f),
                  y = .41f + 7.41f * rnd(k * 311 + 73 * j + seed);
            tri({px, y, .114f}, {px + .008f, y - .106f, .114f}, {px + .017f, y + .56f, .114f},
                k % 4 == 0 ? BRONZE : INK);
        }
    }
    for (float y : {2.31f, 6.17f})
        for (float x : {1.65f, 4.03f}) {
            plane({x, y, .117f}, 2.29f, 3.58f, INK);
            bevel({x, y, .118f}, 2.31f, 3.64f, .093f, .031f, GOLD);
            bevel({x, y, .149f}, 2.124f, 3.454f, .058f, -.029f, BRONZE);
            plane({x, y, .122f}, 2.02f, 3.34f, NAVY);
            bevel({x, y, .124f}, 1.943f, 3.269f, .042f, .011f, GOLD);
            for (float dx : {-.68f, .68f})
                for (float dy : {-1.37f, 1.37f}) {
                    V p(x + dx, y + dy, .127f);
                    for (int j = 0; j < 4; j++)
                        tri(p + arc(j * half, .23f), p + arc((j + 1) * half, .23f), p + .042f * depth,
                            BRONZE);
                    nail(p + .031f * depth, .039f, GOLD);
                }
        }
    for (float y : {.272f, 4.24f, 8.252f}) {
        box({2.78f, y, .129f}, {5.55f, .34f, .071f}, INK);
        for (float v : {-.165f, .165f})
            box({2.78f, y + v, .169f}, {5.52f, .029f, .031f}, BRONZE);
        if (y > 1)
            meander(.41f, y - .112f, 4.56f, 12, .169f);
        else
            for (int j = 0; j < 13; j++)
                nail({.52f + .371f * j, y, .167f}, .061f, STEEL);
    }
    for (float x : {.27f, 5.376f}) {
        box({x, 4.27f, .149f}, {.296f, 8.31f, .087f}, INK);
        for (float v : {-.142f, .142f})
            box({x + v, 4.27f, .195f}, {.034f, 8.19f, .028f}, GOLD);
        for (int j = 0; j < 22; j++) {
            float y = .243f + j * .381f;
            if (x > 5 && y > .87f && y < 7.61f)
                continue;
            nail({x, y, .194f}, .068f, STEEL);
        }
    }
    for (float y : {1.09f, 3.49f, 5.06f, 7.46f}) {
        V a(.13f, y, .201f), tip(1.47f, y, .156f);
        for (float f : {-1.f, 1.f}) {
            V b(.12f, y + .116f * f, .198f), c(.97f, y + .091f * f, .172f);
            tri(a, b, c, STEEL);
            tri(a, c, tip, BRONZE);
        }
        nail({.81f, y, .188f}, .073f, GOLD);
    }
    halfSun();
    lion({2.16f, 1.91f, .134f});
    plane({5.547f, 4.264f, .115f}, .041f, 8.39f, GOLD);
}
static void leaf(float side, float open) {
    Scope hinge({18, 0, side * width}, side * half * (1 - open));
    // Eased at the free edge so the stiles can meet on centre.
    box({2.779f, 4.28f, 0}, {5.558f, 8.48f, .22f}, WOOD);
    box({5.565f, 4.28f, 0}, {.03f, 8.48f, .039f}, INK);
    for (float f : {1.f, -1.f}) {
        quad({5.558f, .04f, .11f * f}, {5.58f, .04f, .0195f * f}, {5.58f, 8.52f, .0195f * f},
             {5.558f, 8.52f, .11f * f}, BRONZE);
        Scope view;
        scaleBy({1, 1, f});
        leafFace(side > 0 ? 812 : 927);
    }
}
// Let the sun penetrate a radial fanlight, so the underside of the arch
// retains its depth whether the doors have opened or closed.
static void transom(float x, float y, float r) {
    Scope arch({x, y, 0});
    for (int k = 0; k < 36; k++) {
        float a = PI * k / 36, b = PI * (k + 1) / 36;
        for (float radius : {.28f, .57f, .86f, .99f})
            rod(arc(a, r * radius), arc(b, r * radius), .063f, BRONZE, 4);
        if (k % 2 == 1) {
            rod(arc((a + b) * .5f, r * .279f), arc((a + b) * .5f, r * .997f), .062f, INK, 5);
            for (float f : {-1.f, 1.f})
                nail(arc((a + b) * .5f, r * .57f, f * .053f), .097f, GOLD);
        }
        tri({0, 0, 0}, arc(a, r * .286f), arc(b, r * .286f), BRONZE);
    }
    for (int k = 0; k < 13; k++) {
        float a = PI * (k + .5f) / 13;
        for (float f : {-1.f, 1.f})
            tri(arc(a - .095f, .087f * r, .025f * f), arc(a + .095f, .087f * r, .025f * f),
                arc(a, .241f * r, .068f * f), GOLD);
    }
}
// The interior order is in silhouette on the return. Emphasize the paired
// shafts, the springing of the vault and the coffered underside.
static void arcade() {
    Scope facade({18, 0, 0}, PI * .5f);
    for (float sign : {-1.f, 1.f}) {
        float a = 7.49f * sign;
        box({a, .68f, 4.03f}, {3.03f, 1.36f, 2.18f}, GREY);
        box({a, 1.39f, 4.19f}, {3.16f, .25f, 2.04f}, WHITE);
        for (float d : {-.68f, .68f}) {
            float x = a + d;
            column({x, 1.5f, 4.46f}, 6.76f, .51f, 12, 2);
            for (int i = -2; i <= 2; i++) {
                float angle = i * .61f;
                V p(x + .472f * sin(angle), 7.64f, 4.46f + .472f * cos(angle));
                tri(p + V(-.141f, .33f, .005f), p, p + V(.141f, .33f, .005f), GOLD);
            }
        }
        for (int i = 0; i < 3; i++) {
            float w = 3.04f + .25f * i;
            box({a, 8.31f + .217f * i, 4.56f}, {w, .218f, 1.82f + .23f * i}, i == 1 ? BRONZE : WHITE);
        }
        box({a, 12.57f, 3.96f}, {2.82f, 7.48f, .341f}, STONE);
        box({a, 12.62f, 4.17f}, {1.87f, 5.95f, .111f}, GREY);
        box({a, 12.62f, 4.238f}, {1.59f, 5.68f, .035f}, STONE);
    }
    Scope top({0, 8.9f, 0});
    for (int i = 0; i < 35; i++) {
        float a = PI * i / 35, b = PI * (i + 1) / 35;
        for (int k = 0; k < 4; k++) {
            float r = 6 + .214f * k, z = 4.44f - .103f * k;
            quad(arc(a, r, z), arc(b, r, z), arc(b, r + .23f, z), arc(a, r + .23f, z), k == 1 ? GOLD : WHITE);
            quad(arc(a, r, z), arc(b, r, z), arc(b, r, 3.88f), arc(a, r, 3.88f), GREY);
        }
        for (int j = 0; j < 5; j++) {
            float z = .74f + j * .643f;
            V p = arc(a + .007f, 5.979f, z), q = arc(b - .007f, 5.979f, z);
            quad(p, p + .531f * depth, q + .531f * depth, q, BRONZE);
            V u = arc(a + .014f, 5.961f, z + .067f), v = arc(b - .014f, 5.961f, z + .067f);
            quad(u, u + .385f * depth, v + .385f * depth, v, WHITE);
        }
    }
}
static void frame() {
    arcade();
    Scope gate({18, 0, 0}, seaFace);
    for (float f : {-1.f, 1.f}) {
        float x = f * width;
        box({f * 5.883f, 4.4f, 0}, {.282f, 8.8f, .82f}, BRONZE);
        rod({x, 0, 0}, {x, 8.72f, 0}, .157f, INK, 14);
        for (float y : {.27f, 1.09f, 3.49f, 5.06f, 7.46f, 8.32f}) {
            rod({x, y - .17f, 0}, {x, y + .17f, 0}, .207f, BRONZE, 12);
            for (float j : {-.16f, .16f})
                rod({x, y + j - .027f, 0}, {x, y + j + .027f, 0}, .225f, GOLD, 12);
        }
        // Grilles in the smaller flanking bays.
        float a = f * 11.9f;
        for (int i = -6; i <= 6; i++) {
            box({a + .39f * i, 3, 0}, {.124f, 6, .21f}, INK);
            for (float y : {.66f, 3.f, 5.49f})
                nail({a + .39f * i, y, .156f}, .067f, GOLD);
        }
        for (float y : {.66f, 3.f, 5.49f})
            box({a, y, 0}, {5.3f, .14f, .292f}, BRONZE);
        transom(a, 6, 2.65f);
    }
    box({0, 8.751f, 0}, {12, .397f, 1.05f}, BRONZE);
    for (float f : {-1.f, 1.f}) {
        Scope s;
        scaleBy({1, 1, f});
        meander(-5.47f, 8.65f, 10.86f, 27, .527f);
    }
    transom(0, 8.94f, 5.97f);
    // Thin bands in the paving leading across the sill.
    box({0, .008f, 0}, {11.48f, .018f, .64f}, GREY);
    for (float f : {1.f, -1.f})
        box({0, .015f, f * .279f}, {11.47f, .012f, .043f}, GOLD);
}
} // namespace portal
inline void doors(float open) {
    portal::frame();
    for (float side : {-1.f, 1.f})
        portal::leaf(side, std::clamp(open, 0.f, 1.f));
}
} // namespace civ
