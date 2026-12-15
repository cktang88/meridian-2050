#pragma once
#include "api.hpp"
namespace acting {
constexpr V X(1, 0, 0), Y(0, 1, 0), Z(0, 0, 1);
float sq(float x) {
    return x * x;
}
float bell(float x) {
    return expf(-x * x);
}
float limit(float x) {
    return std::clamp(x, 0.f, 1.f);
}
float ease(float x) {
    x = limit(x);
    return x * x * (3 - 2 * x);
}
// Chin, mandible, malar plane, temporal fossa and crown.
struct Section {
    float y, front, side, back;
};
constexpr Section skull[] = {
    {-.134, .042, .01, .011},   {-.128, .07, .026, -.011}, {-.118, .087, .039, -.025},
    {-.106, .091, .052, -.043}, {-.092, .089, .063, -.06}, {-.079, .093, .069, -.078},
    {-.063, .095, .074, -.094}, {-.044, .094, .08, -.105}, {-.03, .093, .084, -.11},
    {-.012, .092, .084, -.115}, {.004, .092, .082, -.119}, {.017, .096, .083, -.12},
    {.038, .096, .084, -.121},  {.068, .089, .084, -.118}, {.09, .071, .078, -.103},
    {.112, .046, .062, -.088},  {.13, .019, .032, -.057},  {.135, -.016, .0003, -.017}};
Section cut(float y, bool child) {
    int i = 1;
    while (i < 17 && y > skull[i].y)
        ++i;
    auto a = skull[max(i - 2, 0)], b = skull[i - 1], c = skull[i], d = skull[min(i + 1, 17)];
    float u = limit((y - b.y) / (c.y - b.y));
    auto blend = [&](float A, float B, float C, float D) {
        return B + (.5f * u) * ((C - A) + u * (2 * A - 5 * B + 4 * C - D + u * (3 * B - 3 * C + D - A)));
    };
    return {y, blend(a.front, b.front, c.front, d.front),
            blend(a.side, b.side, c.side, d.side) + (child ? .005f * bell((y + .042f) / .038f) : 0),
            blend(a.back, b.back, c.back, d.back)};
}
struct Sculpt {
    bool child;
    bool vale = false;
    float recognition = 0;
    // The young captain has his daughter's eyes, with a fuller jaw and
    // broad, uncreased cheek planes beneath them.
    Section profile(float y) const {
        auto q = cut(y, child);
        if (vale) {
            q.side += .0104f * bell((y + .096f) / .036f) + .0046f * bell((y + .024f) / .034f);
            q.front += .008f * bell((y + .105f) / .023f) + .004f * bell((y - .013f) / .016f);
        }
        return q;
    }
    float delight, fear, call, cry, relief, u, v, blink, joy, worry, jaw, height;
    Sculpt(bool c, float a, float b, float o, float d, float e, float h, float j, float k)
        : child(c), delight(a), fear(b), call(o), cry(d), relief(e), u(h), v(j), blink(k) {
        joy = limit(a + .77f * e);
        worry = limit(b + .86f * d + .58f * o);
        jaw = .015f * o + .004f * d + .0025f * b + .003f * a;
        height = c ? .82f : 1;
    }
    float yPos(float y) const { return y < 0 ? y * height - jaw * ease((-y - .047f) / .067f) : y; }
    float baseY(float y) const {
        float h = y < 0 ? y / height : y;
        for (int j = 0; j < 3; j++)
            h += (y - yPos(h)) / (height + jaw / .115f);
        return h;
    }
    // One contiguous surface for skin from brow to mouth.
    float sculpt(float y, float z) const {
        float a = abs(z), d = a - .0345f;
        float m = bell((y + .027f - .007f * joy) / .023f) * bell((a - .044f) / .022f);
        float browY = .016f + .009f * worry - .25f * worry * d + .003f * joy;
        float tip = bell((y + .039f) / .0108f), bridge = bell((y + .021f) / .029f);
        float width = .0094f + .0018f * tip;
        float nose = ((.015f * bridge + .0129f * tip) * bell(z / width) +
                      .011f * bell((a - .0112f) / .0068f) * bell((y + .044f) / .0066f)) *
                     (child ? .67f : 1.f);
        float cheek = (.007f + .0039f * joy + .004f * child) * m -
                      .0032f * bell((y + .061f) / .017f) * bell((a - .047f) / .016f) * (1 - child);
        if (vale) {
            cheek = .0091f * m + .0046f * bell((y + .054f) / .026f) * bell((a - .048f) / .026f);
            nose *= 1.1f;
        }
        float socket = -.0085f * bell(y / .0118f) * bell(d / .021f) +
                       .0031f * bell((y - browY) / .0088f) * bell(d / .022f);
        float upper = .0016f * bell((a - .0049f) / .0025f) * bell((y + .057f) / .008f);
        float chin = .003f * bell((y + .106f) / .011f) * bell(z / .023f) -
                     .0024f * bell((y + .092f) / .005f) * bell(z / .013f);
        return nose + cheek + socket + bell((y + .073f) / .018f) * .003f * bell(z / .019f) + upper + chin -
               .004f * jaw / .015f * ease((-y - .052f) / .044f);
    }
    float front(Section q, float s) const {
        return .5f * (q.front + q.back) +
               .5f * (q.front - q.back) * sqrt(max(.0001f, 1 - s * s)) * (1 + .234f * s * s);
    }
    V pt(float z, float y, float h = 0) const {
        float y0 = baseY(y);
        auto q = profile(y0);
        return {front(q, z / q.side) + sculpt(y0, z) + h, y, z};
    }
    void head() const {
        constexpr int nx = 120, ny = 95;
        V row[ny + 1][nx + 1], normal[ny + 1][nx + 1];
        for (int i = 0; i <= ny; i++) {
            float y = i < 79 ? -.134f + .18f * i / 79.f : .046f + .089f * (i - 79) / (ny - 79);
            auto q = profile(y);
            for (int k = 0; k <= nx; k++) {
                float a = k <= 94 ? -PI * .5f + PI * k / 94 : PI * .5f + PI * (k - 94) / (nx - 94);
                float s = sin(a), c = cos(a), z = q.side * s;
                float x =
                    k <= 94 ? front(q, s) + sculpt(y, z) : .5f * (q.front + q.back + (q.front - q.back) * c);
                row[i][k] = {x, yPos(y), z};
            }
        }
        for (int i = 0; i <= ny; i++)
            for (int k = 0; k <= nx; k++) {
                V dy = row[min(ny, i + 1)][k] - row[max(i - 1, 0)][k],
                  dz = row[i][(k + 1) % nx] - row[i][(k + nx - 1) % nx];
                normal[i][k] = normalize(cross(dy, dz));
            }
        for (int i = 1; i <= ny; i++)
            for (int k = 1; k <= nx; k++) {
                auto a = row[i - 1][k - 1], b = row[i][k - 1], c = row[i][k], d = row[i - 1][k];
                auto A = normal[i - 1][k - 1], B = normal[i][k - 1], C = normal[i][k], D = normal[i - 1][k];
                smoothTri(a, b, c, SKIN, A, B, C);
                smoothTri(a, c, d, SKIN, A, C, D);
            }
        for (float side : {-1.f, 1.f})
            for (int i = 0; i < 10; i++) {
                float x = (i - 5) * .00086f;
                auto rim = [&](float w, float sign) {
                    float a = w / .00432f;
                    return pt(side * (.01025f + w),
                              yPos(-.047f + .0014f * a + sign * .00127f * max(0.f, 1 - a * a)), .00052f);
                };
                quad(rim(x, 1), rim(x, -1), rim(x + .00086f, -1), rim(x + .00086f, 1), WOOD);
            }
    }
    void eye(float side) const {
        float center = .0345f, rad = child ? .0176f : .0166f, ir = child ? .00755f : .00655f;
        float gx = .0048f * u * side - .00035f, gy = .0037f * v;
        float gape =
            (1 - blink) * max(.04f, 1 + .22f * fear + .13f * call - .24f * joy - .56f * cry - .12f * relief);
        if (vale)
            gape *= .91f + .62f * recognition;
        auto lash = [&](float x, bool upper) {
            float q = max(0.f, 1 - x * x);
            return -.001f + .0017f * x + .00155f * joy * q + .18f * gy * q - .0032f * blink * q +
                   gape * q * (upper ? .0067f - .0015f * x : -.0045f + .00075f * x);
        };
        auto orb = [&](float x, float y) {
            float q = max(0.f, 1 - x * x),
                  w = limit((y - lash(x, false)) / max(.0001f, lash(x, true) - lash(x, false)));
            return pt(side * (center + rad * x), y,
                      .0012f + q * (.0041f + .0018f * gape * (1 - sq(2 * w - 1))));
        };
        // Curved sclera with the iris clipped by moving lids at every expression.
        if (gape > .037f) {
            constexpr int horiz = 49, vertical = 16;
            V row[horiz + 1];
            for (int j = 0; j <= vertical; j++) {
                V prev, ul;
                for (int k = 0; k <= horiz; k++) {
                    float x = k * 2.f / horiz - 1, h = j / float(vertical);
                    float y = lash(x, false) * (1 - h) + lash(x, true) * h;
                    V p = orb(x, y);
                    if (k && j) {
                        float a = x - 1.f / horiz, b = h - .5f / vertical;
                        float dy = lash(a, false) * (1 - b) + lash(a, true) * b - gy, dx = rad * a - gx;
                        float r = (dx * dx + dy * dy) / (ir * ir);
                        int ink = r > 1 ? WHITE : r > .74f ? INK : r > .28f ? WOOD : INK;
                        quad(ul, row[k], p, prev, ink);
                    }
                    if (j)
                        ul = row[k];
                    prev = row[k] = p;
                }
            }
            float x = (gx + .0021f * side) / rad, w = gy + .0021f;
            if (w <= lash(x, true) - .0002f && w >= lash(x, false) + .0002f)
                ball(orb(x, w) + .0005f * X, V(.00112f), GLOW, 8);
        }
        for (int i = 0; i < 32; i++) {
            float a = i / 16.f - 1, b = (i + 1) / 16.f - 1;
            auto make = [&](float x, bool high, int section) {
                float y = lash(x, high);
                V p = orb(x, y);
                float q = sqrt(max(0.f, 1 - x * x)), rise = high ? .0062f : -.0036f;
                if (section == 1)
                    return p + V(.0004f, (high ? .00164f : -.00066f) * q, 0);
                if (section == 2)
                    return pt(p.z, y + rise * q, .001f + .0012f * q);
                if (section == 3)
                    return pt(p.z, y + (rise + .0008f) * q, .0008f);
                return p;
            };
            for (bool h : {false, true}) {
                quad(make(a, h, 0), make(a, h, 1), make(b, h, 1), make(b, h, 0), h ? INK : WOOD);
                quad(make(a, h, 1), make(a, h, 2), make(b, h, 2), make(b, h, 1), SKIN);
                if (h && !child)
                    quad(make(a, h, 2), make(a, h, 3), make(b, h, 3), make(b, h, 2), BRONZE);
            }
            auto brow = [&](float x, float edge) {
                float width =
                    .00225f * (1 - .44f * x) * (child ? .73f : 1.f) * (.28f + .72f * sqrt(1 - x * x));
                float y = .016f + .0058f * (1 - x * x) + .0021f * x + .009f * worry * (.48f - .95f * x) +
                          .003f * delight - .0025f * cry + .0005f * side;
                if (vale) {
                    y += -.0032f + .0027f * x + .008f * recognition * (1.f - x * .61f);
                    width *= 1.47f;
                }
                return pt(side * (.035f + .0224f * x), y + edge * width, .00114f);
            };
            quad(brow(a, -1), brow(a, 1), brow(b, 1), brow(b, -1), INK);
            if (i >= 26 && !vale) {
                V p = make(a, true, 0);
                cone(p, p + V(.00195f, .00165f, .0026f * side), .00051f, 0, INK, 4);
            }
        }
        if (cry > .24f && side > 0) {
            float extent = .043f * ease((cry - .24f) / .76f);
            V p;
            for (int i = 0; i <= 16; i++) {
                float a = i / 16.f;
                V b =
                    pt(side * (.037f + .003f * sin(PI * a)), lash(.16f, false) - .001f - a * extent, .00105f);
                if (i)
                    rod(p, b, .00059f, WHITE, 5);
                p = b;
            }
            ball(p, {.0014, .0026, .00168}, LINEN, 8);
            ball(p + V(.001, .001, .0004), V(.00083), GLOW, 6);
        }
    }
    void lips() const {
        float half = (.024f + .0037f * joy - .001f * call) * (child ? .89f : 1.f);
        if (vale)
            half *= 1.14f;
        auto rim = [&](float x, int level) {
            float q = max(0.f, 1 - x * x), m = sqrt(q) * (child ? .73f : 1.f);
            float y = yPos(-.072f) + (.0058f * joy - .0052f * cry - .0025f * fear - .00065f * call) * sq(x) +
                      .00075f * x * joy;
            y += .00073f * bell((abs(x) - .32f) / .24f);
            float gap = (.00078f + .0049f * delight + .0015f * relief + .00275f * fear + .0056f * cry +
                         .014f * call) *
                        q;
            float high = .4f * gap, low = -.6f * gap, cupid = .0017f * bell((abs(x) - .29f) / .16f);
            float dy[] = {high + (.0039f + cupid) * m,
                          high + .0018f * m,
                          high,
                          high - gap * .43f * ease((joy + call - .04f) / .64f),
                          low,
                          low - .0031f * m,
                          low - .0056f * m};
            float lift[] = {.0007f, .0026f, .0024f, .00235f, .0026f, .0031f, .00036f};
            return pt(x * half, y + dy[level], lift[level] * m + .00046f);
        };
        for (int i = 0; i < 40; i++) {
            float a = i / 20.f - 1, b = (i + 1) / 20.f - 1;
            for (int j = 0; j < 6; j++) {
                int ink = j < 2                                            ? (child ? WOOD : WINE)
                          : j == 2 && abs(a) < .74f && (call + joy > .04f) ? WHITE
                          : j == 2 || j == 3                               ? INK
                          : child                                          ? (j == 4 ? WOOD : SKIN)
                                                                           : WINE;
                if (vale && (j < 2 || j >= 4))
                    ink = j < 2 ? WOOD : SKIN;
                quad(rim(a, j), rim(a, j + 1), rim(b, j + 1), rim(b, j), ink);
            }
        }
    }
    template <typename Curve> void lock(Curve curve, float r, float taper, int ink) const {
        V prev[7], norm[7], b;
        for (int i = 0; i <= 14; i++) {
            float v = i / 14.f;
            V p = curve(v), axis = normalize(curve(v + .01f) - curve(v - .01f));
            if (!i)
                b = abs(axis.y) < .9f ? Y : Z;
            V a = normalize(cross(axis, b));
            b = normalize(cross(a, axis));
            V last, lastN, upper, upperN;
            for (int j = 0; j <= 6; j++) {
                float angle = j * TAU / 6;
                V n = cos(angle) * a + sin(angle) * b;
                V q = p + n * (r * (1 - taper * v * v));
                if (i && j) {
                    smoothTri(upper, prev[j], q, ink, upperN, norm[j], n);
                    smoothTri(q, last, upper, ink, n, lastN, upperN);
                }
                if (i) {
                    upper = prev[j];
                    upperN = norm[j];
                }
                last = prev[j] = q;
                lastN = norm[j] = n;
            }
        }
    }
    void hair() const {
        ball({-.028, .055, 0}, {.123, .102, .102}, INK, 26);
        ball({-.073, -.004, 0}, {.063, .084, .088}, INK, 16);
        ball({-.151, .05, 0}, child ? V(.052, .055, .058) : V(.065, .075, .079), INK, 18);
        if (child)
            ball({-.131, .056, 0}, {.028, .048, .064}, WINE, 13);
        for (float side : {-1.f, 1.f}) {
            V ear(-.006, -.029, .082 * side);
            ball(ear, {.016, .029, .011}, SKIN, 16);
            ball(ear + V(.0002, .004, .008 * side), {.010, .018, .004}, BRONZE, 12);
            ball(ear + V(.006, -.0005, .011 * side), {.005, .009, .005}, SKIN, 9);
            if (!child) {
                V stud = ear + V(0, -.023, .008 * side);
                ball(stud, V(.0049), GOLD, 10);
                V p = stud + V(.003 * sin(t * 3), -.022, .003 * side);
                rod(stud, p, .0014, GOLD);
                ball(p, V(.005, .009, .005), GOLD, 10);
            }
            // Swept locks meet at the crown on the mother. Her daughter's curls frame her brow.
            for (int i = 0; i < 7; i++) {
                float f = i / 6.f;
                lock(
                    [&](float a) {
                        float h = .058f + .073f * f;
                        float angle = 2.77f * a;
                        float x0 = .106f * sqrt(1 - .95f * f * f);
                        float z = .087f * sin(angle) * sqrt(1 - .59f * sq(f));
                        return V((x0 * cos(angle) - .02f - .044f * a),
                                 h - .09f * a + .028f * sin(a * 5.7f + f * .7f) + .078f * a * a * a,
                                 side * (z + .017f * sin(a * 2.9f) + .0028f * cos(a * 17 + f * 5)));
                    },
                    .0133f, .88f, INK);
            }
            if (child)
                for (int i = 0; i < 5; i++) {
                    float f = i / 5.f;
                    lock(
                        [&](float a) {
                            float theta = (a * .83f + f) * TAU;
                            return V(.088f - .034f * f * f + .012f * sin(theta),
                                     .086f - .039f * a - .009f * f + .008f * cos(theta),
                                     side * (.003f + .076f * f + .010f * sin(theta + 2)));
                        },
                        .009f, .91f, INK);
                }
            lock(
                [&](float a) {
                    return V(.043f - .023f * a + .006f * cos(a * TAU * 2), .054f - (child ? .080f : .11f) * a,
                             side * (.082f + .006f * sin(2 * TAU * a)));
                },
                .010f, .98f, INK);
            if (!child)
                lock(
                    [&](float a) {
                        return V(.028f - .014f * a + .009f * cos(a * TAU), .049f - .106f * a,
                                 side * (.086f + .007f * sin(TAU * a)));
                    },
                    .008f, .99f, INK);
            if (!child) {
                // Catch the light in slender silver strands emerging below
                // the comb, continuing into the dark curl at each temple.
                for (int k = 0; k < 5; ++k) {
                    lock(
                        [&](float a) {
                            float u = .137f + .019f * k + a * (.37f + .009f * k);
                            float f = .018f + .036f * k, theta = 2.77f * u;
                            float z = .087f * sin(theta) * sqrt(1 - .59f * sq(f));
                            return V(.106f * sqrt(1 - .95f * f * f) * cos(theta) - .02f - .044f * u +
                                         .0083f * cos(theta),
                                     .058f + .073f * f - .09f * u + .028f * sin(u * 5.7f + f * .7f) +
                                         .078f * u * u * u - .0082f,
                                     side * (z + .017f * sin(u * 2.9f) + .0028f * cos(u * 17 + f * 5) +
                                             (.010f + .0061f * ease(a * 5.f)) * sin(theta)));
                        },
                        k == 1 ? .0032f : .0019f, .95f,
                        k == 1  ? WHITE
                        : k % 2 ? LINEN
                                : GREY);
                }
                for (int i = 0; i < 3; ++i)
                    lock(
                        [&](float a) {
                            return V(.049f - .025f * a + .005f * cos(2 * TAU * a) - .002f * i,
                                     .058f - (.089f + .006f * i) * a,
                                     side * (.0915f + .0058f * sin(2 * TAU * a) + .0014f * i));
                        },
                        .00235f, .99f, i == 1 ? WHITE : LINEN);
            }
            if (child) {
                V a(-.138, .058, .047 * side), b(-.174, -.013, .051 * side),
                    c(-.195 + .019 * sin(5 * t + side), -.081, .069 * side);
                V w(.011, 0, 0);
                quad(a - w, b - w, b + w, a + w, RED);
                quad(b - w, c - w, c + w, b + w, RED);
                ball(a, V(.011), GOLD, 9);
            }
        }
        V prev;
        for (int j = 0; j <= 52; j++) {
            float a = j * TAU / 52;
            V p(.126 * cos(a) - .021, .079 + .015 * cos(a), .103 * sin(a));
            if (j)
                rod(prev, p, child ? .0054 : .0045, child ? WINE : GOLD, 6);
            if (j % 2 == 0)
                ball(p, V(child ? .0038 : .0056), GOLD, 7);
            prev = p;
        }
    }
};
void face(bool child, float delight, float fear, float calling, float crying, float relief, float gazeX = 0,
          float gazeY = 0, float blink = 0) {
    Scope performance;
    // Calling opens the throat and raises the chin. The gaze drops first in grief.
    rotate(.072f * calling - .254f * crying + .11f * gazeY - .018f * blink, Z);
    rotate(.049f * relief - .035f * fear, X);
    Sculpt q(child, delight, fear, calling, crying, relief, gazeX, gazeY, blink);
    q.head();
    q.eye(-1);
    q.eye(1);
    q.lips();
    q.hair();
}
} // namespace acting
