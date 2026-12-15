#pragma once
namespace flight {
using namespace press;
using namespace aster;
float beat(float start, float end) {
    return ramp((t - start) / (end - start));
}
void bones(float x, bool near) {
    port::floor();
    if (near) {
        civ::lod = 1;
        civ::stoa();
        if (x > 10) {
            civ::city(-1);
            civ::doors(1);
        }
    } else {
        civ::city(0);
        civ::doors(1);
        port::mountains();
    }
    if (t < 69.5) {
        civ::lod = 1;
        civ::market();
    } else if (t > 74)
        collapse::rubble();
}
void crowd(float x, float elapsed, bool near) {
    for (int i = -8; i <= 8; i++) {
        int k = i + 24;
        float z = i % 2 ? 1 : -1;
        z *= 1.28f + 3.32f * rnd(k);
        float dist = elapsed * (2.43f + 1.17f * rnd(k + 127));
        V p(x + 1.42f * i + dist - 3 * elapsed, .009, z);
        if (p.x > 24 || p.x < -16)
            continue;
        if (near && (abs(p.x - x) > 5.7f || p.z > 1.8f))
            continue;
        float h = .87f + .18f * rnd(k + 91);
        float phase = mocap::phase(dist / h, 2.4f) + i;
        int hue[] = {WINE, WHITE, LINEN, GREY, NAVY};
        extras::person({k, hue[k % 5], i % 2 ? GOLD : RED, i % 3 == 0, extras::STROLL}, p, 0, h, phase, 2.f,
                       false);
        float a = mocap::wrap(phase / PI);
        clouds.push_back({p + V(-a * .52f, .11f, 0), .146f + a * .71f, .24f * sin(a * PI), {243, 214, 166}});
    }
}
void flee(float at) {
    bool early = at < 70;
    float u = early ? at - 65 : at - 82;
    float d = early ? max(0.f, u) * 2.52f : 11.34f + min(3.36f, u) * 2.52f;
    float split = early ? 0 : beat(84, 86.4);
    float extra = early ? 0 : max(0.f, u - 3.36f) * 2.63f;
    V kid(-5.602f + d, .012f, -3.232f + 3.392f * sat(d / 13.7f));
    V mom = kid + V(.97f + .13f * sin(u * 3) + extra, .0f, -.32f);
    float spin = early ? beat(62.68, 64.94) : 1;
    float run = early ? beat(64.77, 65.18) : 1;
    float stun = early ? 0 : beat(84.98, 85.42);
    float lift = early ? 0 : beat(85.4, 86.5);
    float look = early ? 0 : beat(87.16, 88.86);
    float fear = early ? beat(62.37, 63.46) : 1;
    extras::childEmotion = {.2f * (1 - fear),
                            fear * (.57f - .31f * split),
                            .47f * split,
                            .2f * split,
                            0,
                            .2f,
                            .31f - .9f * look,
                            quiet::lid(t, 62.81) + quiet::lid(t, 86.79)};
    extras::motherEmotion = {0, .6f, .38f, 0, 0, .35f, -.26f, quiet::lid(t, 64.5)};
    float faceChild = PI + .315f * (1 - run) - .12f * run;
    extras::kid(kid, faceChild, mocap::phase(d, 1.685f), 2 * run * (1 - stun), lift, t < 87,
                .61f * (1 - spin) - .36f * split + look * 1.45f, 0);
    extras::mother(mom, PI * spin - .065f, mocap::phase(d + extra, 2.28f), 2 * run, .89f * (1 - run),
                   .36f * spin - .46f * split, 0);
    if (at < 63.37f) {
        float w = beat(62.09, 63.33);
        V p = kid + V(.098, 1.17, 0);
        camera(p + V(1.51f, .23f, 2.33f - .85f * w), p, 63 + 28 * w, 2.3, 2, 6);
        aperture = 1;
        focus = length(eye - p) - .096f;
        quiet::key({.55, .34, .77});
        roll(.057f * w);
        shutter = .48f * sin(PI * w);
    } else if (at < 65) {
        float w = beat(63.37, 65);
        V p = mom + V(-.13f, 1.49, 0);
        camera(p + V(-1.43f + 2.6f * w, -.38f, 2.11), p, 65 - 17 * w, 4, 2.5, 7);
        aperture = .63;
        quiet::key({-.11, .36, .88});
        roll(-.05f * w);
    } else if (at < 67.84) {
        float w = beat(65, 67.84);
        camera(kid + V(.41 + 2.65 * w, .73f + .096f * sin(u * 9), 4.56), kid + V(.63, 1, 0), 32 + 5 * w, 9, 5,
               12);
        roll(.019f * sin(7 * u) - .083f * w);
        aperture = .58;
        quiet::key({.26, .56, .84});
    } else if (at < 70) {
        float w = beat(67.84, 69.5);
        camera(kid + V(6.65, 1.14f + 6.12f * w, 2.02f), kid + V(-.083f, 1, 0), 24, 24, 10, 23);
        roll(.128f * w);
        quiet::key({.43, .66, .77});
    } else if (at < 84.25) {
        float w = beat(82, 84.25);
        camera(kid + V(-5.67 + 1.21 * w, 1.54 + 1.5 * w, 2.38), kid + V(2.16, 1.5, -.15), 25, 21, 11, 35);
        roll(-.053f * w);
    } else if (at < 87) {
        float w = beat(84.25, 87);
        V p = kid + V(.43, .97 + .13 * w, 0);
        camera(p + V(1.4 - w * 1.05, .025 + .075 * sin(u * 9) * run * (1 - stun), 3.14 - .72 * w), p,
               45 + 11 * w, 6, 4.7, 15);
        quiet::key({.66, .41, .58});
        aperture = .92f;
        roll(.054 * w);
    } else {
        float q = at - 87;
        float h = 1.185f - 4.9f * q * q;
        if (q > .475f) {
            float b = q - .475f;
            h = .077f + max(0.f, 2.16f * b - 4.9f * b * b);
        }
        if (q > .916f) {
            float b = q - .916f;
            h = .077f + max(0.f, .93f * b - 4.9f * b * b);
        }
        V loc = kid + V(.398f - .88f * q, .08f + max(0.f, h - .077f), .072f + .52f * q);
        {
            Scope o(loc);
            rotate(q * 8.3f, Z);
            extras::fruit(V(0));
        }
        float w = beat(87.16, 87.68);
        camera(loc + V(.25 - .54 * w, .19 + .061 * w, 1.224 + .62 * q), loc, 69 - 9 * w, 3, 2.5, 5);
        roll(.081f * sin(q * 3));
        aperture = 1;
        quiet::key({-.32, .5, .82});
    }
    bones(kid.x, at < 67.84 || at >= 84.25);
    if (run > .4 && at < 87)
        crowd(kid.x, u, at < 67.84 || at > 84.25);
}
void divide(float at) {
    float w = beat(93, 96.5f), open = 1 - ramp((t - 89) / 9.8f);
    V girl(14.25, .01, .15), mom(25.1, .01, .3);
    extras::childEmotion = {0, .62f, .38f, 0, 0, 0, .45f, quiet::lid(at, 95.1f)};
    extras::motherEmotion = {0, .24f, .76f, 0, 0, .21f, -.23f, quiet::lid(at, 94.6)};
    extras::kid(girl, PI, .12, 0, w, false, .044f, 0);
    extras::mother(mom, 0, 0, 0, 1, -.1f + w * .16f, 0);
    V p = mom + V(0, 1.26, 0);
    camera({13.08f - 1.21f * w, 1.12f + .27f * w, .75f - .46f * w}, p, 49 + 36 * w, 14, 12, 20);
    focus = lerp(lerp(1.43f, 12.8f, beat(93.28, 94.7)), 7.8f, beat(95.25, 96.22));
    aperture = 1;
    port::floor();
    civ::city(-1);
    civ::doors(open);
    threshold::illuminatedAir(at - 89, open);
    quiet::key({-.99, .42, .11});
}
} // namespace flight
