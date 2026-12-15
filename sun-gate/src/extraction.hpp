#pragma once
#include "channel.hpp"
namespace channel {
// Transfer a man between two surfaces moving relative to each other. The anchor
// remains in world coordinates under the camera, independent of his skeleton.
void survivor(V feet, float u, V contact, float reach, float crouch) {
    Scope frame(feet, PI);
    float a = .26f + .17f * reach + .28f * crouch;
    V hips(-.08f, .929 - .35 * crouch, 0);
    float stride = g(u, 1.88, 2.92);
    for (float s : {-1.f, 1.f}) {
        V ankle(.22 * s, .128f, .148 * s);
        float q = s > 0 ? stride : g(u, 2.43, 3.21);
        ankle.x -= .29f * sin(PI * q);
        ankle.y += .19f * sin(PI * q);
        V hip = hips + .096f * s * Z;
        aster::greave(2, hip, brit::joint(hip, ankle, .45f, V(-1, .02, .12 * s)), ankle, .24 * cos(q * PI),
                      s);
    }
    aster::drape(1, .24, t * 5, 0, 0, crouch, a, hips);
    brit::Pose pose{hips, a, -.1f, .04f};
    {
        Scope body(hips);
        rotate(a, Z);
        rotate(-.10f, Y);
        rotate(.04f, X);
        aster::breast(2, 4 * t, 0, STEEL);
        Scope head({-.022, .77, 0}, -.24f);
        rotate(-a * .84f, Z);
        aster::helm(2, false, t * 4);
    }
    V grip = chiefs::local(contact - feet, PI);
    V hand = glm::mix(pose.upper({-.31, .14, -.33}), grip, reach);
    aster::arm(2, pose.upper({.01, .48, -.23}), hand, V(0), -1, true, 0, STEEL);
    V free = pose.upper({-.48, .16 + .23 * sin(u * 2.91), .28});
    aster::arm(2, pose.upper({.01, .48, .23}), free, V(0), 1, true, 0, STEEL);
}
float hullDip(float s) {
    float w = max(0.f, s - 242.41f);
    return .093f * exp(-w * 2.8f) * sin(w * 12);
}
V vessel(float s) {
    float u = max(0.f, s - 242.f);
    return V(1.53f + .43f * g(s, 238, 242.74) + .103f * u * u, -hullDip(s),
             16.97 + .62 * g(s, 239, 244) + .93 * u);
}
float bearing(float s) {
    return -PI * .5f + .91f * g(s, 243, 252);
}
V transport(float s, V loc) {
    return vessel(s) + Y * bob(s) + turn(loc, bearing(s));
}
void launch(float s, int load, int lod) {
    row(vessel(s), bearing(s), s, load, lod, 0, 1 - g(s, 245, 248));
}
// The whole distance, rather than the camera, drives the mocap cycle.
// Extend only take-off and the aerial phase, recovering speed on contact.
constexpr float off = 241.09f, ground = 242.42f;
V jumpPos(float s) {
    V start(-.13f, 1.25f, 14.67f);
    V end = transport(ground, {-2.61, .48, 0});
    if (s < off)
        return start + X * (min(0.f, max(s - off, -1.72f)) * 3.11f);
    if (s > ground)
        return transport(s, {-2.61, .48, 0});
    float w = (s - off) / (ground - off);
    return glm::mix(start, end, w) + .644f * 4.f * w * (1 - w) * Y;
}
void leap(float s) {
    V p = jumpPos(s);
    chiefs::Direction q;
    q.battered = 1;
    q.tension = .79;
    if (s < off) {
        float w = g(s, 239.12, 239.39);
        float run = max(0.f, s - off + 1.72f) * 3.11f;
        q.bend = .11 * w;
        chiefs::draw(false, p, PI * w, run > 0 ? 3 : 0, mocap::phase(run, 2.4f) + .3f, .14 * (1 - w), .056f,
                     .37f, 0, 2, q);
        return;
    }
    if (s > ground) {
        float fold = g(s, ground, 242.69f) * (1 - .43f * g(s, 243.45, 245.26));
        q.eyes = .83f * g(s, 243.1, 243.76);
        q.lid = .89f * sin(PI * g(s, ground, 242.96f));
        q.bend = .12f * fold;
        chiefs::draw(false, p, PI - .62f * g(s, 243, 244.9), 8, 0, -.89f * g(s, 243.1, 244.81), -.21f * fold,
                     .72f * fold, fold, s < 247 ? 2 : 1, q);
        return;
    }
    float a = sat((s - off) / (ground - off));
    float v = sin(PI * a);
    V hips(.016, .915f - .115f * v, .019 * v);
    float pitch = .24f + .19f * v;
    Scope local(p, PI);
    for (float j : {-1.f, 1.f}) {
        V hip = hips + Z * (.095f * j);
        V start = j > 0 ? V(-.36, .33, .154) : V(.29, .131, -.15);
        V end = j > 0 ? V(-.18, .129, .14) : V(.17, .142, -.14);
        V ankle = glm::mix(start, end, g(a, .2, 1)) + V(-.284 * v * j, .21 * v - .082 * v * j, .06 * v * j);
        V knee = brit::joint(hip, ankle, .46f, V(-1, .07, .21 * j));
        aster::greave(2, hip, knee, ankle, (.33 - .48 * j) * v, j);
    }
    chiefs::cloak(false, 2, 1, 4.f * t, 0, hips, pitch);
    Scope body(hips);
    rotate(pitch, Z);
    rotate(.165f * v, Y);
    chiefs::cuirass(false, 2, 4 * t, -v);
    {
        Scope head({-.014, .78, 0});
        rotate(-.16f + .183f * a, Z);
        chiefs::portrait(false, .62f, .31f, 0, .12f, 2, q);
        chiefs::crown(false, 2, t * 4, 1.f);
    }
    for (float j : {-1.f, 1.f}) {
        V start = j > 0 ? V(.14, .11, .37) : V(-.52, .49, -.32);
        V end(-.32, .049, .334 * j);
        V hand = glm::mix(start, end, a) + V(-.13, .32, .218 * j) * v;
        chiefs::arm(false, 2, {0, .47, .234 * j}, hand, j, .67, .2);
    }
}
void pursuers(float s, int depth) {
    float u = max(0.f, s - 226.7f);
    for (int i = -8; i <= 8; i++)
        for (int j = 0; j < depth; j++) {
            int k = 229 + i + j * 31;
            float h = battle::height(k);
            float advance = min(21.57f + .88f * rnd(k + 7), u * (1.29f + .078f * rnd(k)));
            V p(-23.61 + advance - j * 1.39, 1.25, 15.1 + i * 1.17);
            if (!battle::visible(p))
                continue;
            int lod = length(eye - p) < 6 ? 1 : 0;
            Scope unit(p, -.12 + .18 * rnd(k), h);
            bool moving = advance < (21.55f + .88f * rnd(k + 7));
            if (j > 0 && !lod && i % 6 != 1)
                column::distant(k, moving ? mocap::phase(advance, 1.34f) : .12);
            else
                brit::man(lod, k,
                          j == 2 && i % 6 == 1 ? 4
                          : moving             ? 0
                                               : 1,
                          mocap::phase(advance / h, 1.34f) + .56 * rnd(k),
                          g(s, 243.5f + .06f * i, 244.81f + .17f * i));
        }
}
void carry(float s) {
    float u = s - 225.f;
    V p = vessel(s), feet = transport(s, {2.64, .48, 0});
    float a = g(u, 1.39, 3.36);
    float close = g(u, -.18, 1.16);
    V patient(-.456f + 1.56f * a, 1.25f - .69f * a + .23f * sin(a * PI), 18.99f - .38f * a);
    V grip = glm::mix(V(.554, 2.01, 19.31), V(1.194, 1.73, 19.12), a) + Y * (.168f * sin(a * PI));
    bool tight = u < 1.62;
    if (tight) {
        camera(grip + V(.38 - .56 * close, .19 + .14 * u, -1.96 + .71 * close), grip, 48 + 15 * close, 4, 2.1,
               5);
        aperture = .95;
        focus = length(eye - grip);
        roll(.11 - .08 * close);
    } else if (u < 3.97) {
        camera(grip + V(.959 - 1.34 * a, .48 + .38 * a, 3.47 - .25 * a), grip + V(-.23 + .24 * a, .08, 0),
               41 + 5 * a, 7, 4.47, 14);
        roll(-.075 + .115 * a);
        aperture = .63;
    } else if (u < 7.72) {
        float k = g(u, 4, 7.72);
        camera({9.31 - 1.43 * k, 7.42 + 9.66 * k, 24.71 + 8.26 * k}, {-1.12, 1.14, 17.18}, 29, 47, 29, 61);
        roll(.164f - .32f * k);
    } else if (u < 10.29) {
        float k = g(u, 7.72, 10.29);
        V target(-4.41 + 4.11 * k, 2.41, 16.82);
        camera(target + V(1.97, 1.29 - k, 3.84 - 1.08 * k), target, 37, 11, 6, 15);
        roll(.062f * cos(u * 6.47));
        aperture = .45;
    } else {
        float k = g(u, 10.29, 12);
        camera(feet + V(-1.52f, 1.33 + .24 * k, 1.72 - .66 * k), feet + V(0, 1.69, 0), 61, 5, 3.8, 9);
        roll(-.052);
        aperture = .78;
    }
    quiet::key({-.51, .67, .52});
    dusk = .38;
    banks(true, 0, u >= 4 && u < 7.72);
    launch(s, u < 3.98 ? 2 : u < 7.72 ? 3 : 4, 1);
    if (u < 3.98) {
        float touch = close * (1 - g(u, 3.32, 3.87));
        chiefs::Direction d;
        d.target = grip + V(.037, 0, .012);
        d.side = -1;
        d.reach = touch;
        d.grip = touch;
        d.tension = .53;
        d.bend = .19f + .135f * sin(a * PI);
        chiefs::draw(true, feet, .03, 2, 0, -.31, .23, .55, 1 - a, 2, d);
        survivor(patient, u, grip - X * .052f, touch, .86f * g(u, 2.69, 3.89));
    } else {
        float call = g(u, 10.42, 11) * (1 - g(u, 11.6, 11.97));
        chiefs::man(true, feet, -.35f, 10, 0, -.21 - .49 * call, .07, call, call, 2);
        bool high = u < 7.72;
        if (high)
            for (int j : {-1, 1, 2}) {
                float go = g(u, 4.76 + j * .42, 8.66 + j * .43);
                row(p + V(4.29 * go, 0, 10.55 * j + .68 * go), -PI * .5 + go * .29, s, 4, 0, j * .71, 1 - go);
            }
        // Late files withdraw along the edge. Each man's gait covers his own path.
        for (int j = 0; j < 3; j++)
            for (int i = 0; i < 9; i++) {
                int k = 1752 + i + 28 * j;
                float st = 4.2f + .26f * i + .71f * j;
                if (!j && i >= 4 && i <= 6)
                    st = 5.98f + .45f * (i - 4);
                float travel = max(0.f, u - st) * 2.24f;
                if (travel > 7.52f)
                    continue;
                float h = battle::height(k);
                V base(-7.32f + travel, 1.25f, 10.8f + 1.38f * i + .27f * sin(i * 3) + 3.1 * j);
                if (!high && (abs(base.z - 16.88f) > 3.51f || j > 0))
                    continue;
                if (!battle::visible(base))
                    continue;
                Scope withdraw(base, PI - .15f * sin(i), h);
                aster::guardian(high ? 0 : 1, k, 3, mocap::phase(travel / h, 2.09f) + .45f * rnd(k * 7), 0);
            }
        if (u < 10.29) {
            chiefs::man(false, {-5.49, 1.25, 14.67}, 0, 2, 0, .13, .15, .26, .42, 1);
            pursuers(s, high ? 4 : 2);
            for (int i = 0; i < 8; i++) {
                battle::shards({-1.17 + .43 * i, 1.37, 14.1 + .58 * i}, (u - 7.88f - .183f * i) * 1.8f, .58);
                battle::puff({-1.71, 1.24, 17.2 - .73 * i}, (u - 8.26f - .16f * i), .86, 9);
            }
            battle::quake(t - u + 8.34, .53);
        }
    }
    battle::dust(.36);
    battle::embers(.31);
}
void last(float s) {
    V p = jumpPos(s), boat = vessel(s), cap = transport(s, {2.64, .48, 0});
    if (s < 239.44) {
        float a = g(s, 237, 239.44);
        camera(p + V(-2.47 + .41 * a, 1.43 + .37 * a, 2.28 - .77 * a), p + V(0, 1.67, 0), 59 + 5 * a, 7, 4,
               13);
        roll(.064f - .141f * a);
        aperture = .77;
    } else if (s < 241.16) {
        float a = g(s, 239.44, 241.16);
        camera(p + V(2.71 - .81 * a, .31 - .14 * a, -3.86 + .78 * a), p + V(.1, .84 + .26 * a, 0), 31, 10,
               5.4, 19);
        roll(.061 * sin(14 * s));
        aperture = .24;
    } else if (s < 242.47) {
        float a = g(s, 241.16, 242.47);
        camera(p + V(-.61f + .973f * a, .71f - a * .41f, -3.67f), p + Y * 1.08f, 28 + 4 * a, 10, 5.8, 16,
               {.376, .18, .21});
        roll(.099f - .133f * a);
    } else if (s < 245) {
        float a = g(s, 242.47, 245);
        camera(p + V(1.68 - .57 * a, .33 + .34 * a, -2.69),
               p + V(0, 1.39 - .38 * g(s, 242.47, 242.74) + .19 * a, 0), 43 + 12 * a, 8, 4.3, 12);
        roll(.094 * cos(3 * a));
        aperture = .61;
    } else if (s < 248.51) {
        float a = g(s, 245, 248.51);
        camera(boat + V(6.27, 1.56 + 1.17 * a, -5.13), boat + V(-.49, 1, 0), 30 + 4 * a, 16, 11, 35);
        roll(-.041f * sin(6 * s));
    } else {
        float a = g(s, 248.51, 252);
        camera(boat + V(6.19 - 2.84 * a, 8.96 + 8.1 * a, 7.63 + 3.14 * a), boat + V(-2.86, 1, 0), 24, 40, 23,
               65);
        roll(-.116f + .148f * a);
    }
    if (s < 239.44)
        quiet::key({-.67, .41, .62});
    else if (s < 242.47)
        quiet::key({.38, .46, -.89});
    else
        quiet::key({.68, .46, -.59});
    dusk = .43f;
    banks(true, 0, s > 248.5);
    if (s > 239.44) {
        launch(s, 4, 1);
        chiefs::man(true, cap, -.64f - .66f * g(s, 240, 244), 0, 0, -.23f, .13, .43f, 0, s < 245 ? 1 : 0);
    }
    leap(s);
    if (s < 242.47 || s > 245)
        pursuers(s, s > 248 ? 4 : 2);
    if (s > 245) {
        for (int j = 0; j < 9; j++) {
            float when = 245.12f + .34f * j;
            foam(boat + V(.42 * sin(j * 7), 0, 3.71 * cos(j * 4.74)), s - when, .94);
            if (j < 5)
                battle::puff({.42, 2.49, 16 + 1.27 * j}, (s - 245.01f - .1f * j) * .46f, 1.71f, 18);
        }
        row(boat + V(-1.18, 0, -10.61), bearing(s) - .09, s, 5, 0, .68);
        row(boat + V(-.31, 0, 10.66), bearing(s) + .04, s, 5, 0, 1.47);
    }
    battle::dust(.28f);
    battle::quake(t - s + ground, .88f);
}
void procession(float s) {
    float u = s - 270, a = g(u, 0, 10);
    V p(11 + .75 * u, 0, 22), cap = p + V(2.64, .48 + bob(s), 0);
    if (u < 3.48) {
        float k = g(u, 0, 3.42);
        float lean = .087f + .336f * cos(s * 4.2f + .057f * 1.544f + .024f - .15f);
        V face = p + V(1.544 - .68 * sin(lean), 1.365 + bob(s) - .35f * lean * lean, .49);
        camera(p + V(.62 - .61 * k, 1.511 + .21 * k + bob(s), 1.63 + 1.49 * k), face + V(.48 * k, .12 * k, 0),
               63 - 25 * k, 9, 6, 32, {.64, .124, .161});
        focus = length(eye - face) - .077f;
        aperture = .96f - .63f * k;
    } else {
        float z = g(u, 3.48, 10);
        camera({7.81 - 18 * z, 7.24 + 19 * z, 43.4 + 13.2 * z},
               {24 + 8 * z, 2.81 + 8.26 * z, 16.44 - 9.51 * z}, 27 - 2 * z, 60, 44, 128, {.48, .103, .192});
        roll(.059 * (1 - z));
    }
    dusk = .39f - .3f * a;
    quiet::key({-.79, .47, .58});
    banks(true, u >= 3.48, u >= 3.48);
    ferry::portraitLens = u < 3.48f;
    row(p, 0, s, 4, 2);
    ferry::portraitLens = false;

    {
        Scope local(p + Y * bob(s));
        rotate(.027f * sin(s * 2.6f), X);
        rotate(.014f * cos(s * 2), Z);
        wreath::ceremony(18, wreath::course(18));
    }
    if (u >= 3.48) {
        for (int i = -1; i <= 3; i++)
            for (int j = 0; j < 2; j++) {
                if (i == 0 && j == 0)
                    continue;
                V vessel = p + V(-9.32 * j - .53 * abs(i), 0, i * 7.18);
                if (vessel.x < 4)
                    continue;
                row(vessel, 0, s, 5, 0, .74f * i + 1.8f * j);
            }
        port::flock({28, 9.f + u, -7}, 15, .28f * u, 18);
    }
}
} // namespace channel
