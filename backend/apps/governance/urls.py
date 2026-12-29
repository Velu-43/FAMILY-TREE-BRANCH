from django.urls import path

from .views import (
    FamilyExportView,
    FamilyGedcomImportCommitView,
    FamilyGedcomImportPreviewView,
    FamilyReportListView,
    ReportCreateView,
    VerificationListCreateView,
    VerificationReviewView,
)

urlpatterns = [
    path(
        "families/<uuid:family_id>/verification-requests",
        VerificationListCreateView.as_view(),
        name="family-verifications",
    ),
    path(
        "families/<uuid:family_id>/verification-requests/<uuid:request_id>/review",
        VerificationReviewView.as_view(),
        name="family-verification-review",
    ),
    path("reports", ReportCreateView.as_view(), name="reports-create"),
    path("families/<uuid:family_id>/reports", FamilyReportListView.as_view(), name="family-reports"),
    path("families/<uuid:family_id>/exports", FamilyExportView.as_view(), name="family-exports"),
    path(
        "families/<uuid:family_id>/imports/preview",
        FamilyGedcomImportPreviewView.as_view(),
        name="family-import-preview",
    ),
    path(
        "families/<uuid:family_id>/imports/commit",
        FamilyGedcomImportCommitView.as_view(),
        name="family-import-commit",
    ),
]
