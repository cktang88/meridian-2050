"""Terrain albedo, occlusion margins and silhouettes for the extended frustum."""
import cv2 as cv
import numpy as np
from bake import H, W, PHOTO, texture, ridge, smooth

rng = np.random.default_rng(719)
TOP = 2400
N = 3072
M = H-TOP


def noise(h, w, scale):
    return cv.resize(rng.standard_normal((max(2, round(h/scale)), max(2, round(w/scale)))).astype('f'),
                     (w, h), interpolation=cv.INTER_CUBIC)


def fBm(h, w, amp):
    return sum(strength*noise(h, w, period) for period, strength in amp)


def forest(shape, line, count, size):
    # Branched conifers break the ridge silhouette below a pixel at wide angles.
    canopy = np.zeros(shape, 'f')
    for _ in range(count):
        u = rng.integers(0, shape[1])
        v = int(line[u])
        height = int(rng.uniform(.18, 1.25)*size*(.73+.27*np.sin(u*.023)))
        dx = rng.uniform(-.07, .07)*height
        width = height*rng.uniform(.07, .2)
        tint = rng.uniform(.56, 1.)
        cv.line(canopy, (u, v+8), (u+int(dx), v-height), tint, 1+height//80)
        for j in range(height//2):
            t = rng.uniform(0., .9)
            x = int(u+dx*(1-t))
            y = int(v-height*(1-t))
            r = (1 if j%2 else -1) * width * (t+.04)**.6 * rng.uniform(.36, 1)
            cv.line(canopy, (x, y), (x+int(r), y+int(.23*abs(r)+rng.uniform(-1, 2))), tint, 1+height//43)
    return canopy


def slopes(left, horizon):
    # Extrapolate two new ridgelines. Remap small granite and canopy samples,
    # never the central dome. Coordinates run outwards from the photo edge.
    y, x = np.mgrid[TOP:H, 0:N].astype('f')
    x *= (H*1.5-W/2)/N
    if left:
        heights = [2993, 2937, 2958, 2890, 2830, 2900, 2940, 2820, 2680, 2760, 2880]
    else:
        heights = [3035, 3045, 2955, 2940, 2840, 2860, 2960, 3010, 2910, 2760, 2850]
    ridge_y = np.interp(x[0], [0, 220, 640, 960, 1380, 1910, 2200, 2980, 3470, 3980, 4800], heights)
    edge = smooth(x[0]/200)
    ridge_y += fBm(1, N, [(201, 32), (65, 11), (22, 5), (8, 3), (2, 2)])[0]*edge
    ridge_y += (horizon-ridge_y[0])*(1-edge)
    z = (y-ridge_y).astype('f')
    rock = fBm(M, N, [(265, 1), (135, .65), (40, .24), (14, .1), (5, .06), (2, .04)])
    dx = fBm(M, N, [(370, 104), (70, 16), (14, 3)])
    dy = fBm(M, N, [(275, 60), (77, 23), (19, 5), (3, .8)])
    # Granite bedding and lighting vary continuously in world space.
    def fold(q, size):
        return np.abs((q+size)%(2*size)-size)
    def sample(u, v):
        return cv.remap(PHOTO, u.astype('f'), v.astype('f'), cv.INTER_LINEAR,
                        borderMode=cv.BORDER_REFLECT_101).astype('f')
    # Overlap irregular samples with a raised-cosine window. Avoid mirror
    # symmetries on the exposed granite at the edge of a wide monitor.
    def material(xmin, xmax, ymin, ymax):
        out = np.zeros((M, N, 3), 'f')
        side, step = 420, 210
        for iy in range(-step, M, step):
            for ix in range(-step, N, step):
                rect = np.s_[max(iy,0):iy+side,max(ix,0):ix+side]
                scale = rng.uniform(.7,.97)
                du = x[rect]*(N/(H*1.5-W/2))-ix
                dv = y[rect]-TOP-iy
                s = rng.integers(xmin, int(xmax-side*scale))
                t = rng.integers(ymin, int(ymax-side*scale))
                patch = sample(s+(du+dx[rect]*.21)*scale, t+(dv+dy[rect]*.18)*scale)
                weight = np.sin(du*np.pi/side)*np.sin(dv*np.pi/side)
                out[rect] += patch*(weight*weight)[...,None]
        return out
    stone = material(15, 990, 3220, 3700)
    warm = material(1160, 2260, 3550, 4080)
    flanks = np.exp(-z.clip(0)/434)
    shade = np.clip(.84+.11*rock+.07*noise(M, N, 62)-z/4600, .59, 1.07)
    ground = (.8*stone+.2*warm) * shade[..., None]
    ground += flanks[..., None]*np.array([9, 8, 17])
    alpha = np.clip(z+1, 0, 1)
    trees = forest((M, N), ridge_y-TOP+5, 1920, 14 if left else 34)
    trees *= smooth(x/22)
    ground = ground*(1-trees[..., None])+np.array([32, 21, 39])*trees[..., None]
    alpha = np.maximum(alpha, np.minimum(1, trees*1.54))
    # Foreshorten the nearer outcrops with three overlapping wooded spurs.
    for i in range(3):
        rise = np.sin(x[0]*.0031+1.85*i+2*left)*150
        crest = 3300+rise+i*228+fBm(1, N, [(188,65), (52,16), (15,6), (3,2)])[0]
        crest = np.maximum(crest, ridge_y+55)
        stand = forest((M,N), crest-TOP+17, 1400-310*i, 55+36*i)
        r = (y-crest).astype('f')
        tint = np.array([26, 18, 33]) * (1-.23*i)
        base = tint + (stone-50)*.26
        rockface = .57*warm+.43*stone if (i==1) != left else stone
        granite = smooth((r-46)/107)*smooth(.54+rock*.44+noise(M,N,63)*.16)
        base += (rockface*(.8-i*.145)-base)*granite[...,None]
        take = np.maximum(stand, np.clip(r,0,1))*smooth(x/338)
        base += (tint*.74-base)*stand[...,None]
        ground += (base-ground)*take[...,None]
    # Sparse trees rooted in cracks, with rock grain matching the central exposure.
    for j in range(6):
        trace = ridge_y-TOP + 126 + j*128 + 47*noise(1,N,125)[0]
        saplings = forest((M,N), trace, 270, 28+9*j)
        thickets = smooth(.38+noise(1,N,62)) * saplings
        ground += (np.array([15,11,19])-ground)*thickets[...,None]
    ground += (noise(M,N,1)*4.8)[...,None]
    t = smooth((x-5)/400)**.69
    refx = fold(.75*x+dx*t*.34, 420)
    refy = np.maximum(y+(horizon-ridge_y)+refx*(.6 if left else .11), horizon+3)
    match = sample(refx if left else W-1-refx, refy)
    match[match[...,0] > 152] = [60, 33, 55]
    ground += (match-ground)*(1-t[...,None])
    return np.dstack([ground, 255*alpha])


def relief():
    mask, horizon = ridge()
    for side, name in [(True, 'west'), (False, 'east')]:
        wing = slopes(side, horizon[0 if side else -1])
        texture(name+'.webp', wing[:, ::-1] if side else wing, 88)
    # Split the nearer stand of pines and the diagonal slab from the valley.
    y, x = np.mgrid[TOP:H, :W].astype('f')
    line = np.interp(x, [0, 180, 400, 630, 900, 1040, 1200, 1420, 1680, 1980, 2280, 2570, 2730],
                     [3810, 3780, 3840, 3750, 3697, 3735, 3623, 3530, 3410, 3370, 3310, 3230, 3170])
    rgb = PHOTO[TOP:].astype('f')
    canopy = (1-smooth((rgb[:, :, 0]-20)/31))*smooth((y-line+190)/80)
    near = np.maximum(canopy, smooth((y-line+8)/13))
    near *= smooth(np.minimum(x, W-x)/155)
    # Extend material behind the cut for newly visible pixels. Project the
    # original colour back where a feathered edge is shared by both meshes.
    back = cv.remap(rgb, x, (line-TOP-8-np.minimum(np.abs(y-line)*.57, np.maximum(0, line-horizon-20))).astype('f'),
                    cv.INTER_LINEAR, borderMode=cv.BORDER_REFLECT_101)
    inside = cv.erode(near.astype('f'), np.ones((7, 7), np.uint8))
    far = rgb+(back-rgb)*inside[..., None]
    texture('valley.webp', np.dstack([far, mask[TOP:]*255]))
    texture('pines.webp', np.dstack([rgb, near*255])[-1120:])


if __name__ == '__main__':
    relief()
