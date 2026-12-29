"""Image validation, EXIF/GPS stripping, and thumbnail generation (Celery + direct helper)."""

import io
import logging
from pathlib import Path

from celery import shared_task
from django.conf import settings
from PIL import Image, ImageOps

from .models import Media

logger = logging.getLogger(__name__)

MAGIC_SIGNATURES = {
    "image/jpeg": [b"\xff\xd8\xff"],
    "image/png": [b"\x89PNG\r\n\x1a\n"],
    "image/webp": [b"RIFF"],
    "application/pdf": [b"%PDF-"],
    "video/mp4": [b"ftyp"],
}


def verify_magic_bytes(raw_bytes: bytes, declared_mime: str) -> bool:
    """Verify file header bytes match declared MIME type (never trust extension alone)."""
    sigs = MAGIC_SIGNATURES.get(declared_mime)
    if not sigs:
        return False
    if declared_mime == "video/mp4":
        return len(raw_bytes) >= 12 and raw_bytes[4:8] == b"ftyp"
    if declared_mime == "image/webp":
        return len(raw_bytes) >= 12 and raw_bytes.startswith(b"RIFF") and raw_bytes[8:12] == b"WEBP"
    return any(raw_bytes.startswith(sig) for sig in sigs)


def strip_exif_and_make_thumbnail(raw_bytes: bytes, mime_type: str, max_thumb=(480, 480)) -> tuple[bytes, bytes]:
    """Re-encode an image to strip ALL EXIF/GPS metadata and return (clean_bytes, thumb_bytes)."""
    with Image.open(io.BytesIO(raw_bytes)) as img:
        img = ImageOps.exif_transpose(img)
        if img.mode not in ("RGB", "RGBA"):
            img = img.convert("RGB")

        fmt = "PNG" if mime_type == "image/png" else ("WEBP" if mime_type == "image/webp" else "JPEG")
        clean_buf = io.BytesIO()
        save_kwargs = {"format": fmt}
        if fmt == "JPEG":
            if img.mode == "RGBA":
                img = img.convert("RGB")
            save_kwargs.update({"quality": 90, "optimize": True})
        elif fmt == "WEBP":
            save_kwargs.update({"quality": 88})
        # Re-saving without passing exif= strips ALL EXIF/GPS tags cleanly!
        img.save(clean_buf, **save_kwargs)

        thumb = img.copy()
        thumb.thumbnail(max_thumb)
        if thumb.mode == "RGBA" and fmt == "JPEG":
            thumb = thumb.convert("RGB")
        thumb_buf = io.BytesIO()
        thumb.save(thumb_buf, format="JPEG", quality=82, optimize=True)

        return clean_buf.getvalue(), thumb_buf.getvalue()


@shared_task(bind=True, max_retries=2)
def process_uploaded_media(self, media_id: str) -> str:
    """Quarantine -> magic-byte verify -> strip EXIF/GPS -> thumbnail -> private prefix."""
    import boto3

    media = Media.objects.filter(id=media_id).first()
    if not media:
        return "not_found"

    if not (settings.S3_ACCESS_KEY and settings.S3_SECRET_KEY):
        logger.info("S3 credentials not configured; leaving media %s in PROCESSING.", media_id)
        return "s3_unconfigured"

    s3 = boto3.client(
        "s3",
        endpoint_url=settings.S3_ENDPOINT_URL or None,
        aws_access_key_id=settings.S3_ACCESS_KEY,
        aws_secret_access_key=settings.S3_SECRET_KEY,
        region_name=settings.S3_REGION,
    )
    bucket = settings.S3_BUCKET_NAME
    try:
        obj = s3.get_object(Bucket=bucket, Key=media.object_key)
        raw = obj["Body"].read()

        if not verify_magic_bytes(raw, media.mime_type):
            s3.delete_object(Bucket=bucket, Key=media.object_key)
            media.status = Media.Status.REJECTED
            media.save(update_fields=["status", "updated_at"])
            return "rejected_magic_bytes"

        safe_name = Path(media.object_key).name
        dest_key = f"private/{media.family_id}/{safe_name}"
        thumb_key = ""
        exif_stripped = False

        if media.media_type == Media.MediaType.PHOTO:
            clean_bytes, thumb_bytes = strip_exif_and_make_thumbnail(raw, media.mime_type)
            s3.put_object(
                Bucket=bucket, Key=dest_key, Body=clean_bytes, ContentType=media.mime_type
            )
            thumb_key = f"private/{media.family_id}/thumbs/{safe_name}.jpg"
            s3.put_object(
                Bucket=bucket, Key=thumb_key, Body=thumb_bytes, ContentType="image/jpeg"
            )
            exif_stripped = True
        else:
            s3.put_object(Bucket=bucket, Key=dest_key, Body=raw, ContentType=media.mime_type)

        if media.object_key.startswith("quarantine/"):
            s3.delete_object(Bucket=bucket, Key=media.object_key)

        media.object_key = dest_key
        media.thumbnail_key = thumb_key
        media.status = Media.Status.READY
        media.exif_stripped = exif_stripped
        media.save(
            update_fields=["object_key", "thumbnail_key", "status", "exif_stripped", "updated_at"]
        )
        return "ready"
    except Exception as exc:
        logger.exception("Media processing failed for %s", media_id)
        raise self.retry(exc=exc, countdown=10) from exc
