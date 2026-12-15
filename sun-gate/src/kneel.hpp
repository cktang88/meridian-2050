#pragma once
namespace quay {
// Hold one continuous shot on the officer's weight shifting from the left
// foot to his shin and then into the palm. There is no supine end pose.
void buckle(float at) {
    float u = at - 156.44f;
    float catchFoot = g(u, .34, .73), sink = g(u, .54, 1.26);
    float turn = g(u, .28, 1.52);
    float fold = g(u, .87, 1.83);
    float compress = sin(PI * g(u, 1.04, 1.48));
    V ref(-3.56, .01, .041);
    V hips(-.14 - .176f * catchFoot + .071f * fold, .81 - .33 * sink - .046 * compress, .046 * turn);
    float angle = .313 - .41 * catchFoot - .72 * fold - .16 * compress;
    brit::Pose p{hips, angle, -.18f - .24f * turn, -.15f * sink};
    V face = ref + p.upper({.02, .73, 0});
    V contact = ref + V(.47f - .06f * fold, .094, .372f);
    V target = glm::mix(face - .133f * Y, contact + .296f * Y, .33f + .45f * fold);
    target.y += .287f * (1.f - g(u, .19, .9));
    camera(target + V(1.64 - 1.81 * turn, .092 + .11 * sink, 2.56 + .46 * turn), target, 49 - 7 * turn, 9, 4,
           12, {.73, .19, .175});
    roll(.086 - .144 * sink);
    aperture = .63;
    focus = length(eye - target) - .089f;
    quiet::key({.61, .47, .61});
    battle::street(false);
    battle::quake(157.05f, .44f);
    battle::quake(157.84f, .48f);
    {
        Scope lower(ref);
        {
            Scope upper(hips);
            rotate(p.angle, Z);
            rotate(p.yaw, Y);
            rotate(p.roll, X);
            brit::tunic(2, true, sin(t * 4), -.55 * fold);
            Scope head({.03, .73, 0}, -.118f * fold);
            brit::head(3, 42, true, -.43f * angle - .31f * sink + .16f * g(u, 1.9, 2.28), .36f + .58f * sink,
                       .62f * compress);
        }
        for (float s : {-1.f, 1.f}) {
            float pitch = s < 0 ? -.95f * sink : .07f * catchFoot;
            V foot(.39 * s - .14f - .21f * catchFoot, brit::footFloor(pitch), .16 * s);
            V hip = hips + .09f * s * Z;
            V knee = brit::joint(hip, foot, .447f, V(1, .02, .18 * s));
            if (s < 0)
                knee = glm::mix(knee, V(-.208, .13, -.163), sink);
            brit::leg(2, hip, foot, pitch, s, true, knee);
            V hand = glm::mix(V(.056, 1.626, .37 * s), V(.31, .91, .43 * s), catchFoot);
            if (s > 0)
                hand = glm::mix(hand, contact - ref, g(u, .61, 1.6));
            else
                hand = glm::mix(hand, V(.18, .68, -.22), fold);
            V axis(0);
            if (s > 0) {
                // Match the outgoing wide, then let the prop move out of frame
                // under its own momentum before the officer catches his weight.
                float elapsed = max(u - .085f, 0.f);
                float a = 3.014f + 1.95f * min(.863f, elapsed);
                V tangent = normalize(V(cos(a), sin(a), .04));
                V centre = V(.056, 1.626, .37) + V(-2.02f, .51f, .45f) * elapsed;
                centre.y -= 4.905f * elapsed * elapsed;
                if (elapsed < .79f)
                    brit::officerProp(2, centre, tangent);
                if (elapsed <= .002f)
                    axis = tangent;
            }
            brit::sleeve(2, p.upper({.013, .467, .207 * s}), hand, s, true, axis);
        }
    }
    for (int j = 0; j < 2; j++)
        for (int i = -6; i < 0; i++) {
            int k = 303 + 59 * j + i;
            V base = ref + V(-1.35 * j + .09 * sin(k + u), 0, 1.23 * i);
            if (!battle::visible(base))
                continue;
            Scope troop(base, .12f * sin(u + i), battle::height(k));
            brit::man(0, k, j == 1 && i == -4 ? 4 : 1, 0, .44f + .26f * sin(u * 2.37f + 1.33 * i));
        }
    {
        Scope guard(ref + V(1.317f - .22f * catchFoot, 0, -.22), .17f);
        aster::guardian(2, 1, 4, -.90f * (1.f - g(u, 0, .37)), .55f * sin(PI * catchFoot));
    }
    battle::puff(contact, (u - 1.55f) * 1.72f, .49f, 8);
    battle::dust(.31f);
    battle::embers(.27f);
}
} // namespace quay
