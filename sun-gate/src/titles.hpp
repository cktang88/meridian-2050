#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <utility>
#include <vector>

namespace titles {
namespace press {
#include "../type/lettering.inc"

using Byte = unsigned char;
struct Tint {
    float r, g, b;
};
constexpr Tint ivory{255, 247, 213}, gold{255, 199, 119}, dark{21, 20, 19};
constexpr Tint cinnabar{188, 59, 36};

inline float fibre(int x, int y) {
    // Anchor fine printing flaws to the paper so they never sparkle in motion.
    uint32_t n = x * 7919u + y * 65537u;
    n = (n ^ (n >> 16)) * 0x7feb352dU;
    n = (n ^ (n >> 15)) * 0x846ca68bU;
    return float(n & 255) / 255.f;
}
inline float unit(float x) {
    return std::clamp(x, 0.f, 1.f);
}
inline float ease(float x) {
    x = unit(x);
    return x * x * (3 - 2 * x);
}
inline void mix(Byte *px, Tint c, float amount) {
    px[0] = Byte(px[0] + (c.r - px[0]) * amount + .5f);
    px[1] = Byte(px[1] + (c.g - px[1]) * amount + .5f);
    px[2] = Byte(px[2] + (c.b - px[2]) * amount + .5f);
}

// Static mask generated at the actual output resolution. The sweeping
// nonzero winding count preserves counters and overlapping calligraphic strokes.
struct Line {
    int x0, y0, w, h;
    std::vector<Byte> alpha;

    Line(const short *data, float s) {
        struct Edge {
            float a, b, x, dx;
            int sign;
        };
        std::vector<Edge> edges;
        float l = 1600 * s, r = 0, t = 800 * s, b = 0;
        while (int n = *data++) {
            float x = data[n * 2 - 2] * s / 16, y = data[n * 2 - 1] * s / 16;
            for (int j = 0; j < n; j++) {
                float nx = *data++ * s / 16, ny = *data++ * s / 16;
                l = std::min(l, nx);
                r = std::max(r, nx);
                t = std::min(t, ny);
                b = std::max(b, ny);
                if (y != ny)
                    edges.push_back({std::min(y, ny), std::max(y, ny), ny > y ? x : nx, (nx - x) / (ny - y),
                                     ny > y ? 1 : -1});
                x = nx;
                y = ny;
            }
        }
        x0 = int(l);
        y0 = int(t);
        w = int(std::ceil(r)) - x0;
        h = int(std::ceil(b)) - y0;
        alpha.resize(w * h);
        std::vector<float> row(w);
        std::vector<std::pair<float, int>> intersections;
        constexpr int samples = 8;
        for (int i = 0; i < h; i++) {
            std::fill(row.begin(), row.end(), 0.f);
            for (int sub = 0; sub < samples; sub++) {
                float y = y0 + i + (sub + .5f) / samples;
                intersections.clear();
                for (auto e : edges)
                    if (y >= e.a && y < e.b)
                        intersections.emplace_back(e.x + (y - e.a) * e.dx - x0, e.sign);
                std::sort(intersections.begin(), intersections.end());
                int count = 0;
                float prev = 0;
                for (auto [x, sign] : intersections) {
                    if (count)
                        for (int k = std::max(0, int(prev)); k < x && k < w; k++)
                            row[k] += std::min(float(k + 1), x) - std::max(float(k), prev);
                    count += sign;
                    prev = x;
                }
            }
            for (int j = 0; j < w; j++)
                alpha[w * i + j] = Byte(unit(row[j] / samples) * 255 + .5f);
        }
    }
    void set(Byte *image, int width, int height, Tint color, float opacity, int dx, int dy,
             bool intaglio = false, float sweep = -1) const {
        if (opacity <= 0)
            return;
        for (int j = 0; j < h; j++) {
            int y = y0 + j + dy;
            if (y >= height || y < 0)
                continue;
            for (int i = 0; i < w; i++) {
                int x = x0 + i + dx;
                if (x < 0 || x >= width)
                    continue;
                int p = alpha[w * j + i];
                if (!p)
                    continue;
                Byte *pixel = image + 3 * (y * width + x);
                float coverage = opacity * (p / 255.f);
                if (intaglio) {
                    float grain = fibre(x, y);
                    coverage *= grain < .012f ? .56f : .94f + .06f * grain;
                }
                Tint print = color;
                if (sweep >= 0) {
                    float d = i / float(w) + j / float(h) * .055f;
                    float light = ease(1 - std::abs(d - sweep * 1.64f + .29f) * 3.3f);
                    print = {color.r + light * 17, color.g + light * 24, color.b + light * 28};
                }
                mix(pixel, print, coverage);
            }
        }
    }
};
constexpr float fleetSize = .84f;
struct Cast {
    int width;
    float scale;
    Line city, time, ships, year, title;
    explicit Cast(int w)
        : width(w), scale(w / 1600.f), city(asteria, scale), time(commonwealth, scale),
          ships(british, scale * fleetSize), year(expedition, scale * fleetSize), title(sun_gate, scale) {}
};

struct Pen {
    float s;
    float fill(float distance) const { return unit(.5f - s * distance); }
    float stroke(float d, float width) const {
        return unit((width * .5f - std::abs(d)) * s + .5f) - unit((-width * .5f - std::abs(d)) * s + .5f);
    }
    float disc(float x, float y, float r) const { return fill(std::sqrt(x * x + y * y) - r); }
    float lozenge(float x, float y, float r) const { return fill((std::abs(y) + std::abs(x) - r) * .7071f); }
};

inline void caption(Byte *rgb, int w, int h, const Cast &c, bool fleet, float a) {
    float enter = ease(a / .7f), leave = ease((5 - a) / .62f), presence = enter * leave;
    float heading = ease((a - .1f) / .70f) * leave;
    float detail = ease((a - .34f) / .66f) * leave;
    const float s = fleet ? c.scale * fleetSize : c.scale;
    const int dy = fleet ? -int(std::round(439 * c.scale)) : 0;
    Pen p{s};
    const Tint accent = fleet ? cinnabar : gold;
    const int j0 = fleet ? 0 : int(365 * s);
    const int j1 = fleet ? std::min(h, int(387 * c.scale)) : h;
    // The city's letters catch the light. The fleet appears in dark ink on the mist.
    for (int j = j0; j < j1; j++) {
        float y = (j + .5f - dy) / s;
        float yNorm = fleet ? (j / c.scale - 11) / 376 : (y - 815) / 450;
        for (int i = 0; i < std::min(w, int(1408 * s)); i++) {
            float x = (i + .5f) / s;
            Byte *pix = rgb + 3 * (j * w + i);
            float xNorm = (x - 208) / 1200;
            float vignette = presence * ease(1.23f * (1 - xNorm * xNorm - yNorm * yNorm));
            float weight = unit((pix[1] - 40.f) / 146.f);
            if (fleet)
                mix(pix, ivory, (.60f - .53f * weight) * vignette);
            else
                mix(pix, dark, .78f * (.38f + .62f * weight) * vignette);
            if (x < 132 && y > 569 && y < 762) {
                // The two verticals of the gate, intersecting a little sun.
                float u = x - 91, v = y - 654;
                float r = std::sqrt(u * u + v * v);
                float arc = p.stroke(r - 18, 1.1f) * p.fill(v);
                float beam = p.stroke(u, 1.65f) * p.fill(std::abs(v - 12) - 82 * heading);
                float split = p.stroke(v, 1.4f) * p.fill(std::abs(u) - 28 * heading);
                float dot = p.lozenge(u, v - 50, 4.f);
                float disk = p.fill(r - 13) * p.fill(v + 3) * p.fill(-u + 2);
                float flute =
                    p.stroke(std::remainder(u, 3.5f), 1.2f) * p.fill(r - 13) * p.fill(v + 3) * p.fill(u + 2);
                mix(pix, accent, heading * std::max({arc, beam, split, dot, disk, flute}));
            }
        }
    }
    int offset = std::max(1, int(std::round(2 * s)));
    auto print = [&](const Line &layer, float opacity) {
        layer.set(rgb, w, h, fleet ? ivory : dark, opacity * (fleet ? .52f : .9f), 0, dy + offset);
        layer.set(rgb, w, h, fleet ? dark : ivory, opacity, 0, dy);
    };
    print(fleet ? c.ships : c.city, heading);
    print(fleet ? c.year : c.time, detail);
}

// The final engraving. All motion is timed from the cut to the midnight plate.
constexpr Tint marble{236, 220, 194}, crimson{211, 70, 51}, indigo{27, 31, 45}, copper{194, 133, 91};
constexpr float turn = 6.283185307f;

inline float cloud(float x, float y) {
    int i = int(x), j = int(y);
    float dx = ease(x - i), dy = ease(y - j);
    return (1 - dy) * ((1 - dx) * fibre(i, j) + dx * fibre(i + 1, j)) +
           dy * ((1 - dx) * fibre(i, j + 1) + dx * fibre(i + 1, j + 1));
}

// A frosted, slightly uneven print ground. Prepare it once at output size.
inline void midnight(Byte *rgb, int w, int h, float s) {
    static thread_local std::vector<Byte> plate;
    if (plate.size() != std::size_t(w * h * 3)) {
        plate.resize(3 * w * h);
        Pen p{s};
        for (int j = 0; j < h; j++)
            for (int i = 0; i < w; i++) {
                float x = (i + .5f) / s, y = (j + .5f) / s;
                float u = std::abs(x - 800), v = std::abs(y - 400);
                float fog = cloud(x * .004f, y * .005f) + .45f * cloud(x * .011f, y * .014f);
                float warp = unit(1.f - u * u / 525000.f - v * v / 185000.f);
                float weave = (fibre(i, j) - .5f) * 9 + fog * 6;
                Byte *px = plate.data() + 3 * (j * w + i);
                px[0] = Byte(37 + weave - warp * 10);
                px[1] = Byte(36 + weave + warp * .9f);
                px[2] = Byte(46 + weave + warp * 11);
                // The small halftone marks remain registered to the page.
                if (u > 706 || v > 330) {
                    float across = p.disc(std::remainder(u, 10.f), v - 352, 1.06f) * p.fill(u - 731);
                    float up = p.disc(u - 730, std::remainder(v - 2, 10.f), 1.06f) * p.fill(v - 353);
                    float pin = p.lozenge(u - 730, v - 352, 3.6f);
                    float inner =
                        p.disc(std::remainder(u, 16.f), v - 334, 1.15f) * p.fill(577 - u) * p.fill(u - 719);
                    float returnMark = p.disc(u - 712, std::remainder(v - 6, 16.f), 1.15f) * p.fill(243 - v) *
                                       p.fill(v - 335);
                    mix(px, j < h / 2 ? marble : crimson, .49f * std::max(across, up));
                    mix(px, crimson, .78f * std::max({inner, pin, returnMark}));
                }
            }
    }
    std::copy(plate.begin(), plate.end(), rgb);
}

// The central door, the two smaller bays and the four piers follow civ::gate.
// The side openings frame the last strips of carmine in the sky.
inline void facade(Byte *pix, Pen p, float u, float v, float grain, float progress) {
    constexpr float k = 6.24f;
    float x = std::abs(u) / k, y = -v / k;
    if (x > 19 || y < -.1f || y > 28)
        return;
    float reveal = ease(3 * (progress - y / 42));
    if (reveal <= 0)
        return;
    auto fill = [&](float d) { return p.fill(k * d); };
    auto rule = [&](float d, float width) { return p.stroke(k * d, k * width); };
    auto radius = [](float a, float b) { return std::sqrt(a * a + b * b); };
    auto opening = [&](float dx, float h, float r) { return radius(dx, std::max(0.f, y - h)) - r; };
    float main = opening(x, 8.9f, 6.f), side = opening(x - 11.9f, 6, 2.65f);
    float arch = std::min(main, side);
    float pier = x - (x < 11.7f ? 7.625f : 15.925f);
    float column = std::abs(pier);
    float mask = fill(std::max({x - 17.38f, y - 22.18f, -y, -arch}));
    float tint = .77f - .31f * (u > 0) - .10f * (x > 10);
    if (y < 16.5f && (arch < 1.1f || y < 9)) {
        float seam = std::max(rule(arch - .13f, .22f), rule(arch - .86f, .17f));
        tint = std::max(.22f, .58f + .32f * (u < 0) - seam * .43f);
        if (arch < .5f)
            tint = .19f;
        if (arch < 1.1f && y > 8.9f) {
            float angle = std::atan2(x, y - 8.9f);
            tint -= .35f * rule(std::remainder(angle, .19635f) * 6, .19f);
        }
    }
    // Cut the stepped cornices before adding the fluted piers.
    for (float q : {.42f, 1.5f, 9.1f, 16.67f, 17.75f, 21.34f, 22.12f}) {
        float width = q < 16 ? 17.64f : 18.07f;
        float cornice = rule(y - q, .45f) * fill(x - width) * (q < 16 ? fill(-arch - .12f) : 1.f);
        mask = std::max(mask, cornice);
        tint = tint * (1 - cornice) + cornice;
        tint -= .39f * rule(y - q + .4f, .28f);
    }
    if (column < 1.63f && y < 22.87f) {
        float projection = fill(column - (y > 3.28f && y < 16.1f ? 1.04f : 1.45f));
        float ribs = rule(std::remainder(pier, .56f), .16f);
        float light = .84f - .27f * pier * (u > 0 ? 1 : -1) - ribs * .41f;
        if (y < 3.28f || y > 16.1f)
            light = .64f + .34f * (column < 1.1f) - .29f * (u > 0);
        if (y > 18.32f && y < 20.8f)
            light -= .57f * rule(radius(pier, y - 19.53f) - .78f, .38f);
        for (float q : {3.29f, 16.25f, 17.86f, 22.7f}) {
            float cap = rule(y - q, .34f);
            light = light * (1 - cap) + cap;
        }
        mask = std::max(mask, projection);
        tint = tint * (1 - projection) + light * projection;
    }
    if (y > 18.f && x < 5.78f) {
        float sigil = rule(radius(x, y - 19.55f) - .85f, .28f);
        float letters = rule(std::remainder(x, .57f), .25f) * fill(1.43f - x) * rule(y - 19.54f, .91f);
        tint = .82f - .6f * std::max(sigil, letters);
    }
    float crown = fill(radius(x, y - 24.12f) - 1.9f);
    float point = fill(radius(pier, y - 23.9f) - .86f);
    if (y > 22.44f) {
        float a = std::atan2(y - 24.12f, x) * 14;
        crown = std::max(crown, fill(radius(x, y - 24.12f) - 2.69f - .94f * std::cos(a)));
        mask = std::max({mask, point, crown});
        tint = .95f - .75f * rule(radius(x, y - 24.12f) - 1.35f, .45f);
    }
    float hx = p.stroke(std::remainder(u, 3.75f), 1.35f);
    float hy = p.stroke(std::remainder(v, 3.75f), 1.35f);
    float halftone = (hx + hy) * .5f;
    tint = unit(tint + .20f * (grain - .5f) + .92f * (.33f - halftone));
    mix(pix, indigo, mask * reveal);
    mix(pix, marble, tint * mask * reveal);
    // Twin standards hang in front of the outer arches.
    float flag =
        fill(std::max({std::abs(x - 11.9f) - 1.86f, y - 21.2f, 10.6f + .55f * std::abs(x - 11.9f) - y}));
    float badge = rule(radius(x - 11.9f, y - 17.23f) - .99f, .28f);
    mix(pix, crimson, reveal * flag * (.72f + .2f * grain));
    mix(pix, marble, reveal * flag * badge);
}

// A pomegranate between two branches. A small return to the gift at the market.
inline void fruit(Byte *rgb, int w, int h, float s, float a) {
    float open = ease((a - .74f) / .72f);
    if (open <= 0)
        return;
    Pen p{s};
    for (int j = int(557 * s); j < std::min(h, int(664 * s)); j++) {
        float v = (j + .5f) / s - 616;
        for (int i = int(390 * s); i < std::min(w, int(1210 * s)); i++) {
            float u = (i + .5f) / s - 800, x = std::abs(u);
            Byte *pix = rgb + 3 * (j * w + i);
            float bar = p.stroke(v, 1.45f) * p.fill(x - 389 * open) * p.fill(157 - x);
            float tip = p.lozenge(x - 157, v, 3.7f) * ease((a - 1.12f) / .32f);
            float edge = p.disc(x - 397, v, 1.75f) * ease((a - 1.18f) / .32f);
            float sprig = 0;
            if (x < 146) {
                float stem = x - 38, d = v - 8 + .002f * stem * stem;
                sprig = p.stroke(d, 1.55f) * p.fill(-stem) * p.fill(stem - 83);
                for (int k = 0; k < 9; k++) {
                    float q = k * 9.9f;
                    float angle = k == 8 ? -.38f : (k % 2 == 0 ? -.77f : .55f) - q * .003f;
                    float dx = stem - q, dy = v - 8 + .002f * q * q;
                    float along = .5f * (dx * std::cos(angle) + dy * std::sin(angle));
                    float across = -dx * std::sin(angle) + dy * std::cos(angle);
                    float width = (along * (10 - along)) * .146f;
                    float leaf = p.fill(std::abs(across) - width);
                    sprig = std::max(sprig, leaf);
                }
            }
            sprig *= ease((open * 186.f - x) / 31.f);
            float rind = p.disc(x, v - 2, 18.5f);
            float crown = p.fill(x - 4.4f + (.45f * (v + 15))) * p.fill(v + 12) *
                          p.fill(-v - 26 + 1.24f * std::abs(std::remainder(x, 9.f)));
            float offset = std::sqrt((u - 1) * (u - 1) + (v - 3) * (v - 3));
            float arc = p.stroke(offset - 15.5f, 1.74f) * p.fill(u + 4) * p.fill(v + 2);
            float rim = p.stroke(std::sqrt(x * x + v * v) - 29, 1.1f) * p.fill(4 - x);
            mix(pix, copper, open * std::max({bar, tip, edge, rim}));
            mix(pix, marble, .91f * open * sprig);
            mix(pix, crimson, open * std::max(rind, crown));
            mix(pix, marble, open * arc * .88f);
        }
    }
}

inline void seal(Byte *rgb, int w, int h, const Cast &c, float a) {
    float s = c.scale;
    Pen p{s};
    midnight(rgb, w, h, s);
    float line = ease((a + .05f) / .90f);
    float rise = ease((a - .015f) / 1.14f);
    float cut = ease((a - .26f) / .77f);
    float stamp = ease((a - .54f) / .86f);
    float turnLight = ease((a - .5f) / 3.46f);
    for (int j = int(53 * s); j < std::min(h, int(392 * s)); j++) {
        float v = (j + .5f) / s - 340;
        for (int i = int(252 * s); i < std::min(w, int(1348 * s)); i++) {
            float u = (i + .5f) / s - 800, x = std::abs(u);
            if (x > 273 && (v < -26 || v > 29))
                continue;
            Byte *pix = rgb + 3 * (j * w + i);
            float y = v + 25;
            float r = std::sqrt(x * x + y * y);
            float grain = fibre(i, j);
            float glow = unit(1 - r / 267.f) * ease((47 - v) * .016f);
            mix(pix, crimson, .43f * rise * glow * glow);
            float discY = v - 169 + 194 * rise;
            float sun = p.disc(x, discY, 168) * p.fill(v + 2);
            // Two printing plates. The grid becomes denser over the right shoulder.
            if (sun > 0) {
                float dots =
                    p.stroke(std::remainder(u, 4.f), 1.65f) * p.stroke(std::remainder(v, 4.f), 1.65f);
                float stripe = p.stroke(std::remainder(u, 6.5f), 2.64f) * ease((-u - 80) / 77);
                float inked = ease((u + 31) / 172);
                float lower = ease((v + 137) / 126);
                float density =
                    unit(.91f + grain * .23f - .21f * lower - .64f * dots * inked - .77f * stripe);
                float gleam = unit(1 - std::abs(u + 231 - 462 * turnLight) / 115);
                mix(pix, crimson, density * sun);
                mix(pix, marble, sun * (.12f * gleam + .09f * unit(-discY / 158)));
            }
            float rule = p.stroke(v, 1.85f) * p.fill(x - 512 * line);
            float cap = p.lozenge(x - 515, v, 4.3f) * stamp;
            float foot = p.stroke(v - 9, 1.15f) * p.fill(x - 270 * cut);
            float base = p.stroke(v - 17, 2.1f) * p.fill(x - 136 * cut) * cut;
            float hair = p.stroke(r - 181, 1.36f) * p.fill(y);
            float rim = p.stroke(r - 185, 1.02f) * p.fill(y);
            float beam = p.stroke(u, 1.25f) * p.fill(v + 198) * p.fill(-v - 264);
            float post = p.lozenge(u, v + 252, 5.5f);
            float hatch = 0, fleck = 0;
            if (r > 186 && r < 248 && y < 0) {
                float angle = std::atan2(x, -y);
                float index = angle * (144.f / turn);
                int ray = int(index + .5f);
                float light = unit(1 - std::abs((u > 0 ? 1 : -1) * angle - 3.8f * turnLight + 1.9f) * 3.2f);
                float width = ray % 4 == 0 ? 1.88f : 1.27f;
                float length = ray % 4 == 0 ? 233.f : ray % 2 == 0 ? 207.f : 197.f;
                float arrival = ease((a - .37f - .21f * angle) / .53f);
                float end = 189 + (length - 189 + light * 11) * arrival;
                float delta = (index - ray) * r * turn / 144;
                hatch = p.stroke(delta, width) * p.fill(189 - r) * p.fill(r - end);
                if (ray % 4 == 2)
                    fleck = p.disc(delta, r - 221.f, 1.95f) * arrival;
            }
            mix(pix, copper, std::max({foot, cut * rim, cut * hatch}));
            mix(pix, crimson, std::max({base, cut * fleck, cut * beam}));
            mix(pix, marble, std::max({cap, cut * hair, cut * post, rule}));
            facade(pix, p, u, v, grain, ease((a - .076f) / .96f));
        }
    }
    if (stamp > 0) {
        // A slight red underprint remains at the edge of the letters.
        int drift = std::max(1, int(std::round(1.3f * s)));
        c.title.set(rgb, w, h, crimson, .5f * stamp, -drift, drift, true);
        c.title.set(rgb, w, h, marble, stamp, 0, 0, true, turnLight);
    }
    fruit(rgb, w, h, s, a);
}
} // namespace press

inline void draw(unsigned char *rgb, int w, int h, float t) {
    using namespace press;
    if ((t < 6 || t > 11) && (t < 44.27f || t > 49.27f) && t < 236)
        return;
    static thread_local Cast type(w);
    if (type.width != w)
        type = Cast(w);
    if (t < 236)
        caption(rgb, w, h, type, t > 44, t - (t > 44 ? 44.27f : 6.f));
    else
        seal(rgb, w, h, type, t - 236);
}
} // namespace titles
