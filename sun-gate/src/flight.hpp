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
        // Keep the space behind her face clear on the close tracking pass.
        if (t >= 84.25f && t < 87.f && i == 0)
            continue;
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
// From the missed step through the insert the fruit and wrist share one
// coordinate frame. Height is set by the cupped palm until the fingers open.
struct Stumble {
    V eye, fruit;
};
Stumble stumble(V feet, float distance) {
    constexpr float height = .702f;
    constexpr V X(1, 0, 0), Y(0, 1, 0), Z(0, 0, 1);
    constexpr extras::Resident girl{17, GOLD, WINE, false, extras::CHILD};
    float phase = mocap::phase(distance, 1.685f);
    auto gait = mocap::sample(phase - PI * .5f, true, 2.4f);
    float brace = beat(85.18, 85.47);
    float load = beat(85.18, 85.46) - beat(85.49, 85.93);
    float pitch = beat(85.24, 85.51) - beat(85.53, 85.99);
    float recoil = beat(85.64, 86.01) - beat(86.04, 86.31);
    float search = beat(85.91, 86.19) - beat(86.23, 86.58);
    float gasp = beat(86.51, 86.68) - beat(86.69, 86.96);
    float slip = beat(86.69, 87.08);
    float down = beat(86.91, 87.27);
    float wave = sin(4.33f * t + 17);
    Scope actor(feet, PI - .12f, height);
    scaleBy({-1, 1, 1});

    // The near sandal catches. The hips absorb the stop a beat before the
    // shoulders. A wide trailing foot keeps the body from pitching over.
    V hip = glm::mix(gait.hips, V(.008, .921, -.025), brace) +
            V(.096 * load - .059 * recoil, -.182 * load - .084 * slip, -.058 * load - .043 * search);
    V knees[2], ankles[2];
    for (float s : {-1.f, 1.f}) {
        auto leg = gait.leg(s);
        float plant = s < 0 ? beat(85.17, 85.38) : beat(85.32, 85.58);
        float angle = leg.pitch * (1 - plant);
        V ankle = glm::mix(leg.ankle - .045f * Y, V(.029 - .259 * s, .083, .168 * s), plant);
        ankle.y = max(ankle.y, brit::footFloor(angle));
        V thigh = hip + glm::mix(leg.hip - gait.hips, .092f * s * Z, brace);
        V knee = brit::joint(thigh, ankle, .454f, {1, 0, .11 * s});
        knee = glm::mix(knee, leg.knee, .72f * (1 - plant));
        knees[s > 0] = knee - hip;
        ankles[s > 0] = ankle - hip;
        cone(thigh, knee, .096, .073, SKIN, 9);
        ball(knee, V(.074), SKIN, 8);
        V calf = glm::mix(knee, ankle, .32f);
        cone(knee, calf, .065, .072, SKIN, 8);
        cone(calf, ankle, .072, .045, SKIN, 9);
        brit::shoe(2, ankle, angle, true);
        rod(glm::mix(ankle, knee, .141f), glm::mix(ankle, knee, .178f), .059, BRONZE, 7);
        rod(glm::mix(ankle, knee, .262f), glm::mix(ankle, knee, .303f), .061, BRONZE, 7);
    }
    {
        Scope skirt(hip);
        extras::robe(girl, sin(phase) * (1 - brace) + .34f * pitch, 2 * (1 - brace), true,
                     sin(t * 2.78f + 17 * 1.73f), 0, knees, ankles);
    }
    float lean = lerp(gait.lean + .051f, .102f, brace) + .476f * pitch - .151f * recoil + .191f * slip;
    float twist = gait.yaw * (1 - brace) + .28f * search + .13f * slip;
    float roll = gait.roll * (1 - brace) - .17f * load + .054f * recoil - .098f * slip;
    brit::Pose torso{hip, -lean, twist, roll};

    // She looks up at the departing figure, calls, then searches past the
    // lens. Her eyes return to the empty street before the chin follows.
    float call = beat(85.57, 85.87) - beat(86.01, 86.39);
    float dart = beat(85.81, 85.96) - beat(86.09, 86.38);
    float check = beat(86.3, 86.47) - beat(86.58, 86.76);
    float blink = max(quiet::lid(t, 85.41), quiet::lid(t, 86.57));
    extras::childEmotion = {0,
                            .42f + .28f * pitch + .19f * call + .53f * gasp,
                            .05f + .86f * call + .29f * gasp,
                            .08f * brace + .30f * slip,
                            0,
                            .21f - .92f * dart + .53f * check - .32f * down,
                            .38f - .87f * load + .32f * call - .41f * dart - .99f * beat(86.82, 87.03),
                            blink};
    {
        Scope upper(hip);
        rotate(-lean, Z);
        rotate(twist, Y);
        rotate(roll, X);
        extras::top(girl, wave, true);
        Scope head({.027, .718, 0});
        float glance = .19f - .235f * call + .57f * search + .035f * wave + .22f * slip;
        float nod = .114f + .107f * call - .167f * load - .102f * search - .29f * down + .035f * wave;
        extras::face(girl, true, glance, nod);
    }

    // The far hand flies out to catch her mother. The near hand remains
    // tucked in. At release the fruit inherits its velocity from that wrist.
    constexpr float release = 86.91f;
    float dt = t - release;
    constexpr V origin(.421f, 1.176f, -.295f), velocity(-.68f, -.31f, -.57f);
    V wrist = hip + V(.312 + .375 * pitch, .375 - .184 * pitch, -.063 - .146 * brace);
    wrist = glm::mix(wrist, origin, beat(86.12, 86.81));
    wrist += velocity * (min(dt, 0.f) * beat(86.74, 86.90) / height);
    V near = wrist + V(-.317, -.267, .031) * beat(86.90, 87.077);
    V far = glm::mix(wrist + V(-.009, -.012, .123),
                     V(.604 + .17 * pitch, 1.255 - .34 * pitch + .116 * call, .25 + .126 * pitch),
                     beat(85.19, 85.52));
    far = glm::mix(far, hip + V(.107, -.014, .372), beat(86.16, 86.96));
    extras::arm(girl, -1, torso.upper({.01, .449, -.198}), near, true, dt < .05f);
    extras::arm(girl, 1, torso.upper({.01, .449, .198}), far, true, t < 85.26f);

    float q = max(dt, 0.f);
    V fruit = wrist + Y * (.081f / height);
    float spin = -.12f * pitch + .18f * beat(86.67, 86.91);
    if (q > 0) {
        constexpr float gravity = 9.81f, radius = .076f;
        float floor = radius - feet.y;
        float h = origin.y * height + .081f;
        float impact = (velocity.y + sqrt(velocity.y * velocity.y + 2 * gravity * (h - floor))) / gravity;
        float b = max(0.f, q - impact);
        h += velocity.y * q - .5f * gravity * q * q;
        if (q >= impact) {
            float hop = b < .288f ? b : b - .288f;
            float duration = b < .288f ? .288f : .154f;
            h = floor + .5f * gravity * hop * max(0.f, duration - hop);
        }
        // Lose horizontal speed on stone. The calyx rolls over the floor.
        float travel = min(q, impact) + (1 - std::exp(-1.14f * b)) * .83f;
        spin += 8.6f * travel;
        h += .023f * max(0.f, -cos(spin)) * beat(release + impact - .037f, release + impact);
        fruit = origin + V(velocity.x * travel, h - origin.y * height, velocity.z * travel) / height;
    }
    {
        Scope prop(fruit, 0, 1 / height);
        rotate(spin, Z);
        extras::fruit(V(0));
    }
    return {press::at(torso.upper({.027, .718, 0})), press::at(fruit)};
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
    float fear = early ? beat(62.37, 63.46) : 1;
    extras::childEmotion = {.2f * (1 - fear),
                            fear * (.57f - .31f * split),
                            .47f * split,
                            .2f * split,
                            0,
                            .2f,
                            .31f,
                            quiet::lid(t, 62.81) + quiet::lid(t, 86.79)};
    extras::motherEmotion = {0, .6f, .38f, 0, 0, .35f, -.26f, quiet::lid(t, 64.5)};
    float faceChild = PI + .315f * (1 - run) - .12f * run;
    Stumble mark{};
    if (at < 84.25f) {
        extras::kid(kid, faceChild, mocap::phase(d, 1.685f), 2 * run, 0, true,
                    .61f * (1 - spin) - .36f * split, 0);
    } else {
        // Brake continuously over the final half-stride. Mother keeps running.
        float brake = std::clamp(at - 85.16f, 0.f, .4f);
        float travel = 11.34f + 2.52f * (min(u, 3.16f) + brake - 1.25f * brake * brake);
        kid.x += travel - d;
        mark = stumble(kid, travel);
    }
    float check = at >= 84.25f ? beat(84.25, 84.61) - beat(84.82, 85.22) : 0;
    extras::motherEmotion.gazeX -= 1.17f * check;
    extras::motherEmotion.gazeY -= .33f * check;
    extras::mother(mom, PI * spin - .065f, mocap::phase(d + extra, 2.28f), 2 * run, .89f * (1 - run),
                   .36f * spin - .46f * split - 1.71f * check, 0);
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
        float push = beat(85.19, 86.68), fall = beat(86.67, 87.18);
        V p = glm::mix(kid + V(.48, 1.003, 0), mark.eye + V(.039, -.066, 0), .19f + .81f * push);
        p = glm::mix(p, mark.fruit, .72f * fall);
        camera(p + V(1.06 + .27 * push, .026 + .046 * sin(u * 9) * (1 - push), 3.28 - 1.18 * push), p,
               41 + 30 * push - 12 * fall, 6, 4.7, 15);
        quiet::key({.71, .84, .41});
        focus = length(eye - p) - .044f;
        aperture = .78f;
        roll(.048f * push + .071f * (beat(85.12, 85.52) - beat(85.6, 85.98)));
    } else {
        float q = at - 87;
        float w = beat(87.04, 87.54);
        camera(mark.fruit + V(.34 - .56 * w, .126 + .085 * w, 1.31 + .45 * q), mark.fruit, 65 - 7 * w, 3, 2.5,
               5);
        roll(.081f * sin(q * 3));
        aperture = .86f;
        quiet::key({.71, .84, .41});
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
