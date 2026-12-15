#define TRIUMPH 1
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
#include "triumph_title.hpp"
#include "occupation.hpp"
#include "rout.hpp"
#include "chiefs.hpp"
#include "quay.hpp"
#include "kneel.hpp"
#include "spill.hpp"
#include "rivals.hpp"
#include "channel.hpp"
#include "wreath.hpp"
#include "extraction.hpp"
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

    if (t >= 880 && t < 884) {
        std::fill(output.begin(), output.end(), 0);
        triumph_titles::draw(output.data(), W, H, t - 880.f);
        return;
    }
    if (t >= 0 && t < 16)
        dawn::day(t);
    else if (t >= 32 && t < 44)
        dawn::omen(t);
    else if (t >= 44 && t < 58)
        tempest::cut(t);
    else if (t >= 58 && t < 62)
        dawn::alarm(t);
    else if (t >= 70 && t < 74)
        collapse::cut(t);
    else if ((t >= 74 && t < 82) || (t >= 119 && t < 123) || (t >= 126 && t < 129))
        column::cut(t);
    else if (t >= 112 && t < 119)
        battle::parade(t);
    else if (t >= 145 && t < 155)
        battle::answer();
    else if (t >= 155 && t < 156.44)
        battle::crash();
    else if (t >= 156.44 && t < 158.78)
        quay::buckle(t);
    else if (t >= 158.78 && t < 166)
        rout::standard(t);
    else if (t >= 177 && t < 186)
        rout::drum(t);
    else if (t >= 779 && t < 795) {
        dusk = .56f;
        occupy::cut(t - 779);
    } else if ((t >= 708 && t < 730) || (t >= 758 && t < 762))
        quay::cut(t - 600);
    else if (t >= 751 && t < 758) {
        dusk = .45f;
        spill::cut(t - 751);
    } else if (t >= 616 && t < 634)
        rivals::cut(t - 616);
    else if (t >= 634 && t < 644)
        channel::departing(t - 600);
    else if (t >= 674 && t < 682)
        channel::orders(t - 600);
    else if (t >= 771 && t < 779) {
        dusk = .47;
        bridge::cut(t - 771);
    } else if (t >= 795 && t < 825)
        channel::relief(t - 600);
    else if (t >= 825 && t < 837)
        channel::carry(t - 600);
    else if (t >= 837 && t < 852)
        channel::last(t - 600);
    else if (t >= 852 && t < 870) {
        dusk = .46f;
        wreath::cut(t - 852);
    } else if (t >= 870 && t < 880)
        channel::procession(t - 600);
    else {
        fprintf(stderr, "Unassigned shooting time %f\n", t);
        exit(1);
    }
    t = time;
    render();
    ocean::finish();
    expose();
}
int main(int argc, char **argv) {
    using namespace press;
    if (argc != 3 && argc != 5) {
        fprintf(stderr, "usage: triumph WIDTH TIME | triumph WIDTH INCLUSIVE_FIRST EXCLUSIVE_LAST FPS\n");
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
