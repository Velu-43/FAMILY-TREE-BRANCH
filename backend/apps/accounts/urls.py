from django.urls import path

from .views import (
    LoginView,
    LogoutView,
    MeConsentsView,
    MeDataExportView,
    MeDeleteAccountView,
    MeSessionRevokeView,
    MeSessionsListView,
    MeView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    RefreshView,
    RegisterView,
)

urlpatterns = [
    path("auth/register", RegisterView.as_view(), name="auth-register"),
    path("auth/login", LoginView.as_view(), name="auth-login"),
    path("auth/refresh", RefreshView.as_view(), name="auth-refresh"),
    path("auth/logout", LogoutView.as_view(), name="auth-logout"),
    path(
        "auth/password-reset/request",
        PasswordResetRequestView.as_view(),
        name="auth-password-reset-request",
    ),
    path(
        "auth/password-reset/confirm",
        PasswordResetConfirmView.as_view(),
        name="auth-password-reset-confirm",
    ),
    path("me", MeView.as_view(), name="me"),
    path("me/sessions", MeSessionsListView.as_view(), name="me-sessions"),
    path("me/sessions/<uuid:session_id>", MeSessionRevokeView.as_view(), name="me-session-revoke"),
    path("me/consents", MeConsentsView.as_view(), name="me-consents"),
    path("me/data-export", MeDataExportView.as_view(), name="me-data-export"),
    path("me/delete-account", MeDeleteAccountView.as_view(), name="me-delete-account"),
]
