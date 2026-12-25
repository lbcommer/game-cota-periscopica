from pathlib import Path
from PIL import Image

SIZES = {"column": 2048, "fire": 2048, "puff": 1024, "foam": 512}

for name, side in SIZES.items():
    img = Image.frombytes("RGBA", (side, side), Path(f"{name}.rgba").read_bytes())
    img.save(f"../../assets/{name}.webp", quality=90, method=6, exact=True)
