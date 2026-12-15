#pragma once
#include <glm/glm.hpp>
#include <glm/gtc/matrix_transform.hpp>
#include <bits/stdc++.h>
using V = glm::vec3;
using M = glm::mat4;
using std::abs;
using std::cos;
using std::max;
using std::min;
using std::sin;
using std::sqrt;
constexpr float PI = 3.14159265f, TAU = 2 * PI;
float t; // film time in seconds
// inks: parchment white, limestone, shadowed stone, red, deeper red, brass, dark bronze, iron, black, dark
// wood, flesh, fabric, dark blue-green, unlit bright
enum { WHITE, STONE, GREY, RED, WINE, GOLD, BRONZE, STEEL, INK, WOOD, SKIN, LINEN, NAVY, GLOW };
M model(1.f);
struct Scope { // relative transform, auto-restores on block exit. Angles radians. Use e.g. {Scope
               // s({1,2,3},.7f,1.5f); box(...);}
    M saved;
    Scope(V p = V(0), float yaw = 0, float scale = 1) : saved(model) {
        model = glm::translate(model, p);
        if (yaw)
            model = glm::rotate(model, yaw, V(0, 1, 0));
        if (scale != 1)
            model = glm::scale(model, V(scale));
    }
    ~Scope() { model = saved; }
};
void rotate(float radians, V axis) {
    model = glm::rotate(model, radians, axis);
}
void scaleBy(V scale) {
    model = glm::scale(model, scale);
}
void tri(V a, V b, V c, int ink); // double sided, any winding
void quad(V a, V b, V c, V d, int ink);
void box(V center, V fullSize, int ink);
void rod(V a, V b, float radius, int ink, int sides = 6);
void cone(V a, V b, float radiusA, float radiusB, int ink, int sides = 8); // capped
void ball(V center, V radii, int ink, int sides = 8);                      // ellipsoid
float rnd(int seed);                                                       // 0..1 deterministic
void smoothTri(V a, V b, V c, int ink, V na, V nb, V nc);
