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
constexpr Tint ochre{162, 110, 50}, ink{43, 38, 33}, cinnabar{188, 59, 36};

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
             bool intaglio = false) const {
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
                mix(pixel, color, coverage);
            }
        }
    }
};
struct Cast {
    int width;
    float scale;
    Line city, time, ships, year, title;
    explicit Cast(int w)
        : width(w), scale(w / 1600.f), city(asteria, scale), time(commonwealth, scale), ships(british, scale),
          year(expedition, scale), title(sun_gate, scale) {}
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
    float s = c.scale;
    Pen p{s};
    float span = fleet ? 1340.f : 1200.f;
    // Feather the vignette through the artwork, beyond the heads and tails.
    for (int j = int(365 * s); j < h; j++) {
        float y = (j + .5f) / s;
        float yNorm = (y - 815) / 450;
        for (int i = 0; i < std::min(w, int((span + 208) * s)); i++) {
            float x = (i + .5f) / s;
            Byte *pix = rgb + 3 * (j * w + i);
            float xNorm = (x - 208) / span;
            // Protect already-dark flags and hull details.
            float weight = .38f + .62f * unit((pix[1] - 40.f) / 146.f);
            mix(pix, dark, .78f * presence * weight * ease(1.23f * (1 - xNorm * xNorm - yNorm * yNorm)));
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
                mix(pix, gold, heading * std::max({arc, beam, split, dot, disk, flute}));
            }
        }
    }
    int offset = std::max(1, int(std::round(2 * s)));
    auto print = [&](const Line &layer, float opacity) {
        layer.set(rgb, w, h, dark, opacity * .9f, 0, offset);
        layer.set(rgb, w, h, ivory, opacity, 0, 0);
    };
    print(fleet ? c.ships : c.city, heading);
    print(fleet ? c.year : c.time, detail);
}

inline void seal(Byte *rgb, int w, int h, const Cast &c, float a) {
    float s = c.scale;
    Pen p{s};
    float line = ease(a / .97f);
    float rise = ease((a - .045f) / 1.21f);
    float cut = ease((a - .37f) / .69f);
    float stamp = ease((a - .72f) / .85f);
    for (int j = int(65 * s); j < std::min(h, int(390 * s)); j++) {
        float v = (j + .5f) / s - 326;
        for (int i = int(347 * s); i < std::min(w, int(1253 * s)); i++) {
            float u = (i + .5f) / s - 800, x = std::abs(u);
            if (x > 223 && (v < -26 || v > 27))
                continue;
            Byte *pix = rgb + 3 * (j * w + i);
            float y = v + 27;
            float r = std::sqrt(x * x + y * y);
            float arch = std::sqrt(x * x + std::min(v + 58, 0.f) * std::min(v + 58, 0.f));
            // Split screenprinted disc. One half is lined like the fluting
            // of the acropolis. The opening is unprinted paper.
            float discY = v - 127 + 154 * rise;
            float sun = p.disc(x, discY, 126) * p.fill(v + 2) * p.fill(50 - arch);
            if (u < 0) {
                float band = p.stroke(std::remainder(x, 6.f), 2.5f);
                sun *= 1.f - ease((u + 108) / 81) * band;
            }
            if (sun > 0) {
                float grain = fibre(i, j);
                mix(pix, cinnabar, sun * (grain < .019f ? .59f : .81f + grain * .18f));
            }
            float rule = p.stroke(v, 1.55f) * p.fill(x - 428 * line);
            float cap = p.lozenge(x - 431, v, 4.3f) * stamp;
            float foot = p.stroke(v - 7, .9f) * p.fill(x - 229 * cut);
            float base = p.stroke(v - 14, 1.8f) * p.fill(x - 58 * cut) * cut;
            float hair = p.stroke(r - 139, 1.5f) * p.fill(y);
            float beam = p.stroke(u, 1.1f) * p.fill(v + 157) * p.fill(-v - 229);
            float post = p.lozenge(u, v + 201, 4.5f);
            float hatch = 0.f;
            if (r > 141 && r < 188 && y < 0) {
                float angle = std::atan2(x, -y);
                float index = angle * (60.f / 3.14159265f);
                int ray = int(index + .5f);
                float thickness = ray % 5 == 0 ? 1.95f : 1.25f;
                float length = ray % 5 == 0 ? 184.f : ray % 2 == 0 ? 155.f : 149.f;
                hatch = p.stroke((index - ray) * r * .05235988f, thickness) * p.fill(144 - r) *
                        p.fill(r - length);
            }
            float archGold = p.stroke(arch - 44, 3.1f) * p.fill(v);
            float sliver = p.stroke(arch - 32, 1.2f) * p.fill(v);
            float ledge = p.stroke(v + 58, 2.4f) * p.fill(x - 50) * p.fill(27 - x);
            float door = p.stroke(arch - 37, 2.8f) * p.fill(v);
            float pin = p.lozenge(u, v + 39, 8);
            float star = p.stroke(u, .95f) * p.fill(std::abs(v + 39) - 24);
            float cross = p.stroke(v + 39, 1.f) * p.fill(x - 16);
            mix(pix, ochre,
                std::max({rule, cap, foot, base, cut * hair, cut * beam, cut * post, cut * hatch,
                          cut * archGold, cut * sliver, cut * ledge}));
            mix(pix, ink, cut * door);
            mix(pix, cinnabar, stamp * std::max({pin, cross, star}));
        }
    }
    if (stamp <= 0)
        return;
    c.title.set(rgb, w, h, ink, stamp, 0, 0, true);
    for (int j = int(545 * s); j < std::min(h, int(653 * s)); j++) {
        float v = (j + .5f) / s - 595;
        for (int i = int(409 * s); i < std::min(w, int(1191 * s)); i++) {
            float u = (i + .5f) / s - 800, x = std::abs(u);
            Byte *pix = rgb + 3 * (j * w + i);
            float bar = p.stroke(v, 1.4f) * p.fill(x - 369 * stamp) * p.fill(138 - x);
            float tip = p.lozenge(x - 138, v, 3.7f);
            float edge = p.disc(x - 375, v, 1.5f);
            float sprig = 0;
            if (x < 133) {
                float stem = x - 27, d = v - 8 + .002f * stem * stem;
                sprig = p.stroke(d, 1.35f) * p.fill(0 - stem) * p.fill(stem - 83);
                for (int k = 0; k < 9; k++) {
                    float q = k * 9.9f;
                    float angle = k == 8 ? -.38f : (k % 2 == 0 ? -.77f : .55f) - q * .003f;
                    float dx = stem - q, dy = v - 8 + .002f * q * q;
                    float along = .5f * (dx * std::cos(angle) + dy * std::sin(angle));
                    float across = -dx * std::sin(angle) + dy * std::cos(angle);
                    float width = (along * (10 - along)) * .135f;
                    float leaf = p.fill(std::abs(across) - width);
                    sprig = std::max(sprig, leaf);
                }
            }
            float radius = std::sqrt(u * u + v * v);
            float outline = p.stroke(radius - 17, 1.f);
            float pin = p.lozenge(u, v, 10);
            float rays =
                std::max(p.stroke(u, 1.f) * p.fill(std::abs(v) - 26), p.stroke(v, 1.f) * p.fill(x - 20));
            mix(pix, ochre, stamp * std::max({bar, tip, edge, outline, sprig}));
            mix(pix, cinnabar, stamp * std::max(pin, rays));
        }
    }
}
} // namespace press

inline void draw(unsigned char *rgb, int w, int h, float t) {
    using namespace press;
    if ((t < 1 || t > 6) && (t < 17.4f || t > 22.4f) && t < 73)
        return;
    static thread_local Cast type(w);
    if (type.width != w)
        type = Cast(w);
    if (t < 73)
        caption(rgb, w, h, type, t > 10, t - (t > 10 ? 17.4f : 1.f));
    else
        seal(rgb, w, h, type, t - 73);
}
} // namespace titles
