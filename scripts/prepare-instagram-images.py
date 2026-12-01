import hashlib
import io
import json
import sys
from pathlib import Path

from PIL import Image, ImageOps
from pillow_heif import register_heif_opener


def jpeg_bytes(source):
    # Some HEIC originals need a prepared JPEG to decode reliably.
    prepared = Path(source.with_suffix(".browser.jpg").name)
    if source.suffix.lower() == ".heic" and prepared.is_file():
        source = prepared
    original = source.read_bytes()
    with Image.open(io.BytesIO(original)) as image:
        image.load()
        if image.format == "JPEG" and image.mode == "RGB" and image.getexif().get(274, 1) == 1:
            return original, True
        rgb = ImageOps.exif_transpose(image).convert("RGB")
        output = io.BytesIO()
        settings = {"quality": 90, "optimize": True}
        if image.info.get("icc_profile"):
            settings["icc_profile"] = image.info["icc_profile"]
        rgb.save(output, format="JPEG", **settings)
        return output.getvalue(), False


def publish_local_images(urls):
    register_heif_opener()
    public = Path("public").resolve()
    photos = public / "photos"
    published = {}
    for url in urls:
        source = (public / url).resolve()
        if not source.is_relative_to(photos):
            raise ValueError(f"Instagram image is outside photos: {url}")
        jpeg, already_compatible = jpeg_bytes(source)
        if already_compatible and source.suffix.lower() in {".jpg", ".jpeg"}:
            published[url] = url
            continue
        if source.suffix.lower() == ".heic":
            # Keep URLs used by the previous published story working during refresh.
            output = photos / source.with_suffix(".browser.jpg").name
        else:
            digest = hashlib.sha256(jpeg).hexdigest()[:16]
            output = photos / f"ig-image-{digest}.jpg"
        output.write_bytes(jpeg)
        published[url] = f"./photos/{output.name}"
    return published


if __name__ == "__main__":
    json.dump(publish_local_images(json.load(sys.stdin)), sys.stdout)
