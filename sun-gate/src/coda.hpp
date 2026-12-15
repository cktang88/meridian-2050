#pragma once
#include "harbour.hpp"
namespace port {
void alarm(float u) {
    V child(-4.94, 0, -2.27);
    camera(child + V(-1.66 + u * .84, 1.13, 2.05 - .35 * u), child + V(-.215, 1.072, 0), 58, 5.5, 2.83, 2.4,
           {.21, .13, .21});
    floor();
    civ::market();
    civ::lod = 1;
    civ::stoa();
    extras::child(child, .92f - .82f * ramp(1.72f * u), .61f * (1 - ramp(1.4f * u)), true);
}
void gift(float u) {
    float a = ramp((u - .104f) * 1.75f), b = ramp((u - .233f) * 1.79f);
    V p(-5.31, 0, 0);
    camera(p + V(-.63 + 1.24 * u, 1.184 + .08 * u, 3.75 - .57 * u), p + V(-.018 + .118 * u, 1.241, 0),
           55 + 3 * u, 6, 4, 3.95, {.625, .225, .188});
    floor();
    extras::child(p + .472f * X, 0, a, true);
    {
        Scope s(p - .527f * X, PI);
        guardian(2, 1, 6, 0, b);
    }
}
} // namespace port
