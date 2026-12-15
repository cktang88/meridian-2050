#pragma once
#include "chiefs.hpp"
#include "harbour.hpp"

namespace rivals {
using namespace press;
constexpr V X(1, 0, 0), Y(0, 1, 0), Z(0, 0, 1);
inline float cue(float u, float a, float b) {
    return ramp((u - a) / (b - a));
}
inline void key(V k) {
    sun = normalize(k);
    lightX = normalize(cross(Y, sun));
    lightY = cross(sun, lightX);
}
inline void daylight(float distance) {
    V c(550, -4.5, 0);
    ocean::water(false, c);
    for (int j = -1; j <= 1; j++) {
        V p(11.1 * j + .73, -4.27, -23.5 - 8.3 * abs(j));
        Scope ship(p, .26 + .65 * j, .79 + .14 * abs(j));
        sea::merchant();
    }
    for (float s : {-1.f, 1.f}) {
        civ::terrace({22 * s, -5.3, -14}, 12, 25, 5.3);
        for (int i = 0; i < 9; i++) {
            V p((17.3 + 4 * rnd(i + 21)) * s, 0, -3.5 * i);
            civ::house(p, 4, 3.3, 3.3f + 4.1f * rnd(i), i + 48, 1);
        }
        civ::pharos({26 * s, 0, -29}, 17, .83f * s);
    }
    box({0, -2.3, 3.41}, {13, 4.593, 10.51}, STONE);
    for (int j = 0; j < 5; j++)
        for (int i = -5; i < 6; i++)
            box({1.32 * i + .64 * (j % 2), -.039, -1.263 + .935 * j}, {1.31, .076, .923},
                j % 2 && i % 3 == 1 ? WHITE : STONE);
    box({0, .213, -1.735}, {9.62, .426, .212}, STONE);
    box({0, .432, -1.735}, {9.78, .068, .276}, WHITE);
    for (float s : {-1.f, 1.f}) {
        civ::column({s * 2.73, 0, -1.16}, 6.74, .308, 30, 2);
        civ::banner({s * 3.52, 5.412, -1.52}, .76, 3.97, 44);
    }
    if (distance > 2.9f)
        port::flock({-1.45, 4, -14}, 8, std::fmod(t, 600.f) * .54f - 10, 1.08);
}
void dais() {
    V center(0, 0, .072f);
    box(center + .061f * Y, {.64, .12, .64}, WHITE);
    box(center + .119f * Y, {.591, .041, .591}, GOLD);
    civ::column(center + .134f * Y, .931, .193, 28, 2, WHITE);
    rod(center + 1.06f * Y, center + 1.099f * Y, .31, GOLD, 36);
    rod(center + 1.099f * Y, center + 1.151f * Y, .323f, WHITE, 38);
    rod(center + 1.151f * Y, center + 1.162f * Y, .262f, NAVY, 38);
    box(center + V(0, .69, .19), {.195, .241, .044}, BRONZE);
    for (int i = 0; i < 12; i++) {
        float a = i * PI / 6;
        V p = center + V(0, .69, .221);
        cone(p, p + V(.086 * cos(a), .086 * sin(a), 0), .017, .001, GOLD, 6);
    }
    ball(center + V(0, .69, .233), V(.024), GOLD, 11);
}
// The one rigid piece of gold shared across the two scenes.
// Palm position includes the distance from the knuckles to the inner rim.
struct Prize {
    V center;
    float tip = 0, tilt = 0;
    V point(float side, float reach = .169f) const {
        V p = brit::turn({reach * side, .013, .063}, tilt);
        return center + V(p.x, p.y * cos(tip) - p.z * sin(tip), p.y * sin(tip) + p.z * cos(tip));
    }
    void draw() const {
        Scope token(center);
        rotate(tip, X);
        rotate(tilt, Z);
        chiefs::laurel(V(0));
    }
};
struct Syllable {
    float time, open, width;
};
float speak(float at, std::initializer_list<Syllable> notes) {
    float value = 0;
    for (auto n : notes)
        value = max(value, n.open * (1 - ramp(abs(at - n.time) / n.width)));
    return value;
}

void cut(float u) {
    V doros(.756, 0, .018), cassius(-.756, 0, .018);
    float contest = cue(u, 11.82, 13.22), seize = cue(u, 14.43, 14.94);
    float withdraw = cue(u, 14.19, 14.89), after = cue(u, 14.85, 15.94);
    float present = cue(u, 15.3, 16.51);
    float beat = cue(u, 14.37, 14.66) - cue(u, 14.67, 15.04);
    float first = speak(u, {{1.28, .63, .201},
                            {1.56, .29, .13},
                            {1.83, .49, .19},
                            {2.17, .73, .198},
                            {2.47, .21, .143},
                            {2.86, .5, .32}});
    float second = speak(u, {{4.75, .72, .367}, {5.36, .43, .201}, {5.69, .295, .17}});
    float third = speak(u, {{8.47, .57, .195}, {8.95, .39, .267}, {9.78, .84, .354}, {10.16, .23, .16}});
    float look = cue(u, 10.81, 11.68) - cue(u, 15.26, 16.59);
    float point = cue(u, 1.09, 1.83) - cue(u, 2.6, 3.42);
    Prize crown{V(-.275 * seize - .114 * after, 1.172 + .327 * seize + .042 * present + .095 * beat,
                  .072 + .103 * seize + .087 * after),
                1.075f * seize + .26f * present, -.32f * seize + .16f * after};
    chiefs::Direction greek, roman;
    greek.side = 1;
    roman.side = -1;
    greek.reach = contest * (1 - withdraw);
    roman.reach = cue(u, 12.14, 13.46);
    greek.bend = .088f * contest - .13f * withdraw + .063f * cue(u, 8.26, 9.69) * (1 - cue(u, 9.86, 10.61));
    roman.bend = .107f * contest - .138f * seize;
    greek.eyesY = -.81f * (cue(u, 10.59, 10.95) - cue(u, 14.99, 15.46));
    roman.eyesY = -.72f * (cue(u, 11.02, 11.62) - cue(u, 14.64, 15.44));
    greek.eyes = -.47f * (cue(u, .61, 1.32) - cue(u, 3.3, 3.79));
    roman.eyes = .36f * cue(u, 4.04, 4.53) - .5f * cue(u, 5.78, 6.03);
    greek.lid = .64f * (cue(u, 14.27, 14.376) - cue(u, 14.41, 14.53));
    greek.tension = .296f + .37f * cue(u, 5, 9) - .51f * after;
    roman.tension = .63f - .34f * cue(u, 5.37, 6.74);
    // Raise the wrists as the palms travel over the marble lip. The pose blends
    // this target back to the resting hand, so peak lift leads the release.
    float lift = .27f * sin(PI * withdraw);
    greek.target = V(.184 - .016 * contest, 1.212 + .235 * sin(contest * PI) + .128 * withdraw + lift, .132);
    roman.target = crown.point(-1) + V(-.018, .023 + .225 * sin(PI * roman.reach), .012);
    roman.grip = cue(u, 13.67, 14.34);
    greek.grip = .27f * cue(u, 13.32, 14.21);
    // Both look along the same eyeline until the object breaks it.
    float shift = cue(u, .09, 1.48);
    if (u < 4.f || u >= 8.f)
        chiefs::draw(true, doros, .084, 10, 0, -.536f * (1 - shift) + .066f * look,
                     .30f * look + .042f * sin(u * 2.2f), max(first, third), .52f * point, 2, greek);
    if (u < 1.07f || (u >= 4.f && u < 8.f) || u >= 12.f)
        chiefs::draw(false, cassius, PI - .09f, 0, 0, -.035f - .04f * look,
                     .249f * look - .11f * cue(u, 4.42, 5.0) * (1 - cue(u, 5.4, 6.62)), second, 0, 2, roman);
    crown.draw();
    dais();

    if (u < 1.07f) {
        float a = u / 1.07f;
        camera({-.416 + .389 * a, 2.93 - .808 * a, 4.52 - .422 * a}, {.02, 1.433, -.03}, 41 + 4 * a, 9, 7, 34,
               {.68, .156, .158});
        key({-.41, .52, .88});
        aperture = .42;
    } else if (u < 4) {
        float a = (u - 1.07f) / 2.93f;
        V p = doros + V(-.125, 1.766 - .031 * a, .013);
        camera(p + V(-1.78 + .122 * a, -.138 + .09 * a, 1.554 - .253 * a), p, 54 + 14 * a, 3.6, 3.6, 12,
               {.237, .218, .21});
        key({-.61, .386, .794});
        focus = length(eye - p) + .009f;
        aperture = 1.18;
    } else if (u < 8) {
        float a = (u - 4) / 4;
        V p = cassius + V(.132, 1.776 + .018 * a, .014);
        camera(p + V(1.77 - .06 * a, -.142 + .084 * a, 1.524 - .313 * a), p, 58 + 12 * a, 4, 3.5, 12,
               {.689, .179, .198});
        key({.522, .436, .806});
        focus = length(eye - p) - .044f;
        aperture = 1.02;
    } else if (u < 12) {
        float a = (u - 8) / 4;
        V p = doros + V(-.106, 1.714 - .035 * look, .004);
        camera(p + V(-1.46 - .06 * a, .045 - .117 * a, 1.296 - .228 * a), p, 78 + 9 * a, 3.24, 2.9, 10,
               {.212, .17, .199});
        key({-.637, .401, .8});
        focus = length(eye - p) - .021f;
        aperture = 1.13;
    } else if (u < 13.41f) {
        float a = (u - 12) / 1.41f;
        camera({-.46 + .29 * a, 1.831 + .43 * a, 3.422 - .704 * a}, {0, 1.312, -.031}, 41 + 3 * a, 6, 4.6, 20,
               {.51, .077, .17});
        key({-.077, .689, .77});
        aperture = .61;
    } else if (u < 15.32f) {
        float a = (u - 13.41f) / 1.91f;
        V p = crown.center + V(.02, .001, .019);
        camera(p + V(.182 - .156 * a, .98 - .638 * seize, 1.246 + .204 * a), p, 64 - 10 * seize, 2.5, 2.2, 5);
        key({-.311, .68, .80});
        focus = length(eye - p) - .045f;
        aperture = .818;
        roll(-.07f * beat);
    } else {
        float a = (u - 15.32f) / 2.68f;
        camera({.083 + .273 * a, 1.323 + .19 * a, 3.26 + .62 * a}, {-.031, 1.466, .034}, 38 + 3 * a, 7, 4.6,
               24, {.501, .175, .199});
        key({.071, .47, .866});
        aperture = .61;
    }
    daylight(length(eye - aim));
}
} // namespace rivals
