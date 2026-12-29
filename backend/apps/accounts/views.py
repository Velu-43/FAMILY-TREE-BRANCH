from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import send_mail
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.audit.services import log_audit_event

from .models import ConsentRecord, User, UserSession
from .serializers import (
    ConsentRecordSerializer,
    LoginSerializer,
    RegisterSerializer,
    UserSerializer,
    UserSessionSerializer,
    clear_auth_cookies,
    set_auth_cookies,
)
from .services import (
    anonymize_and_delete_user,
    build_user_export,
    issue_session_tokens,
    rotate_refresh_token,
)


class RegisterView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    @extend_schema(request=RegisterSerializer, responses={201: UserSerializer}, tags=["Auth"])
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        user = User.objects.create_user(
            email=data["email"],
            password=data["password"],
            full_name=data["full_name"],
            phone=data.get("phone"),
            preferred_locale=data["preferred_locale"],
        )
        ConsentRecord.objects.create(
            user=user,
            purpose_code="privacy_notice_v1",
            granted=True,
            policy_version="1.0",
        )
        access, refresh, _ = issue_session_tokens(user, device_label="Initial Registration")
        log_audit_event(action="auth.registered", target_type="User", target_id=user.id, actor=user, request=request)
        resp = Response(
            {
                "user": UserSerializer(user).data,
                "access": access,
                "refresh": refresh,
            },
            status=status.HTTP_201_CREATED,
        )
        set_auth_cookies(resp, access, refresh)
        return resp


class LoginView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    @extend_schema(request=LoginSerializer, responses={200: UserSerializer}, tags=["Auth"])
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"].lower().strip()
        password = serializer.validated_data["password"]
        device_label = serializer.validated_data["device_label"]

        user = authenticate(request=request, email=email, password=password)
        if user is None or not user.is_active:
            return Response(
                {"error": {"code": "INVALID_CREDENTIALS", "message": "Invalid email or password."}},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        user.last_seen_at = timezone.now()
        user.save(update_fields=["last_seen_at", "updated_at"])
        access, refresh, _ = issue_session_tokens(user, device_label=device_label)
        log_audit_event(action="auth.login", target_type="User", target_id=user.id, actor=user, request=request)
        resp = Response({"user": UserSerializer(user).data, "access": access, "refresh": refresh})
        set_auth_cookies(resp, access, refresh)
        return resp


class RefreshView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    @extend_schema(request=OpenApiTypes.OBJECT, responses={200: OpenApiTypes.OBJECT}, tags=["Auth"])
    def post(self, request):
        raw_refresh = request.data.get("refresh") or request.COOKIES.get(settings.AUTH_COOKIE_REFRESH)
        if not raw_refresh:
            return Response(
                {"error": {"code": "MISSING_REFRESH", "message": "Refresh token is required."}},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        try:
            access, new_refresh, _, user = rotate_refresh_token(raw_refresh, request=request)
        except ValueError as exc:
            resp = Response(
                {"error": {"code": "INVALID_REFRESH", "message": str(exc)}},
                status=status.HTTP_401_UNAUTHORIZED,
            )
            clear_auth_cookies(resp)
            return resp
        resp = Response({"user": UserSerializer(user).data, "access": access, "refresh": new_refresh})
        set_auth_cookies(resp, access, new_refresh)
        return resp


class LogoutView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(request=OpenApiTypes.OBJECT, responses={200: OpenApiTypes.OBJECT}, tags=["Auth"])
    def post(self, request):
        raw_refresh = request.data.get("refresh") or request.COOKIES.get(settings.AUTH_COOKIE_REFRESH)
        if raw_refresh:
            token_hash = UserSession.hash_token(raw_refresh)
            UserSession.objects.filter(refresh_token_hash=token_hash, revoked_at__isnull=True).update(
                revoked_at=timezone.now()
            )
        if getattr(request.user, "is_authenticated", False):
            log_audit_event(
                action="auth.logout",
                target_type="User",
                target_id=request.user.id,
                actor=request.user,
                request=request,
            )
        resp = Response({"status": "logged_out"})
        clear_auth_cookies(resp)
        return resp


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


class MeSessionsListView(generics.ListAPIView):
    serializer_class = UserSessionSerializer

    def get_queryset(self):
        return UserSession.objects.filter(user=self.request.user).order_by("-created_at")


class MeSessionRevokeView(APIView):
    def delete(self, request, session_id):
        updated = UserSession.objects.filter(
            id=session_id, user=request.user, revoked_at__isnull=True
        ).update(revoked_at=timezone.now())
        if not updated:
            return Response(status=status.HTTP_404_NOT_FOUND)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeConsentsView(generics.ListCreateAPIView):
    serializer_class = ConsentRecordSerializer

    def get_queryset(self):
        return ConsentRecord.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        record = serializer.save(user=self.request.user)
        log_audit_event(
            action="privacy.consent_updated",
            target_type="ConsentRecord",
            target_id=record.id,
            actor=self.request.user,
            metadata={"purpose_code": record.purpose_code, "granted": record.granted},
            request=self.request,
        )


class MeDataExportView(APIView):
    def post(self, request):
        log_audit_event(
            action="privacy.data_export_requested",
            target_type="User",
            target_id=request.user.id,
            actor=request.user,
            request=request,
        )
        return Response(build_user_export(request.user))


class MeDeleteAccountView(APIView):
    def post(self, request):
        confirm = request.data.get("confirm", False)
        if not confirm:
            return Response(
                {
                    "error": {
                        "code": "CONFIRMATION_REQUIRED",
                        "message": "Set confirm=true to proceed with account erasure.",
                    }
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        anonymize_and_delete_user(request.user, request=request)
        resp = Response({"status": "account_erased_and_anonymized"})
        clear_auth_cookies(resp)
        return resp


class PasswordResetRequestView(APIView):
    """Always returns generic 200 OK to prevent email enumeration attacks."""

    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    @extend_schema(request=OpenApiTypes.OBJECT, responses={200: OpenApiTypes.OBJECT}, tags=["Auth"])
    def post(self, request):
        email = str(request.data.get("email", "")).lower().strip()
        user = User.objects.filter(email=email, is_active=True, is_anonymized=False).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            send_mail(
                subject="FAMILY TREE BRANCH — Password Reset",
                message=(
                    f"Use these values to reset your password:\n\n"
                    f"uid: {uid}\ntoken: {token}\n\n"
                    f"If you did not request this, ignore this email."
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=True,
            )
            log_audit_event(
                action="auth.password_reset_requested",
                target_type="User",
                target_id=user.id,
                actor=user,
                request=request,
            )
        return Response(
            {
                "status": "ok",
                "message": "If an account exists for that email, reset instructions were sent.",
            }
        )


class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    @extend_schema(request=OpenApiTypes.OBJECT, responses={200: OpenApiTypes.OBJECT}, tags=["Auth"])
    def post(self, request):
        uid_raw = str(request.data.get("uid", "")).strip()
        token = str(request.data.get("token", "")).strip()
        new_password = str(request.data.get("new_password", ""))
        try:
            user_id = force_str(urlsafe_base64_decode(uid_raw))
            user = User.objects.get(pk=user_id, is_active=True, is_anonymized=False)
        except Exception:
            return Response(
                {"error": {"code": "INVALID_RESET", "message": "Invalid reset link or token."}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not default_token_generator.check_token(user, token):
            return Response(
                {"error": {"code": "INVALID_RESET", "message": "Reset token is invalid or expired."}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            validate_password(new_password, user=user)
        except DjangoValidationError as exc:
            return Response(
                {"error": {"code": "WEAK_PASSWORD", "message": " ".join(exc.messages)}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user.set_password(new_password)
        user.save(update_fields=["password", "updated_at"])
        # Revoke all existing sessions after a password reset
        UserSession.objects.filter(user=user, revoked_at__isnull=True).update(
            revoked_at=timezone.now()
        )
        log_audit_event(
            action="auth.password_reset_completed",
            target_type="User",
            target_id=user.id,
            actor=user,
            request=request,
        )
        return Response({"status": "password_reset_complete"})
