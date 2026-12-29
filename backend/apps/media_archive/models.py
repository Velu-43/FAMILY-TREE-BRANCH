from django.conf import settings
from django.db import models

from apps.core.models import BaseUUIDModel, SoftDeleteModel


class Media(SoftDeleteModel):
    class MediaType(models.TextChoices):
        PHOTO = "PHOTO", "Photo"
        VIDEO = "VIDEO", "Video"
        DOCUMENT = "DOCUMENT", "Document"

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending Upload"
        PROCESSING = "PROCESSING", "Processing"
        READY = "READY", "Ready"
        REJECTED = "REJECTED", "Rejected"

    family = models.ForeignKey("families.Family", on_delete=models.CASCADE, related_name="media_items")
    uploaded_by_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="uploaded_media"
    )
    title = models.CharField(max_length=200, blank=True, default="")
    object_key = models.CharField(max_length=512, unique=True)
    thumbnail_key = models.CharField(max_length=512, blank=True, default="")
    media_type = models.CharField(max_length=16, choices=MediaType.choices, default=MediaType.PHOTO)
    mime_type = models.CharField(max_length=100)
    file_size_bytes = models.PositiveBigIntegerField()
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    visibility = models.CharField(max_length=24, default="FAMILY_ONLY")
    exif_stripped = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_at"]


class MediaTag(BaseUUIDModel):
    media = models.ForeignKey(Media, on_delete=models.CASCADE, related_name="tags")
    member = models.ForeignKey("members.Member", null=True, blank=True, on_delete=models.CASCADE)
    story = models.ForeignKey("content.FamilyStory", null=True, blank=True, on_delete=models.CASCADE)
    event = models.ForeignKey("content.FamilyEvent", null=True, blank=True, on_delete=models.CASCADE)
