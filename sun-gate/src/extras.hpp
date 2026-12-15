#pragma once
#include "britain.hpp"
#if __has_include("acting.hpp")
#include "acting.hpp"
#endif

// The Sun Gate · the morning exchange
namespace extras {
using brit::between;
using brit::joint;
using brit::loft;
using brit::seam;
using brit::unitVec;
constexpr V X(1, 0, 0), Y(0, 1, 0), Z(0, 0, 1);
struct Emotion {
    float delight = 0, fear = 0, calling = 0, crying = 0, relief = 0, gazeX = 0, gazeY = 0, blink = 0;
};
inline Emotion childEmotion, motherEmotion;
// Optional replacement prop centred 81 mm above the hand.
inline void (*heldProp)() = nullptr;
enum Role { BROWSE, STROLL, SELL, MOTHER, CHILD, PORTER, HELPER };
struct Resident {
    int key, coat, trim;
    bool dress;
    Role role;
};
float ease(float a, float b) {
    float u = std::clamp((t - a) / (b - a), 0.f, 1.f);
    return u * u * (3 - 2 * u);
}
void circlet(V origin, V radii, int ink, float width, int n = 14) {
    V prev = origin + X * radii.x;
    for (int j = 1; j <= n; ++j) {
        float a = TAU * j / n;
        V curr = origin + V(cos(a) * radii.x, 0, sin(a) * radii.z);
        rod(prev, curr, width, ink, 4);
        prev = curr;
    }
}
void face(Resident actor, bool full, float glance, float nod) {
    bool child = actor.role == CHILD || actor.role == HELPER;
    int hair = actor.key % 3 ? INK : WOOD;
    if (actor.key == 2 || actor.key == 8)
        hair = GREY;
    Scope tilt(V(0), glance, child ? 1.29f : 1.f);
    rotate(nod, Z);
#if __has_include("acting.hpp")
    if (actor.role == CHILD || actor.role == MOTHER) {
        auto const &e = child ? childEmotion : motherEmotion;
        acting::face(child, e.delight, e.fear, e.calling, e.crying, e.relief, e.gazeX, e.gazeY, e.blink);
        return;
    }
#endif
    float base = actor.dress ? .057f : .067f;
    int n = child ? 18 : full ? 13 : 8;
    loft(n, {{-.125, .047, .029, .03, SKIN},
             {-.116, .041, .055, .053, SKIN},
             {-.085, .022, .074, base, SKIN},
             {-.059, .011, .086, .079, SKIN},
             {-.029, .002, .093, .088, SKIN},
             {.004, -.009, .096, .080, SKIN},
             {.016, -.007, .105, .085, SKIN},
             {.089, -.011, .083, .074, SKIN}});
    for (float f : {-1.f, 1.f}) {
        V tip(child ? .112 : .116, -.043, 0), wing(.097, -.049, f * .016);
        tri({.088, .016, .009 * f}, wing, tip, SKIN);
        tri(wing, {.098, -.053, 0}, tip, BRONZE);
        V upper(.094, -.004, .019 * f), lower(.074, -.001, .054 * f);
        seam(upper, lower, Y * .0032f, INK);
        seam({.096, .007, .016 * f}, {.068, .016, .061 * f}, Y * .0034f, hair);
        V corner(.088, child ? -.068 : -.072, .03 * f);
        seam({.099, -.077, 0}, corner, Y * .0024f, WINE);
        if (full) {
            tri(upper, lower, V(.087, -.011, .035 * f), WHITE);
            ball({.091, -.006, .032 * f}, V(.005), INK, 5);
            tri({.087, -.01, .035 * f}, {.078, -.013, .061 * f}, lower, BRONZE);
            tri({.099, -.077, 0}, corner, {.103, -.082, 0}, actor.dress ? RED : BRONZE);
            if (child) {
                V lip(.107, -.079, 0), end(.092, -.074, .033 * f);
                tri(lip, end, V(.102, -.087, 0), WINE);
                tri(lip, end, V(.105, -.071, 0), RED);
                seam(lip, end, Y * .0018f, INK);
                tri({.099, .012, 0}, {.107, -.017, .007 * f}, tip, SKIN);
                tri({.101, -.036, .012 * f}, tip, {.105, -.055, .012 * f}, SKIN);
                V top(.091, .002, .037 * f), inside(.098, -.006, .022 * f), outside(.078, -.003, .053 * f);
                quad(inside, top, outside, {.089, -.011, .039 * f}, WHITE);
                seam(inside, top, Y * .0019f, INK);
                seam(top, outside, Y * .0019f, INK);
                ball({.094, -.004, .034 * f}, V(.0048, .006, .005), INK, 7);
            }
            tri({.097, -.047, .017 * f}, {.107, -.047, .015 * f}, {.099, -.061, 0}, BRONZE);
            ball({-.005, -.032, .082 * f}, {.015, .029, .011}, SKIN, 7);
            if (actor.dress)
                ball({-.003, -.067, .083 * f}, {.007, .012, .007}, GOLD, 6);
        }
    }
    ball({-.031, .046, 0}, {.112, .1, .097}, hair, n);
    ball({-.081, -.011, 0}, {.061, .106, .088}, hair, n);
    int curls = full ? 12 : 8;
    for (int i = 0; i < curls; i++) {
        float a = TAU * i / curls;
        V p(.107 * cos(a) - .021, .038 + .019 * cos(a) + .008 * sin(a * 3), .086 * sin(a));
        ball(p, {.029, .032, .026}, hair, full ? 7 : 4);
    }
    if (actor.role == CHILD) {
        // A tied ribbon and dark curls carry her silhouette across three cuts.
        ball({-.154, .039, 0}, {.047, .054, .058}, hair, 9);
        ball({-.131, .056, 0}, {.028, .048, .064}, WINE, 9);
        circlet({-.015, .062, 0}, {.124, 0, .114}, GOLD, .005);
        for (float f : {-1.f, 1.f}) {
            V start(-.138, .058, .047 * f);
            V mid(-.174, -.013, .051 * f);
            V end(-.195 + .019 * sin(5 * t + f), -.081, .069 * f);
            seam(start, mid, X * .011f, RED);
            seam(mid, end, X * .009f, RED);
            ball(start, V(.011), GOLD, 6);
        }
    }
    if (actor.dress) {
        if (full) {
            for (float f : {-1.f, 1.f})
                for (int j = 0; j < 6; j++) {
                    float h = j * .2f;
                    V p(-.016f + .014f * sin(h * 5), .013f - .075f * h, f * .096f);
                    ball(p, V(.015, .014, .012), hair, 6);
                }
        }
        ball({-.134, .051, 0}, {.069, .073, .078}, hair, n);
        if (full)
            circlet({-.008, .075, 0}, {.12, 0, .099}, GOLD, .006);
        for (float f : {-1.f, 1.f}) {
            for (int j = 0; j < 5; ++j) {
                float r = j * .2f;
                ball({-.11 + .15 * r, .010 - .032 * sin(PI * r), f * (.084 - .029 * r * r)},
                     {.028, .025, .027}, hair, full ? 6 : 4);
            }
        }
        if (actor.role != MOTHER) {
            loft(n, {{.001, -.066, .088, .113, actor.trim},
                     {.089, -.045, .122, .128, actor.trim},
                     {.145, -.021, .087, .098, actor.trim},
                     {.166, -.022, 0, 0, actor.trim}});
            cone({-.119, .035, 0}, {-.169, -.191, .044}, .068, .104, actor.trim, 9);
        }
    } else if (actor.role == PORTER) {
        // Tall civilian hat with a rolled band.
        rod({0, .027, 0}, {0, .044, 0}, .204, INK, 18);
        cone({-.012, .04, 0}, {-.012, .204, 0}, .108, .126, INK, 16);
        rod({-.012, .061, 0}, {-.012, .093, 0}, .117, actor.trim, 16);
    } else if (!child) {
        if (actor.key % 2 == 0) {
            loft(n, {{-.169, .042, .018, .025, hair},
                     {-.127, .036, .071, .069, hair},
                     {-.087, .024, .081, .079, hair},
                     {-.081, .025, .076, .082, hair}});
            for (float f : {-1.f, 1.f})
                tri({.01, .012, .081 * f}, {.05, -.106, .091 * f}, {-.011, -.091, .082 * f}, hair);
        }
        if (actor.key % 3 != 1) {
            cone({-.013, .027, 0}, {-.012, .109, 0}, .115, .129, actor.trim, n);
            ball({-.045, .121, 0}, {.117, .044, .121}, actor.coat, n);
        }
    }
}
// Pleats open out from the belt. The hem is attached to the walking legs.
void robe(Resident actor, float gait, float walk, bool full, float sway, float bend, const V *knees,
          const V *ankles) {
    bool longCoat = actor.role == PORTER;
    int n = full ? 52 : 19;
    float length = actor.dress ? .854f : longCoat ? .51f : actor.role == CHILD ? .331f : .281f;
    auto at = [&](int j, float v) {
        float a = TAU * j / n, s = sin(a), c = cos(a), v2 = v * v;
        float pleat = (.007f + .019f * v) * sin(13 * a + .64f * v * sway);
        float radius = .145f + .114f * v - .022f * v2 + pleat;
        float y = .119f - (length + .115f) * v + .125f * bend * v + .016f * v * sin(a * 5 + sway) +
                  .038f * v2 * walk;
        float x = c * (radius + .064f * v2) + .016f * sway * v - .044f * v2;
        // The knee and ankle on each side move the nearby folds of the skirt.
        // Blend broad weights across the front to keep the cloth continuous.
        for (int i = 0; i < 2; ++i) {
            V knee = knees[i], foot = ankles[i];
            float sideWeight = .5f + .5f * std::clamp((i ? 1.f : -1.f) * s * 2.1f, -1.f, 1.f);
            float u = brit::unit((knee.y - y) / max(.1f, knee.y - foot.y));
            float active = brit::unit((.08f - y) / max(.13f, .08f - knee.y));
            float leg = between(knee, foot, u).x;
            float reach = (max(.01f, leg - .084f) * max(0.f, c) + min(-.01f, leg + .083f) * max(0.f, -c));
            x += active * (.37f + .26f * sideWeight) * reach;
            if (actor.dress)
                y += sideWeight * v2 * max(0.f, foot.y + .824f) * .25f;
        }
        x += s * gait * .062f * v2;
        return V(x, y, s * (radius + .047f + .025f * v2 + .025f * walk * v2));
    };
    constexpr float row[] = {0, .17, .32, .47, .625, .75, .86, .919, .975, 1};
    for (int j = 0; j < n; ++j)
        for (int k = 0; k < 9; ++k) {
            int ink = k == 7 ? actor.trim : actor.coat;
            quad(at(j, row[k]), at(j + 1, row[k]), at(j + 1, row[k + 1]), at(j, row[k + 1]), ink);
            if (full && k == 8)
                seam(at(j, 1), at(j + 1, 1), Y * .004f, GOLD);
        }
}
void top(Resident actor, float sway, bool full) {
    int n = full ? 14 : 9;
    int cloth = actor.coat, wrap = actor.trim;
    loft(n, {{-.017, 0, .158, .182, cloth},
             {.16, -.003, .114, .161, cloth},
             {.35, .005, .142, .20, cloth},
             {.46, 0, .125, .203, cloth},
             {.504, .004, .091, .157, cloth},
             {.55, .007, .069, .072, SKIN},
             {.677, .022, .058, .051, SKIN}});
    loft(n, {{.062, 0, .157, .202, wrap},
             {.089, 0, .158, .197, GOLD},
             {.102, 0, .152, .194, wrap},
             {.147, 0, .146, .172, wrap}});
    if (actor.role == PORTER) {
        loft(12, {{.49, .001, .116, .158, WHITE},
                  {.549, .001, .104, .107, WHITE},
                  {.587, .013, .086, .083, WHITE}});
        for (float s : {-1.f, 1.f}) {
            V a(.112, .49, .068 * s), b(.121, .47, .156 * s), c(.158, .204, 0);
            tri(a, b, c, INK);
            seam(b, c, Z * .003f, GOLD);
            for (int i = 0; i < 5; ++i)
                ball({.145, .191 + i * .057, .053 * s}, V(.009), GOLD, 6);
        }
        return;
    }
    // A gathered shawl connects the far hip and near shoulder.
    V path[] = {{-.08, .079, -.162}, {-.141, .224, -.071}, {-.147, .343, .031}, {-.112, .478, .139},
                {0, .549, .171},     {.11, .452, .147},    {.158, .363, .032},  {.157, .272, -.068},
                {.121, .123, -.162}, {.067, .057, -.199}};
    for (int j = 0; j < 9; ++j) {
        V prevA, prevB;
        for (int k = -3; k <= 3; ++k) {
            float u = k / 3.f;
            auto point = [&](int i) {
                float r = i < 4 ? -1 : 1;
                return path[i] + V(.013 * r * sin(u * 6), i == 4 ? 0 : -.057 * u, .069 * u);
            };
            V p = point(j), q = point(j + 1);
            if (k != -3)
                quad(p, q, prevB, prevA, wrap);
            if (abs(k) == 3)
                seam(p, q, Z * .004f, actor.dress ? GOLD : LINEN);
            prevA = p;
            prevB = q;
        }
    }
    if (actor.dress) {
        V a(-.122, .444, .145), b(-.185, .191, .117);
        V c(-.229 + .031 * sway, -.117, .187), d(-.31 + .056 * sway, -.439, .13 + .08 * sway);
        seam(a, b, Z * .081f, wrap);
        seam(b, c, Z * .121f, wrap);
        seam(c, d, Z * .092f, wrap);
        ball({.096, .46, .174}, V(.029), GOLD, 8);
        if (actor.role == MOTHER) {
            // Gold selvedge catches the light as the shawl falls behind her shoulder.
            V prevA, prevB;
            for (int i = 0; i <= 12; ++i) {
                float u = i / 12.f;
                V tip(-.29 - .062 * sin(t * 3.6f + 6 * u), -.254 - .013 * sin(u * 7),
                      -.178 - .045 * cos(u * 3 + t * 3));
                V edge(-.049, .525, -.188);
                V pt = between(edge, tip, u) - V(.047f * sin(PI * u), .011f * sin(u * 8), .04f * sin(u * 6));
                V w(.103 - .036 * u, .016, -.027);
                if (i) {
                    quad(prevA, prevB, pt + w, pt - w, wrap);
                    rod(prevA, pt - w, .0035f, GOLD, 4);
                    rod(prevB, pt + w, .0035f, GOLD, 4);
                }
                prevA = pt - w;
                prevB = pt + w;
            }
            ball({.005, .504, -.249}, V(.032), GOLD, 8);
        }
    }
    if (full) {
        V prev;
        for (int i = 0; i <= 15; ++i) {
            float a = PI * i / 15;
            V p(.127 * sin(a), .536 - .115 * sin(a), .109 * cos(a));
            if (i)
                rod(prev, p, .004, GOLD, 4);
            prev = p;
        }
        ball({.139, .418, 0}, {.012, .024, .022}, GOLD, 7);
    }
}
void arm(Resident actor, float sign, V shoulder, V hand, bool full, bool cradle = false, float hug = 0) {
    bool longSleeve = actor.role == PORTER;
    V elbow = joint(shoulder, hand, .325f, V(-.43, -1, (.43 + 1.12 * hug) * sign));
    V cuff = between(shoulder, elbow, .78f), wrist = between(elbow, hand, .79f);
    int n = full ? 9 : 6;
    int color = longSleeve ? actor.coat : SKIN;
    ball(shoulder, V(.104, .106, .092), actor.coat, n);
    cone(shoulder, cuff, .093, .099, actor.coat, n);
    cone(cuff, elbow, .064, .061, color, n);
    cone(cuff, between(shoulder, elbow, .696f), .104, .101, actor.trim, n);
    ball(elbow, V(.062), color, n);
    cone(elbow, wrist, .065, longSleeve ? .057 : .036, color, n);
    bool lead = actor.role == CHILD || actor.role == MOTHER;
    brit::handForm(lead   ? 3
                   : full ? 2
                          : 1,
                   hand, wrist, sign, SKIN, V(0), cradle ? .46f : .295f + .16f * hug, cradle);
    if (full) {
        cone(wrist, between(elbow, hand, .729f), longSleeve ? .059 : .041, longSleeve ? .061 : .047,
             longSleeve ? WHITE : GOLD, n);
        if (lead) {
            V d = unitVec(hand - elbow);
            cone(wrist, wrist + .006f * d, .042, .042, GOLD, 12);
            cone(wrist + .012f * d, wrist + .016f * d, .041, .041, GOLD, 12);
            ball(wrist + Z * (.039f * sign), V(.009), RED, 9);
        }
    }
}
void fruit(V center) {
    Scope fruitFrame(center);
    ball(V(0), V(.075, .072, .074), RED, 19);
    for (int j = 0; j < 6; ++j) {
        float a = j * PI / 3;
        V edge = V(.021 * cos(a), 0, .021 * sin(a));
        V q = V(.009 * sin(a), 0, -.009 * cos(a));
        tri(edge + .087f * Y + q, edge + .087f * Y - q, edge * 1.23f + .103f * Y, WINE);
    }
    cone({0, .062, 0}, {.005, .092, 0}, .009, .023, WINE, 6);
    tri({.002, .073, .008}, {-.049, .104, .016}, {-.05, .084, -.01}, NAVY);
}
void person(Resident actor, V pos, float yaw, float height, float phase = 0, float walk = 0,
            bool full = false, float reprise = -1, bool holding = false, float look = 0, float cuddle = 0) {
    Scope resident(pos, yaw, height);
    bool mom = actor.role == MOTHER, young = actor.role == CHILD;
    float variation = sin(t * 2.78f + actor.key * 1.73f);
    float wave = sin(t * 4.33f + actor.key);
    float hurry = brit::unit(walk - 1.f);
    walk = brit::unit(walk);
    float stride = sin(phase) * walk;
    float reach = ease(8.16, 9.36) * (1 - ease(9.62, 10.48));
    float childReach = ease(8.55, 9.39);
    float after = ease(9.58, 10.27);
    float learn = ease(9.78, 10.44);
    float turn = ease(10.48, 11.38);
    float lean = mom                  ? .375f * reach
                 : young              ? .107f * walk
                 : actor.role == SELL ? .107f + .106f * variation
                                      : .034f * walk + .015f * variation;
    if (reprise >= 0) {
        reach = 0;
        lean = .047f + .24f * hurry + .052f * walk + .017f * variation + (mom ? .376f : .106f) * cuddle;
    }
    float bounce = -.042f * stride * stride + .008f * wave;
    V hip(0, .949f + bounce - (mom ? .106f * reach : 0), .016f * stride);
    if (reprise >= 0)
        hip += V((mom ? .078f : .136f) * cuddle, (mom ? -.138f : -.022f) * cuddle, 0);
    auto g = mocap::sample(phase - PI * .5f, false, mom ? 1.41f : 1.34f);
    // Preserve continuity as the gait changes from a walk to a run.
    if (hurry > 0) {
        auto jog = mocap::sample(phase - PI * .5f, true, 2.40f);
        g.hips = between(g.hips, jog.hips, hurry);
        g.lean += hurry * (jog.lean - g.lean);
        g.yaw += hurry * (jog.yaw - g.yaw);
        g.roll += hurry * (jog.roll - g.roll);
        g.swing += hurry * (jog.swing - g.swing);
        for (int i = 0; i < 2; ++i) {
            auto &a = g.feet[i];
            const auto &b = jog.feet[i];
            a.ankle = between(a.ankle, b.ankle, hurry);
            a.knee = between(a.knee, b.knee, hurry);
            a.hip = between(a.hip, b.hip, hurry);
            a.pitch += hurry * (b.pitch - a.pitch);
        }
    }
    float move = walk * (1.f - cuddle);
    hip = between(hip, g.hips, move);
    lean = lean + (g.lean + .051f * hurry - lean) * move;
    float sway = g.yaw * move;
    float roll = g.roll * move;
    V knees[2], ankles[2];
    for (float s : {-1.f, 1.f}) {
        auto p = g.leg(s);
        V foot = between(V(.108f * s, .083f, .114f * s), p.ankle - Y * .045f, move);
        float pitch = p.pitch * move;
        foot.y = max(brit::footFloor(pitch), foot.y);
        V thigh = between(hip + Z * (s * .09f), p.hip, move);
        V knee = between(joint(thigh, foot, .454f, {1, 0, .11 * s}), p.knee, .72f * move);
        knees[s > 0] = knee - hip;
        ankles[s > 0] = foot - hip;
        int kneeInk = actor.role == PORTER ? INK : actor.dress ? actor.coat : SKIN;
        if (!actor.dress) {
            cone(thigh, knee, .096, .073, actor.role == PORTER ? LINEN : kneeInk, 9);
            ball(knee, V(.074), kneeInk, 8);
        }
        V calf = between(knee, foot, .32f);
        if (!actor.dress)
            cone(knee, calf, .065, .072, kneeInk, 8);
        else
            calf = between(knee, foot, .715f);
        // A raised leg remains inside the folds above the hem.
        if (actor.dress && foot.y > .164f)
            calf = between(knee, foot, .46f);
        cone(calf, foot, .072, .045, actor.dress ? SKIN : kneeInk, 9);
        brit::shoe(full ? 2 : 1, foot, pitch, actor.role != PORTER);
        if (full && actor.role != PORTER) {
            rod(between(foot, knee, .141f), between(foot, knee, .178f), .059, BRONZE, 7);
            rod(between(foot, knee, .262f), between(foot, knee, .303f), .061, BRONZE, 7);
        }
    }
    {
        Scope cloth(hip);
        robe(actor, stride, walk + hurry, full, variation, mom ? (reprise >= 0 ? cuddle : reach) : 0, knees,
             ankles);
    }
    {
        Scope upper(hip);
        rotate(-lean, Z);
        rotate(sway, Y);
        rotate(roll, X);
        top(actor, wave, full);
        Scope head(V(.027, .718, 0));
        float nod = mom ? -.41f + .126f * reach : young ? .428f - .645f * learn + .14f * turn : .055f * wave;
        float glance = .107f * variation + (mom ? turn * .76f : young ? -.23f * after : .17f * wave);
        if (reprise >= 0) {
            glance = .047f * variation - look;
            nod = young ? .186f + .134f * reprise - .22f * hurry - .13f * cuddle
                        : -.17f + .13f * hurry - .30f * cuddle;
            nod += .023f * wave;
            if (young && t > 183.63f && t < 185.76f)
                nod -= .69f * ramp((t - 183.74f) / .49f) * (1 - ramp((t - 185.15f) / .54f));
        }
        face(actor, full, glance, nod + .42f * lean);
    }
    for (float s : {-1.f, 1.f}) {
        V shoulder = brit::Pose{hip, -lean, sway, roll}.upper({.01, .449, s * .198});
        V hand = hip + V(.094 + g.swing * .24f * move * s, -.122 + .037 * wave, s * .249);
        if (actor.role == SELL || actor.role == BROWSE || actor.role == HELPER) {
            float flow = .5f + .5f * sin(t * 2.f + actor.key * 3.5f + s);
            hand = hip + V(.29 + .146 * flow, .086 + .33 * flow * flow, .26 * s + .089 * variation);
            if (actor.role == HELPER && s > 0)
                hand += Y * .21f;
            if (s > 0 && actor.role == SELL) {
                ball(hand + Y * .084f, V(.074), actor.key % 2 ? RED : GOLD, 8);
                rod(hand + Y * .118f, hand + Y * .179f, .008, WOOD, 4);
            }
        }
        if (actor.role == PORTER && s < 0) {
            hand = hip + V(.278, .211, -.152);
            V book = hand + V(-.077, .092, .046);
            Scope parcel(book);
            rotate(-.14 + .045 * variation, Z);
            box(V(0), {.187, .255, .055}, WOOD);
            box({.009, 0, 0}, {.181, .243, .047}, LINEN);
            box({.013, 0, 0}, {.039, .265, .061}, GOLD);
        }
        if (mom && s < 0) {
            hand = between(V(.264, 1.294, -.147), V(.539, 1.023, -.138), reach);
            hand = between(hand, hip + V(.102, -.063, -.243), after);
        }
        if (young && s > 0) {
            hand = between(hand, V(.614, 1.386, .1998), childReach);
            hand = between(hand, V(.302, 1.275 + .031f * wave, .057), after);
        }
        if (young && s < 0) {
            hand = between(hand, V(.515, 1.207, -.136), childReach);
            hand = between(hand, V(.308, 1.271 + .031f * wave, -.062), after);
        }
        if (reprise >= 0) {
            V free = hip + V(.124 + (.274 + .124 * hurry) * s * g.swing * move,
                             -.092 + .041 * wave + .314 * hurry + .142 * s * g.swing * hurry,
                             s * (.263 + .147 * hurry));
            if (mom) {
                V raised = s > 0 ? V(.568, 1.184, .11) : V(.478, 1.292, -.24);
                hand = between(free, raised, reprise);
                hand = between(hand, V(.537, 1.05, s * .164), cuddle);
            } else {
                V raised = s > 0 ? V(.56, 1.573, .158) : V(.404, 1.369, -.098);
                V resting = s > 0 ? V(.302, 1.275, .057) : V(.304, 1.269, -.062);
                hand = between(holding ? resting : free, raised, reprise);
                hand = between(hand, V(.687, 1.176, s * .243), cuddle);
            }
            hand.z += s * .096f * sin(PI * cuddle);
        }
        bool showFruit =
            reprise >= 0 ? (holding && s > 0) : ((mom && s < 0 && t < 9.5f) || (young && s > 0 && t >= 9.5f));
        if (showFruit) {
            Scope fruitFrame(hand + Y * (.081f / height), -yaw, 1 / height);
            if (heldProp)
                heldProp();
            else
                fruit(V(0));
        }
        bool cupped = showFruit || (young && s < 0 && (holding || (reprise < 0 && t >= 9.3f))) ||
                      (reprise >= 0 && reprise > .65f && cuddle < .15f);
        arm(actor, s, shoulder, hand, full, cupped, cuddle);
    }
}
// Return to the child after the bell. Neutral yaw faces the sea (-X).
void kid(V feet, float yaw, float phase, float gait, float reach, bool holding, float look, float cuddle) {
    Scope callback(feet, yaw);
    scaleBy({-1, 1, 1});
    person({17, GOLD, WINE, false, CHILD}, V(0), 0, .702, phase, gait, true, reach, holding, look, cuddle);
}
void mother(V feet, float yaw, float phase, float gait, float reach, float look, float cuddle) {
    Scope callback(feet, yaw);
    scaleBy({-1, 1, 1});
    person({19, WHITE, RED, true, MOTHER}, V(0), 0, .951, phase, gait, true, reach, false, look, cuddle);
}
void child(V feet, float yaw, float reach, bool holding) {
    Scope callback(feet, yaw);
    scaleBy({-1, 1, 1});
    person({17, GOLD, WINE, false, CHILD}, V(0), 0, .702, 0, 0, true, reach, holding);
}
void market() {
    float h = t - 7;
    // Domestic life in the port before the bell.
    for (int i = 0; i < 4; ++i) {
        int robes[] = {WINE, NAVY, WHITE, GREY}, border[] = {LINEN, GOLD, WINE, RED};
        float center = -9 + 4.2f * i;
        person({2 + i, robes[i], border[i], i == 2, SELL}, {center + (i == 1 ? -.156f : .21f), 0, -5.254f},
               -PI * .5f + .153f * sin(t + i), .99f - .025f * i);
    }
    person({10, LINEN, NAVY, true, BROWSE}, {-8.46, 0, -3.41}, 1.16, .965, 0, 0, true);
    person({9, NAVY, RED, false, BROWSE}, {-7.87, 0, -3.12}, 1.89, .978);
    person({7, WHITE, GOLD, false, BROWSE}, {-1.91, 0, -3.28}, .94, 1.02, 0, 0, true);
    person({11, WINE, LINEN, true, BROWSE}, {-.57, 0, -3.25}, 1.85, .926);
    person({14, RED, GOLD, false, HELPER}, {-1.24, 0, -3.39}, 1.49, .69);
    person({16, LINEN, NAVY, false, BROWSE}, {2.87, 0, -3.11}, 1.4, .958);
    // An educated clerk cuts diagonally past the track, revealing the family.
    person({13, NAVY, GOLD, false, PORTER}, {-6.54f - 1.57f * h, 0, -1.55f + .138f * h}, PI + .07f, 1.034,
           7.121f * h, 1, true);
    float arrival = ease(6.58, 8.76), exit = ease(10.42, 12.46);
    float off = ease(10.37, 11.58);
    float motherTurns = ease(10.38, 11.94);
    person({19, WHITE, RED, true, MOTHER}, {-4.659, 0, -3.223}, -PI + 1.138f * motherTurns, .951, 0, 0, true);
    float chVel = 1 - ease(8.27, 8.81) + ease(10.38, 11.08);
    V child(-7.727f + 2.125f * arrival + 2.29f * exit, 0, -2.478f - .754f * arrival + .865f * off);
    float chYaw = .325f * (1 - ease(8, 8.87)) - 1.22f * ease(10.34, 10.95) + 1.16f * ease(10.95, 11.73);
    person({17, GOLD, WINE, false, CHILD}, child, chYaw, .702, arrival * 16.40f + exit * 16.5f + off * 6.41f,
           chVel, true);
    // Distant animated pedestrians break up the gaps between the shops.
    for (int i = 0; i < 5; ++i) {
        float q = i % 2 ? 1 : -1;
        person({28 + i, i % 2 ? RED : LINEN, i % 3 ? NAVY : GOLD, i % 3 == 0, STROLL},
               {-9.f + 1.77f * i + q * h, 0, -8.4f - .39f * i}, q > 0 ? 0 : PI, .97, 4.84f * h + i, 1);
    }
}
} // namespace extras
