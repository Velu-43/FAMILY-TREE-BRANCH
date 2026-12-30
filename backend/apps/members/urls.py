from django.urls import path

from .views import (
    FamilyMemberDetailView,
    FamilyMemberListCreateView,
    FamilyMemberMergeView,
    FamilyMemberRestoreView,
    FamilyMemberTrashListView,
    MemberGuardianshipDeleteView,
    MemberGuardianshipListCreateView,
    MemberNameListCreateView,
    PlaceListCreateView,
    PublicDeceasedSearchView,
)

urlpatterns = [
    path("places", PlaceListCreateView.as_view(), name="places-list-create"),
    path("public/search", PublicDeceasedSearchView.as_view(), name="public-search"),
    path(
        "families/<uuid:family_id>/members",
        FamilyMemberListCreateView.as_view(),
        name="family-members",
    ),
    path(
        "families/<uuid:family_id>/members/trash",
        FamilyMemberTrashListView.as_view(),
        name="family-members-trash",
    ),
    path(
        "families/<uuid:family_id>/members/merge",
        FamilyMemberMergeView.as_view(),
        name="family-members-merge",
    ),
    path(
        "families/<uuid:family_id>/members/<uuid:member_id>",
        FamilyMemberDetailView.as_view(),
        name="family-member-detail",
    ),
    path(
        "families/<uuid:family_id>/members/<uuid:member_id>/restore",
        FamilyMemberRestoreView.as_view(),
        name="family-member-restore",
    ),
    path(
        "families/<uuid:family_id>/members/<uuid:member_id>/names",
        MemberNameListCreateView.as_view(),
        name="family-member-names",
    ),
    path(
        "families/<uuid:family_id>/members/<uuid:member_id>/guardianships",
        MemberGuardianshipListCreateView.as_view(),
        name="family-member-guardianships",
    ),
    path(
        "families/<uuid:family_id>/members/<uuid:member_id>/guardianships/<uuid:guardianship_id>",
        MemberGuardianshipDeleteView.as_view(),
        name="family-member-guardianship-delete",
    ),
]
