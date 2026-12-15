#pragma once
#include <glm/gtc/quaternion.hpp>
// Individual timing for motion through the break in the line.
namespace quay {
using namespace press;
using aster::X;
using aster::Y;
using aster::Z;
float g(float u, float a, float b) {
    return ramp((u - a) / (b - a));
}
void formation(float u, int n, int depth, bool pressIn) {
    for (int j = 0; j < depth; j++)
        for (int i = -n; i <= n; i++) {
            if (!j && !i)
                continue;
            int k = 1322 + i + 37 * j;
            float q = u - .089f * i - .21f * j - .09f * rnd(k);
            float pulse = g(q, .55, 1.02) * (1 - g(q, 1.05, 1.67));
            float run = 1.01f * max(0.f, q - 2.45f) * float(pressIn);
            float lift = sin(PI * g(q, 1.63, 2.67));
            float h = battle::height(k);
            V p(4 + 1.19 * j + .07f * rnd(k) - run, .012, i * .993 + .041 * sin(q * 3.f) + .034 * j);
            if (!battle::visible(p, 1.35))
                continue;
            float dist = length(eye - p);
            if (dist < 1.45f)
                continue;
            Scope base(p, -.17f * lift + .065f * sin(q * 4.f + i), h);
            aster::guardian(dist < 3.6 ? 2
                            : dist < 6 ? 1
                                       : 0,
                            k, run > 0 ? 1 : 2, mocap::phase(run / h, 1.34f) + .37f * rnd(k + 5),
                            .88f * pulse + .12f * lift);
            if (j == 2 && i % 5 == 2)
                battle::banner({0, 0, .44}, k);
        }
}
void shield(float u) {
    // Reconstruct the final camera-space prop as a free object in world
    // space. Its original carrier stays on the ground in the background.
    int id = battle::district(0, -1);
    float size = battle::height(id);
    M held(1);
    {
        float save = t;
        t = 134.f - 1.f / 24.f;
        Scope fallen({4.06f, .009f, -1.017f}, 0, size);
        aster::releasedDisk = &held;
        aster::guardian(1, id, 7, 0, 1);
        aster::releasedDisk = nullptr;
        t = save;
    }
    V origin = held[3];
    float slide = 2.56f * (1 - powf(1 - sat(u / 2.68f), 1.66f));
    float a = g(u, .21f, 2.51f);
    float lean = .55f + .28f * sin(u * 5.4f) * (1 - a) + 1.021f * a;
    float bounce = max(0.f, (u - .48f) * (.88f - u) * 3.4f) + max(0.f, (u - .88f) * (1.13f - u) * 4.54f);
    V p = origin + V(-.81f * slide, 0, .52f * slide);
    float life = g(u, 0, .48f);
    glm::quat initial = glm::quat_cast(glm::mat3(held) / size);
    glm::quat spin = glm::angleAxis(1.07f + u * .37f + a * a * 16.f, Y) * glm::angleAxis(-lean, Z) *
                     glm::angleAxis(slide / .405f, X);
    glm::quat rotation = glm::slerp(initial, spin, g(u, 0, .67f));
    float vertical = abs((rotation * X).y);
    float rim = (.40f * sqrt(max(.0f, 1.f - vertical * vertical)) + .033f * vertical) * size + .014f;
    p.y = glm::mix(origin.y, rim, life) + .079f * sin(PI * life) + bounce;
    V target = p + Y * (.061f + .024f * life);
    camera(target + V(-.04f - .78f * life, .32f - .14f * sin(u * 1.21), 2.38f - .16f * u), target,
           42 + 6 * g(u, 1, 3), 6, 3.5, 8, {.42, .24, .24});
    roll(-.08f * cos(u * 1.61));
    quiet::key({-.8, .42, .54});
    aperture = .57;
    focus = length(eye - p) - .11f;
    battle::street(false);
    {
        Scope rimDraw(p, 0, size);
        model *= glm::mat4_cast(rotation);
        aster::disk(V(0), 2, 0, false);
        rod({.052f, -.16, 0}, {.052f, .16, 0}, .023f, WOOD, 9);
    }
    for (int i = -7; i < -1; i++) {
        V c(4.03, .009, i * 1.017);
        if (!battle::visible(c))
            continue;
        Scope crowd(c, .08 * sin(u * 3 + i));
        aster::guardian(1, battle::district(0, i), 2, 0, .11 + .05 * sin(u * 4 + i));
    }
    for (float cue : {.48f, .88f, 1.13f, 2.31f}) {
        battle::puff({p.x + .73 * (u - cue), .03, p.z - .33f * (u - cue)}, (u - cue) * 1.67f, .42f, 7);
        battle::quake(t - u + cue, .42f);
    }
    battle::dust(.37);
    battle::embers(.17);
}
void file(float u) {
    // A gap opens. Feet slide back before the men behind can see the gap.
    bool close = u < 1.48f;
    if (close) {
        camera({-4.75 + u * .39, .19 + .21 * u, -2.48 - u * 1.37}, {-4.87, .36 + .32 * u, -1.12 - u * .83},
               37, 6, 3, 10);
        roll(.073f - .12f * u);
        aperture = .66;
    } else {
        camera({1.11 - .48 * u, 1.11 + .35 * u, 5.71 - 1.69 * u}, {-5.1f, 1.46f, -.53f - 1.02f * u},
               43 + u * 3, 12, 6, 16, {.65, .19, .23});
        roll(-.09f + .042f * u);
        aperture = .49f;
    }
    quiet::key({.88f, .59f, .46f});
    port::floor();
    for (int j = 0; j < 4; j++)
        for (int i = -12; i <= 6; i++) {
            int k = i + 37 * j + 207;
            float walk = 1.16f * min(1.f, max(0.f, u + .048f * i + .08f * rnd(k)));
            float beat = u - 2.15f + .131f * i;
            float heave = g(beat, -.13f, .02f) * (1 - g(beat, .03f, .61f));
            V p(-6.11f - j * 1.38f + walk - .09f * heave, .01, i * 1.06f + .06f * rnd(k * 7));
            if (length(p - eye) < .96 || !battle::visible(p))
                continue;
            float h = battle::height(k);
            {
                Scope crowd(p, -.097 * h + .04f * rnd(k * 4), h);
                brit::man(length(p - eye) < 3.1f ? 2
                          : !j                   ? 1
                                                 : 0,
                          k, close ? 0 : 1, mocap::phase(walk / h, 1.34f) + PI * .5f + .28f * rnd(k),
                          !j ? 1 - .17f * heave : .24);
            }
            if (!j && !close) {
                V s = p + V(1.75f, 1.42f, .16f);
                if (beat > 0 && beat < .135) {
                    clouds.push_back({s, .27f + beat * 3, 2.68f * (1 - beat / .135f), {255, 233, 124}});
                    flash += .21f * (1 - beat / .135f);
                }
                battle::puff(s, beat * .77f, 1.09f, 7, {255, 248, 220});
            }
            if (close)
                battle::puff(p + V(.13, 0, .2), u - .36f - .14f * i, .3f, 4);
        }
    battle::quake(t - u + 2.49, .77);
    battle::dust(.48f);
}
void roman(float u) {
    dusk = .41f;
    quiet::key({-.71, .44, .43});
    bool breath = u < 0;
    if (breath || u > 8) {
        float a = breath ? g(u, -2.77, -.4) : g(u, 9, 12.88);
        V target(3.98, 1.755f - .021f * a, .02);
        camera(target + V(-1.67 + .37 * a, .12 - .17 * a, 1.31 - .61 * a), target, 65 + 3 * a, 4, 2.65, 5,
               {.735, .183, .15});
        roll((breath ? .026f : -.14f) * (1 - a));
        aperture = .84f;
        focus = length(eye - target) - .137f;
        chiefs::man(false, {4, .01, 0}, 0, 0, 0, (breath ? .52f * (1 - a) : -.42f + 1.57f * a),
                    breath ? .07f - .19f * a : .22f - .39f * a,
                    breath ? .06f + sin(PI * a) * .14f : .87f * g(u, 11.3, 11.88));
        if (!breath) {
            battle::quake(t - u + 9.28);
            battle::shards({3.57, 1.59, .16}, (u - 9.28f) * 1.5, .56);
        }
        formation(u, 6, 2, false);
    } else {
        V target(3.92f, 1.36f, .02f);
        if (u < 2.08f) {
            camera({2.17 + .67 * u, 1.75 + .14 * u, 1.38 - .19 * u}, target + Y * .22f, 55, 5, 3, 8);
            aperture = .84;
            roll(-.053f + .032f * sin(6 * u));
        } else if (u < 4.12f) {
            camera({1.29f, .42f + .25f * (u - 2), 4.76f - 1.97f * (u - 2)}, target - X * .25f, 32 + u * 3, 12,
                   5, 12);
            roll(.076f - .024f * u);
        } else {
            float a = g(u, 4.12, 7.99);
            camera(V(1.47f - 1.63f * a, .41f + 6.56f * a, -5.72f - 1.9f * a),
                   {4.01 - 2.11 * a, 1.37 - .33 * a, -1.87 + .96 * a}, 29, 23, 9, 25);
            roll(.166 * (1 - a));
            battle::pickets(-4.89, 3, false);
        }
        battle::street(u > 4.12f);
        float pulse = g(u, .41f, .83f) * (1 - g(u, .84f, 1.78f));
        chiefs::man(false, {4, .01, 0}, 0, 2, 0, .32f * sin(u * 2), .19f * pulse,
                    .82f * g(u, 1.42, 2.15) * (1 - g(u, 2.16, 3.7)), .76f * pulse);
        formation(u < 4.12 ? u : u - 2.95f, 9, u > 4 ? 4 : 2, false);
        if (u > 4.12f) {
            // The second file steps into the open lane and absorbs the recoil.
            for (int i = -7; i <= 7; i++) {
                float q = u - 4.21f - .12f * abs(i);
                float w = g(q, 0, 1.4f);
                V foot(4.02f - 1.24f * w, .01f, i * 1.033f + .46f);
                if (!battle::visible(foot))
                    continue;
                Scope man(foot, -.24f + .21f * w);
                if (w < .98f)
                    aster::guardian(1, 2027 + i, 1, 1.24f * w * TAU / 1.34f, 0);
                else
                    aster::guardian(1, 2027 + i, 2, 0, .46f * g(q, 1.46, 1.89) * (1 - g(q, 1.93, 2.43)));
            }
        }
        battle::quake(t - u + .71, .68);
        for (int i = 0; i < 11; i++)
            battle::shards({3.29, 1.18 + .21 * sin(i * 4), i - 5.f}, (u - .48f - .064f * i) * 2, .42);
    }
    battle::dust(.34f);
    battle::embers(.45f);
}
void cut(float seconds) {
    dusk = .46;
    if (seconds < 111)
        roman(seconds - 111);
    else if (seconds < 112) {
        t = 129.f + seconds - 111;
        column::cut(t);
    } else if (seconds < 115) {
        t = 130.f + seconds - 111;
        battle::queue(t);
    } else if (seconds < 118)
        shield(seconds - 115);
    else if (seconds < 122)
        file(seconds - 118);
    else if (seconds < 130)
        roman(seconds - 122);
    else
        roman(seconds - 149);
}
} // namespace quay
