import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parent
PUBLIC = ROOT / "public"
RESAMPLE = Image.Resampling.LANCZOS
CELL = 216


def save_atlas(image, name):
    # The upper panel stores color and the lower panel stores opacity.
    width, height = image.size
    packed = Image.new("RGB", (width, 2 * height))
    packed.paste(image.convert("RGB"), (0, 0))
    packed.paste(image.getchannel("A").convert("RGB"), (0, height))
    packed.save(PUBLIC / name, quality=86, optimize=True, subsampling=2)


frame_data = (ROOT / "src" / "frameData.ts").read_text(encoding="utf-8")
frames = json.loads(frame_data.split("=", 1)[1].strip().removesuffix(";"))
portraits = Image.new("RGBA", (5 * CELL, 2 * CELL))
for look in range(1, 11):
    name = "lan-acts" if look == 1 else f"role-{look}"
    with Image.open(PUBLIC / f"{name}.webp") as source:
        artwork = source.convert("RGBA")
    crop = (24, 5, 302, 312) if look == 1 else frames[str(look)][0][:4]
    portrait = artwork.crop(crop)
    portrait.thumbnail((194, 186), RESAMPLE)
    col, row = (look - 1) % 5, (look - 1) // 5
    portraits.paste(portrait, (col * CELL + (CELL - portrait.width) // 2, row * CELL + 204 - portrait.height))
    artwork.thumbnail((836, 936), RESAMPLE)
    save_atlas(artwork, f"{name}-color.jpg")

with Image.open(PUBLIC / "lan-walk.webp") as source:
    artwork = source.convert("RGBA")
    artwork.thumbnail((836, 936), RESAMPLE)
    save_atlas(artwork, "lan-walk-color.jpg")

save_atlas(portraits, "closet-portraits.jpg")
