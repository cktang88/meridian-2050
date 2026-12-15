#pragma once
#include "bridge.hpp"
#include "ferry.hpp"
#include "chiefs.hpp"
// The island lies west. Keep the masonry edge at x=0 and the city at x=24
// across all lenses, including the tight coverage shot from the galley's bow.
namespace channel {
using namespace press;
using aster::X;
using aster::Y;
using aster::Z;
using quay::g;
V turn(V p, float angle) {
    return {p.x * cos(angle) + p.z * sin(angle), p.y, p.z * cos(angle) - p.x * sin(angle)};
}
float bob(float u, float j = 0) {
    return .062f * sin(2.8f * u + j) + .039f * sin(1.5f * u + .55f * j);
}
void banks(bool broken = true, int detail = 0, bool include = true) {
    ocean::water(false, {24, 0, 0});
    bridge::land(detail);
    if (include)
        bridge::span(broken, detail);
    if (!detail)
        port::mountains();
}
void row(V p, float yaw, float time, int load = 0, int lod = 0, float shift = 0, float shipped = 0) {
    Scope boat(p + Y * bob(time, shift), yaw);
    rotate(.027f * sin(time * 2.6f + shift), X);
    rotate(.014f * cos(time * 2.f + shift), Z);
    ferry::boat(V(0), 0, time * 4.2f + shift, lod, load, shipped);
}
void foam(V root, float a, float h) {
    if (a < 0 || a > 1.4)
        return;
    for (int i = 0; i < 49; i++) {
        float r = rnd(i * 53 + 8), angle = i * 1.819f;
        float age = a - .12f * r;
        if (age < 0)
            continue;
        V speed(.23f * cos(angle), .58f + .83f * r, .23f * sin(angle));
        V p = root + (age * speed * 3.56f - age * age * Y * 4.91f) * h;
        if (p.y < -.01f)
            continue;
        V tail = p - (speed - Y * (age * 2.14f)) * (.35f * h * (1 - r));
        V dx(.047 * r * h, 0, .081 * r * h);
        tri(p, tail + dx, tail - dx, i % 3 == 1 ? STONE : GLOW);
        ball(p, {.024 * r, .052 * r, .034 * r}, WHITE, 4);
    }
    for (int i = 0; i < 68; i++) {
        V p(cos(i * .093f), 0, sin(i * .093f));
        V tangent(p.z, 0, -p.x);
        V q = root + p * (h * (.1f + rnd(i) * .085f + .91f * a));
        q.y = ocean::height(q) + .03f;
        tri(q, q + .15f * p * h * (1.4f - a), q + .102f * tangent, WHITE);
    }
    battle::puff(root, a, 1.36f * h, 8, {240, 226, 204});
}
void departing(float s) {
    float k = g(s, 34, 39);
    dusk = .17f;
    if (s < 39) {
        float x = 23.25f - 1.78f * (s - 34.f);
        V lead(x, bridge::height(x), 0);
        // Pull from his shoulder to reveal the sole route, the crews below it.
        camera(glm::mix(lead + V(-2.72, 1.65, 2.56), V(6.5, 14.8, 30), k),
               glm::mix(lead + V(-.06, 1.54, 0), V(12, 2.76, 2), k), 47.f - 19 * k, 37, 9 + 22 * k, 92,
               {.58, .16, .166});
        aperture = .6f * (1 - k);
        roll(-.057f * sin(k * PI));
        quiet::key({-.5, .69, .54});
        banks(false, k > .4f);
        float dist = 23.25f - x;
        chiefs::man(false, lead, 0, 1, mocap::phase(dist, 1.34f), .14, .04, 0, 0, k < .5 ? 2 : 1);
        for (int j = 1; j <= 17; j++)
            for (int i = -2; i <= 2; i++) {
                float at = x + j * 1.27f + .14f * rnd(37 * j + i);
                V p(at, bridge::height(at), i * .98);
                if (!battle::visible(p))
                    continue;
                Scope march(p, 0, .97);
                aster::guardian(j <= 3 && k < .31 ? 1 : 0, 1091 + j * 11 + i, 1,
                                mocap::phase(dist / .97, 1.34) + .47f * rnd(i + 7 * j), 0);
                if (i == 0 && j % 6 == 2)
                    battle::banner({.06, 0, .21}, j);
            }
        if (k > .24)
            row({12, 0, 7.71f + 1.4f * (s - 34)}, -PI * .5f, s);
    } else {
        float u = s - 39;
        V p(12, 0, 14.71 + 1.4 * u);
        bool close = u > 2.36;
        V captain = p + V(0, .48 + bob(s), 2.64);
        if (!close)
            camera(p + V(6.8 - 1.04 * u, 2.08 + .73 * u, 6.62 - 2.3 * u), p + V(0, 1, .28), 31, 18, 10, 51,
                   {.34, .195, .157});
        else
            camera(captain + V(2.81 - .39 * (u - 2), 1.57 + .09 * (u - 2), 1.32), captain + V(0, 1.68, 0),
                   55 + 4 * u, 6, 4.1, 10, {.39, .16, .19});
        roll(.023 * sin(3 * u));
        quiet::key({.59, .37, .66});
        aperture = close ? .98 : .12;
        banks(false, 0, !close);
        row(p, -PI / 2, s, 0, 1);
        float turn = g(u, 2.4, 4.6);
        chiefs::man(true, captain, 2.46f, 0, 0, -.54f + .89f * turn, -.26f + .49f * turn,
                    .21f * sin(turn * PI));
        if (!close)
            row(p + V(-7.1, 0, -1.76), -PI * .5f, s, 0, 0, 1.31);
    }
}
void orders(float s) {
    float u = s - 74;
    float j = g(u, 1.51, 3.73);
    V p(12, 0, 14 + .77 * u), cap = p + V(0, .48 + bob(s), 2.64);
    if (u < 1.86) {
        V target = p + V(0, 1.66, 3.84);
        camera(target + V(2.2 - .12 * u, .33, 1.27 - .63 * u), target, 41, 6, 4, 10);
        aperture = .67;
    } else if (u < 4.19) {
        camera(cap + V(-2.83 + .33 * u, 1.17 + .12 * j, 1.24), cap + V(0, 1.63, .02), 59, 6, 3.72, 9);
        aperture = .63;
        roll(-.061 + .096 * j);
    } else {
        float a = g(u, 4.19, 8);
        camera(p + V(-7.72 + 2.6 * a, 12.42 - 5.03 * a, 8.86 - 3.25 * a), p + V(1, 1, 2), 27 + 9 * a, 26, 18,
               54);
        roll(.12f - .27f * a);
    }
    dusk = .63;
    quiet::key({-.63, .39, .64});
    banks(false, 0, u >= 4.19);
    row(p, -PI / 2, s, 0, 1);
    chiefs::man(true, cap, 1.03, 10, 0, -.49 + .84 * j, -.13f, .94f * sin(PI * j), j * (1 - g(u, 4, 6)));
    if (u >= 4.19) {
        row(p + V(7.13, 0, 3.2), -PI * .5, s, 0, 0, .76);
        row(p + V(-7.13, 0, -1.7), -PI * .5, s, 0, 0, 1.76);
        row(p + V(.14, 0, -10.1), -PI * .5, s, 0, 0, 1.02);
    }
    battle::quake(t - u + .37, .56);
    battle::dust(.31);
}
void stranded(float s, int n, bool close) {
    for (int j = 0; j < n; j++)
        for (int i = -5; i <= 6; i++) {
            int k = 1000 + 19 * j + i + 87;
            if (!i && !j)
                continue;
            V pos(-.67f - 1.09 * j - .37 * rnd(k), 1.25f, 17.4 + i * 1.13f + .084f * rnd(k + 7));
            if (!battle::visible(pos))
                continue;
            float a = .5f + .49f * sin(3.41f * s + 7 * k);
            bool call = i % 4 == 1 && !j;
            Scope man(pos, j > 1 ? .1f * cos(i) : PI + .33f * sin(i) + .11f * a, .944f + .06f * rnd(k));
            aster::guardian(close && abs(i) < 3 ? 1 : 0, k, call ? 10 : 2, .12, a * (call ? 1 : .31f));
            if (j == 2 && i % 7 == 1)
                battle::banner({.25, 0, .18}, k);
        }
}
void relief(float s) {
    // Across the shattered bridge. A reverse angle from the Roman quay looks
    // back along the line of oars to the escort, already near the city wall.
    float u = s - 195, k = g(u, 8.49, 13.57);
    float angle = .09f + (PI - .09f) * g(u, 10.95, 15.81);
    float advance = g(u, 14.47, 25.29);
    V p(15.84 + 2.33 * min(u / 6.f, 1.f) - 14.99 * advance, 0,
        17.41 - 4.1 * g(u, 10.7, 16.8) + 3.66 * g(u, 19.18, 27.91));
    float alongside = g(u, 21.31, 27.38);
    angle -= PI * .5f * alongside;
    p.x -= 1.65f * alongside;
    V cap = p + turn({2.64, .48 + bob(s), 0}, angle);
    V mark(-.38, 1.25, 17.41);
    float heroYaw;
    // Local forward -X. Turn with the boat, then look back over the right shoulder.
    heroYaw = angle + PI;
    float gaze = 0, effort = 0, shout = 0;
    int act = 0;
    if (u < 2.14) {
        V f = p + V(.04, .66, 2.23);
        camera(f + V(2.71 - u * .94, .05, 1.48), f, 32 + 7 * u, 8, 5, 18);
        roll(-.04 * sin(u * 2));
        aperture = .51;
    } else if (u < 4.54) {
        float pivot = g(u, 2.27, 4.17);
        heroYaw += pivot * 1.91f;
        gaze = pivot * .84f;
        camera(cap + V(2.61 - 4.49 * pivot, 1.57, -2.41), cap + V(0, 1.63, 0), 63 + 9 * pivot, 7, 4, 16);
        aperture = .77;
        roll(.06 * pivot);
    } else if (u < 8.02) {
        float a = g(u, 4.55, 7.99);
        camera(mark + V(11.61 - 8.27 * a, .71 + 1.61 * a, -4.87 + 3.82 * a),
               mark + V(-.56 + .55 * a, 1.12 + .55 * a, .04), 36 + 29 * a, 23, 7, 23);
        aperture = .29 + .54 * a;
    } else if (u < 11.34) {
        heroYaw += 1.91f + .74f * k;
        gaze = .84f * (1 - k);
        act = 10;
        effort = g(u, 9.14, 10.34);
        shout = g(u, 8.99, 9.64) * (1 - g(u, 10.63, 11.27));
        camera(cap + V(-2.69f, 1.56 - .76 * k, 2.46f - 1.11f * k), cap + V(0, 1.56, 0), 57 + 13 * k, 6, 4, 10,
               {.24, .147, .24});
        aperture = .66;
        roll(.036 - .077 * k);
    } else if (u < 16) {
        float a = g(u, 11.34, 16);
        camera({11.68, 25.21 - 7.45 * a, 30.9 - 3.2 * a}, {13.56, 1.13, 11.54 + a}, 26 + 4 * a, 45, 32, 77);
        heroYaw += max(0.f, PI - angle) * .8f;
        roll(.14 - .22 * a);
    } else if (u < 18.49) {
        float a = g(u, 16, 18.36);
        V target = p + turn({1.51, .99, .47}, angle);
        camera(target + V(.79 - 1.57 * a, .36, -2.19 + .12 * a), target, 37 + 11 * a, 7, 3.45, 9);
        aperture = .51;
        roll(.069 * sin(u * 3));
    } else if (u < 21.53) {
        float a = g(u, 18.49, 21.53);
        camera(p + V(-4.21 + 1.79 * a, .44 + .21 * a, 5.15 - 1.77 * a), cap + V(.49, .79, .16), 29 + 6 * a,
               14, 8, 21);
        roll(.044 * sin(u * 5));
        act = 2;
        effort = g(u, 18.5, 19.54);
    } else if (u < 24.12) {
        camera(p + V(5.29, 5.18, 3.86), V(1.91, 2.1, 15.1), 30, 23, 14, 41);
        roll(.19 - .12 * (u - 21.53));
    } else if (u < 27.1) {
        float a = g(u, 24.12, 27.1);
        camera({.37, 1.68, 22.13 - a}, {2.23, 1.49, 15.81}, 34 + 9 * a, 16, 8, 27);
        roll(-.045 + .08 * a);
    } else {
        float a = g(u, 27.1, 30);
        camera({6.8 - 1.93 * a, 2.51 - .41 * a, 20.29}, mark + V(.74, 1.23, 0), 48, 12, 7, 16);
        aperture = .39;
        heroYaw -= .94f;
        gaze = -.37;
        act = 10;
        effort = g(u, 27.37, 28.49);
        shout = sin(a * PI);
    }
    bool quayClose = u >= 4.54 && u < 8.02;
    dusk = .47f;
    quiet::key(quayClose               ? V(.58, .49, -.72)
               : u > 21.47             ? V(.49, .56, .72)
               : u > 15.97 && u < 18.5 ? V(.34, .43, -.77)
                                       : V(-.67, .41, .67));

    banks(true, 0, (u >= 11.34 && u < 16) || (u >= 21.53 && u < 24.12));
    if (!quayClose) {
        row(p, angle, s, 0, 1, 0, g(u, 22.14, 25.12));
        chiefs::man(true, cap, heroYaw, act, 0, gaze, .09f + .021f * sin(s * 5), shout, effort,
                    u >= 11.34 && u < 16 ? 1 : 2);
        if (u >= 11.34 && u < 16) {
            row(p + V(-5.51, 0, 8.04), angle - .17f, s, 0, 0, .27);
            row(p + V(-7.42, 0, -3.98), angle - .29f, s, 0, 0, .71);
            row(p + V(.41, 0, -8.22), angle - .09f, s, 0, 0, 1.25);
        }
        if (u > 16 && u < 27) {
            for (int j = 0; j < 9; j++) {
                float birth = 16.6f + j * 1.12f;
                foam({17.44 - 1.58 * j, .01, 13.3 + 3.24 * cos(j * 3.7)}, u - birth,
                     .56f + .56f * rnd(j + 17));
                battle::quake(t - u + birth, .24);
            }
        }
        if (u >= 21.53)
            row({max(1.52f, p.x - 1.4f), 0, p.z + 10.68f}, angle, s, 0, 0, .61f, g(u, 21.38, 24.68));
    }
    if (quayClose || u > 11.34) {
        if (quayClose || u > 20.41 || u < 16) {
            float shout = g(u, 5.04, 5.47) * (1 - g(u, 7.64, 7.89));
            chiefs::man(false, mark, PI, 10, 0, .18f * sin(u * 2.17f), .103f, shout,
                        g(u, 4.71, 6.01) * (1 - g(u, 7.31, 8.33)), quayClose || u > 26 ? 2 : 1);
            stranded(s, quayClose || u > 20.41 ? 4 : 2, quayClose);
        }
    }
    battle::dust(.23);
}
} // namespace channel
