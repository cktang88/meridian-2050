#!/usr/bin/env python3
"""Rebuild the film's sculpture header from the three CC0 Poly Haven models."""
import argparse
import hashlib
from pathlib import Path
import subprocess
import sys
from urllib.request import Request, urlopen

TOOLS = Path(__file__).resolve().parent
CREDIT = ('Poly Haven CC0, Lion Head by Tina, Horse Statue 01 and Marble Bust 01 by Rico Cilliers. '
          'See tools/README.md for source URLs')


def prepare(folder, download):
    models = []
    for line in (TOOLS / 'polyhaven.sha256').read_text().splitlines():
        digest, url = line.split()
        if not url.startswith('https://dl.polyhaven.org/file/ph-assets/Models/'):
            raise ValueError('Unexpected asset source')
        name = Path(url).name
        dest = (folder / 'textures' if name.endswith('.jpg') else folder) / name
        if dest.suffix == '.gltf':
            models.append(str(dest))
        if dest.exists():
            data = dest.read_bytes()
        elif download:
            request = Request(url, headers={'User-Agent': 'Sun Gate sculpture converter'})
            with urlopen(request, timeout=45) as response:
                data = response.read()
        else:
            raise SystemExit(f'Missing {dest}. Supply the source files or pass --download.')
        if hashlib.sha256(data).hexdigest() != digest:
            raise SystemExit(f'Unexpected content for {url}. Check the source before updating the hash.')
        if not dest.exists():
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)
    return models


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder', type=Path, help='Local cache for source glTF, binary buffers and images')
    cli.add_argument('-o', '--output', type=Path, required=True, help='Output .hpp path')
    cli.add_argument('--download', action='store_true', help='Download missing files from Poly Haven')
    cli.add_argument('--glb-dir', type=Path, help='Optional colored GLB output directory')
    args = cli.parse_args()
    inputs = prepare(args.folder, args.download)
    subprocess.run([sys.executable, str(TOOLS / 'inkmesh.py'), *inputs, '--name', 'lion', 'horse', 'bust',
                    '--yaw', '0', '90', '0', '--faces', '10500', '--credit', CREDIT, '-o', args.output,
                    *(['--glb-dir', args.glb_dir] if args.glb_dir else [])], check=True)
