from django.urls import path

from .views import (
    FamilyInvitationListCreateView,
    InvitationAcceptView,
    InvitationRevokeView,
)

urlpatterns = [
    path(
        "families/<uuid:family_id>/invitations",
        FamilyInvitationListCreateView.as_view(),
        name="family-invitations",
    ),
    path(
        "families/<uuid:family_id>/invitations/<uuid:invitation_id>",
        InvitationRevokeView.as_view(),
        name="family-invitation-revoke",
    ),
    path("invitations/accept", InvitationAcceptView.as_view(), name="invitation-accept"),
]
