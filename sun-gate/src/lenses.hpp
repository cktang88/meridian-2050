#pragma once
// Cinemascope-inspired lens stack, applied before typography.
// Bilinear sampling, radial distortion, chromatic separation, falloff,
// quarter-resolution highlights and depth-selective focus.
inline V texel(float x, float y) {
    using namespace press;
    int i = int(x), j = int(y), k = 3 * (j * W + i);
    float u = x - i, v = y - j;
    auto sample = [](int p) {
        auto b = output.data() + p;
        return V(b[0], b[1], b[2]);
    };
    return glm::mix(glm::mix(sample(k), sample(k + 3), u),
                    glm::mix(sample(k + 3 * W), sample(k + 3 * W + 3), u), v);
}
void expose() {
    using namespace press;
    if (t >= 236 && t < 300)
        return;
    static std::vector<unsigned char> dst(output.size());
    int w = W / 8, h = H / 8;
    static std::vector<V> bright(w * h), tmp(w * h);
    for (int y = 0; y < h; y++)
        for (int x = 0; x < w; x++) {
            V l(0);
            for (int j = 0; j < 8; j += 2)
                for (int i = 0; i < 8; i += 2) {
                    int k = 3 * ((8 * y + j) * W + 8 * x + i);
                    V c(output[k], output[k + 1], output[k + 2]);
                    l += c * sat((c.x + .5f * c.y - 342) * .032f);
                }
            bright[y * w + x] = l / 16.f;
        }
    // Large aperture blur in a separate plate so chromatic shifts remain in focus.
    static std::vector<V> defocus(w * h), flare(w * h);
    if (aperture > .01f)
        for (int j = 0; j < h; j++)
            for (int i = 0; i < w; i++) {
                V q(0);
                for (int y = 0; y < 8; y += 2)
                    for (int x = 0; x < 8; x += 2) {
                        int b = 3 * ((j * 8 + y) * W + i * 8 + x);
                        q += V(output[b], output[b + 1], output[b + 2]);
                    }
                defocus[j * w + i] = q / 16.f;
            }
    for (int j = 0; j < h; ++j) {
        V l(0), r(0);
        for (int x = 0; x < w; x++) {
            int a = j * w + x, b = j * w + w - 1 - x;
            l = l * .935f + bright[a] * .065f;
            r = r * .935f + bright[b] * .065f;
            flare[a] = l;
            tmp[b] = r;
        }
    }
    for (int j = 0; j < w * h; j++)
        flare[j] += tmp[j];
    for (int r = 0; r < 2; r++)
        for (int a : {1, w}) {
            for (int j = 0; j < w * h; j++) {
                V s(0);
                float f = 0;
                for (int u = -5; u <= 5; u++) {
                    int i = j + u * a;
                    if (i < 0 || i >= w * h || a == 1 && i / w != j / w)
                        continue;
                    float t = 6 - abs(u);
                    s += bright[i] * t;
                    f += t;
                }
                tmp[j] = s / f;
            }
            bright.swap(tmp);
        }
    bool wide = focal < W;
    float plane = focus > 0 ? focus : length(eye - aim);
    float ca = (wide ? .0025f : .0016f) + .0029f * shutter;
    for (int k = 0; k < W * H; k++) {
        int x = k % W, y = k / W;
        float ax = x - W * .5f, ay = y - H * .5f, rr = (ax * ax + ay * ay) * 3.2f / (W * W);
        float s = 1 - (wide ? .045f : .022f) * rr;
        float u = std::clamp(W * .5f + ax * s, 1.5f, W - 2.51f),
              v = std::clamp(H * .5f + ay * s, 1.5f, H - 2.51f);
        V c = texel(u, v);
        int n = int(v) * W + int(u);
        if (rr > .06f) {
            float k = rr * ca;
            c.r = texel(u + ax * k, v + ay * k).r;
            c.b = texel(u - ax * k, v - ay * k).b;
        }
        float gx = std::clamp(x * .125f - .5f, 0.f, w - 1.01f),
              gy = std::clamp(y * .125f - .5f, 0.f, h - 1.01f);
        int b = int(gy) * w + int(gx);
        float f = gx - int(gx), g = gy - int(gy);
        V halo =
            glm::mix(glm::mix(bright[b], bright[b + 1], f), glm::mix(bright[b + w], bright[b + w + 1], f), g);
        if (aperture > .01f) {
            float coc = sat((abs(1 - plane * depth[n]) - .052f) * aperture * 1.82f);
            if (coc > .008f) {
                V q = glm::mix(glm::mix(defocus[b], defocus[b + 1], f),
                               glm::mix(defocus[b + w], defocus[b + w + 1], f), g);
                c = glm::mix(c, q, ramp(coc) * .988f);
            }
        }
        if (shutter > .015f) {
            V s = c;
            for (int j = 1; j <= 5; j++)
                s += texel(u - .008f * j * shutter * ax, v - .008f * j * shutter * ay);
            c = glm::mix(c, s / 6.f, sat(shutter));
        }
        V streak =
            glm::mix(glm::mix(flare[b], flare[b + 1], f), glm::mix(flare[b + w], flare[b + w + 1], f), g);
        c += (halo * V(.14, .105, .066) + streak * V(.022, .023, .028)) * glare;
        c = (c - V(91)) * 1.081f + V(91, 90, 90);
        c += V(-1, 2, 8) * sat(1 - c.g / 101.f);
        c *= 1 - (.29f + .06f * dusk) * rr * rr;
        if (etch > 0) {
            float line = paper[k][3] * 1.6f;
            float l = sat(.55f * c.g / 128.f + .45f * c.r / 154.f);
            float hatch = sin(1.7f * ax) * sin(1.7f * ay);
            float stipple = ramp((l - .25f + .17f * hatch + .16f * (line - floor(line))) * 1.5f);
            V stamp = glm::mix(V(31, 33, 45), V(241, 224, 188), stipple);
            if (c.r > c.g * 1.6f)
                stamp = V(185, 59, 38) * (.35f + stipple);
            if (!depth[n])
                stamp = V(35, 34, 45) + V(paper[k][0]);
            if (abs(ay - .39f * H) < .016f * H && abs(ax) < .35f * W && y % 3)
                stamp += V(121, 25, 5);
            c = glm::mix(c, stamp, sat(etch));
        }
        if (t < .8f)
            c = glm::mix(V(23, 20, 19), c, ramp(t / .8f));
        for (int j = 0; j < 3; j++)
            dst[3 * k + j] = std::clamp(c[j], 0.f, 255.f);
    }
    output.swap(dst);
}
