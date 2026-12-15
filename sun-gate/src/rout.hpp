#pragma once
// Two uninterrupted pieces of action, filmed on several lenses.
namespace rout {
using namespace press;
using aster::guardian;
using aster::X;
using aster::Y;
using aster::Z;
using battle::beat;
constexpr V mark(-4.23, .007, 0);
float age(float start) {
    return max(0.f, t - start);
}
float lift(float elapsed, float v) {
    return max(0.f, elapsed * (v - 4.905f * elapsed));
}

// A long fall. The hem has inertia and settles later than the staff.
void colours(float tip) {
    float hit = age(160.72);
    float angle = PI * .5f * tip - .36f * lift(hit, 1.45f);
    V direction(.017f * cos(angle), cos(angle), sin(angle));
    V base(.225f - .16f * tip, .47f - .421f * tip, .194f);
    V peak = base + 3.33f * direction;
    rod(base, peak + .12f * direction, .027f, WOOD, 10);
    ball(peak + .14f * direction, V(.065f), GOLD, 10);
    cone(peak + .19f * direction, peak + .34f * direction, .041f, .001f, GOLD, 9);
    float rest = beat(160.74, 161.26);
    auto cloth = [&](float u, float v) {
        float wind = 8.f * t - 8.13f * u + 1.96f * v;
        float wave = .154f * sin(wind) + .043f * sin(1.81f * wind);
        V p = peak - 1.625f * v * direction;
        p.x -= u * (2.37f + .049f * sin(wind) * (1 - rest));
        p.z += u * (wave * cos(angle) + .084f * sin(u * 17 + v));
        p.y += u * ((1 - rest) * (.09f * sin(wind) - .068f + .67f * tip * sin(u * PI * .62f)) +
                    .036f * sin(14 * u + 2.1f * v) + .016f * sin(32 * u - 5 * v));
        return V(p.x, max(.015f, p.y), p.z);
    };
    constexpr int cols = 96, rows = 64;
    V prev[cols + 1];
    for (int j = 0; j <= rows; j++) {
        V before, above;
        for (int i = 0; i <= cols; i++) {
            V p = cloth(float(i) / cols, float(j) / rows);
            if (i && j) {
                float x = abs((2 * i - 1.f) / cols - 1), y = abs((2 * j - 1.f) / rows - 1);
                int ink = x < .122f || y < .17f                        ? RED
                          : x < .196f || y < .28f || abs(x - y) < .15f ? WHITE
                                                                       : NAVY;
                quad(above, prev[i], p, before, ink);
            }
            if (j)
                above = prev[i];
            prev[i] = before = p;
        }
    }
}

float pull() {
    float a = age(163.56f);
    return .91f * a * beat(163.56, 164.07) + .023f * sin(a * 11.f);
}
void rescue(float tip) {
    int d = t > 161.22 && t < 163.48 ? 1 : 2;
    float down = beat(159.57, 160.51), fold = beat(159.54, 160.07);
    float reach = beat(162.85, 163.63), strain = beat(163.54, 163.98);
    float travel = pull(), bump = lift(age(160.52), 1.01f);
    // Hip contact before shoulder contact. The rescuer keeps both hands
    // constrained to the coat while taking alternating backward steps.
    brit::Pose p{{-.51f * down - travel, .943f - .28f * fold - .47f * down + bump + .031f * strain, 0},
                 -.39f * sin(fold * PI) + 1.545f * beat(159.87, 160.62) - .44f * strain,
                 .075f * sin(4 * t) * (1 - down),
                 -.085f * down};
    {
        Scope body(p.base);
        rotate(p.angle, Z);
        rotate(p.yaw, Y);
        rotate(p.roll, X);
        brit::tunic(d, false, 0, .6f);
        Scope head({.03f, .727f, 0});
        brit::head(d, 64, false, -.143f * down - .095f * strain, .33f);
    }
    for (float s : {-1.f, 1.f}) {
        V h = p.base + .092f * s * Z;
        float pitch = .91f * down;
        V foot(.182f * s + down * (s > 0 ? .061f : .444f) - travel, brit::footFloor(pitch),
               s * (.11f + .12f * down));
        brit::leg(d, h, foot, pitch, s, false, brit::joint(h, foot, .452f, V(1, 0, .19 * s)));
        V hand(.23f, 1.03f + (s < 0 ? .46f : 0), .166f);
        hand = glm::mix(hand, p.upper({.049, .10, .433 * s}), beat(159.83, 160.53));
        brit::sleeve(d, p.upper({.016, .465, .194 * s}), hand, s, false, V(0));
    }
    colours(tip);
    if (t < 161.22)
        return;
    auto walk = mocap::sample(-mocap::phase(travel, 1.19f), false, 1.19f);
    float step = beat(161.22, 162.97);
    brit::Pose q{{-3.74f + 2.10f * step - travel, walk.hips.y - .32f * reach + .176f * strain, walk.hips.z},
                 -.1f - .96f * reach + .63f * strain + .045f * sin(t * 9),
                 walk.yaw,
                 walk.roll};
    {
        Scope body(q.base);
        rotate(q.angle, Z);
        rotate(q.yaw, Y);
        rotate(q.roll, X);
        brit::tunic(d, false, 0, .3f);
        Scope neck({.025, .73, 0});
        brit::head(d, 71, false, .24f - .52f * strain, .62f, .21f);
    }
    auto approach = mocap::sample(mocap::phase(2.1f * step, 1.34f));
    for (float s : {-1.f, 1.f}) {
        auto leg = (step < 1 ? approach : walk).leg(s);
        V hip = q.base + Z * (.092f * s), foot = leg.ankle;
        foot.x += q.base.x;
        foot.z *= 1.41f;
        foot.y = max(foot.y - .043f, brit::footFloor(leg.pitch));
        brit::leg(d, hip, foot, leg.pitch, s, false, brit::joint(hip, foot, .452f, V(1, 0, .25 * s)));
        V hand = glm::mix(q.upper({.26, .11, .22 * s}), p.upper({.064, .424, .226 * s}), reach);
        brit::sleeve(d, q.upper({.015, .446, .191 * s}), hand, s, false, V(0));
    }
}
void ranks() {
    for (int i = -8; i <= 7; i++) {
        if (abs(i) <= 1 || i == 2)
            continue;
        for (int j = 0; j < 4; j++) {
            int k = 480 + 17 * i + j;
            float start = 161.31f + .175f * (i + 5) + .224f * j + .139f * rnd(k);
            float fall = sat((t - start) / .831f);
            float z = i * 1.19f;
            float advance = min(.8f, age(160.74) * .56f);
            if (j > 0)
                advance += min(.69f * j, age(162.33f + .27f * j) * .79f);
            V west(-4.89f - 1.48f * j + advance, .01f, z), east(-1.83f + 1.53f * j, .01f, z);
            if (i > 0 && (t < 161.22f || t >= 163.48f))
                continue;
            if (battle::visible(west)) {
                Scope a(west);
                if (j == 0 && i == -2)
                    brit::man(1, k, 5, 0, fall);
                else if (j == 2 && i % 4 == 0)
                    brit::man(0, k, 4, 0, 0);
                else
                    column::distant(k,
                                    mocap::phase(advance, 1.34f) + .43f * rnd(k) + .053f * sin(t * 4.f + k));
            }
            if (battle::visible(east)) {
                // Physical resistance travels in a wave up the files. One knee goes down,
                // the next pair backpedal and the rear rank pivots to make room.
                float shove = ramp(fall) * (.13f + .45f * rnd(k + 12));
                float angle = (rnd(k + 41) - .5f) * shove * 3.f;
                Scope a(east + V(shove, 0, .24 * shove * sin(k)), angle);
                bool fold = !j && i == -3;
                int action = fold ? 8 : (j > 0 && shove > .02 && i % 2) ? 1 : 2;
                guardian(0, 1000 + k, action, -mocap::phase(shove, 1.34f),
                         fold ? fall : .77f * sin(PI * fall));
            }
            if (j == 0)
                battle::puff(east + Y * .13f, (t - start - .52f) / 1.51f, .84f, 4);
        }
    }
    // Several pairs of passing gaiters actually tread across the fallen flag.
    for (int i = 0; i < 9; i++) {
        float d = (t - 160.21f) * 2.82f;
        V p(-7.47f + d - 1.46f * i, .052, 2.36f + .53f * sin(i * 2.7f));
        p.y = .011f + .041f * sat((p.x + 6.96f) * 2.5f) * sat((-3.78f - p.x) * 2.5f);
        if (!battle::visible(p) || t > 163.48f)
            continue;
        Scope march(p);
        brit::man(t < 161.22f ? 2 : 0, 183 + i, 2, mocap::phase(d, 2.4f) + .17f * i, 0);
    }
}
void standard(float at) {
    float f = beat(159.54f, 160.72f);
    float tip = f * (.28f + .72f * f);
    if (at < 161.22f) {
        float drop = beat(159.61, 160.76);
        // Follow the fabric, not the figure behind it. The next view
        // finds the fallen bearer only when the rescuer comes into frame.
        float theta = PI * .5f * tip;
        V target = mark + V(-.87f, .47f - .411f * tip + 2.35f * cos(theta), .2f + 2.41f * sin(theta));
        camera(mark + V(1.17f - 1.56f * drop, 2.64f - 2.36f * drop, 4.62f + 1.41f * drop), target,
               59 - 14 * drop, 10, 4, 10, {.36, .191, .199});
        aperture = .53f;
        roll(-.14f * drop);
        battle::quake(160.72f, .69f);
    } else if (at < 163.48f) {
        float a = beat(161.22f, 163.48f);
        camera({-8.61f + 9.16f * a, 11.61f - 2.37f * a, 7.4f}, {-4.18, .51f, -.56f}, 26, 29, 13, 29);
        roll(.21f - .43f * a);
    } else {
        float a = beat(163.48f, 166.f);
        V center = mark + V(-1.12f - pull(), .741f, .05f);
        camera(center + V(1.32f - 2.03f * a, .11f + .36f * a, 4.46f - .32f * a), center, 43, 9, 4.1, 11);
        aperture = .56f;
    }
    quiet::key({-.34, .68, .78});
    battle::street(true);
    {
        Scope origin(mark);
        rescue(tip);
    }
    ranks();
    battle::puff(mark + V(-.82, .11, 2.39), (at - 160.72f) / 1.3f, .77f, 7);
    battle::embers(.27f);
    battle::dust(.34f);
}

// A dislodged upper course rolls broadside out of the shattered portico.
constexpr V pivot(-5, .865, -14.76);
constexpr float hit = 180.52f, breakAt = 183.28f, radius = .85f;
float progress() {
    float a = min(breakAt - hit, age(hit));
    return 3.13f * a - .188f * a * a + 2.54f * (1 - expf(-age(breakAt) * .79f));
}
V wheel() {
    float e = age(hit);
    return pivot + V(1.48f + progress(), lift(e, 1.86f) + lift(e - .379f, .59f), 6.345f);
}
constexpr V shop(5.98f, .009f, -8.415f);

void section(int k) {
    const float h = .697f;
    auto rim = [](int j, float y) {
        float u = j * TAU / 80;
        return V(cos(u), 0, sin(u)) * (radius - .044f * abs(sin(10 * u))) + Y * y;
    };
    for (int i = 0; i < 80; i++) {
        V a = rim(i, -h), b = rim(i + 1, -h), c = rim(i + 1, h), d = rim(i, h);
        quad(a, b, c, d, i % 4 == 0 ? STONE : WHITE);
        tri(a, b, -h * Y, i % 10 == 1 ? WHITE : STONE);
        tri(c, d, h * Y, STONE);
    }
    for (float v : {-.672f, .603f, .65f})
        civ::ring(Y * v, .851, .851, .034, v > .64f ? BRONZE : WHITE, 60);
    if (k == 4) {
        // Broken end, inset medallion and a chipped radial joint make
        // the rotation legible at ground level.
        Scope end(Y * .699f);
        rotate(-PI * .5f, X);
        civ::disk(0, 0, .001f, .53f, WHITE, 32);
        civ::disk(0, 0, .006f, .403f, BRONZE, 32);
        civ::sun({0, 0, .009f}, .358f, 16);
        V p(.013f, -.39f, .011f);
        for (int j = 0; j < 10; j++) {
            V next = p + V(.045f * (rnd(j) - .36f), -.041f, 0);
            tri(p, next, p + V(.017f, 0, 0), GREY);
            p = next;
        }
    }
}

void architecture() {
    civ::lod = 1;
    float fracture = beat(178.54, 178.96);
    float quiver = .027f * sin(36 * t) * beat(177.03, 178.41) * (1 - fracture);
    box(pivot + V(3, 4, -6), {38, 9.6, 1}, GREY);
    for (int i = -4; i <= 5; i++) {
        V base = pivot + V(i * 3.6f, 0, 0);
        box(base - V(0, .445, 1.4), {3.61, .87, 5.17}, STONE);
        box(base - V(0, .699, .08), {3.61, .32, 3.68}, WHITE);
        if (i != 0)
            civ::column(base, 8.16f, .81f, 24, 2);
        if (i != 0) {
            box(base + V(0, 8.57, -.7), {3.53, .86, 3.65}, STONE);
            box(base + V(0, 9.14, -.7), {3.55, .29, 4.07}, WHITE);
            box(base + V(0, 9.31, -.7), {3.55, .078, 4.12}, BRONZE);
            civ::sun(base + V(.06, 8.54, 1.14), .4, 12);
        }
        civ::column(base + V(0, 0, -3.44f), 8.1f, .72f, 14, 1);
        if (i % 2)
            civ::drape(base + V(.17f, 8.56f, 1.26f), 1.51f, 4.4f, 2.9f * i);
    }
    for (int j = 0; j < 18; j++) {
        float a = age(178.41f + .079f * (j % 6) + .089f * rnd(j));
        float h = 8.29f + .41f * (j / 6);
        V origin = pivot + V((j % 6 - 2.5f) * .57, h, 1.f);
        float land = sqrt(2 * (h + .6f) / 9.81f);
        V p = origin + V((rnd(j) - .49f) * min(a, land),
                         -4.905 * min(a, land) * min(a, land) + lift(a - land, 1.07f), 1.98f * min(a, land));
        Scope brick(p, .74f * min(a, land) * sin(j * 11.f));
        rotate(min(a, land) * 3.9f, X);
        box(V(0), {.562f, .4f, .38f}, j < 12 ? STONE : WHITE);
    }
    float u = sat((t - 178.58f) / (hit - 178.58f));
    float f = .134f * u + .866f * u * u, angle = PI * .5f * f + quiver * .12f;
    for (int k = 0; k < 6; k++) {
        float h = k == 5 ? 7.64f : .705f + 1.41f * k;
        float slide = .05f * k * f + quiver * h * .29f;
        V q = pivot + V(slide, h * cos(angle), h * sin(angle));
        float e = age(hit);
        if (k == 4) {
            // The top drum shears to the right as the shaft comes apart.
            q.x = pivot.x + 1.48f * f * f + quiver + progress();
            if (t >= hit)
                q = wheel();
        } else {
            float decay = 1 - expf(-2.11f * e);
            q.x -= f * f * (k == 5 ? .66f : .108f * k) + decay * (k == 5 ? 1.61f : .14f * k);
            q.z += decay * (k == 5 ? 1.34f : .064f * k);
            q.y += lift(e, .62f + .84f * rnd(k)) + (k == 5 ? .24f * f : 0.f);
        }
        Scope drum(q);
        rotate(k == 4 ? -progress() / radius : -.35f * e * expf(-e), Z);
        rotate(angle, X);
        if (k == 5) {
            cone(-.59f * Y, .21f * Y, .78f, 1.04f, WHITE, 27);
            box(.34f * Y, {2.17f, .28f, 2.17f}, STONE);
            civ::ring(Y * .14f, 1.08f, 1.08f, .068f, GOLD, 28);
        } else
            section(k);
    }
}

// Integrate in closed form between contacts. Restitution and ground drag
// are individual so the pomegranates never settle in a perfect ring.
V flight(V p, V speed, float a, float floor, float rebound) {
    float y = p.y - floor, v = speed.y;
    float land = (v + sqrt(max(0.f, v * v + 19.62f * y))) / 9.81f;
    float side = min(a, land) + (1 - expf(-1.83f * max(0.f, a - land))) / 1.83f;
    float height = y + v * a - 4.905f * a * a;
    if (a >= land) {
        float b = a - land;
        v = (9.81f * land - v) * rebound;
        for (int i = 0; i < 4 && b > v / 4.905f; i++) {
            b -= v / 4.905f;
            v *= rebound;
        }
        height = lift(b, v);
    }
    return V(p.x + speed.x * side, floor + max(0.f, height), p.z + speed.z * side);
}
void debris(V p, float when, int n, bool splinter) {
    if (t < when)
        return;
    for (int i = 0; i < n; i++) {
        float a = age(when + .19f * rnd(i + 749)), v = TAU * rnd(i);
        float r = .017f + .071f * rnd(i + 11), speed = 1.81f + 3.8f * rnd(i + 603);
        V start = p + V(.93f * rnd(i + 382), .64f * rnd(i + 814), 1.3f * (rnd(i + 76) - .5f));
        V q = flight(start,
                     {(splinter ? 1.4f : 0.f) + speed * cos(v), .61f + 4.17f * rnd(i + 629), speed * sin(v)},
                     a, r + .012f, .31f);
        Scope bit(q, 2.31f * i + min(a, 1.14f) * 10.41f);
        rotate(9.6f * a * expf(-a * 3), Z);
        box(V(0), r * V(splinter ? 5.2f : 1.68f, 1.41f, 1.82f), splinter ? WOOD : i % 3 ? STONE : WHITE);
    }
}

void counter() {
    float fold = beat(183.27f, 183.93f);
    for (int i = 0; i < 14; i++) {
        V start = shop + V(-1.35f + .2f * i, 1.03f, 0);
        float a = age(breakAt + i * .035f), v = 1 - expf(-a * 6.1f);
        V p = flight(
            start,
            {2.63f + 1.52f * rnd(i), 1.32f * rnd(i + 871), (i % 2 ? -1.f : 1.f) * (2.7f + rnd(i + 816))}, a,
            .076, .18f);
        p.y = max(p.y, .012f + .84f * abs(sin(v * TAU)) + .0415f * abs(cos(v * TAU)));
        Scope slat(p, v * (rnd(i + 21) - .5) * 2.4f);
        rotate(v * PI * 2.f, X);
        box(V(0), {.198, .083, 1.68}, WOOD);
        box({0, -.08, .74}, {.198, .167, .048}, i % 2 ? RED : LINEN);
    }
    for (float s : {-1.f, 1.f})
        for (float r : {-1.f, 1.f}) {
            V start = shop + V(s * 1.27f, 0, r * .74f);
            V end = start + V(.64f * fold, .995f * (1 - fold) + .084f * fold, r * .82f * fold);
            rod(start, end, .071, WOOD, 7);
        }
    for (int i = 0; i < 70; i++) {
        V p = shop + V(-1.2 + .18 * (i % 14), 1.148, (i / 14 - 2) * .238);
        float a = age(breakAt + .031f * (i % 14) + .07f * rnd(i + 164));
        V vel(2.57f + 2.f * rnd(i + 27), .91f + 2.41f * rnd(i + 196), 6.34f * (rnd(i + 72) - .39f));
        float r = .83f + .37f * rnd(i + 7);
        V landed = flight(p, vel, a, .01f + .076f * r, .34f + .12f * rnd(i + 19));
        Scope fruit(landed, i * 1.41f, r);
        rotate(.224f * sin(i * 2.4f) + 17.f * (1 - expf(-1.45f * a)), X);
        extras::fruit(V(0));
    }
    debris(shop + V(-1.36f, .59, 0), breakAt, 72, true);
}
void flee() {
    for (int j = 0; j < 30; j++) {
        bool west = j % 2;
        float a = age(178.47f + .49f * rnd(j + 931));
        float start = (west ? -8.2f : -.91f) + (west ? -1.f : 1.f) * .53f * j;
        float d = (2.81f + .72f * rnd(j + 148)) * a;
        V p(start + (west ? -d : d), .009f, -10.78f + 2.1f * (j % 5) + .11f * rnd(j + 487));
        if (!battle::visible(p) || t >= 181.17f)
            continue;
        Scope runner(p, PI);
        if (west)
            brit::man(1, j + 67, 2, mocap::phase(d, 2.4f) + j * .5f, 0);
        else
            guardian(1, j + 67, 3, mocap::phase(d, 2.09f) + j * .63f, 0);
    }
    for (int i = 0; i < 19; i++) {
        float d = age(179.02f + .18f * i) * (2.81f + .27f * rnd(i));
        V p(1.08f + 1.44f * i + d, .009f, -11.77f + .48f * (i % 4));
        if (!battle::visible(p))
            continue;
        Scope runner(p, i % 3 ? PI : 0);
        if (i % 3)
            guardian(0, 281 + i, 3, mocap::phase(d, 2.09f) + i * .57f, 0);
        else
            brit::man(0, 76 + i, 2, mocap::phase(d, 2.4f), 0);
    }
}
void drum(float at) {
    V center = wheel();
    if (at < 178.58f) {
        float u = beat(177, 178.58);
        camera(pivot + V(3.26f - 1.37f * u, 1.66f, 7.37f), pivot + V(.011, 6.35f + 1.16f * u, 0), 40, 17, 9,
               25, {.29, .16, .19});
        roll(.069f * u + .008f * u * sin(33 * t));
    } else if (at < 181.17f) {
        float u = beat(178.58f, 181.17f);
        camera({-15.38f - 1.16f * u, 3.37f - 2.06f * u, 2.87f - 2.08f * u},
               {-3.29f, 4.25f - 2.86f * u, -10.77f}, 27, 28, 17, 64, {.65, .114, .174});
        battle::quake(hit, 1.31f);
    } else if (at < 183.28f) {
        float u = beat(181.17f, 183.28f);
        camera(center + V(2.49f - 2.31f * u, .22f - .48f * u, 5.37f), center + V(.81f, 0, 0), 39, 11, 5.48,
               14);
        aperture = .62f;
    } else {
        float a = beat(183.28, 186);
        V target = shop + V(-.41f + 4.21f * a, .83f - .67f * a, .3f + 1.34f * a);
        camera(target + V(3.02f - 2.47f * a, 1.04f - .97f * a, 6.92f - 4.34f * a), target, 35 + 12 * a, 12,
               6.1f, 24);
        aperture = .28f + .39f * a;
        battle::quake(breakAt, .94f);
    }
    quiet::key({-.46, .77, .59});
    column::harbourStones();
    architecture();
    counter();
    flee();
    debris(pivot + V(0, 7.22, 1.11), 177.47, 122, false);
    debris(pivot + V(.66, -.59, 5.84), hit, 128, false);
    battle::puff(pivot + V(.1f, 7.2f, 1.f), (at - 178.58f) / 3.47, 1.95f, 16);
    battle::puff(pivot + V(-.11f, -.35f, 5.77), (at - hit) / 2.56f, 2.35f, 24);
    battle::puff(shop + V(-1.36, .38f, 0), (at - breakAt) / 1.64f, .85f, 11);
    battle::dust(.31f);
}
} // namespace rout
