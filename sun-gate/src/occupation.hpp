#pragma once
#include "harbour.hpp"
#include "column.hpp"
#include "collapse.hpp"

namespace occupy {
using namespace press;
using aster::X;
using aster::Y;
using aster::Z;

void key(V d) {
    sun = normalize(d);
    lightX = normalize(cross(Y, sun));
    lightY = cross(sun, lightX);
}
bool seen(V feet, float r = 1.2f) {
    V p = project(feet + Y);
    float width = max(p.z, 0.f) * W * .5f / focal;
    return p.z > -r && abs(p.x) < width + r && abs(p.y) < width * .5f + r;
}
float stair(float x) {
    return .4f * std::clamp(x - 10.f, 0.f, 12.f);
}
float travel(float u) {
    return 1.56f * u - .56f * ramp((u - .94f) * 1.95f);
}

// The near man's right leg misses its step. His partner takes his weight
// on the following beat. The wrists stay on the other body during both dips.
void support(float u, int d) {
    using namespace aster;
    float way = travel(u);
    auto dip = [](float a) { return ramp((a - .88f) / .31f) * (1 - ramp((a - 1.22f) / .77f)); };
    auto bodyMatrix = [&](float s) {
        bool hurt = s > 0;
        float loss = dip(u - (hurt ? 0.f : .135f));
        float phase = mocap::phase(way, 1.21f) + (hurt ? .46f : .0f);
        auto gait = mocap::sample(phase, false, 1.21f);
        V foot(3.88f + way - (hurt ? .17f : 0.f), .024f, .33f * s);
        foot.y += stair(foot.x);
        Scope actor(foot);
        scaleBy({-1, 1, 1});
        float drop = (hurt ? .112f : .033f) + (hurt ? .292f : .173f) * loss;
        V hip = mirror(gait.hips) - Y * drop;
        Scope body(hip);
        rotate(gait.lean + (hurt ? .42f : .16f) + loss * (hurt ? .26f : .11f), Z);
        rotate(-s * .12f, X);
        return model;
    };
    M farBody = bodyMatrix(-1), nearBody = bodyMatrix(1);
    for (float s : {-1.f, 1.f}) {
        bool hurt = s > 0;
        float loss = dip(u - (hurt ? 0.f : .135f));
        float phase = mocap::phase(way, 1.21f) + (hurt ? .46f : .0f);
        auto gait = mocap::sample(phase, false, 1.21f);
        V foot(3.88f + way - (hurt ? .17f : 0.f), .024f, .33f * s);
        foot.y += stair(foot.x);
        Scope actor(foot);
        scaleBy({-1, 1, 1});
        float drop = (hurt ? .112f : .033f) + (hurt ? .292f : .173f) * loss;
        V hip = mirror(gait.hips) - Y * drop;
        int metal = hurt ? STEEL : GOLD;
        for (float f : {-1.f, 1.f}) {
            auto leg = gait.leg(f);
            V root = mirror(leg.hip) - Y * drop, q = mirror(leg.ankle);
            V knee = brit::joint(root, q, .447f, V(-1, 0, .19f * f));
            greave(d, root, knee, q, leg.pitch, f);
        }
        float lean = gait.lean + (hurt ? .42f : .16f) + loss * (hurt ? .26f : .11f);
        drape(d, .55f, 4.9f * t + s, .32f, 0, 0, lean, hip);
        Scope body(hip);
        rotate(lean, Z);
        rotate(-s * .12f, X);
        breast(d, 5 * t, gait.swing, metal);
        {
            float turn = ramp((u - 1.24f) * 2.17f) * (1 - ramp((u - 2.2f) * 2));
            Scope head({0, .766, 0}, hurt ? .22f : .38f + .84f * turn);
            rotate(hurt ? .146f + loss * .22f : -.17f + .071f * sin(phase), Z);
            helm(d, false, 3.7f * t + s);
        }
        V out = V(-.18f - .121f * gait.swing, .005f, -.42f);
        if (hurt)
            out = V(.244f, -.079f, .415f);
        arm(d, {0, .47f, s * .237f}, out, V(0), s, true, 0, metal);
        // The injured man's left hand stays on the partner's far shoulder.
        // His partner keeps a hand at the small of his back.
        glm::vec4 contact = hurt ? glm::vec4(.031, .529, -.174, 1) : glm::vec4(.159, .148, .128, 1);
        V in = V(glm::inverse(model) * (hurt ? farBody : nearBody) * contact);
        arm(d, {0, .47f, -s * .237f}, in, V(0), -s, true, 0, metal);
    }
}

void drum(float u) {
    float cycle = (u - 7.65f) * TAU * 2.f;
    auto walk = mocap::sample(mocap::phase((u - 7.65f) * 1.34f, 1.34f));
    V hip = walk.hips;
    for (float s : {-1.f, 1.f}) {
        auto l = walk.leg(s);
        brit::leg(2, l.hip, l.ankle, l.pitch, s, false, l.knee);
    }
    brit::Pose pose{hip, -.057f + .022f * sin(cycle), walk.yaw, walk.roll};
    {
        Scope b(hip);
        rotate(pose.angle, Z);
        rotate(pose.yaw, Y);
        rotate(pose.roll, X);
        brit::tunic(3, false, sin(cycle), walk.swing);
        Scope head({.028f, .73f, 0}, -.15f + .18f * sin(2.2f * u));
        brit::head(3, 52, false, .045f + .049f * sin(cycle), .41f);
    }
    V center = hip + V(.398f, -.206f, .07f);
    rod(center - Y * .222f, center + Y * .209f, .236f, NAVY, 32);
    rod(center + Y * .209f, center + Y * .214f, .234f, WHITE, 32);
    for (float s : {-1.f, 1.f}) {
        rod(center + s * .185f * Y, center + s * .214f * Y, .24f, RED, 32);
        rod(center + s * .213f * Y, center + s * .219f * Y, .241f, GOLD, 32);
        V shoulder = pose.upper({.006, .447, .202f * s});
        float lift = .5f - .5f * cos(cycle + (s > 0 ? 0 : PI));
        V hand = hip + V(.218f, .183f + .116f * lift, .288f * s);
        V tip = center + V(.036f, .227f + .392f * lift, .061f * s);
        V axis = normalize(tip - hand);
        brit::sleeve(3, shoulder, hand, s, false, axis);
        rod(hand - .087f * axis, tip, .012f, WOOD, 8);
        ball(tip, V(.021f), BRONZE, 8);
        rod(hip + V(.086, .17, .162f * s), center + V(-.04, .173, .205f * s), .017f, WOOD, 5);
    }
    for (int i = 0; i < 22; i++) {
        auto knot = [&](int k) {
            return center + V(.241f * cos(TAU * k / 22), k % 2 ? .18f : -.18f, .241f * sin(TAU * k / 22));
        };
        rod(knot(i), knot(i + 1), .0076f, LINEN, 5);
        ball(knot(i), V(.013), GOLD, 5);
    }
}

void square(float u) {
    float x = 3.81f + travel(u), front = -8.24f + u * 1.34f;
    bool high = u >= 2.5f && u < 5.7f;
    bool rhythm = u >= 5.7f;
    if (u < 2.5f) {
        float q = u / 2.5f, high = ramp((u + .06f) / .84f);
        V p(x, (1.38f - .18f * std::exp(-4 * abs(u - 1.18f))) * high + .49f * (1 - high), 0);
        V e(x + 3.18f - q * 2.37f, .53f + high * .87f + .057f * cos(u * 12), 1.21f + q * 1.92f);
        camera(e, p, 30 + 12 * q, 19, 5, 13, {.238, .2, .21});
        roll(-.06f + .105f * q + .052f * std::exp(-4 * abs(u - 1.18f)) * sin(27 * u));
        aperture = .74f;
        focus = length(p - e) - .34f;
    } else if (high) {
        float w = (u - 2.5f) / 3.2f, q = .5f * w + .5f * ramp(w);
        V e(2.8f - 8.4f * q, 4.71f + 7.31f * q, 9.71f + 6.68f * q);
        camera(e, {8.48f - q * 3.f, 1.56f + .4f * q, .22f}, 24.5f - 3.1f * q, 43, 17, 48, {.64, .145, .157});
        roll(-.058f + .097f * q);
    } else {
        float q = (u - 5.7f) / 2.3f;
        V p(front + .05f, .82f + .66f * ramp(q * 1.72f), 0);
        V e(front + .89f + .62f * q, .68f + .52f * q, 1.61f + .83f * q);
        camera(e, p, 36.f + 6.f * q, 8.5f, 3.41f, 14, {.29, .17, .18});
        aperture = .93f;
        focus = length(p - e) - .178f;
        roll(.034f * cos(4.7f * q));
    }
    key({-.32f, .71f, .69f});
    port::floor();
    civ::lod = 1;
    civ::stoa();
    collapse::rubble();
    civ::stairs({10, 0, 0}, 19, 4.8f, 12, 28);
    civ::terrace({40, 0, 0}, 36, 42, 4.8f);
    civ::sanctuary({39, 4.8f, 0}, .72f);
    for (int s : {-1, 1}) {
        for (int i = 0; i < 6; i++) {
            float h = (i == 2 || i == 3) ? 1.32f : 9.1f;
            civ::column({-12.f + 4.26f * i, .01f, 10.23f * s}, h, .69f, 14, 1);
        }
        for (int i = 0; i < 4; i++) {
            V p(6.04f * i - 11.f, .56f, s * (7.31f + 1.48f * rnd(i)));
            Scope piece(p, .07f + .71f * rnd(i + 183));
            rotate(-1.61f, Z);
            civ::column({0, 0, 0}, 3.03f, .52f, 11, 1);
        }
    }
    for (int i = 0; i < 1100; i++) {
        float r = .018f + .13f * rnd(i + 57);
        V p(-11 + 21 * rnd(i + 283), .02, 18.f * (rnd(431 + i) - .5f));
        if (abs(p.z) < 2.f)
            r *= .29f;
        if (i % 7 == 0 && abs(p.z) > 4.f)
            r *= 2.3f;
        if (seen(p))
            collapse::shard(p, i, r, i % 4 ? WHITE : BRONZE);
    }
    if (!rhythm) {
        support(u, high ? 1 : 2);
        for (int i = 0; i < 36; i++) {
            float h = .91f + .11f * rnd(i + 31), k = 1.77f + 1.1f * rnd(i + 519);
            float d = k * u - .57f * ramp((u - 1.37f - rnd(i + 19)) / .42f);
            V p(-1.f + 1.79f * (i % 6) + d, .023f,
                (i < 18 ? 1 : -1) * (1.47f + 1.64f * ((i % 18) / 6) + .18f * rnd(i)));
            if (!high && p.z > 0)
                continue;
            p.y += stair(p.x);
            if (!seen(p))
                continue;
            Scope a(p, PI + .13f * (rnd(i + 62) - .5f), h);
            aster::guardian(0, i % 2 ? 1053 + i : 71 + i, 3, mocap::phase(d / h, 2.09f) + rnd(i + 16) * TAU,
                            0);
        }
        for (int i = 0; i < 6; i++) {
            V p(2.7f * i - 3.f, 0, i % 2 ? -6.1f : 5.95f);
            p.y = stair(p.x);
            if (!seen(p))
                continue;
            Scope a(p, PI * .89f + .43f * i);
            aster::guardian(0, 51 + i, i % 2 ? 7 : 8, 0, 1);
        }
    }
    for (int j = 0; j < (high ? 7 : 4); j++)
        for (int k = -8; k <= 8; k++) {
            if (rhythm && k > 0)
                continue;
            float h = .928f + .071f * rnd(j * 71 + k + 2);
            V p(front - j * 1.34f, .017, k * 1.033f);
            if (!seen(p))
                continue;
            Scope s(p, 0, !j && !k ? 1 : h);
            float ph = mocap::phase(u * 1.34f / h, 1.34f) + PI * .5f;
            if (!k && !j && rhythm)
                drum(u);
            else if (length(p - eye) < 6.f && !high)
                brit::man(1, 155 + j * 48 + k, 0, ph, 0);
            else
                column::distant(j * 71 + k, ph);
        }
    for (int i = 0; i < 160; i++) {
        float f = mocap::wrap(.33f * u + rnd(i + 14));
        V p(front - 5 + 6.9f * rnd(i) + 2.86f * f, .18f + f * (.94f + 3 * rnd(i + 375)),
            18 * (rnd(i + 43) - .5));
        if (rhythm && p.z > -.17f)
            continue;
        clouds.push_back(
            {p, .94f + 1.91f * f, .42f * sin(PI * f), i % 5 ? V(232, 207, 170) : V(125, 118, 112)});
    }
    for (int i = 0; i < 70; i++) {
        float f = mocap::wrap(.57f * u + rnd(i + 445));
        V p(3 + 9 * rnd(i) - 1.86f * f, .12f + .82f * f, 14 * (rnd(i + 59) - .5));
        clouds.push_back({p, .42f + 1.07f * f, .26f * sin(PI * f), V(255, 216, 152)});
    }
}
// One hand slips free during recovery. Keep the weighted hand on the line.
void ensign(float u, int d) {
    float c = PI * (u - 8.44f) / .80f;
    float rest = ramp((u - 13.29f) * 2);
    float power = (1.f - rest);
    float beat = cos(2 * c) * power;
    V hip(-.016f + .028f * sin(2 * c) * power, .858f - .046f * beat, .018f * cos(c) * power);
    brit::Pose p{hip, .027f - .148f * sin(2 * c + .61f) * power - .11f * rest, -.127f * sin(c) * power,
                 .092f * cos(c) * power};
    for (float s : {-1.f, 1.f}) {
        V root = hip + .096f * s * Z;
        V ankle(.186f * s, .103f, .163f * s);
        brit::leg(d, root, ankle, 0, s, true, brit::joint(root, ankle, .451f, X));
        float recovery = std::max(0.f, s * sin(c)) * power;
        V hand(.39f - .099f * recovery, 1.27f - .349f * s * cos(c) * power + .17f * s * rest,
               .129f * s * recovery);
        brit::sleeve(d, p.upper({.006, .447, .202f * s}), hand, s, true, Y);
    }
    Scope chest(hip);
    rotate(p.angle, Z);
    rotate(p.yaw, Y);
    rotate(p.roll, X);
    brit::tunic(d, true, sin(2 * c), .14f * sin(c));
    Scope head({.028f, .73f, 0}, -.22f - .15f * sin(c));
    brit::head(d, 217, true, .15f - .21f * beat + .45f * ramp((u - 9.73f) / .71f), .87f, .19f * (beat + 1));
}
void colours(float u, bool british, bool close) {
    V foot(-42.4f, 0, british ? 1.25f : 7.0f);
    Scope staff(foot);
    box({0, .124, 0}, {.91, .248, .91}, GREY);
    box({0, .28, 0}, {.73, .099, .73}, STONE);
    rod(Y * .324f, Y * .79f, .171f, BRONZE, 12);
    rod(Y * .713f, Y * 8.64f, .075f, WOOD, 12);
    for (float y : {.39f, .68f, .81f, 1.82f, 8.19f, 8.5f, 8.57f})
        rod(Y * y, Y * (y + .049f), .102f, GOLD, 12);
    ball(Y * 8.71f, V(.144f), GOLD, 14);
    V arm(.35f, 8.36f, 0);
    rod(Y * 8.36f, arm, .043f, BRONZE, 8);
    ball(arm, {.079, .079, .064}, WOOD, 8);
    rod(arm, arm - Y * 8.24f, .018f, LINEN, 7);
    rod(arm, Y * .67f, .017f, LINEN, 7);
    float pull = 0;
    for (int i = 0; i < 7; i++)
        pull += ramp((u - 8.065f - .8f * i) / .47f) / 7;
    float f = british ? pull : 1 - ramp((u - 10.21f) / 3.09f);
    if (british) {
        Scope sailor({.35, .02, .39f}, PI * .5f);
        ensign(u, close ? 3 : 1);
    } else {
        Scope sailor({.35, .02, .39f}, PI * .5f);
        ensign(u + .41f, 1);
    }
    float y = 2.58f + 5.72f * f;
    auto node = [&](float a, float b) {
        float wave = 10.f * a + 1.4f * b - 5.4f * u + (british ? 0 : 1.71f);
        return V(.068f + a * (.34f * sin(wave) + .26f * sin(wave * .57f)),
                 y - 2.35f * b + a * (.179f * sin(wave * .77f) - .235f),
                 -.071f - 4.55f * a + .105f * a * sin(wave + .44f));
    };
    int n = 120, m = 72;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++) {
            float a = float(i) / n, b = float(j) / m;
            float x = 2 * (a + .5f / n) - 1, y = 2 * (b + .5f / m) - 1;
            int ink = 0;
            if (british) {
                if (abs(x) < .10f || abs(y) < .19f)
                    ink = RED;
                else if (abs(x) < .167f || abs(y) < .32f || abs(abs(x) - abs(y)) < .17f)
                    ink = WHITE;
                else
                    ink = NAVY;
            } else {
                float r = sqrt(3.72f * x * x + y * y), angle = atan2f(y, 1.93f * x);
                bool ray = r > .381f && r < .448f + .405f * powf(.5f + .5f * cos(16 * angle), 2.f);
                ink = (abs(x) > .96f || abs(y) > .94f || r < .337f || ray) ? GOLD : WINE;
            }
            quad(node(a, b), node(a + 1.f / n, b), node(a + 1.f / n, b + 1.f / m), node(a, b + 1.f / m), ink);
        }
}
void harbour(float u) {
    bool close = u < 10.6f, wide = u >= 13.25f;
    if (close) {
        float f = (u - 8) / 2.6f;
        V p(-42.05f, 1.18f + .40f * ramp(f), 1.461f),
            e = p + V(1.88f - .39f * f, -.072f - .183f * f, -.86f + .97f * f);
        camera(e, p, 41 + 5 * f, 9, 7, 142, {.36, .18, .17});
        aperture = .88f;
        focus = length(e - p) - .124f;
        roll(-.067f + .106f * f);
    } else if (!wide) {
        float f = (u - 10.6f) / 2.65f;
        V p(-42.4f, 5.03f + .43f * f, 1.9f - .71f * f),
            e(-27.8f - 1.8f * f, .92f + 4.71f * f, 4.12f - 5.55f * f);
        camera(e, p, 32.f - 2.f * f, 42, 17, 126, {.69, .18, .14});
        roll(-.041f + .07f * f);
    } else {
        float f = (u - 13.25f) / 2.75f, q = .54f * ramp(f) + .46f * f;
        V p(-42 - 20 * q, 6.88f - 3.8f * q, -.62f + 2.1f * q),
            e(-34 + 42 * q, 7.14f + 24.5f * q, -.94f - 6.75f * q);
        camera(e, p, 29.1f - 5.24f * q, 97, 33, 186, {.78, .2, .15});
        roll(.037f * sin(q * PI));
    }
    key({.77f, .52f, -.60f});
    column::harbourStones();
    ocean::water(false, {-45, -2, 0});
    colours(u, true, close);
    colours(u, false, close);
    for (int j = 0; j < 3; j++)
        for (int k = -5; k <= 5; k++) {
            int id = j * 30 + k + 51;
            V p(-103 - 66 * j - 17 * rnd(id), -2 + .15f * sin(u + id), k * 51 + 16 * j + 9 * rnd(id + 74));
            if (!seen(p, 52))
                continue;
            Scope bark(p, .82f + (.47f * rnd(id + 47) - .31f), .75f + .24f * rnd(id + 97));
            rotate(.04f * sin(1.8f * u + id), X);
            sea::ship(!j && abs(k) <= 2 ? 1 : 0);
        }
    if (wide) {
        for (int k = -8; k <= 8; k++) {
            V p(-51.f - 18 * rnd(k + 82), -2 + .15f * sin(u + k), k * 11 - 3.2f * rnd(k + 51));
            Scope boat(p, .36 + .88 * rnd(k + 47));
            sea::skiff();
        }
    }
    for (int k = -54; k <= 54; k++)
        for (int j = 0; j < (wide ? 12 : 3); j++) {
            if (k >= -3 && k <= 9)
                continue;
            float step = 1.34f * max(0.f, 14.35f - u - .065f * (j % 3));
            V p(-43.19f + 1.14f * j + step, .017f, k * .891f);
            if (!seen(p))
                continue;
            int id = k + j * 85 + 79;
            Scope sentry(p, PI, .922f + .068f * rnd(id));
            float ph = mocap::phase(-step, 1.34f) + .5f * PI;
            if (j == 1 && k % 11 == 0)
                brit::man(0, id, 4, ph, 0);
            else
                column::distant(id, ph);
        }
    if (wide) {
        for (float s : {-1.f, 1.f}) {
            V base(-25, 0, s * 21);
            box(base + Y * .32f, {5.8, .64, 5.8}, WHITE);
            box(base + Y * 2.4f, {4.75, 3.84, 4.75}, STONE);
            box(base + Y * 4.48f, {5.46, .48, 5.46}, WHITE);
            Scope statue(base + Y * 4.72f, -.19f * s, 7.8f);
            aster::guardian(1, 84, 5, 0, 0);
        }
    }
    for (int i = 0; i < 80; i++) {
        float q = mocap::wrap(.211f * u + rnd(98 + i));
        V p(-64 - 81 * rnd(i), -2 + q * 18, 276 * (rnd(i + 313) - .5f));
        clouds.push_back({p, 7 + 11 * q, .23f * sin(q * PI), V(247, 225, 178)});
    }
}
void cut(float u) {
    if (u < 8.f)
        square(u);
    else
        harbour(u);
}
} // namespace occupy
