#pragma once
#include "harbour.hpp"
#include "doors.hpp"

// Inserts between the family close-ups. Absolute film time maintains the
// velocity of the doors across the cuts away to the mother and child.
namespace threshold {
using namespace press;

static void daylight(V key) {
    sun = normalize(key);
    lightX = normalize(cross(V(0, 1, 0), sun));
    lightY = cross(sun, lightX);
}

// The last stragglers turn away from the sea, heading up the stairs.
static void fugitives(float dt) {
    int robe[] = {WHITE, WINE, LINEN, NAVY, LINEN, WHITE, GREY};
    for (int i = 0; i < 19; i++) {
        float side = i % 2 ? 1.f : -1.f;
        float h = .88f + .14f * rnd(i + 139), x = 25.43f + i * .59f;
        float z = side * (.61f + 3.1f * rnd(i + 423)), yaw = -side * (.12f * rnd(i + 16));
        float run = (1.29f + .43f * rnd(i + 34)) * dt;
        V p(x + run * cos(yaw), 0, z - run * sin(yaw));
        p.y = max(0.f, (p.x - 29.93f) * 10.f / 21.f + .072f);
        extras::person({32 + i, robe[i % 7], i % 3 ? NAVY : GOLD, i % 2 == 1, extras::STROLL}, p, yaw, h,
                       i * .91f + run * TAU / (2.4f * h), 2.f, false, 0);
    }
}

static void witnesses(float dt) {
    for (int i = 0; i < 9; i++) {
        float side = i % 2 ? 1.f : -1.f;
        V p(4.38f - 1.41f * rnd(41 + i), 0, side * (1.51f + i * .79f));
        Scope s(p, PI + .16f * side, (.92f + .076f * rnd(98 + i)));
        aster::guardian(1, i + 1, i % 3 ? 0 : 6, 0, ramp((dt - 2.87f) * .84f));
    }
    for (int i = 0; i < 34; i++) {
        V p(-10 + 9 * rnd(78 + i) + dt * .81f, .22f + 2 * rnd(i + 301),
            14 * rnd(88 + i) - 7 + sin(dt + i) * .69f);
        clouds.push_back({p, 1.71f + rnd(i) * 2.5f, .38f + .17f * rnd(i + 1041), {249, 223, 172}});
    }
}

// Amber grains follow the air entering the portal. Long shadows are cast by
// the moving leaves and the fixed, pierced fanlight.
static void illuminatedAir(float dt, float open) {
    for (int i = 0; i < 720; i++) {
        V p(9 + 11 * rnd(21 + i) + .79f * dt, .15f + 6.75f * rnd(332 + i) + .16f * sin(1.83f * dt + i * .34f),
            11 * rnd(448 + i) - 5.5f + .23f * cos(dt * 1.9f + i * 1.51f));
        if (p.x > 18 && abs(p.z) > 5.58f * (1 - cos(open * PI * .5f)))
            continue;
        float r = .003f + .013f * rnd(i + 313);
        tri(p, p + r * (right + .84f * up), p + r * (right - .45f * up), i % 5 ? GOLD : GLOW);
    }
}

static void cut(float time) {
    bool morning = time >= 210.f;
    float open = morning ? ramp((time - 210.f) / 7.5f) : 1 - ramp((time - 89.f) / 9.8f);
    if (time < 93.f) {
        // Start on the nearest lion. As the hinge turns, drift backwards and
        // pull focus past its cheek to the last of the retreating citizens.
        float dt = time - 89.f, u = dt * .25f, q = ramp(u);
        V e = glm::mix(V(19.25, 1.53, 3.19), V(14.52, .95, 1.43), u * .37f + .63f * q);
        float a = open * PI * .5f;
        V lion(18 + 2.16f * sin(a) - .23f * cos(a), 1.79f, 5.58f - 2.16f * cos(a) - .23f * sin(a));
        V target = glm::mix(lion, V(21.89f, 1.93f, .27f), ramp((u - .11f) * 1.18f));
        camera(e, target, 38 - 12 * q, 6 + 10 * q, length(e - target) + .4f, 26);
        roll(-.043f * (1 - q));
        float transfer = ramp((u - .34f) * 2.57f);
        aperture = .91f - .68f * transfer;
        focus = glm::mix(length(e - lion), 16.f, transfer);
        daylight({-.88f, .36f, -.34f});
        civ::city(-1);
        civ::lod = 1;
        civ::heights();
        fugitives(dt);
        illuminatedAir(dt, open);
    } else if (!morning) {
        // The sun becomes whole at the instant the family is separated.
        float u = sat((time - 96.5f) / 2.5f), q = ramp(u);
        V e = glm::mix(V(15.12f, 3.35f, .19f), V(5.27f, 3.83f, 0), u * .32f + q * .68f);
        V target(18, 4.24, 0);
        camera(e, target, 40 - 12.4f * q, 18, length(e - target) + .1f, 14);
        daylight({-.92f, .34f, .23f});
        aperture = .36f;
        focus = length(e - target) - .28f + 5.58f * sin(open * PI * .5f);
        civ::city(-1);
        civ::lod = 1;
        civ::heights();
        illuminatedAir(time - 96.5f, open);
    } else {
        // Begin on the dark reverse face. Move back as the leaves spread,
        // bringing the crown of the great arch into view over the fanlight.
        float dt = time - 210.f, u = dt * .2f, q = .31f * u + .69f * ramp((u - .09f) * 1.14f);
        V e = glm::mix(V(21.81, 4.18, 0), V(28.83, 2.02, 0), q);
        V target = glm::mix(V(18, 4.24, 0), V(18, 9.5, 0), q);
        camera(e, target, 45 - 31.6f * q, 31, 14, 42, {.498f, .281f, .157f});
        daylight({-.99f, .166f, .032f});
        aperture = .65f - .57f * ramp((u - .31f) * 2.6f);
        focus = glm::mix(e.x - 18.2f - 5.58f * sin(open * PI * .5f), 11.f, ramp((u - .32f) * 2.38f));
        civ::city(-1);
        witnesses(dt);
        illuminatedAir(dt, open);
    }
    civ::doors(open);
    port::floor();
}
} // namespace threshold
