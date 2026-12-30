from django.urls import path

from .views import (
    EventRSVPView,
    FamilyEventDetailView,
    FamilyEventListCreateView,
    FamilyStoryDetailView,
    FamilyStoryListCreateView,
)

urlpatterns = [
    path(
        "families/<uuid:family_id>/stories",
        FamilyStoryListCreateView.as_view(),
        name="family-stories",
    ),
    path(
        "families/<uuid:family_id>/stories/<uuid:story_id>",
        FamilyStoryDetailView.as_view(),
        name="family-story-detail",
    ),
    path(
        "families/<uuid:family_id>/events",
        FamilyEventListCreateView.as_view(),
        name="family-events",
    ),
    path(
        "families/<uuid:family_id>/events/<uuid:event_id>",
        FamilyEventDetailView.as_view(),
        name="family-event-detail",
    ),
    path(
        "families/<uuid:family_id>/events/<uuid:event_id>/rsvp",
        EventRSVPView.as_view(),
        name="family-event-rsvp",
    ),
]
