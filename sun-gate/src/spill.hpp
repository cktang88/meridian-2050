#pragma once
// The flank becomes a crowd. Each row inherits its front man's motion with a
// different delay. The close views and crane view share one space and clock.
namespace spill {
using namespace press;
using aster::X;
using aster::Y;
using aster::Z;
float u;
float cue(float a, float b) {
    return ramp((u - a) / (b - a));
}
float pulse(float a, float b, float c) {
    return cue(a, b) * (1 - cue(b, c));
}

// Movement studies at 120 Hz, see MOTION.md for data attribution.
// CMU 18_03 and 19_03 are a paired resistance performance. The actors'
// hips descend 10–14 cm during opposing effort and separate on release.
// 81_05 and 82_07, moving a heavy load, show asymmetric steps and a
// further 6 cm dip under strain. The following timing is staged for the cut.
struct File {
    int i;
    float delay, close, load, turn, fight, crest, surge, x, z;
    brit::Pose panel;
    File(int row) : i(row) {
        delay = i ? .037f * i + .24f * rnd(130 + i) : 0;
        float f = u - delay;
        auto step = [&](float a, float b) { return ramp((f - a) / (b - a)); };
        close = step(.02, .66);
        load = step(.38, .73) * (1 - step(.94, 1.56));
        turn = step(2.63f, 3.34f) * (i == 0 || i == 4 || i == 9 ? 1.f : .25f * rnd(i));
        fight = step(3.23f, 3.94f) * (1 - step(4.49f, 5.63f));
        crest = step(4.22f, 5.87f);
        surge = step(5.55f, 5.91f) * (1 - step(5.91f, 6.63f));
        float bow = i ? .63f + .36f * cos(.77f * i + .35f) : 1.f;
        x = -.93f + .41f * step(.58, 1.44) + .56f * step(1.51f, 2.61f) + .51f * step(2.78f, 3.97f) -
            .108f * step(3.83f, 4.16f) + 1.43f * bow * crest + .095f * surge + .105f * sin(i * 1.71f);
        z = -i * (.986f - .127f * step(.53f, 4.26f)) + .064f * sin(3.71f * f + 1.1f * i);
        panel = {{x, 1.17f - .13f * load - .11f * crest + .054f * sin(f * 5 + i), z + .126f},
                 .029f + .13f * load - .26f * surge,
                 .217f + .14f * sin(3 * f + i),
                 .037f * sin(5.37f * f)};
        // Only three boards slip free. Each drifts to a different angle.
        if (i == 0 || i == 4 || i == 9) {
            panel.base += V(.106f * turn, 0, .41f * turn);
            panel.base.y = glm::mix(panel.base.y, .114f, turn);
            panel.angle = glm::mix(panel.angle, -1.5708f, turn);
            panel.yaw = glm::mix(panel.yaw, .026f, turn);
            panel.roll += .27f * sin(PI * turn);
            panel.base.y =
                max(panel.base.y, .119f + .502f * abs(cos(panel.angle)) + .33f * abs(sin(panel.roll)));
            if (turn >= 1) {
                float release = ramp((f - 3.34f) / .66f);
                panel.base.x = glm::mix(panel.base.x, .63f + .105f * sin(i * 1.71f), release);
                panel.base.z = glm::mix(panel.base.z, -i * .859f + .866f, release);
                panel.roll = (panel.roll + .079f * sin(10.f * release)) * (1 - release);
            }
        }
    }
};

brit::Pose body(const File &f, bool roman, int row) {
    int seed = f.i * 91 + row * 17 + int(roman);
    float phase = u * (4.6f + rnd(seed)) + .75f * seed, a = roman ? 1.f : -1.f;
    float lean = roman ? .142f + .17f * f.load - .22f * f.crest - .21f * f.surge
                       : -.145f - .215f * f.close - .137f * f.fight + .128f * f.surge;
    float depth = (roman ? .476f : .712f) + (roman ? .04f : .79f) * (1 - f.close);
    depth += row * ((roman ? .921f : .97f) - .255f * f.crest - .081f * f.close);
    depth -= f.turn * (roman ? .101f : .243f) + f.surge * .053f;
    // The front pair turn together, then the mass behind straightens them.
    float drag = row ? 0.f : f.turn * pulse(3.42f + f.delay, 3.92f + f.delay, 4.41f + f.delay);
    float twist = row ? 0.f : f.turn * pulse(4.11f + f.delay, 4.65f + f.delay, 5.16f + f.delay);
    depth += .054f * drag - .038f * twist;
    lean += .053f * drag - (roman ? .014f : .061f) * twist;
    float shift = (row ? .042f * sin(phase) : 0);
    if (row > 1)
        shift += .112f * cos(7.63f * seed);
    float h = .91f - .127f * f.close - .06f * f.load + .041f * sin(phase + .62f) - .052f * f.surge -
              .046f * f.fight - (roman ? .121f : .087f) * drag - (roman ? .088f : .013f) * twist +
              (rnd(seed + 140) - .5f) * .084f;
    float roll =
        .108f * sin(phase * .59f) + .172f * f.fight + .13f * f.surge * a - .24f * drag + .16f * twist;
    float turn = .19f * sin(phase * .46f) + a * .23f * f.fight - .12f * f.turn + .42f * drag - .37f * twist;
    return {{f.x + a * depth + shift, h,
             f.z + .067f * sin(phase * .62f) + a * (-.046f * f.turn + .092f * drag - .075f * twist)},
            lean + .064f * sin(phase) + .044f * cos(phase * 1.7f),
            turn,
            roll};
}

// The ankle is fixed in world X throughout each planted part of the step.
// A loose chip leaves the leading shoe once and travels past the lens.
void feet(const File &f, const brit::Pose &p, int row, int detail, bool roman) {
    int seed = 11 * f.i + 16 * row + 2 * int(roman);
    for (float s : {-1.f, 1.f}) {
        float stride = .544f + .18f * rnd(102 + seed);
        float offset = rnd(seed + 61) + (s < 0 ? .5f : 0);
        float d = p.base.x / stride + offset;
        float cycle = d - floorf(d);
        float sweep = sat((cycle - .29f) / .42f);
        float pitch = (roman ? -.18f : .24f) * sin((sweep - .5f) * PI) * sin(sweep * PI);
        float lift = .114f * sin(PI * sweep);
        float x = (floorf(d) + ramp(sweep) - offset) * stride;
        if (!roman && row == 0 && f.i == 0 && s > 0) {
            float kick = pulse(1.45, 1.68, 2.46);
            float drive = cue(1.64, 2.06);
            x = glm::mix(x, -1.218f + .698f * drive, kick);
            lift = glm::mix(lift, .122f * sin(PI * drive), kick) + .062f * pulse(1.93f, 2.09f, 2.48f);
            pitch = glm::mix(pitch, -.127f * sin(PI * drive) + .263f * pulse(1.95, 2.11, 2.39), kick);
        }
        V hip = p.base + Z * (.094f * s);
        V foot(x, .009f + brit::footFloor(pitch) + lift + (roman ? .045f : 0.f),
               f.z + s * (.171f + .052f * rnd(seed)) + ((roman ? .09f : -.09f) * f.turn));
        V knee = brit::joint(hip, foot, .45, V(roman ? -1 : 1, .016, .41f * s));
        if (roman)
            aster::greave(detail, hip, knee, foot, pitch, s);
        else
            brit::leg(detail, hip, foot, pitch, s, false, knee);
    }
}

void actor(const File &f, bool roman, int row, int detail) {
    auto a = body(f, roman, row);
    if (!battle::visible(a.base - .89f * Y, 1.02f))
        return;
    int key = 119 + f.i * 13 + row;
    float life = u * 5.76f + key * 1.61f;
    float strain = .56f * f.load + .42f * f.fight + .38f * f.surge;
    feet(f, a, row, detail, roman);
    if (roman && row == 1)
        aster::drape(detail, 0, life, 0, 0, 0, a.angle, a.base);
    {
        Scope root(a.base);
        rotate(a.angle, Z);
        rotate(a.yaw, Y);
        rotate(a.roll, X);
        if (roman) {
            aster::breast(detail, life, .18f, STEEL);
            Scope head({-.014, .775, 0}, -.59f * a.yaw + .293f * f.fight + .14f * f.surge);
            rotate(-.6f * a.angle + .131f * strain - .08f * sin(life), Z);
            aster::helm(detail, false, life);
        } else {
            brit::tunic(detail, false, sin(life) * .18f, .15f + strain);
            Scope head({.023, .737, 0}, -.69f * a.yaw - .262f * f.fight - .11f * f.load);
            brit::head(detail, key, false, -.77f * a.angle - .209f * strain + .094f * sin(life),
                       .51f + strain, .38f * strain);
        }
    }
    auto opponent = body(f, !roman, 0);
    auto next = body(f, roman, max(0, row - 1));
    for (float s : {-1.f, 1.f}) {
        V shoulder = a.upper({.017, .463, s * (roman ? .217f : .186f)});
        V hand;
        if (row > 0) {
            hand = next.upper({roman ? .128f : -.123f, .358f + .134f * s + .031f * sin(life), s * .164f});

        } else {
            float z = roman ? .22f * s - .076f : .235f * s - .014f;
            V grab = f.panel.upper({roman ? .015f : -.108f, s * (roman ? .124f : .243f), z});
            // Stagger the contacts on the near side. The red sleeve
            // travels over the shoulder and the vambrace clears it below.
            V grapple = opponent.upper({roman ? .064f : -.083f,
                                        .455f + (roman ? -.087f : .11f) * s + .014f * sin(life),
                                        (roman ? .19f : .202f) * s});
            hand = glm::mix(grab, grapple, ramp(f.turn * 1.61f));
            if (!roman)
                hand = glm::mix(a.upper({.316f, .132f + .132f * s, .267f * s}), hand,
                                ramp((f.close - .46f) * 2.4f));
        }
        V reach = hand - shoulder;
        float reachLimit = roman ? .697f : .679f;
        if (length(reach) > reachLimit)
            hand = shoulder + reachLimit * normalize(reach);
        if (roman)
            aster::arm(detail, shoulder, hand, Y, s, true, 0, STEEL);
        else
            brit::sleeve(detail, shoulder, hand, s, false, Y);
    }
    if (roman && row == 0) {
        Scope shield(f.panel.base);
        rotate(f.panel.angle, Z);
        rotate(f.panel.yaw, Y);
        rotate(f.panel.roll, X);
        aster::standardBoard(detail, key);
    }
}

void street() {
    column::harbourStones();
    civ::lod = 0;
    if (u < 5.1f)
        civ::stoa();
    if (u >= 5.1f) {
        // The civic insignia lies just beyond the parapet, visible as the
        // lens rises high enough to clear the men in the foreground.
        Scope mosaic({7.15f, .015f, -3.69f});
        rotate(-PI * .5f, X);
        civ::disk(0, 0, 0, 3.02f, BRONZE, 72);
        civ::disk(0, 0, .005f, 2.95f, WHITE, 72);
        civ::disk(0, 0, .011f, 2.62f, NAVY, 72);
        civ::sun({0, 0, .018f}, 2.43f, 32);
        for (int i = 0; i < 64; i++) {
            float v = TAU * i / 64;
            tri(civ::arc(v, 2.91f, .017f), civ::arc(v + .091f, 2.91f, .017f),
                civ::arc(v + .046f, 2.67f, .017f), i % 2 ? GOLD : WINE);
        }
    }
    for (int i = -2; i <= 13; i++) {
        float z = -1.29f * i;
        for (int j = 0; j < 3; j++)
            box({3.57f, .157f + .31f * j, z}, {.61f, .306f, 1.284f}, j == 1 ? STONE : WHITE);
        box({3.57f, .949f, z}, {.761f, .094f, 1.284f}, BRONZE);
        float a = i == 0 ? max(0.f, u - 5.83f) : 0.f;
        float s = ramp(a / .36f);
        float edge = sat((a - .201f) / .449f);
        float y = 1.086f + .275f * sin(s * PI) - .985f * edge * edge +
                  max(0.f, (a - .65f) * (1.1f - 4.9f * (a - .65f)));
        Scope cap(V(3.57f + .927f * s, y, z + .198f * s), -.296f * s);
        rotate(-PI * s, Z);
        box(V(0), {.891, .18, 1.279}, WHITE);
        if (i % 3 == 1) {
            box({0, .294, 0}, {.64, .5, .72}, STONE);
            box({0, .564, 0}, {.711, .089, .79}, WHITE);
            ball({0, .721, 0}, V(.179), BRONZE, 9);
        }
    }
    float a = max(0.f, u - 1.96f);
    V tile(-.38f + 1.47f * min(.76f, a), .038f + max(0.f, a * (2.24f - 4.905f * a)),
           .305f + 1.27f * min(.76f, a));
    {
        Scope piece(tile, .92f - .778f * min(.62f, a));
        rotate(TAU * sat(a / .456f), Z);
        box(V(0), {.326, .061, .251}, GREY);
    }
    for (int i = 0; i < 102; i++) {
        float q = sat(a / (.31f + rnd(i) * .46f)), k = 1.03f * rnd(i + 313) + .13f;
        V p(-.44f + .19f * rnd(i) + q * k, .026f + k * 1.79f * q * (1 - q),
            .14f + .12f * rnd(i + 7) + q * .79f * sin(i * 7.8f));
        Scope grain(p, 3.82f * i + q * 6.2f);
        box(V(0), V(.011f + .032f * rnd(i + 45)), i % 3 == 0 ? GREY : STONE);
    }
    battle::puff({-.45, .17, .21}, (u - 1.96f) / .84f, .59f, 11);
    battle::puff({-.75, .063, .18}, (u - 2.48f) / .39f, .33f, 6);
    battle::puff({.41, .1, .65}, (u - 3.36f) / .62f, .51f, 7);
    battle::puff({3.33f, 1.19f, .1f}, (u - 5.83f) / 1.03f, 1.18f, 10);
    battle::puff({4.58f, .12f, .1f}, (u - 6.48f) / 1.12f, .88f, 12);
}

void cut(float seconds) {
    u = seconds;
    File front(0);
    if (u < 1.60f) {
        float a = cue(0, 1.6f);
        camera({-3.28f + 1.36f * a, 2.26f - .68f * a, 1.86f - .94f * a}, {front.x + .12f, 1.26f, -.67f}, 32,
               12, 4, 11);
        roll(-.071f - .089f * front.load);
    } else if (u < 2.64f) {
        float a = cue(1.60, 2.64);
        V c(front.x - .41f, .249f, .169f);
        camera(c + V(.318f - .58f * a, -.093f, 2.12f), c, 43, 7, 2.2, 5.6);
        aperture = .59f;
    } else if (u < 5.10f) {
        float a = cue(2.64f, 5.10f);
        V c(front.x, 1.28f + .14f * a - .082f * front.fight, .041f);
        camera(c + V(-1.14f + 2.08f * a, .489f - .822f * a, 2.67f - .51f * a), c, 40, 8, 2.45, 7.1);
        roll(.116f - .28f * front.fight);
        aperture = .62f;
    } else {
        float a = cue(5.10, 7);
        camera({.458f - 2.88f * a, 3.49f + 8.87f * a, 4.86f - .79f * a},
               {1.73f - .63f * a, .742f, -1.21f - 2.19f * a}, 29, 22, 13, 26);
        roll(.09f + .16f * a);
    }
    for (float k : {.66f, 1.96f, 3.36f, 4.65f, 5.83f, 6.48f})
        battle::quake(t - u + k, k == 5.83f ? .93f : .44f);
    quiet::key({-.47, .82, .63});
    street();
    for (int i = 0; i < (u >= 5.1f ? 17 : 8); i++) {
        File f(i);
        int detail = i == 0 && u < 5.1f ? 2 : i < 3 ? 1 : 0;
        for (bool roman : {false, true}) {
            actor(f, roman, 0, detail);
            actor(f, roman, 1, i < 2 ? 1 : 0);
        }
        if (u >= 5.1f)
            for (int j = 2; j <= 10; j++) {
                auto q = body(f, false, j);
                if (!battle::visible(q.base - .88f * Y))
                    continue;
                Scope rear({q.base.x, .01f, q.base.z + .071f * sin(i * 6.1f + j * 5.1f)},
                           .172f * sin(i * 8.91f + j), .952f + .102f * rnd(i * 7 + j));
                column::distant(i * 76 + j, mocap::phase(q.base.x, 1.34f) + j * .623f + i * .91f);
            }
    }
    battle::dust(.37f);
    battle::embers(.19f);
}
} // namespace spill
