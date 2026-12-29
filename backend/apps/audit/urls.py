from django.urls import path

from .views import FamilyAuditLogListView

urlpatterns = [
    path(
        "families/<uuid:family_id>/audit-logs",
        FamilyAuditLogListView.as_view(),
        name="family-audit-logs",
    ),
]
