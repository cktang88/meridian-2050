#pragma once
#include "harbour.hpp"
namespace battle {
using namespace press;
using namespace aster;
// Block the front ranks on the same X axis across all lenses.
void puff(V p, float age, float strength, int count, V shade = pulp) {
    if (age < 0 || age > 1)
        return;
    for (int i = 0; i < count; i++) {
        float a = TAU * rnd(i + 71);
        float r = .08f + age * rnd(i + .0f + 391);
        V l =
            p + strength * V((.64 + cos(a) * r) * age, (sin(a) * r + .51) * age, .8f * r * (rnd(i + 2) - .5));
        clouds.push_back(
            {l, strength * (.21f + age * .62f) * (.55f + .93f * rnd(i + 669)), (1 - age) * .86f, shade});
    }
}
void dust(float h = 1) {
    for (int i = 0; i < 80; i++) {
        float a = fmodf(t * .32f + rnd(i), 1);
        V p = V(aim.x - 12 + 20 * rnd(i * 3) + 4 * a, 1.07 * a, 9 - 22 * rnd(i - 2));
        clouds.push_back({p, .73f + a * 1.7f, h * .28f * sin(a * PI), V(244, 212, 157)});
    }
}
void shards(V p, float age, float size) {
    if (age < 0 || age > 1)
        return;
    for (int i = 0; i < 70; i++) {
        float a = TAU * rnd(i + 33);
        V v(size * cos(a), size * sin(a), size * (rnd(i) - .37f));
        float u = age * rnd(i + 97);
        V q = p + v * u - .69f * age * age * Y;
        tri(q, q - v * .093f + .007f * X, q - .007f * Y, i % 4 == 0 ? WHITE : GLOW);
    }
    puff(p, age, .22, 6, V(255, 196, 87));
    flash += .41f * sat(1 - age * 4.6f);
}
void banner(V p, int num) {
    Scope s(p);
    rod(V(0), 3.38f * Y, .031, BRONZE);
    ball(3.39f * Y, V(.065, .121, .065), GOLD);
    rod(V(.01, 3.1, -.31), V(.01, 3.1, .31), .021, GOLD);
    for (int i = 0; i < 14; i++) {
        auto strip = [&](int j, float z) {
            float v = j / 14.f;
            return V(.53 * v + .12 * sin(v * 6 - t * 4 + num), 3.09 - .99 * v, z + .066 * sin(v * 4 - t * 4));
        };
        quad(strip(i, -.29), strip(i, .29), strip(i + 1, .29), strip(i + 1, -.29),
             i == 12 || i == 1 ? GOLD : RED);
    }
}
using flight::beat;
float jab(float at, float preparation, float tail) {
    return beat(at - preparation, at) * (1 - beat(at, at + tail));
}
void quake(float at, float strength = 1.f) {
    float d = t - at;
    if (d < 0 || d > 1.7f)
        return;
    float f = strength * std::exp(-6.1f * d);
    eye += V(.031f * sin(57 * d), .062f * sin(37 * d), .016f * sin(12 * d)) * f;
    roll(f * .059f * sin(41 * d));
    shutter = max(shutter, .76f * f);
}
V slide(V a, V b, float u) {
    return glm::mix(a, b, u);
}
bool visible(V p, float radius = 1.5) {
    V screen = project(p + Y * .96f);
    return screen.z > -radius && abs(screen.x) < radius + max(0.f, screen.z) * (W * .5f / focal) &&
           abs(screen.y) < radius + max(0.f, screen.z) * (H * .5f / focal);
}
void street(bool wide = false, bool debris = true) {
    if (wide)
        column::harbourStones();
    else
        port::floor();
    if (dir.x > .38f) {
        civ::city(wide ? 0 : -1);
        civ::doors(0);
    } else if (dir.z < -.17f) {
        civ::lod = 1;
        civ::stoa();
        if (debris)
            collapse::rubble();
        if (wide) {
            civ::pedestal();
            Scope s({-23, 7, -23}, -.56f, 15.8f);
            guardian(1, 0, 5, 0, 0);
        }
    }
    if (wide)
        port::mountains();
}
int district(int row, int i) {
    return (i > 0 ? 1000 : 1) + row * 37 + abs(i);
}
float gait(float metres, float stride, float size, float ofs = 0) {
    return mocap::phase(metres / size, stride) + ofs;
}
float height(int k) {
    return .95f + .061f * rnd(k * 435 + 5);
}
void formation(float front, int depth, int left, int right, int action, float progress, bool main,
               bool falling = false) {
    for (int row = 0; row < depth; row++)
        for (int i = left; i <= right; i++) {
            int k = district(row, i);
            float h = height(k), z = i * 1.017f;
            bool hero = !row && i == 0;
            if (hero && !main)
                continue;
            V p(front + 1.28f * row + .09f * rnd(k), .009f, hero ? .23f : z);
            float when = (!row && i == -1)      ? 132.65f
                         : (!row && i == 2)     ? 134.41f
                         : (row == 1 && i == 3) ? 138.55f
                         : (!row && i == -4)    ? 139.12f
                         : (!row && i == 5)     ? 133.87f
                         : (!row && i == -6)    ? 135.72f
                                                : 900;
            bool lost = falling && t >= when;
            if (lost)
                p.x = 4.06f + 1.28f * row;
            if (!visible(p, 1.6f))
                continue;
            float dist = length(p + Y - eye);
            int lod = dist < 3.7 && row == 0 ? 2 : dist < 8.9f && row <= 1 ? 1 : 0;
            if (dist < 1.2f && row > 0)
                continue;
            if (hero)
                h = 1;
            Scope a(p, 0, h);
            float recoil = falling ? (jab(131.28f + .068f * i + .12f * row, .058, .83) +
                                      jab(138.29f + .071f * i, .15, 1.1)) *
                                         .93f
                                   : 0;
            if (lost)
                guardian(lod, k, 7, 0, sat((t - when) / .83f));
            else
                guardian(lod, k, action, gait(progress, action == 3 ? 2.09 : 1.34, h, .56f * rnd(k * 73)),
                         recoil);
            if (!lost && row == 2 && (abs(i) == 4 || abs(i) == 8))
                banner({.29, 0, .33}, k);
        }
}
void pickets(float front, int rows, bool moving, int amt = 9) {
    for (int i = -amt; i <= amt; i++)
        for (int j = 0; j < rows; j++) {
            int k = 85 + i + 39 * j;
            float h = height(k);
            V p(front - 1.29f * j, .008, i * .959f);
            if (!visible(p))
                continue;
            Scope actor(p, 0, h);
            float ph = gait(front + 9.f, 1.34, h, .49 * rnd(k + 372) + PI * .5f);
            bool colour = j == 2 && abs(i) % 6 == 2;
            if (length(p - eye) > 18.f && !colour)
                column::distant(k, moving ? ph : 1.23f);
            else
                brit::man(length(p - eye) < 8 ? 1 : 0, k,
                          colour   ? 4
                          : moving ? 0
                                   : 1,
                          moving ? ph : 0, !moving && t >= 129);
        }
}
// The point of view turns from the last civilian to a motionless sentinel.
void watch(float at) {
    if (at < 110) {
        float a = beat(108.18, 109.7);
        V p(13.09, .01, 1.66);
        camera({12.67 + .37 * a, 1.33f, 3.44f}, {14.02, 1.31, .17}, 52 + 6 * a, 6, 4, 8);
        extras::childEmotion = {0, .41f, 0, .58f, 0, .1, .43, quiet::lid(at, 109.3)};
        extras::heldProp = quiet::brass;
        extras::kid({14.25, .01, .15}, .19f + .34f * a, 0, 0, .14f, true, .28f, 0);
        extras::heldProp = nullptr;
        {
            Scope actor(p);
            guardian(2, 0, 0, -.41f, .6f);
        }
        aperture = 1;
        focus = 3.54f;
        street();
    } else {
        float a = (t - 110) / 2;
        camera({-1.65f + a * 1.22f, 1.59f - .12f * a, 2.54f}, {-.09, 1.75, 0}, 72 + 17 * a, 2.42, 3.2, 7,
               {.325, .19, .192});
        quiet::key({-.79, .86, .48});
        aperture = .82;
        focus = length(eye - aim) - .075f;
        guardian(2, 0, 0, .97f * (1 - beat(110.19, 111.47)), beat(110.54, 111.7));
        dust(.17);
    }
}
void parade(float at) {
    float a = t - 112, front = 11.8f - 1.114f * a;
    if (at < 114.63f) {
        float u = a / 2.63f;
        camera({front - 2.96f, 1.51f - u * .74f, 7.85f - .78f * u}, {front + .18f, 1.15, 4 - u * 2},
               38 + 7 * u, 16, 4, 21, {.61, .13, .172});
        quiet::key({-.86, .44, .59});
        street(true);
        formation(front, 4, -8, 6, 1, 11.8f - front, true);
    } else if (at < 116.75f) {
        float u = (at - 114.63) / 2.12f;
        camera({front - 2.46f, .255f + 1.01f * u, -6.69f}, {front + .15f, 1.03f, -2.5f}, 31 + 17 * u, 12, 5,
               17, {.78, .21, .181});
        roll(.062f * (1 - u));
        quiet::key({-.69, .62, -.32});
        street(true);
        formation(front, 4, -6, 8, 1, 11.8f - front, true);
    } else {
        float u = (at - 116.75f) / 2.25f;
        camera({front - 5.f - 7.f * u, 2.16f + 6.51f * u, 4.7f + 13.5f * u}, {front + 2, 1.42, 0}, 25 + 6 * u,
               39, 14, 48);
        street(true);
        formation(front, 5, -8, 8, 1, 11.8f - front, true);
        pickets(-9.1f, 3, false);
    }
    dust(.33);
}
void breath() {
    float a = beat(123, 126);
    camera({2.39f + .714f * a, 1.664f, 1.61f - .44f * a}, {3.977, 1.735, .232}, 89 + 12 * a, 2, 2.14, 4,
           {.69, .16, .203});
    quiet::key({-.73, .49, .58});
    focus = length(eye - aim) - .121f;
    aperture = 1.14;
    {
        Scope s({4, .01, .23});
        guardian(2, 0, 2, 0, .08f * jab(124.3, .63, 1.3));
    }
    for (int i = 0; i < 5; i++) {
        Scope s({4, 0, -1 - i * 1.05});
        guardian(i ? 0 : 1, i + 1, 2, 0, 0);
    }
}

} // namespace battle
