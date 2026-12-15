// Cosine-weighted, one-bounce diffuse transport. Run after primary visibility.
// Mesh topology is shared with the press. A joint bilateral filter reconstructs
// indirect illumination without smoothing the edges of the inked geometry.
#include <embree4/rtcore.h>
namespace press {
struct Probe {
    V E;
    float d;
    V n;
};
std::vector<Probe> grid;
constexpr int step = 5;
int columns, rows;
V normalAt(int f) {
    auto &a = faces[f];
    V N = cross(a.b - a.a, a.c - a.a);
    return N * (glm::inversesqrt(max(1.e-22f, dot(N, N))) * (dot(eye - a.a, N) < 0 ? -1 : 1));
}
float visibility(V p) {
    V l = light(p);
    int x = round(l.x), y = round(l.y);
    if (x < 0 || y < 0 || x >= S || y >= S)
        return 1;
    return shadow[y * S + x] > l.z + 1.55f / shadowScale ? .14f : 1.f;
}
void gather() {
    if (!faces.size())
        return;
    static RTCDevice device = rtcNewDevice("threads=1");
    RTCScene sc = rtcNewScene(device);
    rtcSetSceneBuildQuality(sc, RTC_BUILD_QUALITY_LOW);
    RTCGeometry geo = rtcNewGeometry(device, RTC_GEOMETRY_TYPE_TRIANGLE);
    auto points = (V *)rtcSetNewGeometryBuffer(geo, RTC_BUFFER_TYPE_VERTEX, 0, RTC_FORMAT_FLOAT3, sizeof(V),
                                               faces.size() * 3);
    auto ids = (unsigned *)rtcSetNewGeometryBuffer(geo, RTC_BUFFER_TYPE_INDEX, 0, RTC_FORMAT_UINT3, 12,
                                                   faces.size());
    for (int f = 0; f < (int)faces.size(); f++) {
        auto &face = faces[f];
        points[3 * f] = face.a;
        points[3 * f + 1] = face.b;
        points[3 * f + 2] = face.c;
        for (int j = 0; j < 3; j++)
            ids[3 * f + j] = 3 * f + j;
    }
    rtcCommitGeometry(geo);
    rtcAttachGeometry(sc, geo);
    rtcReleaseGeometry(geo);
    rtcCommitScene(sc);
    columns = (W + step - 1) / step;
    rows = (H + step - 1) / step;
    grid.resize(columns * rows);
    int samples = W >= 1200 ? 8 : 5;
    for (int gy = 0; gy < rows; gy++)
        for (int gx = 0; gx < columns; gx++) {
            int x = gx * step, y = gy * step, k = y * W + x;
            Probe &pr = grid[gy * columns + gx];
            pr.d = depth[k];
            pr.E = V(0);
            pr.n = V(0);
            if (pr.d == 0)
                continue;
            float range = 1 / pr.d;
            V N = pr.n = normalAt(surface[k]),
              A = normalize(cross(N, abs(N.y) > .96f ? V(1, 0, 0) : V(0, 1, 0))), B = cross(N, A);
            V position = eye + (dir + right * ((x - W * .5f) / focal) - up * ((y - H * .5f) / focal)) * range;
            position += N * (.00022f * range + .0002f);
            float off = TAU * rnd(k + 901);
            for (int j = 0; j < samples; j++) {
                float r = (j + .5f) / samples, u = j * 2.39996f + off;
                V v = A * (cos(u) * sqrt(r)) + B * (sin(u) * sqrt(r)) + N * sqrt(1 - r);
                RTCRayHit rh{};
                rh.ray = {position.x, position.y, position.z, .00016f * range,           v.x,
                          v.y,        v.z,        0,          min(125.f, range * 1.35f), ~0u,
                          0,          0};
                rh.hit.geomID = RTC_INVALID_GEOMETRY_ID;
                rtcIntersect1(sc, &rh);
                V L = V(.83, .93, 1.1) * (.73f + .45f * v.y);
                if (rh.hit.geomID != RTC_INVALID_GEOMETRY_ID) {
                    int other = rh.hit.primID;
                    V hit = position + v * rh.ray.tfar;
                    V n = normalize(V(rh.hit.Ng_x, rh.hit.Ng_y, rh.hit.Ng_z));
                    if (dot(n, v) > 0)
                        n = -n;
                    V albedo = inks[faces[other].ink].lit / 255.f;
                    L = albedo * V(1.52, 1.23, .94) * (.10f + visibility(hit) * max(0.f, dot(sun, n))) *
                        min(1.f, rh.ray.tfar * 60.f / range + .22f);
                }
                pr.E += L;
            }
            pr.E /= samples;
        }
    rtcReleaseScene(sc);
}
V indirect(int x, int y, float z, int f) {
    V sum(0);
    float weights = 0;
    V n = normalAt(f);
    int ax = (x + step / 2) / step, ay = (y + step / 2) / step;
    for (int j = max(0, ay - 1); j <= min(rows - 1, ay + 1); j++)
        for (int i = max(0, ax - 1); i <= min(columns - 1, ax + 1); i++) {
            auto &p = grid[j * columns + i];
            float dx = x - i * step, dy = y - j * step;
            float d = (p.d - z) * 40 / z;
            float k = max(0.f, dot(p.n, n));
            float w = (.025f + .975f * k * k) / (1.f + .072f * (dx * dx + dy * dy) + d * d);
            weights += w;
            sum += p.E * w;
        }
    return (sum + V(.02)) / (weights + .036f);
}
} // namespace press
