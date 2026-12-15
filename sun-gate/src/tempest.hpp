#pragma once
#include "harbour.hpp"

// A tide line, the man on the quarterdeck, then the extent of the invasion.
namespace tempest {
using namespace press;
using aster::X;
using aster::Y;
using aster::Z;

void officer(float u) {
    // A man on a pitching deck bends his knees against the motion.
    float rise = ramp((u - .21f) * 2.73f);
    float rock = sin(3.2f * t + 1.3f);
    V hip(.04f * rock, .87f + .057f * rise, 0);
    brit::Pose p{hip, -.22f + .16f * rise, -.12f + .25f * rise, -.048f * rock};
    for (float s : {-1.f, 1.f}) {
        V ankle(.192f * s, .099f - .026f * s, .165f * s);
        V h = hip + .095f * s * Z;
        V knee = brit::joint(h, ankle, .452f, V(1, 0, .11f * s));
        brit::leg(2, h, ankle, -.128f, s, true, knee);
        V hand = s > 0 ? V(.34f, .895f, .412f) : p.upper({.05f, -.14f, -.29f});
        brit::sleeve(3, p.upper({.006, .447, .202f * s}), hand, s, true, s > 0 ? X : V(0));
    }
    Scope body(hip);
    rotate(p.angle, Z);
    rotate(p.yaw, Y);
    rotate(p.roll, X);
    brit::tunic(3, true, sin(6 * t), rock);
    Scope head({.029f, .73f, 0}, -.41f + .30f * ramp((u - .09f) * 2.17f));
    brit::head(3, 3, true, -.135f + .256f * rise, .048f);
}

V station(-19.85f, 8.54f + sea::sheer(-19.85f), 3.39f);
void deck(float u, bool portrait) {
    Scope place(station);
    if (portrait)
        officer(u);
    else
        sea::watch(0, 0, 0, 0);
    // Turned banister and brass trim above the quarter rail.
    for (int i = -4; i < 10; i++) {
        V a(.59f * i, -.079f * i, .412f);
        cone(a, a + .91f * Y, .049f, .039f, WOOD, 8);
        cone(a + .72f * Y, a + .758f * Y, .069f, .069f, GOLD, 10);
        cone(a + .046f * Y, a + .27f * Y, .092f, .042f, WOOD, 8);
        if (i < 9) {
            rod(a + .908f * Y, a + V(.59f, .829f, 0), .038f, BRONZE, 10);
            rod(a + .877f * Y, a + V(.59f, .798f, 0), .027f, GOLD, 9);
        }
    }
}

void lion() {
    // A lion at the head of the ship. The gilt mane curls into
    // the scrolls below the bowsprit and catches the light as the bow lifts.
    Scope head({26.48f, 10.31f, 0});
    rotate(.22f, Z);
    ball({.48, .12, 0}, {.64, .52, .47}, GOLD, 12);
    ball({.95, .001, 0}, {.29, .23, .32}, GOLD, 10);
    ball({1.183, .113, 0}, {.09, .103, .151}, BRONZE, 8);
    ball({.91, -.16, 0}, {.285, .062, .24}, INK, 8);
    ball({.87, -.254, 0}, {.293, .108, .26}, GOLD, 8);
    for (int i = 0; i < 17; i++) {
        float a = TAU * i / 17;
        V comb(0, cos(a), sin(a));
        V root = .34f * comb + .19f * X, tip = .78f * comb - .108f * X;
        cone(root, tip, .208f, .134f, GOLD, 7);
        cone(tip, .83f * comb - .57f * X, .134f, .018f, BRONZE, 7);
    }
    for (float s : {-1.f, 1.f}) {
        ball({.418f, .504f, s * .36f}, {.18f, .136f, .08f}, GOLD, 7);
        ball({.856f, .18f, s * .308f}, {.079f, .059f, .048f}, INK, 8);
        rod({.92f, .21f, s * .277f}, {.688f, .302f, s * .385f}, .046f, GOLD, 7);
        V paw(.592f, -.824f, s * .323f);
        cone({-.688f, -.36f, s * .42f}, paw, .221f, .115f, GOLD, 8);
        ball(paw, {.195f, .155f, .152f}, GOLD, 8);
        for (int i = -1; i <= 1; i++) {
            V knuckle = paw + .128f * X + .083f * i * Z;
            ball(knuckle, {.093f, .09f, .062f}, GOLD, 6);
            cone(knuckle, knuckle + V(.095f, -.11f, 0), .043, .004, WHITE, 5);
        }
    }
}

void spray(V p, int count) {
    for (int i = 0; i < count; i++) {
        float age = std::fmod(t * (.66f + .48f * rnd(i + 69)) + rnd(i) * 9, 1.f);
        float lift = 4.f * age * (1 - age), s = i % 2 ? 1.f : -1.f;
        float x = 21.78f - rnd(i + 29) * 3.67f - age * 7.5f;
        float z = 2.34f + rnd(i + 411) * 2.71f + age * 4.25f;
        float pulse = .67f + .28f * sin(3.8f * t - 1.2f * age);
        V h = p + V(x, .25f + lift * pulse * (.52f + 2.43f * rnd(i + 17)), s * z);
        if (i < 24) {
            clouds.push_back({h, .66f + 2.26f * age, .89f - .82f * age, pulp});
        } else {
            float r = (.012f + .072f * rnd(i + 19)) * (1 - age);
            V a = r * V(-1.5f, 4 - 8 * age, s * .96f);
            tri(h, h + a, h + V(.7f * r, .44f * r, r), i % 3 ? WHITE : GLOW);
        }
    }
}

void waterline(V base, bool rolled) {
    // The projected mesh uses an unrolled camera. Overscan it for the
    // quarterdeck pan so the low corner still has water under it.
    V saved = right;
    float f = focal;
    if (rolled) {
        right = normalize(cross(dir, Y));
        focal *= .64f;
    }
    ocean::water(true, base);
    right = saved;
    focal = f;
}

void lightFrom(V d) {
    sun = normalize(d);
    lightX = normalize(cross(Y, sun));
    lightY = cross(sun, lightX);
}

// The two thunder cues are painted directly in the air. Backlit white edges
// roll over the cooler plume, then part as the camera climbs above the mist.
void thunder(V origin, float age, int seed, bool near) {
    if (age < 0)
        return;
    int count = near ? 8 : 5;
    for (int i = 0; i < count; ++i) {
        int key = seed * 17 + 311 * i;
        float dt = age - (i == 2 ? 0.f : rnd(key + 4) * .118f);
        if (dt < 0)
            continue;
        float scroll = 1 - std::exp(-dt * 4.1f);
        float heat = std::exp(-dt * 9.6f);
        float x = 34.f * ((i + .5f) / count - .5f);
        V mark = origin + V(x, 3.41f + 1.7f * rnd(key + 3), 7.f);
        float speed = .56f + .67f * rnd(key + 2);
        for (int j = 0; j < (near ? 28 : 10); j++) {
            int k = 181 * i + 746 * j + 913 * seed;
            float lobe = rnd(k + 77), rise = dt * (2 + 10 * rnd(k + 9));
            float outward = scroll * (1 + 27 * lobe * speed);
            V flow = V(dt * (6.f + 4.f * rnd(k + 3)) + scroll * (rnd(k + 314) - .5f) * 16.f,
                       rise + scroll * (5.2f * rnd(k) - 1.3f), outward);
            V shade = glm::mix(V(40, 42, 48), V(254, 245, 224), lobe);
            V smoke = glm::mix(shade, V(334, 147, 48), .77f * heat);
            float r = .94f + scroll * (2.6f + 4.7f * rnd(k + 62)) + dt * 2.1f;
            clouds.push_back({mark + flow, r, .90f / (1 + .58f * dt), smoke});
            if (j % 3 == 0) {
                V spark = mark + flow + Y * r * .53f + .37f * r * Z;
                clouds.push_back({spark, .47f * r, .53f / (1 + .66f * dt), glm::mix(smoke, pulp, .59f)});
            }
        }
        if (dt < .63f) {
            V burst = mark + V(.34f, .9f, 2.71f + scroll * 9.6f);
            clouds.push_back({burst, 13.f + scroll * 6, .68f * heat, V(351, 152, 33)});
            clouds.push_back({burst, 3.f + 2 * speed, sat(2.f * heat), V(459, 301, 108)});
            for (int j = 0; j < (near ? 9 : 4); j++) {
                int k = key + 171 * j;
                float d = rnd(k + 43);
                V flare = burst + V((rnd(k + 34) - .5f) * 4.2f, (rnd(k + 63) - .5f) * 4.1f, 8.f * d * speed);
                V col = glm::mix(V(472, 432, 316), V(338, 116, 36), d);
                clouds.push_back({flare, 1.1f + 2.8f * rnd(k + 56), sat(3.4f * heat), col});
                V glint = flare + V(rnd(k + 11) - .5f, 0, 4.f + 26.f * rnd(k + 25));
                glint.y = origin.y + .71f;
                clouds.push_back({glint, 2 + 4.7f * rnd(k), .85f * heat, V(486, 240, 55)});
            }
        }
    }
}

float impact(float dt) {
    return dt < 0.f ? 0.f : std::exp(-7.3f * dt) * sin(31.f * dt);
}

void cut(float time) {
    const bool bow = time < 47.6f, deckShot = !bow && time < 50;
    float u = bow ? (time - 44) / 3.6f : deckShot ? (time - 47.6f) / 2.4f : (time - 50.f) / 8.f;
    V base(-350.f + (time - 44) * 4.2f, -2, 0);
    dusk = .85f;
    float heel = .056f * sin(1.64f * t), pitch = .025f * cos(2.21f * t);
    V centre = base + .255f * sin(t * 1.98f) * Y;
    if (bow) {
        float ease = .62f * u + .38f * ramp(u);
        V e = base + V(69 - 55 * ease, 1.29f + .31f * sin(5 * t) + .55f * u, 8 + 4.72f * sin(u * 2.45f));
        V a = base + V(18 + 3.2f * u, 9.92f - 4.25f * u, 1.1);
        camera(e, a, 31 - 10 * ease, 71, 13 + 8 * ramp(u * 2.3f), 12 + 32 * u,
               {.802f + .025f * u, .162f + .049f * u, .134f});
        focus = glm::length(e - a);
        aperture = .23f;
        shutter = .19f * ramp((u - .15f) * 2);
        lightFrom({-.31f, .97f, .38f});
        // Mist intervenes between the lens and the ship until the forefoot breaks clear.
        float veil = 1 - ramp((u + .066f) * 2.26f);
        for (int i = 0; i < 23; i++) {
            V p = base +
                  V(36 + 5 * rnd(i + 421), (.7f + rnd(i + 26) * 14), 44 * (rnd(i + 774) - .41f) - 13 * u);
            clouds.push_back({p, 8 + 6 * rnd(i + 342), .54f * veil, V(186, 190, 176)});
        }
    } else if (!deckShot) {
        // Sweep around the bow while climbing to reveal successive ranks.
        float w = .58f * u + .42f * ramp(u);
        float a = .89f - .99f * w;
        float r = 85 + 113 * w;
        V e = base + V(r * sin(a), 3.2f + 46 * w + 22 * ramp((u - .81f) / .24f), r * cos(a));
        float trim = (.218f + .034f * w) * r;
        V target = base + V(-trim * cos(a), 23.72f - 3.5f * w, trim * sin(a));
        float shock = impact(time - 56.25f) - 1.39f * impact(time - 56.70f);
        target += V(1.12f, 3.29f, 0) * shock;
        camera(e, target, 23 + 4 * w + .66f * shock, 126 + 103 * w, r * .94f, r * .73f,
               {.791f - .104f * w, .185f - .091f * w, .164f});
        lightFrom({.91f, .77f, -.27f});
        focus = r;
        aperture = 0;
        shutter = .31f * abs(shock);
        if (time >= 56.25f)
            flash = .31f * std::exp(-14 * (time - 56.25f));
        if (time >= 56.70f)
            flash += .22f * std::exp(-14 * (time - 56.70f));
    }
    {
        Scope s(centre);
        rotate(heel, X);
        rotate(pitch, Z);
        if (deckShot) {
            float w = ramp(u);
            V pos = station + V(2.81f - 2.07f * w, .78f + .57f * u, .76f + .30f * w);
            V mark = station + V(.08f, 1.59f + .076f * w, .28f - .315f * w);
            camera(at(pos), at(mark), 24 + 9 * ramp(2.8f * u - 1.73f), 9, 7, 41, {.71, .19, -1});
            lightFrom({1.f, .47f, .93f});
            roll(.134f * cos(4.8f * u));
            focus = glm::length(pos - mark);
            aperture = .50f;
            shutter = .18f * ramp(5 * u - 2.7f) * (1 - ramp(5 * u - 3.65f));
        }
        deck(u, deckShot);
        lion();
        sea::ship(2);
    }
    // A thin silvery bank separates successive hulls and softens the horizon.
    if (!deckShot) {
        V level = normalize(V(dir.x, 0, dir.z));
        for (int i = -16; i <= 16; i++) {
            V plume = eye + level * (bow ? 146.f : 524.f);
            plume.y = base.y + ((rnd(i + 43) - .42f) * 11.f);
            float scale = bow ? 1.f : 3.f;
            plume += right * ((i * 11.f - 14.f * u) * scale);
            clouds.push_back({plume, scale * (13.f + 9.f * rnd(i + 21)), .57f, V(203, 200, 183)});
        }
    }
    waterline(base, deckShot);
    spray(base, bow ? 1120 : 90);
    for (int i = 1; i <= 4; i++)
        for (int j = -4; j <= 3; j++) {
            int k = 79 * i + j;
            V p = base + V(j * 112.f - i * 36.f + 32 * rnd(k), 0, -i * 96 - 18 * rnd(k + 829));
            if (bow || deckShot) {
                if (i > 2 || j >= 1 || (i == 2 && j % 2 == 0) || (bow && j < 0))
                    continue;
            }
            V q = project(p + 19.f * Y);
            if (q.z < -32 || abs(q.x) > q.z * W * .5f / focal + 52)
                continue;
            Scope h(p + .28f * sin(t * 1.57f + k) * Y, .125f * sin(.78f * k), .8f + .19f * rnd(k + 27));
            rotate(.052f * sin(1.78f * t + k), X);
            rotate(.024f * cos(1.53f * t + k), Z);
            sea::ship(i <= 2 ? 1 : 0);
            spray(at(V(0)), 20);
            thunder(p, time - 56.7f - .024f * rnd(k + 27), k, false);
        }
    thunder(base, time - 56.25f, 37, true);
}
} // namespace tempest
