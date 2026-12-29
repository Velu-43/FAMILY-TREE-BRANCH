from django.urls import path

from .views import (
    FamilyBranchListCreateView,
    FamilyConnectionDecisionView,
    FamilyConnectionListCreateView,
    FamilyDashboardStatsView,
    FamilyDetailView,
    FamilyListCreateView,
    FamilyMembershipListView,
    FamilyMembershipUpdateView,
)

urlpatterns = [
    path("families", FamilyListCreateView.as_view(), name="family-list-create"),
    path("families/<uuid:family_id>", FamilyDetailView.as_view(), name="family-detail"),
    path(
        "families/<uuid:family_id>/dashboard-stats",
        FamilyDashboardStatsView.as_view(),
        name="family-dashboard-stats",
    ),
    path(
        "families/<uuid:family_id>/branches",
        FamilyBranchListCreateView.as_view(),
        name="family-branches",
    ),
    path(
        "families/<uuid:family_id>/memberships",
        FamilyMembershipListView.as_view(),
        name="family-memberships",
    ),
    path(
        "families/<uuid:family_id>/memberships/<uuid:membership_id>",
        FamilyMembershipUpdateView.as_view(),
        name="family-membership-update",
    ),
    path(
        "families/<uuid:family_id>/connections",
        FamilyConnectionListCreateView.as_view(),
        name="family-connections",
    ),
    path(
        "families/<uuid:family_id>/connections/<uuid:connection_id>/<str:decision>",
        FamilyConnectionDecisionView.as_view(),
        name="family-connection-decision",
    ),
]
