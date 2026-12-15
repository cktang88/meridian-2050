#pragma once
#include "press.hpp"

// Projected swell mesh and a separate reflected view of the scene. Reflection
// ink is only applied to visible water, so boats and piers occlude it normally.
namespace ocean {
struct Field {
    bool enabled = false, fleet = false;
    int first = 0, end = 0;
    V center;
};
Field sea;

inline float height(V p) {
    float x = p.x, z = p.z;
    float longWave = sin(.34f * x + .14f * z - 1.71f * t);
    float crossWave = sin(.31f * x - .68f * z - 2.61f * t);
    float chop = sin(.41f * x + 1.61f * z - 3.45f * t + .94f * longWave);
    float ripple = sin(2.54f * x - .57f * z - 4.21f * t + .82f * crossWave);
    float swell = .25f * longWave + .138f * crossWave + .104f * chop + .045f * ripple;
    return sea.center.y + (sea.fleet ? 1.f : .47f) * (swell + .61f * swell * swell);
}

void patch(V a, V b, V c, V d) {
    if (sea.fleet || max({a.x, b.x, c.x, d.x}) <= sea.center.x) {
        quad(a, b, c, d, NAVY);
        return;
    }
    float cliff = sea.center.x;
    if (min({a.x, b.x, c.x, d.x}) >= cliff)
        return;
    V clipped[6], p = d;
    int n = 0;
    for (V q : {a, b, c, d}) {
        if ((p.x < cliff) != (q.x < cliff))
            clipped[n++] = p + (q - p) * ((cliff - p.x) / (q.x - p.x));
        if (q.x < cliff)
            clipped[n++] = q;
        p = q;
    }
    for (int i = 2; i < n; ++i)
        tri(clipped[0], clipped[i - 1], clipped[i], NAVY);
}

void wake() {
    // A curling seam at the waterline with a wake streaming aft.
    for (int s : {-1, 1}) {
        for (int j = 0; j < 7; j++) {
            V a, b;
            for (int i = 0; i <= 112; i++) {
                float u = i / 112.f, x = 22.5f - u * 64;
                float v = sat((x + 22.f) / 44.f), v2 = v * v;
                float wid =
                    6.44f * sqrt(max(0.f, 1 - .55f * (1 - v) * (1 - v) * (1 - v) * (1 - v) - v2 * v2 * v));
                wid += max(0.f, -x - 19) * .43f;
                float grit = noise(x * .76f + t * 1.6f, j * 4.14f + s);
                float bow = ramp((x - 10) / 11);
                float spread = j * (.12f + .53f * u) + grit * .51f;
                V p = sea.center + V(x, 0, s * (wid + spread));
                p.y = height(p) + (.22f + .39f * bow) * grit * (1 - u) + .048f;
                float foam = ramp((grit - .14f - j * .026f - u * .31f) * 9.f);
                V q = p + foam * V(.1f, .06f * grit, s * (.28f * grit + .056f));
                if (i)
                    quad(a, b, q, p, grit > .7f ? GLOW : WHITE);
                a = p;
                b = q;
            }
        }
        for (int i = 0; i < 142; i++) {
            float age = std::fmod(t * (.83f + rnd(i + 15) * .83f) + rnd(i) * 9.f, 1.f);
            float x = 21.77f - rnd(i + 67) * 3.1f - 3.71f * age;
            float span = 1.8f + 2.92f * rnd(i + 29) + 3.2f * age;
            V p = sea.center + V(x, .11f + 4 * age * (1 - age) * (.18f + .81f * rnd(i + 872)), span * s);
            float r = (.11f + .26f * rnd(i + 381)) * (1 - age);
            tri(p, p + V(-r, r * .3f, s * r * .69f), p + V(r * .24f, .48f * r, .12f * r), GLOW);
        }
    }
}

void water(bool fleet, V center) {
    using namespace press;
    sea = {true, fleet, int(faces.size()), 0, center};
    float h = eye.y - center.y;
#ifdef TRIUMPH
    // Bound the rolled camera in an upright frustum. A steeply tilted lens
    // can see behind the projected eye, so the first row may have negative d.
    V forward = normalize(V(dir.x, 0, dir.z));
    V across = cross(forward, V(0, 1, 0)), vertical = cross(across, dir);
    float tx = .505f * W / focal, ty = .505f * H / focal;
    float halfX = abs(dot(right, across)) * tx + abs(dot(up, across)) * ty;
    float halfY = abs(dot(right, vertical)) * tx + abs(dot(up, vertical)) * ty;
    float flat = dot(forward, dir);
    float low = flat * halfY - dir.y;
    if (low < .001f) {
        sea.enabled = false;
        return;
    }
    float slope = (flat + dir.y * halfY) / low;
    float start = min(180.f, slope * (slope > 0 ? max(.0f, h - .82f) : h + .82f)) - .15f;
    float far = h > 100.f ? 1900.f : 830.f;
    float high = -dir.y - flat * halfY;
    if (high > .001f)
        far = min(far, (flat - dir.y * halfY) * (h + .82f) / high + .3f);
    float span = max({1.4f, .28f * h, .39f * start});
    float ratio = std::log(1.f + (far - start) / span);
#else
    float low = .5f * H / focal * up.y - dir.y;
    if (low < .001f) {
        sea.enabled = false;
        return;
    }
    V forward = normalize(V(dir.x, 0, dir.z));
    float start = std::clamp(.67f * (h - .65f) / low, 1.1f, 180.f);
    float ratio = std::log((h > 100.f ? 1900.f : 830.f) / start);
#endif
    // Spend most triangles near the lens. The last strip extends beyond
    // the haze falloff and obscures the bottom of the printed sun.
    constexpr int n = 152, m = 134;
    V row[n + 1], prev, old;
    for (int j = 0; j <= m; j++) {
#ifdef TRIUMPH
        float d = start + span * (std::exp(ratio * j / m) - 1.f);
        float extent = max(2.f, (flat * d - h * dir.y + 1.f) * halfX);
#else
        float d = start * std::exp(ratio * j / m);
        float extent = max(2.f, (dot(forward, dir) * d - h * dir.y + 2.f) * W * .51f / focal);
#endif
        for (int i = 0; i <= n; i++) {
#ifdef TRIUMPH
            V p = eye + forward * d + across * ((2.f * i / n - 1) * extent);
#else
            V p = eye + forward * d + right * ((2.f * i / n - 1) * extent);
#endif
            p.y = height(p);
            if (i && j)
                patch(old, row[i], p, prev);
            if (j)
                old = row[i];
            prev = row[i] = p;
        }
    }
    sea.end = int(faces.size());
    if (fleet)
        wake();
}

struct Mirror {
    int w, h;
    std::vector<float> depth;
    std::vector<int> index;

    void trace() {
        using namespace press;
        w = W / 2;
        h = H / 2;
        depth.assign(w * h, 0);
        index.assign(w * h, -1);
        auto reflect = [](V p) {
            p.y = 2 * sea.center.y - p.y;
            return project(p);
        };
        for (int i = 0; i < int(faces.size()); ++i) {
            if (i >= sea.first && i < sea.end)
                continue;
            auto &[p, q, r, ink] = faces[i];
            if (max({p.y, q.y, r.y}) < sea.center.y)
                continue;
            V a = reflect(p), b = reflect(q), c = reflect(r);
            if (min({a.z, b.z, c.z}) <= .11f)
                continue;
            a = pixel(a);
            b = pixel(b);
            c = pixel(c);
            float top = min({a.y, b.y, c.y});
            if (top >= H)
                continue;
            int x = max(0, int(.5f * min({a.x, b.x, c.x}))), y = max(0, int(.5f * top));
            int X = min(w - 1, int(.5f * max({a.x, b.x, c.x})));
            int Y = min(h - 1, int(.5f * max({a.y, b.y, c.y})));
            if (X < x || Y < y)
                continue;
            V ab = b - a, ac = c - a;
            float det = ab.x * ac.y - ab.y * ac.x;
            if (abs(det) < .0001f)
                continue;
            float inv = 1.f / det;
            for (int j = y; j <= Y; j++)
                for (int l = x; l <= X; l++) {
                    float dx = 2 * l + .5f - a.x, dy = 2 * j + .5f - a.y;
                    float u = (dx * ac.y - dy * ac.x) * inv, v = (dy * ab.x - dx * ab.y) * inv;
                    if (u < 0 || v < 0 || u + v > 1)
                        continue;
                    float z = a.z + ab.z * u + ac.z * v;
                    int k = j * w + l;
                    if (z > depth[k]) {
                        depth[k] = z;
                        index[k] = i;
                    }
                }
        }
    }
};
Mirror mirror;

void finish() {
    if (!sea.enabled || sea.end <= sea.first)
        return;
    sea.enabled = false;
    using namespace press;
    mirror.trace();
    float scale = W / 1600.f;
    float sx = solar.z > 0 ? solar.x : .25f;
    for (int y = 0; y < H; y++)
        for (int x = 0; x < W; x++) {
            int k = y * W + x;
            if (!depth[k] || surface[k] < sea.first || surface[k] >= sea.end)
                continue;
            float dist = 1 / depth[k];
            V sight = dir + right * ((x - W * .5f) / focal) - up * ((y - H * .5f) / focal);
            V p = eye + sight * dist;
            float u = sea.fleet ? p.x + .18f * p.z : p.z - .26f * p.x;
            float v = sea.fleet ? p.z + .16f * p.x : p.x - .14f * p.z;
            float a = noise(u * .34f + t * .09f, v * 1.47f - t * .62f);
            float b = noise(u * .71f - t * .14f, v * 3.8f - 1.44f * t + .86f * a);
            float c = noise(u * 1.25f + t * .17f, v * 7.64f - 2.21f * t + 1.18f * b);
            float grit = paper[k][1];
            float h = .50f * a + .34f * b + .16f * c;
            float strength = 1.f / (1.f + dist * .004f);
            int i = std::clamp(int(.5f * x + scale * (a - .5f) * 19.f * strength), 0, mirror.w - 1);
            int j = std::clamp(int(.5f * y + scale * (b - .5f) * 27.f * strength), 0, mirror.h - 1);
            int hit = mirror.index[j * mirror.w + i];
            float ripples = .56f * b + .44f * c;
            float cross = (x / float(W) - sx) + .064f * (a - .5f);
            float width = .024f + .059f * sat((H - y) * -1.6f / H + .97f);
            float spot = width * width / (cross * cross + width * width);
            float fleck = ramp((h + .17f * grit - .628f) * 6.f);
            float streak = ramp((ripples + .05f * grit - .69f) * 7.f);
            float glitter = ramp((.49f * h + .51f * ripples + .24f * spot - .64f + .08f * grit) * 7.f);
            V col(output[k * 3], output[k * 3 + 1], output[k * 3 + 2]);
            col = col * .59f + V(47, 36, 24) * h + V(4, 3, 0);
            if (hit != -1) {
                V refl = shade[hit];
                col = glm::mix(col, refl * .45f + V(8, 6, 4), .63f);
                spot *= .56f;
                glitter *= .58f;
                fleck *= .41f;
                streak *= .52f;
            }
            col += V(178, 91, 26) * spot * (.31f + .7f * h);
            col += V(94, 79, 60) * fleck + V(94, 83, 64) * streak;
            col = glm::mix(col, V(255, 229, 162), glitter);
            col += V(65, 56, 45) * glitter * streak;
            float fog = max(0.f, (dist - fogStart) / fogSpan);
            col = glm::mix(col, pulp, .96f * fog / (fog + 1.22f));
            col += V(paper[k][0] * .88f + grit * 12);
            for (int j = 0; j < 3; j++)
                output[3 * k + j] = std::clamp(col[j], 0.f, 255.f);
        }
}
} // namespace ocean
