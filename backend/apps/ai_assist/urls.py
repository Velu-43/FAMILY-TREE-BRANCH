from django.urls import path

from .views import AISuggestionDecisionView, AISuggestionListView

urlpatterns = [
    path(
        "families/<uuid:family_id>/ai-suggestions",
        AISuggestionListView.as_view(),
        name="family-ai-suggestions",
    ),
    path(
        "families/<uuid:family_id>/ai-suggestions/<uuid:suggestion_id>/<str:decision>",
        AISuggestionDecisionView.as_view(),
        name="family-ai-suggestion-decision",
    ),
]
