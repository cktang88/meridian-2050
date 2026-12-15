#pragma once
#include "rivals.hpp"
#include "ferry.hpp"

namespace wreath {
using namespace press;
using rivals::cue;
using rivals::key;
constexpr V X(1, 0, 0), Y(0, 1, 0), Z(0, 0, 1);
const V across(.508f, 0, .861f), bow(.861f, 0, -.508f);
const V roman(2.373f, .484f, -.373f), greek(2.818f, .484f, .378f);

// A held object owns its motion. Both hands sample the same two branches,
// even in the few frames when the weight passes from one palm to the other.
struct Offering {
    V position;
    float yaw, tip, spread;
    V contact(float side) const {
        V p(.165f * side, .012f, .029f);
        V q(p.x, p.y * cos(tip) - p.z * sin(tip), p.y * sin(tip) + p.z * cos(tip));
        return position + chiefs::local(q, -yaw);
    }
    void show() const {
        Scope prop(position, yaw);
        rotate(tip, X);
        chiefs::laurel(V(0), .157f, spread);
    }
};
Offering course(float u) {
    float lift = cue(u, .89f, 3.74f), offer = cue(u, 7.84f, 9.82f), take = cue(u, 10.32f, 11.65f);
    float turn = cue(u, 11.45f, 13.43f), thread = cue(u, 13.47f, 14.43f);
    float settle = cue(u, 14.32f, 14.97f);
    V center = glm::mix(V(2.717, 1.559, -.382), V(2.745, 1.858, -.347), lift);
    center = glm::mix(center, V(2.981, 1.935, -.163), offer);
    center = glm::mix(center, V(3.06, 1.874, .041), take);
    center = glm::mix(center, V(3.155, 1.786, .033), turn);
    center = glm::mix(center, V(3.463, 1.802, 0), thread);
    center = glm::mix(center, V(3.556, 1.614, 0), settle);
    center.y += .021f * sin(u * 4.16f) * (1 - turn) + .128f * sin(PI * turn);
    // Open end first. The collar closes below the swan's chin. Its sloping
    // profile comes to rest against the broad shoulders of the gilded bird.
    float yaw = 2.104f - .5332f * turn;
    float tip = 1.397f - .446f * offer - .843f * turn + .13f * settle;
    return {center, yaw, tip, cue(u, 12.61f, 13.43f) - cue(u, 14.14f, 14.73f)};
}
void ceremony(float u, Offering prize) {
    float lift = cue(u, .89f, 3.74f), answer = cue(u, 4.47f, 5.56f);
    float take = cue(u, 9.19f, 9.87f), give = cue(u, 10.28f, 10.94f);
    float depart = cue(u, 11.19f, 13.05f), set = cue(u, 13.49f, 14.57f);
    float open = cue(u, 14.55f, 15.32f);
    float relief = cue(u, 15.17f, 16.43f);
    float wind = .022f * sin(2.81f * u);
    chiefs::Direction c, d;
    c.side = 1;
    d.side = -1;
    c.target = prize.contact(1) + V(.001, .014, .012);
    d.target = prize.contact(-1) + V(-.013, .019, .013);
    c.reach = 1 - give;
    c.grip = 1 - cue(u, 9.97f, 10.48f);
    d.reach = cue(u, 8.38f, 9.66f) * (1 - open);
    d.grip = take * (1 - cue(u, 14.39f, 14.93f));
    c.battered = 1;
    c.bend = .074f - .048f * lift + .018f * sin(u * 4.12f) + .041f * give;
    d.bend = .031f + .206f * set - .186f * relief;
    c.eyesY = -.67f + .77f * cue(u, 2.09f, 2.68f) - .71f * cue(u, 7.63f, 8.33f) + .38f * depart;
    d.eyesY = -.81f + .86f * cue(u, 4.25f, 4.82f) - .79f * cue(u, 7.74f, 8.13f) + .33f * depart;
    c.eyes = .079f + .33f * cue(u, 2.12f, 2.33f) - .61f * cue(u, 10.91f, 11.62f);
    d.eyes = -.066f - .347f * answer + .593f * cue(u, 7.67f, 8.13f);
    d.lid = cue(u, 5.27f, 5.34f) - cue(u, 5.39f, 5.568f);
    c.lid = .8f * (cue(u, 1.71f, 1.89f) - cue(u, 1.96f, 2.17f));
    c.tension = .63f - .48f * lift;
    d.tension = .27f - .22f * answer;
    float breathe = .104f + .094f * sin(4.19f * u);
    float reply = rivals::speak(u, {{5.71, .21, .18}, {6.09, .40, .201}, {6.47, .23, .205}});
    float nod = .31f - .324f * answer + .21f * cue(u, 7.99f, 8.85f) + .12f * set - .35f * relief;
    float inclination = .28f - .289f * cue(u, 2.33f, 3.33f) + .198f * cue(u, 7.86f, 8.31f) - .141f * depart;
    chiefs::draw(false, roman, 2.104f + .37f * depart, 0, 0, .074f + .22f * depart + wind,
                 inclination + .037f * sin(u * 4.19f), breathe, 0, 2, c);
    V feet = greek + V(.092 * depart, 0, -.067 * depart);
    chiefs::draw(true, feet, -1.036f - 1.707f * depart, 0, 0, -.073f - .14f * depart - wind, nod, reply, 0, 2,
                 d);
    prize.show();
}
void skyline(float u, bool wide) {
    // The light terrace and cypress grove travel slowly past the launch.
    int old = civ::lod;
    civ::lod = 0;
    V shore(-62 - .691f * u, -.49f, -86);
    civ::quarter(shore, 15, 0, 2.26f, 6, 88, false);
    civ::terrace(shore + V(43, -.26, -5), 94, 18, 1.74f);
    civ::palace(shore + V(39, 7, -17), .051f, .738f, 8);
    civ::rotunda(shore + V(53, 7.5, -12), 4.63, 7.04, 12, true);
    civ::pharos(shore + V(22, 1, 3), 24, .35f);
    for (int i = 0; i < 12; i++)
        civ::cypress(shore.x + 7.2 * i, 1.39f, shore.z + 1.51f, 4.91f + 4.4f * rnd(i), 991 + i);
    if (wide) {
        port::mountains();
        port::flock({-7, 4, -13}, 12, u - 14, 1.34f);
        Scope distant({-17, 0, -19}, -.39, .56);
        sea::merchant();
    }
    civ::lod = old;
}
void cut(float u) {
    dusk = .5f;
    Offering present = course(u);
    // Lift and roll the whole set about the waterline. The contacts are all
    // launch-local. The camera tracks most of the heave in the close views.
    float heave = .058f * sin(u * 2.8f) + .034f * sin(1.5f * u);
    float pitch = .013f * cos(u * 2.12f), roll = .024f * sin(u * 2.6f);
    V follow = Y * (heave + 2.63f * pitch);
    if (u < 4) {
        float f = cue(u, 0, 3.96);
        V p = roman + V(.094, 1.51 + .208 * f, .097) + follow;
        camera(p + across * (.69f + .106f * f) + bow * (1.979f - .374f * f) + Y * (.199f + .061f * f), p,
               33 + 21 * f, 4.8, 3.28, 21, {.766, .244, .177});
        aperture = .82f;
        focus = length(eye - p) - .021f;
    } else if (u < 8) {
        float f = cue(u, 4, 8);
        V p = greek + V(-.042, 1.68 + .062 * f, -.102) + follow;
        camera(p - across * (1.57f + .071f * f) + bow * (1.17f - .21f * f) + Y * (.083f - .141f * f), p,
               64 + 12 * f, 4.3, 3.07, 16, {.294, .19, .181});
        aperture = .93f;
        focus = length(eye - p) - .041f;
    } else if (u < 9.52f) {
        float f = cue(u, 8, 9.52f);
        V p = V(2.744, 2.027 - .087 * f, -.024) + follow;
        camera(p + bow * (3.14f - .51f * f) + Y * .97f, p, 37 + 4 * f, 5, 4.25, 22, {.53, .17, .158});
        aperture = .61;
    } else if (u < 12) {
        float f = cue(u, 9.52f, 12);
        V p = present.position + follow;
        camera(p + bow * (1.319f + .25f * f) - across * (.04f + .215f * f) + Y * (.711f + .011f * f), p,
               65 - 8 * f, 3.15, 2.25, 6);
        aperture = .79f;
        focus = length(eye - p) - .012f;
    } else if (u < 15.48f) {
        float f = cue(u, 12, 14.36f);
        V p = glm::mix(V(3.336, 2.035, 0), V(3.534, 1.821, 0), f) + follow;
        camera(p + V(.883 - .62 * f, .41 + .66 * f, 2.43 - .54 * f), p, 44 + 7 * f, 4, 3.72, 17,
               {.717, .213, .156});
        aperture = .67f;
    } else {
        float f = cue(u, 15.48f, 17.83f);
        V p = glm::mix(V(2.71, 1.81, .12), V(.022, 1.011, 0), f) + follow * (1 - f);
        camera(p + V(-1.21 + 2.27 * f, .6 + .54 * f, 4.61 + 6.38 * f), p, 40 - 7 * f, 15, 11, 110,
               {.661, .222, .154});
        aperture = .36f * (1 - f);
    }
    // The sunset is behind the portrait cameras. Favor the warm light
    // reflected off the water for the close angles on the two faces.
    if (u < 4)
        key({.94, .452, .384});
    else if (u < 8)
        key({.252, .199, -1});
    else if (u < 12)
        key({.855, .486, -.412});
    else if (u < 15.48f)
        key({.64, .47, .79});
    else
        key({.42, .51, .83});
    ocean::water(false, {550, 0, 0});
    {
        Scope ride(Y * heave);
        rotate(pitch, Z);
        rotate(roll, X);
        // Keep the bow oarsman and his stroke in phase across the cut at 270.
        ferry::portraitLens = u >= 15.48f;
        ferry::boat(V(0), 0, (u >= 15.48f ? u + 252.f : t) * 4.2f, 1, 4);
        ferry::portraitLens = false;
        ceremony(u, present);
    }
    skyline(u, u >= 15.48f);
}
} // namespace wreath
