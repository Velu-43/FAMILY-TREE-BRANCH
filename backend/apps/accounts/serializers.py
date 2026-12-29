from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import ConsentRecord, User, UserSession


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    full_name = serializers.CharField(max_length=150)
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True, allow_null=True)
    preferred_locale = serializers.ChoiceField(
        choices=[
            ("en", "English"),
            ("ta", "Tamil"),
            ("hi", "Hindi"),
            ("te", "Telugu"),
            ("ml", "Malayalam"),
            ("kn", "Kannada"),
        ],
        default="en",
    )
    password = serializers.CharField(write_only=True, min_length=10)
    privacy_consent = serializers.BooleanField()

    def validate_email(self, value):
        value = value.lower().strip()
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def validate_phone(self, value):
        if value in ("", None):
            return None
        if User.objects.filter(phone=value.strip()).exists():
            raise serializers.ValidationError("An account with this phone number already exists.")
        return value.strip()

    def validate_password(self, value):
        validate_password(value)
        return value

    def validate_privacy_consent(self, value):
        if not value:
            raise serializers.ValidationError("You must accept the privacy notice to register.")
        return value


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)
    device_label = serializers.CharField(max_length=120, required=False, default="Web Browser")


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "phone",
            "full_name",
            "preferred_locale",
            "is_verified",
            "is_anonymized",
            "created_at",
        ]
        read_only_fields = ["id", "email", "is_verified", "is_anonymized", "created_at"]


class UserSessionSerializer(serializers.ModelSerializer):
    is_valid = serializers.BooleanField(read_only=True)

    class Meta:
        model = UserSession
        fields = ["id", "device_label", "expires_at", "revoked_at", "is_valid", "created_at"]
        read_only_fields = fields


class ConsentRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = ConsentRecord
        fields = ["id", "member_id", "purpose_code", "granted", "policy_version", "recorded_at"]
        read_only_fields = ["id", "recorded_at"]


def set_auth_cookies(response, access_token: str, refresh_token: str) -> None:
    response.set_cookie(
        settings.AUTH_COOKIE_ACCESS,
        access_token,
        httponly=True,
        secure=settings.AUTH_COOKIE_SECURE,
        samesite=settings.AUTH_COOKIE_SAMESITE,
        max_age=int(settings.SIMPLE_JWT["ACCESS_TOKEN_LIFETIME"].total_seconds()),
        path="/",
    )
    response.set_cookie(
        settings.AUTH_COOKIE_REFRESH,
        refresh_token,
        httponly=True,
        secure=settings.AUTH_COOKIE_SECURE,
        samesite=settings.AUTH_COOKIE_SAMESITE,
        max_age=int(settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"].total_seconds()),
        path="/api/v1/auth/",
    )


def clear_auth_cookies(response) -> None:
    response.delete_cookie(settings.AUTH_COOKIE_ACCESS, path="/")
    response.delete_cookie(settings.AUTH_COOKIE_REFRESH, path="/api/v1/auth/")
