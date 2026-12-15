"""Report mean absolute sRGB channel differences for MOJO68 review frames."""
import argparse
from pathlib import Path

from PIL import Image, ImageChops, ImageStat


HERE = Path(__file__).resolve().parent
PHOTO = HERE.parents[1] / 'keyboard.jpg'
REGIONS = {
    'Whole': (0, 0, 436, 707),
    'Key area': (0, 159, 328, 568),
    'Top rail': (0, 89, 328, 159),
    'Right rail': (328, 89, 372, 611),
}


def read_rgb(path):
    with Image.open(path) as src:
        return src.convert('RGB')


def measure(reference, path):
    image = read_rgb(path)
    w, h = reference.size
    if image.size == (2*w, h):
        # Comparison sheets place the photograph on the left.
        left = image.crop((0, 0, w, h))
        if max(ImageStat.Stat(ImageChops.difference(left, reference)).mean) > 1:
            raise ValueError(f'{path} does not have the reference on the left')
        image = image.crop((w, 0, 2*w, h))
    if image.size != (w, h):
        raise ValueError(f'{path} must be {w}x{h} or {2*w}x{h}, got {image.size}')
    delta = ImageChops.difference(image, reference)
    return [sum(ImageStat.Stat(delta.crop(box)).mean) / 3 for box in REGIONS.values()]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('files', type=Path, nargs='*', help='Detail captures or comparison sheets')
    args = parser.parse_args()
    paths = args.files or [*(HERE / f'pass{i}.png' for i in range(1, 5)), HERE / 'final.png']
    reference = read_rgb(PHOTO)
    print(f'{"Capture":<20}' + ''.join(f'{name:>12}' for name in REGIONS))
    for path in paths:
        values = measure(reference, path)
        print(f'{path.name:<20}' + ''.join(f'{value:12.2f}' for value in values))


if __name__ == '__main__':
    main()
