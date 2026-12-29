import hashlib
import secrets
from datetime import timedelta

from django.conf import settings
from django.db import models
from django.utils import timezone

from apps.core.models import BaseUUIDModel


class Invitation(BaseUUIDModel):
    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        ACCEPTED = "ACCEPTED", "Accepted"
        REVOKED = "REVOKED", "Revoked"
        EXPIRED = "EXPIRED", "Expired"

    family = models.ForeignKey("families.Family", on_delete=models.CASCADE, related_name="invitations")
    branch = models.ForeignKey(
        "families.FamilyBranch", null=True, blank=True, on_delete=models.SET_NULL
    )
    target_member = models.ForeignKey(
        "members.Member", null=True, blank=True, on_delete=models.SET_NULL
    )
    role = models.ForeignKey("roles.Role", null=True, on_delete=models.SET_NULL)
    token_hash = models.CharField(max_length=64, unique=True, db_index=True)
    invitee_email = models.EmailField(blank=True, default="")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    created_by_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+"
    )
    expires_at = models.DateTimeField()

    @staticmethod
    def generate_token_and_hash() -> tuple[str, str]:
        raw = secrets.token_urlsafe(32)
        return raw, hashlib.sha256(raw.encode("utf-8")).hexdigest()

    @staticmethod
    def hash_token(raw: str) -> str:
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()

    @staticmethod
    def default_expiry():
        return timezone.now() + timedelta(days=7)
