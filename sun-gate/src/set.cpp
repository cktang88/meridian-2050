// Export the camera-independent city and the cast to GLB for art direction.
#include "harbour.hpp"
#include "capital.hpp"
#include "doors.hpp"
using namespace press;
using namespace aster;
void send(const char *name) {
    std::cout << name << "\n" << faces.size() << "\n";
    static_assert(sizeof(Face) == 40);
    std::cout.write((const char *)faces.data(), sizeof(Face) * faces.size());
    press::reset();
}
int main(int argc, char **argv) {
    t = 3.4;
    model = M(1);
    if (argc > 1 && std::string(argv[1]) == "cast") {
        {
            Scope q({1.05f, 0, 0});
            guardian(2, 1, 0, 0, 1);
        }
        send("01 - The commander");
        {
            Scope q({-1.05, 0, 0});
            brit::man(2, 3, 0, .1, 0);
        }
        send("02 - Redcoat");
        {
            Scope q({-.07, 0, .45f});
            extras::child(V(0), 0, .76, true);
        }
        send("03 - The child");
        extras::motherEmotion = {.56f, 0, 0, 0, .28f};
        extras::mother({.58, 0, -.63}, .85f, 0, 0, .51f, .13f, 0);
        send("04 - Anne Vale");
        {
            Scope q({-2.12, 0, 0}, -.3f);
            brit::man(3, 3, 3, 0, .37);
        }
        send("05 - The lost officer");
        {
            Scope q({2.28, 0, 0}, .29f);
            guardian(2, 1002, 2, 0, .21f);
        }
        send("06 - The legion");
        {
            Scope q({3.29, 0, 0}, .34f);
            guardian(2, 124, 2, 0, .11f);
        }
        send("07 - The other regiment");
        return 0;
    }
    port::floor(true);
    civ::valley::ground();
    for (int j = -25; j < 25; j++)
        for (int i = 0; i < 16; i++)
            civ::valley::plot(-70 - i * 50, -2, j * 60, 50, 60, NAVY);
    send("01 - Aegean, quays, river and hills");
    civ::lod = 2;
    civ::gate();
    civ::doors(.55);
    civ::curtain();
    send("02 - Sun Gate and walls");
    civ::aqueduct();
    send("03 - Western aqueduct");
    {
        Scope s;
        scaleBy({1, 1, -1});
        civ::heights();
    }
    send("04 - Sanctuaries");
    {
        Scope s;
        scaleBy({1, 1, -1});
        civ::insulae();
    }
    civ::stoa();
    civ::upperCity();
    civ::promontory();
    civ::colonnades();
    civ::gardens();
    send("05 - Dwellings and stoa");
    civ::market();
    send("06 - Market");
    civ::pedestal();
    {
        Scope q(V(-23, 7, -23), -.56f, 15.8);
        guardian(2, 0, 5, 0, 0);
    }
    send("07 - The guardian");
    port::citycrowd(3.4);
    send("08 - Citizens");
    civ::lod = 1;
    civ::valley::districts();
    civ::valley::precincts();
    civ::valley::strand();
    send("09 - Districts");
    civ::valley::arena();
    send("10 - Amphitheatre");
    civ::valley::circus();
    send("11 - Circus");
    civ::valley::forum();
    send("12 - Forum");
    civ::valley::citadel();
    send("13 - Citadel");
    civ::valley::watercourse();
    send("14 - Imperial aqueduct");
    for (int i = -18; i < 14; i++) {
        Scope q(V(-61 - 38 * rnd(i), -2, i * 37.f + 7), i * 4.3f);
        sea::merchant();
    }
    send("15 - Merchant fleet");
    for (int i = -3; i < 4; i++) {
        Scope q(V(-292 - 51 * abs(i), -2, i * 94.f), i * .051);
        sea::ship(i ? 1 : 2);
    }
    send("16 - The lost fleet");
}
