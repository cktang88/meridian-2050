#pragma once
#include "api.hpp"

// Waterline models for The Sun Gate. Local +X forward, +Y up.
// Lines and cloth are real double-sided surfaces, visible from either side.
namespace sea {

const V up(0, 1, 0), across(0, 0, 1);
const V yardDir(-.397f, 0, .918f), wind(.918f, 0, .397f);

// Sample a smooth moving gust across the fleet rather than duplicating
// the same wind phase on every hull.
inline float gustTime() {
    return t + .016f * model[3].x + .026f * model[3].z;
}

// Two intersecting ribbons keep long lines legible in glancing views.
inline void line(V a, V b, float r = .04f, int ink = INK) {
    V axis = b - a;
    if (glm::dot(axis, axis) < 1.e-8f)
        return;
    V s = glm::normalize(glm::cross(axis, abs(axis.y) > abs(axis.z) ? across : up)) * r;
    V h = glm::normalize(glm::cross(axis, s)) * r;
    quad(a - s, b - s, b + s, a + s, ink);
    quad(a - h, b - h, b + h, a + h, ink);
}

void stay(V a, V b, float r, float sag, int n, int ink = INK) {
    V prev = a;
    for (int i = 1; i <= n; i++) {
        float u = float(i) / n;
        V p = glm::mix(a, b, u) - up * (4 * sag * u * (1 - u));
        line(prev, p, r, ink);
        prev = p;
    }
}

void streamer(V a, float len, float width, int ink, float phase, int n) {
    float now = gustTime();
    V A = a, B = a - width * up;
    for (int i = 1; i <= n; i++) {
        float u = float(i) / n;
        V p = a + len * u * V(-.81f, -.025f, .46f) +
              u * V(.23f * sin(u * 8 - now * 4 + phase), .33f * sin(phase + u * 9 - now * 4),
                    .42f * sin(phase + u * 10 - now * 5.1f));
        V q = p - up * (width * (1 - .77f * u));
        quad(A, B, q, p, ink);
        A = p;
        B = q;
    }
}

// Pre-1801 Red Ensign. Draw the saltire and cross on the same deforming
// strips as the field, without layered surfaces or a texture dependency.
void ensign(V top, float span, int lod) {
    float now = gustTime();
    auto cloth = [&](float u, float v) {
        float swell = sin(10 * u + 1.6f * v - now * 3.7f) + .23f * sin(19 * u - 3 * v - now * 4.4f);
        return top + span * V(-.82f * u + .124f * v + .049f * u * swell,
                              -.52f * v - .14f * u + .054f * u * sin(7.2f * u - now * 3.2f + v),
                              .48f * u + .11f * u * swell);
    };
    const float edges[] = {0,    .04f, .08f, .12f, .16f, .19f, .20f, .22f, .25f, .28f, .30f, .31f, .34f,
                           .38f, .42f, .46f, .50f, .56f, .62f, .68f, .74f, .80f, .86f, .91f, .96f, 1};
    for (int i = 1; i < int(std::size(edges)); ++i) {
        float a = edges[i - 1], b = edges[i], mid = .5f * (a + b);
        auto strip = [&](float va, float vb, float wa, float wb, int ink) {
            V A = cloth(a, va), B = cloth(b, vb), C = cloth(b, wb), D = cloth(a, wa);
            if (wb > vb)
                tri(A, B, C, ink);
            if (wa > va)
                tri(A, C, D, ink);
        };
        if (a < .5f && lod) {
            float x = min(a, .5f - a), y = min(b, .5f - b);
            if (mid > .20f && mid < .30f) {
                if (mid > .22f && mid < .28f)
                    strip(0, 0, .5f, .5f, RED);
                else {
                    strip(0, 0, .198f, .198f, WHITE);
                    strip(.198f, .198f, .302f, .302f, RED);
                    strip(.302f, .302f, .5f, .5f, WHITE);
                }
            } else {
                float u = max(0.f, x - .04f), v = max(0.f, y - .04f);
                strip(0, 0, u, v, NAVY);
                strip(.5f - u, .5f - v, .5f, .5f, NAVY);
                if (mid < .125f || mid > .375f) {
                    strip(u, v, x + .04f, y + .04f, WHITE);
                    strip(x + .04f, y + .04f, .16f, .16f, NAVY);
                    strip(.16f, .16f, .198f, .198f, WHITE);
                    strip(.5f - x - .04f, .5f - y - .04f, .5f - u, .5f - v, WHITE);
                    strip(.34f, .34f, .5f - x - .04f, .5f - y - .04f, NAVY);
                    strip(.302f, .302f, .34f, .34f, WHITE);
                } else {
                    strip(u, v, .198f, .198f, WHITE);
                    strip(.302f, .302f, .5f - u, .5f - v, WHITE);
                }
                strip(.198f, .198f, .302f, .302f, RED);
            }
            strip(.5f, .5f, 1, 1, RED);
        } else
            strip(0, 0, 1, 1, RED);
    }
}

// Four-sided sails, or triangular sails with coincident upper corners.
// A loose foot, tension at the corners, full belly and rolling gusts are
// evaluated in the ship's local frame, so the edges track moving spars.
void sail(V A, V B, V C, V D, V normal, float depth, int lod, bool triangular = false, int fabric = LINEN,
          float phase = 0) {
    int nu = lod == 2 ? 12 : lod ? 7 : 4, nv = lod == 2 ? 9 : lod ? 5 : 3;
    if (triangular && lod != 2)
        nu--;
    float now = gustTime();
    V h = glm::normalize(C - D);
    auto point = [&](float u, float v) {
        float s = sin(PI * u), q = sin(PI * v);
        float gust = .085f * sin(phase + now * 1.8f - 3.4f * u + v);
        float body = depth * (.34f + .66f * s) * (.76f * q + .38f * v) * (1 + gust);
        V p = glm::mix(glm::mix(A, B, u), glm::mix(D, C, u), v);
        p += normal * body + up * (depth * .44f * s * v * v);
        if (!triangular)
            p += h * (depth * .16f * (.5f - u) * q);
        if (lod == 2)
            p += normal * (depth * .034f * (q + .35f * v) * cos(35 * u + v + phase));
        return p;
    };
    V row[13];
    for (int i = 0; i <= nu; ++i)
        row[i] = point(float(i) / nu, 0);
    for (int j = 1; j <= nv; ++j) {
        V left = point(0, float(j) / nv);
        V above = row[0];
        if (lod == 2)
            line(above, left, .041f, WOOD);
        row[0] = left;
        for (int i = 1; i <= nu; ++i) {
            V right = point(float(i) / nu, float(j) / nv);
            if (!triangular || j > 1)
                tri(above, row[i], right, fabric);
            tri(above, right, left, fabric);
            if (lod == 2) {
                if (j == nv)
                    line(left, right, .050f, WOOD);
                if (i == nu)
                    line(row[i], right, .041f, WOOD);
                else if (i % 3 == 0)
                    line(row[i] + normal * .01f, right + normal * .01f, .014f, GREY);
            }
            above = row[i];
            row[i] = right;
            left = right;
        }
    }
}

// The spar deck follows a long shallow sheer, rising at both ends.
// The stern flares into a gallery while the bow narrows into a beak.
inline float sheer(float x) {
    float q = (x - 1.8f) / 22.f;
    return q * q * (x < 0 ? 1.52f : 1.04f);
}
inline float beam(float x) {
    float a = std::clamp((x + 22.f) / 44.f, 0.f, 1.f);
    float f = 1 - a;
    return 6.44f * sqrt(max(.0005f, 1 - .55f * f * f * f * f - a * a * a * a * a));
}
inline V side(float x, float y, float s, float pad = 0) {
    float breadth = beam(x) * (1 - .013f * y - .012f * max(0.f, y - 3.8f));
    return V(x, y + sheer(x), s * (breadth + pad));
}

void hull(int lod) {
    struct Band {
        float y;
        int ink;
    };
    static const Band planks[] = {{-2.4f, INK},  {.32f, BRONZE}, {.54f, NAVY},  {1.07f, GOLD},
                                  {2.78f, WOOD}, {3.21f, GOLD},  {4.94f, NAVY}, {5.45f, BRONZE},
                                  {6.13f, WINE}, {6.56f, GOLD},  {6.82f, WOOD}};
    static const Band distant[] = {{-2.4f, INK},  {1.18f, GOLD}, {2.62f, INK}, {3.26f, GOLD},
                                   {4.87f, NAVY}, {6.45f, GOLD}, {6.82f, WOOD}};
    auto bands = lod ? planks : distant;
    int count = lod ? std::size(planks) : std::size(distant);
    int n = lod == 2 ? 40 : lod ? 24 : 12;
    for (int i = 0; i < n; i++) {
        auto station = [=](int j) {
            float u = float(j) / n;
            return -22.f + 44.f * (1 - (1 - u) * (1 - u));
        };
        float a = station(i), b = station(i + 1);
        for (int s : {-1, 1}) {
            for (int k = 1; k < count; k++) {
                float y = bands[k - 1].y, z = bands[k].y;
                quad(side(a, y, s), side(b, y, s), side(b, z, s), side(a, z, s), bands[k - 1].ink);
            }
            if (lod == 2) {
                line(side(a, 6.84f, s), side(b, 6.84f, s), .118f, WOOD);
                line(side(a, 7.43f, s), side(b, 7.43f, s), .071f, BRONZE);
                if (a < 20.f)
                    line(side(a, 6.8f, s), side(a, 7.44f, s), .066f, WOOD);
            }
        }
        quad(side(a, 6.82f, -1), side(b, 6.82f, -1), side(b, 6.82f, 1), side(a, 6.82f, 1), WOOD);
    }
    for (int x : {-22, 22}) {
        quad(side(x, -2.4f, 1), side(x, 6.82f, 1), side(x, 6.82f, -1), side(x, -2.4f, -1), WOOD);
    }
    for (int s : {-1, 1}) {
        // Contrasting deep square recesses break up the ochre timber courses.
        if (lod)
            for (int k = 0; k < 2; ++k)
                for (int i = 0; i < 14; ++i) {
                    float x = -19.f + i * 2.8f + .93f * k;
                    float y = 1.95f + k * 2.1f;
                    auto edge = [&](float dx, float dy, float extra = 0) {
                        return side(x + dx, y + dy, s, .085f + extra);
                    };
                    quad(edge(-.58f, -.55f), edge(.58f, -.55f), edge(.58f, .55f), edge(-.58f, .55f), INK);
                    if (lod == 2) {
                        quad(edge(-.61f, .55f), edge(.61f, .55f), edge(.61f, .93f, .42f),
                             edge(-.61f, .93f, .42f), WINE);
                        line(edge(-.54f, -.57f), edge(.54f, -.57f), .049f, BRONZE);
                    }
                }
        // High stern quarterdeck, raised head and decorative bow rails.
        for (int i : {-1, 1}) {
            float x = i < 0 ? -22.f : 14.f, z = i < 0 ? -9.f : 21.95f;
            int m = lod ? 8 : 3;
            for (int j = 0; j < m; ++j) {
                float a = x + (z - x) * j / m, b = x + (z - x) * (j + 1) / m;
                float h = i < 0 ? 8.54f : 7.67f;
                quad(side(a, 6.82f, s), side(b, 6.82f, s), side(b, h, s), side(a, h, s), NAVY);
                if (s == 1)
                    quad(side(a, h, -1), side(b, h, -1), side(b, h, 1), side(a, h, 1), WOOD);
                if (lod) {
                    line(side(a, h, s), side(b, h, s), .127f, GOLD);
                    if (lod == 2) {
                        line(side(a, h, s), side(a, h + .56f, s), .064f, BRONZE);
                        line(side(a, h + .56f, s), side(b, h + .56f, s), .067f, BRONZE);
                    }
                }
            }
            if (s == 1) {
                float b = i < 0 ? z : x, h = i < 0 ? 8.54f : 7.67f;
                quad(side(b, 6.82f, -1), side(b, h, -1), side(b, h, 1), side(b, 6.82f, 1), NAVY);
            }
        }
        for (int j = 0; j < (lod ? 3 : 1); ++j) {
            V p = side(19, 3.92f + j * .92f, s);
            V q(26.2f, 9.7f + j * .42f, s * .19f);
            V prev = p;
            for (int i = 1; i <= 6; ++i) {
                float u = i / 6.f;
                V a = glm::mix(p, q, u) - up * (1.25f * sin(PI * u));
                line(prev, a, .126f, GOLD);
                prev = a;
            }
        }
    }
    // Continuous dark cutwater, and the gilt stem.
    tri({20, -.5f, 0}, {20, 8.6f, 0}, {26.8f, 10.1f, 0}, WOOD);
    line({21.f, 1.7f, 0}, {26.8f, 10.1f, 0}, .23f, BRONZE);
    if (lod == 2) {
        ball({26.48f, 10.31f, 0}, {.71f, .65f, .55f}, GOLD, 6);
        line({26.42f, 10.84f, 0}, {26.23f, 11.45f, 0}, .18f, GOLD);
        for (int s : {-1, 1})
            line({26.1f, 10.5f, 0}, {25.3f, 10.14f, .9f * s}, .15f, GOLD);
    }
}

// Aft galleries and the raised gilt transom seen from a passing boat.
void stern(int lod) {
    auto aft = [](float u, float h) {
        return V(-22.05f - .19f * h - .32f * (1 - u * u), h + 1.85f + .67f * (1 - u * u),
                 u * (4.96f - .086f * h));
    };
    int n = lod == 2 ? 12 : lod ? 6 : 3;
    for (int i = 0; i < n; ++i) {
        float a = 2.f * i / n - 1, b = 2.f * (i + 1) / n - 1;
        for (int j = 0; j < 3; ++j) {
            float y = 2.51f + j * 2.14f;
            quad(aft(a, y), aft(b, y), aft(b, y + 2.14f), aft(a, y + 2.14f), NAVY);
            if (lod) {
                line(aft(a, y), aft(b, y), .22f, GOLD);
                line(aft(a, y), aft(a, y + 2.13f), .096f, GOLD);
                if (lod == 2) {
                    line(aft(a, y + 1.60f), aft(b, y + 1.60f), .065f, BRONZE);
                    line(aft(a, y + .45f), aft(b, y + .45f), .067f, BRONZE);
                }
            }
        }
        quad(aft(a, 2.51f), aft(b, 2.51f), {-22.f, 2.f, b * 4.15f}, {-22.f, 2.f, a * 4.15f}, WOOD);
        quad(aft(a, 8.93f), aft(b, 8.93f), {-21.94f, 10.38f, b * 3.61f}, {-21.94f, 10.38f, a * 3.61f}, WOOD);
        if (lod)
            line(aft(a, 8.93f), aft(b, 8.93f), .24f, GOLD);
    }
    for (int s : {-1, 1}) {
        for (int j = 0; j < 3; ++j) {
            float y = 2.51f + j * 2.14f;
            auto corner = [=](float u, float h) {
                return glm::mix(aft(s, h), side(-18.42f, h - .35f, s, .27f), u);
            };
            quad(corner(0, y), corner(1, y), corner(1, y + 2.14f), corner(0, y + 2.14f), NAVY);
            if (lod) {
                line(corner(0, y), corner(1, y), .15f, GOLD);
                line(corner(0, y), corner(0, y + 2.14f), .13f, GOLD);
                line(corner(1, y), corner(1, y + 2.14f), .11f, GOLD);
                if (lod == 2)
                    for (int k = 1; k < 5; k++)
                        line(corner(k * .2f, y), corner(k * .2f, y + 2.14f), .086f, BRONZE);
            }
        }
        if (lod) {
            line(aft(s, 8.93f), side(-18.42f, 8.58f, s, .27f), .17f, GOLD);
            V p = aft(.82f * s, 8.93f);
            line(p, p + 1.24f * up, .096f, WOOD);
            if (lod == 2) {
                cone(p + .6f * up, p + 1.32f * up, .23f, .32f, LINEN, 5);
                cone(p + 1.32f * up, p + 1.71f * up, .44f, .02f, GOLD, 5);
            }
        }
    }
    if (lod == 2) {
        ball(aft(0, 8.84f), {.27f, .78f, .84f}, GOLD, 7);
        ball(aft(0, 8.84f) - V(.23f, 0, 0), {.13f, .57f, .55f}, WINE, 7);
    }
    V staff(-25.1f, 18.9f, 0);
    line({-22.84f, 9.4f, 0}, staff, .116f, WOOD);
    ensign(staff, 11.f, lod);
}

// A single local mast profile controls all three levels of rigging.
struct Mast {
    float x, base, course, topsail, gallant, peak, reach, rake;
    V at(float y) const { return {x - (y - base) * rake, y, 0}; }
};
constexpr Mast mast[3] = {{-14.1f, 8.8f, 19.25f, 28.6f, 34.2f, 38.1f, 7.08f, .054f},
                          {-1.7f, 6.9f, 24.07f, 35.6f, 43.4f, 48.8f, 12.6f, .029f},
                          {13.6f, 7.5f, 22.46f, 32.7f, 39.8f, 44.5f, 11.1f, .011f}};

void mastSet(int k, int lod) {
    auto m = mast[k];
    int segs = lod == 2 ? 4 : lod ? 2 : 1;
    V heel = m.at(m.base - .36f), head = m.at(m.peak);
    float thick = k == 0 ? .385f : .51f;
    if (lod) {
        auto spar = [&](float a, float b, float r, float w) {
            cone(m.at(a), m.at(b), r, w, WOOD, lod == 2 ? 8 : 5);
        };
        spar(m.base - .36f, m.course + 1.89f, thick, thick * .78f);
        spar(m.course + 1.89f, m.topsail + 1.27f, thick * .61f, thick * .47f);
        spar(m.topsail + 1.27f, m.peak, thick * .37f, thick * .19f);
        for (int j = 0; j < 2; j++) {
            float h = j ? m.topsail : m.course, radius = (j ? 1.14f : 1.88f) * (k ? .99f : .74f);
            V a = m.at(h);
            cone(a - .75f * up, a + .18f * up, radius * .37f, radius, INK, 8);
            cone(a + .18f * up, a + .37f * up, radius, radius, GOLD, 8);
            if (lod == 2) {
                for (int i = 0; i < 8; i++) {
                    float u = .25f * PI * i;
                    V p = a + V(radius * cos(u), .3f, radius * sin(u));
                    V q = a + V(radius * cos(u + .25f * PI), .3f, radius * sin(u + .25f * PI));
                    line(p, p + .64f * up, .04f, INK);
                    line(p + .64f * up, q + .64f * up, .044f, INK);
                }
            }
        }
        if (lod == 2) {
            for (float h = m.base + .8f; h < m.course - 1; h += 2.4f)
                cone(m.at(h), m.at(h + .22f), thick + .016f, thick + .018f, INK, 6);
        }
    } else {
        line(heel, m.at(m.course), thick, WOOD);
        line(m.at(m.course), head, .23f, WOOD);
    }
    if (k == 1 || lod)
        streamer(head, k == 1 ? 11.5f : 7.22f, k == 1 ? 1.35f : .71f, k == 2 ? WHITE : RED, 1.2f * k,
                 lod ? 13 : 5);
    // Shrouds fan down to channels just aft of each mast.
    for (int s : {-1, 1}) {
        auto deck = [&](float u) { return side(m.x + .57f - u * (k ? 5.f : 3.7f), 5.79f, s, .49f); };
        auto top = [&](float u) { return m.at(m.course) + V(.32f - u * 1.12f, 1.64f, 1.14f * s); };
        int n = lod == 2 ? 6 : lod ? 3 : 1;
        for (int i = 0; i <= n; ++i) {
            float u = float(i) / n;
            line(deck(u), top(u), lod == 2 ? .055f : .089f, INK);
            if (lod) {
                line(top(u), m.at(m.topsail) + V(.18f - u * .91f, .94f, .56f * s), .049f, INK);
                line(deck(u), deck(u) - up, .133f, WOOD);
            }
        }
        if (lod) {
            line(deck(0), deck(1), .154f, WOOD);
            line(deck(1), m.at(m.gallant), .058f, INK);
        }
        if (lod == 2) {
            for (int i = 1; i <= 24; ++i) {
                float u = i / 26.f;
                line(glm::mix(deck(0), top(0), u), glm::mix(deck(1), top(1), u), .024f, INK);
            }
        }
    }
    // Main, fore and the two upper mizzen square sails.
    for (int j = k ? 0 : 1; j < 3; j++) {
        float high = j == 0 ? m.course : j == 1 ? m.topsail : m.gallant;
        float low = j == 0 ? m.base + 2.3f : j == 1 ? m.course + .51f : m.topsail + .37f;
        float w = m.reach * (j == 0 ? 1.f : j == 1 ? .76f : .51f);
        float foot = m.reach * (j == 0 ? 1.047f : j == 1 ? .98f : .711f);
        float r = j == 0 ? .216f : j == 1 ? .173f : .127f;
        V y = m.at(high) + V(.58f, 0, 0), bottom = m.at(low) + V(.94f, 0, 0);
        if (lod)
            rod(y - yardDir * (w + .97f), y + yardDir * (w + .97f), r, WOOD, lod == 2 ? 6 : 4);
        else
            line(y - yardDir * (w + .82f), y + yardDir * (w + .82f), r, WOOD);
        sail(y - w * yardDir, y + w * yardDir, bottom + foot * yardDir, bottom - foot * yardDir, wind,
             (high - low) * .235f, lod, false, k == 2 ? WHITE : LINEN, k * 2.f + j * .72f);
        for (int s : {-1, 1}) {
            V end = y + yardDir * ((w + .81f) * s), clew = bottom + yardDir * (foot * s);
            V support = m.at(j == 0 ? m.topsail + .9f : j == 1 ? m.gallant + .7f : m.peak);
            line(end, support, lod ? .056f : .091f);
            if (j == 0 || lod) {
                V tie = j == 0 ? side(m.x - 2.49f, 6.72f, s) : bottom + yardDir * (s * (foot + .97f));
                stay(clew, tie, .052f, .13f, segs);
            }
            if (lod && k) {
                Mast last = mast[k - 1];
                float h = j == 0 ? last.course : j == 1 ? last.topsail : last.gallant;
                float outer = last.reach * (j == 0 ? 1.f : j == 1 ? .76f : .51f) + .87f;
                V runner = last.at(h) + V(.58f, 0, 0) + yardDir * (s * outer);
                if (k == 1 && j == 0)
                    runner = side(-16, 8.54f, s);
                stay(end, runner, .045f, .53f, segs);
            }
        }
    }
    if (k == 0) {
        // The after sail hangs from a long sloping mizzen yard.
        V p(-22.8f, 22.42f, 1.36f), q(-7.9f, 12.51f, -1.51f), r(-20.8f, 11.4f, 1.7f);
        line(p, q, .15f, WOOD);
        sail(p, p, q, r, across, 1.31f, lod, true, LINEN, .19f);
        stay(p, m.at(m.topsail), .068f, .29f, segs);
        line(r, {-22, 10, 0}, .058f);
    }
}

// Just visible on the quarterdeck. Body weight shifts independently of
// the mast motion, so the deck reads at human scale in a distant view.
void watch(float x, float z, int i, float deckY = -1) {
    bool officer = i == 0;
    int coat = officer ? NAVY : (i % 3 ? LINEN : NAVY);
    float deck = x < -9 ? 8.54f : x > 14 ? 7.67f : 6.82f;
    V feet(x, deckY < 0 ? deck + sheer(x) : deckY, z);
    V hips = feet + V(.01f, .79f, 0);
    V shoulders = feet + V(.04f + .05f * sin(1.9f * t + i), 1.39f, .08f * cos(1.58f * t + i));
    for (int s : {-1, 1}) {
        V ankle = feet + V(.135f * s, .14f, .09f * s);
        V knee = glm::mix(hips, ankle, .47f) + V(.064f, 0, 0);
        cone(hips + across * (.083f * s), knee, .117f, .094f, STONE, 4);
        cone(knee, ankle, .095f, .073f, NAVY, 4);
        rod(ankle, ankle + V(.12f, -.06f, 0), .081f, INK, 4);
        V joint = shoulders + across * (s * .184f);
        V wrist = joint + V(.28f, -.43f, .05f * s);
        if (officer && s == 1)
            wrist = joint + V(.29f, .264f, -.083f);
        V elbow = glm::mix(wrist, joint, .55f) + V(.011f, -.115f, .133f * s);
        rod(joint, elbow, .085f, coat, 4);
        rod(elbow, wrist, .078f, coat, 4);
    }
    cone(hips - up * (officer ? .18f : .064f), shoulders, .235f, .222f, coat, 6);
    cone(hips + up * .123f, hips + up * .205f, .235f, .236f, officer ? RED : WOOD, 6);
    V chin = shoulders + up * .062f;
    cone(chin, chin + up * .242f, .116f, .142f, SKIN, 5);
    if (officer || i % 3 == 0) {
        cone(chin + up * .212f, chin + up * .31f, .21f, .314f, INK, 3);
        rod(chin + up * .31f, chin + up * .344f, .314f, GOLD, 3);
    } else
        cone(chin + up * .228f, chin + up * .328f, .15f, .072f, i % 2 ? WINE : INK, 6);
}

void ship(int lod) {
    hull(lod);
    stern(lod);
    if (lod == 2) {
        watch(-10.3f, 3.72f, 0);
        watch(-11.72f, 3.56f, 1);
        watch(-7.33f, 4.51f, 2);
        watch(.54f, 4.86f, 3);
        watch(4.61f, 4.72f, 4);
        watch(5.52f, 4.67f, 5);
        watch(15.95f, 3.34f, 6);
        watch(17.27f, 3.02f, 7);
    }
    for (int k = 0; k < 3; ++k)
        mastSet(k, lod);
    int segs = lod == 2 ? 4 : lod ? 2 : 1;
    V bow(36.4f, 15.64f, 0), knuckle(31.36f, 13.34f, 0);
    if (lod) {
        cone({18, 7.4f, 0}, knuckle, .48f, .28f, WOOD, 7);
        cone(knuckle, bow, .21f, .13f, WOOD, 6);
    } else
        line({18, 7.4f, 0}, bow, .34f, WOOD);
    line(knuckle, {23.3f, 5.3f, 0}, .085f);
    line(bow, {23.3f, 5.3f, 0}, .071f);
    for (int i = 0; i < 2; ++i) {
        V high = mast[2].at(i ? mast[2].gallant - .4f : mast[2].topsail - .67f);
        V low = i ? bow : glm::mix(V(18, 7.4f, 0), knuckle, .76f);
        V tail = i ? V(27.87f, 15.96f, .28f) : V(16.52f, 10.51f, .14f);
        line(low, high, .083f);
        sail(glm::mix(high, low, .07f), glm::mix(high, low, .07f), low, tail, across, 1.9f, lod, true,
             i ? WHITE : LINEN, .82f * i);
        line(tail, {18.5f, 8.8f, 0}, .048f);
    }
    for (int k = 0; k < 3; ++k) {
        auto m = mast[k];
        V a = k < 2 ? mast[k + 1].at(mast[k + 1].peak - .17f) : bow;
        stay(m.at(m.peak), a, .048f, .75f, segs);
        for (int i = 0; i < (lod ? 3 : 1); ++i) {
            V from = m.at(i == 0 ? m.course + 2.72f : i == 1 ? m.topsail + 2.55f : m.gallant + 2.3f);
            V to = k < 2 ? mast[k + 1].at(i == 0 ? 8.3f : i == 1 ? m.course : m.topsail) : knuckle;
            stay(from, to, .078f - i * .013f, .52f, segs);
        }
    }
}

// Civilian boats have a lighter waterline, fine prow and open waist.
void boat(float halfLength, float width, float height, int band) {
    const int n = 16;
    auto planking = [=](float u, float y, int s) {
        float q = u * u;
        return V(halfLength * u * (.90f + .1f * y), height * (y + .34f * q * q),
                 width * s * (.83f + .17f * y) * sqrt(max(0.f, 1 - q)) * (1 - .11f * u));
    };
    for (int j = 0; j < n; j++) {
        float a = 2.f * j / n - 1, b = 2.f * (j + 1) / n - 1;
        for (int s : {-1, 1}) {
            for (int i = 0; i < 3; ++i) {
                float lo = i == 0 ? -1 : i == 1 ? .37f : .77f, hi = i == 0 ? .37f : i == 1 ? .77f : 1.f;
                quad(planking(a, lo, s), planking(b, lo, s), planking(b, hi, s), planking(a, hi, s),
                     i == 0   ? WOOD
                     : i == 1 ? band
                              : BRONZE);
            }
            line(planking(a, 1, s), planking(b, 1, s), .044f * height, GOLD);
        }
        quad(planking(a, .24f, -1), planking(b, .24f, -1), planking(b, .24f, 1), planking(a, .24f, 1), WOOD);
    }
    for (int s : {-1, 1})
        line(planking(s, -.74f, s), planking(s, 1.34f, s), .11f * height, WOOD);
}

void merchant() {
    boat(8.1f, 2.41f, 1.39f, RED);
    watch(-5.19f, .91f, 1, .45f);
    watch(3.86f, .86f, 5, .37f);
    for (int s : {-1, 1}) {
        line({-7.82f, 1.64f, 0}, {-3.78f, 2.47f, 1.93f * s}, .084f, GOLD);
        line({-3.78f, 2.47f, 1.93f * s}, {-3.78f, 1.36f, 1.93f * s}, .084f, WOOD);
    }
    V top(1.4f, 12.74f, 0), peak(-5.43f, 16.79f, .29f), fore(6.2f, 2.42f, -.37f);
    V boom(10.18f, 3.53f, 0);
    cone({.38f, .55f, 0}, top, .18f, .10f, WOOD, 6);
    line({5.8f, 1.53f, 0}, boom, .105f, WOOD);
    line(peak, fore, .096f, WOOD);
    sail(peak, peak, fore, {-6.4f, 2.99f, .66f}, across, 2.33f, 1, true, LINEN, .41f);
    sail(top, top, boom, {3.5f, 2.79f, .41f}, across, 1.01f, 1, true, WHITE, .94f);
    streamer(top, 4.1f, .74f, RED, .42f, 10);
    line(peak, top, .041f);
    for (int s : {-1, 1}) {
        stay(top, {-2.04f, 1.44f, .67f * s}, .038f, .14f, 3);
        stay(top, {7.22f, 1.46f, .84f * s}, .032f, .14f, 3);
        line(peak, {-7.72f, 1.83f, .44f * s}, .033f);
    }
    for (int i = 0; i < 5; i++)
        for (int s : {-1, 1}) {
            V a(-3.47f + i * 1.35f, .56f, s * .95f);
            cone(a, a + 1.31f * up, .54f, .56f, BRONZE, 6);
            cone(a + 1.31f * up, a + 1.39f * up, .56f, .56f, WOOD, 6);
        }
}

void skiff(bool rowers = true) {
    boat(4.52f, 1.06f, .74f, NAVY);
    for (int i = -2; i <= 2; i++) {
        float x = i * 1.30f;
        box({x, .54f, 0}, {.38f, .105f, 1.91f - .136f * abs(i)}, BRONZE);
        float phase = gustTime() * 3.46f + .04f * i;
        V hip(x, .635f, 0);
        V shoulders = hip + V(-.05f - .24f * cos(phase), .526f - .063f * cos(phase), 0);
        int shirt = i % 2 ? LINEN : NAVY;
        if (rowers) {
            V crown = shoulders + V(-.056f, .278f, 0);
            cone(hip, shoulders, .17f, .20f, shirt, 5);
            cone(shoulders + .048f * up, crown, .104f, .13f, SKIN, 5);
            cone(crown - .048f * up, crown + .068f * up, .145f, .109f, i % 2 ? INK : WINE, 5);
        }
        for (int s : {-1, 1}) {
            V pivot(x - .32f, .79f, s * (1.01f - .071f * abs(i)));
            V arm = glm::normalize(V(.54f * cos(phase), -.258f + .173f * sin(phase), s));
            if (rowers) {
                V knee = hip + V(-.415f, .024f, .137f * s);
                V shoulder = shoulders + V(0, 0, s * .171f);
                V hand = pivot - .715f * arm;
                V elbow = glm::mix(shoulder, hand, .49f) + V(.099f, -.144f, .08f * s);
                rod(hip + across * (.08f * s), knee, .11f, WOOD, 4);
                rod(knee, knee + V(-.185f, -.362f, 0), .081f, WOOD, 4);
                rod(shoulder, elbow, .078f, shirt, 4);
                rod(elbow, hand, .062f, SKIN, 4);
            }
            line(pivot - .79f * arm, pivot + 2.17f * arm, .044f, WOOD);
            V blade = .143f * glm::normalize(glm::cross(arm, up));
            V a = pivot + 1.97f * arm, b = pivot + 2.54f * arm;
            quad(a - blade, a + blade, b + blade, b - blade, BRONZE);
        }
    }
}

} // namespace sea
