#pragma once
#include "harbour.hpp"
#include "doors.hpp"

// The masonry screen above the market stoa. A separate falling course leaves
// the lower colonnade in place, preserving the family’s route to the gate.
namespace collapse {
using namespace press;
constexpr float first = 70.20f, second = 71.65f;
constexpr float faceZ = -15.63f;
constexpr V xaxis(1, 0, 0), yaxis(0, 1, 0), zaxis(0, 0, 1);

static float pulse(float age, float falloff) {
    return age < 0 ? 0 : expf(-age * falloff);
}
static float moment(int side) {
    return side < 0 ? first : second;
}
static V breach(int side) {
    return {side * 5.68f, side < 0 ? 14.1f : 15.32f, -14.92f};
}

// The calculated fall is sampled at the shutter time, including the first
// rebound and the fast loss of spin as each stone comes to rest.
struct Pose {
    V p;
    float twist, roll, pitch;
};
static Pose fall(V p, float age, int id, float bulk, float level) {
    if (age <= 0)
        return {p, 0, 0, 0};
    float ground = .33f * bulk + level;
    float rise = .23f + 1.31f * rnd(id * 73);
    float land = (rise + sqrt(rise * rise + 19.62f * (p.y - ground))) / 9.81f;
    float flight = min(land, age), late = max(0.f, age - land);
    float u = flight / land, skid = 1 - expf(-late * 7);
    float bounce = max(0.f, late * (1.68f - 4.905f * late));
    float stride = .47f + 4.07f * sat((p.y - 10.25f) / 10.7f) + 1.08f * rnd(141 + id);
    float xshift = (rnd(615 + id) - .5f) * 2.46f;
    V at = p + V(xshift * (u + .17f * skid), rise * flight - 4.905f * flight * flight + bounce,
                 stride * u + .47f * skid);
    float w = sin(id * 21.14f), a = cos(id * 19.f);
    float turn = sin(PI * u);
    return {at, (u + .14f * skid) * w * 1.38f, (u + .1f * skid) * a * .39f + w * turn * .47f,
            u * (PI + .72f * w) + turn * a * .82f + .17f * skid};
}

static void block(float ts, int i, int k) {
    int id = 1 + i + k * 23;
    float x = 1.5f * (i - 8), y = 10.26f + (k + .5f) * .89f;
    int side = x < 0 ? -1 : 1;
    float d = length(V(x, y, faceZ) - breach(side));
    bool fixed = k < 1 + int(rnd(451 + i) * 1.95f) + max(0, abs(i - 8) - 5) * 2;
    float release = moment(side) + d * .059f + rnd(28 + id) * .167f;
    float age = fixed ? -1.f : ts - release;
    float level = .21f + .69f * (1 - k / 12.f) + .49f * rnd(662 + id);
    Pose pose = fall({x, y, faceZ}, age, id, 1.f, level);
    Scope local(pose.p, pose.twist);
    if (age > 0) {
        rotate(pose.pitch, xaxis);
        rotate(pose.roll, zaxis);
    }
    // Paired edge samples give the stones a common wandering mortar joint.
    auto edge = [&](int side, float v) {
        float q = .18f * (rnd((i + side) * 34 + k + int(v)) - .5f);
        return 1.5f * (side - .5f) + q;
    };
    int ink = k == 0 || k == 3 || k == 9 || k == 11 || rnd(41 + id) > .76f ? WHITE : STONE;
    float half = k == 0 || k == 9 || k == 11 ? .71f : .543f;
    V a(edge(0, 0), -.445, half), b(edge(1, 0), -.445, half);
    V c(edge(1, 1), .445, half), e(edge(0, 1), .445, half);
    V back(0, 0, -2 * half);
    quad(a + back, b + back, c + back, e + back, GREY);
    V rim[] = {a, b, c, e};
    V lip[] = {a * .934f, b * .934f, c * .934f, e * .934f};
    for (int j = 0; j < 4; j++)
        lip[j].z = half + .052f;
    quad(lip[0], lip[1], lip[2], lip[3], ink);
    for (int j = 0; j < 4; j++) {
        int l = (j + 1) % 4;
        quad(rim[j], rim[l], lip[l], lip[j], j == 0 ? GREY : STONE);
        quad(rim[j], rim[l], rim[l] + back, rim[j] + back, j % 2 ? GREY : STONE);
    }
    // Frieze and fluted pilasters travel with the courses to which they belong.
    if (k == 0 || k == 9 || k == 11) {
        box({0, .29f, half + .065f}, {1.5f, .19f, .21f}, WHITE);
        box({0, .11f, half + .08f}, {1.5f, .094f, .101f}, k == 11 ? GOLD : BRONZE);
        for (int h = -1; h <= 1; h++)
            box({h * .5f, -.15f, half + .094f}, {.27f, .34f, .25f}, STONE);
    }
    if (i % 4 == 0 && k > 0 && k < 9) {
        civ::ring({0, -.445f, .43f}, .51f, .51f, .89f, WHITE, 14);
        if (k == 1 || k == 8)
            box({0, k == 1 ? -.241f : .241f, .73f}, {1.31f, .37f, .78f}, WHITE);
        if (k == 8)
            box({0, .003f, .72f}, {1.16f, .072f, .7f}, GOLD);
    }
    if (i % 4 == 2 && k > 2 && k < 7) {
        box({0, 0, .592f}, {.57f, .89f, .022f}, NAVY);
        for (float sign : {-1.f, 1.f})
            box({sign * .325f, 0, .653f}, {.12f, .89f, .18f}, WHITE);
        if (k == 6 || k == 3)
            box({0, k == 6 ? .34f : -.36f, .62f}, {1.25f, .18f, .29f}, WHITE);
    }
    if (k == 10 && i % 2 == 0) {
        civ::disk(0, 0, .602f, .37f, WINE, 12);
        civ::sun({0, 0, .609f}, .33f, 12);
    }
    if (k == 11 && i % 2 == 0)
        box({0, .85, .01}, {.98, .841, 1.15}, STONE);
    if ((age > -.076f || fixed && ts > moment(side)) && d < 6.8f) {
        V a(-.42f, .44f, half + .054f);
        for (int j = 0; j < 6; j++) {
            V b(.62f * (rnd(id * 71 + j) - .5f), a.y - .147f, a.z);
            tri(a, b, a + V(.078f * rnd(id + j), 0, .009f), INK);
            if (j % 2 == 0)
                tri(a, b, a + V(-.029f, 0, .003f), GREY);
            a = b;
        }
    }
}

static void shard(V p, int seed, float r, int ink) {
    V a = p + xaxis * r, b = p + V(-r, r * .32f, r * .41f), c = p + V(-r * .34f, -r * .44f, -r * .73f);
    V d = p + r * V(.22f, .27f + 1.12f * rnd(seed), .36f);
    tri(a, b, c, GREY);
    tri(a, c, d, ink);
    tri(a, b, d, STONE);
    tri(d, b, c, ink);
}

static void fragments(float ts, int side, bool aftermath) {
    V center = breach(side);
    float dt = ts - moment(side);
    if (dt < 0)
        return;
    for (int i = 0; i < 560; i++) {
        int id = i + (side > 0 ? 4000 : 0);
        float h = dt - rnd(222 + id) * .183f;
        if (h < 0)
            continue;
        float a = TAU * rnd(id + 772), v = 2 + 10 * rnd(id * 37);
        float r = (.026f + .22f * rnd(id * 7)) * (i % 6 ? .4f : 1.f);
        V launch(cos(a) * v, sin(a) * v + .51f, rnd(id + 795) * 6.21f + .71f);
        float end = (launch.y + sqrt(launch.y * launch.y + 19.62f * (center.y - r * .34f))) / 9.81f;
        float u = min(end, h);
        V p = center + launch * u - yaxis * (4.905f * u * u);
        if (h > end) {
            if (p.z > -9.18f || abs(p.x) > 13.15f || i % 2)
                continue;
            float t = h - end;
            p.y += max(0.f, t * (1.9f - 4.905f * t));
        }
        if (aftermath && h < end)
            continue;
        shard(p, id, r, i % 3 ? WHITE : BRONZE);
    }
}

// Crushed mortar and smaller chips collect below the larger fragments.
// The line of the pile stays clear of the centre of the processional road.
static void scree(float ts) {
    for (int i = 0; i < 44; i++) {
        int side = i < 22 ? -1 : 1;
        float dt = ts - moment(side) - 1.64f;
        if (dt <= 0)
            continue;
        auto heap = [&](int j, int k) {
            float x = (j - 22) * .57f, z = -15.64f + k * .455f;
            float f = sat(dt * 1.23f - .034f * k);
            float q = f * sat((13.f - abs(x)) * .68f) * sat((13 - k) * .33f) * sat(k * .93f);
            float h = -.015f + q * (.24f + .79f * (1 - k / 13.f) + .34f * rnd(j + 111 * k));
            return V(x, h, z);
        };
        for (int k = 0; k < 13; k++) {
            V a = heap(i, k), b = heap(i + 1, k), c = heap(i + 1, k + 1), d = heap(i, k + 1);
            tri(a, b, d, (i + k) % 3 ? GREY : STONE);
            tri(d, b, c, (i - k) % 2 ? GREY : STONE);
            if (dt > .26f)
                shard((a + b + c + d) * .25f, i * 13 + k, .18f * rnd(419 * i + 6 * k), STONE);
        }
    }
}
static void returns() {
    for (float side : {-1.f, 1.f}) {
        for (int k = 0; k < 6; k++) {
            float l = 4.49f - .53f * k;
            box({12.f * side, 10.705f + .89f * k, -16.14f - l * .5f}, {1.32f, .887f, l},
                k % 2 ? STONE : GREY);
        }
    }
}
static void damage(float time, bool aftermath) {
    returns();
    scree(time);
    for (int i = 0; i < 17; i++)
        for (int k = 0; k < 12; k++)
            block(time, i, k);
    for (int s : {-1, 1})
        fragments(time, s, aftermath);
}

static void rubble() {
    damage(79, true);
}

// Fast pale limestone jets at the break, then much slower banks of dust
// along the paving as the heavy masonry lands.
static void dust(float ts, int side) {
    float dt = ts - moment(side);
    if (dt < 0)
        return;
    V center = breach(side);
    for (int i = 0; i < 87; i++) {
        int id = i + side * 374;
        float age = dt - .28f * rnd(id + 3);
        if (age < 0)
            continue;
        float a = TAU * rnd(id + 7), v = 2.01f + 8.019f * rnd(id + 33), d = 1 - expf(-1.67f * age);
        V p = center + V(cos(a), sin(a) * .75f, .63f * rnd(id + 168)) * d * v;
        p.y -= age * age * 1.06f;
        float r = .29f + 1.92f * d + age * .63f;
        float alpha = (.44f + .55f * rnd(id + 29)) * pulse(age, 1.03f);
        V col = glm::mix(V(128, 102, 83), V(246, 231, 195), .12f + .78f * rnd(id + 28));
        clouds.push_back({p, r, alpha, col});
    }
    for (int i = 0; i < 52; i++) {
        int id = i + side * 924;
        float age = dt - 1.62f - .81f * rnd(id + 141);
        if (age < 0)
            continue;
        float f = 1 - expf(-2.54f * age);
        V p(center.x + 9.51f * (rnd(id + 132) - .5f), .25f + 2.82f * f * rnd(id + 31),
            -12.49f + 5.36f * f * rnd(id + 37));
        clouds.push_back(
            {p, .29f + f * 2.79f, .53f * pulse(age, .76f), glm::mix(V(145, 131, 106), pulp, rnd(id + 33))});
    }
}

static void cut(float ts) {
    float u = sat((ts - 69.5f) / 4.5f), w = ramp((ts - 70.54f) / 2.68f);
    float j = .42f * pulse(ts - 69.85f, 6) + pulse(ts - first, 4) + pulse(ts - second, 3.5f) +
              .19f * pulse(ts - 72.8f, 1.42f);
    float v = ts - 69.5f;
    V e(-23.7f + 15.45f * u, 4.71f - 3.67f * w, 5.4f - 6.1f * u);
    V target(-5.29f + 11.55f * ramp((ts - 70.43f) / 1.57f), 13.94f - 10.17f * ramp((ts - 71.82f) / 2.09f),
             -15.3f);
    target += j * V(.74f * sin(31 * v), .71f * cos(42 * v), .42f * sin(13 * v));
    camera(e, target, 30.51f - 6.37f * w, 54, length(e - target) + .8f, 64, {.214f, .123f, .178f});
    roll(-.043f - .029f * w + .031f * j * sin(27 * v));
    sun = normalize(V(-.82, .84, .32));
    lightX = normalize(cross(yaxis, sun));
    lightY = cross(sun, lightX);
    flash = 1.42f * pulse(ts - 69.85f, 24) + .82f * pulse(ts - first, 16) + .62f * pulse(ts - second, 17);
    shutter = .39f * j;
    glare = 1 + .81f * j;
    port::floor();
    civ::doors(1);
    civ::city(1);
    damage(ts, false);
    for (int side : {-1, 1})
        dust(ts, side);
}
} // namespace collapse
