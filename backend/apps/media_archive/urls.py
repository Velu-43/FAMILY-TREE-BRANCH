from django.urls import path

from .views import MediaCompleteView, MediaListView, MediaUploadRequestView

urlpatterns = [
    path("families/<uuid:family_id>/media", MediaListView.as_view(), name="family-media"),
    path("media/upload-request", MediaUploadRequestView.as_view(), name="media-upload-request"),
    path("media/<uuid:media_id>/complete", MediaCompleteView.as_view(), name="media-complete"),
]
