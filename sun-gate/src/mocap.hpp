#pragma once
#include "api.hpp"

// Retargeted from CMU Graphics Lab 02_01 and 02_03. See MOTION.md.
// Actor-local metres. +X forward, Y up, +Z first foot, sole at Y=0.
// One full turn is two steps, beginning at the first foot's touchdown.
namespace mocap {
inline float phase(float metres, float stride) {
    return TAU * metres / stride;
}
inline float wrap(float u) {
    return u - std::floor(u);
}
struct Leg {
    V hip, knee, ankle;
    float pitch; // Positive around +Z lifts toes. Ankle Y at rest is .128 m.
};
struct Gait {
    V hips;
    float lean, yaw, roll, swing;
    Leg feet[2];
    Leg leg(float side) const { return feet[side > 0]; }
};

// Periodic Catmull-Rom on retimed samples, preserving velocity at the loop.
template <int N> inline float curve(const float (&a)[N], float p) {
    float f = wrap(p) * N;
    int i = int(f);
    float u = f - i;
    float x = a[(i + N - 1) % N], y = a[i % N], z = a[(i + 1) % N], w = a[(i + 2) % N];
    return y + .5f * u * (z - x + u * (2 * x - 5 * y + 4 * z - w + u * (3 * (y - z) + w - x)));
}

// Adapted keys, in 1/16-cycle increments. Retain the early loaded dip, late
// heel lift and quicker wrist reversal of the performer. No raw BVH required.
inline Gait sample(float radians, bool run = false, float stride = 0.f) {
    if (stride <= 0)
        stride = run ? 2.09f : 1.34f;
    float u = wrap(radians / TAU);
    constexpr float walkY[] = {-.010f, -.015f, -.010f, .001f, .013f, .018f, .016f, .004f};
    constexpr float jogY[] = {.012f, -.029f, -.053f, -.050f, -.025f, .013f, .042f, .048f};
    constexpr float walkHand[] = {-.95f, -.90f, -.72f, -.38f, .04f,  .46f,  .80f,  .98f,
                                  .95f,  .90f,  .72f,  .38f,  -.04f, -.46f, -.80f, -.98f};
    constexpr float jogHand[] = {-.50f, .06f,  .64f,  .96f,  1.f,  .84f,  .71f,  .56f,
                                 .50f,  -.06f, -.64f, -.96f, -1.f, -.84f, -.71f, -.56f};
    constexpr float walkingLift[] = {0, 0,     0,     0,     0,     0,     0,     0,
                                     0, .044f, .119f, .154f, .146f, .082f, .027f, .019f};
    constexpr float joggingLift[] = {0,     0,     0,     0,     0,     .056f, .115f, .174f,
                                     .227f, .252f, .285f, .296f, .249f, .152f, .069f, .017f};
    constexpr float walkingPitch[] = {0, 0,     0,     0,     0,     0,     0,    0,
                                      0, -.25f, -.58f, -.67f, -.52f, -.24f, .08f, .17f};
    constexpr float joggingPitch[] = {0,     0,     0,     0,     0,     -.27f, -.51f, -.74f,
                                      -.94f, -.99f, -.84f, -.66f, -.45f, -.24f, .02f,  .10f};
    float w = TAU * u;
    Gait g{};
    g.hips = V(.009f * sin(2 * w - .25f), run ? .913f + curve(jogY, 2 * u) : .942f + curve(walkY, 2 * u),
               (run ? .014f : .027f) * sin(w + .24f));
    g.swing = glm::clamp(run ? curve(jogHand, u) : curve(walkHand, u), -1.f, 1.f);
    g.yaw = (run ? .105f : .065f) * g.swing;
    g.roll = -(run ? .047f : .034f) * sin(w + .64f);
    g.lean = run ? .157f + .036f * sin(2 * w - .13f) : .049f + .012f * sin(2 * w + .68f);
    for (int i = 0; i < 2; i++) {
        float s = i ? 1.f : -1.f, p = wrap(u + (i ? 0.f : .5f));
        float contact = run ? .25f : .50f;
        // Make a stationary contact point in world space by subtracting
        // exactly the actor's travel. During swing the sole catches up.
        float v = glm::clamp((p - contact) / (1 - contact), 0.f, 1.f);
        float step = v * v * (3.f - 2.f * v);
        float x = stride * ((run ? .085f : .232f) - p + step);
        float lift = p <= contact ? 0.f : max(0.f, run ? curve(joggingLift, p) : curve(walkingLift, p));
        float pitch = p <= contact ? 0.f : (run ? curve(joggingPitch, p) : curve(walkingPitch, p));
        float a = sin(pitch), b = cos(pitch);
        float ground = .060f * b - .054f * a + sqrt(.0196f * a * a + .004624f * b * b);
        float y = max(.128f + lift, ground);
        V ankle(x, y, s * (.108f + .017f * sin(PI * v)));
        V hip = g.hips + V(s * .016f * cos(w), -.004f, s * .094f);
        V line = ankle - hip;
        float d = glm::length(line);
        V dir = line / d, bend = glm::normalize(glm::cross(V(0, 0, 1), dir));
        constexpr float thigh = .456f, calf = .452f;
        float h = (thigh * thigh - calf * calf + d * d) / (2 * d);
        V knee = hip + h * dir + sqrt(max(0.f, thigh * thigh - h * h)) * bend;
        g.feet[i] = {hip, knee, ankle, pitch};
    }
    return g;
}
} // namespace mocap
