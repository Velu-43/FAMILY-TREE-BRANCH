from django.conf import settings
from django.db import models

from apps.core.models import BaseUUIDModel


class Notification(BaseUUIDModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications"
    )
    family_id = models.UUIDField(null=True, blank=True, db_index=True)
    notification_type = models.CharField(max_length=64)
    title = models.CharField(max_length=160)
    payload = models.JSONField(default=dict, blank=True)
    read_at = models.DateTimeField(null=True, blank=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
