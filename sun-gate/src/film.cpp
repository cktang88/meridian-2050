#include "harbour.hpp"
#include "titles.hpp"
#include "lenses.hpp"
#include "capital.hpp"
#include "prelude.hpp"
#include "doors.hpp"
#include "quiet.hpp"
#include "threshold.hpp"
#include "tempest.hpp"
#include "column.hpp"
#include "dawn.hpp"
#include "collapse.hpp"
#include "flight.hpp"
#include "battle.hpp"
#include "insert.hpp"
#include "line.hpp"
#include "register.hpp"
#include "return.hpp"
#include "struggle.hpp"
#include "decision.hpp"
#include "coda.hpp"
#include "window.hpp"
// Reels above 300 seconds are memory scenes. finish.py interleaves them
// with the continuous action at delivery time. These clocks are independent.
void story(float time) {
    using namespace press;
    t = time;
    model = M(1);
    press::reset();
    clouds.clear();
    flash = aperture = shutter = etch = 0;
    focus = -1;
    glare = 1;
    dusk =
        .90f * ramp((t - 33) / 11) * ramp((64 - t) / 6) + .42f * ramp((t - 65) / 13) * ramp((219 - t) / 16);
    solar = {0, 0, -1};
    extras::childEmotion = extras::motherEmotion = {};
    if (t >= 495 && t < 503)
        battle::discover(t - 495);
    else if (t >= 525 && t < 541)
        home::meeting(t - 525);
    else if (t >= 316 && t < 324)
        ledger::insert(16, t - 316);
    else if (t >= 350 && t < 356)
        ledger::insert(50, t - 350);
    else if (t >= 552 && t < 556)
        ledger::insert(232, t - 552);
    else if (t >= 408 && t < 414)
        counterfoil::pocket(t - 408);
    else if (t < 26)
        dawn::day(t);
    else if (t < 32)
        quiet::cut(t);
    else if (t < 44)
        dawn::omen(t);
    else if (t >= 50 && t < 55.21f)
        window_scene::cut(t - 50);
    else if (t < 58)
        tempest::cut(t);
    else if (t < 62)
        dawn::alarm(t);
    else if (t < 69.5 || t >= 82 && t < 89)
        flight::flee(t);
    else if (t >= 93 && t < 96.5)
        flight::divide(t);
    else if (t >= 69.5 && t < 74)
        collapse::cut(t);
    else if (t >= 74 && t < 82 || t >= 119 && t < 123 || t >= 126 && t < 130)
        column::cut(t);
    else if (t >= 89 && t < 93 || t >= 96.5 && t < 99 || t >= 210 && t < 215)
        threshold::cut(t);
    else if (t >= 99 && t < 108 || t >= 218 && t < 225)
        quiet::cut(t);
    else if (t >= 108 && t < 112)
        battle::watch(t);
    else if (t >= 112 && t < 119)
        battle::parade(t);
    else if (t >= 123 && t < 126)
        battle::breath();
    else if (t >= 130 && t < 145)
        battle::queue(t);
    else if (t >= 145 && t < 155)
        battle::answer();
    else if (t >= 155 && t < 166)
        battle::crash();
    else if (t >= 166 && t < 177)
        battle::stagger();
    else if (t >= 177 && t < 195)
        battle::cross();
    else if (t >= 195 && t < 201)
        battle::silence();
    else if (t >= 201 && t < 210)
        battle::ebb();
    else if (t >= 215 && t < 218)
        coda::passage(t - 215);
    else if (t >= 225 && t < 232)
        coda::breakfast(t - 225);
    else if (t >= 232 && t < 236)
        port::panorama((t - 232) / 4, 2);
    t = time;
    if (t < 236 || t >= 300) {
        render();
        ocean::finish();
        expose();
    } else
        std::fill(output.begin(), output.end(), 0);
    if (t < 300 && !getenv("CLEAN"))
        titles::draw(output.data(), W, H, t);
}
int main(int argc, char **argv) {
    using namespace press;
    if (argc != 3 && argc != 5) {
        fprintf(stderr, "usage: film WIDTH TIME | film WIDTH INCLUSIVE_FIRST EXCLUSIVE_LAST FPS\n");
        return 1;
    }
    int width = atoi(argv[1]);
    if (width < 320 || width > 8192 || width % 16 != 0 || (argc == 5 && atoi(argv[4]) <= 0)) {
        fprintf(stderr, "Width must be a multiple of 16 between 320 and 8192. Use a positive frame rate.\n");
        return 1;
    }
    setup(width);
    int start = argc == 5 ? atoi(argv[2]) : 0, stop = argc == 5 ? atoi(argv[3]) : 1;
    for (int i = start; i < stop; i++) {
        double st = clock();
        story(argc == 3 ? atof(argv[2]) : i / float(atoi(argv[4])));
        if (argc == 3)
            printf("P6\n%d %d\n255\n", W, H);
        if (argc == 3 || i % 24 == 0)
            fprintf(stderr, "%6.2fs   %7zu triangles   %.3fs CPU\n", t, faces.size(),
                    (clock() - st) / CLOCKS_PER_SEC);
        if (fwrite(output.data(), 1, output.size(), stdout) != output.size())
            return 2;
    }
}
