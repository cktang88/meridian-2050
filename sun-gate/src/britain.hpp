#pragma once
#include "api.hpp"
#include "mocap.hpp"
#include "acting.hpp"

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
    int n = lod >= 2 ? 30 : lod == 1 ? 15 : 9;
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
        if (lod >= 2) {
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
        ball(bud, {.028, .033, .016}, INK, lod >= 2 ? 9 : 5);
        ball(bud + V(.01, 0, .012), {.011, .011, .009}, GOLD, lod >= 2 ? 7 : 4);
        if (lod >= 2) {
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
void head(int lod, int seed, bool officer, float dip, float exertion = 0, float flinch = 0) {
    const float r = rnd(seed + 18);
    bool vale = officer && seed == 3;
    int hair = vale ? WOOD : officer ? GREY : r < .43f ? WOOD : r < .8f ? INK : BRONZE;
    float jaw = .93f + .15f * rnd(seed * 11 + 15), bridge = .9f + .23f * rnd(seed * 29 - 3);
    float tick = t * (1.f + .12f * r) + seed * .41f;
    float blink = unit(1 - abs(std::remainder(tick, 3.73f)) / .092f);
    float glance = .48f * sin(tick * 1.81f) + .28f * sin(.87f * tick);
    float cry = unit(.022f + .68f * exertion + .021f * sin(4.5f * tick) + .2f * flinch);
    float notice = 0, gaze = .36f * glance, gazeY = -.09f;
    if (vale && t >= 495.f && t < 503.f) {
        // Eyes lead the chin down to the brass. Hold the widening for the
        // close reverse, then find the child's face before the head lifts.
        auto cue = [](float a, float b) { return acting::ease((t - a) / (b - a)); };
        if (t < 499) {
            float look = cue(495.33f, 495.52f);
            notice = cue(495.47f, 495.96f) - .23f * cue(496.31f, 496.85f);
            gaze = -.68f + 1.55f * look;
            gazeY = .25f - 1.08f * look;
            glance = -.47f + 1.42f * cue(495.43f, 495.89f);
            dip -= .087f * cue(495.55f, 496.25f);
            blink = 1.f - cue(495.04f, 495.14f);
        } else {
            float look = cue(501.26f, 501.44f);
            notice = .36f + .64f * cue(501.26f, 501.58f) - .36f * cue(502.19f, 502.97f);
            gaze = .94f - 1.61f * look;
            gazeY = -.77f + 1.15f * look;
            glance = .82f - 1.31f * cue(501.44f, 501.96f);
            dip += .058f * cue(501.48f, 501.95f);
            blink = cue(501.09f, 501.15f) - cue(501.17f, 501.27f);
        }
    }
    float jawDrop = .026f * cry;
    Scope move(V(0), .294f * (rnd(seed + 591) - .5f) + .094f * glance - .178f * flinch);
    rotate(dip, side);
    if (!lod) {
        pipe(V(.024, -.126, 0), V(-.006, .052, 0), .072, .1, SKIN, 6);
        tri({.073, -.044, -.025}, {.073, .017, 0}, {.128, -.054, 0}, SKIN);
        cockedHat(0, false, 0);
        return;
    }
    int k = lod == 3 ? 28 : lod >= 2 ? 18 : 9;
    // Planes of jaw, temple and brow recede in profile, under the brim.
    bool portrait = vale && lod >= 2;
    if (portrait) {
        acting::Sculpt face(false, 0, 0, unit(cry + .19f * notice), 0, 0, gaze, gazeY, blink);
        face.vale = true;
        face.recognition = notice;
        face.head();
        face.eye(-1);
        face.eye(1);
        face.lips();
    } else
        loft(k, {{-.13f - jawDrop, .059, .021, .034, SKIN},
                 {-.123f - jawDrop, .041, .054, .053f * jaw, SKIN},
                 {-.106f - jawDrop, .031, .071, .064f * jaw, SKIN},
                 {-.091f - jawDrop, .018, .076, .072f * jaw, SKIN},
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
        if (lod >= 2) {
            if (!portrait) {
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
                // Brow compresses on effort, but the eyes still track the horizon.
                float lift = .005f * sin(.52f * tick) * s + .003f * flinch;
                V brow(.104, .008f - .005f * cry + lift, .013 * s);
                V browEnd(.069, .016f + lift, .067 * s), arch(.096, .014f + .003f * cry, .043 * s);

                quad(brow, arch, arch + up * .008f, brow + up * .009f, hair);
                tri(arch, browEnd, arch + up * .008f, hair);
                tri(brow, arch, V(.093, .003, .036 * s), BRONZE);
                V e0(.098, -.006, .014 * s), e1(.077, -.004, .055 * s);
                V lower(.094, -.011, .035 * s), tip(.095, .001, .035 * s);
                V top = between(tip, lower, blink);
                quad(e0, top, e1, lower, WHITE);
                seam(e0, top, up * .0014f, INK);
                seam(top, e1, up * .0015f, INK);
                V iris(.0955, -.0055, .032 * s + .0042 * glance);
                if (blink < .8f) {
                    float h = 1 - blink;
                    ball(iris, {.0037, .0058 * h, .0052}, WOOD, 9);
                    ball(iris + forward * .002f, {.0026, .0048 * h, .0036}, INK, 8);
                    if (lod == 3)
                        ball(iris + forward * .0046f + up * .0016f, {.0009, .0014 * h, .0011}, WHITE, 6);
                }
                tri(e1, lower, V(.078, -.015, .053 * s), BRONZE);
                V cheek(.086, -.034, .047 * s);
                quad(lower, e1, cheek, V(.091, -.039, .043 * s), SKIN);
                tri(e1, cheek, {.058, -.029, .071 * s}, SKIN);
                // Form the aperture and two lip planes as the jaw drops.
                V lip(.106, -.076, 0), crest(.106, -.074, .009 * s), end(.095, -.081, .031 * s);
                V bottom(.106, -.081f - jawDrop, 0), ledge(.104, -.082f - jawDrop * .86f, .017 * s);
                tri(lip, end, lip + up * .006f, BRONZE);
                quad(lip, crest, end, ledge, INK);
                tri(lip, ledge, bottom, INK);
                seam(lip, end, up * .0019f, INK);
                quad(bottom, ledge, ledge - up * .004f, bottom - up * .004f, SKIN);
                tri(bottom - up * .004f, ledge, bottom - up * .007f, BRONZE);
                if (cry > .18f) {
                    tri(lip - up * .0014f, between(lip, end, .84), lip - up * min(.006f, .009f * cry), LINEN);
                    quad(bottom, ledge, ledge + up * .002f, bottom + up * .002f, WINE);
                }
                if (lod == 3) {
                    for (int j = 0; j < 12; ++j) {
                        V p = between(brow, arch, j / 12.f);
                        seam(p, p + V(-.002, .008, .005 * s), up * .0006f, hair);
                    }
                    for (int i = 0; i < 3; ++i) {
                        V p = e1 + V(-.001, -.001 * i, .001 * s);
                        seam(p, p + V(-.011, .002 - .004 * i, .008 * s), up * .00085f, BRONZE);
                    }
                }
            }
            ball({-.009, -.035, .082 * s}, {.019, .031, .013}, SKIN, 9);
            ball({-.006, -.032, .093 * s}, {.011, .018, .006}, BRONZE, 7);
            V curl(.01, -.006, .087 * s);
            tri(curl + up * .041f, curl + forward * .019f, curl - up * .027f, hair);
            // Powdered loops at the temples and ribboned queue.
            for (int j = 0; j < 2; ++j) {
                V base(-.086, .015 - j * .031, .064 * s), end(.009, .025 - .025 * j, .079 * s);
                cone(base, end, .025, .018, hair, 8);
                rod(base + side * (.021f * s), end + side * (.016f * s), .0024,
                    vale          ? BRONZE
                    : hair == INK ? WOOD
                                  : GREY,
                    4);
                if (lod == 3)
                    for (int k = 0; k < 8; ++k) {
                        V p = between(base, end, (k + .2f) / 8);
                        ball(p, V(.016, .023, .021), k % 5 ? hair : vale ? INK : WOOD, 8);
                        rod(p + V(.002, .013, .016 * s), p + V(-.005, -.008, .019 * s), .0015, INK, 4);
                    }
            }
        } else {
            tri(a, b, tip, SKIN);
            tri(c, b, tip, BRONZE);
            seam({.093, -.003, .017 * s}, {.076, .0, .051 * s}, up * .003f, INK);
            seam({.103, -.077, 0}, {.094, -.079, .029 * s}, up * .002f, INK);
        }
    }
    loft(
        lod >= 2 ? 10 : 6,
        {{-.081, -.07, .016, .043, hair}, {-.029, -.064, .053, .075, hair}, {.051, -.056, .061, .089, hair}});
    V tie(-.118, -.113, .004), end(-.176 - .014 * cos(t * 6.f + seed), -.204, .02 * sin(t * 4.f));
    pipe({-.088, -.036, 0}, tie, .041, .023, hair, 6);
    cone(tie, end, .019, .032, hair, lod >= 2 ? 8 : 5);
    if (lod >= 2) {
        ball(tie, V(.028, .028, .036), INK, 7);
        for (float s : {-1.f, 1.f})
            tri(tie, tie + V(-.009, .011, s * .059), tie + V(-.028, -.034, s * .042), INK);
    }
    cockedHat(lod, officer, .17f * (r - .5f) + .10f);
}
void tunic(int lod, bool officer, float wave, float swing) {
    const int facing = officer ? GOLD : NAVY;
    const int n = lod >= 2 ? 16 : lod ? 9 : 6;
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
                    if (lod >= 2)
                        seam(outer, prevOuter, side * .0035f, LINEN);
                }
                if (lod >= 2 && i > 1) {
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
        int count = lod >= 2 ? 10 : lod ? 5 : 3;
        auto skirt = [&](float u, float v) {
            float a = .734f + (PI - .734f) * u + .075f * s * swing * v, ca = cos(a), sa = sin(a);
            float pleat = lod >= 2 ? .011f * cos(10 * PI * u) : 0;
            float edge = .163f + .215f * min(1.f, 2.5f * u) + .045f * u;
            float blow = .082f + .026f * wave + .042f * s * swing;
            float ru = .14f + (.063f + pleat) * v;
            return V(ca * ru - v * v * blow, .021f - v * (edge + .015f * wave),
                     s * sa * (.196f + (.075f + pleat) * v));
        };
        for (int j = 0; j < count; j++) {
            float a = float(j) / count, b = float(j + 1) / count;
            V p = skirt(a, 0), q = skirt(b, 0), r = skirt(b, 1), w = skirt(a, 1);
            if (lod >= 2) {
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
            if (lod >= 2)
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
                if (lod >= 2) {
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
            ball({-.081, .11, .145}, {.06, .051, .066}, WINE, lod >= 2 ? 9 : 6);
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
            if (lod >= 2) {
                ball({0, .003, .053}, {.011, .012, .006}, GOLD, 6);
                for (float s : {1.f, -1.f})
                    box({.082 * s, .058, .051}, {.022, .035, .011}, WOOD);
            }
        }
        if (lod >= 2) {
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
// A local hand frame keeps the palm out of a carried object, with the four
// fingers curling around its far edge and the thumb countering on the near edge.
void handForm(int lod, V center, V wrist, float sign, int tone, V axis, float curl, bool cradle = false) {
    V reach = unitVec(center - wrist);
    bool closed = glm::dot(axis, axis) > .1f;
    V width, along, inward;
    if (closed) {
        width = unitVec(axis);
        V outer = unitVec(sign * side - width * width.z * sign);
        along = unitVec(glm::cross(width, outer)) * sign;
        inward = -outer;
    } else {
        along = cradle ? unitVec(V(1, .039f, .045f * sign)) : reach;
        V normal = cradle ? up : -sign * side;
        width = unitVec(glm::cross(normal, along)) * sign;
        inward = unitVec(glm::cross(along, width)) * sign;
    }
    V palm = center - (closed ? .035f : cradle ? .016f : 0) * inward - (closed ? .016f : .008f) * along;
    int n = lod == 3 ? 10 : lod == 2 ? 6 : 4;
    auto knuckle = [&](V p, float r) { ball(p, V(r), tone, n); };
    auto pad = [&](V p, V radius) {
        Scope pivot(p);
        model =
            model * M(glm::vec4(along, 0), glm::vec4(inward, 0), glm::vec4(width, 0), glm::vec4(0, 0, 0, 1));
        ball(V(0), radius, tone, n + 3);
    };
    cone(wrist, palm, .033, .031, tone, n);
    pad(palm, {.055, .024, .044});
    pad(palm + width * .025f + inward * .009f - along * .008f, {.034, .019, .021});
    if (lod == 0)
        return;
    auto bone = [&](V a, V b, float ra, float rb) {
        cone(a, b, ra, rb, tone, n);
        if (lod >= 2)
            knuckle(b, rb);
    };
    for (int j = 0; j < 4; ++j) {
        float f = (1.5f - j), u = 1.f - .026f * abs(1 - j) - .106f * (j == 3);
        V root = palm + along * (.033f - .0027f * abs(f)) + width * (.021f * f);
        V a, b, c;
        if (closed) {
            a = root + .016f * along + .013f * inward;
            b = a - .003f * along + .031f * inward;
            c = b - .021f * along + .012f * inward;
        } else {
            float start = cradle ? .28f : curl * .51f;
            auto bend = [&](float r) { return (along * cos(r) + inward * sin(r) + width * (.039f * f)) * u; };
            a = root + .031f * bend(start);
            b = a + .022f * bend(start + curl * .64f);
            c = b + .018f * bend(start + curl * 1.31f);
        }
        if (lod > 1)
            knuckle(root, .012f);
        if (lod == 1) {
            pipe(root, a, .011, .010, tone, 4, width);
            pipe(a, c, .010, .009, tone, 4, width);
        } else {
            bone(root, a, .0118, .0105);
            bone(a, b, .0105, .0091);
            bone(b, c, .0092, .0081);
            if (lod == 3 && tone == SKIN) {
                V u = unitVec(c - b), out = unitVec(glm::cross(width, u)) * sign;
                seam(c - u * .011f + out * .0082f, c + out * .0074f, width * .0047f, LINEN);
            }
        }
    }
    V thumb = palm - .018f * along + .028f * width;
    V a = thumb + .02f * width + .023f * inward + .014f * along;
    V b = a + inward * (closed ? .026f : .018f) + along * (closed ? .009f : .022f);
    V c = b + along * .017f - width * .012f + inward * .004f;
    bone(thumb, a, .019, .015);
    bone(a, b, .015, .012);
    bone(b, c, .012, .010);
}
float footFloor(float pitch) {
    return max(.083f * cos(pitch) + .064f * sin(pitch), .082f * cos(pitch) - .186f * sin(pitch));
}
// Sculpted shoe lasts, full contact patches and a bevel under the toes.
void shoe(int lod, V ankle, float pitch, bool street = false) {
    Scope base(ankle);
    rotate(pitch, side);
    int n = lod == 3 ? 24 : lod >= 2 ? 16 : lod == 1 ? 9 : 6;
    int leather = street ? WOOD : INK;
    auto row = [](float a, float y, float size, float shift) {
        float c = cos(a), s = sin(a), heel = .9f + .1f * c;
        return V(.066 + shift + .132 * c * size, y, .067 * size * heel * s * (1 + .043f * cos(3 * a)));
    };
    for (int i = 0; i < n; ++i) {
        float a = TAU * i / n, b = TAU * (i + 1) / n;
        auto layer = [&](float y, float scale, float offset, float hi, float ns, float no, int ink) {
            quad(row(a, y, scale, offset), row(b, y, scale, offset), row(b, hi, ns, no), row(a, hi, ns, no),
                 ink);
        };
        tri({.066, -.083, 0}, row(a, -.083, .96, 0), row(b, -.083, .96, 0), INK);
        layer(-.083, .96, 0, -.062, 1.015, 0, INK);
        layer(-.062, 1.015, 0, -.027, .951, -.003, leather);
        layer(-.027, .951, -.003, .019, .51, -.064, leather);
        tri({.002, .021, 0}, row(a, .019, .51, -.064), row(b, .019, .51, -.064), leather);
        if (lod >= 2)
            rod(row(a, -.061, 1.013, 0), row(b, -.061, 1.013, 0), .0023f, street ? BRONZE : NAVY, 4);
    }
    if (lod) {
        ball({-.004, .008, 0}, {.062, .05, .05}, leather, n);
        if (street) {
            ball({.094, -.018, 0}, {.091, .033, .052}, SKIN, n);
            for (float x : {.046f, .122f}) {
                V top(x, x < .1f ? .028 : .018, 0);
                for (float s : {-1.f, 1.f})
                    seam(top, {x + .018, -.059, .059 * s}, forward * .014f, WOOD);
            }
        } else {
            quad({.027, .036, -.052}, {.027, .036, .052}, {.111, -.028, .052}, {.111, -.028, -.052}, WHITE);
            box({.092, -.012, 0}, {.031, .019, .045}, GOLD);
            if (lod >= 2) {
                box({.092, -.002, 0}, {.014, .009, .026}, WOOD);
                for (float f : {-1.f, 1.f})
                    seam({.018, .031, .047 * f}, {.118, -.039, .052 * f}, up * .004f, LINEN);
            }
        }
    }
}
void leg(int lod, V hip, V ankle, float roll, float sign, bool officer, V knee) {
    int n = lod >= 2 ? 12 : lod ? 7 : 4;
    int gaiter = officer ? INK : WHITE;
    V a = between(hip, knee, .24f), b = between(hip, knee, .88f), c = between(knee, ankle, .37f);
    if (!lod) {
        pipe(hip, knee, .097, .069, LINEN, n);
        ball(knee, V(.072), gaiter, 4);
        pipe(knee, ankle, .072, .048, gaiter, n);
    } else {
        pipe(hip + up * .038f, a, .101, .1, LINEN, n);
        pipe(a, b, .10, .073, LINEN, n);
        pipe(b, knee, .077, .069, gaiter, n);
        pipe(knee, c, .068, .075, gaiter, n);
        pipe(c, ankle - up * .014f, .078, .053, gaiter, n);
        pipe(b, between(b, knee, .48f), .078, .076, officer ? WOOD : NAVY, n);
        ball(knee, V(.073, .072, .068), gaiter, lod >= 2 ? 9 : 6);
        if (lod >= 2) {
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
void sleeve(int lod, V shoulder, V hand, float sign, bool officer, V prop) {
    V elbow = joint(shoulder, hand, .333f, V(-.29, -.98, .44 * sign));
    V normal = unitVec(hand - elbow), inner = unitVec(elbow - shoulder);
    V shoulderTop = shoulder - inner * .05f;
    V wrist = hand - normal * .075f;
    int n = lod >= 2 ? 11 : lod ? 7 : 4;
    int cuff = officer ? BRONZE : NAVY;
    V fold = between(elbow, wrist, .43f);
    pipe(shoulderTop, elbow, .087, .073, RED, n);
    pipe(elbow, fold, .072, .065, RED, n);
    pipe(fold, wrist, .079, .064, cuff, n);
    if (lod) {
        ball(shoulder, V(.097, .096, .089), RED, lod >= 2 ? 11 : 6);
        if (officer && sign > 0) {
            // Single gold shoulder knot and braided officer's cord.
            V base = shoulder + side * .077f;
            ball(base, {.049, .049, .015}, BRONZE, lod >= 2 ? 10 : 6);
            ball(base + side * .014f, {.036, .038, .012}, GOLD, lod >= 2 ? 10 : 6);
            for (int i = 0; i < (lod >= 2 ? 3 : 1); ++i) {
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
        ball(elbow, V(.073, .074, .072), RED, lod >= 2 ? 10 : 6);
        V frill = between(hand, wrist, .64f);
        pipe(wrist, frill, .071, .052, LINEN, n);
        ball(frill, V(.044, .045, .043), LINEN, n);
        handForm(lod, hand, frill, sign, officer ? LINEN : SKIN, prop, .68f);
        if (lod >= 2) {
            // Fabric gathered around the shoulder and elbow.
            for (int i = 0; i < (lod == 3 ? 5 : 2); ++i) {
                float k = .76f + i * .049f;
                V a = between(shoulder, elbow, k), b = between(shoulder, elbow, k + .031f);
                pipe(a, b, .074f, .078f, RED, 12);
            }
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
    rod(a - along * .60f, top + along * .1f, .019, WOOD, lod >= 2 ? 9 : 5);
    ball(top + along * .119f, V(.042, .057, .042), GOLD, lod >= 2 ? 9 : 5);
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
    int n = lod >= 2 ? 14 : lod ? 7 : 2;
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
    float angle, yaw, roll;
    V upper(V p) const {
        p = V(p.x, p.y * cos(roll) - p.z * sin(roll), p.y * sin(roll) + p.z * cos(roll));
        return base + turn(V(cos(yaw) * p.x + sin(yaw) * p.z, p.y, -sin(yaw) * p.x + cos(yaw) * p.z), angle);
    }
};
inline void officerProp(int lod, V right, V direction) {
    V broad = unitVec(glm::cross(side, direction));
    V h = right + direction * .087f;
    V end = right + direction * .903f;
    V middle = right + direction * .622f;
    quad(h + broad * .021f, middle + broad * .016f, middle, h, STEEL);
    quad(h - broad * .021f, middle - broad * .016f, middle, h, WHITE);
    tri(middle + broad * .016f, middle - broad * .016f, end + broad * .023f, WHITE);
    rod(right - direction * .084f, h, .019, INK, 5);
    ball(h, {.047, .055, .056}, GOLD, lod >= 2 ? 8 : 5);
    rod(h - broad * .117f, h + broad * .044f, .013, GOLD, 5);
    if (lod)
        rod(h - broad * .117f, right - direction * .109f, .011, GOLD, 5);
}
void man(int lod, int seed, int action, float phase, float amount) {
    float w = unit(amount), q = sin(phase);
    bool run = action == 2, duel = action == 3 || action == 6, bearer = action == 4;
    float fall = action >= 4 && action <= 6 ? w : 0.f;
    if (action == 6)
        w = 0;
    float beat = t * 4.8f + seed * .498f;
    float recoil = duel ? unit(-phase) : 0.f, low = duel ? unit(phase) : 0.f;
    bool planted = bearer && phase == 0;
    float march = action == 0 || run || (bearer && !planted) ? 1.f - fall : 0.f;
    float volley = action == 1 ? w : 0.f;
    const auto cycle = mocap::sample(phase - PI * .5f, run, run ? 2.40f : 1.34f);
    auto cue = [&](float a, float b) {
        float v = unit((fall - a) / (b - a));
        return v * v * (3 - 2 * v);
    };
    // Weight drops into the knees before the shoulders tip. A second, smaller
    // rotation follows the hip contact and lets the head settle last.
    float fold = cue(.015f, .43f), land = cue(.29f, .794f), shoulders = cue(.384f, .86f);
    float bounce = cue(.77f, .87f) - cue(.87f, 1.f);
    float chestDown = sin(PI * fold) * .312f;
    float settle = 1.546f * shoulders - .16f * bounce - .26f * sin(PI * land);
    float crouch = action == 6 ? .11f * (1 - fold)
                   : duel      ? .11f + .067f * w + .085f * low + .072f * recoil
                               : volley * .045f;
    V hip(duel ? .21f * w - .262f * recoil : 0, .954f - crouch, .004f * q);
    hip = between(hip, cycle.hips, march);
    hip += V(-.124f * fold - .486f * land, -.273f * fold - .509f * land + .023f * bounce, .051f * land);
    for (float s : {-1.f, 1.f}) {
        auto legFrame = cycle.leg(s);
        float x = -s * (.136f + .10f * volley);
        if (duel)
            x = s * .396f + .074f * w - .083f * recoil;
        x += land * (s > .0f ? .377f : -.032f);
        float pitch = .87f * land + .135f * bounce;
        V ankle(x, footFloor(pitch), s * (duel ? .16f : .112f) + s * .114f * land);
        ankle = between(ankle, legFrame.ankle - up * .045f, march);
        pitch += legFrame.pitch * march;
        ankle.y = max(footFloor(pitch), ankle.y);
        V root = between(hip + side * (s * .092f), legFrame.hip, march);
        V knee = joint(root, ankle, .452f, V(1, 0, .076f * s + land * (s * .375f - .55f)));
        knee = between(knee, legFrame.knee, march * .77f);
        leg(lod, root, ankle, pitch, s, duel, knee);
    }
    float angle = duel ? -.095f - .27f * w + .67f * recoil - .107f * low : -.028f - .16f * volley;
    angle += (-cycle.lean - angle) * march + .008f * sin(beat) + settle - chestDown;
    float yaw = duel ? -.1f + .36f * w - .37f * recoil + .265f * low : cycle.yaw * march - .178f * land;
    Pose p{hip, angle, yaw, cycle.roll * march - .137f * land};
    {
        Scope pose(hip);
        rotate(p.angle, side);
        rotate(p.yaw, up);
        rotate(p.roll, forward);
        tunic(lod, duel, sin(beat), q * march);
        Scope neck({.029f, .73f, .0f});
        head(lod, seed, duel,
             -p.angle * .69f * (1 - land) - .028f + .018f * sin(beat * .75f) + .194f * recoil -
                 .176f * bounce + .129f * land,
             duel  ? .34f + .58f * w
             : run ? .31f
                   : .16f * volley,
             recoil + chestDown);
    }
    V left, right, axisR(0), axisL(0);
    if (duel) {
        // The cut lands at the same point from the close and wide cameras.
        left = p.upper({.15f - .57f * w, .426f - .12f * w, -.35f});
        right = between(V(.105, 1.746, .275), V(.803, 1.182, .218), w) + V(.117, .179, 0) * sin(w * PI);
        left += V(.03, .25, -.07) * recoil;
        right += V(-.028, -.238, .105) * low;
        right = between(right, V(.05, 1.62, .375), recoil);
        float arc = 2.514f - 1.251f * w + .13f * low + .54f * recoil;
        V direction = unitVec(V(cos(arc), sin(arc), .035f * (1 - w) + .0052f));
        if (action == 6) {
            float follow = cue(0, .84);
            left = between(left, p.upper({.047, .28, -.435}), follow);
            right = between(right, p.upper({.021, .163, .452}), follow);
            direction = unitVec(between(direction, V(-.84, .026, .17), follow));
        }
        axisR = direction;
        officerProp(lod, right, direction);
    } else if (bearer) {
        right = p.upper({.259 - .162 * fall, .116, .127 + .171 * fall});
        left = right + V(.018f + .045f * sin(beat * .44f) * (1.f - fall) - .06f * fall, .532f, -.091f);
        left = between(left, p.upper({.058, .645, .171}), shoulders);
        right.y = max(right.y, .041f);
        left.y = max(left.y, .04f);
        left.y = max(left.y, right.y - .014f);
        axisR = axisL = unitVec(left - right);
        colours(lod, right, left, fall, beat);
    } else {
        V grip = between(p.upper({.232, .046, .176}), V(.287, 1.396, .146), volley);
        V line = unitVec(between(V(-.297f + .035f * q, .937, -.025f), V(1, .022, -.039f), volley));
        if (run) {
            line = unitVec(V(.87f, .58f + .16f * q, -.27f));
            grip = p.upper({.144, .192, .224});
        }
        if (action == 5) {
            line = unitVec(V(cos(.28f + 2.81f * shoulders), sin(.28f + 2.81f * shoulders), -.19f));
            grip = p.upper({.144f - .119f * fall, .152f - .26f * fall, .204f + .22f * fall});
        }
        axisR = line;
        if (run || volley > .65f || (action == 5 && fall < .27f))
            axisL = line;
        V a = grip - line * .26f, b = grip + line * 1.47f;
        // Dark continuous silhouette against the parchment.
        rod(a, b, .017f, WOOD, lod >= 2 ? 7 : 4);
        if (lod) {
            V edge = unitVec(glm::cross(line, side));
            quad(a - edge * .042f, a + edge * .075f, grip + line * .46f + edge * .016f,
                 grip + line * .46f - edge * .012f, WOOD);
            rod(a + edge * .033f, grip + line * .3f, .026f, WOOD, 5);
            rod(grip + line * .19f + edge * .012f, b, .012f, STEEL, 5);
            if (lod >= 2)
                rod(b, b + line * .194f, .007f, STEEL, 4);
        }
        right = grip;
        V free = p.upper({.073f - cycle.swing * .237f * march + .126f * land,
                          -.134f + .063f * abs(cycle.swing) * march + .306f * fold, -.245f - .103f * land});
        left = between(free, grip + line * .316f, run ? 1.f : action == 5 ? 1.f - unit(2 * fall) : volley);
    }
    for (float s : {1.f, -1.f})
        sleeve(lod, p.upper({.006, .447, .202 * s}), s > 0 ? right : left, s, duel, s > 0 ? axisR : axisL);
}
} // namespace brit
