#pragma once
#include "city.hpp"
#include "ships.hpp"
#include "asteria.hpp"
#include "britain.hpp"
#include "extras.hpp"
#include "ocean.hpp"
namespace port {
using namespace press;
using namespace aster;
void floor(bool far = false) {
    for (int i = -20; i < 20; i++)
        box({38, -2.09f, i * 10.f + 5}, {166, 4.08f, 10}, STONE);
    for (int i = -5; i < 9; i++)
        for (int j = -6; j < 6; j++) {
            V a(i * 9, 0, j * 10);
            quad(a, a + 9.f * X, a + 9.f * X + 10.f * Z, a + 10.f * Z, STONE);
        }
    for (int i = -8; i <= 8; i++) {
        box({-44.3, -.25, i * 11}, {1.42, .57, 10.96}, WHITE);
        box({-44.05, .52, i * 11 + 3.5}, {.67, 1.12, .68}, GREY);
        box({-44.05, 1.12, i * 11 + 3.5}, {.85, .15, .81}, STONE);
    }
    if (!far) {
        for (int i = -12; i <= 12; i++)
            for (int j = -14; j < 13; j++) {
                float x = floorf(aim.x) + i * 1.7f + .85f * (j & 1), z = j * .82;
                V a(x, .005, z);
                quad(a, a + 1.685f * X, a + 1.685f * X + .808f * Z, a + .808f * Z,
                     rnd(i + j * 112) < .12 ? WHITE : STONE);
            }
        for (int i = 0; i < 1700; i++) {
            V p = V(aim.x + 24 * (rnd(i) - .5), .009, 26 * (rnd(i + 4044) - .5));
            float r = rnd(i + 64545) * .059;
            tri(p, p + r * X, p + r * (Z + .3f * Y), i % 3 ? GREY : WHITE);
        }
    }
}
void mountains() {
    for (int l = 0; l < 2; l++) {
        auto ridge = [&](int u, int j) {
            float a = u * .00314159265f;
            float r = 270 + 110 * l + 26 * noise(u * .032, j * .47) + 7 * noise(u * .076, j * .77) +
                      5 * noise(u * .32, j);
            float maxH = (27 + 49 * l + 56 * noise(u * .007, 53.f * l) + 28 * noise(u * .035, 11.f * l) +
                          12 * noise(u * .102, l * 5.33)) *
                         (.72f + .32f * cos(a));
            return V(cos(a) * r - 18, (1 - j * .111) * maxH - 31 + 5 * rnd(u + j * 300), sin(a) * r);
        };
        for (int k = 0; k < 2000; k++)
            for (int j = 0; j < 9; j++) {
                V a = ridge(k, j), b = ridge(k + 1, j), c = ridge(k + 1, j + 1), d = ridge(k, j + 1);
                tri(a, b, d, j == 0 && k % 2 ? STONE : GREY);
                tri(b, c, d, j ? NAVY : GREY);
            }
    }
}
void flock(V anchor, int count, float u, float speed) {
    for (int i = 0; i < count; i++) {
        float dx = 12 * (rnd(i + 7) - .5), w = 1.1 * sin(12 * t + 17 * i);
        V c = anchor + V(dx + speed * u, rnd(i + 64) * 4 + sin(3 * t + i) * .31, rnd(i + 855) * 12);
        Scope s(c, .51, .63 + .36 * rnd(i));
        ball({0, 0, 0}, {.215, .057, .06}, GREY, 5);
        for (float j : {-1.f, 1.f}) {
            V h(0, .24 * w + .12, .32 * j), tip(-.26, .49 * w, .77 * j);
            tri({-.17, 0, 0}, {.14, 0, 0}, h, INK);
            tri({-.17, 0, 0}, h, h - .19f * X, GREY);
            tri(h, h - .19f * X, tip, INK);
        }
    }
}
void citycrowd(float u) {
    // Minor figures are each a tunic, cloak and head
    for (int i = 0; i < (t > 66 ? 270 : 650); i++) {
        float x = -43 + 54 * rnd(i + 34), z = 35 * (rnd(i + 4117) - .48);
        if (i < 150) {
            x = -42.8 + 5 * rnd(i);
            z = 125 * rnd(i + 286) - 62;
        }
        if (i < 330 && i >= 150)
            z = 7 + rnd(i + 6653) * 29;
        x += ((i % 2) * 2 - 1) * (u - 3) * (.34 + .36 * rnd(i));
        if (x < -44 || abs(z + 22) < 8 && abs(x + 23) < 8)
            continue;
        Scope q({x, .03, z}, i * .77, .73 + .34 * rnd(i * 91));
        cone({0, .06, 0}, {0, 1.37, 0}, .24, .19,
             i % 11 == 0  ? RED
             : i % 6 == 0 ? NAVY
             : i % 3      ? WHITE
                          : BRONZE,
             4);
        cone({0, 1.06, 0}, {0, 1.46, 0}, .17, .24, i % 6 ? LINEN : WINE, 4);
        ball({0, 1.61, 0}, {.134, .169, .148}, i % 3 ? WOOD : SKIN, 4);
    }
}
void panorama(float u, int cut) {
    V e(-126, 6, 46), target(18, 21, -12);
    float focal = 31;
    if (cut == 0) {
        e = glm::mix(e, V(-102, 13, 30), u);
        target = V(18 + 3 * u, 17 + 2 * u, -9 - u);
        focal = 27 - u;
    }
    if (cut == 1) {
        e = glm::mix(V(-74, 2, 9), V(-53, 9, 5), u);
        target = glm::mix(V(-21, 11, -20), V(-23, 30, -22), ramp(u * 1.13));
        focal = 23.5;
    }
    if (cut == 2) {
        e = glm::mix(V(-95, 10, 22), V(-120, 17, 33), u);
        target = V(18, 19 + 3 * u, -12);
        focal = 26;
    }
    camera(e, target, focal, cut == 1 ? 76 : 164, cut == 1 ? 48 : glm::length(e - target) * .83,
           cut == 1 ? 136 : 200, cut == 1 ? V(.51, .228, .221) : V(.24 + .01 * u, .203 - .011 * u, .181));
    mountains();
    floor(true);
    civ::city(2);
    civ::pedestal();
    citycrowd(u * 6);
    {
        Scope s(V(-23, 7, -23), -.56, 15.8);
        guardian(2, 0, 5, 0, 0);
    }
    ocean::water(false, {-45, -2, 0});
    for (int i = -3; i <= 2; i++) {
        Scope s({-54 - 10 * rnd(i), -2 + .11 * sin(t + i), i * 28.f + 12},
                (i % 2 ? .81 : -.91) + .08 * sin(t));
        rotate(.022 * sin(1.4 * t + i), X);
        if (i != 0)
            sea::merchant();
        else
            sea::skiff();
    }
    {
        Scope s({-70 + u * 9, -2, -4 + u * 6}, -.62);
        sea::skiff();
    }
    if (cut == 1)
        flock({-36, 26, -14}, 11, u - .5, 29);
    else
        flock({-53, 20, -1}, 15, u - .45, 76);
}
void market(float u) {
    V e(-8.2 + 4.3 * u, 1.53 + .19 * u, 1);
    camera(e, e + V(1.3, -.12, -5.8), 32, 15, 5, 16);
    floor();
    civ::lod = 2;
    civ::stoa();
    civ::market();
    extras::market();
}
void fleet(float u) {
    V base(-350 + 24 * u, -2, 0);
    camera(base + V(45 - 17 * u, 3 + u + .53 * sin(5 * u), 85 + u), base + V(0, 21, 0), 27, 118, 96, 122,
           {.31 - .09 * u, .207, .19});
    ocean::water(true, base - 8.f * rnd(0) * Z);
    for (int k = 0; k < 4; k++)
        for (int j = -3; j < 4; j++) {
            if (k == 0 && j)
                continue;
            V p = base +
                  V(j * 85 - 12 * k + k * 17 * rnd(j), .38 * sin(1.13 * t + k + j), -k * 59 - 8 * rnd(j));
            Scope q(p, .06 * sin(k + j));
            rotate(.021 * cos(1.9 * t + k + j), X);
            rotate(.013 * sin(t + j), Z);
            sea::ship(k == 0 ? 2 : k < 3 ? 1 : 0);
            // salt spray
            for (int i = 0; i < 25; i++) {
                float f = fmodf(.89f * t + rnd(i), 1);
                V h = p + V(22 - 11 * f, .81 + 1.84 * sin(f * PI) * rnd(i + 277), 2.4 + 5 * f);
                clouds.push_back({h, .89f + 2.6f * f, .88f - f * .78f, pulp});
            }
        }
    flock(base + V(27, 32, 20), 7, u - .45, 46);
}
void bell(float u) {
    float angle = .59 * cos((t - 22.94) * PI / .982);
    camera({-1.95 + 3 * u, -1.09, 5.67}, {0, -1.33, 0}, 51, 5.9, 6, 15, {.67, .24, .221});
    for (float f : {-1.f, 1.f})
        civ::column(V(1.73 * f, -4, 0), 4.4, .32, 24, 2);
    rod({0, 0, -1}, {0, 0, 1}, .106, INK);
    box({0, .16, 0}, {3.88, .31, 1}, WOOD);
    {
        Scope s;
        rotate(angle, Z);
        cone({0, -.45, 0}, {0, -.25, 0}, .42, .15, BRONZE, 48);
        int n = 24;
        auto bellpoint = [](float a) {
            float r = .405f + a * .12f + .39f * a * a * a * a;
            return V(r, -.449 - 1.32 * a, 0);
        };
        for (int i = 0; i < n; i++) {
            V a = bellpoint(i / float(n)), b = bellpoint((i + 1.f) / n);
            civ::ring(V(0, a.y, 0), a.x, b.x, b.y - a.y, i == 3 || i == 17 || i == 22 ? GOLD : BRONZE, 56);
            civ::ring(V(0, a.y, 0), a.x - .071, b.x - .071, b.y - a.y, INK, 56);
        }
        civ::ring({0, -1.77, 0}, .916, .922, -.07, GOLD, 56);
        civ::ring({0, -1.84, 0}, .922, .826, .004, GOLD, 56);
        for (int i = 0; i < 7; i++) {
            Scope q(V(0), i * TAU / 7);
            civ::sun({0, -1.033, .502}, .201, 16);
        }
        Scope q;
        rotate(-.60 * angle, Z);
        rod({0, -.58, 0}, {0, -1.89, 0}, .054, INK, 10);
        ball({0, -1.978, 0}, V(.16), BRONZE, 16);
    }
    flock({-2, -1, -8}, 7, u - .45, 24);
}
} // namespace port
