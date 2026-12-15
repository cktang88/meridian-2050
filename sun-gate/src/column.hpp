#pragma once
#include "harbour.hpp"

// Three views of the same company on the quay. Forward is +X. Keep the camera
// on the +Z side even when it travels from ahead of the men to behind them.
namespace column {
using namespace press;

V mark(int rank, int file, float x) {
    int k = 10 * rank + file;
    return V(x - 1.37f * rank + .11f * (rnd(k + 370) - .5f), .006f,
             4.34f - .964f * file + .082f * (rnd(k + 213) - .5f));
}

void paving(float center) {
    // Pin the paving marks to the quay through the travelling shot.
    V saved = aim;
    aim.x = center;
    port::floor();
    aim = saved;
}

// A small articulated figure for the groups beyond the foreground file.
// +X forward, +Z first foot at phase π/2, two steps per 1.34 m, like brit::man.
void distant(int seed, float phase) {
    auto gait = mocap::sample(phase - .5f * PI);
    V hip = gait.hips;
    V breast = hip + V(.027f, .447f, gait.roll * .34f);
    V hat = breast + V(.017f, .297f + .025f * rnd(seed + 7), -.013f);
    // Interpolated corners make a belted coat with a flared skirt.
    auto corner = [](V c, int k, float x, float z) {
        return c + V(((k + 1) & 2) ? -x : x, 0, (k & 2) ? z : -z);
    };
    for (int k = 0; k < 4; k++) {
        V a = corner(hip, k, .119f, .147f), b = corner(hip, k + 1, .119f, .147f);
        auto edge = [&](int i) { return corner(hip + V(-.067f, -.249f, 0), i, .178f, .216f); };
        quad(edge(k), edge(k + 1), b, a, RED);
        quad(a, b, corner(breast, k + 1, .144f, .2f), corner(breast, k, .144f, .2f), RED);
    }
    quad(corner(breast, 0, .144f, .2f), corner(breast, 1, .144f, .2f), corner(breast, 2, .144f, .2f),
         corner(breast, 3, .144f, .2f), RED);
    cone(breast, hat, .086f, .129f, SKIN, 5);
    rod(hat - V(.078f, .163f, 0), hat - V(.084f, .014f, 0), .094f, INK, 4);
    // A dark cocked hat against the moving mass of scarlet.
    V front = hat + V(.251f, .038f, 0), backA = hat + V(-.148f, .034f, .255f),
      backB = hat + V(-.148f, .034f, -.255f);
    tri(front, backA, backB, INK);
    for (auto [a, b] : {std::pair{front, backA}, std::pair{backA, backB}, std::pair{backB, front}})
        quad(a, b, b - V(0, .079f, 0), a - V(0, .079f, 0), INK);
    cone(hat, hat + V(0, .115f, 0), .14f, .08f, INK, 5);
    for (float side : {1.f, -1.f}) {
        auto leg = gait.leg(side);
        cone(leg.hip, leg.knee, .116f, .091f, LINEN, 4);
        cone(leg.knee, leg.ankle, .091f, .065f, WHITE, 4);
        {
            Scope foot(leg.ankle);
            rotate(leg.pitch, V(0, 0, 1));
            box({.035f, -.070f, 0}, {.268f, .113f, .132f}, INK);
        }
        // Bright diagonal bands remain legible from the high camera.
        for (float s : {1.f, -1.f}) {
            V a = hip + V(.125f * side, .012f, .127f * s), b = breast + V(.151f * side, 0, -.115f * s);
            V d(0, 0, .035f);
            quad(a - d, b - d, b + d, a + d, WHITE);
        }
        V shoulder = breast + V(side * .02f, -.026f, side * .201f);
        V hand = hip + (side > 0 ? V(.221f, .061f, .205f) : V(-gait.swing * .25f, -.137f, -.25f));
        V elbow = glm::mix(shoulder, hand, .55f) + V(-.087f, -.036f, .044f * side);
        cone(shoulder, elbow, .102f, .079f, RED, 4);
        cone(elbow, hand, .079f, .058f, RED, 4);
        rod(hand, hand + V(0, .106f, 0), .084f, NAVY, 3);
        if (side > 0)
            rod(hand + V(.062f, -.22f, 0), hand + V(-.44f + .033f * sin(phase), 1.39f, -.038f), .024f, WOOD,
                3);
    }
}

void harbourStones() {
    // Divide the quay into small blocks so that the steep camera never
    // projects a single near-plane polygon across the far ranks.
    for (int i = 0; i < 24; ++i)
        for (int j = -45; j < 45; ++j) {
            V p(-45.f + 3.5f * i, 0, 2.8f * j);
            V x(3.5f, 0, 0), z(0, 0, 2.8f);
            quad(p, p + x, p + x + z, p + z, GREY);
            V q = p + V(.015f, .005f, .015f);
            x.x -= .03f;
            z.z -= .03f;
            int ink = rnd(i * 173 + j) < .07f ? WHITE : STONE;
            quad(q, q + x, q + x + z, q + z, ink);
        }
    for (int j = -20; j <= 20; ++j) {
        box({-44.5f, -1.87f, j * 6.f}, {1.f, 4.13f, 5.992f}, GREY);
        box({-44.5f, .42f, j * 6.f + 3.f}, {1.07f, 1.49f, 1.04f}, GREY);
        box({-44.5f, 1.21f, j * 6.f + 3.f}, {1.29f, .17f, 1.33f}, STONE);
    }
}

void fleet() {
    ocean::water(false, {-45, -2, 0});
    // A landing boat is only a few pixels wide in the low shot. The high
    // angle reveals its crew and the smaller boats behind the company.
    for (int i = -5; i <= 4; ++i) {
        float yaw = -.57f + .39f * rnd(i + 145);
        float drift = 1.03f * (t - 119);
        V anchor(-69.f - 21.f * rnd(i + 15) + drift * cos(yaw), -2.f + .11f * sin(t * 1.9f + i),
                 i * 15.7f - drift * sin(yaw));
        Scope skiff(anchor, yaw, 1.19f);
        rotate(.073f * sin(t * 1.28f + i), V(1, 0, 0));
        sea::skiff();
        V staff(-3.37f, 3.39f, 0);
        rod({-3.37f, .59f, 0}, staff, .037f, WOOD, 4);
        sea::ensign(staff, 2.22f, 1);
    }
    for (int i = 0; i < 8; ++i) {
        V p(-174 - 58 * (i % 3) + .22f * (t - 119), -2 + .24f * sin(t * 1.34f + 5 * i),
            -35 - 43 * i + 3 * rnd(i));
        Scope vessel(p, -.66f + .4f * rnd(i + 491));
        rotate(.018f * sin(1.3f * t + i), V(1, 0, 0));
        sea::ship(i % 3 ? 0 : 1);
    }
}

// Flat painted side profiles read as a line of dark carriages against the sea.
// These are theatrical scenery, drawn on top of two wheels.
void silhouette(int seed) {
    V shape[] = {{-1.97, .27, 0}, {-1.33, .23, 0}, {1.04, .61, 0},  {1.31, .83, 0}, {2.45, 1.01, 0},
                 {2.47, 1.39, 0}, {1.77, 1.35, 0}, {-.54, 1.07, 0}, {-.86, .76, 0}};
    for (float s : {-1.f, 1.f}) {
        V offset(0, 0, s * .33f);
        for (int j = 0; j < 9; ++j) {
            int next = (j + 1) % 9;
            tri(V(-.15, .76, 0) + offset, shape[j] + offset, shape[next] + offset, INK);
            if (s > 0)
                quad(shape[j] + offset, shape[next] + offset, shape[next] - offset, shape[j] - offset, INK);
        }
        V hub(0, .79f, s * .67f);
        auto spoke = [&](int i) {
            float a = i * TAU / 20 + seed;
            return V(cos(a), sin(a), 0);
        };
        for (int j = 0; j < 20; j++) {
            V a = spoke(j), b = spoke(j + 1), depth(0, 0, .085f);
            quad(hub + .79f * a, hub + .79f * b, hub + .675f * b, hub + .675f * a, WOOD);
            quad(hub + .79f * a, hub + .79f * b, hub + .79f * b - depth, hub + .79f * a - depth, INK);
            if ((j & 1) == 0)
                rod(hub, hub + .69f * a, .034f, WOOD, 3);
        }
        ball(hub, V(.164f, .164f, .14f), BRONZE, 5);
    }
}

void mass(float x) {
    // Five companies across and three deep. The first company is drawn by
    // the close-cast routine. Leave bands of light between the other blocks.
    for (int file = -2; file <= 2; ++file)
        for (int depth = 0; depth < 3; ++depth) {
            if (!depth && !file)
                continue;
            int unit = 3 * (file + 2) + depth;
            float z = 15.4f * file;
            float base = x - depth * 12.1f - abs(file) * 2.15f;
            if (depth == 2)
                base += abs(file) * 1.94f;
            for (int row = 0; row < 8; ++row)
                for (int j = 0; j < 10; ++j) {
                    int k = 510 + unit * 100 + row * 10 + j;
                    float h = .967f + .061f * rnd(k);
                    V p(base - 1.28f * row + .102f * rnd(k + 56), .006f,
                        z + (j - 4.5f) * .91f + .048f * rnd(k + 22));
                    Scope actor(p, 0, h);
                    float phase = mocap::phase((x + 9.f) / h, 1.34f) + .5f * PI + .71f * (rnd(k + 37) - .5f);
                    distant(k, phase);
                    if ((row == 1 && j == 6) || (row == 6 && j == 2)) {
                        Scope standard({.061f, .012f * sin(phase * 2), .19f}, -.48f + .11f * rnd(k + 997),
                                       1.29f);
                        brit::colours(1, V(.113, 1.01, 0), V(.097, 1.54, .01), 0, t * 4.9f + .87f * unit);
                    }
                }
            for (int i = 0; i < 4; i++) {
                float age = mocap::wrap(t * .27f + rnd(53 * i + unit + 11));
                V dust(base - 8 * rnd(74 * i + unit) + age, .31f + .85f * age,
                       z + 10 * rnd(i * 133 + unit) - 5);
                clouds.push_back({dust, 1.7f + 3.f * age, .22f * sin(PI * age), V(236, 212, 174)});
            }
        }
    for (int j = -2; j < 2; ++j)
        for (int i = 0; i < 4; ++i) {
            V p(-12.06f - 7.27f * i, .01f, 15.4f * (j + .5f));
            Scope wagon(p, -.09f + .139f * rnd(i + 9 * j), 1.14f);
            silhouette(j * 16 + i);
        }
    for (int i = 0; i < 53; i++) {
        float age = mocap::wrap(t * .143f + rnd(i + 602));
        V wisp(-21.f + 12.f * rnd(i + 1332), .32f + 3.62f * age, (i % 2 ? 7.5f : -7.5f) - age * .92f);
        clouds.push_back({wisp, .81f + 2.33f * age, .21f * sin(PI * age), V(225, 211, 181)});
    }
    // Two layers of ash beyond the flags, and veils of sea smoke.
    for (int i = 0; i < 104; i++) {
        float age = mocap::wrap(t * .073f + rnd(i + 223));
        float z = 112.f * (rnd(i + 78) - .5f);
        bool pale = i % 3 == 0;
        V drift(-48.f - 27.f * rnd(i + 441) + 4.f * age, 1.f + 7.9f * age * age, z - 9 * age);
        V smoke = pale ? V(229, 214, 184) : V(81, 81, 77);
        clouds.push_back({drift, 3.4f + 11.f * age, (pale ? .29f : .24f) * sin(PI * age), smoke});
    }
}

void cut(float time) {
    bool close = time < 82, wide = !close && time < 123;
    float u = close ? (time - 74) / 8 : wide ? (time - 119) / 4 : (time - 126) / 4;
    // The opening foley marks a footfall every half-second. One complete
    // 1.34 m stride per second keeps the nearest boots on those beats.
    float x = close ? -13 + 1.34f * (time - 82) : wide ? -9 + 4 * u : -5;
    V lead = mark(0, 0, x);

    if (close) {
        // Let the audience hear the boots on the paving stones before
        // the swinging crane reveals the face of the first man in the column.
        float a = ramp((u - .105f) / .745f);
        V pos = lead + V(.89f + 1.12f * a, .158f + 1.21f * a, 1.64f + .73f * a - .31f * u);
        V target = lead + V(-.056f + .24f * a, .24f + 1.29f * a, -.048f - .17f * a);
        camera(pos, target, 47 + 10 * u, 7, 2.65f, 5.6f, {.42, .169, .18});
        aperture = 1;
        roll(.012f * sin(u * PI));
        paving(-18);
    } else if (wide) {
        bool high = time >= 121.4f;
        if (!high) {
            // In a low three-quarter view the company momentarily eclipses the sea.
            float a = (time - 119) / 2.4f;
            V pos(4.21f + .38f * a, 1.39f + 2.75f * a, 14.3f - 2.79f * a);
            camera(pos, {x - 2.69f, 3.19f - 1.03f * a, .35f}, 29, 44, 20, 129, {.44, .208, .154});
        } else {
            // An abrupt cut reveals the full column and the waterfront behind it.
            float a = (time - 121.4f) / 1.6f;
            V pos(26.f - 2.35f * a, 21.f + 4.24f * a, 22.f + 2.f * a);
            camera(pos, {-20.21f, .64f, 4.24f}, 23, 89, 46, 128, {.44, .208, .154});
        }
        aperture = 0;
        dusk = .61f;
        glare = .39f;
        harbourStones();
        fleet();
        mass(x);
    } else {
        // Cross behind the shoulders. The long diagonal disappears in a wave
        // of light, then the smoke comes back toward the lens.
        float shock = max(0.f, time - 129);
        float pulse = sin(23 * shock) * std::exp(-6 * shock);
        V pos = lead + V(-2.74f + .48f * u, 1.71f + .52f * u + .13f * pulse, 1.98f + .62f * u);
        camera(pos, lead + V(.65f, 1.42f + .075f * pulse, -1.55f), 37, 9, 4.32f, 10, {.74, .142, .18});
        roll(-.024f * u + .032f * pulse);
        aperture = .72f;
        paving(-5);
        civ::city(0);
        for (int row = 0; row < 3; ++row)
            for (int i = -5; i <= 5; ++i) {
                float z = !row && !i ? .32f : i * 1.1f;
                Scope distant({4 + 1.32f * row, 0, z}, 0, 1 - .037f * rnd(i + 32 * row));
                aster::guardian(row ? 0 : 1, i > 0 ? 1000 + i : i, 2, 0, 0);
            }
    }

    for (int rank = 0; rank < (wide ? 8 : close ? 6 : 2); ++rank)
        for (int file = 0; file < 10; ++file) {
            int k = 10 * rank + file;
            float h = k ? .979f + .042f * rnd(k + 73) : 1.f;
            V origin = mark(rank, file, x);
            float distance = close ? 1.34f * (time - 74) : x + 9;
            float phase = mocap::phase(distance / h, 1.34f) + .5f * PI;
            if (k)
                phase += .49f * (rnd(k + 762) - .5f);
            bool bearer = rank == 2 && (file == 2 || file == 8);
            int lod = wide                                            ? (rank < 2 ? 1 : 0)
                      : (k == 0 || (!close && rank == 0 && file < 3)) ? 3
                      : (rank + file < 4 || bearer)                   ? 2
                                                                      : (rank + file < 8 ? 1 : 0);
            if (close || wide) {
                // A short curl of displaced grit hangs at the previous footfall.
                float born = mocap::wrap((phase - PI * .5f) / PI);
                V grit = origin + V((.232f - born * .5f) * 1.34f * h, .09f * born, .04f);
                clouds.push_back({grit, .11f + .35f * born, sin(PI * born) * .28f, V(237, 206, 157)});
                Scope actor(origin, 0, h);
                brit::man(lod, k, bearer ? 4 : 0, phase, 0);
            } else {
                float age = time - 129 - file * .012f;
                float cue =
                    rank ? 0.f : ramp((time - 126.45f - rnd(k) * .27f) / 1.25f) - .105f * ramp(age / .10f);
                Scope actor(origin, 0, h);
                brit::man(lod, k, 1, 0, cue);
                if (rank || age < 0)
                    continue;
                V source = origin + h * V(1.79, 1.43, .085);
                if (age < .17f)
                    clouds.push_back({source, .86f + age, 1.82f * (1 - age / .17f), V(255, 244, 161)});
                for (int j = 0; j < 13; ++j) {
                    int seed = 100 * k + j;
                    float a = TAU * rnd(seed + 589);
                    float r = .12f + age * (.29f + .78f * rnd(seed + 17));
                    V curl(r * cos(a) + .62f * age, .49f * age + sin(a) * r, r * sin(a * 3));
                    clouds.push_back(
                        {source + curl, .27f + age * (1.06f + rnd(seed)), .74f - age * .32f, pulp});
                }
            }
        }
    if (!close && !wide) {
        flash = time < 129.f ? 0.f : 1.22f * sat(1 - (time - 129.f) / .14f);
        float bloom = ramp((time - 129.15f) / .85f);
        if (bloom > 0)
            for (int i = 0; i < 12; ++i) {
                V drift = V(-4.12f - 2.8f * bloom + .43f * rnd(i + 320), .62f + 2.f * rnd(i + 91),
                            4.28f + .4f * cos(3 * bloom + i) - .41f * i);
                clouds.push_back({drift, 1.1f + 1.6f * bloom, .43f * bloom, pulp});
            }
    }
}
} // namespace column
