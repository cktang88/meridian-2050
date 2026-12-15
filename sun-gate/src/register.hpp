#pragma once
#include "press.hpp"
#include "tally.hpp"

// The passenger lists are printed directly on the leaves, in centimetres.
// All ink, including the final pen stroke, shares the perspective of the paper.
namespace ledger {
using namespace press;
constexpr V X(1, 0, 0), Y(0, 1, 0), Z(0, 0, 1);
constexpr float table = -1.28f;
#include "../type/register.inc"

void stroke(float x, float y, float a, float b, float w, int c, float h = .013f) {
    V p(x, y, h), q(a, b, h), r = normalize(cross(q - p, Z)) * w;
    quad(p - r, p + r, q + r, q - r, c);
}
// A period sits on the baseline. An asterisk marks the raised dot used in the dateline.
float imprint(std::string_view name, float px, float y, float cap, int c = INK, float tracking = .065f,
              bool center = true) {
    auto letter = [](char s) {
        const short *p = metal;
        while (*p && *p != s)
            p += 4 + 2 * p[2] + p[3];
        return p;
    };
    float width = 0;
    for (char s : name) {
        auto p = letter(s);
        width += cap * ((*p ? p[1] / 700.f : .417f) + tracking);
    }
    float x = px - (center ? .5f * width : 0.f);
    for (char s : name) {
        auto p = letter(s);
        if (*p) {
            const short *v = p + 4, *indices = v + p[2] * 2;
            auto point = [&](int i) {
                return V(x + cap * v[2 * i] / 700.f, y + cap * v[2 * i + 1] / 700.f, .024f);
            };
            for (int j = 0; j < p[3]; j += 3)
                tri(point(indices[j]), point(indices[j + 1]), point(indices[j + 2]), c);
        } else if (s == '.' || s == '*')
            ball({x + .2f * cap, y + (s == '.' ? .091f : .41f) * cap, .025f},
                 V(.091f * cap, .091f * cap, .009), c, 8);
        x += cap * ((*p ? p[1] / 700.f : .417f) + tracking);
    }
    return width;
}
void star(V c, float radius, int ink) {
    for (int i = 0; i < 16; i++) {
        V p(cos(i * PI / 8), sin(i * PI / 8), 0);
        V a = cross(p, Z) * radius * .073f;
        tri(c + a, c - a, c + p * radius * (i % 2 ? .64f : 1.f), ink);
    }
}
void ring(V c, float r, float w, int col, int n = 64) {
    V a = X;
    for (int i = 1; i <= n; i++) {
        float u = TAU * i / n;
        V b(cos(u), sin(u), 0);
        quad(c + a * (r - w), c + a * r, c + b * r, c + b * (r - w), col);
        a = b;
    }
}
void seal(V c, float r) {
    Scope q(c, 0, r);
    cone(V(0), Z * .18f, .96f, 1, WINE, 36);
    for (int i = 0; i < 37; i++) {
        V d(cos(TAU * i / 37), sin(TAU * i / 37), 0);
        ball(d * (.93f + .12f * rnd(i + 431)) + Z * .102f, V(.29, .24, .1), WINE, 7);
    }
    rod(Z * .17f, Z * .22f, .86f, RED, 36);
    ring(Z * .225f, .816f, .076f, WINE);
    star(Z * .227f, .698f, WINE);
    ring(Z * .23f, .29f, .046f, GOLD);
}
void field(bool fresh) {
    box({0, 0, table - 1}, {180, 140, 1.6}, INK);
    for (int k = -5; k <= 5; k++) {
        float y = 6.46f * k;
        box({0, y, table - .26f}, {120, 6.42f, .52f}, WOOD);
        for (int i = 0; i < 155; i++) {
            int n = 215 * k + i;
            float x = 64 * rnd(n + 813) - 32;
            float d = y + (rnd(n + 533) - .5f) * 6.39f;
            tri({x, d, table + .008f},
                {x + 1 + 9 * rnd(n + 71), d + .04f * (rnd(n + 23) - .5f), table + .008f},
                {x - .3f, d + .095f * rnd(n + 66), table + .008f}, i % 5 ? INK : BRONZE);
        }
    }
    // An oxblood binding on shore, a navy cover aboard ship.
    box({3, -4, table + .16f}, {22.92f, 28.75f, .32f}, fresh ? NAVY : WINE);
    rod({-8.17f, -18.39f, table + .52f}, {-8.17f, 10.41f, table + .52f}, .485f, fresh ? NAVY : WINE, 16);
    for (int j = -4; j <= 4; j++) {
        V p(-8.17f, 2.93f * j, table + .52f);
        if (j <= 3) {
            rod(p - .23f * Y, p + .23f * Y, .54f, WOOD, 12);
            for (float s : {-1.f, 1.f})
                rod(p + (.17f * s - .036f) * Y, p + (.17f * s + .036f) * Y, .551f, GOLD, 12);
        }
    }
    for (int i = 0; i < 24; i++) {
        Scope leaf({3, -4, -.975f + .039f * i});
        rotate(.009f * (rnd(i + 773) - .5f), Z);
        box({0, 0, 0}, {22 + .17f * rnd(i + 913), 28 + .24f * rnd(i + 132), .041f},
            i % 7 == 0 ? BRONZE
            : i % 4    ? STONE
                       : LINEN);
    }
    box({3, -4, -.03f}, {22.f, 28.f, .06f}, fresh ? WHITE : LINEN);
    for (int i = 0; i < 850; i++) {
        float x = 21.99f * rnd(i + 4386) - 8.f, y = 27.94f * rnd(i + 8314) - 18.f;
        float w = .003f + .023f * rnd(i + 79);
        if (!fresh && (x < -6.68f || x > 12.31f || y > 8.4f))
            w *= 5.7f;
        tri({x, y, .004}, {x + 3.1f * w, y + .71f * w, .004}, {x - w, y + w, .004}, i % 7 ? STONE : WOOD);
    }
    if (!fresh) {
        for (int j = 0; j < 3; j++) {
            V p = j == 0 ? V(-6.5, 8.8, .006) : j == 1 ? V(12.3, -2.5, .006) : V(-5.2, -6.6, .006);
            for (int i = 0; i < 47; i++) {
                V h = p + V(sin(i * 1.09f), cos(i * 1.09f), 0) * (rnd(i + 82) * 1.34f);
                float r = .07f + .31f * rnd(i + 418);
                ball(h, V(r, r * .72f, .003), STONE, 6);
            }
        }
    }
    // Binding punctures and an uneven tide mark on the older paper.
    if (!fresh) {
        for (int i = 0; i < 104; i++) {
            V p(-4.03f, 8.42f, .01f);
            auto mark = [&](int j) {
                float a = j * .033f + PI * .91f;
                return p + V(cos(a), sin(a), 0) * (2.77f + .04f * rnd(j));
            };
            V a = mark(i), b = mark(i + 1);
            if (rnd(i) > .21f)
                quad(a, b, glm::mix(b, p, .057f * rnd(i + 21)), glm::mix(a, p, .057f * rnd(i + 20)), STONE);
        }
        for (int i = 0; i < 98; i++) {
            float x = -7.96f + .31f * rnd(i + 338);
            float y = -17.f + 26.7f * rnd(i + 659);
            tri({x, y, .014f}, {x + .29f * rnd(i + 86), y + .06f, .014f}, {x, y + .55f * rnd(i), .014f},
                WOOD);
        }
        // A turned corner reveals the cleaner page underneath.
        tri({11.65f, 10.f, .02f}, {14, 10, .02f}, {14, 7.74f, .02f}, STONE);
        tri({11.65f, 10.f, .026f}, {11.69f, 7.98f, .44f}, {14, 7.74f, .026f}, WHITE);
    }
    for (int i = 0; i < 28; i++) {
        float y = 9.7f - i * .94f;
        rod({-7.76f, y, .012f}, {-7.72f, y - .51f, .012f}, .031f, WOOD, 5);
    }
    int c = fresh ? NAVY : WINE;
    for (float x : {-7.1f, -6.96f, 12.87f, 13.01f})
        stroke(x, -17.21f, x, 9.11f, .018f, c);
    for (float y : {9.1f, 8.97f, -17.08f, -17.18f})
        stroke(-7.1f, y, 13.01f, y, .018f, c);
    for (float x : {-7.f, 12.91f})
        for (float y : {8.99f, -17.07f}) {
            star(V(x, y, .025f), .48f, c);
            ring(V(x, y, .027f), .313f, .039f, c, 20);
        }
    // Engraved rules leave a double-height entry for the handwritten line.
    for (float x : {-6.66f, -2.92f, 8.47f, 12.55f})
        stroke(x, 3.26f, x, -15.64f, x == -2.92f ? .029f : .021f, c);
    for (float y : {3.28f, 3.13f, 1.43f, 1.32f, -1.89f, -2.f, -3.65f, -5.34f, -7.03f, -8.72f, -10.41f, -12.1f,
                    -13.79f, -15.48f})
        stroke(-6.66f, y, 12.55f, y, .021f, c);
    star({3, 8.09f, .024f}, .79f, c);
    ring({3, 8.09f, .024f}, .44f, .057f, c);
    for (float s : {-1.f, 1.f}) {
        stroke(3 + s, 8.09f, 3 + 8.6f * s, 8.09f, .024f, c);
        stroke(3 + 1.35f * s, 8.22f, 3 + 8.3f * s, 8.22f, .013f, c);
    }
    imprint("PORT OF ASTERIA * 1759", 3, 6.08f, .81f, c, .095f);
    imprint(fresh ? "CHILDREN TO BE FOUND" : "CHILDREN LEFT ASHORE", 3, 4.13f, .96f, INK, .058f);
    const char *names[] = {"ELIZA HART",  "ANNE VALE",  "JAMES REED",  "MARY HILL",   "THOMAS GREY",
                           "JOHN ABBOTT", "OLIVE BECK", "HANNAH HOPE", "JOSEPH DALE", "DAVID FINCH"};
    const int ages[] = {7, 3, 5, 2, 11, 4, 7, 5, 4, 9};
    for (int i = 0; i < 10; i++) {
        bool hero = i == 1;
        float y = i == 0 ? 1.97f : hero ? -.09f : -3.14f - 1.69f * (i - 2);
        float h = hero ? .843f : .59f;
        imprint("NO. " + std::to_string(26 + i), -4.78f, y + .16f * h, hero ? .598f : .48f, hero ? WINE : INK,
                .012f);
        imprint(names[i], -2.3f, y, hero ? 1.05f : h, INK, .05f, false);
        imprint("AGE " + std::to_string(ages[i]), 10.48f, y + .13f * h, hero ? .68f : .484f,
                hero ? WINE : INK, .03f);
    }
    stroke(-2.38f, -1.54f, 7.76f, -1.54f, .017f, WOOD);
    seal({10.76f, -13.14f, .049f}, 1.53f);
}

void sprig(bool joined) {
    for (int i = 0; i < 8; i++) {
        float s = i % 2 ? -1.f : 1.f;
        V a = V(-18.61f + i * .97f, 3.39f + i * .91f, table + .22f);
        V b = a + V(.97f, .91f, .02f);
        rod(a, b, .048f, LINEN);
        V p = a + V(1.21f + 1.95f * s, 1.18f - 1.45f * s, .28f);
        V mid = (a + p) * .5f;
        V flap = normalize(cross(p - a, Z)) * .49f;
        for (float side : {-1.f, 1.f}) {
            tri(a, mid + .24f * Z, mid + side * flap, NAVY);
            tri(p, mid + .24f * Z, mid + side * flap, GREY);
        }
        rod(a, mid + .246f * Z, .021f, LINEN);
        rod(mid + .246f * Z, p, .017f, STONE);
        if (i % 3 == 0)
            ball(a + V(-.19f, .63f, .16f), V(.28, .45, .24), INK, 10);
    }
    for (int i = 0; i < 14; i++) {
        V p(-13.58f - 3.11f * rnd(i + 71), 1.22f - 4.27f * rnd(i + 369), table + .21f);
        if (joined && length(p - V(-11.84f, .23f, table)) < 3.24f)
            p.x -= 1.17f;
        ball(p, V(.211f, .274f, .196f), i % 2 ? RED : WINE, 10);
    }
}

void compass() {
    Scope q({17.74f, 7.62f, table});
    rod(V(0), .82f * Z, 3.22f, GOLD, 48);
    rod(.819f * Z, .895f * Z, 3.08f, NAVY, 48);
    ring(.905f * Z, 2.81f, .049f, GOLD);
    for (int i = 0; i < 96; i++) {
        float a = TAU * i / 96;
        V p(cos(a), sin(a), 0);
        rod(.913f * Z + p * 2.51f, .913f * Z + p * (i % 8 ? 2.64f : 2.82f), .023f, WHITE, 4);
    }
    star(.921f * Z, 2.53f, WHITE);
    V n(cos(1.1f + .16f * sin(t * 1.48f)), sin(1.1f + .16f * sin(t * 1.48f)), 0);
    V r = cross(n, Z) * .221f;
    tri(1.02f * Z + r, 1.02f * Z - r, 1.02f * Z + n * 2.42f, RED);
    tri(1.02f * Z + r, 1.02f * Z - r, 1.02f * Z - n * 2.42f, GOLD);
    ball(1.03f * Z, V(.24f), GOLD, 12);
}

void inkstand() {
    Scope q({-12.44f, 7.95f, table});
    cone(V(0), .54f * Z, 2.14f, 2.34f, BRONZE, 10);
    cone(.54f * Z, 2.6f * Z, 2.32f, 2.01f, NAVY, 10);
    cone(2.6f * Z, 3.06f * Z, 2.02f, 1.22f, INK, 10);
    rod(2.24f * Z, 2.46f * Z, 2.18f, GOLD, 10);
    rod(3.05f * Z, 3.44f * Z, 1.24f, GOLD, 36);
    rod(3.43f * Z, 3.48f * Z, 1.03f, INK, 36);
    ring(3.49f * Z, .88f, .043f, WOOD);
}

void hand(float u, V joint) {
    // Her index finger and thumb converge on the edge of the token.
    float reach = ramp((u - 5.83f) / .98f), close = ramp((u - 6.69f) / .34f);
    V palm = joint + V(-.66f, -5.28f - 10.f * (1 - reach), 1.37f + 1.96f * (1 - reach) - .31f * close);
    V wrist = palm + V(-1.34f, -3.28f, .17f);
    cone(wrist - 7.f * Y, wrist, 2.12f, 1.61f, SKIN, 18);
    ball(palm, V(2.715f, 3.08f, 1.083f), SKIN, 22);
    cone(wrist - 5.f * Y, wrist - .28f * Y, 2.92f, 1.96f, WINE, 18);
    rod(wrist - .81f * Y, wrist - .41f * Y, 2.01f, GOLD, 16);
    for (int i = 0; i < 5; i++) {
        bool thumb = i == 4;
        float f = i - 1.5f;
        V knuckle = palm + V(f * 1.137f, thumb ? .12f : 1.94f - .15f * abs(f), .09f * abs(f));
        V target = joint + V(-3.53f + i * .974f, .25f - .46f * abs(f) - .74f * close, .71f);
        if (thumb)
            target = joint + V(.19f + .96f * (1 - close), -.72f, .61f);
        target += V((1 - close) * f * .18f, -10.f * (1 - reach), 2.13f * (1 - reach));
        V m = glm::mix(knuckle, target, .54f) + V(.06f * f, .43f, .576f);
        V d = glm::mix(m, target, .55f) + V(.01f, .16f, .21f);
        float w = thumb ? .588f : .48f - .053f * abs(f);
        cone(knuckle, m, w * 1.14f, w, SKIN, 13);
        cone(m, d, w, .92f * w, SKIN, 13);
        cone(d, target, .92f * w, .89f * w, SKIN, 13);
        ball(knuckle, V(w * 1.14f), SKIN, 12);
        ball(m, V(w), SKIN, 12);
        ball(d, V(.92f * w), SKIN, 12);
        ball(target, V(w * .904f), SKIN, 13);
        V nail = target + normalize(d - target) * .25f + V(0, 0, w * .768f);
        ball(nail, V(.59f * w, .83f * w, .157f * w), LINEN, 10);
    }
}

void token(int mark, float u) {
    bool child = mark == 16, ship = mark == 50;
    float lift = child ? ramp((u - 6.98f) / .81f) : 0;
    V p(ship ? 14.66f : child ? -9.66f : -11.84f, .23f, table + .108f);
    p += V(-2.8f, -8.54f, 4.4f) * lift;
    Scope s(p);
    rotate((ship ? .19f : child ? -.16f : .087f) - .42f * lift, Z);
    rotate(.47f * lift, X);
    if (child)
        hand(u, V(0));
    Scope q(V(0), 0, 2.91f);
    if (!ship) {
        Scope left(child ? V(0) : -.006f * X);
        tally::half(true);
    }
    if (!child) {
        Scope right(ship ? V(0) : .006f * X);
        tally::half(false);
    }
}

// Pen strokes were drawn specifically for Anne. The quill advances by arc
// length, with light hairlines on the upstroke and a broader downstroke.
using P = glm::vec2;
struct Writing {
    struct Segment {
        P a, b;
        float start, length;
        bool lifted;
    };
    std::vector<Segment> lines;
    float extent = 0;
    void add(P a, P b, bool raised) {
        float d = length(a - b);
        if (d < .00001f)
            return;
        lines.push_back({a, b, extent, d, raised});
        extent += d;
    }
    void path(std::initializer_list<P> pts) {
        const auto p = pts.begin();
        if (!lines.empty())
            add(lines.back().b, *p, true);
        P a = *p;
        for (size_t i = 0; i + 1 < pts.size(); i++) {
            P b = p[i], c = p[i + 1], v = i ? p[i - 1] : b, w = i + 2 < pts.size() ? p[i + 2] : c;
            for (int k = 1; k <= 8; k++) {
                float f = k / 8.f;
                P q = b + .5f * f *
                              ((c - v) + f * (2.f * v - 5.f * b + 4.f * c - w + f * (3.f * (b - c) + w - v)));
                add(a, q, false);
                a = q;
            }
        }
    }
    Writing() {
        // Home
        path({{.04, .77},
              {.27, 1.02},
              {.68, 1.07},
              {.36, .12},
              {.07, -.03},
              {.15, .11},
              {.74, .5},
              {1.37, .61}});
        path({{1.66, 1.11}, {1.46, .89}, {1.12, -.02}, {1.45, .23}, {1.79, .55}, {2, .57},     {1.71, .48},
              {1.58, .18},  {1.71, .01}, {1.99, .17},  {2.09, .53}, {1.92, .57}, {2.16, .36},  {2.49, .57},
              {2.28, .02},  {2.67, .49}, {2.86, .57},  {2.72, .03}, {3.15, .52}, {3.32, .48},  {3.21, .03},
              {3.59, .21},  {3.99, .49}, {3.87, .59},  {3.64, .39}, {3.59, .14}, {3.81, .014}, {4.18, .22}});
        path({{4.62, .32}, {4.66, .37}, {4.71, .31}, {4.66, .26}, {4.62, .32}});
        // Asteria
        path({{5.09, .13}, {5.07, -.02}, {5.35, .12}, {6.17, 1.13}, {6.19, .99}, {5.94, .01}, {6.19, .19}});
        path({{5.23, .35}, {5.86, .39}, {6.21, .44}});
        path({{6.24, .22}, {6.56, .62},  {6.57, .35}, {6.63, .13}, {6.36, .01}, {6.28, .13}, {6.64, .18},
              {7.15, .49}, {7.46, 1.04}, {7.09, .09}, {7.28, .07}, {7.95, .5},  {7.83, .61}, {7.54, .32},
              {7.66, .02}, {8.02, .21},  {8.28, .58}, {8.07, .01}, {8.48, .51}, {8.65, .57}, {8.84, .41},
              {9.04, .58}, {8.88, .04},  {9.29, .26}, {9.62, .58}, {9.86, .48}, {9.56, .58}, {9.25, .18},
              {9.35, .02}, {9.65, .19},  {9.91, .59}, {9.73, .06}, {9.98, .09}, {10.36, .31}});
        path({{9.18, .88}, {9.16, .81}});
        path({{7.69, .69}, {6.91, .65}});
    }
    V draw(float u) const {
        auto pt = [](P v) { return V(-2.22f + .942f * v.x, -1.392f + .925f * v.y, .045f); };
        float now = extent * sat((u - .10f) / 2.18f);
        V point = pt(lines.front().a);
        for (auto &l : lines) {
            float f = sat((now - l.start) / l.length);
            if (f == 0)
                break;
            V a = pt(l.a), b = pt(l.b);
            V d = normalize(b - a);
            point = glm::mix(a, b, f);
            if (l.lifted)
                point += Z * (.23f * sin(PI * f));
            else {
                float width = .016f + .05f * max(0.f, -d.y + .35f * d.x);
                V flank = cross(d, Z) * width;
                V origin = a - .012f * d;
                quad(origin + flank, origin - flank, point - flank, point + flank, WINE);
            }
            if (f < 1)
                break;
        }
        return point;
    }
};
void sign(float u) {
    static const Writing name;
    V p = name.draw(u);
    float leave = ramp((u - 2.28f) / .57f);
    p += V(8, 7, 16) * leave + V(0, 0, .45f) * (1 - ramp(u / .1f));
    if (leave >= 1)
        return;
    V axis = normalize(V(.65f + .042f * cos(t * 8.f), .29f + .083f * sin(t * 4.4f), 1));
    cone(p, p + .27f * axis, .019f, .068f, INK, 10);
    cone(p + .27f * axis, p + 1.34f * axis, .068f, .176f, GOLD, 12);
    cone(p + 1.34f * axis, p + 7.9f * axis, .177f, .255f, WOOD, 12);
    for (int i = 0; i < 4; i++)
        rod(p + (1.37f + .14f * i) * axis, p + (1.44f + .14f * i) * axis, .202f, GOLD, 16);
    cone(p + 7.9f * axis, p + 21.f * axis, .255f, .014f, LINEN, 12);
    V side = normalize(cross(axis, Z));
    for (float s : {-1.f, 1.f}) {
        for (int i = 0; i < 120; i++) {
            float f = i / 120.f;
            V a = p + axis * (7.9f + 13.f * f);
            V b = a + axis * .14f;
            V w = side * (s * 1.34f * sin(f * PI) * (1 + .21f * rnd(i)));
            V wing = w + axis * ((1 - f) * 2.3f);
            quad(a, b, b + wing, a + wing, i % 7 ? WHITE : STONE);
        }
    }
}

void insert(int mark, float u) {
    const float clockTime = ::t;
    ::t = mark + u;
    bool ship = mark == 50, end = mark == 232;
    V target, look;
    float wide;
    if (mark == 16) {
        float a = ramp(u / 3.21f), b = ramp((u - 3.8f) / 2.21f);
        target = glm::mix(V(2.35, 4.33f, 0), V(2.74, .81, 0), a);
        target = glm::mix(target, V(-9.17, .09f, -.56f), b);
        look = V(-5.4f + 7.8f * a - 7.66f * b, -12.7f + 8.f * a + 5.61f * b, 32.f - 2.73f * a - 9.16f * b);
        wide = 40.f + 13.2f * a + 4.f * b;
    } else if (ship) {
        float a = ramp(u / 2.15f), b = ramp((u - 2.6f) / 2.87f);
        target = glm::mix(V(14.76, .84, -.62), V(4.61, 3.48, 0), a);
        target = glm::mix(target, V(2.75, .36, 0), b);
        look = V(7.8f - 11.8f * a, -4.8f - 6.1f * a + 6.f * b, 22.f + 13.f * a - 6.52f * b);
        wide = 54 - 8 * a + 5 * b;
    } else {
        float a = ramp((u - 2.13f) / 1.39f);
        target = glm::mix(V(2.72, -.39, 0), V(-3.87, -2.08, 0), a);
        look = V(3.14f - 8.77f * a, -6.f - 5.f * a, 23.64f + 11.45f * a);
        wide = 50.f - .8f * a;
    }
    camera(target + look, target, wide, 32, 54, 90, {-1, -1, -1});
    float slant = ship ? .054f * sin(1.87f * t) + .061f : .116f - .153f * ramp(u / 4.f);
    roll(end ? -.03f : slant);
    focus = length(look);
    aperture = .81f;
    glare = .34f;
    dusk = ship ? .78f : .072f;
    sun = normalize(ship ? V(.58f + .145f * sin(t * 1.6f), .34f, .8f) : V(-.78f, .24f, .828f));
    lightX = normalize(cross(Y, sun));
    lightY = cross(sun, lightX);
    field(ship);
    if (ship)
        compass();
    else {
        sprig(end);
        inkstand();
    }
    token(mark, u);
    if (end) {
        sign(u);
        Scope last({-11.43, -5.39, table + .096f}, 0, 2.83);
        rotate(.16, Z);
        tally::half(false, true);
    }
    ::t = clockTime;
}
} // namespace ledger
