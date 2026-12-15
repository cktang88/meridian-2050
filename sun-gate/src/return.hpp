#pragma once
#include "quiet.hpp"
#include "tally.hpp"

// The same family, three ages. Play the scene from the child's height
// until the brass is fitted. Then follow the father's gaze upwards.
namespace home {
using namespace press;
using quiet::beat;
using quiet::lid;
constexpr V X(1, 0, 0), Y(0, 1, 0), Z(0, 0, 1);
constexpr float radius = .047f;
struct Stage {
    float u, walk, kneel, show, receive, fit, look, embrace;
    V child, anne, vale, fatherEyes, motherEyes, glove;
    Stage(float at) : u(at) {
        walk = beat(u, -.75, 2.19);
        kneel = beat(u, 1.77, 3.55);
        show = beat(u, 3.99, 5.26);
        receive = beat(u, 5.86, 7.94);
        fit = beat(u, 8.24, 9.5);
        look = beat(u, 10.78, 11.93);
        embrace = beat(u, 13.12, 14.88);
        float retreat = beat(u, 7.35, 10.35), back = beat(u, 14.07, 15.69);
        child = {18.27 + .70 * retreat - .36 * back, .013, .10 + .42 * retreat - .43 * back};
        anne = {19.11 - .716 * receive - .167 * embrace, .012, -.02 + .056 * receive - .139 * embrace};
        vale = {15.24 + 2.065 * walk + .039 * embrace, .012, .035 + .032 * embrace};
    }
};
void father(Stage &s) {
    float u = s.u, k = s.kneel, w = 1 - beat(u, 1.4, 2.1), hug = s.embrace, show = s.show;
    Scope place(s.vale);
    float ph = mocap::phase(s.walk * 2.065f, 1.34f);
    auto g = mocap::sample(ph - PI * .5f, false, 1.34f);
    V hip = glm::mix(V(.0, .947f - .442f * k + .009f * sin(4 * u), .012f * k), g.hips, w);
    float lean = .058f + .143f * sin(PI * k) + .072f * k - .16f * s.look + .279f * hug;
    brit::Pose p{hip, -lean, -.116f - .031f * w + g.yaw * w, .025f * sin(3 * u) + g.roll * w};
    for (float side : {-1.f, 1.f}) {
        auto leg = g.leg(side);
        float pitch = (side > 0 ? -.86f * k : 0.f) * (1 - w) + leg.pitch * w;
        V foot = glm::mix(
            V(side > 0 ? -.13f - .373f * k : .145f + .285f * k, brit::footFloor(pitch), side * .133f),
            leg.ankle - Y * .045f, w);
        foot.y = max(foot.y, brit::footFloor(pitch));
        V h = glm::mix(hip + Z * (.096f * side), leg.hip, w);
        V knee = glm::mix(brit::joint(h, foot, .45f, {1, 0, .083 * side}), leg.knee, w);
        if (side > 0)
            knee = glm::mix(knee, V(-.062, .102, .132), beat(k, .66f, .984f));
        brit::leg(3, h, foot, pitch, side, true, knee);
        V shoulder = p.upper({.006, .447, .202f * side});
        V free = hip + V(.13 + .16 * side * g.swing * w, -.111, .301 * side);
        V hand = glm::mix(free, side > 0 ? V(.305, .831, .261) : V(.372, .59, -.149), k);
        if (side > 0) {
            hand = glm::mix(hand, V(.458, .972 + .026 * sin(2 * u), .224), show);
            hand = glm::mix(hand, V(.314, .779, .206), beat(u, 10.17f, 11.18f));
            hand = glm::mix(hand, V(.878, .911, .13), beat(u, 13.69, 15.04));
            s.glove = at(hand);
        } else
            hand = glm::mix(hand, V(.723, 1.017, -.277), hug);
        brit::sleeve(3, shoulder, hand, side, true, V(0));
        if (side > 0 && u < 10.6f) {
            // The rim rests on the edge of his gloved index finger.
            Scope token(hand + V(.015, .06, .016), -.104f, radius);
            rotate(-.25f + .06f * sin(u * 2), X);
            tally::half(false);
        }
    }
    Scope upper(hip);
    rotate(p.angle, Z);
    rotate(p.yaw, Y);
    rotate(p.roll, X);
    brit::tunic(3, true, sin(ph), w * sin(ph));
    Scope neck({.029, .73, 0}, -.115f + .1f * show + .224f * hug);
    s.fatherEyes = at(V(.066, 0, 0));
    float dip = -.23f + .213f * k - .286f * beat(u, 3.7f, 4.67f) + .094f * show;
    dip += .618f * s.look - .807f * hug + .012f * sin(u * 2.6f);
    float breath = .047f + .268f * beat(u, 10.7, 11.84) * (1 - beat(u, 12, 13.36)) + .07f * sin(k * PI);
    brit::head(3, 3, true, dip + lean, breath, .12f * beat(u, 10.59f, 11.23f));
}
// Anne steps between them. Her hand takes the brass before the camera
// cuts to the reverse angle, where the two stamped faces can be read.
void daughter(Stage &s) {
    float u = s.u, h = s.embrace, move = s.receive;
    float dip = sin(move * PI) * .065f;
    float bend = .084f + .14f * move + .091f * s.fit + .159f * h;
    float sway = .024f * sin(u * 2.7f);
    float inhale = beat(u, 11.65, 13.47), sob = beat(u, 12.29f, 14.21f);
    extras::motherEmotion = {.21f * (1 - move),
                             .07f + .57f * move * (1 - inhale),
                             .118f * inhale,
                             .62f * sob,
                             .27f * inhale,
                             .054f + .27f * sin(u * 1.2f),
                             -.45f + .59f * inhale - .46f * h,
                             max(lid(u, 5.94f) + lid(u, 12.96f), beat(u, 13.91f, 14.56f))};
    Scope body(s.anne);
    scaleBy({-.951, .951, .951});
    extras::Resident mother{19, WHITE, RED, true, extras::MOTHER};
    V hip(.086 * h, .949 - .116 * h - .026 * s.fit - .025f * sin(move * PI) + .009 * sin(3.9 * u), 0),
        knees[2], feet[2];
    for (float sign : {1.f, -1.f}) {
        float f = sign > 0 ? move : 1 - move;
        V foot(.106 * sign - .201 * sin(TAU * move) * sign, .084 + .08f * sin(f * TAU) * sin(PI * f),
               sign * .118f);
        V knee = brit::joint(hip + Z * (.09f * sign), foot, .451f, {1, 0, .18 * sign});
        V calf = glm::mix(knee, foot, .77f);
        knees[sign > 0] = knee - hip;
        feet[sign > 0] = foot - hip;
        cone(knee, calf, .068, .061, WHITE, 9);
        cone(calf, foot, .066, .053, SKIN, 8);
        brit::shoe(2, foot, 0, true);
    }
    {
        Scope pelvis(hip);
        extras::robe(mother, sin(TAU * move) * .72f, dip * 8, true, sway, bend * 1.3f, knees, feet);
    }
    brit::Pose p{hip, -bend, sway, .033f * h};
    {
        Scope spine(hip);
        rotate(p.angle, Z);
        rotate(p.yaw, Y);
        rotate(p.roll, X);
        extras::top(mother, sin(4 * u), true);
        Scope neck({.027, .718, 0});
        s.motherEyes = at(V(.08, 0, 0));
        extras::face(mother, true, -.089f - .16f * move + .289f * h,
                     -.17f - .14f * move + .25f * inhale - .26f * h + .015f * sin(2 * u));
    }
    for (float side : {-1.f, 1.f}) {
        V shoulder = p.upper({.012, .449, side * .198});
        V nearHand(.589, 1.069, .194), farHand(.232, .965, -.27);
        V hand =
            glm::mix(V(.189, .91 + .038 * sin(u * 2.76f), .24 * side), side > 0 ? nearHand : farHand, move);
        hand = glm::mix(hand, side > 0 ? V(.609, 1.146, .217) : V(.364, 1.251, -.166), s.fit);
        hand =
            glm::mix(hand, side > 0 ? V(.478, .949, .117) : V(.323, 1.021, -.189), beat(u, 10.15f, 11.34f));
        hand = glm::mix(hand, side > 0 ? V(1.003, 1.099, .33) : V(.983, 1.162, -.209), h);
        extras::arm(mother, side, shoulder, hand, true, false, h);
        if (side < 0) {
            Scope ticket(hand + V(.029, .048, .023), -.15f);
            rotate(-.35f - h, Z);
            box(V(0), {.141, .099, .004}, LINEN);
            for (int i = 0; i < 5; i++)
                box({.001, .034 - i * .012, .0022}, {.088f + .018f * sin(3.f * i), .0016, .0006}, WOOD);
            box({.027, .012, .0024}, {.002, .076, .0006}, BRONZE);
            ball({-.054, -.02, .002}, {.013, .013, .003}, WINE, 10);
        }
    }
}
void girl(Stage &s) {
    float u = s.u, show = beat(u, 3.53, 5.18), pass = beat(u, 7.16, 7.87);
    float step = beat(u, 7.35, 10.35), h = s.embrace, back = beat(u, 14.12, 15.78);
    extras::childEmotion = {.45f * (1 - s.kneel),
                            .25f * s.kneel * (1 - h),
                            .067f,
                            0,
                            .36f * h,
                            .18f * sin(3.9f * u),
                            -.48f * show + .68f * pass,
                            lid(u, 2.59f) + lid(u, 4.84f) + lid(u, 7.18f)};
    if (u < 7.79f)
        extras::heldProp = quiet::brass;
    float yaw = .81f - .792f * beat(u, 0, 1.79) - .57f * step + .36f * h;
    extras::kid(s.child, yaw, -step * 4.5f + 2.46f * back,
                max(0.f, .77f * sin(step * PI) + .56f * sin(back * PI)),
                max(0.f, .55f * show * (1 - pass) + .58f * sin(back * PI)), u < 7.79f,
                .07f + .19f * show - .165f * pass, .247f * (1 - beat(u, 0, .52f)) + .91f * back);
    extras::heldProp = nullptr;
}
// A reverse close-up. In this view Anne's bare hand is on the left,
// her father's linen glove on the right. The little step in the broken
// edge catches first and the lower corners settle a fraction later.
void fingertip(V a, V b, V c, V d, int ink, float scale) {
    float r = .011f * scale;
    cone(a, b, r * 1.21f, r, ink, 14);
    ball(b, V(r), ink, 14);
    cone(b, c, r, .88f * r, ink, 14);
    ball(c, V(r * .894f), ink, 14);
    cone(c, d, .88f * r, .789f * r, ink, 14);
    ball(d, V(.79f * r), ink, 14);
}
void hand(bool anne) {
    int ink = anne ? SKIN : LINEN;
    Scope side;
    scaleBy({anne ? -1.f : 1.f, 1, 1});
    V palm(.126, -.050, -.024), wrist(.182, -.074, -.012);
    cone(palm, wrist, .042, .036, ink, 16);
    ball(palm, {.054, .045, .029}, ink, 23);
    ball({.107, -.049, -.008}, {.031, .034, .021}, ink, 18);
    for (int i = 0; i < 4; i++) {
        float y = .013f - .022f * i, x = .024f + .010f * i;
        fingertip(V(.112, y - .026, -.034), V(.074, y - .005, -.025), V(x + .022, y + .005, -.015),
                  V(x, y + .004, -.01), ink, 1);
        if (!anne)
            rod({.106, y - .027, -.005}, {.132, y - .035, .003}, .0009f, STONE, 5);
    }
    V edge(.042, -.021, .014);
    fingertip({.111, -.05, .012}, {.09, -.033, .022}, {.061, -.024, .024}, edge, ink, 1.53f);
    if (anne) {
        Scope nail(edge + V(.006, .001, .011));
        rotate(.33f, Y);
        ball(V(0), {.011, .008, .0018}, STONE, 15);
        for (float f : {.016f, .019f})
            rod({f, -.006, -.001}, {f, .006, .001}, .00044f, BRONZE, 4);
    }
    V fore(.29, -.125, -.008), along = normalize(fore - wrist);
    cone(wrist, fore, .036, .046, anne ? SKIN : RED, 16);
    if (anne) {
        for (float f : {0.f, .011f, .016f})
            rod(wrist + f * along, wrist + (f + .005f) * along, .038, GOLD, 18);
    } else {
        rod(wrist, wrist + .022f * along, .049, WHITE, 18);
        rod(wrist + .022f * along, wrist + .07f * along, .059, BRONZE, 18);
        rod(wrist + .026f * along, wrist + .033f * along, .061, GOLD, 18);
    }
}
void check(float u) {
    float join = beat(u, 8.09f, 9.5f), reach = beat(u, 7.72, 8.76);
    float hold = beat(u, 9.5, 10.62), shift = 1 - join;
    V center(.011f * (1 - reach), -.009f * hold, 0);
    V p = center + V(.007f - .023f * shift, .003f, .0);
    camera(p + V(.08f - .14f * join, .088f - .075f * join, .81f - .19f * join), p, 83, .38, .91, 3,
           {-1, -1, -1});
    aperture = 1;
    quiet::key({-.42, .68, .86});
    roll(.052f * shift);
    box({0, 0, -.67}, {1.32, 1, .09}, NAVY);
    for (int j = -5; j <= 5; j++) {
        rod({.22f * j, -1, -.62}, {.22f * j + .02f, 1, -.62}, .006, GOLD, 8);
        ball({.22f * j, .081, -.62}, V(.015), BRONZE);
    }
    for (bool anne : {false, true}) {
        float dx = anne ? -.117f * shift : .031f * (1 - reach);
        float dy = anne ? -.021f * shift + .0035f * sin(6 * u) * shift : .012f * shift;
        Scope side(center + V(dx, dy, 0), anne ? -.16f * shift : .08f * shift);
        rotate((anne ? -.39f : .053f) * shift + .017f * sin(4 * u) * hold, Z);
        {
            Scope stamp(V(0), 0, radius);
            tally::half(anne);
        }
        hand(anne);
    }
}
void meeting(float u) {
    struct Continuity {
        float saved = t;
        ~Continuity() { t = saved; }
    } timer;
    t = 225.f + u;
    if (u >= 7.79f && u < 10.63f) {
        check(u);
        return;
    }
    Stage s(u);
    father(s);
    daughter(s);
    girl(s);
    float a;
    if (u < 3.26f) {
        a = beat(u, 0, 3.37);
        V p(17.51f + .31f * a, 1.018f - .047f * a, .06f);
        camera(p + V(-1.31f + .98f * a, .13f - .21f * a, 5.1f - 1.23f * a), p, 40, 4.8, 5, 8);
        aperture = .54;
        quiet::key({-.81, .38, .49});
    } else if (u < 4.46f) {
        a = beat(u, 3.26, 4.46);
        V p = s.fatherEyes + V(.079, -.002, 0);
        quiet::portrait(p, {1.27f - .24f * a, .076, 1.89f - .25f * a}, 87, 1.6, {.58, .194, .73});
    } else if (u < 6.27f) {
        a = beat(u, 4.46, 6.27);
        V p = glm::mix(quiet::checkPosition, s.glove + V(.02, .061, .012), a * .5f);
        camera(p + V(-.07f + .18f * a, .16f - .17f * a, 1.13f + .74f * a), p, 77, 1.65, 2.17, 5);
        aperture = 1;
        quiet::key({.75, .48, .56});
        glare = .61f;
    } else if (u < 7.79f) {
        a = beat(u, 6.27, 7.79);
        V p = glm::mix(s.motherEyes + V(-.12, -.084, 0), V(18.068, 1.184, .143), a);
        camera(p + V(-1.36f + .55f * a, .22, 1.96f + .34f * a), p, 62 - 12 * a, 3.7, 2.59, 8);
        aperture = .92;
        quiet::key({-.68, .53, .86});
    } else if (u < 12.34f) {
        a = beat(u, 10.63, 12.34);
        V p = s.fatherEyes + V(.083, .022f * a - .016f, 0);
        quiet::portrait(p, {1.16f - .34f * a, .056f - .156f * a, 1.74f + .12f * a}, 87, 1.25,
                        {.56, .18, .78});
    } else if (u < 13.89f) {
        a = beat(u, 12.34, 13.89);
        V p = s.motherEyes + V(-.058, .014, 0);
        quiet::portrait(p, {-1.26f + .28f * a, -.71f + .31f * a, 1.456f + .24f * a}, 91, 1.46,
                        {-.69, .41, .71});
    } else {
        a = beat(u, 13.89, 16);
        V p = V(17.85f + .083f * a, 1.196f - .117f * a, .02);
        camera(p + V(-.63f - .38f * a, .108f - .103f * a, 2.63f + 2.55f * a), p, 54 - 7 * a, 6, 5.4, 8,
               {.52, .21, .21});
        aperture = .91f - .43f * a;
        quiet::key({-.71, .31, .72});
    }
    port::floor(true);
    if (u < 3.26f || u >= 13.89f) {
        civ::city(-1);
        civ::doors(1);
    } else {
        // Open the camera side for the return light from the unshadowed paving.
        civ::portal::leaf(-1.f, 1.f);
        for (float j : {0.f, 1.f, 2.f, 3.f})
            civ::column({14 - j * 3.f, 0, -9}, 12, .54f, 16, 1);
    }
    extras::motherEmotion = extras::childEmotion = {};
}
} // namespace home
