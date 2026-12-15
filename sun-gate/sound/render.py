"""Render the complete 83-second score and sound design."""

from pathlib import Path
from sys import argv
from samples import fetch
from score import score, sunrise, gift
from coast import locations, closeups
from stage import export

if __name__ == "__main__":
    result = Path(argv[1] if len(argv) > 1 else "extended.wav")
    print("Verifying orchestral notes", flush=True)
    fetch()
    print("Recording the score", flush=True)
    score()
    print("Building location sound", flush=True)
    locations()
    sunrise()
    gift()
    closeups()
    print("Mixing", flush=True)
    export(result)
