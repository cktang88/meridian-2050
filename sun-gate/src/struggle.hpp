#pragma once
namespace battle {
// Long lenses share the same street axis as the masters. The foreground pair
// gradually separates from the crush, leaving a view of the road to the gate.
void field(float x, int first, int last, int rows, bool wide) {
    for (int i = first; i <= last; i++) {
        float z = i * 1.21f, when = 157.5f + 4.74f * rnd(i + 35), bias = .21f * sin(i * 31.3f);
        float hit = jab(when, .37, .51), fall = sat((t - when - .11f) / .92f);
        float counter = jab(when - 1.12f, .51, .31);
        float breakTime = 158.2f + 4.97f * rnd(91 * i);
        float loss = i % 3 == 0 ? sat((t - breakTime) / .81f) : 0;
        float gap = 1.25f - .29f * hit - .12f * counter + .08f * sin(2 * t + i);
        float q = x + bias + .21f * sin(2.07f * t + i);
        for (int j = 0; j < rows; j++) {
            if ((!j && !i) || (t > 176 && i==1 && j<=1))
                continue;
            int k = i + j * 38 + 219;
            float h = height(k), a = rnd(k);
            float spread = j * (1.34f + .15f * a);
            V west(q - gap - spread, .01, z + .06 * a), east(q + gap + spread, .01, z + .07 * a);
            if (fall > 0 && i % 3 != 0 && !j)
                west.x = x + bias - 1.07f;
            if (loss && !j)
                east.x = x + bias + 1;
            if (visible(west)) {
                float d = length(west - eye);
                Scope s(west, .22f * (a - .5f), h);
                if (!j && fall > 0 && i % 3 != 0)
                    brit::man(d < 5.9 ? 1 : 0, k, 6, 0, fall);
                else if (j > 1 && d > 10)
                    column::distant(k, 2.8f + sin(t * 1.45f + i) * .4f);
                else if (j)
                    brit::man(0, k, j == 2 && i % 5 == 0 ? 4 : 1, 0, .23f + .082f * sin(t * 3 + i * 2));
                else
                    brit::man(d < 4.8 ? 1 : 0, k, 3, -hit * .8f,
                              sat(.21f + .153f * sin(t * 6 + i) + counter));
            }
            if (visible(east)) {
                int key = i >= 1 ? k + 1000 : k;
                float d = length(east - eye);
                Scope g(east, -.16f * (a - .5f), h);
                if (loss && !j)
                    guardian(d < 5.9 ? 1 : 0, key, 7, 0, loss);
                else if (!j)
                    guardian(d < 5.8 ? 1 : 0, key, 4, -counter * .65f,
                             .24f + .146f * cos(t * 5.7 + i) + hit * .58f);
                else
                    guardian(0, key, 2, a * TAU, .19 + .12 * sin(3 * t + i));
                if (j == 2 && i % 5 == 1)
                    banner({0, 0, .41}, k);
            }
        }
        if (i && abs(t - when) < .5)
            shards({q, 1.43, z + .16}, 2.63f * (t - when), .49);
    }
    if (wide)
        remnants();
    dust(.27);
    embers(.64);
}
void track(V center, float bearing, float r, float y, float mm, float tilt, float strength) {
    V point = center + V(sin(bearing) * r, y, cos(bearing) * r);
    // Follow a shoulder with small delayed deviations in pan, height and roll.
    float a = sin(10.81f * t) + .48f * sin(t * 16.8f);
    point += strength * V(.018f * a, .027f * cos(12.7f * t), .005f * sin(37 * t));
    camera(point, center, mm, r < 3.5f ? 5 : 14, r + 1, 10, {.291, .157, .207});
    roll(tilt + strength * .011f * sin(t * 9.2f));
    aperture = .69f;
    quiet::key({-.64, .52, .44});
}
void crash() {
    // Intercut three collisions in a single front and a fall on either side.
    float x = -2.56f;
    V p(x, 1.12, .02);
    float e = jab(155.8, .53, .59), retreat = jab(156.34, .39, .51);
    float hb = jab(157, .38, .43), soldierLoss = sat((t - 157.16f) / .86f);
    float q = jab(159.4, .29, .64), shove = jab(160, .39, .67);
    float strike = jab(162.99, .75, .45), e2 = jab(164.34, .49, .53);
    int last = 0;
    bool wide = false;
    if (t < 156.72f) {
        float a = beat(155, 156.72);
        track(p + V(0, 0, .22), -.21 + .46 * a, 5.71f - .87f * a, -.68f + .24f * a, 36, .046f - .086f * a,
              .7);
        quake(155.8f, .51);
    } else if (t < 158.78f) {
        float a = beat(157, 157.98), r = beat(156.72, 158.7);
        V goal = p + V(-.61f - 1.35f * a, .14f - .91f * a, .07);
        track(goal, .93f - .76f * r, 3.35 - .47 * r, .23f - .49f * a, 38 + 18 * a, -.091f * a, .51);
        quake(157, .65);
        quake(157.9, .58);
    } else if (t < 160.58f) {
        float a = beat(158.78, 160.58), l = jab(159.52, .27, .51);
        track(p + V(.21f, .294, .163), -.72f + .61f * a, 3.37, .34f - .54f * a, 47 + 21 * l, .09f - .16f * a,
              .46);
        quake(159.4f, .54f);
        shutter += .43f * jab(159.32, .14, .086);
    } else if (t < 162.38f) {
        float a = beat(160.58f, 162.38f);
        camera({x - 4 + 7 * a, 10.63 - 1.5 * a, 9}, {x, .67, 1.8}, 32, 31, 14, 25);
        roll(.24f - .54f * a);
        last = 7;
        wide = true;
    } else if (t < 163.87f) {
        float a = beat(162.38, 163.87);
        track(p + V(.142, .168, .14), .36f + .36f * a, 4.81 - 1.67 * a, -.614, 37 + 10 * a, -.085f, .47);
        quake(163, .89);
    } else {
        float a = beat(163.87, 166);
        track(p + V(-.92, .02, .08), -.16f - .43f * a, 6.23f - .75f * a, .1 + .48 * a, 37, .067f, .53);
        quake(164.43, .54);
    }
    street(wide);
    field(x, -6, last, wide ? 4 : 2, wide);
    if (t < 158.78f) {
        {
            Scope west({x - .99, .009, .041});
            brit::man(2, 42, soldierLoss ? 6 : 3, -retreat, soldierLoss ? soldierLoss : e);
        }
        {
            Scope east({x + .96, .009, .033});
            guardian(2, 1, 4, -retreat, hb + .92f * e);
        }
        shards(p + V(-.06, .33, .19), (t - 155.8f) * 2.35f, .76);
        shards(p + V(-.12, .28, .216), (t - 157) * 2.82f, .63);
        puff(p + V(-1.57, -1, .08), (t - 157.74f) / .83f, .48, 9);
    } else {
        {
            Scope west({x - .922, .009, .022});
            brit::man(wide ? 1 : 3, 3, 3, -shove * .85f + q * .37f, q + strike + e2);
        }
        {
            Scope east({x + .97, .009, .033});
            guardian(wide ? 1 : 2, 0, 4, -.85f * e2, sat(.171f + q + shove + strike));
        }
        {
            Scope fallen({x - .957, .009, -.75}, -.19f);
            brit::man(0, 42, 6, 0, 1);
        }
        for (float at : {159.4f, 163.f, 164.34f})
            shards(p + V(-.055, .33, .19), (t - at) * 2.18f, .69);
    }
}
void childOnRoad(float x, float z, float yaw, float progress, float active, float reach, float look,
                 bool show = true) {
    extras::heldProp = quiet::brass;
    extras::kid({x, .01, z}, yaw, mocap::phase(progress, 1.685f), active, reach, show, look, 0);
    extras::heldProp = nullptr;
}
void stagger() {
    float fall = sat((t - 166.38f) / .936f);
    float lift = beat(174.86, 176.94);
    float h = fall - lift;
    V p(-1.58, .009, .02);
    if (t < 168.29f) {
        float a = beat(166.39f, 167.27f), b = beat(166, 168.29);
        V target = p + V(-.12 - .69 * a, 1.52 - .74 * a, 0);
        track(target, .89f - .75f * b, 3.85 - .59 * b, .24f - .55f * b, 42 + 12 * a, -.042 - .335 * a, .59f);
        quake(167.1f, .98);
        shutter += .29f * jab(166.93, .19, .24);
        street();
        {
            Scope s(p);
            guardian(2, 0, 8, 0, h);
        }
        {
            Scope s({-3.46, .012, .1});
            brit::man(2, 3, 3, 0, jab(166.45, .37, .78));
        }
        field(-2.56, -4, 0, 1, false);
        puff({-2.04, .27, .034}, (t - 167.1f) / 1.24f, .76f, 13);
    } else if (t < 170.87f) {
        // Afterimage on blue-black tissue.
        float a = beat(168.29f, 170.87f);
        V target = p + V(-.803, .893, .015);
        camera(target + V(-.42 + .12 * a, -.121f, 1.71 + .2 * a), target, 62 + 18 * a, 2.3, 1.9, 3);
        roll(-.36f + .19f * a);
        etch = .95f - .51f * beat(170.25, 170.87);
        aperture = .33;
        Scope g(p);
        guardian(2, 0, 8, 0, 1);
    } else if (t < 172.83) {
        // His view along the ground. She has stepped out of the arch.
        float u = t - 170.87f;
        V c(4.33 - 2.48 * u, .01, 1.12);
        camera({-1.79, .39, .847}, c + V(0, .92, 0), 33 + 9 * beat(170.87, 172.83), 8, 5, 17);
        roll(-.24f + .19f * beat(170.87, 172.83));
        aperture = .44;
        street();
        extras::childEmotion = {0, .34, .31, .12, 0, .1, -.39};
        childOnRoad(c.x, c.z, 0, 2.48f * u, 2, .13f, .12f);
        remnants();
        dust(.31);
        embers(.45);
    } else {
        float u = beat(172.83, 174.54), c = beat(174.63, 176.93);
        V kid(-.57 - .56 * u, .01, 1.04 - .33 * u);
        V target = glm::mix(V(-1.48, .981, .58), V(-1.81, 1.39, .14), c);
        track(target, -.33f + .48f * u, 3.33f + 1.21f * c, .12f, 43 + 4 * u - 9 * c, -.045f, .11f);
        street();
        dust(.22);
        embers(.29);
        extras::childEmotion = {0, .33f, .23f, .14f, .12f, -.16f, -.3f + .55f * c, quiet::lid(t, 174.5)};
        childOnRoad(kid.x, kid.z, 0, .565f * u, .67f * (1 - u), .13f + .48f * u - .40f * c, .082f + .15f*c);
        {
            Scope g(p);
            guardian(2, 0, 9, 0, lift);
        }
    }
}
} // namespace battle
