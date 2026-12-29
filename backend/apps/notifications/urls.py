from django.urls import path

from .views import (
    NotificationListView,
    NotificationMarkAllReadView,
    NotificationMarkReadView,
)

urlpatterns = [
    path("notifications", NotificationListView.as_view(), name="notifications-list"),
    path("notifications/read-all", NotificationMarkAllReadView.as_view(), name="notifications-read-all"),
    path(
        "notifications/<uuid:notification_id>/read",
        NotificationMarkReadView.as_view(),
        name="notification-mark-read",
    ),
]
