from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/v1/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/v1/", include("apps.core.urls")),
    path("api/v1/", include("apps.accounts.urls")),
    path("api/v1/", include("apps.families.urls")),
    path("api/v1/", include("apps.members.urls")),
    path("api/v1/", include("apps.relationships.urls")),
    path("api/v1/", include("apps.invitations.urls")),
    path("api/v1/", include("apps.content.urls")),
    path("api/v1/", include("apps.media_archive.urls")),
    path("api/v1/", include("apps.notifications.urls")),
    path("api/v1/", include("apps.governance.urls")),
    # Phase A Zero-AI policy: AI suggestion endpoints are disabled at the URL router level.
    # Database tables, migrations, and historical records are preserved pending explicit approval.
    # path("api/v1/", include("apps.ai_assist.urls")),
    path("api/v1/", include("apps.audit.urls")),
]
