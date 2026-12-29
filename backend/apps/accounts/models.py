import hashlib
import uuid

from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.contrib.auth.models import PermissionsMixin
from django.db import models
from django.utils import timezone

from apps.core.models import BaseUUIDModel


class UserManager(BaseUserManager):
    def create_user(self, email: str, password: str | None = None, **extra_fields):
        if not email:
            raise ValueError("An email address is required.")
        email = self.normalize_email(email).lower()
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email: str, password: str, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_verified", True)
        if not extra_fields.get("is_staff") or not extra_fields.get("is_superuser"):
            raise ValueError("Superuser must have is_staff=True and is_superuser=True.")
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin, BaseUUIDModel):
    email = models.EmailField(unique=True, db_index=True)
    phone = models.CharField(max_length=20, null=True, blank=True, unique=True)
    full_name = models.CharField(max_length=150)
    preferred_locale = models.CharField(max_length=10, default="en")
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    is_verified = models.BooleanField(default=False)
    is_anonymized = models.BooleanField(default=False)
    last_seen_at = models.DateTimeField(null=True, blank=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]

    objects = UserManager()

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return self.email


class UserSession(BaseUUIDModel):
    """Tracks rotating refresh tokens per device; reuse revokes the session family."""

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="sessions")
    family_id = models.UUIDField(default=uuid.uuid4, db_index=True)
    refresh_token_hash = models.CharField(max_length=64, unique=True, db_index=True)
    device_label = models.CharField(max_length=120, blank=True, default="Web Browser")
    expires_at = models.DateTimeField()
    revoked_at = models.DateTimeField(null=True, blank=True)

    @staticmethod
    def hash_token(raw_token: str) -> str:
        return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()

    @property
    def is_valid(self) -> bool:
        return self.revoked_at is None and self.expires_at > timezone.now()


class ConsentRecord(BaseUUIDModel):
    """DPDP Act 2023-ready consent grant/withdrawal log."""

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="consent_records")
    member_id = models.UUIDField(null=True, blank=True, db_index=True)
    purpose_code = models.CharField(max_length=64, db_index=True)
    granted = models.BooleanField()
    policy_version = models.CharField(max_length=20, default="1.0")
    recorded_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["-recorded_at"]
