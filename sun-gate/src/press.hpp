#pragma once
#include "api.hpp"
// A two-pass scan converter with a shadow map and depth-aware intaglio finish.
namespace press {
struct Face {
    V a, b, c;
    int ink;
};
std::vector<Face> faces;
struct Mist {
    V p;
    float size, density;
    V color;
};
std::vector<Mist> clouds;
int W, H, S;
V eye, aim, right, up, dir, sun, lightX, lightY;
float focal, shadowScale, fogStart, fogSpan;
V solar; // screen cx and cy, radius, in frame widths
float flash, wind;
std::vector<float> depth, shadow;
std::vector<int> surface;
std::vector<V> shade, layer;
std::vector<unsigned char> output;
std::vector<std::array<float, 4>> paper;
inline V at(V p) {
    return V(model * glm::vec4(p, 1));
}
} // namespace press
void tri(V a, V b, V c, int i) {
    using namespace press;
    faces.push_back({at(a), at(b), at(c), i});
}
void quad(V a, V b, V c, V d, int i) {
    tri(a, b, c, i);
    tri(a, c, d, i);
}
void box(V p, V size, int ink) {
    V v[8];
    for (int k = 0; k < 8; k++)
        v[k] = p + size * V(k & 1 ? .5 : -.5, k & 2 ? .5 : -.5, k & 4 ? .5 : -.5);
    for (int k : {0, 7})
        for (int j : {1, 2, 4}) {
            int h = j == 4 ? 1 : j * 2;
            quad(v[k], v[k ^ j], v[k ^ j ^ h], v[k ^ h], ink);
        }
}
void cone(V a, V b, float r, float s, int ink, int n) {
    V u = b - a;
    if (glm::dot(u, u) < 1e-14)
        return;
    u = normalize(u);
    V v = normalize(cross(u, abs(u.y) < .91f ? V(0, 1, 0) : V(1, 0, 0))), w = cross(u, v), q = v;
    for (int i = 1; i <= n; i++) {
        V p = v * cos(TAU * i / n) + w * sin(TAU * i / n);
        quad(a + q * r, b + q * s, b + p * s, a + p * r, ink);
        if (i > 1 && i < n) {
            tri(a + v * r, a + p * r, a + q * r, ink);
            tri(b + v * s, b + p * s, b + q * s, ink);
        }
        q = p;
    }
}
void rod(V a, V b, float r, int ink, int n) {
    cone(a, b, r, r, ink, n);
}
void ball(V p, V r, int ink, int n) {
    int m = max(3, (n + 1) / 2);
    V last[128], q, b;
    for (int y = 0; y <= m; y++) {
        float a = PI * y / m;
        for (int i = 0; i <= n; i++) {
            float u = TAU * i / n;
            V pt = p + r * V(sin(a) * cos(u), cos(a), sin(a) * sin(u));
            if (y && i) {
                if (y > 1)
                    tri(q, b, last[i], ink);
                if (y < m)
                    tri(last[i], pt, q, ink);
            }
            if (y)
                b = last[i];
            q = last[i] = pt;
        }
    }
}
float rnd(int v) {
    unsigned x = v + 31295435u;
    x = (x ^ (x >> 16)) * 0x7feb352du;
    x = (x ^ (x >> 15)) * 0x846ca68bu;
    return (x ^ (x >> 16)) * 2.3283064e-10f;
}
float sat(float x) {
    return std::clamp(x, 0.f, 1.f);
}
float ramp(float x) {
    x = sat(x);
    return x * x * (3 - 2 * x);
}
float lerp(float a, float b, float x) {
    return a + (b - a) * x;
}
float noise(float x, float y) {
    int i = floor(x), j = floor(y), k = i + j * 76547;
    float a = ramp(x - i), b = ramp(y - j);
    return lerp(lerp(rnd(k), rnd(k + 1), a), lerp(rnd(k + 76547), rnd(k + 76548), a), b);
}
namespace press {
constexpr V pulp(232, 225, 194), carmine(192, 68, 44), carbon(40, 34, 30);
void setup(int w) {
    W = w;
    H = w / 2;
    S = std::clamp(W * 5 / 4, 1024, 2048);
    int n = W * H;
    faces.reserve(600000);
    depth.resize(n);
    surface.resize(n);
    shadow.resize(S * S);
    output.resize(n * 3);
    paper.resize(n);
    layer.resize(n);
    for (int i = 0; i < n; i++) {
        float x = float(i % W) * 1600 / W, y = float(i / W) * 1600 / W, g = rnd(i),
              h = noise(x * .264, y * .28);
        float f = 0;
        for (float r : {.009f, .026f, .058f, .13f})
            f += noise(x * r, y * r) - .5;
        float fleck = (h - .5f) * .7f + (g - .5f) * .75f;
        float aging = f * 6 + fleck * 10 - abs(noise(x * .018, y * .002) - .5f) * 6;
        if (fleck + f * .15f > .57)
            aging -= 34;
        paper[i] = {aging, fleck, f, (x + y * 1.9f + noise(x * .05, y * .05) * 3) / 6};
    }
    // Short drypoint scratches, paper scuffs and dust from the plate
    for (int j = 1; j < 5500; j++) {
        int p = int(rnd(j + 30000) * n);
        float a = rnd(j) * TAU, dx = cos(a), dy = sin(a);
        int len = rnd(j + 67000) < .07 ? int(10 + 100 * rnd(j + 4500)) : int(2 + 6 * rnd(j + 1287));
        float k = (rnd(j + 300) - .5) * 84;
        for (int i = 0; i < len; i++) {
            int u = p + int(dx * i) + W * int(dy * i);
            if (u >= 0 && u < n)
                paper[u][0] += k * rnd(u);
        }
    }
}
void camera(V pos, V target, float mm, float shadowWidth, float mist, float air, V disk = {.33, .22, .19}) {
    eye = pos;
    aim = target;
    dir = normalize(aim - eye);
    right = normalize(cross(dir, V(0, 1, 0)));
    up = cross(right, dir);
    focal = W * mm / 36;
    shadowScale = S / shadowWidth;
    fogStart = mist;
    fogSpan = air;
    solar = disk;
    sun = normalize(V(-.76, .84, .37));
    lightX = normalize(cross(V(0, 1, 0), sun));
    lightY = cross(sun, lightX);
}
V project(V p) {
    p -= eye;
    return {dot(p, right), -dot(p, up), dot(p, dir)};
}
V pixel(V p) {
    float d = 1.f / p.z;
    return {W * .5f + p.x * focal * d, H * .5f + p.y * focal * d, d};
}
V light(V p) {
    p -= aim;
    return {S * .5f + dot(p, lightX) * shadowScale, S * .5f + dot(p, lightY) * shadowScale,
            dot(p, sun) + 1024};
}
template <bool lamp> inline void scan(V a, V b, V c, int idx) {
    int w = lamp ? S : W, h = lamp ? S : H;
    float *z = lamp ? shadow.data() : depth.data();
    int x = min(w, (int)ceilf(max(0.f, min({a.x, b.x, c.x})))),
        y = min(h, (int)ceilf(max(0.f, min({a.y, b.y, c.y}))));
    int end = min(w - 1, (int)floorf(max({a.x, b.x, c.x}))),
        bottom = min(h - 1, (int)floorf(max({a.y, b.y, c.y})));
    if (end < x || bottom < y)
        return;
    V ab = b - a, ac = c - a;
    float det = ab.x * ac.y - ab.y * ac.x;
    if (abs(det) < 1e-8)
        return;
    float d = 1.f / det, ux = ac.y * d, uy = -ac.x * d, vx = -ab.y * d, vy = ab.x * d;
    for (int j = y; j <= bottom; j++) {
        float u0 = ux * (x - a.x) + uy * (j - a.y), v0 = vx * (x - a.x) + vy * (j - a.y);
        for (int l = 0; l <= end - x; l++) {
            float u = u0 + ux * l, v = v0 + vx * l;
            if (u >= -1e-6f && v >= -1e-6f && u + v <= 1.000001f) {
                float zz = a.z + u * ab.z + v * ac.z;
                int k = j * w + x + l;
                if (zz > z[k]) {
                    z[k] = zz;
                    if constexpr (!lamp)
                        surface[k] = idx;
                }
            }
        }
    }
}
void clipped(V a, V b, V c, int idx) {
    constexpr float near = .11;
    if (min({a.z, b.z, c.z}) >= near) {
        scan<false>(pixel(a), pixel(b), pixel(c), idx);
        return;
    }
    if (max({a.z, b.z, c.z}) < near)
        return;
    V ps[4], p = c;
    int n = 0;
    for (V q : {a, b, c}) {
        if ((q.z >= near) != (p.z >= near))
            ps[n++] = pixel(p + (q - p) * ((near - p.z) / (q.z - p.z)));
        if (q.z >= near)
            ps[n++] = pixel(q);
        p = q;
    }
    for (int i = 2; i < n; i++)
        scan<false>(ps[0], ps[i - 1], ps[i], idx);
}
struct Ink {
    V dark, lit;
    float gloss;
};
const Ink inks[] = {{{100, 90, 73}, {255, 246, 211}, .08}, {{75, 70, 61}, {238, 219, 175}, .06},
                    {{46, 49, 44}, {162, 156, 128}, .05},  {{103, 19, 21}, {222, 59, 33}, .12},
                    {{48, 18, 22}, {161, 29, 26}, .06},    {{59, 37, 20}, {245, 177, 77}, 1},
                    {{39, 28, 24}, {177, 113, 54}, .87},   {{35, 38, 35}, {209, 204, 174}, .91},
                    {{19, 17, 18}, {64, 60, 49}, .1},      {{36, 26, 23}, {130, 84, 48}, .08},
                    {{78, 43, 32}, {224, 155, 103}, .11},  {{76, 67, 51}, {248, 219, 158}, .05},
                    {{25, 30, 31}, {75, 97, 93}, .08},     {{250, 200, 105}, {255, 255, 231}, .4}};
} // namespace press
#ifdef INDIRECT
#include "bounce.hpp"
#endif
namespace press {
void render() {
    std::fill(depth.begin(), depth.end(), 0);
    std::fill(shadow.begin(), shadow.end(), 0);
    shade.resize(faces.size());
    for (int i = 0; i < (int)faces.size(); i++) {
        auto &[a, b, c, ink] = faces[i];
        scan<true>(light(a), light(b), light(c), i);
        clipped(project(a), project(b), project(c), i);
        V n = cross(b - a, c - a);
        n *= glm::inversesqrt(max(dot(n, n), 1e-20f));
        V e = normalize(eye - (a + b + c) / 3.f);
        if (dot(n, e) < 0)
            n = -n;
        float df = dot(n, sun), sp = max(dot(n, normalize(e + sun)), 0.f);
        sp *= sp;
        sp *= sp;
        sp *= sp;
        float rim = 1 - abs(dot(n, e));
        rim = rim * rim * rim;
        Ink mat = inks[ink];
        float shine = mat.gloss * (sp * sp + rim * .45 + max(0.f, sin(n.y * 20) * .15f));
        float s = sat(.13f + .81f * max(0.f, df) + .16f * n.y + .055f + .042f * sin(71 * n.y + 11 * n.x));
        shade[i] = glm::mix(mat.dark, mat.lit, s) + V(125, 143, 153) * shine;
    }
#ifdef INDIRECT
    gather();
#endif
    for (int k = 0; k < W * H; k++) {
        int x = k % W, y = k / W;
        auto [pat, gr, f, r] = paper[k];
        V color = pulp;
        if (!depth[k]) {
            float a = x / float(W) - solar.x, b = y / float(W) - solar.y, R = solar.z;
            float u = a + .31f * R;
            float d = a * a + b * b - R * R;
            if (R > 0 && d < .00012 * gr &&
                (u >= 0 || (u > -.041f && fmod(-u * W, W * .0034f) < W * .0017f))) {
                color = carmine + V(11 * f + 12 * gr + 8 * b);
                if (gr + f * .18f > .57)
                    color = glm::mix(color, pulp, .72f);
                if (abs(b - .032) < .00051 || (abs(a - .1) < .00045 && b > 0) || abs(d + .003) < .0001)
                    color += V(37);
            }
            if (R > 0 &&
                ((abs(a + .422f) < .0005f && abs(b) < .26f) || (abs(b + .11f) < .00038f && abs(a) < .38f)))
                color -= V(26, 39, 44);
            color -= V((.5f - y / float(W)) * 10);
        } else {
            float dist = 1 / depth[k];
            int idx = surface[k], ink = faces[idx].ink;
            V p = eye + (dir + right * ((x - W * .5f) / focal) - up * ((y - H * .5f) / focal)) * dist;
            V uv = light(p);
            int xx = int(uv.x), yy = int(uv.y);
            float sh = 0;
            if (xx >= 0 && yy >= 0 && xx < S - 1 && yy < S - 1 && ink != GLOW) {
                int id = yy * S + xx;
                float q = uv.z + 1.7f / shadowScale;
                sh = .25f * ((shadow[id] > q) + (shadow[id + 1] > q) + (shadow[id + S] > q) +
                             (shadow[id + S + 1] > q));
            }
            color = glm::mix(shade[idx], inks[ink].dark * .76f, sh * .87f);
#ifdef INDIRECT
            V bounce = indirect(x, y, depth[k], idx);
            color *= V(.68) + bounce * .48f;
            color += bounce * inks[ink].lit * (.056f + sh * .15f);
#endif
            if (ink == GOLD || ink == BRONZE || ink == STEEL) {
                float pit = gr * .55f + .26f * f;
                color *= 1 + pit * .42f;
                if (pit > .34f)
                    color = glm::mix(color, V(44, 62, 49), .51f);
                if (pit < -.37f)
                    color += V(74, 67, 46);
            }
            float lum = color.g / 230.f;
            // Engraved halftone and broken contours
            float s = gr * .16f + f * .087f;
            if (r - floorf(r) < .24f && lum + s < .68f)
                color *= .77f;
            float edge = 0;
            if (x && y && x < W - 1 && y < H - 1) {
                for (int l : {1, W}) {
                    edge = max(edge, (2 * depth[k] - depth[k - l] - depth[k + l]) * dist);
                }
            }
            if (edge > .009f + .008f * gr)
                color = glm::mix(color, carbon, .72f);
            if (gr + f * .16f > .55f)
                color = glm::mix(color, pulp, .65f);
            color += V(s * min(130.f, 35 + color.g * .5f));
            float ext = max(0.f, (dist - fogStart) / fogSpan);
            float haze = sat((ext / (ext + .85f)) * (.98f + f * .052f));
            color = glm::mix(color, pulp, haze);
        }
        layer[k] = color;
    }
    for (auto &c : clouds) {
        V v = project(c.p);
        if (v.z < .12)
            continue;
        V P = pixel(v);
        float r = c.size * focal * P.z;
        for (int y = max(0, int(P.y - r)); y < min(H, int(P.y + r + 1)); y++)
            for (int x = max(0, int(P.x - r)); x < min(W, int(P.x + r + 1)); x++) {
                int k = y * W + x;
                if (depth[k] > P.z)
                    continue;
                float a = (x - P.x) / r, b = (y - P.y) / r, q = 1 - a * a - b * b;
                if (q > 0)
                    layer[k] =
                        glm::mix(layer[k], c.color,
                                 sat(c.density * q * q * (1 + paper[k][2] * .44f + paper[k][1] * .24f)));
            }
    }
    for (int k = 0; k < W * H; k++) {
        auto [pat, g, f, r] = paper[k];
        int x = k % W, y = k / W;
        int j = k;
        if (abs(g) > .39 && x > 1 && x < W - 2)
            j += g > 0 ? 1 : -1;
        V col = layer[j];
        float a = x / float(W) - .5f, b = y / float(H) - .5f;
        col += V(pat - 16 * (a * a + b * b) + 2.8f * (rnd(k + int(t * 12) * 113) - .5f)) +
               V(112, 76, 48) * flash;
        for (int i = 0; i < 3; i++)
            output[k * 3 + i] = std::clamp(col[i], 0.f, 255.f);
    }
}
} // namespace press
