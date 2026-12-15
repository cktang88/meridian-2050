#pragma once
// The first unanswered appeal. The shutters anticipate the great gates.
namespace window_scene {
using namespace press;
using aster::X;
using aster::Y;
using aster::Z;

void cut(float u) {
    auto beat = [u](float a, float b) { return ramp((u - a) / (b - a)); };
    dusk = .72;
    if (u < 1.5 || u >= 4.04) {
        bool after = u >= 4.04;
        float a = after ? beat(4.04f, 5.21f) : beat(0, 1.49);
        float lower = beat(4.32f, 5.42f);
        float raise = beat(-.26f, 1.04f) * (1 - lower);
        float call = (beat(.39f, .76f) - beat(1.19f, 1.7f)) * .95f + lower * .34f;
        V c(.174f, 1.5f + .076f * a, .18f);
        V from(1.49f, .076f, 2.255f - .42f * a);
        if (after) {
            c = V(.055, 1.646f - .032f * a, .062);
            from = V(1.165f, -.048f, .998f + .13f * a);
        }
        c.y += .023f * sin(4 * u);
        quiet::portrait(c, from, after ? 84 : 60 + 10 * a, 2.8, {.83, .26, .61}, .073f * sin(2 * u));
        aperture = .58f;
        battle::vale(V(0), 0, -.337f + .423f * raise, call, raise, .78f * lower, true);
        // Pole, tackle and wind-blown ensign beyond the rail.
        for (int i = -4; i <= 4; i++) {
            V base(-1.26f, .12f, .344 * i);
            cone(base, base + Y * .91f, .032, .025, WOOD, 10);
            rod(base + .885f * Y, base + V(0, .885f, .344), .055, GOLD);
        }
        for (int i = 0; i < 6; i++)
            rod({-2.4f, .3f, -2.f + i * .42f}, {.62, 8.3, -2.f + i * .08f}, .018, INK);
        {
            Scope stern(V(-1.58, .18, -1.25), -.78);
            cone(V(0), V(0, 5, 0), .044, .026, WOOD, 12);
            brit::colours(2, V(0), V(0, .44, 0), 0, 5 * t);
        }
        return;
    }
    float a = beat(1.5, 4.04), shut = beat(2.47, 3.71);
    V p(.067f - .14f * a, 1.19f + .026f * sin(3 * u), 0);
    V from(.48f - .7f * a, .29f + .13f * sin(3.3f * u), 10.34f - 1.1f * a);
    camera(p + from, p, 83 + 17 * a, 8, 9, 20);
    roll(.034f * sin(3.05f * u));
    quiet::key({-.63, .33, .84});
    aperture = .37;
    focus = length(from) - .17f;
    box({0, 0, -1.5}, {10, .08, 5}, STONE);
    box({0, 2, -3}, {8, 6, .15}, WOOD);
    for (float s : {-1.f, 1.f}) {
        box({2.93 * s, 1.4, .2}, {3, 4, .68}, STONE);
        civ::column({1.8 * s, -.73, .76}, 4.6, .214, 20, 1);
        box({s * 1.421, 1.37, .213}, {.195, 3, .57}, LINEN);
        box({s * 1.34, 1.37, .47}, {.056, 3, .072}, BRONZE);
        Scope hinge({1.32 * s, 0, .523f}, s * (1 - shut) * 2.25f);
        for (int i = 0; i < 8; i++) {
            float x = -s * (.083f + i * .165f);
            box({x, 1.45, 0}, {.164, 2.9, .065}, NAVY);
            box({x + .081, 1.45, .04}, {.009, 2.9, .022}, WOOD);
        }
        for (float y : {.67f, 1.91f}) {
            box({-.66 * s, y, .053}, {1.32, .091, .052}, WINE);
            for (int j = 0; j < 8; j++)
                ball({-(.08 + .166 * j) * s, y, .086}, V(.022), GOLD, 8);
        }
        for (float x : {.064f, 1.241f}) {
            box({-s * x, 1.45, .071}, {.082, 2.9, .052}, BRONZE);
            box({-s * x, 1.45, .1}, {.021, 2.9, .019}, GOLD);
        }
    }
    box({0, .284, .42}, {3, .51, .51}, STONE);
    box({0, .57, .5}, {3, .09, .52}, WHITE);
    box({0, .49, .56}, {3, .043, .35}, GOLD);
    extras::childEmotion = {.54f * (1 - shut), .12f + .49f * shut, .3f, 0, 0, .25, .34, quiet::lid(t, 52.3f)};
    extras::motherEmotion = {0, .62, .34, 0, 0, -.23f, .1, 0};
    float reach = beat(1.54, 2.16) * (1 - beat(2.49, 3.21));
    for (int i = -1; i <= 1; i++) {
        extras::person({28 + i,
                        i < 0    ? WINE
                        : i == 0 ? LINEN
                                 : WHITE,
                        i == 0 ? NAVY : GOLD, false, extras::CHILD},
                       {i * .537f, .059f, -.07f - .08f * i * i - .19f * shut},
                       -1.57f - .21f * i + .79f * shut, .693f + .073f * i, 0, 0, true,
                       reach * (i == 1 ? .38f : 1.f), false, .23f * shut, 0);
    }
    extras::person({11, NAVY, GOLD, true, extras::MOTHER}, {.55f - .31f * shut, .059, -.52f}, -1.13f, .98f, 0,
                   0, true, beat(1.88, 2.47), false, .29f * shut, .7f * shut);
}
} // namespace window_scene
