#pragma once
#include "api.hpp"

// The Sun Gate · British figures. Local x is forward, z is the camera-side arm.
namespace brit {
constexpr V up(0, 1, 0), forward(1, 0, 0), side(0, 0, 1);
inline V turn(V a, float c, float s) {
    return V(a.x * c - a.y * s, a.y * c + a.x * s, a.z);
}
inline V turn(V a, float r) {
    return turn(a, cos(r), sin(r));
}
inline float unit(float x) {
    return std::clamp(x, 0.f, 1.f);
}
inline V unitVec(V x) {
    return x * glm::inversesqrt(glm::dot(x, x) + 1.e-10f);
}
inline V between(V a, V b, float f) {
    return a + (b - a) * f;
}
inline V ellipse(float th) {
    return V(cos(th), 0, sin(th));
}
// Piecewise elliptical cross-sections instead of cylinders. Coordinates are
// entered directly from the silhouette study so each cut of fabric can differ.
struct Cut {
    float y, x, depth, width;
    int ink;
    V at(V uv) const { return V(x + depth * uv.x, y, width * uv.z); }
};
void loft(int n, std::initializer_list<Cut> profile, V origin = V(0)) {
    V dirs[36];
    for (int i = 0; i < n; ++i)
        dirs[i] = ellipse((TAU * i) / n);
    for (auto a = profile.begin(), b = a + 1; b != profile.end(); ++a, ++b) {
        V u = origin + a->at(dirs[n - 1]), v = origin + b->at(dirs[n - 1]);
        for (int i = 0; i < n; ++i) {
            V x = origin + a->at(dirs[i]), y = origin + b->at(dirs[i]);
            quad(u, v, y, x, a->ink);
            u = x;
            v = y;
        }
    }
}
// Uncapped sweeps along a moving limb. Interior junctions are never visible.
void pipe(V a, V b, float ra, float rb, int color, int segments, V guide = side) {
    V k = unitVec(b - a), i = unitVec(glm::cross(guide, k)), j = glm::cross(k, i);
    V p = i;
    for (int l = 1; l <= segments; ++l) {
        float theta = TAU * l / segments;
        V q = i * cos(theta) + j * sin(theta);
        quad(a + p * ra, a + q * ra, b + q * rb, b + p * rb, color);
        p = q;
    }
}
V joint(V a, V b, float length, V bias) {
    V d = b - a;
    V n = unitVec(d);
    V f = unitVec(bias - n * glm::dot(n, bias));
    return (a + b) * .5f + f * sqrt(max(.00009f, length * length - glm::dot(d, d) * .25f));
}
void seam(V a, V b, V offset, int ink) {
    quad(a - offset, b - offset, b + offset, a + offset, ink);
}
void cockedHat(int lod, bool officer, float slant) {
    Scope tilt(V(0), slant);
    int n = lod == 2 ? 30 : lod == 1 ? 15 : 9;
    if (lod > 0)
        loft(n, {{.024, 0, .111, .097, INK},
                 {.143, -.014, .104, .09, INK},
                 {.168, -.017, .080, .067, INK},
                 {.17, -.017, 0, 0, INK}});
    // Curled brim: one long leading point, two shorter peaks at the back.
    auto shape = [](float angle, float v) -> V {
        float lobe = .5f + .5f * cos(angle * 3.f);
        float r = .113f + v * (.064f + .037f * lobe) - .051f * v * v * (1.f - lobe);
        return V(r * 1.09f * cos(angle) - .015f, .038f + (.125f - .079f * lobe) * v * v - .022f * v,
                 r * .98f * sin(angle));
    };
    for (int i = 0; i < n; ++i) {
        float a = TAU * i / n, b = TAU * (i + 1) / n;
        V p = shape(a, 1), q = shape(b, 1);
        if (lod == 2) {
            quad(shape(a, 0), shape(b, 0), shape(b, .48), shape(a, .48), INK);
            quad(shape(a, .48), shape(b, .48), q, p, INK);
            rod(p, q, .0042f, officer ? GOLD : LINEN, 4);
            rod(p - up * .008f, q - up * .008f, .0019f, officer ? GOLD : LINEN, 3);
        } else {
            quad(shape(a, 0), shape(b, 0), q, p, INK);
            if (lod == 1)
                seam(p, q, up * .0042f, officer ? GOLD : LINEN);
        }
        if (lod == 0)
            tri(p, q, V(-.023, .157, 0), INK);
    }
    if (lod) {
        V bud = shape(PI / 3, .89) + V(.012, -.002, .021);
        ball(bud, {.028, .033, .016}, INK, lod == 2 ? 9 : 5);
        ball(bud + V(.01, 0, .012), {.011, .011, .009}, GOLD, lod == 2 ? 7 : 4);
        if (lod == 2) {
            for (int j = 0; j < 11; ++j) {
                float a = TAU * j / 11;
                V line = V(.032 * cos(a), .034 * sin(a), -.015 * cos(a));
                tri(bud + side * .019f, bud + line, bud + line + V(.009, -.004, .001), NAVY);
            }
            for (int s : {-1, 1}) {
                V base = bud + V(-.04 * s, -.037, .005 * s), tip = base + V(.043 * s, .077, -.009 * s);
                seam(base, tip, V(.004, -.001, 0), GOLD);
            }
            if (officer)
                for (int j = 0; j < 8; ++j) {
                    V q = bud + V(-.044 + .01 * j, .093 + .008 * sin(float(j)), 0);
                    cone(bud, q, .008, .002, j < 3 ? WINE : WHITE, 4);
                }
        }
    }
}
void head(int lod, int seed, bool officer, float dip) {
    const float r = rnd(seed + 18);
    int hair = officer ? GREY : r < .43f ? WOOD : r < .8f ? INK : BRONZE;
    float jaw = .93f + .15f * rnd(seed * 11 + 15), bridge = .9f + .23f * rnd(seed * 29 - 3);
    Scope move(V(0), .28f * (rnd(seed + 591) - .5f) + .037f * sin(2.3f * t + seed));
    rotate(dip, side);
    if (!lod) {
        pipe(V(.024, -.126, 0), V(-.006, .052, 0), .072, .1, SKIN, 6);
        tri({.073, -.044, -.025}, {.073, .017, 0}, {.128, -.054, 0}, SKIN);
        cockedHat(0, false, 0);
        return;
    }
    int k = lod == 2 ? 16 : 8;
    // Planes of jaw, temple and brow recede in profile, under the brim.
    loft(k, {{-.13, .059, .021, .034, SKIN},
             {-.123, .041, .054, .053f * jaw, SKIN},
             {-.106, .031, .071, .064f * jaw, SKIN},
             {-.091, .018, .076, .072f * jaw, SKIN},
             {-.078, .014, .085, .077, SKIN},
             {-.062, .01, .088, .082, SKIN},
             {-.034, .002, .094, .088, SKIN},
             {-.021, -.003, .1, .084, SKIN},
             {.004, -.009, .095, .08, SKIN},
             {.017, -.007, .109, .081, SKIN},
             {.07, -.012, .105, .087, SKIN}});
    float tipX = .124f + .048f * (bridge - 1);
    V tip(tipX, -.043, 0);
    for (float s : {-1.f, 1.f}) {
        V a(.087, .018, .01 * s), b(.098, -.051, .019 * s), c(.101, -.057, 0);
        if (lod == 2) {
            V d(.104, .012, 0), e(.11, -.018, .006 * s), f(tipX - .005, -.049, .007 * s);
            V ridge(.11, -.018, 0), wing(.109, -.049, .017 * s);
            quad(a, d, ridge, e, SKIN);
            quad(e, ridge, tip, f, SKIN);
            tri(tip, c, f, SKIN);
            tri(b, c, f, SKIN);
            quad(a, e, f, b, SKIN);
            tri(b, wing, f, BRONZE);
            tri(e, wing, f, SKIN);
            tri(b, wing, e, SKIN);
            tri(b, c, wing, BRONZE);
            V brow(.103, .006, .013 * s), browEnd(.07, .013, .065 * s), arch(.094, .014, .042 * s);
            quad(brow, arch, arch + up * .007f, brow + up * .009f, hair);
            tri(arch, browEnd, arch + up * .007f, hair);
            V e0(.094, -.006, .017 * s), e1(.078, -.004, .054 * s);
            V top(.091, -.002, .035 * s), lower(.091, -.01, .035 * s);
            quad(e0, top, e1, lower, LINEN);
            seam(e0, top, up * .002f, INK);
            seam(top, e1, up * .002f, INK);
            tri(e1, lower, V(.077, -.015, .053 * s), BRONZE);
            ball({.0925, -.005, .032 * s}, {.004, .005, .005}, INK, 7);
            V lip(.104, -.077, 0), end(.091, -.081, .031 * s);
            int shading = officer ? INK : BRONZE;
            tri(lip, end, lip + up * .006f, BRONZE);
            V bottom(.105, officer ? -.088 : -.081, 0);
            tri(lip, end, bottom, INK);
            seam(lip, end, up * .0017f, INK);
            tri(bottom, end, bottom - up * .004f, SKIN);
            tri(bottom - up * .004f, end, bottom - up * .007f, shading);
            ball({-.009, -.035, .082 * s}, {.019, .031, .013}, SKIN, 9);
            ball({-.006, -.032, .093 * s}, {.011, .018, .006}, BRONZE, 7);
            V curl(.01, -.006, .087 * s);
            tri(curl + up * .041f, curl + forward * .019f, curl - up * .027f, hair);
            // Powdered loops at the temples and ribboned queue.
            for (int j = 0; j < 2; ++j) {
                V base(-.086, .015 - j * .031, .064 * s), end(.009, .025 - .025 * j, .079 * s);
                cone(base, end, .025, .018, hair, 8);
                rod(base + side * (.021f * s), end + side * (.016f * s), .0024, hair == INK ? WOOD : GREY, 4);
            }
        } else {
            tri(a, b, tip, SKIN);
            tri(c, b, tip, BRONZE);
            seam({.093, -.003, .017 * s}, {.076, .0, .051 * s}, up * .003f, INK);
            seam({.103, -.077, 0}, {.094, -.079, .029 * s}, up * .002f, INK);
        }
    }
    loft(
        lod == 2 ? 10 : 6,
        {{-.081, -.07, .016, .043, hair}, {-.029, -.064, .053, .075, hair}, {.051, -.056, .061, .089, hair}});
    V tie(-.118, -.113, .004), end(-.176 - .014 * cos(t * 6.f + seed), -.204, .02 * sin(t * 4.f));
    pipe({-.088, -.036, 0}, tie, .041, .023, hair, 6);
    cone(tie, end, .019, .032, hair, lod == 2 ? 8 : 5);
    if (lod == 2) {
        ball(tie, V(.028, .028, .036), INK, 7);
        for (float s : {-1.f, 1.f})
            tri(tie, tie + V(-.009, .011, s * .059), tie + V(-.028, -.034, s * .042), INK);
    }
    cockedHat(lod, officer, .17f * (r - .5f) + .10f);
}
void tunic(int lod, bool officer, float wave, float swing) {
    const int facing = officer ? GOLD : NAVY;
    const int n = lod == 2 ? 16 : lod ? 9 : 6;
    const Cut rows[] = {{-.066f, 0, .126, .194, RED},   {.145f, 0, .108, .157, RED},
                        {.373f, .006, .133, .207, RED}, {.476f, .007, .128, .207, RED},
                        {.532f, .001, .097, .156, RED}, {.559f, .011, .078, .078, NAVY},
                        {.61f, .01, .079, .079, SKIN},  {.692f, .026, .065, .063, SKIN}};
    if (lod)
        loft(n, {rows[0], rows[1], rows[2], rows[3], rows[4], rows[5], rows[6], rows[7]});
    else
        loft(n, {rows[0], rows[3], rows[5], rows[7]});
    // The buff waistcoat, dark lapels and facing braid bracket the bright straps.
    for (float s : {-1.f, 1.f}) {
        V prevOuter, prevIn, prevMid;
        for (int i = 0; i < 6; i++) {
            const auto &c = rows[i];
            float edge = (i == 0 ? .89 : i == 1 ? .78 : i > 3 ? .91 : .63);
            V outer = c.at(ellipse(.85f * s * edge)) + forward * .008f;
            V mid = c.at(forward) + forward * .006f;
            V inner = c.at(ellipse(.46f * s * edge)) + forward * .009f;
            if (i) {
                quad(mid, inner, prevIn, prevMid, officer ? LINEN : STONE);
                if (lod) {
                    quad(inner, outer, prevOuter, prevIn, facing);
                    if (lod == 2)
                        seam(outer, prevOuter, side * .0035f, LINEN);
                }
                if (lod == 2 && i > 1) {
                    int buttons = i < 4 ? 3 : 1;
                    for (int j = 0; j < buttons; ++j) {
                        float u = (j + .5f) / buttons;
                        V a = between(inner, prevIn, u) + forward * .003f;
                        V b = between(outer, prevOuter, u) + forward * .003f;
                        seam(a, b, up * .004f, officer ? GOLD : LINEN);
                        ball(a, {.006, .008, .008}, GOLD, 5);
                    }
                }
            }
            prevMid = mid;
            prevOuter = outer;
            prevIn = inner;
        }
        // Coat skirts clear the forward leg, with swinging pleats and turned corners.
        int count = lod == 2 ? 10 : lod ? 5 : 3;
        auto skirt = [&](float u, float v) {
            float a = .734f + (PI - .734f) * u + .075f * s * swing * v, ca = cos(a), sa = sin(a);
            float pleat = lod == 2 ? .011f * cos(10 * PI * u) : 0;
            float edge = .163f + .215f * min(1.f, 2.5f * u) + .045f * u;
            float blow = .082f + .026f * wave + .042f * s * swing;
            float ru = .14f + (.063f + pleat) * v;
            return V(ca * ru - v * v * blow, .021f - v * (edge + .015f * wave),
                     s * sa * (.196f + (.075f + pleat) * v));
        };
        for (int j = 0; j < count; j++) {
            float a = float(j) / count, b = float(j + 1) / count;
            V p = skirt(a, 0), q = skirt(b, 0), r = skirt(b, 1), w = skirt(a, 1);
            if (lod == 2) {
                V x = skirt(a, .5), y = skirt(b, .5);
                quad(p, q, y, x, RED);
                quad(x, y, r, w, RED);
                seam(w, r, up * .005f, facing);
            } else
                quad(p, q, r, w, RED);
        }
        if (lod) {
            V off = side * (s * .014f);
            V peak = skirt(.17, .18) + off, mid = skirt(.125, .63) + off;
            V foot = skirt(.036, .97) + off, end = skirt(.4, .99) + off;
            tri(peak, mid, end, officer ? GOLD : LINEN);
            tri(foot, mid, end, officer ? GOLD : LINEN);
            if (lod == 2)
                ball(skirt(.21, .61) + off * 1.6f, {.01, .009, .011}, GOLD, 5);
        }
    }
    auto strap = [&](float s, float f) {
        std::array<V, 8> route = {{{f * .063f, .042f, s * .169f},
                                   {f * .104f, .158f, s * .084f},
                                   {f * .139f, .278f, s * .0f},
                                   {f * .137f, .371f, -s * .065f},
                                   {f * .110f, .47f, -s * .143f},
                                   {f * .058f, .529f, -s * .159f},
                                   {0, .547f, -s * .16f},
                                   {-f * .063f, .531f, -s * .164f}}};
        V off = V(0, .013f, s * .024f);
        int col = officer && s < 0 ? WINE : WHITE;
        if (!lod) {
            seam(route[0], route[3], off, col);
            seam(route[3], route[6], off, col);
            return;
        }
        V prev0, prev1;
        for (int j = 0; j < 7; ++j) {
            V p = route[j] + forward * (s * .002f + (f > 0 ? .011f : -.003f));
            V width = off + (j == 0 ? V(-f * .012f, .007f, -s * .019f) : j > 4 ? V(0, -.014f, 0) : V(0));
            if (j) {
                quad(prev0, prev1, p + width, p - width, col);
                if (lod == 2) {
                    V bump = forward * (f * .0015f);
                    seam(prev0 + bump, p - width + bump, side * .0019f, officer ? GOLD : GREY);
                    seam(prev1 + bump, p + width + bump, side * .0019f, officer ? GOLD : GREY);
                }
            }
            prev0 = p - width;
            prev1 = p + width;
        }
    };
    for (float i : {1.f, -1.f})
        for (float j : {1.f, -1.f})
            strap(i, j);
    if (lod) {
        loft(n, {{.026, 0, .137, .192, INK}, {.085, 0, .13, .185, RED}});
        if (officer) {
            loft(n, {{.071, 0, .134, .184, GOLD},
                     {.082, 0, .132, .181, WINE},
                     {.101, 0, .132, .179, RED},
                     {.118, 0, .13, .176, WINE},
                     {.138, 0, .128, .174, GOLD},
                     {.144, 0, .128, .172, WINE}});
            ball({-.081, .11, .145}, {.06, .051, .066}, WINE, lod == 2 ? 9 : 6);
            V sash(-.091, .107, .156);
            V mid(-.198, .036, .207);
            V tip(-.281 + .04 * wave, -.113, .252);
            seam(sash, mid, up * .043f, WINE);
            seam(mid, tip, up * .042f, WINE);
            V gold = side * .002f;
            seam(sash + gold, mid + gold, up * .004f, GOLD);
            seam(mid + gold, tip + gold, up * .004f, GOLD);
            for (int i = -2; i <= 2; ++i)
                rod(tip + up * (i * .014f), tip + V(-.028, -.046 + i * .015, .001), .0045f, GOLD, 4);
        }
        box({.142, .053, 0}, {.017, .062, .09}, GOLD);
        box({.154, .055, 0}, {.009, .039, .062}, WOOD);
        // Black hip pouch, cocked to clear the hem.
        if (!officer) {
            Scope pouch({-.105f + .023f * swing, -.013, .183}, -.47f);
            rotate(.11f * swing, side);
            box(V(0), {.210, .142, .078}, INK);
            box({.007, .034, .043}, {.198, .065, .014}, NAVY);
            if (lod == 2) {
                ball({0, .003, .053}, {.011, .012, .006}, GOLD, 6);
                for (float s : {1.f, -1.f})
                    box({.082 * s, .058, .051}, {.022, .035, .011}, WOOD);
            }
        }
        if (lod == 2) {
            loft(n, {{.589, .012, .082, .084, WHITE}, {.603, .012, .081, .086, LINEN}});
            for (float s : {-1.f, 1.f}) {
                // Facings around the sleeve head.
                V a(.076, .491, .186 * s), b(.002, .515, .234 * s), c(-.063, .492, .188 * s);
                seam(a, b, up * .008f, officer ? GOLD : WHITE);
                seam(b, c, up * .008f, officer ? GOLD : WHITE);
                for (int j = 0; j < 6; j++) {
                    V p = j < 3 ? between(a, b, j / 3.f) : between(b, c, (j - 3) / 3.f);
                    rod(p, p + V(0, -.042, .025 * s), .0036f, officer ? GOLD : WHITE, 4);
                }
            }
        }
    }
}
void shoe(int lod, V ankle, float pitch) {
    Scope base(ankle);
    rotate(pitch, side);
    if (!lod) {
        box({.053, -.039, 0}, {.231, .073, .107}, INK);
        return;
    }
    if (lod == 1) {
        loft(7, {{-.08, .062, .139, .063, INK}, {-.023, .054, .132, .055, INK}, {.034, 0, .063, .052, INK}});
        return;
    }
    loft(12, {{-.076, .064, .134, .060, INK},
              {-.064, .064, .135, .062, INK},
              {-.037, .064, .134, .059, INK},
              {-.017, .044, .11, .059, INK},
              {.019, -.002, .064, .055, LINEN}});
    box({-.02, -.074, 0}, {.088, .018, .092}, INK);
    box({.138, -.073, 0}, {.086, .014, .078}, INK);
    quad({.027, .036, -.052}, {.027, .036, .052}, {.111, -.028, .052}, {.111, -.028, -.052}, WHITE);
    box({.092, -.012, 0}, {.031, .019, .045}, GOLD);
}
void leg(int lod, V hip, V ankle, float roll, float sign, bool officer) {
    auto knee = joint(hip, ankle, .449f, V(1, 0, .082 * sign));
    int n = lod == 2 ? 12 : lod ? 7 : 4;
    int gaiter = officer ? INK : WHITE;
    V a = between(hip, knee, .24f), b = between(hip, knee, .88f), c = between(knee, ankle, .37f);
    if (!lod) {
        pipe(hip, knee, .097, .069, LINEN, n);
        pipe(knee, ankle, .072, .048, gaiter, n);
    } else {
        pipe(hip + up * .038f, a, .101, .1, LINEN, n);
        pipe(a, b, .10, .073, LINEN, n);
        pipe(b, knee, .077, .069, gaiter, n);
        pipe(knee, c, .068, .075, gaiter, n);
        pipe(c, ankle - up * .014f, .078, .053, gaiter, n);
        pipe(b, between(b, knee, .48f), .078, .076, officer ? WOOD : NAVY, n);
        ball(knee, V(.073, .072, .068), gaiter, lod == 2 ? 9 : 6);
        if (lod == 2) {
            // Creases at the back of the knee, button seam down the outside of the gaiter.
            V out = side * sign;
            for (int j = 0; j < 12; ++j) {
                float u = (j + .5f) / 12;
                V point = between(knee, ankle, u) +
                          out * (u < .37f ? .068f + .019f * u : .075f - (u - .37f) * .039f);
                ball(point, {.0054, .0054, .004}, officer ? GOLD : WOOD, 4);
            }
            for (int j = 0; j < 3; ++j) {
                float u = (j + 1.f) / 10.f;
                pipe(between(knee, c, u), between(knee, c, u + .055f), .070, .075, gaiter, 8);
            }
        }
    }
    shoe(lod, ankle, roll);
}
void sleeve(int lod, V shoulder, V hand, float sign, bool officer, bool raised) {
    V elbow = joint(shoulder, hand, .333f, V(-.29, -.98, .44 * sign));
    V normal = unitVec(hand - elbow), inner = unitVec(elbow - shoulder);
    V shoulderTop = shoulder - inner * .05f;
    V wrist = hand - normal * .048f;
    int n = lod == 2 ? 11 : lod ? 7 : 4;
    int cuff = officer ? BRONZE : NAVY;
    V fold = between(elbow, wrist, .43f);
    pipe(shoulderTop, elbow, .087, .073, RED, n);
    pipe(elbow, fold, .072, .065, RED, n);
    pipe(fold, wrist, .079, .064, cuff, n);
    if (lod) {
        ball(shoulder, V(.097, .096, .089), RED, lod == 2 ? 11 : 6);
        if (officer && sign > 0) {
            // Single gold shoulder knot and braided officer's cord.
            V base = shoulder + side * .077f;
            ball(base, {.049, .049, .015}, BRONZE, lod == 2 ? 10 : 6);
            ball(base + side * .014f, {.036, .038, .012}, GOLD, lod == 2 ? 10 : 6);
            for (int i = 0; i < (lod == 2 ? 3 : 1); ++i) {
                V prev;
                for (int j = 0; j <= 8; ++j) {
                    float u = j * .125f;
                    V pt = base + V(.14f * u - .07f, -(.052f + i * .016f) * sin(PI * u) + .015f, .004f);
                    if (j)
                        rod(prev, pt, .0046f, GOLD, 4);
                    prev = pt;
                }
            }
        }
        ball(elbow, V(.073, .074, .072), RED, lod == 2 ? 10 : 6);
        V frill = between(hand, wrist, .64f);
        pipe(wrist, frill, .071, .052, LINEN, n);
        pipe(frill, hand, .05, .041, officer ? LINEN : SKIN, n);
        ball(hand, {.049, .058, .039}, officer ? STONE : SKIN, lod == 2 ? 9 : 6);
        if (lod == 2) {
            pipe(fold - normal * .007f, fold + normal * .016f, .076, .083, officer ? GOLD : WHITE, n);
            pipe(wrist - normal * .018f, wrist - normal * .006f, .067, .069, officer ? GOLD : WHITE, n);
            pipe(between(shoulder, elbow, .19), between(shoulder, elbow, .23), .09, .086, WINE, n);
            V outside = unitVec(side - normal * normal.z) * sign;
            V span = unitVec(glm::cross(normal, outside));
            for (int j = 0; j < 3; ++j) {
                V q = between(fold, wrist, .23 + .27 * j) + outside * (.076f - .004f * j);
                seam(q - span * .02f, q + span * .02f, normal * .004f, LINEN);
                ball(q, {.008, .008, .007}, GOLD, 6);
            }
            V axis = unitVec(up * float(raised) + .07f * forward + side * .19f);
            V thumb = unitVec(glm::cross(axis, forward));
            int glove = officer ? LINEN : SKIN;
            for (int j = 0; j < 4; ++j) {
                V p = hand + axis * ((j - 1.5f) * .018f);
                V q = p + forward * (.039f - .0023f * abs(2 - j));
                cone(p + thumb * .023f, q + thumb * .028f, .012, .011, glove, 5);
                cone(q + thumb * .028f, q - thumb * .012f, .011, .01, glove, 5);
            }
            cone(hand + axis * .05f, hand + axis * .03f + forward * .048f, .017, .012, glove, 6);
        }
    } else {
        pipe(wrist, hand + normal * .04f, .052, .041, SKIN, 4);
        ball(shoulder, V(.097, .096, .089), RED, 5);
        ball(elbow, V(.075, .075, .073), RED, 4);
    }
}
// One cloth manifold for the 1707 colours. Twelve narrow trapezoidal bands
// keep the diagonal edges clean when the corners ripple or double back.
void colours(int lod, V a, V b, float fall, float beat) {
    V along = unitVec(b - a);
    V top = b + along * 1.98f;
    rod(a - along * .60f, top + along * .1f, .019, WOOD, lod == 2 ? 9 : 5);
    ball(top + along * .119f, V(.042, .057, .042), GOLD, lod == 2 ? 9 : 5);
    if (lod)
        cone(top + along * .139f, top + along * .238f, .032, .001, GOLD, 6);
    float lean = unit(fall * 1.6f);
    auto sample = [&](float x, float y) {
        float u = (x + 1) * .5f, v = (y + 1) * .5f;
        float wind = beat - 8.8f * u + .63f * v;
        V p = top - along * (1.35f * v);
        p.x -= u * (1.92f - .52f * lean + .083f * sin(wind) * (1.f - fall));
        p.y += u * (.13f * sin(.72f * wind) - .07f - .23f * fall + .036f * v * sin(14 * u - beat));
        p.z += u * ((.16f * sin(wind + .85f * v) + .068f * cos(1.7f * wind) + .05f * sin(2.95f * wind)) *
                        (1.f - .82f * fall) +
                    1.23f * lean);
        // Carry the corner down with the staff. At rest a narrow fold stays open.
        float settle = unit(5.f * fall - 4.f);
        p.y -= settle * unit(u * 4.f) * max(0.f, p.y - .074f - .029f * sin(17 * u + v * 4));
        if (p.y < .09f) {
            p.z += .09f - p.y;
            p.y += unit((.09f - p.y) * 28) * (.05f + .023f * cos(16 * u + 4 * v + beat) - p.y);
        }
        return p;
    };
    int n = lod == 2 ? 14 : lod ? 7 : 2;
    for (int i = -n; i < n; ++i) {
        float x0 = float(i) / n, x1 = float(i + 1) / n;
        auto lines = [](float x) {
            float a = abs(x);
            return std::array<float, 11>{-1.f,
                                         max(-1.f, min(-.293f, -a - .142f)),
                                         max(-1.f, min(-.293f, -a + .142f)),
                                         -.293f,
                                         -.168f,
                                         .168f,
                                         .293f,
                                         max(.293f, min(1.f, a - .142f)),
                                         max(.293f, min(1.f, a + .142f)),
                                         1.f,
                                         1.f};
        };
        auto left = lines(x0), right = lines(x1);
        V l = sample(x0, -1), r = sample(x1, -1);
        for (int j = 0; j < 9; ++j) {
            float xmid = abs((x0 + x1) * .5f);
            int color = (xmid < .125f || j == 4)                                ? RED
                        : (xmid < .22f || j == 1 || j == 3 || j == 5 || j == 7) ? WHITE
                                                                                : NAVY;
            V ln = sample(x0, left[j + 1]), rn = sample(x1, right[j + 1]);
            if (left[j] != left[j + 1])
                tri(l, ln, r, color);
            if (right[j] != right[j + 1])
                tri(ln, rn, r, color);
            l = ln;
            r = rn;
        }
    }
}
struct Pose {
    V base;
    float angle, yaw;
    V upper(V p) const {
        return base + turn(V(cos(yaw) * p.x + sin(yaw) * p.z, p.y, -sin(yaw) * p.x + cos(yaw) * p.z), angle);
    }
};
void man(int lod, int seed, int action, float phase, float amount) {
    float w = unit(amount), q = sin(phase);
    bool run = action == 2, duel = action == 3, bearer = action == 4;
    float fall = action >= 4 ? w : 0;
    float beat = t * 4.8f + seed * .498f;
    bool planted = bearer && phase == 0;
    float march = (action == 0 || run || (bearer && !planted)) ? 1.f - fall : 0.f;
    float volley = action == 1 ? w : 0;
    float crouch = duel ? .11f + .067f * w : volley * .045f;
    float heave = (run ? .095f : .047f) * q * q * march;
    V hip(duel ? .21f * w : 0, .954f - heave - crouch, .02f * q * march);
    float jump = run ? max(0.f, q * q - .77f) * .28f : 0;
    hip.y += jump - .06f * fall - .215f * sin(fall * PI);
    float tilt = fall * PI * .5f;
    Scope bodyFrame(V(0, fall * .153f, 0));
    rotate(tilt, side);
    for (float s : {-1.f, 1.f}) {
        // A visible planted interval and a cubic return make the passage through
        // vertical read as a weight transfer instead of a pendulum.
        float p = (phase + (s < 0 ? PI : 0)) / TAU;
        p -= floor(p);
        float contact = run ? .33f : .5f;
        float cyc = p - .5f + contact * .5f;
        cyc -= floor(cyc);
        float step = run ? 2.40f : 1.34f;
        float u = unit((cyc - contact) / (1 - contact));
        float x = step * (contact * .5f - cyc + u * u * (3 - 2 * u));
        float lift = sin(PI * u);
        float pitch = lift * (u - .71f) * (run ? 2.7f : 1.26f) * march;
        float y = march * lift * (run ? .33f - .12f * u : .118f - .03f * u);
        x *= march;
        if (action == 1)
            x = -s * volley * .23f;
        if (duel)
            x = s * .396f + .074f * w;
        if (planted)
            x = -s * .116f * (1.f - fall);
        x += s * .095f * sin(fall * PI);
        x += fall * (.022f + .047f * s);
        leg(lod, hip + side * (s * .092f), V(x, y + .081f, (duel ? .16f : .108f) * s), pitch, s, duel);
    }
    Pose p{hip,
           -(duel  ? .095f + .27f * w
             : run ? .265f
                   : .028f) -
               .16f * volley + .007f * sin(beat) + .16f * sin(fall * PI),
           duel ? -.1f + .36f * w : .10f * q * march};
    {
        Scope pose(hip);
        rotate(p.angle, side);
        rotate(p.yaw, up);
        tunic(lod, duel, sin(beat), q * march);
        Scope neck({.029f, .73f, .0f});
        head(lod, seed, duel, -p.angle * .69f - .028f + .018f * sin(beat * .75f));
    }
    V left, right;
    if (duel) {
        // The cut lands at the same point from the close and wide cameras.
        left = p.upper({.15f - .57f * w, .426f - .12f * w, -.35f});
        right = between(V(.105, 1.746, .275), V(.803, 1.182, .218), w) + V(.117, .179, 0) * sin(w * PI);
        float arc = 2.514f - 1.251f * w;
        V direction = unitVec(V(cos(arc), sin(arc), .035f * (1 - w) + .0052f));
        V broad = unitVec(glm::cross(side, direction));
        V h = right + direction * .087f;
        V end = right + direction * .903f;
        V middle = right + direction * .622f;
        quad(h + broad * .021f, middle + broad * .016f, middle, h, STEEL);
        quad(h - broad * .021f, middle - broad * .016f, middle, h, WHITE);
        tri(middle + broad * .016f, middle - broad * .016f, end + broad * .023f, WHITE);
        rod(right - direction * .084f, h, .019, INK, 5);
        ball(h, {.047, .055, .056}, GOLD, lod == 2 ? 8 : 5);
        rod(h - broad * .117f, h + broad * .044f, .013, GOLD, 5);
        if (lod)
            rod(h - broad * .117f, right - direction * .109f, .011, GOLD, 5);
    } else if (bearer) {
        right = p.upper({.259 - .162 * fall, .116, .127 + .171 * fall});
        left = right + V(.018f + .045f * sin(beat * .44f) * (1.f - fall) - .06f * fall, .532f, -.091f);
        // Remove the root's rotation temporarily to keep cloth from penetrating
        // the ground as its bearer goes down.
        Scope stage;
        rotate(-tilt, side);
        model = glm::translate(model, V(0, -fall * .153f, 0));
        V h = up * (fall * .153f);
        colours(lod, turn(right, tilt) + h, turn(left, tilt) + h, fall, beat);
    } else {
        V grip = between(p.upper({.232, .046, .176}), V(.287, 1.396, .146), volley);
        V line = unitVec(between(V(-.297f + .035f * q, .937, -.025f), V(1, .022, -.039f), volley));
        if (run) {
            line = unitVec(V(.87f, .58f + .16f * q, -.27f));
            grip = p.upper({.144, .192, .224});
        }
        if (action == 5) {
            line = unitVec(V(cos(.28f + 1.22f * fall), sin(.28f + 1.22f * fall), -.19f));
            grip = p.upper({.144f - .119f * fall, .152f - .26f * fall, .204f + .22f * fall});
        }
        V a = grip - line * .26f, b = grip + line * 1.47f;
        // Dark continuous silhouette against the parchment.
        rod(a, b, .017f, WOOD, lod == 2 ? 7 : 4);
        if (lod) {
            V edge = unitVec(glm::cross(line, side));
            quad(a - edge * .042f, a + edge * .075f, grip + line * .46f + edge * .016f,
                 grip + line * .46f - edge * .012f, WOOD);
            rod(a + edge * .033f, grip + line * .3f, .026f, WOOD, 5);
            rod(grip + line * .19f + edge * .012f, b, .012f, STEEL, 5);
            if (lod == 2)
                rod(b, b + line * .194f, .007f, STEEL, 4);
        }
        right = grip;
        V free = p.upper({.047f + q * .208f, -.147f, -.235f});
        left = between(free, grip + line * .316f, run ? 1.f : action == 5 ? 1.f - unit(2 * fall) : volley);
    }
    for (float s : {1.f, -1.f})
        sleeve(lod, p.upper({.006, .447, .202 * s}), s > 0 ? right : left, s, duel,
               duel || bearer || volley > .65f);
}
} // namespace brit
