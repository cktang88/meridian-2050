#pragma once
namespace battle {
// The red coat seen on the deck, now standing on the quay. His hand opens
// in exactly the position occupied by the child's hand on the other cut.
void vale(V foot, float yaw, float nod, float call, float raise, float handDown, bool token) {
    Scope actor(foot, yaw);
    float breath = .008f * sin(t * 4.6f);
    V hip(0, .917f + breath, 0);
    brit::Pose p{hip, -.058f + .098f * raise, -.08f + .11f * nod, 0};
    for (float j : {1.f, -1.f}) {
        V leg = hip + Z * (.095f * j), a(.211f * j, .084, .141 * j);
        brit::leg(3, leg, a, 0, j, true, brit::joint(leg, a, .452f, V(1, 0, j * .128)));
        V hand = glm::mix(V(.272, 1.265, .328 * j), V(.127, .876, .316 * j), handDown);
        if (j > 0)
            hand = glm::mix(hand, V(.327, 1.404, .298), raise);
        if (t >= 195 && t < 198) {
            if (j < 0) {
                float open = beat(195.37, 195.71);
                // The near hand holds the brass independently through this cut.
                hand = glm::mix(V(.24, 1.266, -.19), V(.21, .95, -.31), open);
                hand = glm::mix(hand, V(.122, 2.117, -.241), beat(196.06, 197.4));
            } else
                hand = V(.193, 1.377, .143);
        }
        brit::sleeve(3, p.upper({.006, .447, .202 * j}), hand, j, true, V(0));
        if (token && j > 0) {
            bool close = t >= 195 && t < 198;
            Scope coin(hand + (close ? V(.023, .062, -.032) : V(.019, .065, .022)), close ? .48f : -.163f,
                       .047f);
            rotate(-.278, X);
            tally::half(false);
        }
    }
    Scope upper(hip);
    rotate(p.angle, Z);
    rotate(p.yaw, Y);
    brit::tunic(3, true, sin(t * 4), 0);
    Scope face({.029, .73, 0}, -.26f - .23f * nod);
    brit::head(3, 3, true, nod, .055f + call * .83f, .116f * raise);
}
void trace(float start) {
    float u = t - start;
    if (u < 0 || u > 1)
        return;
    shards({-2.585, 1.458, .22}, u * 3.45f, .54);
    quake(start, .44f);
}
void flank() {
    // Silence grows outwards from the first row. The men on the floor stay.
    for (int i = -7; i < 0; i++) {
        V p(-3.6, .009, i * 1.21);
        if (i % 3) {
            Scope s(p);
            brit::man(0, 219 + i, 6, 0, 1);
        } else {
            Scope q(p + 2.14f * X);
            guardian(0, 219 + i, 7, 0, 1);
        }
        for (int j = 1; j <= 2; j++) {
            Scope g({-1.19 + 1.24 * j, .01, i * 1.32});
            guardian(0, i + 149, 2, 0, 0);
        }
    }
}
void cross() {
    float u = t - 177;
    float first = jab(179, .55, .49), second = jab(182.2, .47, .31), third = jab(185, .26, .67);
    float low = jab(189.6, .71, .32), last = jab(192.4, .41, .77);
    float memory = beat(193.4, 195);
    float rail = beat(182.74, 183.52) - beat(184.02, 184.91);
    float push = beat(185.42, 186.36) - beat(188.04, 189.56);
    float xc = -2.56f;
    V pos(xc, 1.11f, .07);
    // Retreat from the mantle. Look at the token, then walk around the near
    // shoulder until all three faces are on the same side of the shield.
    float back = beat(177.04, 178.59);
    float around = beat(186.31, 187.66), enter = beat(188.84, 190.31);
    float glance = beat(183.74, 184.23) * (1 - beat(185.15, 185.69));
    float lift = beat(191.84, 194.74);
    float progress = .67f * back + .76f * around + .84f * enter;
    float move = .89f * sin(PI * back) + 1.05f * sin(PI * around) + 1.2f * sin(PI * enter);
    V girl(-1.13f + .59f * back - .69f * around - .88f * enter, .01,
           .71f + .17f * back + .49f * around - .06f * enter);
    float hand = .21f - .18f * back + .52f * glance + .89f * lift;
    float turn = .23f - .15f * back + .19f * around - .74f * enter;
    extras::childEmotion = {.01,
                            .61f - .54f * lift,
                            .12f + .52f * lift,
                            .15f,
                            .08f * lift,
                            -.35f + .55f * lift,
                            .24f - .76f * glance,
                            quiet::lid(t, 182.32) + quiet::lid(t, 185.42) + quiet::lid(t, 193.34)};
    childOnRoad(girl.x, girl.z, turn, progress, move, hand, .11f - .22f * glance);
    bool wide = false, officer = true;
    if (t < 179.72) {
        float a = beat(177, 179.72);
        track(pos + V(.29, .005, .17), .17 - .36 * a, 6.2f - .23f * a, -.22f - .05f * a, 34 + 4 * a, -.048f,
              .348);
    } else if (t < 181.15) {
        float a = beat(179.72, 181.15);
        // A reverse reaction rather than a second cut on contact.
        V target(-3.58, 1.49, .04);
        track(target, 1.18 - .16 * a, 2.38, .09, 68 + 11 * a, .052f, .19);
        quiet::key({.7, .343, .67});
        aperture = 1;
    } else if (t < 183.63f) {
        float a = beat(181.15, 183.63);
        track(pos + V(-.063, .21, .07), -.76f + .67f * a, 4.26f - .65f * a, .12f,
              39 + 23 * jab(182.28, .22, .68), -.083f + .124f * a, .5);
        shutter = .53f * jab(182.15, .17, .16);
    } else if (t < 185.76f) {
        float a = beat(183.63, 185.76);
        V subject = girl + V(-.132f, 1.135f - .065f * glance, .032f);
        quiet::portrait(subject, V(-1.22f + .3f * a, .152f, 1.76f - .31f * a), 69 + 9 * a, 2.6,
                        {-.73, .37, .71}, -.06f + .069f * a);
        focus = length(eye - subject) - .073f - .196f * glance;
        street();
        dust(.22);
        return;
    } else if (t < 188.15f) {
        float a = beat(185.76, 188.15);
        camera({-5.3 + 4.41 * a, 8.34, 5.22 - a}, {-2.41, .88, .65}, 31, 17, 9, 22);
        roll(-.26f + .4f * a);
        wide = true;
    } else if (t < 190.87f) {
        float a = beat(188.15, 190.87);
        track(girl + V(-.091, .93 + .21 * a, .01), -.24f - .24f * a, 3.38f + .43f * a, -.39f + .43f * a,
              46 - 7 * a, .036f - .074f * a, .33);
    } else if (t < 193.3) {
        float a = beat(190.87, 193.3);
        track(pos + V(-.012, .205, .73), .18f - .31f * a, 5.51f - .67f * a, .31f, 44 + 4 * a,
              .041f - .051f * a, .21);
        shutter = .43f * jab(192.19, .18, .12);
    } else {
        officer = false;
        V target = girl + V(-.15, 1.124, .035);
        track(target, -.37 + .18 * memory, 2.16f - .33f * memory, .214f, 59 + 5 * memory,
              .018f - .029f * memory, .1);
        quiet::key({-.86f, .464f, .52f});
        street();
        dust(.19);
        embers(.23);
    }
    if (!officer)
        return;
    int d = wide ? 1 : 2;
    float vy = first + second + third + low + last;
    float exert = first + .75f * second + third + .83f * low + last;
    float counter = jab(179.46, .28, .62) + jab(185.36, .21, .48) + jab(190.02, .25, .66);
    float caught = jab(182.53, .24, .63) + jab(192.89, .43, .47);
    {
        Scope red({xc - .95 - .49 * rail + .16 * push, .01, -.24 * push},
                  .043f * rail + .16f * push - .37f * lift);
        brit::man(wide ? 1 : 3, 3, 3, -counter * .89f + .83f * low + .39f * push, vy + .31f * push);
    }
    {
        Scope gold({xc + .964 - .15 * rail + .35 * push + .23 * lift, .01, .17 * push - .47 * lift},
                   -.14f * push);
        guardian(d, 0, 4, -caught * .84f + .75f * low, exert + .31f * counter + .54f * push);
    }
    for (float onset : {179.f, 182.2f, 185.f, 189.6f, 192.4f})
        trace(onset);
    street(wide);
    if (wide)
        field(xc, -6, 6, 3, wide);
    else {
        for (int i = -4; i <= -1; i++) {
            float s = .31f + .29f * sin(3 * t + i * 3.78f);
            V p(-4.21 - i * .153, .012, i * 1.39);
            if (visible(p)) {
                Scope left(p);
                brit::man(0, i, 3, -s * .37f, s);
            }
            if (visible(p + X * 2.f)) {
                Scope right(p + X * 2.f);
                guardian(0, 9 - i, 4, -s * .273f, .34f - s * .46f);
            }
        }
        {
            Scope fallen({-3.517, .009, -.75}, -.19f);
            brit::man(0, 42, 6, 0, 1);
        }
        dust(.48);
        embers(.52);
    }
}
void discover(float u) {
    float rise = ramp((u - 1.6f) / 1.76f);
    if (u < 2.08) {
        float a = ramp(u / 2.08f);
        V c(-3.55, 1.646, .035);
        quiet::portrait(c, V(1.33f - .14f * a, .122, 1.67 - .39 * a), 83, 1.84, {.8, .32, .71});
        vale({-3.55, .01, 0}, 0, -.041f - .23f * a, .65f - .5f * a, .17f * (1 - a), .42f * a, false);
    } else if (u < 4.36) {
        // Hands, faces and numbers are exposed on the same side of the line.
        extras::childEmotion = {0, .12, .58, .13, .09, .1, .3};
        childOnRoad(-2.11, 1.31, -.47, 0, 0, .93f, .11f);
        glare = .26f;
        V c = quiet::checkPosition;
        float a = ramp((u - 2.08f) / 2.28f);
        quiet::portrait(c + V(.014, .003, 0), V(-.084, .025, .671 + .4 * (1 - a)), 88, 1.17, {-.46, .31, .72},
                        .024f);
        aperture = .68;
        focus = length(eye - aim) - .013f;
    } else if (u < 5.94) {
        glare = .21f;
        V c(-3.55 + .346, 1.479, .321);
        quiet::portrait(c, V(.06, .108, .784 + .243 * (1 - ramp((u - 4.36f) / 1.58f))), 87, 1.11,
                        {-.71, .42, .76});
        vale({-3.55, .01, 0}, 0, -.327, .1, 1, 0, true);
        aperture = .97;
        focus = length(eye - aim) - .009f;
    } else {
        float a = ramp((u - 5.94f) / 1.83f);
        V p(-3.56, 1.68, .045);
        quiet::portrait(p, V(1.32 - .1 * a, -.12, 1.74 + .28 * a), 82, 2.18, {.63, .46, .84});
        vale({-3.55, .01, 0}, 0, -.38f + .27f * a, .12 + .51 * a, .94, 0, true);
    }
    civ::lod = 1;
    civ::stoa();
    port::floor();
    dust(.16);
}
void halfMast(float q) {
    // The standard comes down on an order. The bearer remains on his feet.
    V foot(-5.63, .01, -.62);
    Scope man(foot);
    brit::Pose pose{{0, .94, 0}, -.044, 0, .018f};
    V arm(0, .44, 0);
    V a(.29, .95, .13), b(.29 + .46 * q, 1.48 - .33 * q, .12);
    V dir = normalize(b - a);
    for (float j : {1.f, -1.f}) {
        V h = V(0, .94, 0) + .098f * j * Z, w(.17 * j, .085, .121 * j);
        brit::leg(1, h, w, 0, j, false, brit::joint(h, w, .454f, X));
        brit::sleeve(1, pose.upper(arm + Z * (j * .207f)), j > 0 ? a : b, j, false, dir);
    }
    brit::colours(2, a, b, .12f * q, t * 4);
    Scope coat(V(0, .94, 0));
    brit::tunic(1, false, .2, 0);
    Scope neck({.026, .735, 0});
    brit::head(2, 7, false, .04);
}
void silence() {
    float order = beat(196.06, 197.4);
    if (t < 196.34) {
        float drop = sat((t - 195.43f) / .55f);
        float high = max(.085f, 1.276f - 1.194f * drop * drop);
        high += .086f * jab(196.132, .16, .173);
        V h(-3.31f + .041f * drop, high, -.19);
        V p = h + V(.18, .051, 0);
        camera(p + V(1.27, .21, 1.62 + .34 * drop), p, 53, 3, 2.34, 5);
        aperture = .82f;
        roll(.051f - .099f * drop);
        {
            Scope q(h);
            rotate(.68f - .681f * drop, Z);
            rotate(.35f * drop, X);
            rod(-.16f * X, .08f * X, .019, INK, 7);
            rod(.08f * X - .124f * Y, .08f * X + .065f * Y, .015, GOLD, 6);
            ball(.08f * X, {.041, .043, .042}, GOLD, 10);
            tri({.08, .028, 0}, {.08, 0, .016}, {.96, .045, 0}, WHITE);
            tri({.08, -.028, 0}, {.08, 0, .016}, {.96, .045, 0}, STEEL);
        }
        vale({-3.55, .01, 0}, 0, -.22f, .18f, .96f, 0, true);
        quiet::key({.67, .39, .62});
        quake(195.98, .26);
    } else if (t < 197.92) {
        float a = beat(195, 197.92);
        track({-3.45, 1.45, .08}, .83f - .47f * a, 3.47f + .51f * a, -.07, 41 - 8 * a, .042f - .067f * a,
              .12);
        quiet::key({.63, .48, .76});
        vale({-3.55, .01, 0}, -.88f * order, -.115f, .62, order, 0, true);
        {
            Scope q({-1.56, .009, 0});
            guardian(2, 0, 0, .37f * order, .7f - order * .32f);
        }
    } else {
        float a = beat(197.92, 201);
        V p(-5.11f + .46f * a, 2.19f - .63f * a, -.71f);
        camera(p + V(-1.76f + .83f * a, .11f, 4.79), p, 40 + 6 * a, 11, 5, 15, {.46, .19, .168});
        aperture = .74;
        halfMast(beat(198.46, 200.51));
        quiet::key({-.51, .37, .74});
    }
    street();
    dust(.29);
    embers(.26);
    for (int i = -4; i < 0; i++) {
        Scope s({-5.6f - i * .34f, 0, i * 1.33});
        brit::man(0, i, 1, 0, .41f * (1 - order));
    }
}
void ebb() {
    float u = t - 201;
    if (t < 204.4f) {
        float a = beat(201, 204.4);
        V p(-4.71 - .84 * a, 1.92 + .43 * a, 0);
        camera(p + V(3.54 - 2 * a, 11.14 + 6 * a, 17.26 + 4.9 * a), p, 28, 46, 21, 63);
        roll(-.147f + .121f * a);
        street(true);
        remnants();
        for (int i = -8; i <= 8; i++) {
            int k = district(1, i);
            float h = height(k);
            if (i % 3 == 0) {
                Scope s({-1.06 + .67 * (rnd(k) - .5), .012, i * 1.01}, -1.3f + 2.76f * rnd(k + 173), h);
                guardian(0, k, 7, 0, 1);
            } else {
                Scope s({-3.61 + .81 * (rnd(k + 82) - .5), .01, i * 1.2}, -1.3f + 2.65f * rnd(k + 13), h);
                brit::man(0, k, 6, 0, 1);
            }
            for (int j = 0; j < 4; j++) {
                V p(-6.21f - j * 1.27f, .013, i * .953);
                float step = max(0.f, u - .074f * i - .21f * j);
                Scope coat(p - X * (step * 1.19f), PI, h);
                column::distant(k, gait(step * 1.19f, 1.34f, h, .52f * PI));
            }
            if (abs(i) > 1)
                for (int j = 0; j < 3; j++) {
                    Scope guard({1.02 + j * 1.24, .012, i * 1.06}, 0, h);
                    guardian(0, k, 2, 0, 0);
                }
        }
        vale({-3.55, .01, 0}, 0, -.1, 0, .3, 1, true);
        childOnRoad(-2.11, 1.31, -.47, 0, 0, .93f, .11f);
        {
            Scope q({-1.56, .009, -.76});
            guardian(1, 0, 0, .37, .32);
        }
    } else if (t < 207.16) {
        // The living pass on either side of the still. Hold the ground axis.
        V p(-4.52, .197, -.84);
        V brass(-4.238, .019, -.215);
        if (t < 205.76f) {
            float a = beat(204.4, 205.76);
            camera(p + V(.13 - .42 * a, .174 + .21 * a, 2.67 - .71 * a), p + V(.12, -.054, .15) * a, 44, 4,
                   3.1, 7);
            aperture = .62;
            roll(.026);
            quiet::key({-.64, .316, .73});
        } else {
            float a = beat(205.76, 207.16);
            V target = brass + V(.019, .004, .004);
            V from(.023 - .036 * a, .41 - .113 * a, .261 - .046 * a);
            camera(target + from, target, 72 + 9 * a, 1.2, 1.0, 2);
            aperture = .9;
            focus = length(from);
            glare = .25;
            quiet::key({-.71, .52, -.36});
        }
        {
            Scope medal(brass, -.193, .047f);
            rotate(-PI * .5f, X);
            tally::half(false, true);
        }
        for (int j = 0; j < 35; j++) {
            float v = j / 34.f;
            V knot = brass + V(.015f - .143f * v - .012f * sin(v * 7), .007, -.03f - .176f * v);
            ball(knot, V(.0036, .003, .0052), j % 2 ? BRONZE : GOLD, 6);
        }
        {
            Scope q({-3.517, .009, -.75}, -.19f);
            brit::man(2, 42, 6, 0, 1);
        }
        for (int i = 0; i < 10; i++) {
            Scope side({-3 + 1.31 * i - 1.21 * (t - 204.4), .009, -2.1}, PI);
            brit::man(i < 4 ? 1 : 0, 24 + i, 0, gait(1.21f * (t - 204.4f), 1.34f, 1, PI * .5f + i * .3f), 0);
        }
        street();
    } else {
        float a = beat(207.16, 210);
        V p(-1.54, 1.28, .18);
        camera(p + V(.61 - 1.62 * a, .36f, 5.74), p, 42 - 6 * a, 10, 6, 15, {.61, .145, .221});
        vale({-2.79, .009, 0}, 0, -.238, .088, .92, 0, true);
        extras::childEmotion = {0, .12, 0, .28, .46, 0, .48};
        childOnRoad(-2.11 + .76 * a, 1.31, -.47f + (PI + .47f) * a, .96 * a, 0, .96f * (1 - a), -.1);
        {
            Scope q({.64, .009, -.75}, -.89);
            guardian(2, 0, 10, 0, a);
        }
        if (a > .01)
            aperture = .39;
        street();
        quiet::key({-.73, .41, .72});
        flank();
    }
    dust(.38);
    embers(.32);
}
} // namespace battle
