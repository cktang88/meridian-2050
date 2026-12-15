#pragma once
#include "britain.hpp"

// The Sun Gate · the morning exchange
namespace extras {
using brit::between;
using brit::joint;
using brit::loft;
using brit::seam;
using brit::unitVec;
constexpr V X(1, 0, 0), Y(0, 1, 0), Z(0, 0, 1);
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
void robe(Resident actor, float gait, float walk, bool full, float sway) {
    bool longCoat = actor.role == PORTER;
    int n = full ? 38 : 19;
    float length = actor.dress ? .854f : longCoat ? .51f : .281f;
    auto at = [&](int j, float v) {
        float a = TAU * j / n, s = sin(a), c = cos(a), v2 = v * v;
        float pleat = (.007f + .019f * v) * sin(13 * a + .64f * v * sway);
        float bend = actor.role == MOTHER ? ease(8.16, 9.36) * (1 - ease(9.62, 10.48)) : 0;
        float radius = .145f + .114f * v - .022f * v2 + pleat;
        float sweep = gait * s * .222f * v2 + .025f * sway * v;
        sweep += bend * (.131f * sin(PI * v) + .024f);
        return V(c * (radius + .064f * v2) + sweep - .051f * v2,
                 .119f - (length + .115f) * v + .095f * bend * v + .016f * v * sin(a * 5 + sway) +
                     .032f * v2 * walk,
                 s * (radius + .047f + .025f * v2));
    };
    for (int j = 0; j < n; j++)
        for (int k = 0; k < 5; k++) {
            constexpr float row[] = {0, .26, .61, .885, .939, 1};
            int ink = k == 3 ? actor.trim : actor.coat;
            quad(at(j, row[k]), at(j + 1, row[k]), at(j + 1, row[k + 1]), at(j, row[k + 1]), ink);
            if (full && k == 4)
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
void arm(Resident actor, float sign, V shoulder, V hand, bool full) {
    bool longSleeve = actor.role == PORTER;
    V elbow = joint(shoulder, hand, .325f, V(-.43, -1, .43 * sign));
    V cuff = between(shoulder, elbow, .78f), wrist = between(elbow, hand, .79f);
    int n = full ? 9 : 6;
    int color = longSleeve ? actor.coat : SKIN;
    ball(shoulder, V(.104, .106, .092), actor.coat, n);
    cone(shoulder, cuff, .093, .099, actor.coat, n);
    cone(cuff, elbow, .064, .061, color, n);
    cone(cuff, between(shoulder, elbow, .696f), .104, .101, actor.trim, n);
    ball(elbow, V(.062), color, n);
    cone(elbow, wrist, .065, longSleeve ? .057 : .036, color, n);
    cone(wrist, hand, .035, .046, SKIN, n);
    ball(hand, {.057, .044, .043}, SKIN, n);
    if (full) {
        cone(wrist, between(elbow, hand, .729f), longSleeve ? .059 : .041, longSleeve ? .061 : .047,
             longSleeve ? WHITE : GOLD, n);
        for (int i = -1; i <= 2; ++i)
            rod(hand + V(.031, 0, i * .013), hand + V(.076, .019, i * .014), .009, SKIN, 4);
        rod(hand + Y * .035f, hand + V(.034, .057, -sign * .028), .014, SKIN, 5);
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
            bool full = false, float reprise = -1, bool holding = false) {
    Scope resident(pos, yaw, height);
    bool mom = actor.role == MOTHER, young = actor.role == CHILD;
    float variation = sin(t * 2.78f + actor.key * 1.73f);
    float wave = sin(t * 4.33f + actor.key);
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
    float bounce = -.042f * stride * stride + .008f * wave;
    V hip(0, .949f + bounce - (mom ? .106f * reach : 0), .016f * stride);
    for (float s : {-1.f, 1.f}) {
        float lift = walk * max(0.f, cos(phase) * s);
        V foot(s * (stride * .335f + .114f * (1 - walk)), .083f + .137f * lift, s * .114f);
        V thigh = hip + Z * (s * .09f);
        V knee = joint(thigh, foot, .453f, {1, 0, .12f * s});
        int kneeInk = actor.role == PORTER ? INK : actor.dress ? actor.coat : SKIN;
        if (!actor.dress) {
            cone(thigh, knee, .096, .072, actor.role == PORTER ? LINEN : kneeInk, 7);
            ball(knee, V(.074), kneeInk, 7);
            cone(knee, foot, .068, .054, kneeInk, 7);
        }
        ball(foot + V(.049, -.038, 0), {.133, .048, .059}, actor.role == PORTER ? INK : WOOD, 7);
        if (full && !actor.dress) {
            rod(between(foot, knee, .135f), between(foot, knee, .181f), .062, BRONZE, 7);
            rod(between(foot, knee, .255f), between(foot, knee, .298f), .065, BRONZE, 7);
        }
    }
    {
        Scope cloth(hip);
        robe(actor, stride, walk, full, variation);
    }
    {
        Scope upper(hip);
        rotate(-lean, Z);
        top(actor, wave, full);
        Scope head(V(.027, .718, 0));
        float nod = mom ? -.41f + .126f * reach : young ? .428f - .645f * learn + .14f * turn : .055f * wave;
        float glance = .107f * variation + (mom ? turn * .76f : young ? -.23f * after : .17f * wave);
        if (reprise >= 0) {
            glance = .047f * variation;
            nod = .186f + .134f * reprise + .023f * wave;
        }
        face(actor, full, glance, nod + .42f * lean);
    }
    for (float s : {-1.f, 1.f}) {
        V shoulder = hip + brit::turn({.01, .449, s * .198}, -lean);
        V hand = hip + V(.094 - .24 * s * stride, -.122 + .037 * wave, s * .249);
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
            if (s > 0)
                hand = between({.302, 1.275, .057}, {.56, 1.573, .158}, reprise);
            else
                hand = between({.304, 1.269, -.062}, {.404, 1.369, -.098}, reprise);
        }
        bool showFruit =
            reprise >= 0 ? (holding && s > 0) : ((mom && s < 0 && t < 9.5f) || (young && s > 0 && t >= 9.5f));
        if (showFruit) {
            Scope fruitFrame(hand + Y * (.081f / height), -yaw, 1 / height);
            fruit(V(0));
        }
        arm(actor, s, shoulder, hand, full);
    }
}
// Return to the child after the bell. Neutral yaw faces the sea (-X).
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
