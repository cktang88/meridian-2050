#include "harbour.hpp"
#include "titles.hpp"
#include "coda.hpp"
#include "battle.hpp"
#include "lenses.hpp"
#include "capital.hpp"
#include "prelude.hpp"
void story(float time) {
    using namespace press;
    t = time;
    model = M(1);
    faces.clear();
    clouds.clear();
    flash = 0;
    solar = {0, 0, -1};
    if (t < 0)
        port::prelude((t + 5) / 5);
    else if (t < 7)
        port::panorama(t / 7, 0);
    else if (t < 12)
        port::market((t - 7) / 5);
    else if (t < 17)
        port::panorama((t - 12) / 5, 1);
    else if (t < 23)
        port::fleet((t - 17) / 6);
    else if (t < 25.3f)
        port::bell((t - 23) / 4);
    else if (t < 27)
        port::alarm((t - 25.3f) / 1.7f);
    else if (t < 67)
        battle::stage(t);
    else if (t < 70.4f)
        port::gift((t - 67) / 3.4f);
    else if (t < 73)
        port::panorama((t - 70.4f) / 2.6f, 2);
    render();
    ocean::finish();
    expose();
    if (!getenv("CLEAN"))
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
