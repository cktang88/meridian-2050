#pragma once
#include "asteria.hpp"
#include "acting.hpp"

// Asteria's harbour launch. The master transform and all narrative movement
// belong to the shot. +X points forward. Water is y=0. Phase is in radians.
namespace ferry {
using aster::X;
using aster::Y;
using aster::Z;

float beam(float x) {
    float a = abs(x) * .25f;
    return 1.16f * sqrt(max(.0001f, 1.f - a * a)) * (1 - .285f * a * a * a);
}
V hull(float x, float h, float side, float offset = 0) {
    float a = x * .25f, aa = a * a, end = aa * aa * aa;
    return V(x, -.52f + 1.28f * h + end * (.325f + .098f * a),
             side * (beam(x) * sqrt(max(0.f, h * (2 - h))) + offset));
}

// Curved meander frieze, with both edges of the inlay on the curved hull.
void key(float x, float x1, float s) {
    static constexpr int path[][2] = {{0, 0}, {5, 0}, {5, 4}, {2, 4}, {2, 2}, {3, 2},
                                      {3, 3}, {4, 3}, {4, 1}, {1, 1}, {1, 5}, {6, 5}};
    for (int j = 1; j < 12; j++) {
        int l = path[j - 1][0], r = path[j][0], b = path[j - 1][1], t = path[j][1];
        auto p = [&](float u, float h) { return hull(x + (x1 - x) * u / 6, .736f + .036f * h, s, .010f); };
        float x0 = std::min(l, r) - .244f, x2 = std::max(l, r) + .244f;
        float h0 = std::min(b, t) - .244f, h1 = std::max(b, t) + .244f;
        quad(p(x0, h0), p(x2, h0), p(x2, h1), p(x0, h1), WHITE);
    }
}
// A gilded swan carries the outline of the stem above the water.
void swan(int d) {
    int n = d ? 13 : 6;
    auto neck = [](float f) {
        float x = 3.713f + .243f * sin(f * 6.22f) - .06f * sin(f * 3.14f);
        float y = .69f + 1.30f * f + .184f * sin(f * 2.81f);
        return V(x, y, 0);
    };
    auto width = [](float f) { return .079f + .193f * (1 - f) * (1 - f) * (1 - f); };
    for (int i = 0; i < n; i++) {
        float u = i / float(n), v = (i + 1) / float(n);
        cone(neck(u), neck(v), width(u), width(v), GOLD, d ? 14 : 6);
        if (d)
            for (float s : {-1.f, 1.f})
                rod(neck(u) + Z * (s * width(u)), neck(v) + Z * (s * width(v)), .013f, BRONZE, 5);
    }
    V h = neck(1);
    V a = h + V(.126, .011, 0);
    ball(a, {.205, .119, .113}, GOLD, d ? 15 : 6);
    cone(a + X * .119f, a + V(.382, -.117, 0), .083, .011, BRONZE, d ? 12 : 6);
    for (float s : {-1.f, 1.f}) {
        V eye = a + V(.024, .027, .107 * s);
        ball(eye, V(.032), INK, d ? 10 : 5);
        ball(eye + V(.014, .008, .026 * s), V(.011), WHITE, 6);
        for (int j = 0; j < 7; j++) {
            V root(3.76f - .025f * j, 1.11f - .044f * j, s * (.142f + .033f * j));
            V tip(3.19f - .102f * j, 1.54f - .082f * j, s * (.345f + .043f * j));
            V mid = glm::mix(root, tip, .56f) - .068f * Y;
            cone(root, mid, .123f, .069f, j % 3 ? GOLD : BRONZE, d ? 9 : 4);
            cone(mid, tip, .069f, .002f, GOLD, d ? 9 : 4);
        }
    }
}
void carpentry(int d) {
    int n = d == 2 ? 96 : d ? 64 : 32;
    for (float s : {1.f, -1.f}) {
        for (int i = 0; i < n; i++) {
            float x = -4 + 8.f * i / n, x1 = -4 + 8.f * (i + 1) / n;
            auto a = [&](float h, float z = 0.f) { return hull(x, h, s, z); };
            auto b = [&](float h, float z = 0.f) { return hull(x1, h, s, z); };
            auto band = [&](float h, float k, int ink) { quad(a(h), a(k), b(k), b(h), ink); };
            band(0, .14, INK);
            band(.14, .31, WOOD);
            band(.31, .46, BRONZE);
            band(.46, .51, WHITE);
            band(.51, .65, NAVY);
            band(.65, .69, GOLD);
            band(.69, .96, NAVY);
            band(.96, 1, WHITE);
            quad(a(1), b(1), b(1, -.086), a(1, -.086), WOOD);
            quad(a(1, -.086), b(1, -.086), b(.63, -.086), a(.63, -.086), BRONZE);
            quad(a(.63, -.086), b(.63, -.086), b(.36, -.086), a(.36, -.086), WOOD);
            if (d) {
                rod(a(1), b(1), .021f, GOLD, 6);
                rod(a(.644), b(.644), .017f, WOOD, 5);
                if (i % 4 == 0 && abs(x) < 3.95f) {
                    rod(a(.51, -.08), a(1, -.08), .045f, WOOD, 6);
                    ball(a(.979), V(.021), BRONZE, 6);
                }
            }
            float h = abs((x + x1) * .5f) > 2.20f ? .48f : .156f;
            float aw = .915f * beam(x), bw = .915f * beam(x1);
            V l(x, h, 0), r(x1, h, 0);
            for (int j = 0; j < 4; j++) {
                float f = j * .25f, g = f + .245f;
                quad(l + Z * (s * f * aw), r + Z * (s * f * bw), r + Z * (s * g * bw), l + Z * (s * g * aw),
                     j % 2 ? WOOD : BRONZE);
            }
        }
        if (d)
            for (int j = 0; j < 18; j++) {
                float x = -3.63f + .36f * j;
                key(x, x + .36f, s);
            }
        // Painted eyes are tangent to the changing beam near the bow.
        auto spot = [&](float x, float h, float r) { return hull(3.37f + x, .802f + h, s, r); };
        int ne = d ? 24 : 10;
        auto rim = [&](int j, float w, float h, float r) {
            float f = TAU * j / ne;
            return spot(w * cos(f), h * sin(f) + .019f * cos(f), r);
        };
        for (int j = 0; j < ne; j++) {
            tri(spot(0, 0, .035), rim(j, .334, .128, .025), rim(j + 1, .334, .128, .025), GOLD);
            tri(spot(0, 0, .055), rim(j, .276, .101, .041), rim(j + 1, .276, .101, .041), WHITE);
            tri(spot(0, 0, .066), rim(j, .106, .080, .064), rim(j + 1, .106, .080, .064), NAVY);
            tri(spot(0, 0, .084), rim(j, .065, .054, .080), rim(j + 1, .065, .054, .080), INK);
        }
        ball(spot(.027, .025, .085), V(.021), GOLD, 7);
        box({2.205 * s, .318, 0}, {.087, .324, 1.67}, WOOD);
        for (float x : {.48f * s, 1.544f * s}) {
            box({x, .515, 0}, {.308, .09, 1.76}, WOOD);
            box({x, .545, 0}, {.315, .03, 1.77}, BRONZE);
            for (float k : {-1.f, 1.f})
                box({x, .327, .711 * k}, {.118, .33, .106}, WOOD);
        }
        // Short rising stern volutes.
        for (int j = 0; j < 5; j++) {
            V p(-3.84f + j * .098f, .781f, s * (.061f + .074f * j));
            V q(-4.09f + j * .083f, 1.13f - .019f * j, s * (.083f + .071f * j));
            V r(-3.92f + j * .094f, 1.52f - .081f * j, s * (.13f + .066f * j));
            cone(p, q, .103, .062, NAVY, 6);
            cone(q, r, .062, .016, j % 2 ? WHITE : GOLD, 6);
        }
    }
    swan(d);
}
// The oar pivots in a fixed lock. The hands follow the shaft, the shoulders
// counter the sweep and the two benches trail one another by a few frames.
struct Loom {
    V pin, axis;
    V grip(float f) const { return pin - axis * f; }
};
Loom oar(float x, float s, float phase, int d, float tuck) {
    V pin(x - .38f, .884f, s * (beam(x - .38f) - .022f));
    float dx = .483f * cos(phase), dy = (-.884f - .341f * sin(phase)) / 2.05f;
    V axis(dx, dy, s * sqrt(1 - dx * dx - dy * dy));
    // Ease the near blades aft and lift them clear of the quay.
    axis = normalize(glm::mix(axis, V(-1.f, .047f, .028f), tuck));
    V head = pin + axis * 1.31f, tip = pin + axis * 2.05f;
    rod(pin - Y * .138f, pin + Y * .057f, .046f, BRONZE, d ? 9 : 5);
    rod(pin - axis * .934f, head, .033f, WOOD, d ? 9 : 5);
    rod(pin - axis * .89f, pin - axis * .522f, .031f, LINEN, d ? 8 : 5);
    rod(pin - axis * .096f, pin + axis * .078f, .052f, GOLD, d ? 9 : 5);
    V across = normalize(cross(axis, X));
    V fold = normalize(cross(axis, across));
    float feather = .94f * max(0.f, -sin(phase)) * (1.f - tuck);
    across = across * cos(feather) + fold * sin(feather);
    fold = normalize(cross(axis, across));
    for (float k : {-1.f, 1.f}) {
        V mid1 = head + .03f * across * k, mid2 = head + .103f * across * k + .244f * axis,
          end = tip + .124f * across * k;
        for (float f : {-1.f, 1.f}) {
            V p = fold * (f * .036f);
            tri(head + p, mid1, mid2, BRONZE);
            tri(head + p, mid2, head + axis * .244f + p, BRONZE);
            quad(head + axis * .244f + p, mid2, end, tip + p * .35f, NAVY);
            quad(glm::mix(mid2, end, .66f) + p * .05f, glm::mix(mid2, end, .83f) + p * .05f,
                 tip + p * .69f - axis * .084f, tip + p * .79f - axis * .166f, WHITE);
        }
    }
    if (d && tuck < .21f) {
        for (int i = 0; i < 22; i++) {
            float f = phase / TAU + .18f * rnd(i + 7);
            f = f - floorf(f);
            if (f > .38f)
                continue;
            float life = f / .38f, sz = .019f * (1 - life);
            V p = tip + V(-.68f * life * rnd(i + 77), .49f * sin(PI * life) * rnd(i + 301),
                          s * .56f * life * rnd(i + 15));
            p.y = max(.0f, tip.y) + .28f * sin(PI * life) * rnd(i + 301);
            ball(p, {sz, sz * 1.52f, sz}, WHITE, 4);
        }
    }
    return {pin, axis};
}
void recolour(size_t start) {
    for (size_t i = start; i < press::faces.size(); i++) {
        int &a = press::faces[i].ink;
        if (a == RED)
            a = WHITE;
        else if (a == WINE)
            a = LINEN;
    }
}
// Used by the last lens, close enough for breath and eye movement.
// All earlier shots photograph the same position from much farther away.
inline bool portraitLens = false;
void rower(float phase) {
    Scope head;
    scaleBy({-1.048f, 1.05f, 1.08f});
    float breath = .5f + .5f * cos(phase - .78f);
    float lid = ramp((breath - .87f) / .14f);
    acting::Sculpt q(false, .06f, .06f, .12f + .33f * breath, .06f, .09f, .51f, -.25f, .08f + .71f * lid);
    q.vale = true;
    q.head();
    q.eye(-1);
    q.eye(1);
    q.lips();
    for (float s : {1.f, -1.f}) {
        ball({0, -.019, .089 * s}, {.022, .033, .012}, SKIN, 10);
        for (int k = 0; k < 22; k++) {
            float a = k / 22.f;
            V p = q.pt(s * (.014 + .046 * a), .011 + .01 * sin(2.8f * a), .002);
            ball(p, {.002, .005 - .001 * a, .003}, INK, 5);
        }
    }
    for (int k = 0; k < 48; k++) {
        float a = k * 2.39996f;
        ball({.009 + .083 * cos(a), .119 - .047 * rnd(k), .073 * sin(a)}, {.036, .038, .033},
             k % 6 == 0 ? WOOD : INK, 7);
    }
    for (int i = 0; i < 36; i++) {
        auto at = [](float a, float h) { return V(-.008 + .128 * cos(a), h - .011 * cos(a), .109 * sin(a)); };
        float a = i * TAU / 36.f, b = (i + 1) * TAU / 36.f;
        quad(at(a, .048), at(b, .048), at(b, .079), at(a, .079), NAVY);
        rod(at(a, .077), at(b, .077), .0036, LINEN, 5);
    }
    for (int i = 0; i < 5; i++) {
        float s = phase * .16f + rnd(i + 17);
        s -= floorf(s);
        if (s > .72f)
            continue;
        ball(q.pt(.053f + .006f * i, .034f - .13f * s, .001), {.001, .0027, .0014}, GLOW, 5);
    }
}
void seated(V seat, float turn, int d, float phase, const Loom *rig = nullptr, float side = 1,
            float tuck = 0) {
    bool crew = rig != nullptr;
    bool foreground = portraitLens && crew && seat.x > 0 && seat.z > 0 && d;
    Scope figure(seat, turn);
    V hip(0, .096f, 0);
    float lean = crew ? (.087f + .336f * cos(phase - .15f)) * (1.f - tuck) : .28f + .091f * sin(phase);
    auto torso = [&](V p) {
        return hip + V(p.x * cos(lean) - p.y * sin(lean), p.x * sin(lean) + p.y * cos(lean), p.z);
    };
    int n = d ? 8 : 5;
    for (float s : {-1.f, 1.f}) {
        V knee(-.37f, .129f, s * .137f), ankle(-.454f, -.288f, s * .122f);
        cone(hip + s * .09f * Z, knee, .101, .081, crew ? NAVY : WINE, n);
        cone(knee, ankle, .084, .061, BRONZE, n);
        ball(ankle - X * .053f, {.126, .065, .074}, WOOD, n);
        V hand = knee + V(-.005, .085, .022f * s);
        V axis(0);
        if (crew) {
            float release = s * side > 0 ? 0.f : ::ramp(tuck * 1.93f);
            V hold = rig->grip(s * side > 0 ? .570f - .154f * tuck : .823f) - seat;
            hand = glm::mix(hold, hand, release) + Y * (.094f * sin(PI * release));
            axis = rig->axis * (1 - release);
        }
        V shoulder = torso({.016, .438, s * .199});
        if (d)
            aster::arm(1, shoulder, hand, axis, s, !crew, 0, crew ? NAVY : STEEL);
        else {
            V elbow = brit::joint(shoulder, hand, .326f, V(.243f, -.72f, .27f * s));
            cone(shoulder, elbow, .09, .071, crew ? NAVY : STEEL, n);
            cone(elbow, hand, .081, .055, BRONZE, n);
            ball(hand, V(.071), SKIN, 5);
        }
    }
    Scope body(hip);
    rotate(lean, Z);
    if (crew) {
        cone(V(0), Y * .452f, .158, .214, NAVY, n);
        ball(Y * .414f, {.17, .13, .217}, NAVY, n);
        if (foreground) {
            // A rolled linen collar sits below the jaw in the last close-up.
            cone(Y * .48f, Y * .664f, .066, .061, SKIN, 18);
            cone(Y * .461f, Y * .531f, .114, .087, LINEN, 18);
            rod(Y * .523f, Y * .537f, .089f, GOLD, 18);
        } else
            cone(Y * .458f, Y * .658f, .11, .087, LINEN, n);
        rod(Y * .044f, Y * .108f, .176f, WOOD, n);
        rod(Y * .093f, Y * .113f, .183f, GOLD, n);
        for (float s : {-1.f, 1.f}) {
            V pin(-.144, .459, .115 * s);
            ball(pin, V(.041), GOLD, n);
            rod(pin, V(-.138, .112, -.07 * s), .023f, LINEN, n);
        }
    } else {
        aster::breast(d ? 1 : 0, phase, 0, STEEL);
        for (float s : {-1.f, 1.f})
            quad({.089, .531, .19 * s}, {.097, .522, 0}, {.339, -.171, 0}, {.26, -.144, .273 * s},
                 s > 0 ? WINE : RED);
    }
    Scope head({-.011f, crew ? .687f : .755f, 0}, .132f * sin(phase + .82f));
    rotate(crew ? -.56f * lean + .071f : .197f, Z);
    if (foreground) {
        rotate(.29f, Y);
        rower(phase);
        return;
    }
    size_t start = press::faces.size();
    if (d)
        aster::helm(d > 1 ? 1 : 0, false, phase);
    else {
        ball({0, -.024, 0}, {.149, .157, .138}, GOLD, 6);
        box({-.116, .01, 0}, {.105, .041, .182}, INK);
        cone({-.088, .192, 0}, {.252, .094, 0}, .082, .032, RED, 5);
    }
    if (crew)
        recolour(start);
}
void boat(V position, float yaw, float phase, int detail = 1, int passengers = 0, float shipped = 0) {
    Scope launch(position, yaw);
    carpentry(detail);
    for (float x : {-1.544f, 1.544f})
        for (float s : {-1.f, 1.f}) {
            float swing = phase + .057f * x + .024f * s;
            float tuck = s > 0 ? ::ramp(shipped) : 0.f;
            Loom rig = oar(x, s, swing, detail, tuck);
            seated({x, .56f, .49f * s}, 0, detail, swing, &rig, s, tuck);
        }
    for (int i = 0; i < std::clamp(passengers, 0, 6); i++) {
        float s = i % 2 ? -1.f : 1.f;
        V seat((i / 2) % 2 ? .48f : -.48f, .56f, i < 4 ? s * .51f : 0.f);
        if (i == 5)
            seat.x = .48f;
        seated(seat, PI - .49f * s, detail, phase * .4f + i);
    }
}
} // namespace ferry
