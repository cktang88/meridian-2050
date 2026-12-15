#pragma once
namespace battle {
void embers(float f) {
    for (int i = 0; i < 330; i++) {
        float a = rnd(i - 617), v = 1.6f + 3.3f * rnd(i);
        V h(fmodf(14.7f + rnd(i + 55) * 14 + t * v * .44f, 19.f) - 7, fmodf(19.8f + 9.f * a + t * .57f, 6.f),
            12.f * rnd(i + 321) - 6.f);
        float w = .003f + .012f * rnd(i * 61);
        if (rnd(i + 760) > f)
            continue;
        tri(h, h + V(w * 2, w * .61, 0), h + V(-.015, w, .005), i % 6 ? BRONZE : GLOW);
    }
}
void waves() {
    for (int i = -7; i <= 7; i++) {
        float a = (t - 129 - .041f * i);
        if (a < 0 || a > 13)
            continue;
        V source(-3.61f + .29f * a, 1.49f + .034f * i, i * .974f);
        float b = sat(a / 4);
        clouds.push_back({source, .8f + 3.2f * b, .74f * (1 - ramp(a / 13)), {235, 226, 204}});
        if (i % 2)
            clouds.push_back({source + V(.479f * a, .5f, -.3),
                              .52f + 1.94f * b,
                              .58f * (1 - ramp(a / 9)),
                              {232, 217, 183}});
    }
}
void stain(V p, float a) {
    if (a < 0)
        return;
    float r = ramp(a * 1.41f);
    for (int i = 0; i < 13; i++) {
        float x = rnd(i) * TAU;
        V d(cos(x), 0, sin(x));
        V center = p + V(0, .0135f, 0) + d * r * .075f;
        for (int j = 0; j < 12; j++) {
            auto place = [&](int k) {
                float f = k * PI / 6;
                return center + V(.19f * cos(f), 0, .108f * sin(f)) * (r * (.53f + .61f * rnd(i + k)));
            };
            tri(center, place(j), place(j + 1), i % 3 == 1 ? WINE : WOOD);
        }
    }
}
void remnants() {
    for (int j : {-1, 2, -4, 5, -6, 3}) {
        int row = j == 3;
        int k = district(row, j);
        float h = height(k);
        V p(4.06f + 1.28f * row, .009f, j * 1.017f);
        if (!visible(p, 2))
            continue;
        Scope fallen(p, 0, h);
        guardian(length(eye - p) < 4 ? 1 : 0, k, 7, 0, 1);
        stain({.856, 0, .28}, 1);
    }
}
void queue(float at) {
    // A bright line runs out of frame. When the dust clears there are gaps.
    float u;
    bool wide = false;
    int left = -7, right = 7, rows = 3;
    if (at < 132.21f) {
        u = (at - 130) / 2.21f;
        V p(3.61, 1.27, .48);
        camera({1.58 + u * .74, 1.32 + .23 * u, 2.11 - u * .25}, p, 55 + 15 * u, 6, 3.1, 8, {.39, .16, .23});
        roll(.027f * sin(7 * u));
        aperture = .76;
        quake(131.3, .76);
        focus = length(eye - p);
        left = -4;
        right = 2;
        rows = 2;
    } else if (at < 134.6) {
        u = (at - 132.21f) / 2.39f;
        float sink = beat(132.72, 133.68);
        V p(4.16f + .69f * sink, 1.13f - .663f * sink, -1.04f);
        camera(p + V(-2.47 + 2.55 * u, .27 - .45 * u, 3.12f), p, 29 + 13 * sink, 7, 4.1, 8);
        roll(-.095f * sink);
        quake(133.29, .58);
        aperture = .61;
        left = -6;
        right = -1;
        rows = 1;
    } else if (at < 137.07f) {
        u = (at - 134.6f) / 2.47f;
        wide = true;
        camera({3.26 + 2.71 * u, 8.87 - 3.2 * u, 4.64}, {4.5, .52, 1.65}, 31 + 9 * u, 18, 10, 24);
        roll(.38f - .74f * u);
        quake(135.13, .5);
        rows = 4;
    } else if (at < 139.56f) {
        u = (at - 137.07f) / 2.49f;
        V p(5.81, 1.46 - .64 * beat(138.57, 139.31), 3.06);
        camera({7.87, 1.73 - .44 * u, 5.55 - .82 * u}, p, 38 + 11 * u, 10, 5, 14, {.66, .15, .17});
        aperture = .71;
        roll(-.064f * u);
        quake(138.44);
        rows = 2;
        right = 5;
    } else if (at < 142.34f) {
        u = (at - 139.56f) / 2.78f;
        V p(5.13, .32, -4.15);
        camera(p + V(.51 - u * .38, .014 + .08 * u, 2.09f), p, 45 + 13 * u, 4, 2.6, 10, {.19, .22, .175});
        roll(-.14f + .07f * u);
        quake(140, .5);
        aperture = .95;
        left = -7;
        right = -4;
        rows = 2;
        focus = 2.12;
    } else {
        u = (at - 142.34f) / 2.66f;
        // The fallen fruit between them. The girl looks from it to the men.
        float w = beat(142.8, 144.2);
        V p(10.7, 0, .12f), fruit = p + V(-.78, .09, .7);
        camera(p + V(-2.07 + .41 * u, .28 + .57 * w, 1.46),
               glm::mix(fruit + .04f * Y, p + V(-.03, 1.156, 0), w), 42 + 28 * w, 7, 3.2, 15);
        aperture = .89;
        roll(.084f * (1 - w));
        extras::childEmotion = {0, .47, .16, .28, 0, .4, -.79f + 1.19f * w, quiet::lid(t, 143.7)};
        extras::heldProp = quiet::brass;
        extras::kid(p, .39, 0, 0, 0, true, .09f, 0);
        extras::heldProp = nullptr;
        {
            Scope q(fruit);
            rotate(1.35, Z);
            extras::fruit(V(0));
        }
        street();
        dust(.48);
        embers(.26);
        return;
    }
    quiet::key({-.68, .64, .49});
    street(wide);
    formation(4, rows, left, right, 2, 0, true, true);
    if (wide || at > 137)
        pickets(-5, 3, false);
    if (at >= 132.21f && at < 134.6f) {
        puff({4.7, .15, -.97}, (t - 133.17f) / 1.14f, .67, 8, {193, 165, 117});
    }
    stain({4.94, 0, -3.86}, t - 139.75f);
    stain({4.94, 0, -.87}, t - 133.58f);
    waves();
    dust(.37);
    embers(.56);
    if (t < 132.15)
        for (int i = -3; i < 4; i++) {
            shards({3.372, 1.22 + .38 * sin(i * 4), i + .416}, (t - 131.3f - .085f * i) * 1.71f, .68f);
        }
    if (t >= 137 && t < 140)
        shards({5.5, 1.67, 3.35}, (t - 138.4f) * 1.57f, .56f);
}
void passing() {
    for (int j = 0; j < 65; j++) {
        float b = (t - 146.47f - .36f * rnd(632 + j)) / 2.1f;
        if (b < 0 || b > 1)
            continue;
        float a = sin(PI * b);
        V p(6 - 12.1f * b, 1.81f + (3.2f + 1.02f * rnd(j)) * a, .31f * j - 9.8f);
        V d = normalize(V(-1, .96 * cos(PI * b), 0));
        rod(p - .95f * d, p + .69f * d, .022, WOOD, 5);
        cone(p + .69f * d, p + .87f * d, .051, 0, STEEL, 5);
    }
}
void answer() {
    if (t < 146.75f) {
        float u = beat(145, 146.76);
        V p(4.19, 1.62, .07);
        camera(p + V(-1.61f + u * .8f, .31 - u * .79f, 2.26), p, 51 + 6 * u, 5.4, 2.7, 10, {.31, .18, .214});
        {
            Scope q({4, .009, .1});
            guardian(2, 0, 10, 0, u);
        }
        for (int j = 0; j < 6; j++) {
            Scope q({4, .01, -1.38 - j});
            guardian(j ? 0 : 1, j, 2, 0, 0);
        }
        dust(.31);
        aperture = .6;
        embers(.73);
        return;
    }
    bool aero = t < 149.16f;
    bool near = t >= 151.91f && t < 153.68f;
    float x = max(-1.66f, 4.f - max(0.f, t - 149) * 1.166f), progress = 4 - x;
    if (aero) {
        float u = (t - 146.75f) / 2.41f;
        camera({2.72 - 5.7 * u, 1.45 + 1.48 * sin(PI * u), 8.1},
               {.4 - 1.89 * u, 2.17 + 2.39 * sin(PI * u), 0}, 23, 21, 12, 21, {.58, .243, .228});
        roll(.062f - .164f * u);
        passing();
        quake(148.62, .62);
    } else if (t < 151.91) {
        float u = (t - 149.16) / 2.75;
        camera({x - 2.11f, .26f + .67f * u, 4.21f - u}, {x + .27f, .88f + .42f * u, -.44f}, 31 + 6 * u, 11, 5,
               13, {.22, .18, .154});
        roll(.018f * sin(8 * t) - .07f * u);
        aperture = .48;
        quiet::key({-.89, .5, .1});
    } else if (near) {
        float u = (t - 151.91) / 1.77;
        V p(x, .27 + .45 * u, .12);
        camera(p + V(-.42f - u, .09f + .057f * sin(t * 8), 2.52f), p, 36 + 12 * u, 8, 2.95, 8);
        aperture = .76;
        roll(-.061 + .019 * sin(t * 8));
    } else {
        float u = beat(153.68, 155);
        camera({-1.87, 9.53 + 3.38 * u, 9.41 + 3 * u}, {-1.28, .17, 0}, 27, 27, 16, 41);
        roll(-.23f + .31f * u);
    }
    bool wide = aero || t >= 153.68f;
    street(wide);
    if (aero)
        formation(4, 3, -7, 7, 2, 0, true, true);
    else {
        remnants();
        for (int i = 0; i < (wide ? 4 : 2); i++)
            for (int j = -7; j <= (wide ? 7 : (near ? 0 : 1)); j++) {
                if (!i && (j == -1 || j == 2 || j == -4 || j == 5 || j == -6) || i == 1 && j == 3)
                    continue;
                int k = district(i, j);
                float h = height(k);
                V p(x + i * 1.134f, .009f, j * 1.01f);
                if (!visible(p))
                    continue;
                Scope man(p, 0, h);
                int d = abs(j) <= 1 && !wide && !i ? 2 : length(p - eye) < 6 ? 1 : 0;
                guardian(d, k, t > 152 ? 3 : 1, gait(progress, t > 152 ? 2.09f : 1.34f, h, rnd(k) * .36f), 0);
                if (i == 1 && j % 5 == 0)
                    banner({.35, 0, .14}, j);
            }
    }
    if (wide)
        pickets(-5 + 1.39f * beat(149.2, 155), 5, t > 149);
    for (int j = 0; j < 42; j++) {
        float u = fmodf(.552f * t + rnd(j), 1);
        V p(x + 1.8f * u, .24f * u, 10 * rnd(542 + j) - 5);
        clouds.push_back({p, .26f + .93f * u, .43f * sin(PI * u), {224, 179, 118}});
    }
    dust(.51);
    embers(.54);
}
} // namespace battle
