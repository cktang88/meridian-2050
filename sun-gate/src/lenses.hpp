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
    if (t >= 73)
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
    bool wide = t < 7 || (t >= 12 && t < 23) || (t >= 36 && t < 44) || (t >= 59 && t < 63) || t > 70.4;
    float focus = t < 12     ? 4.32
                  : t < 27   ? 2.4
                  : t < 32   ? 5.f
                  : t < 36   ? 4
                  : t < 44   ? 20
                  : t < 47   ? 6.4
                  : t < 50   ? 4.4
                  : t < 54   ? 5.25
                  : t < 59   ? 4.68
                  : t < 63   ? 20
                  : t < 67   ? 8
                  : t < 70.4 ? 3.7
                             : 0;
    float ca = wide ? .00135f : .00093f;
    for (int k = 0; k < W * H; k++) {
        int x = k % W, y = k / W;
        float ax = x - W * .5f, ay = y - H * .5f, rr = (ax * ax + ay * ay) * 3.2f / (W * W);
        float s = 1 - (wide ? .033f : .016f) * rr;
        float u = std::clamp(W * .5f + ax * s, 1.5f, W - 2.51f),
              v = std::clamp(H * .5f + ay * s, 1.5f, H - 2.51f);
        V c = texel(u, v);
        int n = int(v) * W + int(u);
        if (!wide && depth[n] != 0 && focus * depth[n] < .80) {
            float blur = sat((.80f - focus * depth[n]) * 2.7f);
            float rad = blur * (W / 780.f);
            V f = c;
            for (auto offset : {glm::vec2(-.91, -.36), glm::vec2(.21, .86), glm::vec2(-.45, .65),
                                glm::vec2(.93, -.19), glm::vec2(.22, -.84)}) {
                f += texel(std::clamp(u + rad * offset.x, 0.f, W - 1.01f),
                           std::clamp(v + rad * offset.y, 0.f, H - 1.01f));
            }
            c = glm::mix(c, f / 6.f, blur * .88f);
        }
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
        c += halo * V(.16, .122, .078);
        c = (c - V(107)) * 1.025f + V(109, 107, 105);
        c *= 1 - .163f * rr * rr;
        if (t < -4.2f)
            c = glm::mix(V(23, 20, 19), c, ramp((t + 5) / .80f));
        for (int j = 0; j < 3; j++)
            dst[3 * k + j] = std::clamp(c[j], 0.f, 255.f);
    }
    output.swap(dst);
}
