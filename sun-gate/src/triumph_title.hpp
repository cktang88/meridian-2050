#pragma once
#include "titles.hpp" // Reuse the path rasterizer and grain functions.

namespace triumph_titles {
namespace engraving {
using namespace titles::press;
#include "../type/triumph.inc"

constexpr Tint ink{41, 34, 30}, terra{171, 47, 26}, ochre{151, 98, 54}, chalk{252, 240, 201};

// Bake an intaglio print on a second plate. Only the reveal and last moving
// specular reflection change from frame to frame. The paper grain stays put.
struct Plates {
    int w, h;
    float s;
    Line small, name;
    std::vector<Byte> paper, relief;

    Plates(int width, int height)
        : w(width), h(height), s(w / 1600.f), small(article, s), name(title, s), paper(3 * w * h),
          relief(3 * w * h) {
        Pen pen{s};
        for (int j = 0; j < h; ++j)
            for (int i = 0; i < w; ++i) {
                float x = (i + .5f) / s, y = (j + .5f) / s, a = x - 800, u = std::abs(a),
                      v = std::abs(y - 400);
                float grain = fibre(i, j), wash = cloud(x / 92, y / 108) + .38f * cloud(x / 17, y / 23);
                float light = 8 * wash + 17 * (grain - .5f) - 15 * (u * u / 720000 + v * v / 230000);
                Byte *base = paper.data() + 3 * (w * j + i), *px = relief.data() + 3 * (w * j + i);
                base[0] = Byte(236 + light);
                base[1] = Byte(224 + light);
                base[2] = Byte(192 + light);
                if (grain < .003f)
                    mix(base, ochre, .26f);
                // Register pins and drafting marks at the corners of the block.
                float cross = std::max(pen.stroke(u - 735, 1.4f) * pen.fill(std::abs(v - 343) - 20),
                                       pen.stroke(v - 343, 1.4f) * pen.fill(std::abs(u - 735) - 20));
                float rule = pen.stroke(v - 343, .99f) * pen.fill(u - 735) * pen.fill(457 - u);
                float end = pen.lozenge(u - 454, v - 343, 3.2f);
                mix(base, terra, std::max({.68f * cross, .46f * rule, .88f * end}));
                for (int c = 0; c < 3; ++c)
                    px[c] = base[c];

                // The sixteen rays of Asteria’s sun.
                float b = y - 192, r = std::sqrt(u * u + b * b);
                if (r < 130) {
                    float dot = pen.disc(std::remainder(a, 4.5f), std::remainder(b, 4.5f), 1.16f);
                    float hatch = pen.stroke(std::remainder(u, 5.5f), 2.7f);
                    float stamp = .84f + .16f * grain - .17f * dot - .78f * hatch * ease((-a - 35) / 65);
                    mix(px, terra, stamp * pen.fill(r - 103));
                    mix(px, ochre, .78f * std::max(pen.stroke(r - 110, 1.5f), pen.stroke(r - 114, 1.05f)));
                    float t = std::atan2(u, -b) * 96 / turn;
                    float ray = pen.stroke((t - std::round(t)) * r * turn / 96, 1.6f);
                    mix(px, terra, ray * pen.fill(117 - r) * pen.fill(r - 126 + 6 * (int(t + .5f) % 2)));
                }
                if (r < 103) {
                    float sector = std::atan2(a, -b) * 16 / turn;
                    int ray = int(std::round(sector));
                    float delta = (sector - ray) * turn / 16;
                    float reach = ray % 2 ? 63.f : 88.f;
                    float along = r * std::cos(delta), across = r * std::sin(delta);
                    float half = 5.7f * (reach - along) / (reach - 30.f);
                    float point = pen.fill(std::abs(across) - half) * pen.fill(27 - along);
                    float pip = pen.disc(across, along - 95, 2.6f);
                    float contour = pen.stroke(r - 30, 2.8f);
                    float shadow = pen.stroke(std::remainder(a + b, 4.5f), 2.5f) * ease((b + a) / 21);
                    float centre = pen.fill(r - 25) * (.98f - .52f * shadow);
                    float border = pen.stroke(r - 95, .92f);
                    mix(px, chalk,
                        std::max({point * (.96f - .26f * pen.fill(across)), centre, .97f * contour, pip,
                                  .64f * border}));
                }
            }
        Line(branches, s).set(relief.data(), w, h, ochre, .96f, 0, 0, true);
    }

    void print(Byte *rgb, float age) const {
        Pen pen{s};
        std::copy(paper.begin(), paper.end(), rgb);
        float shine = ease((age - .66f) / 3.32f);
        float open = ease((age - .17f) / 1.18f);
        float presence = ease((age - .53f) / .85f);
        for (int j = 0; j < h; ++j) {
            float y = (j + .5f) / s;
            if (y < 42 || y > 678 || (y > 386 && y < 618))
                continue;
            for (int i = int(185 * s); i < std::min(w, int(1415 * s)); ++i) {
                float x = (i + .5f) / s - 800, u = std::abs(x);
                Byte *px = rgb + 3 * (w * j + i);
                if (y < 330) {
                    if (u > 212)
                        continue;
                    float reveal = ease((age - .0019f * (325 - y) - .0037f * std::max(0.f, u - 122)) / .42f);
                    const Byte *dst = relief.data() + 3 * (w * j + i);
                    float gleam = unit(1 - std::abs(x + 264 - 528 * shine) / 83);
                    float shimmer = gleam * unit((196 - dst[1]) / 107.f);
                    for (int c = 0; c < 3; c++)
                        px[c] = Byte(px[c] + (dst[c] - px[c] + shimmer * (21 - 4 * c)) * reveal + .5f);
                } else if (y < 386) {
                    float rule = pen.stroke(y - 365, 1.4f) * pen.fill(u - 545 * open) * pen.fill(119 - u);
                    float diamond = pen.lozenge(u - 118, y - 365, 4.3f) * presence;
                    mix(px, terra, std::max(.69f * rule, diamond));
                } else {
                    // The small diamonds arrive in pairs.
                    float d = std::abs(u - (std::floor(u / 28) + .5f) * 28);
                    float sun = pen.lozenge(d, y - 643, 6) * pen.fill(u - 84);
                    float thread = pen.stroke(y - 643, 1.45f) * pen.fill(u - 321 * open) * pen.fill(101 - u);
                    float knot = pen.disc(u - 327, y - 643, 2.8f);
                    mix(px, terra,
                        std::max({sun * ease((age - 1 - u * .005f) / .47f), thread, knot * presence}));
                }
            }
        }
        small.set(rgb, w, h, terra, ease((age - .25f) / .62f), 0, 0, true);
        int drift = std::max(1, int(std::round(1.55f * s)));
        name.set(rgb, w, h, terra, .43f * presence, -drift, drift, true);
        name.set(rgb, w, h, ink, presence, 0, 0, true, shine);
    }
};
} // namespace engraving

inline void draw(unsigned char *rgb, int w, int h, float u) {
    static thread_local engraving::Plates plates(w, h);
    if (plates.w != w || plates.h != h)
        plates = engraving::Plates(w, h);
    plates.print(rgb, u);
}
} // namespace triumph_titles
