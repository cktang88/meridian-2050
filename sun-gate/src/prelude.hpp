#pragma once
namespace port {
void prelude(float u) {
    // An accelerating descent from the valley to the western port.
    float a = u * (1.21f - .21f * u);
    V e = glm::mix(V(-384, 361, 526), V(-172, 160, 190), a);
    V goal = glm::mix(V(260, 28, -88), V(113, 17, -42), a);
    camera(e, goal, 27, 1220 - 445 * a, 534 - 308 * a, 946 - 280 * a, {.23, .05, -1});
    sun = normalize(V(-.91f, .53f, .31f));
    lightX = normalize(cross(Y, sun));
    lightY = cross(sun, lightX);
    civ::capital();
    civ::city(2);
    civ::pedestal();
    citycrowd(2 + u * 3);
    {
        Scope s(V(-23, 7, -23), -.56f, 15.8);
        guardian(2, 0, 5, 0, 0);
    }
    ocean::water(false, {-45, -2, 0});
    for (int i = -18; i < 14; i++) {
        Scope q(V(-61 - 38 * rnd(i), -2, i * 37.f + 7), i * 4.3f);
        sea::merchant();
    }
    // A high haze lies across the northern roofs.
    for (int j = 0; j < 39; j++) {
        V p(-23 + 1250 * rnd(j), 85 + 49 * rnd(7 * j), -760 + 1306 * rnd(j + 43));
        clouds.push_back({p, 73 + 130 * rnd(j + 512), .047f + .089f * rnd(j + 775), V(252, 239, 202)});
    }
    flock(e + dir * 26.f + right * (-12 + u * 23) + up * (7 * u - 4), 8, u - .5, 4);
}
} // namespace port
