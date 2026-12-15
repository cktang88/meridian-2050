"""Calibrate the WebGL scene from the 2730 x 4096 exposure on main."""
from pathlib import Path
import cv2 as cv
import numpy as np
from scipy.ndimage import zoom

OUT = Path(__file__).resolve().parents[1] / "assets"
PHOTO = cv.imread(str(OUT.parents[1] / "stars.jpg"), cv.IMREAD_COLOR)[:, :, ::-1].copy()
H, W = PHOTO.shape[:2]
assert (W, H) == (2730, 4096)
SKY = 3200
rng = np.random.default_rng(2050)


def smooth(t):
    t = np.clip(t, 0, 1)
    return t*t*(3-2*t)


def blur(a, sigma):
    return cv.GaussianBlur(a, (0, 0), sigma)


def texture(name, data, quality=95):
    ext = Path(name).suffix
    flags = [cv.IMWRITE_WEBP_QUALITY, quality] if ext == '.webp' else [cv.IMWRITE_PNG_COMPRESSION, 5]
    rgb = np.clip(data+.5, 0, 255).astype(np.uint8)
    if rgb.ndim == 3:
        rgb = cv.cvtColor(rgb, cv.COLOR_RGBA2BGRA if rgb.shape[2] == 4 else cv.COLOR_RGB2BGR)
    assert cv.imwrite(str(OUT/name), rgb, flags)


def ridge():
    # Strong red discontinuity at the skyline. Preserve the gaps between needles.
    a = PHOTO[2980:3180, :, 0].astype('float32')
    sky = np.clip((a-93)/54, 0, 1)
    height = (sky < .34).argmax(0)
    row = np.arange(len(a))[:, None]
    mask = np.ones((H, W), np.float32)
    mask[:2980] = 0
    mask[2980:3180] = np.where(row > height+36, 1, np.where(row < height, 0, 1-sky))
    return mask, height+2980


def photometry():
    _, boundary = ridge()
    row, col = np.indices((SKY, W))
    # Bleed sky behind the granite silhouettes. This margin is revealed on a dolly.
    fall = np.maximum(row-boundary+5, 0)
    image = PHOTO[row-fall-(fall//5), col].astype('float32')
    lum = cv.cvtColor(image, cv.COLOR_RGB2GRAY)
    high = lum - blur(lum, 3.5)
    maxima = (high == cv.dilate(high, np.ones((5, 5), np.uint8))) & (high > 16)
    maxima &= (row < boundary-5) & (row > 2) & (col > 2) & (col < W-3)
    y, x = np.where(maxima)
    # Local continuum and flux in a 5x5 aperture, masked by an elliptical window.
    bg = cv.medianBlur(image.astype(np.uint8), 9).astype('float32')
    l0 = cv.cvtColor(bg, cv.COLOR_RGB2GRAY)
    dy, dx = np.mgrid[-2:3, -2:3].reshape(2, 25, 1)
    u, v = x+dx, y+dy
    window = np.exp(-.5*((dx/1.75)**4+(dy/1.5)**4))
    light = np.maximum(lum[v, u]-l0[v, u], 0) * window
    flux = np.maximum(light.sum(0), 1)
    def centroid(delta):
        return (light * delta).sum(0)/flux
    # Compact cores sit above wider, often slightly blue halation.
    cx, cy = centroid(dx), centroid(dy)
    r2 = ((dx-cx)/1.13)**2 + ((dy-cy)*1.13)**2
    sigma = np.sqrt(centroid(r2)*.59).clip(.55, 1.22)
    mask = np.zeros_like(high)
    mask[v, u] = np.maximum(mask[v, u], np.clip(1.65-r2/(5.5*sigma**2), 0, 1))
    removed = np.maximum(image-bg, 0) * mask[:, :, None]
    colors = removed[v, u].sum(0) / (2*np.pi*sigma**2)[:, None]
    # Store position at 1/16 px, measured PSF width and peak RGB (8 bytes/star).
    packed = np.zeros((len(x), 8), np.uint8)
    packed[:, :4] = np.round(np.stack([x+.5+cx, y+.5+cy], 1)*16).astype('<u2').view('u1')
    packed[:, 4] = np.round(180*sigma)
    packed[:, 5:] = np.round(colors*.65).clip(0, 255)
    packed.tofile(OUT/'catalog.bin')
    print(len(x), 'sources, median width', np.median(sigma), flush=True)
    diffuse = image-removed
    texture('light.webp', diffuse, 96)
    return diffuse


def airglow(diffuse):
    # Angular sky colour beyond the original lens. Sample robust edge profiles
    # below the unresolved star population, then extrapolate twilight laterally.
    y, x = np.mgrid[-.56:1:960j, -1.55:1.55:1600j].astype('float32')
    profiles = []
    for strip in (diffuse[:, :135], diffuse[:, -135:]):
        profile = np.percentile(strip, 42, axis=1).astype('float32')
        profile = cv.GaussianBlur(profile, (1, 0), 14)
        profiles.append(profile)
    side = smooth(.5+x*1.55)
    extra = np.maximum(abs(x)-W/(2*H), 0)
    haze = smooth((y-.44)/.29)
    lift = extra * (.028*np.cos(x*6)+.014*np.sin(x*13))*haze
    index = ((y+lift)*H).astype(int).clip(0, SKY-1)
    left, right = profiles
    sky = left[index]*(1-side[:, :, None])+right[index]*side[:, :, None]
    # Retain a dark sky far from the two light domes at the horizon.
    intensity = (1-.48*smooth(extra/.73)) * (.45+.55*smooth((y+.35)/.41))
    sky *= intensity[:, :, None]
    sky += np.array([2., 3., 12.])*smooth((extra-.02)/.44)[:, :, None]
    for frequency in (5, 11, 24, 49, 105, 218):
        noise = cv.resize(rng.standard_normal((frequency, frequency*2)).astype('f'), x.shape[::-1],
                          interpolation=cv.INTER_CUBIC)
        sky += (noise*10/frequency**.44*smooth(extra/.18))[:, :, None]
    texture("air.webp", sky, 97)


def medium(diffuse):
    # Frustum voxels are indexed by original ray and axial distance. At z=1
    # the voxel width is ~0.0026 in units of the distance to the Galactic bulge.
    d, h, w = 64, 304, 256
    z, y, x = np.ogrid[:d, :h, :w]
    z = ((z+.5)/d).astype('float32')
    thumb = cv.resize(diffuse, (w, h), interpolation=cv.INTER_AREA)
    l = cv.cvtColor(thumb, cv.COLOR_RGB2GRAY)
    envelope = smooth(1.31-abs(x-w*.49)/(w*.34)) * smooth((h*.91-y)/(h*.28))
    # Estimate optical depth from local deficits against a smoothed neighbourhood.
    shadow = blur(cv.dilate(l, cv.getStructuringElement(cv.MORPH_ELLIPSE, (29, 29))), 6)
    tau = np.clip(np.log((shadow+13)/(l+13))*1.55+.08, 0, 1.48)*envelope
    def fbm():
        out = np.zeros((d, h, w), np.float32)
        for i in (1, 2, 4, 8, 16):
            size = (4*i, 12*i, 10*i)
            noise = rng.standard_normal(size).astype('float32')
            out += zoom(noise, np.divide(out.shape, size), order=1) / i**.46
        return out
    eddy, clump = fbm(), fbm()
    def bell(r, width):
        return np.exp(-.5*(r/width)**2)
    # Build turbulent extinction and source fields with independent structure.
    dust = (bell(z-.27-.054*eddy, .095) + .58*bell(z-.54, .12))*np.exp(1.23*clump)
    extinction = dust / dust.sum(0) * tau
    emit = (.32*bell(z-.55-.065*clump, .09) + bell(z-.86, .116)) * np.exp(1.07*eddy)
    # Reconstruct nearby emission regions, including the Lagoon and the Trifid.
    for px, py, radius, distance in [(1355,1455,52,.2), (1424,1371,29,.193),
                                     (1331,711,42,.212), (1445,546,38,.269)]:
        r = np.hypot((x+.5)*W/w-px, (y+.5)*SKY/h-py)
        mix = bell(r, radius).astype('f')
        emit = emit*(1-.22*mix) + mix*1.35*bell(z-distance-.012*eddy, .023)*np.exp(.86*clump)
    # Invert the same front-to-back transport equation used in volumeStep.
    # The integrated light on each measured ray must equal its photograph.
    T = np.exp(-extinction.cumsum(0)+.5*extinction)
    emit /= np.maximum((emit*T).sum(0), 1e-8)
    # Quantize the square roots for precision at low densities. Tile z slices
    # on an 8 x 8 grid for portable decoding by browser image loaders.
    voxels = np.stack([np.sqrt(emit), np.sqrt(extinction), T], 3).astype('float32')
    atlas = voxels.reshape(8, 8, h, w, 3).transpose(0, 2, 1, 3, 4).reshape(8*h, 8*w, 3)
    texture("medium.png", 255*atlas)
    print('volume', d*h*w, 'voxels', flush=True)


if __name__ == '__main__':
    diffuse = photometry()
    airglow(diffuse)
    medium(diffuse)
