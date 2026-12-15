"""Compare local tone and texture between a capture and its reference. Requires Pillow."""
from argparse import ArgumentParser
from pathlib import Path
from PIL import Image, ImageChops, ImageStat

ROOT = Path(__file__).resolve().parents[2]
PHOTOS = {
    "wide": ROOT / "C70F395E-4B92-4D35-8DB2-4C39760D8BC9.jpg",
    "tight": ROOT / "95A7AA77-B852-4217-B7CE-0AF4E7C965E3.jpg",
}

# Coordinates are measured in the original 1280 x 960 photographs.
REGIONS = {
    "wide": {
        "sky": (0, 0, 300, 150),
        "left verge": (60, 568, 186, 621),
        "asphalt": (38, 820, 780, 958),
        "apron": (1025, 783, 1250, 853),
        "grass": (997, 650, 1254, 705),
        "garage": (1100, 490, 1213, 585),
        "SUV": (832, 540, 1023, 605),
    },
    "tight": {
        "sedan": (370, 734, 677, 926),
        "deck": (381, 758, 634, 784),
        "lamps": (487, 485, 825, 646),
        "road": (52, 667, 225, 907),
        "pole": (843, 23, 869, 866),
        "hedge": (493, 581, 680, 629),
        "maple": (216, 385, 384, 539),
    },
}


def measure(frame, box):
    patch = frame.crop(box)
    rgb = ImageStat.Stat(patch).mean
    lum = patch.convert("L")
    w, h = lum.size
    delta = ImageChops.difference(lum.crop((0, 0, w, h - 1)), lum.crop((0, 1, w, h)))
    rms = ImageStat.Stat(delta).rms[0]
    return " ".join(f"{c:5.1f}" for c in (*rgb, rms))


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("camera", choices=PHOTOS)
    parser.add_argument("capture", type=Path)
    args = parser.parse_args()
    photo = Image.open(PHOTOS[args.camera]).convert("RGB")
    result = Image.open(args.capture).convert("RGB")
    if result.width * photo.height != photo.width * result.height:
        parser.error("Use a 4:3 capture for the calibrated regions.")
    result = result.resize(photo.size, Image.Resampling.LANCZOS)
    print("             Photograph                 Render")
    print("                R     G     B   RMS         R     G     B   RMS")
    for name, box in REGIONS[args.camera].items():
        print(f"{name:12s} {measure(photo, box)}     {measure(result, box)}")


if __name__ == "__main__":
    main()
