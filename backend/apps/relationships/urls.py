from django.urls import path

from .views import (
    FamilyTreeViewportView,
    RelationshipDetailView,
    RelationshipEvidenceListCreateView,
    RelationshipHistoryListView,
    RelationshipListCreateView,
    RelationshipPathView,
)

urlpatterns = [
    path(
        "families/<uuid:family_id>/tree",
        FamilyTreeViewportView.as_view(),
        name="family-tree-viewport",
    ),
    path(
        "families/<uuid:family_id>/relationship-path",
        RelationshipPathView.as_view(),
        name="family-relationship-path",
    ),
    path(
        "families/<uuid:family_id>/relationships",
        RelationshipListCreateView.as_view(),
        name="family-relationships",
    ),
    path(
        "families/<uuid:family_id>/relationships/<uuid:relationship_id>",
        RelationshipDetailView.as_view(),
        name="family-relationship-detail",
    ),
    path(
        "families/<uuid:family_id>/relationships/<uuid:relationship_id>/evidence",
        RelationshipEvidenceListCreateView.as_view(),
        name="family-relationship-evidence",
    ),
    path(
        "families/<uuid:family_id>/relationships/<uuid:relationship_id>/history",
        RelationshipHistoryListView.as_view(),
        name="family-relationship-history",
    ),
]
