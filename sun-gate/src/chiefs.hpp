#pragma once
#include "asteria.hpp"
#include "acting.hpp"
#include "mocap.hpp"

namespace chiefs {
using namespace press;
constexpr V X(1, 0, 0), Y(0, 1, 0), Z(0, 0, 1);
inline V local(V v, float yaw) {
    return V(v.x * cos(yaw) - v.z * sin(yaw), v.y, v.z * cos(yaw) + v.x * sin(yaw));
}
inline float blink(bool greek) {
    float p = std::remainder(t + (greek ? .13f : 1.95f), greek ? 4.23f : 3.77f);
    return 1 - ramp((abs(p) - .009f) / .094f);
}

// The same wreath on the stone, in a hand and at the close of the film.
// Tapered leaves sit in opposing pairs with a hammered ridge along the midrib.
void laurel(V center, float radius = .157f, float spread = 0) {
    Scope at(center, 0, radius / .157f);
    for (float s : {-1.f, 1.f}) {
        auto arc = [&](float a) {
            return V(.157 * s * sin(a) + .107 * s * spread * ramp((a - 1.05f) / 1.59f),
                     .012 * sin(a) + .002 * s, -.146 * cos(a));
        };
        for (int i = 0; i < 22; i++) {
            float a = -.045f + i * .128f;
            rod(arc(a), arc(a + .13f), .007, GOLD, 8);
            for (float k : {-1.f, 1.f}) {
                V p = arc(a), tangent = normalize(arc(a + .03f) - p);
                V outward(s * sin(a), 0, -cos(a));
                float height = .017f + .007f * rnd(i + 30 * int(s + k));
                V tip = p + tangent * (.047f + .017f * rnd(i + 12)) + outward * (k * .036f) + Y * height;
                V w = .0115f * normalize(cross(tip - p, Y));
                V mid = glm::mix(p, tip, .45f);
                V ridge = mid + .012f * Y;
                for (float j : {-1.f, 1.f}) {
                    V edge = mid + j * w;
                    tri(p, edge, ridge, GOLD);
                    tri(edge, tip, ridge, (i % 8 == 1 && j > 0) ? LINEN : GOLD);
                    tri(p, edge, tip, BRONZE);
                }
                rod(mid + .011f * Y, tip, .00095, LINEN, 4);
            }
            if (i % 4 == 1)
                ball(arc(a) + .012f * Y, V(.009), GOLD, 8);
        }
    }
    ball({0, .014, -.148}, {.027, .017, .021}, GOLD, 14);
    ball({0, .029, -.148}, {.011, .006, .011}, WINE, 11);
}

struct Direction {
    float eyes = 0, eyesY = 0, lid = 0, tension = 0, battered = 0;
    // Optional hand target, expressed in the parent's coordinates.
    V target = V(0);
    float reach = 0, side = 1, grip = 0, bend = 0;
};

void beard(const acting::Sculpt &q, float call, int d) {
    float jaw = -.014f * call;
    // Fit the whiskers against the moving jaw. The lower lip stays visible.
    for (float s : {-1.f, 1.f}) {
        for (int j = 0; j < (d == 2 ? 18 : 8); j++) {
            float x = j / (d == 2 ? 17.f : 7.f), a = .035f + x * 1.45f;
            V root(.095 * cos(a), -.095 + .072 * x * x + jaw * (1 - x), .082 * s * sin(a));
            V end(.099 * cos(a) - .016, -.197 + .103 * x * x + jaw, .062 * s * sin(a));
            float wiggle = rnd(j + int(37 * s));
            auto curl = [&](float u) {
                return glm::mix(root, end, u) + V(.014 * sin(u * PI) + .005 * sin(u * 11 + wiggle * 6),
                                                  .005 * sin(9 * u + x * 7),
                                                  s * (.009 * sin(u * PI) + .005 * cos(13 * u + x * 4)));
            };
            if (d == 2) {
                q.lock(curl, .0145f, .59f, j % 9 ? WOOD : BRONZE);
                if (j % 3 == 1)
                    q.lock(
                        [&](float a) {
                            return curl(a) + V(.011 * cos(x * PI / 2), 0, .011 * s * sin(x * PI / 2));
                        },
                        .0017f, .88f, j % 2 ? GREY : LINEN);
            } else
                cone(root, end, .022, .009, WOOD, 6);
        }
        if (d == 2) {
            for (int i = 0; i < 6; i++) {
                auto whisker = [&](float u) {
                    float z = (.002f + .055f * u) * s;
                    float y = -.058f - .012f * call - .033f * u * u + .0015f * i;
                    return q.pt(z, y, .006 + .004 * sin(PI * u));
                };
                q.lock(whisker, .0053, .81, i == 0 || i == 4 ? BRONZE : WOOD);
            }
        }
    }
    ball({.063, -.134 + jaw, 0}, {.039, .047, .06}, WOOD, d == 2 ? 14 : 7);
}

void portrait(bool greek, float call, float pain, float gaze, float nod, int d, Direction dir) {
    // Facial sculpt in +X. The actor's frame is reflected behind it.
    Scope facial;
    scaleBy({greek ? -1.072f : -1.028f, greek ? 1.055f : 1.018f, greek ? 1.048f : 1.007f});
    float reaction = sat(.13f * call + .12f * pain + .26f * dir.tension);
    acting::Sculpt q(
        false, 0, reaction, call, .19f * pain, 0, std::clamp(dir.eyes + .29f * sin(gaze), -.9f, .9f),
        std::clamp(dir.eyesY - .33f * sin(nod), -.9f, .9f), max(max(blink(greek), dir.lid), pain * .38f));
    q.vale = true;
    q.recognition = .083f * dir.tension;
    if (d == 2) {
        q.head();
        q.eye(-1);
        q.eye(1);
        q.lips();
        // Eyes framed by dark brows with a hard break above the nose.
        for (float s : {-1.f, 1.f}) {
            for (int i = 0; i < 24; i++) {
                auto arch = [&](float x, float v) {
                    float k = .008f + .016f * sin(2.17f * x) + .003f * reaction;
                    return q.pt(s * (.013f + .048f * x), k + v * (.0046f - .003f * x), .00135);
                };
                float a = i / 24.f, b = a + 1 / 24.f;
                quad(arch(a, -1), arch(a, 1), arch(b, 1), arch(b, -1), greek ? WOOD : INK);
            }
            if (greek) {
                for (int i = 0; i < 3; i++)
                    q.lock(
                        [&](float v) {
                            return q.pt(s * (.047f + .022f * v), -.006f - .005f * i - .005f * v, .0006f);
                        },
                        .00076f, .96f, WOOD);
                q.lock([&](float v) { return q.pt(s * (.007f + .008f * v * v), .011f + .022f * v, .00068); },
                       .00115, .9, WOOD);
            }
            ball({-.008, -.028, .087 * s}, {.021, .031, .012}, SKIN, 13);
            ball({-.006, -.025, .096 * s}, {.012, .021, .005}, BRONZE, 9);
        }
    } else {
        brit::loft(12, {{-.134f - .014f * call, .041, .034, .043, SKIN},
                        {-.097, .019, .071, .077, SKIN},
                        {-.041, .002, .096, .089, SKIN},
                        {.027, 0, .099, .09, SKIN},
                        {.101, 0, .091, .077, SKIN}});
        for (float s : {-1.f, 1.f}) {
            tri({.107, .019, 0}, {.126, -.039, 0}, {.094, -.046, .015 * s}, SKIN);
            brit::seam({.103, .004, .019 * s}, {.089, .006, .061 * s}, .004f * Y, INK);
        }
        ball({.092, -.073 - .006 * call, 0}, {.004, .001 + .012 * call, .027}, INK, 7);
    }
    if (greek)
        beard(q, call, d);
    for (float s : {-1.f, 1.f})
        for (int i = 0; i < (d ? 8 : 2); i++)
            ball({-.082 + .011 * cos(i * 2.f), .019 - .013 * i, .062 * s}, V(.031),
                 i % 3 || !greek ? INK : GREY, d ? 8 : 5);
}

// Doros wears ivory horsehair flowing fore to aft. Cassius wears a wide
// transverse scarlet crest. The side and frontal silhouettes differ too.
void crest(bool greek, int d, float life, float battered) {
    int n = d == 2 ? 69 : d ? 26 : 10;
    int metal = greek ? GOLD : STEEL;
    auto hair = [&](float a, float h, float s) {
        float flutter = sin(life * .8f + 5 * a);
        if (greek) {
            float v = -.71f + a * 2.39f, r = .196f + h * .199f;
            return V(r * sin(v) + .174 * h * a * a,
                     .031 + r * cos(v) - .187 * h * a * a * a + .031f * a * h * flutter,
                     s * (.033 + .022 * h) * (1 - .47 * a * a) + .022 * a * h * flutter);
        }
        float bent = battered * ramp((a - .47f) * 2.1f);
        float v = (2 * a - 1) * 1.10f + bent * h * .56f, r = .186f + h * (.181f - .087f * bent);
        return V(.005 + s * (.039 + .029 * h) + h * (.023 * flutter + .13 * bent),
                 .041 + r * cos(v) + .012 * h * sin(a * 18), r * sin(v));
    };
    for (int i = 0; i < n; i++) {
        float a = float(i) / n, b = float(i + 1) / n;
        float tip = .935f + .086f * rnd(i + 128);
        for (float s : {-1.f, 1.f}) {
            V p = hair(a, 0, s), q = hair(b, 0, s), r = hair(b, .18, s), v = hair(a, .18, s);
            quad(p, q, r, v, metal);
            if (greek && i < .64f * n)
                quad(p, q, q - .093f * Y, p - .093f * Y, BRONZE);
            if (greek) {
                V e = hair(b, tip, s), f = hair(a, tip, s);
                V N = normalize(V(-.31, .83, s));
                smoothTri(v, r, e, WHITE, N, N, N);
                smoothTri(e, f, v, WHITE, N, N, N);
            } else
                quad(v, r, hair(b, tip, s), hair(a, tip, s), i % 5 ? RED : WINE);
            if (d == 2) {
                rod(v, r, .005, BRONZE, 5);
                if (i % 5 == 0)
                    ball(glm::mix(p, v, .53f), V(.0047), GOLD, 7);
                for (int j = 0; j < 2; j++) {
                    float f = a + j * .006f;
                    V end = hair(f, tip + rnd(i * 8 + j) * .095f, s * 1.09f);
                    cone(hair(f, .18f, s), end, .0037, .0006,
                         greek ? (i % 3 ? WHITE : GLOW) : (i % 4 ? RED : WINE), 5);
                }
            }
        }
        quad(hair(a, tip, 1), hair(b, tip, 1), hair(b, tip, -1), hair(a, tip, -1), greek ? WHITE : RED);
        if (i == 0 || i == n - 1) {
            float k = i ? 1.f : 0.f;
            quad(hair(k, 0, 1), hair(k, 1, 1), hair(k, 1, -1), hair(k, 0, -1), greek ? LINEN : WINE);
        }
    }
    if (!greek) {
        cone({0, .173, 0}, {0, .223, 0}, .043, .053, GOLD, 12);
        for (float s : {-1.f, 1.f})
            cone({0, .129, .07 * s}, {0, .132, .186 * s}, .019, .026, STEEL, 10);
    }
}
void crown(bool greek, int d, float life, float battered) {
    int metal = greek ? GOLD : STEEL, edge = greek ? BRONZE : GOLD;
    int n = d == 2 ? 50 : d ? 24 : 12;
    // Raised visor and flared rear edge. Leave the face clear.
    auto shell = [&](float a, float z) {
        float front = max(0.f, -cos(a));
        float x = .141f * cos(a), w = .118f * sin(a), u = z * (PI * .5f);
        float y = .024f + .028f * front - .107f * max(0.f, cos(a));
        return V(.007 + x * cos(u), y + (.206f - y) * sin(u), w * cos(u));
    };
    int m = d == 2 ? 13 : d ? 7 : 4;
    for (int i = 0; i < n; i++) {
        float a = TAU * i / n, b = TAU * (i + 1) / n;
        for (int j = 0; j < m; j++) {
            float h = float(j) / m, k = float(j + 1) / m;
            auto normal = [](V v) { return normalize((v - V(.007, .048, 0)) * V(1, 1.06, 1.42)); };
            V p = shell(a, h), q = shell(b, h), r = shell(b, k), s = shell(a, k);
            smoothTri(p, q, r, metal, normal(p), normal(q), normal(r));
            if (j < m - 1)
                smoothTri(p, r, s, metal, normal(p), normal(r), normal(s));
        }
        V p = shell(a, 0), q = shell(b, 0);
        auto flare = [](V v) {
            float back = 1.f + 1.2f * max(0.f, v.x) / .134f;
            return v + V(v.x * .21 * back, -.009 * back, v.z * .07 * back);
        };
        quad(p, q, flare(q), flare(p), metal);
        if (d) {
            rod(flare(p), flare(q), .005f, edge, 6);
            rod(shell(a, .084), shell(b, .084), .005, edge, 5);
            if (d == 2 && i % 2 == 0)
                ball(shell(a, .039), V(.0043), WHITE, 7);
        }
    }
    for (float s : {-1.f, 1.f}) {
        V center(-.003, .014, .116 * s);
        rod(center - .016f * s * Z, center + .016f * s * Z, .038, edge, d ? 18 : 8);
        rod(center + .013f * s * Z, center + .023f * s * Z, .028, metal, d ? 18 : 8);
        ball(center + .024f * s * Z, V(.013), edge, 10);
        V a(-.026, .026, .116 * s), b(.057, .01, .109 * s), c(.077, -.105, .079 * s),
            e(-.032, greek ? -.078 : -.111, .092 * s);
        quad(a, b, c, e, metal);
        if (d) {
            rod(a, e, .0046f, edge, 6);
            rod(e, c, .004f, edge, 5);
            if (d == 2)
                for (int i = 0; i < 8; i++) {
                    float f = i * PI * .25f;
                    ball(center + V(.031 * cos(f), .031 * sin(f), .019 * s), V(.003), GOLD, 7);
                }
        }
    }
    // Distinctive brow decoration.
    if (greek) {
        for (float s : {-1.f, 1.f}) {
            V p(-.137, .051, 0), q(-.108, .071, .072 * s);
            cone(p, q, .008, .005, BRONZE, 8);
            tri(p, q, {-.105, .14, .034 * s}, GOLD);
        }
        ball({-.136, .079, 0}, V(.017), NAVY, d ? 14 : 6);
    } else {
        for (float s : {-1.f, 1.f}) {
            V p(-.147, .042, 0), q(-.103, .046, .081 * s), b(-.045, .03, .118 * s);
            cone(p, q, .009, .006, GOLD, 9);
            cone(q, b, .006, .009, GOLD, 8);
        }
        ball({-.136, .064, 0}, V(.019), GOLD, 11);
        ball({-.154, .064, 0}, V(.010), WINE, 9);
    }
    crest(greek, d, life, battered);
}

void cloak(bool greek, int d, float motion, float life, float hurt, V hips, float lean) {
    const int n = d == 2 ? 42 : d ? 21 : 8, m = d == 2 ? 31 : d ? 14 : 6;
    int dye = greek ? NAVY : WINE;
    auto p = [&](float f, float v) {
        float s = f * 2 - 1, gust = sin(v * 6 - life + .81f * s);
        float fold = sin(19 * s + 2 * v + .65f * gust);
        float flare = .085f + .142f * (1 - s * s) + (.324f + .68f * motion) * v + .076f * gust * v;
        V base(.031 + .144 * (1 - s * s) + .028 * fold, .54 - .022 * abs(s), .267 * s);
        V hem(flare + .034 * fold, .548 - v * (1.217 - .4 * motion) + (.068 * gust + .027 * fold) * v,
              s * (.267 + v * .259) + .149 * v * gust);
        V cloth = glm::mix(brit::turn(base, lean), hem, ramp(v * 6));
        cloth.y = max(.027f + .009f * fold - hips.y, cloth.y);
        cloth.x += hurt * .152f * v;
        return cloth + hips;
    };
    V prev[48], left{}, corner{};
    for (int j = 0; j <= m; j++)
        for (int i = 0; i <= n; i++) {
            V q = p(float(i) / n, float(j) / m);
            if (i && j) {
                bool border = i == 1 || i == n || j == m - 1;
                int ink = border ? (greek ? GOLD : STEEL) : (!greek && i % 9 == 4 ? RED : dye);
                quad(corner, prev[i], q, left, ink);
            }
            if (j)
                corner = prev[i];
            left = prev[i] = q;
        }
    if (d == 2)
        for (float side : {0.f, 1.f}) {
            for (int i = 0; i < 30; i++) {
                float f = i / 30.f;
                rod(p(side, f), p(side, f + 1 / 30.f), .005, greek ? LINEN : GOLD, 4);
            }
        }
}
void cuirass(bool greek, int d, float life, float swing) {
    int trim = greek ? GOLD : STEEL, cloth = greek ? NAVY : WINE;
    int n = d == 2 ? 24 : d ? 12 : 7;
    brit::loft(n, {{-.032, 0, .158, .179, BRONZE},
                   {.031, 0, .162, .181, trim},
                   {.169, 0, .163, .21, trim},
                   {.295, -.012, .177, .254, trim},
                   {.404, -.001, .192, .265, trim},
                   {.485, 0, .177, .241, trim},
                   {.543, 0, .119, .154, INK},
                   {.593, .008, .084, .091, SKIN},
                   {.74, .004, .074, .068, SKIN}});
    for (float side : {-1.f, 1.f}) {
        if (greek) {
            ball({-.142, .393, .103 * side}, {.077, .11, .139}, GOLD, n);
            if (d > 0)
                for (int i = 0; i < 3; i++)
                    ball({-.156 + .004 * i, .279 - .06 * i, .051 * side}, {.045, .04, .07},
                         i % 2 ? BRONZE : GOLD, n);
        }
        // Broad folded collars anchor the contrasting capes on both shoulders.
        int count = d ? 5 : 1;
        for (int j = 0; j < count; j++) {
            float f = j / float(count);
            V a(-.153 + .041 * f, .49 + .052 * f, side * (.191 - .034 * f));
            V b(.016, .578 + .026 * f, .178 * side);
            V c(.137, .482 - .013 * f, .168 * side);
            cone(a, b, .036, .034, (j == 0 && !greek) ? RED : cloth, n);
            cone(b, c, .034, .052, cloth, n);
        }
        V pin(-.166, .494, .194 * side);
        ball(pin, V(.052), trim, n);
        ball(pin + V(-.029, .011, .013 * side), V(.029), greek ? BRONZE : GOLD, n);
        if (d == 2)
            ball(pin + V(-.051, .018, .017 * side), V(.013), cloth, 9);
    }
    if (!greek) {
        for (int i = 0; i < 5; i++) {
            float h = .055f * i + .028f;
            float r = .17f + .01f * i;
            brit::loft(n, {{h - .003f, 0, r, r * 1.2f, BRONZE},
                           {h + .011f, 0, r, r * 1.2f, STEEL},
                           {h + .058f, 0, r - .007f, r * 1.2f - .004f, STEEL}});
        }
        for (float s : {-1.f, 1.f})
            for (int j = 0; j < (d ? 8 : 1); j++) {
                float a = j * .125f;
                V p(-.20 + .018 * a, .397 + .036 * a, .026 * s * a);
                cone(p, V(-.172 + .051 * a, .313 + .132 * a, (.11 + .086 * a) * s), .017, .003, GOLD, 7);
            }
        ball({-.193, .388, 0}, {.032, .057, .039}, GOLD, n);
    } else {
        V p(-.206, .406, 0);
        rod(p, p - .035f * X, .053f, BRONZE, n);
        if (d)
            for (int i = 0; i < 12; i++) {
                float a = TAU * i / 12;
                V b = p - .039f * X;
                cone(b, b + V(0, .052 * cos(a), .052 * sin(a)), .011, .001, LINEN, 6);
            }
        ball(p - .043f * X, V(.023), GOLD, n);
    }
    brit::loft(n,
               {{-.024, 0, .182, .207, WOOD}, {.047, 0, .181, .205, BRONZE}, {.063, 0, .18, .204, BRONZE}});
    int panels = d == 2 ? 22 : d ? 16 : 8;
    for (int i = 0; i < panels; i++) {
        float angle = TAU * i / panels;
        Scope pivot(V(0), angle);
        float w = .084f * 22 / panels;
        float kick = .099f * max(0.f, swing * sin(2 * angle)) + .014f * sin(life + i);
        V a(.173, .013, w * .38), b(.182, .013, -w * .38), c(.239 + kick, -.31 + kick * .51, -w * .45),
            e(c.x, c.y, w * .45);
        quad(a, b, c, e, i % 2 ? BRONZE : cloth);
        if (d) {
            rod(c, e, .008, trim, 5);
            ball({c.x, c.y + .029, 0}, V(.011), trim, d == 2 ? 8 : 5);
        }
    }
}

void arm(bool greek, int d, V shoulder, V hand, float s, float palm, float grip) {
    V elbow = brit::joint(shoulder, hand, .351f, V(.391, -.962, s * .42));
    V fore = normalize(hand - elbow);
    V wrist = hand - .073f * fore;
    int n = d == 2 ? 14 : d ? 8 : 5;
    int trim = greek ? GOLD : STEEL, cloth = greek ? NAVY : WINE;
    cone(shoulder, elbow, .106, .066, cloth, n);
    ball(elbow, V(.073), cloth, n);
    cone(elbow, wrist, .082, .043, cloth, n);
    for (int i = 0; i < (d ? 4 : 2); i++) {
        V p = glm::mix(shoulder, elbow, .119f * i);
        ball(p, {.154 - .008 * i, .116 - .012 * i, .148 - .006 * i}, trim, n);
        if (d)
            cone(p - .043f * Y, p - .023f * Y, .142 - .007 * i, .151 - .007 * i, BRONZE, n);
    }
    if (d) {
        for (float f : {.08f, .69f, .91f}) {
            V p = glm::mix(elbow, wrist, f);
            rod(p, p + fore * .016f, .092f - .04f * f, trim, n);
        }
    }
    // The cuff ends at the physical wrist. Pitch the palm independently so
    // it can hover level over the wreath, then curl the fingers underneath.
    Scope base(hand);
    scaleBy({-1, 1, 1});
    V delta = aster::mirror(wrist - hand);
    float rot = -s * palm * PI * .5f;
    rotate(rot, X);
    V inv(delta.x, cos(rot) * delta.y + sin(rot) * delta.z, -sin(rot) * delta.y + cos(rot) * delta.z);
    V target = glm::mix(inv, -.073f * X, palm * .87f);
    cone(inv, target, .033, .032, SKIN, n);
    brit::handForm(d == 2 ? 3 : d, V(0), target, s, SKIN, V(0), .27f - .14f * palm + .98f * grip);
}

void draw(bool greek, V feet, float yaw, int act, float phase, float gaze, float nod, float call,
          float effort, int detail, Direction dir) {
    Scope frame(feet, yaw);
    const int d = std::clamp(detail, 0, 2);
    bool moving = act == 1 || act == 3, running = act == 3;
    float e = sat(effort), hurt = act == 8 ? e : act == 9 ? 1 - e : 0;
    float brace = act == 2 ? e : 0;
    float life = t * 4.3f + (greek ? .35f : 2.15f);
    auto gait = mocap::sample(phase, running, running ? 2.4f : 1.34f);
    float lean = moving ? gait.lean : .014f + .009f * sin(life);
    lean += .693f * hurt - .196f * brace + .044f * call + dir.bend;
    float sway = moving ? -gait.yaw : .016f * sin(life * .51f);
    float roll = moving ? gait.roll : .016f * sin(life * .81f) + .113f * hurt;
    V hips = moving ? aster::mirror(gait.hips) : V(0, .945 + .004 * sin(life * .64f), 0);
    hips += V(-.123 * hurt + .071 * brace, -.406 * hurt - .088 * brace, 0);
    for (float s : {-1.f, 1.f}) {
        auto leg = gait.leg(s);
        V hip = hips + .096f * s * Z, foot(-s * (.143f + .168f * brace), .128, s * .137);
        foot = glm::mix(foot, s > 0 ? V(-.557, .128, .163) : V(.386, .223, -.171), hurt);
        float pitch = s < 0 ? -1.06f * hurt : 0;
        V knee = brit::joint(hip, foot, .456f, V(-1, .05, .12 * s));
        knee = glm::mix(knee, s > 0 ? V(-.551, .56, .164) : V(-.059, .103, -.183), hurt);
        if (moving) {
            hip = aster::mirror(leg.hip);
            foot = aster::mirror(leg.ankle);
            knee = aster::mirror(leg.knee);
            pitch = leg.pitch;
        }
        aster::greave(d, hip, knee, foot, pitch, s);
    }
    cloak(greek, d, moving ? (running ? 1.f : .43f) : 0.f, life, hurt, hips, lean);
    brit::Pose torso{hips, lean, sway, roll};
    {
        Scope upper(hips);
        rotate(lean, Z);
        rotate(sway, Y);
        rotate(roll, X);
        cuirass(greek, d, life, moving ? gait.swing : 0);
        // The chin glides forward when the neck flexes, keeping the beard
        // clear of the collar through the low look toward the prize.
        float tuck = std::clamp(nod - .59f * lean + .094f * hurt - .067f * call, 0.f, .51f);
        Scope head({-.016 - .191 * tuck, .779 - .036 * tuck, 0},
                   gaze - .71f * sway + .008f * sin(life * .91f));
        rotate(nod - .59f * lean + .094f * hurt - .067f * call + .007f * sin(life * .54f), Z);
        portrait(greek, sat(call), hurt, gaze, nod, d, dir);
        crown(greek, d, life, dir.battered);
    }
    for (float s : {-1.f, 1.f}) {
        V shoulder = torso.upper({0, .47, .235 * s});
        V hand(-.132 - .037 * sin(.56 * life), -.105, .351 * s);
        if (moving)
            hand += V(-.29 * s * gait.swing, .157 + .136 * running + .11 * s * gait.swing, .038 * s);
        if (act == 2)
            hand = V(-.34 + .082 * s, .214 + .036 * brace, .319 * s);
        if (act == 10 && s > 0)
            hand = glm::mix(hand, V(-.436, .903, .283), ramp(e));
        hand = glm::mix(hand, V(-.563, .094, .317 * s), hurt);
        V point = torso.upper(hand);
        float contact = s == dir.side ? dir.reach : 0;
        point = glm::mix(point, local(dir.target - feet, yaw), contact);
        arm(greek, d, shoulder, point, s, contact, dir.grip * contact);
    }
}
void man(bool greek, V feet, float yaw, int act = 0, float phase = 0, float gaze = 0, float nod = 0,
         float call = 0, float effort = 0, int detail = 2) {
    draw(greek, feet, yaw, act, phase, gaze, nod, call, effort, detail, {});
}
} // namespace chiefs
